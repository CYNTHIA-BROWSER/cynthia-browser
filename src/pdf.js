/**
 * Tiny dependency-free PDF 1.4 writer for reader-mode articles.
 * Produces a real, printable, text-selectable PDF (A4, Helvetica/Courier base
 * fonts) without needing a headless browser or third-party API.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 54;
const MARGIN_TOP = 62;
const MARGIN_BOTTOM = 58;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function toLatin1(value) {
  return String(value ?? '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, ' ')
    .replace(/[\u2022\u25CF\u25AA]/g, '-')
    .replace(/[^\x20-\x7E\xA1-\xFF]/g, '?')
    .replace(/\t/g, '    ');
}

function pdfString(value) {
  return toLatin1(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function charWidth(ch, fontSize) {
  const code = ch.charCodeAt(0);
  let w;
  if (ch === ' ') w = 0.278;
  else if ('iljtfrI.,:;!|\'`'.includes(ch)) w = 0.3;
  else if ('mwMW@'.includes(ch)) w = 0.87;
  else if (ch >= 'A' && ch <= 'Z') w = 0.68;
  else if (ch >= '0' && ch <= '9') w = 0.556;
  else if (code > 127) w = 0.6;
  else w = 0.52;
  return w * fontSize;
}

function textWidth(text, fontSize) {
  let total = 0;
  for (const ch of String(text)) total += charWidth(ch, fontSize);
  return total;
}

/** Wrap text to a max width, hard-breaking very long words. */
export function wrapText(text, fontSize, maxWidth) {
  const lines = [];
  const paragraphs = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let current = '';
    for (let word of words) {
      // hard-break a word that can never fit on one line
      while (textWidth(word, fontSize) > maxWidth) {
        let cut = Math.max(1, Math.floor(word.length / 2));
        while (cut > 1 && textWidth(word.slice(0, cut), fontSize) > maxWidth) cut--;
        if (current) {
          lines.push(current);
          current = '';
        }
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      if (!current) current = word;
      else if (textWidth(current + ' ' + word, fontSize) <= maxWidth) current += ' ' + word;
      else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function latin1Bytes(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

/**
 * Build a PDF from an extracted article:
 * { title, siteName, url, readingTime, wordCount, blocks: [{type, text}] }.
 */
export function articleToPdf(article) {
  const pages = [];
  let ops = [];
  let y = PAGE_H - MARGIN_TOP;

  const newPage = () => {
    pages.push(ops);
    ops = [];
    y = PAGE_H - MARGIN_TOP;
  };
  const ensureSpace = (needed) => {
    if (y - needed < MARGIN_BOTTOM) newPage();
  };
  const drawLine = (text, { font = 'F1', size = 10.5, color = [0.12, 0.13, 0.16], x = MARGIN_X, lineHeight = size * 1.42 } = {}) => {
    ensureSpace(lineHeight);
    y -= lineHeight;
    ops.push(`BT /${font} ${size.toFixed(2)} Tf ${color[0]} ${color[1]} ${color[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfString(text)}) Tj ET`);
  };
  const drawWrapped = (text, opts = {}) => {
    const { size = 10.5, maxWidth = CONTENT_W, x = MARGIN_X, firstIndent = 0, ...rest } = opts;
    const lines = wrapText(text, size, maxWidth - firstIndent);
    for (let i = 0; i < lines.length; i++) {
      drawLine(lines[i], { ...rest, size, x: i === 0 ? x + firstIndent : x, lineHeight: rest.lineHeight || size * 1.42 });
    }
  };

  // Header block on page 1
  drawLine('CYNTHIA PROXY READER', { font: 'F2', size: 8.5, color: [0.17, 0.42, 0.85], lineHeight: 14 });
  y -= 4;
  drawWrapped(article.title || 'Untitled article', { font: 'F2', size: 19, lineHeight: 24 });
  y -= 4;
  const meta = [article.siteName || '', article.readingTime ? `${article.readingTime} min read` : '', article.wordCount ? `${article.wordCount} words` : '']
    .filter(Boolean)
    .join('  ·  ');
  if (meta) drawWrapped(meta, { size: 9, color: [0.4, 0.43, 0.5], lineHeight: 12.5 });
  if (article.url) drawWrapped(article.url, { size: 8, color: [0.45, 0.48, 0.55], lineHeight: 10.5 });
  // rule
  ensureSpace(12);
  y -= 8;
  ops.push(`0.82 0.85 0.9 rg ${MARGIN_X} ${y.toFixed(2)} ${CONTENT_W.toFixed(2)} 0.8 re f`);
  y -= 6;

  const blocks = Array.isArray(article.blocks) && article.blocks.length
    ? article.blocks
    : String(article.text || '').split(/\n{2,}/).map((text) => ({ type: 'p', text }));

  for (const block of blocks) {
    const text = String(block && block.text ? block.text : '').trim();
    if (!text) continue;
    const type = block.type || 'p';
    if (type === 'h2') {
      y -= 8;
      drawWrapped(text, { font: 'F2', size: 13.5, lineHeight: 18, color: [0.08, 0.09, 0.12] });
      y -= 2;
    } else if (type === 'h3') {
      y -= 5;
      drawWrapped(text, { font: 'F2', size: 11.5, lineHeight: 15.5, color: [0.12, 0.13, 0.17] });
      y -= 1;
    } else if (type === 'quote') {
      drawWrapped(text, { font: 'F3', size: 10.5, x: MARGIN_X + 16, maxWidth: CONTENT_W - 16, color: [0.28, 0.3, 0.36], lineHeight: 15 });
      y -= 4;
    } else if (type === 'li') {
      drawWrapped('- ' + text, { size: 10.5, x: MARGIN_X + 8, maxWidth: CONTENT_W - 8, lineHeight: 14.5 });
      y -= 2;
    } else if (type === 'pre') {
      drawWrapped(text, { font: 'F4', size: 8.2, color: [0.15, 0.17, 0.2], lineHeight: 11.5 });
      y -= 5;
    } else if (type === 'figure') {
      // Images are not embedded; keep the caption if there is one.
      drawWrapped('[' + text + ']', { font: 'F3', size: 8.5, color: [0.45, 0.48, 0.55], lineHeight: 12 });
      y -= 4;
    } else {
      drawWrapped(text, { size: 10.5, lineHeight: 15 });
      y -= 6;
    }
  }
  pages.push(ops);
  if (!pages.length) pages.push([]);

  // Add a footer to every page.
  const total = pages.length;
  pages.forEach((pageOps, index) => {
    const footerY = 30;
    pageOps.push(
      `BT /F1 8 Tf 0.5 0.53 0.6 rg 1 0 0 1 ${MARGIN_X} ${footerY} Tm (${pdfString('Generated by Cynthia Browser Reader  ·  ' + (article.url || ''))}) Tj ET`
    );
    pageOps.push(
      `BT /F1 8 Tf 0.5 0.53 0.6 rg 1 0 0 1 ${(PAGE_W - MARGIN_X - 40).toFixed(2)} ${footerY} Tm (${pdfString(`Page ${index + 1} / ${total}`)}) Tj ET`
    );
  });

  // Object layout: 1 catalog, 2 pages, 3.. fonts, then page/content pairs.
  const fontDefs = [
    ['Helvetica', 'F1'],
    ['Helvetica-Bold', 'F2'],
    ['Helvetica-Oblique', 'F3'],
    ['Courier', 'F4'],
  ];
  const firstFontObj = 3;
  const fontRefs = {};
  fontDefs.forEach(([, key], i) => {
    fontRefs[key] = firstFontObj + i;
  });
  const firstPageObj = firstFontObj + fontDefs.length;
  const pageObjNums = pages.map((_, i) => firstPageObj + i * 2);
  const contentObjNums = pages.map((_, i) => firstPageObj + i * 2 + 1);
  const infoObjNum = firstPageObj + pages.length * 2;

  const objects = new Map();
  objects.set(1, latin1Bytes('<< /Type /Catalog /Pages 2 0 R >>'));
  objects.set(
    2,
    latin1Bytes(`<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>`)
  );
  fontDefs.forEach(([baseFont, key], i) => {
    objects.set(
      firstFontObj + i,
      latin1Bytes(`<< /Type /Font /Subtype /Type1 /BaseFont /${baseFont} /Encoding /WinAnsiEncoding >>`)
    );
  });
  pages.forEach((pageOps, i) => {
    const stream = pageOps.join('\n');
    const streamBytes = latin1Bytes(stream);
    objects.set(
      pageObjNums[i],
      latin1Bytes(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRefs.F1} 0 R /F2 ${fontRefs.F2} 0 R /F3 ${fontRefs.F3} 0 R /F4 ${fontRefs.F4} 0 R >> >> /Contents ${contentObjNums[i]} 0 R >>`
      )
    );
    objects.set(
      contentObjNums[i],
      concatBytes([
        latin1Bytes(`<< /Length ${streamBytes.length} >>\nstream\n`),
        streamBytes,
        latin1Bytes('\nendstream'),
      ])
    );
  });
  objects.set(
    infoObjNum,
    latin1Bytes(
      `<< /Title (${pdfString(article.title || 'Untitled')}) /Producer (Cynthia Browser Reader) /Creator (Cynthia Browser) >>`
    )
  );

  const totalObjects = infoObjNum;
  const chunks = [latin1Bytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
  let offset = chunks[0].length;
  const offsets = new Array(totalObjects + 1).fill(0);
  for (let num = 1; num <= totalObjects; num++) {
    const head = latin1Bytes(`${num} 0 obj\n`);
    const body = objects.get(num);
    const tail = latin1Bytes('\nendobj\n');
    offsets[num] = offset;
    chunks.push(head, body, tail);
    offset += head.length + body.length + tail.length;
  }
  const xrefOffset = offset;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let num = 1; num <= totalObjects; num++) xref += `${String(offsets[num]).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R /Info ${infoObjNum} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(latin1Bytes(xref));
  return concatBytes(chunks);
}

export function pdfFilename(title) {
  const slug = String(title || 'article')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return (slug || 'article') + '.pdf';
}

export const __pdfTest__ = { wrapText, textWidth, toLatin1, pdfString };
