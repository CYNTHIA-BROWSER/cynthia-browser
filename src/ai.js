/**
 * AI summaries + page Q&A.
 * Uses Cloudflare Workers AI (env.AI) when the binding exists and the account
 * has quota. Falls back to a local extractive summarizer / keyword-passage
 * matcher on Render, local Node, or when the model call fails.
 */

export const AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

const STOPWORDS = new Set(
  (
    'a an and are as at be been being but by can could did do does doing for from had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves also about after again against all am any because before below between both during each few further into once other s t via etc will'
  ).split(/\s+/)
);

/** Split article text into a handful of numbered chunks for grounded citations. */
export function buildSourceChunks(text, { maxChunks = 6, chunkChars = 1300, totalChars = 8500 } = {}) {
  const clean = String(text ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = '';
  for (const para of paragraphs) {
    if (current && current.length + para.length + 2 > chunkChars) {
      chunks.push(current);
      current = '';
    }
    current += (current ? '\n\n' : '') + para;
  }
  if (current) chunks.push(current);

  let selected = chunks;
  if (chunks.length > maxChunks) {
    selected = chunks.slice(0, maxChunks - 1);
    let tail = chunks.slice(maxChunks - 1).join('\n\n');
    selected.push(tail.slice(0, Math.max(1500, chunkChars * 2)));
  }
  // Enforce total context budget across chunks.
  const out = [];
  let used = 0;
  for (const chunk of selected) {
    const remaining = totalChars - used;
    if (remaining <= 0) break;
    out.push(chunk.length > remaining ? chunk.slice(0, remaining) : chunk);
    used += Math.min(chunk.length, remaining);
  }
  return out;
}

function splitSentences(text) {
  return String(text ?? '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])|(?<=[。！？])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 400);
}

function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** Pick the most informative sentences in their original order. */
export function extractiveSentences(text, question = '', max = 4) {
  const sentences = splitSentences(text);
  if (!sentences.length) return [];
  const qWords = new Set(tokenize(question));
  const freq = new Map();
  sentences.forEach((sentence, index) => {
    for (const w of tokenize(sentence)) freq.set(w, (freq.get(w) || 0) + 1);
  });
  const scored = sentences.map((sentence, index) => {
    const words = tokenize(sentence);
    let score = 0;
    for (const w of words) {
      score += qWords.has(w) ? 6 : 1;
      score += Math.min(freq.get(w) || 0, 6) * 0.25;
    }
    score = score / Math.sqrt(words.length + 4);
    if (index < 2) score *= 1.25; // intro sentences often summarize
    if (question) score += words.filter((w) => qWords.has(w)).length * 4;
    return { index, sentence, score };
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored
    .slice(0, max)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence);
}

function fallbackSummary(article) {
  const sentences = extractiveSentences(article.text, '', 4);
  const summary = sentences.slice(0, 2).join(' ');
  const bullets = sentences.slice(2);
  return {
    ok: true,
    mode: 'extractive',
    summary: summary || article.description || 'No readable sentences were found in this page.',
    bullets,
    citations: [],
  };
}

function modelText(result) {
  if (!result) return '';
  if (typeof result === 'string') return result;
  if (typeof result.response === 'string') return result.response;
  if (result.result && typeof result.result.response === 'string') return result.result.response;
  if (Array.isArray(result.choices) && result.choices[0]) {
    const c = result.choices[0];
    if (c.message && typeof c.message.content === 'string') return c.message.content;
    if (typeof c.text === 'string') return c.text;
  }
  if (result.result && Array.isArray(result.result.choices) && result.result.choices[0]) {
    const c = result.result.choices[0];
    if (c.message && typeof c.message.content === 'string') return c.message.content;
    if (typeof c.text === 'string') return c.text;
  }
  return '';
}

function collectCitations(text, chunks) {
  const seen = new Set();
  const out = [];
  const re = /\[(\d{1,2})\]/g;
  let m;
  while ((m = re.exec(String(text ?? '')))) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= chunks.length && !seen.has(n)) {
      seen.add(n);
      out.push({ id: n, text: chunks[n - 1].slice(0, 700) });
    }
  }
  return out.sort((a, b) => a.id - b.id);
}

function stripChunkLabels(chunks) {
  return chunks.map((chunk, i) => `[${i + 1}] ${chunk}`).join('\n\n');
}

async function runModel(env, messages, maxTokens) {
  const result = await env.AI.run(AI_MODEL, {
    messages,
    max_tokens: maxTokens,
    temperature: 0.2,
  });
  return { text: modelText(result).trim(), model: AI_MODEL };
}

/**
 * Summarize an extracted article. Returns
 * { ok, mode, summary, bullets, citations, note? }.
 */
export async function summarizeArticle(env, article) {
  const text = String(article.text ?? '').slice(0, 40000);
  const chunks = buildSourceChunks(text);
  if (!env || !env.AI || typeof env.AI.run !== 'function') {
    return { ...fallbackSummary(article), note: 'Cloudflare Workers AI binding is not available in this runtime, so this is an extractive summary.' };
  }
  if (!chunks.length) return fallbackSummary(article);

  const messages = [
    {
      role: 'system',
      content:
        'You are the reading assistant inside Cynthia Browser, a web proxy. Summarize ONLY the supplied numbered source chunks. Be neutral and factual; never invent facts. Reply in plain text with: (1) a 3-4 sentence summary paragraph, then (2) a blank line, then (3) 3-5 short key-point lines, each starting with "- ". Put citation markers like [1] or [2] after claims that rely on a chunk.',
    },
    {
      role: 'user',
      content: `Title: ${article.title || '(untitled)'}\nURL: ${article.url || ''}\n\nSource chunks:\n${stripChunkLabels(chunks)}`,
    },
  ];
  try {
    const { text: answer, model } = await runModel(env, messages, 520);
    if (!answer) throw new Error('empty model response');
    const lines = answer.replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
    const bullets = [];
    const rest = [];
    for (const line of lines) {
      if (/^[-*•]\s+/.test(line)) bullets.push(line.replace(/^[-*•]\s+/, ''));
      else rest.push(line);
    }
    const summary = rest.join(' ').replace(/\s+/g, ' ').trim();
    return {
      ok: true,
      mode: 'ai',
      summary: summary || answer,
      bullets: bullets.slice(0, 6),
      citations: collectCitations(answer, chunks),
      model,
    };
  } catch (error) {
    const base = fallbackSummary(article);
    return {
      ...base,
      note: `The AI model was unavailable (${String(error && error.message ? error.message : error).slice(0, 120)}), so this is a quick extractive summary.`,
    };
  }
}

/**
 * Answer a question about an extracted article, with source citations.
 * Returns { ok, mode, answer, citations, note? }.
 */
export async function answerQuestion(env, article, question) {
  const q = String(question ?? '').trim().slice(0, 500);
  const chunks = buildSourceChunks(String(article.text ?? '').slice(0, 40000));
  if (!q) return { ok: false, error: 'Ask a question first.' };
  if (!chunks.length) return { ok: false, error: 'This page did not expose any readable text to search.' };

  if (!env || !env.AI || typeof env.AI.run !== 'function') {
    const matches = extractiveSentences(article.text, q, 3);
    return {
      ok: true,
      mode: 'extractive',
      answer: matches.length
        ? 'AI is not available in this runtime, so here are the passages from the page that best match your question:'
        : 'AI is not available in this runtime, and no passages in the page matched your question.',
      citations: matches.map((text, i) => ({ id: i + 1, text })),
      note: 'Extractive keyword match (Workers AI binding not available).',
    };
  }

  const messages = [
    {
      role: 'system',
      content:
        'You answer questions about a web page using ONLY the supplied numbered source chunks. Be concise (1-3 sentences). Put citation markers like [1] or [2] after claims. If the chunks do not contain the answer, say "I could not find that in this page." Do not use outside knowledge.',
    },
    {
      role: 'user',
      content: `Title: ${article.title || '(untitled)'}\nURL: ${article.url || ''}\n\nSource chunks:\n${stripChunkLabels(chunks)}\n\nQuestion: ${q}`,
    },
  ];
  try {
    const { text: answer, model } = await runModel(env, messages, 360);
    if (!answer) throw new Error('empty model response');
    return {
      ok: true,
      mode: 'ai',
      answer,
      citations: collectCitations(answer, chunks),
      model,
    };
  } catch (error) {
    const matches = extractiveSentences(article.text, q, 3);
    return {
      ok: true,
      mode: 'extractive',
      answer: matches.length
        ? 'The AI model was unavailable, so here are the passages that best match your question:'
        : 'The AI model was unavailable and no passages matched your question.',
      citations: matches.map((text, i) => ({ id: i + 1, text })),
      note: `AI unavailable (${String(error && error.message ? error.message : error).slice(0, 120)}).`,
    };
  }
}

/** Extract a plain summary from a preview/article for share cards. */
export function fallbackExcerpt(article, max = 300) {
  const s = String(article.excerpt || article.description || article.text || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

export const __aiTest__ = { buildSourceChunks, extractiveSentences, collectCitations, modelText, fallbackSummary };
