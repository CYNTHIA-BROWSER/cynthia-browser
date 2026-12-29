(function(){
'use strict';
var root=document.documentElement;
var ACCENTS={
rose:{name:'Rose',a:'#ff4f9a',b:'#8b5cf6',r:'255,79,154',r2:'139,92,246'},
violet:{name:'Violet',a:'#8b5cf6',b:'#4f7cff',r:'139,92,246',r2:'79,124,255'},
ocean:{name:'Ocean',a:'#22b8ff',b:'#3b6dff',r:'34,184,255',r2:'59,109,255'},
emerald:{name:'Emerald',a:'#22d3a6',b:'#0ea5a5',r:'34,211,166',r2:'14,165,165'},
amber:{name:'Amber',a:'#ffb020',b:'#ff7a3d',r:'255,176,32',r2:'255,122,61'},
slate:{name:'Slate',a:'#8b9bb4',b:'#5b6b85',r:'139,155,180',r2:'91,107,133'}
};
var ENGINES_CLIENT={"bing":{"label":"Bing"},"wiby":{"label":"Wiby"},"wikipedia":{"label":"Wikipedia"},"duckduckgo":{"label":"DuckDuckGo"},"brave":{"label":"Brave Search"}};
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function lsGet(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
function getTheme(){try{return localStorage.getItem('px_theme')||'system';}catch(e){return 'system';}}
function getAccent(){try{return localStorage.getItem('px_accent')||'rose';}catch(e){return 'rose';}}
function themeColorFor(t){var c=t==='light'?'#f1f4fb':'#06070c';return c;}
function resolvedTheme(t){
t=t||getTheme();
if(t==='light'||t==='dark')return t;
try{return window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}catch(e){return 'dark';}
}
function syncFrameTheme(){
try{
var res=resolvedTheme();var t=getTheme();
var cs=getComputedStyle(root);
var vars=['--accent','--accent-2','--accent-rgb','--accent2-rgb','--accent-soft','--accent-glow'];
var attrs=['data-contrast','data-motion','data-taps','data-reader-font','data-reader-width','data-reader-paper'];
var frs=document.querySelectorAll('iframe');
for(var i=0;i<frs.length;i++){
try{
var d=frs[i].contentDocument;if(!d||!d.documentElement)continue;
var r=d.documentElement;
if(t==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
r.setAttribute('data-resolved-theme',res);
for(var a=0;a<attrs.length;a++){var av=attrs[a];var val=root.getAttribute(av);if(val==null)r.removeAttribute(av);else r.setAttribute(av,val);}
for(var v=0;v<vars.length;v++){var name=vars[v];var pv=cs.getPropertyValue(name);if(pv&&pv.trim())r.style.setProperty(name,pv.trim());}
var rs=root.style.getPropertyValue('--reader-scale');if(rs)r.style.setProperty('--reader-scale',rs);
var mt=d.querySelector&&d.querySelector('meta[name=theme-color]');if(mt)mt.setAttribute('content',themeColorFor(res));
}catch(e){}
}
}catch(e){}
}
function applyTheme(t){
t=t||getTheme();
if(t==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',t);
root.setAttribute('data-resolved-theme',resolvedTheme(t));
var m=document.querySelector('meta[name=theme-color]');
if(m)m.setAttribute('content',themeColorFor(resolvedTheme(t)));
syncFrameTheme();
}
function applyAccent(key){
key=key||getAccent();
var a=ACCENTS[key]||ACCENTS.rose;
if(key==='custom'){try{var cc=JSON.parse(localStorage.getItem('px_accent_custom')||'null');if(cc&&cc.a&&cc.b)a={a:cc.a,b:cc.b,r:cc.r||a.r,r2:cc.r2||a.r2};}catch(e){}}
var s=root.style;
s.setProperty('--accent',a.a);s.setProperty('--accent-2',a.b);
s.setProperty('--accent-rgb',a.r);s.setProperty('--accent2-rgb',a.r2);
s.setProperty('--accent-soft','rgba('+a.r+', .14)');
s.setProperty('--accent-glow','rgba('+a.r+', .38)');
syncFrameTheme();
}
try{var mqLight=matchMedia('(prefers-color-scheme: light)');if(mqLight&&mqLight.addEventListener)mqLight.addEventListener('change',function(){applyTheme(getTheme());});}catch(e){}
function currentTheme(){var t=getTheme();if(t!=='system')return t;try{return matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}catch(e){return 'dark';}}
function setTheme(t){try{localStorage.setItem('px_theme',t);}catch(e){}applyTheme(t);}
function setAccent(k){try{localStorage.setItem('px_accent',k);}catch(e){}applyAccent(k);}
function a11yState(){
var s={contrast:'default',motion:'auto',taps:'normal'};
try{
if(localStorage.getItem('px_contrast')==='more')s.contrast='more';
if(localStorage.getItem('px_motion')==='reduce')s.motion='reduce';
if(localStorage.getItem('px_taps')==='large')s.taps='large';
}catch(e){}
return s;
}
function applyA11y(){
var s=a11yState();
if(s.contrast==='more')root.setAttribute('data-contrast','more');else root.removeAttribute('data-contrast');
if(s.motion==='reduce')root.setAttribute('data-motion','reduce');else root.removeAttribute('data-motion');
if(s.taps==='large')root.setAttribute('data-taps','large');else root.removeAttribute('data-taps');
syncFrameTheme();
}
function setA11y(key,val){
var map={contrast:'px_contrast',motion:'px_motion',taps:'px_taps'};
try{ if(val&&val!=='default'&&val!=='auto'&&val!=='normal')localStorage.setItem(map[key]||('px_'+key),val); else localStorage.removeItem(map[key]||('px_'+key)); }catch(e){}
applyA11y();
}
function hostOf(url){try{return new URL(url).hostname.replace(/^www\./,'');}catch(e){return '';}}
function bookmarks(){var l=lsGet('px_bookmarks',[]);return Array.isArray(l)?l.filter(function(b){return b&&typeof b.url==='string';}):[];}
function saveBookmarks(l){lsSet('px_bookmarks',l.slice(0,300));}
function isStarred(url){return bookmarks().some(function(b){return b.url===url;});}
function syncStars(url){
try{
Array.prototype.forEach.call(document.querySelectorAll('.star-btn'),function(b){
if(url&&b.getAttribute('data-url')!==url)return;
var on=isStarred(b.getAttribute('data-url'));
b.classList.toggle('on',on);
b.setAttribute('aria-pressed',on?'true':'false');
if(b.classList.contains('btn')){b.textContent=on?'★ Saved':'☆ Save';}
else{b.textContent=on?'★ Saved':'☆ Save';}
});
}catch(e){}
}
function popStars(url){
try{
Array.prototype.forEach.call(document.querySelectorAll('.star-btn'),function(b){
if(b.getAttribute('data-url')!==url)return;
b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');
setTimeout(function(){b.classList.remove('pop');},520);
});
}catch(e){}
}
function toggleStar(url,title){
url=String(url||'');if(!url)return false;
var l=bookmarks(),prev=l.slice(),ex=l.some(function(b){return b.url===url;});
if(ex){l=l.filter(function(b){return b.url!==url;});}
else{l.unshift({url:url,title:String(title||url),host:hostOf(url),addedAt:Date.now()});}
saveBookmarks(l);syncStars(url);popStars(url);
toast(ex?'Bookmark removed':'Saved to your library',{undo:function(){saveBookmarks(prev);syncStars(url);toast(ex?'Bookmark restored':'Bookmark removed');}});
return !ex;
}
function historyList(){var l=lsGet('px_history',[]);return Array.isArray(l)?l.filter(function(x){return x&&typeof x.q==='string';}):[];}
function addHistory(q,kind){q=String(q||'').trim();if(!q)return;var l=historyList().filter(function(x){return !(x.q===q&&(x.kind||'search')===(kind||'search'));});l.unshift({q:q,kind:kind||'search',at:Date.now()});lsSet('px_history',l.slice(0,150));}
function clearHistory(){lsSet('px_history',[]);}
var toastStack=null;
function ensureToastStack(){
if(!toastStack||!toastStack.parentNode){
toastStack=document.createElement('div');toastStack.className='px-toast-stack';toastStack.setAttribute('aria-live','polite');toastStack.setAttribute('aria-atomic','false');
document.body.appendChild(toastStack);
}
return toastStack;
}
function toast(msg,opts){
opts=opts&&typeof opts==='object'?opts:{error:opts===true};
try{
var _nl=lsGet('px_notifications_v1',[]);if(!Array.isArray(_nl))_nl=[];
_nl.unshift({msg:String(msg==null?'':msg),at:Date.now(),error:!!opts.error});
lsSet('px_notifications_v1',_nl.slice(0,60));
try{window.dispatchEvent(new CustomEvent('px-notify'));}catch(e){}
}catch(e){}
var _dnd=false;try{_dnd=localStorage.getItem('px_notify_dnd')==='1';}catch(e){}
if(_dnd)return null;
var stack=ensureToastStack();
var el=document.createElement('div');el.className='px-toast'+(opts.error?' error':'');
el.setAttribute('role','status');
var text=document.createElement('span');text.className='px-toast-msg';text.textContent=String(msg==null?'':msg);el.appendChild(text);
var duration=Number(opts.duration)||3200;
if(typeof opts.undo==='function'){
var ub=document.createElement('button');ub.type='button';ub.className='px-toast-undo';ub.textContent=opts.undoLabel||'Undo';
ub.addEventListener('click',function(){try{opts.undo();}catch(e){}remove();});
el.appendChild(ub);duration=Number(opts.duration)||5600;
}
var bar=document.createElement('span');bar.className='px-toast-bar';bar.style.animationDuration=duration+'ms';el.appendChild(bar);
stack.appendChild(el);
while(stack.children.length>3)stack.removeChild(stack.firstChild);
requestAnimationFrame(function(){el.classList.add('show');});
var timer=setTimeout(remove,duration);
el.addEventListener('mouseenter',function(){clearTimeout(timer);bar.style.animationPlayState='paused';});
el.addEventListener('mouseleave',function(){bar.style.animationPlayState='running';timer=setTimeout(remove,1100);});
function remove(){clearTimeout(timer);el.classList.remove('show');setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},320);}
return el;
}
function showCopied(el){
if(!el||el.nodeType!==1)return;
if(!el.__pxOrig)el.__pxOrig=el.innerHTML;
el.classList.add('is-copied');
if(el.classList.contains('btn')||el.classList.contains('mini'))el.textContent='✓ Copied';
clearTimeout(el.__pxCopyTimer);
el.__pxCopyTimer=setTimeout(function(){el.classList.remove('is-copied');if(el.__pxOrig!=null&&(el.classList.contains('btn')||el.classList.contains('mini')))el.innerHTML=el.__pxOrig;},1600);
}
function copyText(text,el){
function ok(){toast('Copied to clipboard');showCopied(el);}
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(ok,function(){fallbackCopy(text,el);});}
else fallbackCopy(text,el);
}
function fallbackCopy(text,el){
var ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(ta);ta.select();
var ok=false;try{ok=document.execCommand('copy');}catch(e){}
document.body.removeChild(ta);
if(ok){toast('Copied to clipboard');showCopied(el);}else toast('Copy failed',{error:true});
}
var OFFLINE_CACHE='proxy-offline-v2';
function offlineMeta(){var l=lsGet('px_offline',[]);return Array.isArray(l)?l.filter(function(x){return x&&typeof x.url==='string';}):[];}
function offlineKey(url){return '/__offline__?url='+encodeURIComponent(url);}
function saveOffline(url,title){
if(!('caches' in window)){toast('Offline saving needs HTTPS or localhost',{error:true});return Promise.resolve(false);}
toast('Saving “'+String(title||url).slice(0,40)+'” offline…');
return fetch('/api/article?url='+encodeURIComponent(url)).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(d){
if(!d||!d.article)throw new Error('No article data');
return caches.open(OFFLINE_CACHE).then(function(c){return c.put(offlineKey(url),new Response(JSON.stringify(d.article),{headers:{'content-type':'application/json'}}));});
}).then(function(){
var l=offlineMeta().filter(function(x){return x.url!==url;});
l.unshift({url:url,title:String(title||url),host:hostOf(url),savedAt:Date.now()});
lsSet('px_offline',l.slice(0,200));
try{window.dispatchEvent(new CustomEvent('px-offline-saved'));}catch(e){}
toast('Saved offline — open it from Library',{undo:function(){lsSet('px_offline',offlineMeta().filter(function(x){return x.url!==url;}));if('caches' in window)caches.open(OFFLINE_CACHE).then(function(c){return c.delete(offlineKey(url));}).catch(function(){});toast('Offline copy removed');}});
return true;
}).catch(function(e){toast('Could not save offline: '+String(e.message||e),{error:true});return false;});
}
function readOffline(url){if(!('caches' in window))return Promise.reject(new Error('Cache API not available'));return caches.open(OFFLINE_CACHE).then(function(c){return c.match(offlineKey(url));}).then(function(r){if(!r)throw new Error('This page is no longer in the offline cache');return r.json();});}
function looksLikeUrl(v){var s=String(v||'').trim();if(!s||/\s/.test(s))return false;if(/^https?:\/\//i.test(s))return true;if(/^[a-z0-9-]+(\.[a-z0-9-]+)+([\/:?#].*)?$/i.test(s))return true;if(/^localhost(:\d+)?([\/].*)?$/i.test(s))return true;return false;}
function normalizeUrl(v){v=String(v||'').trim();if(/^https?:\/\//i.test(v))return v;if(looksLikeUrl(v))return 'https://'+v;return null;}
var peekEls=null;
function ensurePeek(){
if(peekEls)return peekEls;
var ov=document.createElement('div');ov.className='peek-overlay';
var dr=document.createElement('aside');dr.className='peek-drawer';dr.setAttribute('aria-label','Page preview');
dr.innerHTML='<div class="peek-grip" aria-hidden="true"></div><div class="peek-head"><span class="peek-eyebrow">Peek preview</span><button type="button" class="peek-close" aria-label="Close preview">✕</button></div><div class="peek-body"></div>';
document.body.appendChild(ov);document.body.appendChild(dr);
ov.addEventListener('click',closePeek);dr.querySelector('.peek-close').addEventListener('click',closePeek);
peekEls={ov:ov,dr:dr,body:dr.querySelector('.peek-body')};return peekEls;
}
function closePeek(){if(!peekEls)return;peekEls.ov.classList.remove('show');peekEls.dr.classList.remove('show');peekEls.dr.style.transform='';}
function peekSkeleton(){
return '<div class="peek-skeleton" aria-hidden="true"><div class="sk-img"></div><div class="sk-line w35"></div><div class="sk-line w85 tall"></div><div class="sk-line w70"></div><div class="sk-line w95"></div><div class="sk-line w60"></div><div class="sk-pills"><span></span><span></span><span></span></div></div><p class="peek-loading-text">Fetching a preview through the proxy…</p>';
}
function peek(url,title){
var e=ensurePeek();e.ov.classList.add('show');e.dr.classList.add('show');e.body.innerHTML=peekSkeleton();
fetch('/api/peek?url='+encodeURIComponent(url)).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
if(!x.ok||!x.d.ok)throw new Error((x.d&&x.d.error)||'Preview failed');
var p=x.d.preview,html='';
if(p.image)html+='<div class="peek-img-wrap"><img class="peek-img" src="'+esc(p.image)+'" alt="" loading="lazy"></div>';
html+='<div class="peek-host">'+esc(p.siteName||hostOf(url))+'</div><h2 class="peek-title">'+esc(p.title||title||'Preview')+'</h2>';
if(p.readingTime)html+='<div class="peek-meta">'+esc(p.readingTime)+' min read · '+esc(p.wordCount||0)+' words</div>';
html+='<p class="peek-text">'+esc(p.excerpt||p.description||'No preview text could be extracted from this page.')+'</p>';
html+='<div class="peek-actions"><a class="btn primary" href="/p/'+esc(url)+'">Open in Cynthia Browser</a><a class="btn" href="/read/'+esc(url)+'">Reader mode</a><button type="button" class="btn star-btn" data-url="'+esc(url)+'" data-title="'+esc(p.title||title||url)+'">☆ Save</button></div><p class="peek-note">Fetched live by the proxy. JavaScript-heavy pages and bot walls may look sparse.</p>';
e.body.innerHTML=html;syncStars(url);
}).catch(function(err){
e.body.innerHTML='<div class="peek-error"><div class="peek-err-orb">!</div><h2>No preview</h2><p>'+esc(err.message||err)+'</p><div class="peek-actions"><a class="btn primary" href="/p/'+esc(url)+'">Open in Cynthia Browser anyway</a></div></div>';
});
}
function summaryRequest(payload,container,opts){
container.classList.add('show');
container.innerHTML='<div class="sum-loading"><div class="spin"></div><p>'+esc(opts&&opts.loading?opts.loading:'Thinking…')+'</p></div><div class="sk-line w95"></div><div class="sk-line w80"></div><div class="sk-line w60"></div>';
var ctrl=null;try{ctrl=new AbortController();}catch(e){}
container.__pxAbort=function(){try{if(ctrl)ctrl.abort();}catch(e){}};
return fetch('/api/summarize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:ctrl?ctrl.signal:undefined}).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
if(!x.ok||!x.d.ok)throw new Error((x.d&&x.d.error)||'Summary request failed');
var d=x.d,html='';
html+='<div class="sum-badge">local summary</div>';
if(d.summary){html+='<div class="sum-summary">'+esc(d.summary)+'</div>';}
if(d.bullets&&d.bullets.length){html+='<ul class="sum-bullets">'+d.bullets.map(function(b){return '<li>'+esc(b)+'</li>';}).join('')+'</ul>';}
if(d.answer){html+='<div class="sum-answer">'+esc(d.answer)+'</div>';}
if(d.citations&&d.citations.length){html+='<div class="sum-cites"><div class="sum-cites-title">Sources from this page</div>'+d.citations.map(function(c){return '<div class="sum-cite"><span class="sum-cite-n">['+esc(c.id)+']</span> '+esc(c.text)+'</div>';}).join('')+'</div>';}
if(d.note){html+='<p class="sum-note">'+esc(d.note)+'</p>';}
if(!d.summary&&!d.answer&&!(d.bullets&&d.bullets.length)){html+='<p class="sum-note">Nothing useful could be extracted. Try again.</p>';}
container.innerHTML=html;container.__pxAbort=null;return d;
}).catch(function(err){if(err&&err.name==='AbortError'){container.innerHTML='<div class="sum-note">Cancelled — the request was aborted.</div>';return;}container.innerHTML='<div class="sum-error">'+esc(err.message||err)+'</div>';});
}
function openAppearance(){
var ex=document.getElementById('px-appearance');if(ex){ex.remove();return;}
var wrap=document.createElement('div');wrap.id='px-appearance';wrap.className='modal-backdrop';
wrap.innerHTML='<div class="modal appearance-modal" role="dialog" aria-modal="true" aria-label="Appearance">'+
'<div class="modal-head"><div><div class="modal-eyebrow">Personalize</div><h2>Appearance</h2></div><button type="button" class="modal-close" aria-label="Close">✕</button></div>'+
'<div class="modal-body">'+
'<div class="appearance-preview" aria-hidden="true"><div class="ap-orb"></div><div class="ap-card"><div class="ap-row"><span class="ap-dot"></span><span class="ap-lines"><i></i><i></i></span></div><div class="ap-search"><span class="ap-ic">⌕</span><span class="ap-pill"></span><span class="ap-btn"></span></div><div class="ap-actions"><span class="ap-mini"></span><span class="ap-mini"></span><span class="ap-mini"></span></div></div><div class="ap-caption">Live preview · liquid glass</div></div>'+
'<div class="field-label">Theme</div><div class="seg glass-seg" id="px-theme-seg"><button type="button" data-theme-opt="system">System</button><button type="button" data-theme-opt="light">Light</button><button type="button" data-theme-opt="dark">Dark</button></div>'+
'<div class="field-label">Accent</div><div class="swatches" id="px-accent-seg"></div>'+
'<div class="field-label">Accessibility</div><div class="a11y-rows">'+
'<button type="button" class="a11y-row" data-a11y-opt="contrast"><span><strong>High contrast</strong><small>Stronger borders, text and focus rings</small></span><span class="switch" aria-hidden="true"></span></button>'+
'<button type="button" class="a11y-row" data-a11y-opt="motion"><span><strong>Reduce motion</strong><small>Disable animations and parallax effects</small></span><span class="switch" aria-hidden="true"></span></button>'+
'<button type="button" class="a11y-row" data-a11y-opt="taps"><span><strong>Larger tap targets</strong><small>Bigger buttons and controls for touch</small></span><span class="switch" aria-hidden="true"></span></button>'+
'</div>'+
'<p class="modal-note">Saved in this browser. Theme, accent and accessibility options apply across Cynthia Browser’s pages and update live above.</p></div></div>';
document.body.appendChild(wrap);
var sw=wrap.querySelector('#px-accent-seg');
Object.keys(ACCENTS).forEach(function(k){var b=document.createElement('button');b.type='button';b.className='swatch';b.setAttribute('data-accent-opt',k);b.title=ACCENTS[k].name;b.setAttribute('aria-label',ACCENTS[k].name);b.style.background='linear-gradient(135deg,'+ACCENTS[k].a+','+ACCENTS[k].b+')';sw.appendChild(b);});
function sync(){
wrap.querySelectorAll('[data-theme-opt]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-theme-opt')===getTheme());});
wrap.querySelectorAll('[data-accent-opt]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-accent-opt')===getAccent());});
var st=a11yState();
wrap.querySelectorAll('[data-a11y-opt]').forEach(function(b){
var k=b.getAttribute('data-a11y-opt');
var on=(k==='contrast'&&st.contrast==='more')||(k==='motion'&&st.motion==='reduce')||(k==='taps'&&st.taps==='large');
b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');
});
}
wrap.querySelectorAll('[data-theme-opt]').forEach(function(b){b.addEventListener('click',function(){setTheme(b.getAttribute('data-theme-opt'));sync();});});
wrap.querySelectorAll('[data-accent-opt]').forEach(function(b){b.addEventListener('click',function(){setAccent(b.getAttribute('data-accent-opt'));sync();});});
wrap.querySelectorAll('[data-a11y-opt]').forEach(function(b){b.addEventListener('click',function(){
var k=b.getAttribute('data-a11y-opt');
var st=a11yState();
if(k==='contrast')setA11y('contrast',st.contrast==='more'?'default':'more');
else if(k==='motion')setA11y('motion',st.motion==='reduce'?'auto':'reduce');
else setA11y('taps',st.taps==='large'?'normal':'large');
sync();
});});
sync();
function close(){wrap.remove();}
wrap.addEventListener('click',function(ev){if(ev.target===wrap)close();});
wrap.querySelector('.modal-close').addEventListener('click',close);
}
var RECENT_KEY='px_recent_cmds';
function recentLabels(){var l=lsGet(RECENT_KEY,[]);return Array.isArray(l)?l.filter(function(x){return typeof x==='string';}).slice(0,5):[];}
function markRecent(label){label=String(label||'');if(!label)return;var l=recentLabels().filter(function(x){return x!==label;});l.unshift(label);lsSet(RECENT_KEY,l.slice(0,5));}
function makeNav(label,hint,icon,href,group){return {label:label,hint:hint,icon:icon,group:group||'Navigate',run:function(){location.href=href;}};}
function paletteCommands(q){
q=String(q||'').trim();
var items=[],url=looksLikeUrl(q)?normalizeUrl(q):null,lower=q.toLowerCase();
var all=[];
if(url){
all.push({label:'Open in Cynthia Browser',hint:url,icon:'↗',group:'Open URL',run:function(){location.href='/p/'+url;}});
all.push({label:'Open in Reader mode',hint:url,icon:'▤',group:'Open URL',run:function(){location.href='/read/'+url;}});
all.push({label:'Open in text-only mode',hint:url,icon:'≡',group:'Open URL',run:function(){location.href='/text/'+url;}});
all.push({label:'Save offline via Reader',hint:url,icon:'⇩',group:'Open URL',run:function(){saveOffline(url,url);closePalette();}});
}
if(q){
all.push({label:'Search for “'+q+'”',hint:'default engine',icon:'⌕',group:'Search',run:function(){location.href='/search?q='+encodeURIComponent(q);}});
Object.keys(ENGINES_CLIENT).forEach(function(id){
all.push({label:'Search with '+ENGINES_CLIENT[id].label,hint:'for “'+q+'”',icon:'⌕',group:'Search',run:function(){location.href='/search?q='+encodeURIComponent(q)+'&engine='+id;}});
});
all.push({label:'Compare Bing vs Wiby',hint:'for “'+q+'”',icon:'⇄',group:'Search',run:function(){location.href='/compare?q='+encodeURIComponent(q)+'&a=bing&b=wiby';}});
}
all.push(makeNav('Home','search the web','⌂','/','Navigate'));
all.push(makeNav('Compare search engines','side by side','⇄','/compare','Navigate'));
all.push(makeNav('Library','bookmarks, history, offline reading','★','/library','Navigate'));
all.push(makeNav('Tools & APIs','bookmarklet, QR, PDF, screenshots, docs','⚙','/tools','Navigate'));
all.push(makeNav('What sites see','your IP vs the proxy’s IP','◉','/whoami','Navigate'));
all.push({label:'Appearance',hint:'theme, accent & accessibility',icon:'🎨',group:'Appearance',run:function(){closePalette();openAppearance();}});
all.push({label:currentTheme()==='light'?'Switch to dark theme':'Switch to light theme',hint:'quick toggle',icon:'◐',group:'Appearance',run:function(){setTheme(currentTheme()==='light'?'dark':'light');closePalette();}});
var incog=false;try{incog=localStorage.getItem('px_incognito')==='1';}catch(e){}
all.push({label:incog?'Turn wipe-on-exit off':'Turn wipe-on-exit on',hint:'incognito mode',icon:'◑',group:'Privacy',run:function(){try{localStorage.setItem('px_incognito',incog?'0':'1');}catch(e){}closePalette();toast('Wipe on exit '+(incog?'disabled':'enabled'));}});
all.push({label:'Clear proxied cookies',hint:'all __p_ cookies this browser holds',icon:'⌫',group:'Privacy',run:function(){
var n=0;try{(document.cookie||'').split(/;\s*/).forEach(function(p){var nm=p.split('=')[0].trim();if(nm.indexOf('__p_')===0){document.cookie=nm+'=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';n++;}});}catch(e){}
closePalette();toast(n?'Cleared '+n+' proxied cookie'+(n===1?'':'s'):'No proxied cookies visible');
}});
try{
if(window.PX&&typeof window.PX.shellCommands==='function'){
var _sh=window.PX.shellCommands(q)||[];
for(var _i=0;_i<_sh.length;_i++){if(_sh[_i])all.push(_sh[_i]);}
}
}catch(e){}
if(lower){
var terms=lower.split(/\s+/).filter(Boolean);
items=all.filter(function(it){var hay=(it.label+' '+it.hint).toLowerCase();return terms.every(function(t){return hay.indexOf(t)>=0;});});
return items.slice(0,16);
}
var recent=recentLabels(),used={};
recent.forEach(function(label){
var hit=all.filter(function(it){return it.label===label;})[0];
if(hit&&!used[hit.label]){used[hit.label]=1;items.push({label:hit.label,hint:hit.hint,icon:hit.icon,group:'Recent',run:hit.run});}
});
all.forEach(function(it){if(!used[it.label]){used[it.label]=1;items.push(it);}});
return items.slice(0,22);
}
var paletteEl=null;
function ensurePalette(){
if(paletteEl)return paletteEl;
var wrap=document.createElement('div');wrap.className='cmdk-backdrop';
wrap.innerHTML='<div class="cmdk" role="dialog" aria-modal="true" aria-label="Command palette">'+
'<div class="cmdk-top"><span class="cmdk-icon">⌘</span><input class="cmdk-input" type="text" placeholder="Search, paste a URL, or jump anywhere…" autocomplete="off" spellcheck="false" aria-label="Command palette input"><kbd>Esc</kbd></div>'+
'<div class="cmdk-preview" id="cmdk-preview" hidden></div>'+
'<div class="cmdk-list" role="listbox"></div>'+
'<div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> run</span><span><kbd>Esc</kbd> close</span><span><kbd>Ctrl/⌘ K</kbd> toggle</span></div>'+
'</div>';
document.body.appendChild(wrap);
paletteEl={wrap:wrap,input:wrap.querySelector('.cmdk-input'),list:wrap.querySelector('.cmdk-list'),preview:wrap.querySelector('.cmdk-preview'),items:[],itemEls:[],sel:0};
wrap.addEventListener('click',function(e){if(e.target===wrap)closePalette();});
paletteEl.input.addEventListener('input',function(){renderPalette();});
paletteEl.input.addEventListener('keydown',function(e){
if(e.key==='ArrowDown'){e.preventDefault();paletteEl.sel=Math.min(paletteEl.items.length-1,paletteEl.sel+1);paintPaletteSelection();}
else if(e.key==='ArrowUp'){e.preventDefault();paletteEl.sel=Math.max(0,paletteEl.sel-1);paintPaletteSelection();}
else if(e.key==='Enter'){e.preventDefault();runPalette();}
else if(e.key==='Tab'){e.preventDefault();if(paletteEl.items.length){paletteEl.input.value=paletteEl.items[paletteEl.sel].label;renderPalette();}}
});
return paletteEl;
}
function colorHue(s){var h=0;s=String(s||'');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360;}
function renderUrlPreview(raw){
if(!paletteEl)return;
var p=paletteEl.preview;
if(!raw||!looksLikeUrl(raw)){p.hidden=true;p.innerHTML='';return;}
var u=normalizeUrl(raw)||raw,host='';try{host=new URL(u).hostname.replace(/^www\./,'');}catch(e){host=raw;}
var init=((host||'?')[0]||'?').toUpperCase();
p.hidden=false;
p.innerHTML='<div class="cmdk-url-card"><span class="favicon" style="--h:'+colorHue(host)+'" aria-hidden="true">'+esc(init)+'</span><div class="cmdk-url-main"><span class="cmdk-url-host">'+esc(host)+'</span><span class="cmdk-url-full">'+esc(u)+'</span></div><div class="cmdk-url-chips"><span class="cmdk-chip accent">Proxied</span><span class="cmdk-chip">Reader</span><span class="cmdk-chip">Text</span></div></div>';
}
function runItem(it){
if(!it)return;
if(it.group!=='Open URL'&&it.group!=='Search'&&it.label!=='Home'&&it.label!=='Compare search engines'&&it.label!=='Library'&&it.label!=='Tools & APIs'&&it.label!=='What sites see')markRecent(it.label);
else if(it.group==='Navigate')markRecent(it.label);
it.run();
}
function renderPalette(){
if(!paletteEl)return;
renderUrlPreview(paletteEl.input.value);
paletteEl.items=paletteCommands(paletteEl.input.value);paletteEl.sel=0;paletteEl.list.innerHTML='';paletteEl.itemEls=[];
if(!paletteEl.items.length){paletteEl.list.innerHTML='<div class="cmdk-empty">No commands match. Press Enter to search the web.</div>';return;}
var lastGroup='';
paletteEl.items.forEach(function(it,idx){
var group=it.group||'Commands';
if(group!==lastGroup){var gl=document.createElement('div');gl.className='cmdk-group-label';gl.textContent=group;paletteEl.list.appendChild(gl);lastGroup=group;}
var b=document.createElement('button');b.type='button';b.className='cmdk-item';b.setAttribute('role','option');b.dataset.idx=String(idx);
b.innerHTML='<span class="cmdk-ic">'+esc(it.icon||'›')+'</span><span class="cmdk-main"><span class="cmdk-label">'+esc(it.label)+'</span><span class="cmdk-hint">'+esc(it.hint||'')+'</span></span><span class="cmdk-enter">↵</span>';
b.addEventListener('click',function(){runItem(it);});
paletteEl.list.appendChild(b);paletteEl.itemEls.push(b);
});
paintPaletteSelection();
}
function paintPaletteSelection(){
if(!paletteEl)return;
paletteEl.itemEls.forEach(function(el,idx){el.classList.toggle('sel',idx===paletteEl.sel);if(idx===paletteEl.sel&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});});
}
function runPalette(){if(!paletteEl)return;var items=paletteEl.items;if(paletteEl.sel>=0&&items[paletteEl.sel]){runItem(items[paletteEl.sel]);return;}var q=paletteEl.input.value.trim();if(q)location.href='/search?q='+encodeURIComponent(q);}
function openPalette(){var p=ensurePalette();p.input.value='';p.wrap.classList.add('show');renderPalette();setTimeout(function(){p.input.focus();},30);}
function closePalette(){if(paletteEl)paletteEl.wrap.classList.remove('show');}
window.PX={esc:esc,lsGet:lsGet,lsSet:lsSet,toast:toast,copyText:copyText,hostOf:hostOf,bookmarks:bookmarks,isStarred:isStarred,syncStars:syncStars,toggleStar:toggleStar,syncFrameTheme:syncFrameTheme,applyTheme:applyTheme,applyAccent:applyAccent,historyList:historyList,addHistory:addHistory,clearHistory:clearHistory,offlineMeta:offlineMeta,saveOffline:saveOffline,readOffline:readOffline,peek:peek,closePeek:closePeek,summaryRequest:summaryRequest,looksLikeUrl:looksLikeUrl,normalizeUrl:normalizeUrl,getTheme:getTheme,setTheme:setTheme,getAccent:getAccent,setAccent:setAccent,openPalette:openPalette,closePalette:closePalette,openAppearance:openAppearance,a11yState:a11yState,setA11y:setA11y};
document.addEventListener('click',function(e){
var t=e.target;if(!t||!t.closest)return;var el;
el=t.closest('[data-open-palette]');if(el){e.preventDefault();openPalette();return;}
el=t.closest('[data-open-appearance]');if(el){e.preventDefault();openAppearance();return;}
el=t.closest('[data-quick-theme]');if(el){e.preventDefault();setTheme(currentTheme()==='light'?'dark':'light');return;}
el=t.closest('.star-btn');if(el){e.preventDefault();toggleStar(el.getAttribute('data-url'),el.getAttribute('data-title')||el.getAttribute('data-url'));return;}
el=t.closest('.peek-btn');if(el){e.preventDefault();peek(el.getAttribute('data-url'),el.getAttribute('data-title'));return;}
el=t.closest('[data-copy]');if(el){e.preventDefault();copyText(el.getAttribute('data-copy'),el);return;}
el=t.closest('[data-save-offline]');if(el){e.preventDefault();if(el.disabled)return;var old=el.__pxOrig||el.textContent;if(!el.__pxOrig)el.__pxOrig=old;el.disabled=true;el.textContent='Saving…';saveOffline(el.getAttribute('data-url'),el.getAttribute('data-title')||el.getAttribute('data-url')).then(function(ok){el.disabled=false;el.textContent=ok?'✓ Saved offline':old;});return;}
},false);
document.addEventListener('keydown',function(e){
if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='K')){e.preventDefault();if(paletteEl&&paletteEl.wrap.classList.contains('show'))closePalette();else openPalette();return;}
if(e.key==='Escape'){closePalette();closePeek();var m=document.getElementById('px-appearance');if(m)m.remove();return;}
var ae=document.activeElement,tag=((ae||{}).tagName||'').toLowerCase();
if(e.key==='/'&&!/^(input|textarea|select)$/.test(tag)&&!(ae&&ae.isContentEditable)&&!(e.ctrlKey||e.metaKey||e.altKey)){var q=document.querySelector('input[name=q]');if(q){e.preventDefault();q.focus();if(q.select)q.select();}}
});
try{applyTheme();applyAccent();applyA11y();syncStars();}catch(e){}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(function(reg){window.__cynthiaSW=reg;var announced=null;function skipWaiting(w){try{w.postMessage({type:'SKIP_WAITING'});}catch(e){}}function ready(w){if(!w||w===announced)return;announced=w;if(!window.PX||!PX.toast){skipWaiting(w);return;}PX.toast('Update ready — refresh to load the new Cynthia Browser',{duration:9000,undoLabel:'Refresh',undo:function(){skipWaiting(w);var done=false;var go=function(){if(done)return;done=true;location.reload();};try{navigator.serviceWorker.addEventListener('controllerchange',go,{once:true});}catch(e){}setTimeout(go,800);}});}if(reg.waiting&&navigator.serviceWorker.controller)skipWaiting(reg.waiting);reg.addEventListener('updatefound',function(){var nw=reg.installing;if(!nw)return;nw.addEventListener('statechange',function(){if(nw.state==='installed'&&navigator.serviceWorker.controller)ready(nw);});});}).catch(function(){});});}
})();
(function(){var chip=document.getElementById('ip-chip'),el=document.getElementById('ip-val');if(!el||!chip)return;function show(ip){if(!ip)return;el.textContent='egress '+ip;chip.hidden=false;}var k='px_egress_v2',c=null;try{c=JSON.parse(sessionStorage.getItem(k)||'null');}catch(e){}if(c&&c.ip&&Date.now()-c.at<600000){show(c.ip);return;}fetch('/api/egress').then(function(r){return r.json();}).then(function(d){if(d&&d.ip){show(d.ip);try{sessionStorage.setItem(k,JSON.stringify({ip:d.ip,at:Date.now()}));}catch(e){}}}).catch(function(){});})();
(function(){
'use strict';
function $(s,c){return (c||document).querySelector(s);}
function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
function store(k,d){try{var v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}}
function storeSet(k,v){try{localStorage.setItem(k,String(v));}catch(e){}}
function reduced(){try{return document.documentElement.getAttribute('data-motion')==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}}
try{
$$('.results > li, .media-grid > li, .news-list > li, .quick-tiles > .qtile, .features > .feature, .tool-grid > .tool-card').forEach(function(el,i){el.style.setProperty('--i',String(Math.min(i,12)));});
}catch(e){}
try{
var rot=$$('[data-rotate-placeholder]');
if(rot.length){
var phrases=['Search the web or paste a URL…','Try “best mechanical keyboards”…','Paste https://example.com…','Search Wikipedia for anything…','Open a page in Reader mode…','Compare Bing vs Wiby…'];
var rIdx=0;
setInterval(function(){
if(reduced())return;
var inp=rot[0];
if(document.activeElement===inp||(inp.value&&inp.value.length))return;
rIdx=(rIdx+1)%phrases.length;
rot.forEach(function(el){el.classList.add('ph-swap');});
setTimeout(function(){rot.forEach(function(el){el.placeholder=phrases[rIdx];el.classList.remove('ph-swap');});},190);
},3400);
}
}catch(e){}
try{
var topbar=$('.topbar');
if(topbar){
var onScroll=function(){topbar.classList.toggle('scrolled', (window.scrollY||window.pageYOffset||0)>26);};
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
}
}catch(e){}
try{
var path=location.pathname;
$$('.mobile-dock a').forEach(function(a){
var href=a.getAttribute('href');
var active=href==='/'?(path==='/'||path.indexOf('/search')===0||path.indexOf('/read/')===0||path.indexOf('/p/')===0):path.indexOf(href)===0;
a.classList.toggle('active',active);
});
}catch(e){}
try{
document.addEventListener('click',function(e){
var el=e.target.closest&&e.target.closest('[data-focus-search]');
if(!el)return;e.preventDefault();
var q=$('#q');
if(q){q.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'center'});setTimeout(function(){q.focus();},reduced()?0:220);}
});
}catch(e){}
try{
function applyViewPrefs(){
var density=store('px_density','comfortable');
$$('[data-density-opt]').forEach(function(b){var on=b.getAttribute('data-density-opt')===density;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');});
$$('[data-view-container]').forEach(function(c){
var kind=c.getAttribute('data-view-container');
c.classList.toggle('compact',density==='compact');
if(kind==='images'){
var v=store('px_view_images','grid');
c.classList.toggle('masonry',v==='masonry');
c.classList.toggle('view-grid',v==='grid');
}else if(kind==='news'){
var v2=store('px_view_news','list');
c.classList.toggle('view-grid',v2==='grid');
c.classList.toggle('view-list',v2==='list');
}
});
$$('[data-view-opt]').forEach(function(b){
var k=b.getAttribute('data-view-kind');
var cur=k==='images'?store('px_view_images','grid'):store('px_view_news','list');
var on=b.getAttribute('data-view-opt')===cur;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');
});
document.body.setAttribute('data-density',density);
}
document.addEventListener('click',function(e){
var el=e.target.closest&&e.target.closest('[data-density-opt]');
if(el){storeSet('px_density',el.getAttribute('data-density-opt'));applyViewPrefs();return;}
el=e.target.closest&&e.target.closest('[data-view-opt]');
if(el){var k=el.getAttribute('data-view-kind');storeSet(k==='images'?'px_view_images':'px_view_news',el.getAttribute('data-view-opt'));applyViewPrefs();return;}
});
window.addEventListener('pageshow',applyViewPrefs);
applyViewPrefs();
}catch(e){}
try{
var loader=document.createElement('div');loader.id='px-page-loader';loader.className='page-loader';loader.setAttribute('aria-hidden','true');
loader.innerHTML='<div class="page-loader-bar"><span></span></div><div class="page-loader-inner"><div class="sk-line w25"></div><div class="sk-line w55 tall"></div><div class="loader-cards"><div class="loader-card"><span class="sk-avatar"></span><span class="sk-col"><i class="sk-line w75"></i><i class="sk-line w95"></i><i class="sk-line w45"></i></span></div><div class="loader-card"><span class="sk-avatar"></span><span class="sk-col"><i class="sk-line w65"></i><i class="sk-line w90"></i><i class="sk-line w50"></i></span></div><div class="loader-card"><span class="sk-avatar"></span><span class="sk-col"><i class="sk-line w80"></i><i class="sk-line w85"></i><i class="sk-line w40"></i></span></div></div></div>';
document.body.appendChild(loader);
var loaderTimer=null;
var vtOk=false;try{vtOk=!!(window.CSS&&CSS.supports&&CSS.supports('view-transition-name: none'));}catch(e){}
function showLoader(force){ if(reduced()||(vtOk&&!force))return; loader.classList.add('show'); document.documentElement.classList.add('is-loading'); clearTimeout(loaderTimer); loaderTimer=setTimeout(hideLoader,9000); }
function hideLoader(){ loader.classList.remove('show'); document.documentElement.classList.remove('is-loading'); clearTimeout(loaderTimer); }
window.addEventListener('pageshow',hideLoader);
window.addEventListener('beforeunload',function(){  });
document.addEventListener('submit',function(e){
var f=e.target;if(!f||f.tagName!=='FORM')return;
if(f.target&&f.target!=='_self')return;
if(f.id==='qa-form'||f.id==='qr-form'||f.hasAttribute('data-no-loader'))return;
if(vtOk){try{sessionStorage.setItem('px_vt_nav','1');}catch(err){}}
showLoader();
},true);
document.addEventListener('click',function(e){
if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
if(a.target&&a.target!=='_self')return;
if(a.hasAttribute('download')||a.hasAttribute('data-no-loader'))return;
if(a.closest('.lightbox')||a.closest('.peek-drawer')||a.closest('.cmdk')||a.closest('.offline-overlay'))return;
if(a.closest('.media-grid.images .media-thumb')&&a.hasAttribute('data-lightbox'))return;
var href=a.getAttribute('href');if(!href||href.charAt(0)==='#'||/^(javascript|mailto|tel|blob|data):/i.test(href))return;
var u;try{u=new URL(a.href,location.href);}catch(err){return;}
if(u.origin!==location.origin)return;
if(u.pathname===location.pathname&&u.search===location.search&&u.hash)return;
var external=/^/(p|text|download)//.test(u.pathname);
if(vtOk&&!external){try{sessionStorage.setItem('px_vt_nav','1');}catch(err){}}
showLoader(external);
},false);
}catch(e){}
try{
var pDr=null,pStart=0,pCur=0,pDrag=false;
document.addEventListener('pointerdown',function(e){
var d=e.target.closest&&e.target.closest('.peek-drawer');if(!d||window.innerWidth>720)return;
if(!e.target.closest('.peek-grip, .peek-head'))return;
pDr=d;pStart=e.clientY;pCur=0;pDrag=true;d.classList.add('dragging');
try{d.setPointerCapture(e.pointerId);}catch(err){}
});
document.addEventListener('pointermove',function(e){
if(!pDrag||!pDr)return;
var dy=Math.max(0,e.clientY-pStart);pCur=dy;pDr.style.transform='translateY('+dy+'px)';
});
function endPeekDrag(){
if(!pDrag||!pDr)return;
pDrag=false;pDr.classList.remove('dragging');pDr.style.transform='';
var close=pCur>88;pDr=null;
if(close&&window.PX)window.PX.closePeek();
}
document.addEventListener('pointerup',endPeekDrag);
document.addEventListener('pointercancel',endPeekDrag);
}catch(e){}
try{
var readerBody=$('.reader-body');
if(readerBody){
var toc=$('#reader-toc');var heads=$$('h2,h3',readerBody).filter(function(h){return (h.textContent||'').trim().length>1;});
if(toc&&heads.length){
var tocTitle=document.createElement('div');tocTitle.className='toc-title';tocTitle.textContent='On this page';toc.appendChild(tocTitle);
var tocList=document.createElement('div');tocList.className='toc-list';toc.appendChild(tocList);
heads.forEach(function(h,i){
if(!h.id)h.id='reader-sec-'+i;
var a=document.createElement('a');a.href='#'+h.id;a.className='toc-link'+(h.tagName==='H3'?' sub':'');a.textContent=h.textContent.trim();
a.addEventListener('click',function(ev){ev.preventDefault();h.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'});toc.classList.remove('open');try{history.replaceState(null,'','#'+h.id);}catch(e){};setTocActive(i);});
tocList.appendChild(a);
});
var tocLinks=$$('.toc-link',toc);
function setTocActive(i){tocLinks.forEach(function(l,idx){l.classList.toggle('active',idx===i);});}
var tocBtn=$('[data-toc-toggle]');
if(tocBtn)tocBtn.addEventListener('click',function(){toc.classList.toggle('open');tocBtn.setAttribute('aria-expanded',toc.classList.contains('open')?'true':'false');});
var tocCur=-1;
function onTocScroll(){
var y=(window.scrollY||window.pageYOffset||0)+150,idx=0;
heads.forEach(function(h,i){if(h.getBoundingClientRect().top+window.scrollY<=y)idx=i;});
if(idx!==tocCur){tocCur=idx;setTocActive(idx);}
}
window.addEventListener('scroll',onTocScroll,{passive:true});
setTimeout(onTocScroll,60);
}
var fill=$('#reader-progress-fill'),leftEl=$('#reader-left'),meta=$('#reader-meta');
var metaText=meta?meta.textContent:'';
var readingTime=parseInt((metaText.match(/(\d+)\s*min read/)||[])[1]||'1',10)||1;
function onProgress(){
var rect=readerBody.getBoundingClientRect(),top=rect.top+(window.scrollY||window.pageYOffset||0),height=Math.max(1,rect.height),vh=window.innerHeight||800;
var progress=Math.max(0,Math.min(1,((window.scrollY||window.pageYOffset||0)+vh*0.5-top)/height));
if(fill)fill.style.width=(progress*100).toFixed(1)+'%';
if(leftEl)leftEl.textContent=progress>=0.985?' · finished':' · '+Math.max(0,Math.ceil(readingTime*(1-progress)))+' min left';
}
function applyReaderPrefs(){
var font=store('px_reader_font','serif'),width=store('px_reader_width','narrow'),paper=store('px_reader_paper','auto');
var scale=parseFloat(store('px_reader_scale','1'));if(!isFinite(scale))scale=1;scale=Math.max(0.85,Math.min(1.45,scale));
var r=document.documentElement;
r.setAttribute('data-reader-font',font);r.setAttribute('data-reader-width',width);r.setAttribute('data-reader-paper',paper);r.style.setProperty('--reader-scale',String(scale));
$$('[data-reader-font]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-reader-font')===font);});
$$('[data-reader-width]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-reader-width')===width);});
$$('[data-reader-paper]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-reader-paper')===paper);});
}
var focusExit=null;
function toggleFocus(){
var on=document.body.classList.toggle('reader-focus');
if(on){
if(!focusExit){focusExit=document.createElement('button');focusExit.type='button';focusExit.className='focus-exit';focusExit.innerHTML='<span>✕</span> Exit focus';focusExit.addEventListener('click',toggleFocus);document.body.appendChild(focusExit);}
focusExit.classList.add('show');
}else if(focusExit){focusExit.classList.remove('show');}
$$('[data-focus-mode]').forEach(function(b){b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
document.addEventListener('click',function(e){
var el=e.target.closest&&e.target.closest('[data-reader-font],[data-reader-width],[data-reader-paper],[data-reader-size],[data-focus-mode]');
if(!el)return;
if(el.hasAttribute('data-reader-font')){storeSet('px_reader_font',el.getAttribute('data-reader-font'));applyReaderPrefs();}
else if(el.hasAttribute('data-reader-width')){storeSet('px_reader_width',el.getAttribute('data-reader-width'));applyReaderPrefs();}
else if(el.hasAttribute('data-reader-paper')){storeSet('px_reader_paper',el.getAttribute('data-reader-paper'));applyReaderPrefs();}
else if(el.hasAttribute('data-reader-size')){var cur=parseFloat(store('px_reader_scale','1'))||1;cur+=el.getAttribute('data-reader-size')==='+'?0.08:-0.08;cur=Math.max(0.85,Math.min(1.45,Math.round(cur*100)/100));storeSet('px_reader_scale',String(cur));applyReaderPrefs();}
else if(el.hasAttribute('data-focus-mode')){toggleFocus();}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.body.classList.contains('reader-focus'))toggleFocus();});
window.addEventListener('scroll',onProgress,{passive:true});window.addEventListener('resize',onProgress);
applyReaderPrefs();onProgress();
}
}catch(e){}
try{
var grid=$('.media-grid.images');
if(grid){
var cards=$$('.media-card',grid).filter(function(c){return c.querySelector('.media-thumb img');});
if(cards.length){
var lb=document.createElement('div');lb.className='lightbox';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Image viewer');lb.hidden=true;
lb.innerHTML='<div class="lightbox-backdrop" data-lb-close></div><div class="lightbox-shell"><div class="lightbox-top"><span class="lightbox-count"></span><button type="button" class="lightbox-btn" data-lb-close aria-label="Close image viewer">✕</button></div><div class="lightbox-stage"><button type="button" class="lightbox-nav prev" aria-label="Previous image">‹</button><div class="lightbox-img-wrap"><img class="lightbox-img" alt=""></div><button type="button" class="lightbox-nav next" aria-label="Next image">›</button></div><div class="lightbox-info"><span class="favicon lightbox-fav" aria-hidden="true"></span><div class="lightbox-meta"><strong class="lightbox-title"></strong><span class="lightbox-host"></span></div><a class="btn primary small lightbox-open" target="_blank" rel="noopener">Open result ↗</a></div></div>';
document.body.appendChild(lb);
var lbImg=lb.querySelector('.lightbox-img'),lbTitle=lb.querySelector('.lightbox-title'),lbHost=lb.querySelector('.lightbox-host'),lbCount=lb.querySelector('.lightbox-count'),lbFav=lb.querySelector('.lightbox-fav'),lbOpen=lb.querySelector('.lightbox-open');
var lbIdx=0,lbZoom=false;
function showSlide(i){
lbIdx=(i+cards.length)%cards.length;var c=cards[lbIdx],im=c.querySelector('.media-thumb img');
var title=(c.querySelector('.media-title')||{}).textContent||im.alt||'Image';
var host=(c.querySelector('.media-host')||{}).textContent||'';
lbImg.src=im.currentSrc||im.src;lbImg.alt=title;lbTitle.textContent=title;lbHost.textContent=host;lbCount.textContent=(lbIdx+1)+' / '+cards.length;
var link=c.querySelector('.media-title')||c.querySelector('.media-thumb');lbOpen.href=link?link.getAttribute('href'):'#';
lbFav.textContent=(host.replace(/^www\./,'')[0]||'?').toUpperCase();
var h=0;for(var k=0;k<host.length;k++)h=(h*31+host.charCodeAt(k))>>>0;lbFav.style.setProperty('--h',String(h%360));
lbZoom=false;lbImg.classList.remove('zoomed');
}
function openLb(i){showSlide(i);lb.hidden=false;requestAnimationFrame(function(){lb.classList.add('show');});document.body.classList.add('lightbox-open');}
function closeLb(){lb.classList.remove('show');document.body.classList.remove('lightbox-open');setTimeout(function(){lb.hidden=true;},230);}
cards.forEach(function(c,i){var th=c.querySelector('.media-thumb');if(!th)return;th.setAttribute('data-lightbox','1');th.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openLb(i);});});
lb.addEventListener('click',function(e){
if(e.target.closest('[data-lb-close]')){closeLb();return;}
var nav=e.target.closest('.lightbox-nav');if(nav){showSlide(lbIdx+(nav.classList.contains('next')?1:-1));return;}
if(e.target===lbImg||e.target.closest('.lightbox-img-wrap')){lbZoom=!lbZoom;lbImg.classList.toggle('zoomed',lbZoom);}
});
document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')closeLb();else if(e.key==='ArrowRight')showSlide(lbIdx+1);else if(e.key==='ArrowLeft')showSlide(lbIdx-1);});
}
}
}catch(e){}
try{
var ribbon=$('#px-offline-ribbon');
function syncNet(){
var off=!navigator.onLine;
if(ribbon)ribbon.hidden=!off;
document.body.classList.toggle('is-offline',off);
}
window.addEventListener('online',function(){syncNet();if(window.PX)window.PX.toast('Back online');});
window.addEventListener('offline',function(){syncNet();if(window.PX)window.PX.toast('Offline — saved items are still available',{duration:4200});});
syncNet();
}catch(e){}
try{
var standalone=false;try{standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){}
var installed=standalone||store('px_installed','0')==='1';
function addInstalledChip(){
if(!installed)return;
var chips=$('.topbar .chips');
if(chips&&!chips.querySelector('.installed-chip')){
var chip=document.createElement('span');chip.className='chip installed-chip';chip.innerHTML='<span class="check">✓</span> Installed';chips.appendChild(chip);
}
}
addInstalledChip();
if(installed&&/^\/(library|tools)/.test(location.pathname)){
var head=$('.results-head');
if(head&&!head.querySelector('.installed-banner')){
var banner=document.createElement('div');banner.className='installed-banner';banner.innerHTML='<span class="check">✓</span> Cynthia Browser is installed on this device — the app shell and offline reading list are ready.';
head.appendChild(banner);
}
}
var installEl=null,deferred=null;
function buildInstall(state){
if(!installEl){installEl=document.createElement('div');installEl.id='px-install-prompt';installEl.className='install-prompt';document.body.appendChild(installEl);}
installEl.setAttribute('data-state',state||'prompt');
if(state==='installed'){
installEl.innerHTML='<span class="install-ico ok">✓</span><div class="install-txt"><strong>Cynthia Browser installed</strong><span>It is ready in your dock or home screen.</span></div><button type="button" class="install-close" aria-label="Dismiss">✕</button>';
}else{
installEl.innerHTML='<span class="install-logo"><img class="install-img" src="/icon.svg" width="36" height="36" alt=""></span><div class="install-txt"><strong>Install Cynthia Browser</strong><span>A premium app icon in your dock or home screen.</span></div><button type="button" class="btn primary small install-action">Install</button><button type="button" class="install-close" aria-label="Dismiss">✕</button>';
}
installEl.querySelector('.install-close').addEventListener('click',function(){
installEl.classList.remove('show');try{sessionStorage.setItem('px_install_dismissed','1');}catch(e){};storeSet('px_install_dismissed_at',String(Date.now()));
setTimeout(function(){if(installEl&&installEl.parentNode)installEl.parentNode.removeChild(installEl);installEl=null;},320);
});
var act=installEl.querySelector('.install-action');
if(act)act.addEventListener('click',function(){
if(!deferred)return;act.disabled=true;act.textContent='Installing…';
var dp=deferred;deferred.prompt();
dp.userChoice.then(function(choice){
var accepted=choice&&choice.outcome==='accepted';deferred=null;
if(accepted){markInstalled();}else if(installEl){installEl.classList.remove('show');}
}).catch(function(){act.disabled=false;act.textContent='Install';});
});
requestAnimationFrame(function(){if(installEl)installEl.classList.add('show');});
}
function markInstalled(){
installed=true;storeSet('px_installed','1');addInstalledChip();
if(installEl)buildInstall('installed');
if(window.PX)window.PX.toast('Cynthia Browser installed');
}
window.addEventListener('beforeinstallprompt',function(e){
e.preventDefault();deferred=e;
if(installed)return;
try{if(sessionStorage.getItem('px_install_dismissed')==='1')return;}catch(err){}
var last=parseInt(store('px_install_dismissed_at','0'),10)||0;
if(Date.now()-last<7*86400000)return;
setTimeout(function(){if(deferred&&!installed)buildInstall('prompt');},900);
});
window.addEventListener('appinstalled',markInstalled);
}catch(e){}
try{
var glowSel='.result,.feature,.tool-card,.lib-card,.media-card,.seen-card';
var pEvt=null,pRaf=0;
function paintPointer(){
pRaf=0;if(!pEvt)return;
var e=pEvt;if(reduced())return;
var x=e.clientX,y=e.clientY;
var el=e.target&&e.target.closest?e.target.closest(glowSel):null;
if(el){var r=el.getBoundingClientRect();el.style.setProperty('--mx',(x-r.left).toFixed(0)+'px');el.style.setProperty('--my',(y-r.top).toFixed(0)+'px');}
}
document.addEventListener('pointermove',function(e){
if(e.pointerType==='touch')return;
pEvt=e;if(!pRaf)pRaf=requestAnimationFrame(paintPointer);
},{passive:true});
}catch(e){}
})();
(function(){
if(window.__pxMotionReady)return;
window.__pxMotionReady=true;
var doc=document,root=doc.documentElement;
var rmq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
function isReduced(){
if(root.getAttribute('data-motion')==='reduce')return true;
if(root.getAttribute('data-perf')==='low')return true;
return !!(rmq&&rmq.matches);
}
function all(sel){
try{return Array.prototype.slice.call(doc.querySelectorAll(sel));}catch(e){return [];}
}
var HOST_SEL='.result,.feature,.tool-card,.lib-card,.lib-item,.lib-empty,.qtile,.c-welcome,.c-board-row,.c-app-card,.c-dl-card,.b-ov-card,.media-card,.news-item,.seen-card,.share-card,.error-card';
var PSEUDO_SPOT='.result,.feature,.tool-card,.lib-card';
function ensureSpot(el){
if(el.matches&&el.matches(PSEUDO_SPOT))return;
var first=el.firstElementChild;
if(first&&first.classList&&first.classList.contains('px-spot'))return;
var sp=doc.createElement('span');
sp.className='px-spot';
sp.setAttribute('aria-hidden','true');
try{el.insertBefore(sp,first||null);}catch(e){}
}
function addHosts(){
all(HOST_SEL).forEach(function(el){
if(!el.classList.contains('px-host')){
el.classList.add('px-host');
try{if(getComputedStyle(el).position==='static')el.classList.add('px-host-rel');}catch(e){el.classList.add('px-host-rel');}
}
ensureSpot(el);
});
}
function indexLists(){
all('.c-tiles > .c-tile').forEach(function(el,i){el.style.setProperty('--i',String(i));});
all('.nt-shortcuts > .nt-shortcut').forEach(function(el,i){el.style.setProperty('--i',String(i));});
all('.c-board-row').forEach(function(el,i){el.style.setProperty('--i',String(Math.min(i,10)));});
all('.b-overview .b-ov-card').forEach(function(el,i){el.style.setProperty('--i',String(Math.min(i,10)));});
}
var seenTabs={};
function markNewTabs(){
if(isReduced())return;
var tabs=all('#browser-tabs .btab[data-tab-id]');
tabs.forEach(function(t){
var id=t.getAttribute('data-tab-id')||'';
if(!id||seenTabs[id])return;
seenTabs[id]=1;
t.classList.add('px-tab-new');
setTimeout(function(){t.classList.remove('px-tab-new');},680);
});
}
var REVEAL_SEL='.results-head,.result,.lib-item,.lib-empty,.media-card,.news-item,.seen-card,.share-card,.reader-body>p,.reader-body>h2,.reader-body>h3,.reader-body>ul,.reader-body>pre,.reader-body>figure';
var io=null;
if('IntersectionObserver' in window&&!isReduced()){
io=new IntersectionObserver(function(entries){
var n=0;
entries.forEach(function(en){
if(!en.isIntersecting)return;
var el=en.target;
var d=Math.min(n++,8)*55;
el.style.setProperty('--pxd',d+'ms');
el.classList.add('px-in');
try{io.unobserve(el);}catch(e){}
setTimeout(function(){
el.classList.remove('px-prep','px-in');
el.style.removeProperty('--pxd');
el.setAttribute('data-px-done','1');
},1500);
});
},{rootMargin:'0px 0px -5% 0px',threshold:0.05});
}
function prepReveals(){
if(!io)return;
all(REVEAL_SEL).forEach(function(el){
if(el.classList.contains('px-prep')||el.getAttribute('data-px-done')==='1')return;
el.classList.add('px-prep');
try{io.observe(el);}catch(e){el.classList.remove('px-prep');}
});
}
var scrollBar=null;
function updateScrollBar(){
if(!scrollBar)return;
var docEl=doc.documentElement;
var body=doc.body||docEl;
var max=Math.max(docEl.scrollHeight||0,body.scrollHeight||0)-window.innerHeight;
if(max<=40){scrollBar.style.width='0px';scrollBar.classList.remove('on');return;}
var y=window.scrollY||window.pageYOffset||docEl.scrollTop||0;
var p=Math.max(0,Math.min(1,y/max));
scrollBar.style.width=(p*100).toFixed(2)+'%';
if(y>24)scrollBar.classList.add('on');else scrollBar.classList.remove('on');
}
function ensureScrollBar(){
if(scrollBar||isReduced())return;
try{
scrollBar=doc.createElement('div');
scrollBar.id='pxm-scroll';
scrollBar.setAttribute('aria-hidden','true');
(doc.body||root).appendChild(scrollBar);
updateScrollBar();
}catch(e){scrollBar=null;}
}
var pending=false;
function enhance(){
if(pending)return;
pending=true;
ensureScrollBar();
var run=function(){
pending=false;
addHosts();
indexLists();
markNewTabs();
prepReveals();
updateScrollBar();
};
if(window.requestAnimationFrame)requestAnimationFrame(run);else setTimeout(run,16);
}
var schedule=null;
function scheduleEnhance(){
if(schedule)return;
schedule=setTimeout(function(){schedule=null;enhance();},70);
}
enhance();
doc.addEventListener('DOMContentLoaded',enhance);
window.addEventListener('load',enhance);
window.addEventListener('scroll',updateScrollBar,{passive:true});
window.addEventListener('resize',updateScrollBar,{passive:true});
setTimeout(enhance,320);
setTimeout(enhance,900);
setTimeout(enhance,1900);
if('MutationObserver' in window&&doc.body){
try{
var mo=new MutationObserver(function(muts){
for(var i=0;i<muts.length;i++){
var m=muts[i];
if(m.type!=='childList'||!m.addedNodes||!m.addedNodes.length)continue;
for(var j=0;j<m.addedNodes.length;j++){
var n=m.addedNodes[j];
if(!n||n.nodeType!==1)continue;
if(n.classList&&(n.classList.contains('px-spot')||n.classList.contains('px-ripple')))continue;
if(n.id==='pxm-scroll')continue;
scheduleEnhance();
return;
}
}
});
mo.observe(doc.body,{childList:true,subtree:true});
}catch(e){}
}
doc.addEventListener('pointermove',function(ev){
if(ev.pointerType==='touch'||isReduced())return;
var t=ev.target;
var host=t&&t.closest?t.closest('.px-host'):null;
if(!host)return;
var first=host.firstElementChild;
if(!first||!first.classList||!first.classList.contains('px-spot'))return;
var r=host.getBoundingClientRect();
first.style.setProperty('--px-mx',(ev.clientX-r.left)+'px');
first.style.setProperty('--px-my',(ev.clientY-r.top)+'px');
},{passive:true});
var RIPPLE_SEL='.btn,.mini,.iconbtn,.navlink,.lib-tab,.c-nav-pill,.c-icon-btn,.bmi,.os-item,.seg button,.mobile-dock a,.pager .btn';
doc.addEventListener('pointerdown',function(ev){
if(ev.button!==0&&ev.pointerType!=='touch')return;
if(isReduced())return;
var t=ev.target;
var el=t&&t.closest?t.closest(RIPPLE_SEL):null;
if(!el)return;
try{
var r=el.getBoundingClientRect();
var size=Math.max(r.width,r.height)*1.15;
if(size<8)return;
var sp=doc.createElement('span');
sp.className='px-ripple';
sp.style.width=sp.style.height=size+'px';
sp.style.left=(ev.clientX-r.left-size/2)+'px';
sp.style.top=(ev.clientY-r.top-size/2)+'px';
el.appendChild(sp);
setTimeout(function(){if(sp.parentNode)sp.parentNode.removeChild(sp);},760);
}catch(e){}
},{passive:true});
})();