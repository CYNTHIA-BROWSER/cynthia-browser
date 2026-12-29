(function(){
var form=document.getElementById('home-search');if(!form)return;var input=form.querySelector('input[name=q]');if(!input)return;
form.addEventListener('submit',function(){var v=input.value.trim();if(!v)return;try{if(!(window.PX&&window.PX.isIncognito&&window.PX.isIncognito()))window.PX.addHistory(v,window.PX.looksLikeUrl(v)?'url':'search');}catch(e){}});
var rec=document.getElementById('recent');
function render(){if(!rec)return;try{if(window.PX&&window.PX.isIncognito&&window.PX.isIncognito()){rec.hidden=true;rec.innerHTML='';return;}}catch(e){}var list=[];try{list=window.PX.historyList().slice(0,6);}catch(e){}rec.innerHTML='';if(!list.length){rec.hidden=true;return;}rec.hidden=false;var lab=document.createElement('span');lab.className='recent-label';lab.textContent='Recent:';rec.appendChild(lab);list.forEach(function(x){var b=document.createElement('button');b.type='button';b.className='hint';b.textContent=x.q.length>32?x.q.slice(0,29)+'\u2026':x.q;b.title=x.q;b.addEventListener('click',function(){input.value=x.q;if(form.requestSubmit)form.requestSubmit();else form.submit();});rec.appendChild(b);});var c=document.createElement('button');c.type='button';c.className='recent-clear';c.textContent='clear';c.addEventListener('click',function(){try{window.PX.clearHistory();}catch(e){}render();});rec.appendChild(c);}
document.querySelectorAll('.hint[data-q]').forEach(function(b){b.addEventListener('click',function(){input.value=b.getAttribute('data-q');if(form.requestSubmit)form.requestSubmit();else form.submit();});});
render();
})();
(function(){
'use strict';
var root=document.getElementById('browser');if(!root)return;
(function(){
function frameContains(el,src,depth){
try{
if(!el||!el.contentWindow)return false;
if(el.contentWindow===src)return true;
if(depth>12||!el.contentDocument)return false;
var fs=el.contentDocument.querySelectorAll('iframe,frame');
for(var i=0;i<fs.length;i++){if(frameContains(fs[i],src,depth+1))return true;}
}catch(e){}
return false;
}
function topFrameFor(src){
try{
var panes=document.getElementById('browser-panes');if(!panes||!src)return null;
var tabs=panes.querySelectorAll('iframe.bframe');
for(var i=0;i<tabs.length;i++){
var f=tabs[i];
if(frameContains(f,src,0))return f.contentWindow;
}
}catch(e){}
return null;
}
window.addEventListener('message',function(ev){
try{
if(!ev||!ev.source||ev.source===window)return;
var topWin=topFrameFor(ev.source);if(!topWin)return;
var data=ev.data,origin=ev.origin||'';
var make=function(){
try{
var o={data:data,origin:origin,source:ev.source,lastEventId:ev.lastEventId||''};
if(ev.ports&&ev.ports.length)o.ports=ev.ports;
return new MessageEvent('message',o);
}catch(e){
var m=new MessageEvent('message',{data:data,origin:origin});
try{Object.defineProperty(m,'source',{value:ev.source});}catch(_e){}
try{Object.defineProperty(m,'ports',{value:ev.ports||[]});}catch(_e2){}
return m;
}
};
var m=make();
setTimeout(function(){try{topWin.dispatchEvent(m);}catch(e){}},0);
}catch(e){}
},false);
})();
var PX=window.PX||{};
var tabsEl=document.getElementById('browser-tabs');
var panesEl=document.getElementById('browser-panes');
var startEl=document.getElementById('browser-start');
var omni=document.getElementById('b-omnibox');
var omniWrap=document.getElementById('b-omni-wrap');
var addr=document.getElementById('b-url');
var sec=document.getElementById('b-sec');
var badge=document.getElementById('b-mode');
var privateBadge=document.getElementById('b-private');
var starBtn=document.getElementById('b-star');
var readerBtn=document.getElementById('b-reader');
var loadbar=document.getElementById('b-loadbar');
var backBtn=document.getElementById('b-back');
var fwdBtn=document.getElementById('b-forward');
var reloadBtn=document.getElementById('b-reload');
var homeBtn=document.getElementById('b-home');
var newBtn=document.getElementById('b-newtab');
var brandBtn=document.getElementById('b-brand');
var focusBtn=document.getElementById('b-focus');
var menuBtn=document.getElementById('b-menu');
var menuPop=document.getElementById('b-menu-pop');
var ctxPop=document.getElementById('b-ctx');
var findBar=document.getElementById('b-find');
var findInput=document.getElementById('b-find-input');
var findCount=document.getElementById('b-find-count');
var findPrev=document.getElementById('b-find-prev');
var findNext=document.getElementById('b-find-next');
var findClose=document.getElementById('b-find-close');
var restoreBtn=document.getElementById('b-restore');
var overview=document.getElementById('b-overview');
var overviewGrid=document.getElementById('b-overview-grid');
var overviewTitle=document.getElementById('b-overview-title');
var drawer=document.getElementById('b-sum-drawer');
var drawerBody=document.getElementById('b-sum-body');
var drawerSub=document.getElementById('b-sum-sub');
var drawerClose=document.getElementById('b-sum-close');
var sumForm=document.getElementById('b-sum-form');
var sumQ=document.getElementById('b-sum-q');
var sumBtn=document.getElementById('b-sum-btn');
var suggestEl=document.getElementById('b-suggest');
if(!tabsEl||!panesEl||!omni||!addr)return;
var STORE='px_browser_tabs_v1';
var CLOSED_STORE='px_browser_closed_v1';
var ENGINE_STORE='px_default_engine';
var SESSION_STORE='px_sessions_v1';
var QUEUE_STORE='px_reading_queue_v1';
var seq=1;
var state={tabs:[],active:null,home:false};
var closed=[];
var sessions=[];
var queue=[];
var menuSelection='';
var keysEl=null;
var saveTimer=0;
var booting=true;
var dragTabId=null;
var ctxTargetId=null;
var focusMode=false;
var summaryContext={url:'',title:'',text:''};
var jarMode='normal';
var jarBox={normalJar:null,privateJar:null};
var suggestItems=[];
var suggestIndex=-1;
var findState={open:false,marks:[],idx:-1,query:'',doc:null,regex:false};
var splitId=null;
var listCache={at:0,bm:[],hist:[]};
var sugTimer=0;
var findTimer=0;
function getLists(){
var now=Date.now();
if(now-listCache.at>1500){
try{listCache.bm=PX.bookmarks?PX.bookmarks():[];}catch(e){listCache.bm=[];}
try{listCache.hist=PX.historyList?PX.historyList():[];}catch(e){listCache.hist=[];}
listCache.at=now;
}
return listCache;
}
var ICONS={
search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
gem:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 8l3 11 5 2 5-2 3-11z"/><path d="M4 8h16"/></svg>',
star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9z"/></svg>',
reader:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/></svg>',
incognito:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h16M6 14l1.7-5.2A2 2 0 0 1 9.6 7.4h4.8a2 2 0 0 1 1.9 1.4L18 14"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/></svg>'
};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function safePath(p){p=String(p||'');if(!p||p==='about:blank')return '';if(p.charAt(0)!=='/'||p.charAt(1)==='/')return '';return p;}
function trim(s){return String(s==null?'':s).trim();}
function findTab(id){for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].id===id)return state.tabs[i];return null;}
function activeTab(){var t=findTab(state.active);if(!t&&state.tabs.length){t=state.tabs[0];state.active=t.id;}return t||null;}
function splitClean(path){
if(!path||path.charAt(0)!=='/')return null;
var h='',b=path;var hi=path.indexOf('#');
if(hi>=0){h=path.slice(hi);b=path.slice(0,hi);}
var p=b,s='';var qi=b.indexOf('?');
if(qi>=0){p=b.slice(0,qi);s=b.slice(qi+1);}
if(s.indexOf('__cynthia=')<0)return null;
var origin='',rest=[];
s.split('&').forEach(function(kv){
if(!kv)return;
if(kv.indexOf('__cynthia=')===0){try{origin=decodeURIComponent(kv.slice(10));}catch(e){origin='';}}
else rest.push(kv);
});
var ol=origin.toLowerCase();if(ol.indexOf('http://')!==0&&ol.indexOf('https://')!==0)return null;
return {origin:origin,pathname:p,search:rest.length?'?'+rest.join('&'):'',hash:h};
}
function targetUrl(path){if(!path)return '';if(path.indexOf('/p/')===0)return path.slice(3);if(path.indexOf('/read/')===0||path.indexOf('/text/')===0)return path.slice(6);var c=splitClean(path);if(c)return c.origin+c.pathname+c.search+c.hash;return '';}
function displayUrl(path){if(!path)return '';if(path.indexOf('/p/')===0)return path.slice(3);if(path.indexOf('/read/')===0)return path.slice(6);if(path.indexOf('/text/')===0)return path.slice(6);var c=splitClean(path);if(c)return c.origin+(c.pathname==='/'&&!c.search&&!c.hash?'':c.pathname+c.search+c.hash);if(path.charAt(0)==='/')return 'cynthia://'+path.slice(1);return path;}
function hostOf(path){if(!path)return '';var d=displayUrl(path);try{var u=new URL(d.indexOf('://')>=0?d:'cynthia://'+d);var h=u.hostname||'cynthia';if(h.indexOf('www.')===0)h=h.slice(4);return h;}catch(e){return 'cynthia';}}
function hueOf(s){var h=0;s=String(s||'');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%360;}
function looksUrl(v){if(PX.looksLikeUrl)return PX.looksLikeUrl(v);var s=trim(v);if(!s||s.indexOf(' ')>-1)return false;if(s.indexOf('http://')===0||s.indexOf('https://')===0)return true;return s.indexOf('.')>0;}
function normalizeUrl(v){if(PX.normalizeUrl){var n=PX.normalizeUrl(v);if(n)return n;}var s=trim(v);if(s.indexOf('http://')===0||s.indexOf('https://')===0)return s;return 'https://'+s;}
function clampZoom(z){z=Number(z)||1;z=Math.round(z*10)/10;if(z<0.5)z=0.5;if(z>2)z=2;return z;}
function cleanTitle(t,path){
t=trim(t);
if(!t){
if(path.indexOf('/search')===0)return 'Search';
if(path.indexOf('/library')===0)return 'Library';
if(path.indexOf('/tools')===0)return 'Tools';
if(path.indexOf('/compare')===0)return 'Compare';
if(path.indexOf('/whoami')===0)return 'What sites see';
var u=targetUrl(path);if(u)return hostOf(path)||'Page';
return 'Cynthia Browser';
}
var suffixes=[' — Cynthia Browser search',' — Cynthia Browser Reader',' — Cynthia Browser',' — shared via Cynthia Browser',' — Cynthia Browser — Search the web from another IP'];
for(var i=0;i<suffixes.length;i++){var s=suffixes[i];if(t.length>s.length&&t.slice(-s.length)===s){t=t.slice(0,-s.length);break;}}
if(t.length>58)t=t.slice(0,55)+'…';
return t;
}
function tabTitle(tab){if(!tab||!tab.url)return tab&&tab.incognito?'Private Tab':'New Tab';return tab.title||hostOf(tab.url)||'Loading…';}
function isInternal(path){return !!path&&path.charAt(0)==='/'&&path.indexOf('/p/')!==0&&path.indexOf('/text/')!==0&&path.indexOf('/download')!==0&&!splitClean(path);}
function engineLabel(id){var m={bing:'Bing',wiby:'Wiby',wikipedia:'Wikipedia',duckduckgo:'DuckDuckGo',brave:'Brave'};if(m[id])return m[id];var ce=typeof customEngineById==='function'?customEngineById(id):null;if(ce)return ce.name||id;return id||'Bing';}
function getEngine(){try{var v=localStorage.getItem(ENGINE_STORE);if(v)return v;}catch(e){}var sel=document.querySelector('#home-search select[name=engine]');return sel&&sel.value?sel.value:'bing';}
function searchPath(q,eng){var cu=typeof customEngineUrl==='function'?customEngineUrl(q,eng):'';if(cu)return '/p/'+cu;return '/search?q='+encodeURIComponent(q)+(eng?'&engine='+encodeURIComponent(eng):'');}
function cookieTrim(s){return trim(s);}
function proxyCookieEntries(){
var map={};
try{
String(document.cookie||'').split(';').forEach(function(part){
part=cookieTrim(part);if(!part)return;
var eq=part.indexOf('=');if(eq<0)return;
var name=cookieTrim(part.slice(0,eq));
if(name.indexOf('__p_')!==0)return;
map[name]=part.slice(eq+1);
});
}catch(e){}
return map;
}
function clearProxyCookies(){
try{
String(document.cookie||'').split(';').forEach(function(part){
var eq=part.indexOf('=');if(eq<0)return;
var name=cookieTrim(part.slice(0,eq));
if(name.indexOf('__p_')!==0)return;
document.cookie=name+'=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});
}catch(e){}
}
function applyCookieMap(map){
if(!map)return;
try{Object.keys(map).forEach(function(name){document.cookie=name+'='+map[name]+'; path=/';});}catch(e){}
}
function ensureJarForActive(tab){
var want=tab&&tab.incognito?'private':'normal';
if(want===jarMode)return;
if(want==='private'){
if(jarMode==='normal'){
if(jarBox.normalJar===null)jarBox.normalJar=proxyCookieEntries();
clearProxyCookies();
applyCookieMap(jarBox.privateJar||{});
jarMode='private';
}
}else if(jarMode==='private'){
jarBox.privateJar=proxyCookieEntries();
clearProxyCookies();
applyCookieMap(jarBox.normalJar||{});
jarMode='normal';
}
}
function endPrivateSessionIfUnused(){
var has=false;for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].incognito)has=true;
if(has)return;
if(jarMode==='private'){
clearProxyCookies();
applyCookieMap(jarBox.normalJar||{});
jarMode='normal';
}
jarBox.privateJar=null;
jarBox.normalJar=null;
}
function restoreNormalJarOnExit(){
if(jarMode==='private'){
clearProxyCookies();
applyCookieMap(jarBox.normalJar||{});
jarMode='normal';
}
}
function renderTabs(){
if(booting)return;
hideTabPreview();
tabsEl.innerHTML='';
state.tabs.forEach(function(tab){
var b=document.createElement('div');
b.className='btab'+(tab.id===state.active?' active':'')+(tab.loading?' loading':'')+(tab.pinned?' pinned':'')+(tab.incognito?' incognito':'')+(tab.lazy?' lazy':'')+(tab.group?' group-'+tab.group:'');
b.setAttribute('role','tab');
b.setAttribute('aria-selected',tab.id===state.active?'true':'false');
b.setAttribute('data-tab-id',tab.id);
b.title=tabTitle(tab)+(tab.lazy?' · sleeping (click to load)':'')+(tab.incognito?' · private':'');
b.draggable=true;
var host=tab.url?hostOf(tab.url):'';
var initial=tab.url?((host||'?').charAt(0)||'?').toUpperCase():'✦';
var hue=tab.url?hueOf(host||'cynthia'):0;
var favClass='btab-fav'+(tab.url?'':' new')+(tab.incognito?' private':'');
var favInner=tab.incognito?'◐':esc(initial);
b.innerHTML='<span class="'+favClass+'"'+(tab.url&&!tab.incognito?' style="--h:'+hue+'"':'')+' aria-hidden="true">'+favInner+'</span><span class="btab-title">'+esc(tabTitle(tab))+'</span><span class="btab-spin" aria-hidden="true"></span><button type="button" class="btab-close" aria-label="Close tab" title="Close tab">×</button>';
b.addEventListener('click',function(ev){
var cl=ev.target&&ev.target.closest?ev.target.closest('.btab-close'):null;
if(cl){ev.stopPropagation();closeTab(tab.id);return;}
setActive(tab.id);
});
b.addEventListener('auxclick',function(ev){if(ev.button===1){ev.preventDefault();closeTab(tab.id);}});
b.addEventListener('dragstart',function(ev){
dragTabId=tab.id;b.classList.add('dragging');
try{ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',tab.id);}catch(e){}
closeMenu();closeCtx();hideSuggest();
});
b.addEventListener('dragend',function(){dragTabId=null;b.classList.remove('dragging');});
b.addEventListener('dragover',function(ev){if(dragTabId&&dragTabId!==tab.id){ev.preventDefault();try{ev.dataTransfer.dropEffect='move';}catch(e){}}});
b.addEventListener('drop',function(ev){
if(!dragTabId||dragTabId===tab.id)return;
ev.preventDefault();
var rect=b.getBoundingClientRect();
var before=ev.clientX<rect.left+rect.width/2;
reorderTab(dragTabId,tab.id,before);
dragTabId=null;
});
b.addEventListener('mouseenter',function(){if(booting)return;showTabPreview(tab,b);});
b.addEventListener('mouseleave',hideTabPreview);
b.addEventListener('mousedown',hideTabPreview);
tabsEl.appendChild(b);
});
if(sidebarOpen)renderSidebar();
var at=activeTab();
if(at&&at.id)document.title=(at.incognito?'Private · ':'')+(at.url?tabTitle(at)+' — Cynthia Browser':'Cynthia Browser');else document.title='Cynthia Browser';
try{var ae=tabsEl.querySelector('.btab.active');if(ae&&ae.scrollIntoView)ae.scrollIntoView({block:'nearest',inline:'nearest'});}catch(e){}
}
function paintSplit(){
if(splitId&&!findTab(splitId))splitId=null;
var at=activeTab();
if(splitId&&at&&splitId===at.id)splitId=null;
var on=!!splitId;
root.classList.toggle('split-view',on);
state.tabs.forEach(function(t){
var sp=on&&t.id===splitId;
t.pane.classList.toggle('split',sp);
if(sp)t.pane.setAttribute('aria-hidden','false');
});
}
function paintPanes(){
var at=activeTab();
var home=!!state.home;
var has=!home&&!!(at&&at.url);
root.classList.toggle('home-view',home);
root.classList.toggle('has-page',has);
root.classList.toggle('new-tab-view',!home&&!!(at&&!at.url&&at.newTabView));
state.tabs.forEach(function(t){var on=!home&&t.id===state.active&&!!t.url;t.pane.classList.toggle('active',on);t.pane.setAttribute('aria-hidden',on?'false':'true');});
paintSplit();
}
function openHome(){
state.home=true;
hideSuggest();closeMenu();closeCtx();
paintPanes();renderTabs();paintChrome(true);
try{if(typeof cFitLanding==='function')setTimeout(cFitLanding,30);}catch(e){}
saveSoon();
}
function closeHome(){
if(!state.home)return;
state.home=false;
}
function paintChrome(force){
var home=!!state.home;
var tab=home?null:activeTab();
var path=tab?tab.url:'';
var has=!!path;
var incog=!!(tab&&tab.incognito);
root.classList.toggle('incognito-active',incog);
if(force||document.activeElement!==addr)addr.value=displayUrl(path);
if(addr)addr.placeholder=incog?'Search privately or enter a URL…':'Search or enter a URL…';
var target=targetUrl(path);
if(sec)sec.innerHTML=!path?ICONS.search:((path.indexOf('/p/')===0||splitClean(path))?ICONS.lock:ICONS.gem);
if(privateBadge){privateBadge.hidden=!incog;var _pm=Number(bGet('px_private_auto_min_v1',0))||0;privateBadge.title='Private tab — cookies and history are isolated'+( _pm?' · auto-clears after '+_pm+' min':'');}
if(badge){
var mode='';
if(path.indexOf('/p/')===0||splitClean(path))mode='Proxied';else if(path.indexOf('/read/')===0)mode='Reader';else if(path.indexOf('/text/')===0)mode='Text';else if(path)mode='Cynthia';
badge.textContent=mode;badge.hidden=!mode;
}
if(loadbar)loadbar.classList.toggle('on',!!(tab&&tab.loading));
if(backBtn)backBtn.disabled=!has;
if(fwdBtn)fwdBtn.disabled=!has;
if(reloadBtn)reloadBtn.disabled=!has;
if(homeBtn){homeBtn.disabled=false;homeBtn.classList.toggle('on',home);}
if(starBtn){
starBtn.disabled=!target||incog;starBtn.innerHTML=ICONS.star;
var starred=false;try{starred=incog?false:!!(PX.isStarred&&target&&PX.isStarred(target));}catch(e){}
starBtn.classList.toggle('on',starred);
starBtn.title=incog?'Bookmarks are off in private tabs':(target?(starred?'Remove bookmark':'Bookmark this page'):'Bookmark this page');
}
if(readerBtn){
readerBtn.disabled=!target;readerBtn.innerHTML=ICONS.reader;
var reading=path.indexOf('/read/')===0;
readerBtn.classList.toggle('on',reading);
readerBtn.title=reading?'Open proxied page':'Open in Reader mode';
}
}
function loadClosed(){
try{
var raw=localStorage.getItem(CLOSED_STORE);var d=raw?JSON.parse(raw):[];
if(Array.isArray(d))closed=d.filter(function(x){return x&&typeof x.url==='string'&&x.url;}).slice(0,12);
}catch(e){closed=[];}
}
function saveClosed(){try{localStorage.setItem(CLOSED_STORE,JSON.stringify(closed.slice(0,12)));}catch(e){}}
function loadLists(){
try{var a=JSON.parse(localStorage.getItem(SESSION_STORE)||'[]');if(Array.isArray(a))sessions=a.filter(function(x){return x&&Array.isArray(x.tabs)&&x.tabs.length;}).slice(0,8);}catch(e){sessions=[];}
try{var b=JSON.parse(localStorage.getItem(QUEUE_STORE)||'[]');if(Array.isArray(b))queue=b.filter(function(x){return x&&typeof x.url==='string'&&x.url;}).slice(0,20);}catch(e){queue=[];}
}
function saveSessions(){try{localStorage.setItem(SESSION_STORE,JSON.stringify(sessions.slice(0,8)));}catch(e){}}
function saveQueue(){try{localStorage.setItem(QUEUE_STORE,JSON.stringify(queue.slice(0,20)));}catch(e){}}
function saveCurrentSession(){
var tabs=[];var activeIdx=0;
state.tabs.forEach(function(t){
if(t.incognito||!t.url)return;
if(t.id===state.active)activeIdx=tabs.length;
tabs.push({url:t.url,title:t.title||'',pinned:!!t.pinned,zoom:clampZoom(t.zoom)});
});
if(!tabs.length){if(PX.toast)PX.toast('Open at least one page before saving a session');return;}
var now=new Date();
var label='Workspace · Session · '+tabs.length+' tab'+(tabs.length===1?'':'s')+' · '+now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
sessions.unshift({id:'s'+now.getTime(),name:label,at:now.getTime(),tabs:tabs.slice(0,20),active:Math.min(activeIdx,tabs.length-1)});
sessions=sessions.slice(0,8);saveSessions();
if(PX.toast)PX.toast('Workspace saved ('+tabs.length+' tab'+(tabs.length===1?'':'s')+')',{duration:1600});
}
function restoreSession(idx){
var s=sessions[idx];if(!s||!s.tabs||!s.tabs.length)return;
var chosen=null;var count=0;var want=Math.max(0,Math.min(s.tabs.length-1,parseInt(s.active,10)||0));
s.tabs.forEach(function(item,i){
var up=safePath(item&&item.url);if(!up)return;
var tb=newTab(up,false,{title:item.title||'',pinned:!!item.pinned,zoom:item.zoom,lazy:true});
if(tb){count++;if(i===want)chosen=tb;}
});
if(chosen)setActive(chosen.id);
if(PX.toast)PX.toast('Restored '+count+' tab'+(count===1?'':'s'),{duration:1500});
}
function queueHas(url){for(var i=0;i<queue.length;i++)if(queue[i].url===url)return true;return false;}
function toggleQueue(tab,target){
if(!tab||!target)return;
if(tab.incognito){if(PX.toast)PX.toast('Reading queue is off in private tabs');return;}
if(queueHas(target)){
queue=queue.filter(function(x){return x.url!==target;});saveQueue();
if(PX.toast)PX.toast('Removed from reading queue');
}else{
queue.unshift({url:target,title:tabTitle(tab),at:Date.now()});
queue=queue.slice(0,20);saveQueue();
if(PX.toast)PX.toast('Added to reading queue — find it in the browser menu');
}
}
function removeQueue(idx){if(idx<0||idx>=queue.length)return;queue.splice(idx,1);saveQueue();}
function parseBang(v){
v=trim(v);if(v.charAt(0)!=='!')return null;
var i=1;while(i<v.length&&v.charCodeAt(i)>32)i++;
if(i<2||i>=v.length)return null;
var name=v.slice(1,i).toLowerCase();
var query=trim(v.slice(i));if(!query)return null;
var map={b:'bing',bing:'bing',w:'wikipedia',wiki:'wikipedia',wikipedia:'wikipedia',d:'duckduckgo',ddg:'duckduckgo',duckduckgo:'duckduckgo',br:'brave',brave:'brave',wy:'wiby',wiby:'wiby',old:'wiby'};
var eng=map[name];if(eng)return {engine:eng,query:query};
if(typeof v7ResolveBang==='function'){var custom=v7ResolveBang(name,query);if(custom)return custom;}
return null;
}
function firstUrl(s){
s=String(s||'');var k=s.indexOf('http://');var h=s.indexOf('https://');
if(h>=0&&(k<0||h<k))k=h;if(k<0)return '';
var rest=s.slice(k);var i=0;while(i<rest.length&&rest.charCodeAt(i)>32)i++;
return rest.slice(0,i);
}
function pushClosed(tab){
if(!tab||!tab.url||tab.incognito)return;
closed=closed.filter(function(x){return x.url!==tab.url;});
closed.unshift({url:tab.url,title:tab.title||'',zoom:clampZoom(tab.zoom)});
closed=closed.slice(0,12);saveClosed();
}
function saveNow(){
try{
var tabs=[];var activeIdx=0;var active=activeTab();
state.tabs.forEach(function(t){
if(t.incognito)return;
if(t.id===state.active)activeIdx=tabs.length;
tabs.push({url:t.url,title:t.title,pinned:!!t.pinned,zoom:clampZoom(t.zoom),group:t.group||''});
});
if(active&&active.incognito)activeIdx=0;
tabs=tabs.slice(0,20);if(activeIdx>=tabs.length)activeIdx=Math.max(0,tabs.length-1);
localStorage.setItem(STORE,JSON.stringify({tabs:tabs,active:activeIdx,home:!!state.home}));
}catch(e){}
saveClosed();
}
function saveSoon(){if(booting)return;clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,220);}
function clearActiveFindForNav(){
if(findState.doc){clearFindMarks(findState.doc);findState.marks=[];findState.doc=null;}
findState.idx=-1;updateFindCount(0,0);
}
function loadUrl(tab,path){
path=safePath(path);
if(path && typeof v7KillBlocked==='function' && v7KillBlocked(path)){v7KillNotice();return;}
if(path && typeof v7TrackStart==='function'){try{v7TrackStart(tab,path);}catch(e){}}
if(findState.doc&&tab.iframe&&findState.doc===tab.iframe.contentDocument){clearActiveFindForNav();}
if(tab.id===state.active&&drawer&&!drawer.hidden)closeSummaryDrawer();
if(path)state.home=false;
tab.url=path;tab.title='';tab.loading=!!path;tab.lazy=false;tab.selection='';tab.newTabView=false;
try{if(path)tab.iframe.src=path;else tab.iframe.src='about:blank';}catch(e){}
if(!booting){
if(tab.id===state.active){paintPanes();paintChrome(true);}
renderTabs();saveSoon();
}
}
function loadLazy(tab){
if(!tab||!tab.lazy)return;
tab.lazy=false;tab.loading=true;tab.title=tab.title||'';
try{if(tab.url)tab.iframe.src=tab.url;}catch(e){}
renderTabs();paintChrome(true);saveSoon();
}
function newTab(path,activate,opts){
opts=opts||{};
path=safePath(path);
var id='t'+Date.now().toString(36)+(seq++);
var pane=document.createElement('section');pane.className='bpane';pane.setAttribute('data-tab-id',id);
var frame=document.createElement('iframe');frame.className='bframe';frame.setAttribute('title','Cynthia Browser browser tab');frame.setAttribute('allow','clipboard-write; fullscreen');frame.setAttribute('src','about:blank');
frame.addEventListener('load',function(){onFrameLoad(tab);});
pane.appendChild(frame);panesEl.appendChild(pane);
var tab={id:id,url:'',title:opts.title?cleanTitle(String(opts.title),path):'',loading:false,iframe:frame,pane:pane,pinned:!!opts.pinned,incognito:!!opts.incognito,zoom:clampZoom(opts.zoom||1),lazy:false,newTabView:!!opts.newTabView,selection:'',group:typeof opts.group==='string'?opts.group.slice(0,16):'',lastActive:Date.now(),split:false};
state.tabs.push(tab);
if(opts.insertAfter){
var ti=state.tabs.indexOf(tab);if(ti>=0)state.tabs.splice(ti,1);
var insertIdx=-1;for(var k=0;k<state.tabs.length;k++)if(state.tabs[k].id===opts.insertAfter){insertIdx=k;break;}
if(insertIdx>=0)state.tabs.splice(insertIdx+1,0,tab);else state.tabs.push(tab);
}
if(activate!==false){state.active=id;state.home=false;}
if(!booting&&activate!==false)ensureJarForActive(tab);
if(path){
if(opts.lazy&&tab.id!==state.active){tab.lazy=true;tab.url=path;tab.loading=false;}
else loadUrl(tab,path);
}else if(!booting){
if(tab.id===state.active)paintPanes();
renderTabs();paintChrome(true);saveSoon();
}
return tab;
}
function setActive(id){
var next=findTab(id);if(!next)return;
var prev=findTab(state.active);
var wasHome=!!state.home;
if(state.home)state.home=false;
if(state.active===id&&!next.lazy&&!wasHome){hideSuggest();closeMenu();closeCtx();return;}
if(prev&&prev.id!==id&&(!!prev.incognito)!==(!!next.incognito)&&drawer&&!drawer.hidden)closeSummaryDrawer();
if(prev&&prev.id!==id)prev.lastActive=Date.now();
state.active=id;next.lastActive=Date.now();
if(splitId&&id===splitId&&prev&&prev.id!==id)splitId=prev.id;
ensureJarForActive(next);
if(next.lazy)loadLazy(next);
paintPanes();renderTabs();paintChrome(true);
hideSuggest();closeMenu();closeCtx();
if(findState.open)setTimeout(function(){runFind(false);},30);
saveSoon();
}
function closeTab(id){
var idx=-1;for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].id===id){idx=i;break;}
if(idx<0)return;
var tab=state.tabs[idx];
var closedLabel=tabTitle(tab)||hostOf(tab.url)||'tab';
if(pipState&&pipState.tabId===id)stopPip();
if(translateState.tabId===id)restoreTranslation();
pushClosed(tab);
try{if(typeof v7TimelineLog==='function')v7TimelineLog('close',tab,targetUrl(tab.url)||tab.url,tab.title||'');}catch(e){}
try{if(typeof v7TakeRewind==='function')v7TakeRewind(true);}catch(e){}
if(splitId===id)splitId=null;
if(findState.doc&&findState.doc===tab.iframe.contentDocument)clearActiveFindForNav();
try{tab.iframe.src='about:blank';}catch(e){}
try{tab.pane.remove();}catch(e){}
state.tabs.splice(idx,1);
if(tab.incognito)endPrivateSessionIfUnused();
if(!state.tabs.length){
state.active=null;state.home=true;
paintPanes();renderTabs();paintChrome(true);
try{if(typeof cFitLanding==='function')setTimeout(cFitLanding,30);}catch(e){}
if(findState.open)closeFind();
saveSoon();
if(PX.toast)PX.toast('Closed '+closedLabel,{undo:function(){reopenClosed();}});
return;
}
if(state.active===id){state.active=state.tabs[Math.min(idx,state.tabs.length-1)].id;}
var next=findTab(state.active);
if(next){
next.lastActive=Date.now();
ensureJarForActive(next);
if(next.lazy)loadLazy(next);
}
paintPanes();renderTabs();paintChrome(true);
if(findState.open)setTimeout(function(){runFind(false);},30);
saveSoon();
if(PX.toast)PX.toast('Closed '+closedLabel,{undo:function(){reopenClosed();}});
}
function navigateActive(path){
path=safePath(path);
if(!path){openHome();return;}
if(typeof v7KillBlocked==='function' && v7KillBlocked(path)){v7KillNotice();return;}
if(typeof v7ApplySiteRoute==='function' && v7ApplySiteRoute(path))return;
var directTarget=directBypassTarget(path);
if(directTarget){try{window.open(directTarget,'_blank','noopener');}catch(e){}if(PX.toast)PX.toast('Direct mode — opened '+(hostOf(directTarget)||'site')+' without the proxy (your IP is visible)',{duration:2800});return;}
var tab=activeTab();if(!tab)tab=newTab('',true,{newTabView:true});
loadUrl(tab,path);
}
function duplicateTab(tab){
if(!tab)return;
var nt=newTab(tab.url,true,{title:tab.title,zoom:tab.zoom,incognito:tab.incognito,pinned:tab.pinned,insertAfter:tab.id});
if(!tab.url)setTimeout(focusStart,50);
return nt;
}
function splitToggle(){
var at=activeTab();
if(splitId){splitId=null;root.classList.remove('split-view');paintSplit();closeMenu();if(PX.toast)PX.toast('Split view closed');return;}
if(!at){return;}
var other=null;
for(var i=0;i<state.tabs.length;i++){var t=state.tabs[i];if(t.id!==at.id){other=t;break;}}
if(!other){closeMenu();if(PX.toast)PX.toast('Open a second tab to split');return;}
if(other.lazy)loadLazy(other);
splitId=other.id;
paintPanes();closeMenu();
if(PX.toast)PX.toast('Split view on — tap a tab to swap sides',{duration:2000});
}
function setTabGroup(tab,group){
if(!tab)return;
tab.group=group||'';
renderTabs();saveSoon();
if(PX.toast)PX.toast(group?('Tab grouped · '+group):'Removed from group',{duration:1200});
}
function togglePin(tab){
if(!tab)return;
tab.pinned=!tab.pinned;
if(tab.pinned){
var idx=state.tabs.indexOf(tab);if(idx>=0)state.tabs.splice(idx,1);
var pc=0;for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].pinned)pc++;
state.tabs.splice(pc,0,tab);
}
renderTabs();paintChrome(true);saveSoon();
if(PX.toast)PX.toast(tab.pinned?'Tab pinned':'Tab unpinned',{duration:1200});
}
function reorderTab(dragId,targetId,before){
var drag=findTab(dragId),target=findTab(targetId);if(!drag||!target||drag===target)return;
var di=state.tabs.indexOf(drag);if(di<0)return;
state.tabs.splice(di,1);
var ti=-1;for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].id===targetId){ti=i;break;}
if(ti<0)state.tabs.push(drag);else state.tabs.splice(before?ti:ti+1,0,drag);
renderTabs();saveSoon();
}
function newPrivateTab(){
var t=newTab('',true,{incognito:true,newTabView:true});
setTimeout(focusStart,60);
return t;
}
function reopenClosed(index){
var i=typeof index==='number'&&index>=0?index:0;
var item=closed[i];if(!item){if(PX.toast)PX.toast('No recently closed tabs');return null;}
closed.splice(i,1);saveClosed();
var tb=newTab(safePath(item.url),true,{title:item.title,zoom:item.zoom});
if(tb&&PX.toast)PX.toast('Reopened '+(item.title||hostOf(item.url)||'tab'),{duration:1300});
return tb;
}
function cycle(dir){
if(!state.tabs.length)return;var idx=0;
for(var i=0;i<state.tabs.length;i++)if(state.tabs[i].id===state.active)idx=i;
idx=(idx+dir+state.tabs.length)%state.tabs.length;setActive(state.tabs[idx].id);
}
function closeActive(){if(state.tabs.length>1){var at=activeTab();if(at)closeTab(at.id);}else{var at2=activeTab();if(at2)closeTab(at2.id);}}
function focusStart(){
var br=document.getElementById('browser');
var q=(br&&br.classList.contains('new-tab-view'))?document.getElementById('nt-q'):document.getElementById('q');
if(q){try{q.value='';q.focus();}catch(e){}}
}
function makeTab(){
var at=activeTab();
var t=newTab('',true,{incognito:!!(at&&at.incognito),newTabView:true});
setTimeout(focusStart,60);
return t;
}
function activeDoc(){
var tab=activeTab();if(!tab||!tab.url)return null;
try{return tab.iframe.contentDocument||null;}catch(e){return null;}
}
function injectFindStyle(doc){
try{
if(!doc||doc.getElementById('__cynthia_find_css'))return;
var st=doc.createElement('style');st.id='__cynthia_find_css';
st.textContent='mark.__cynthia_find{background:#ffe066!important;color:#111!important;border-radius:2px;padding:0 1px;box-shadow:0 0 0 1px rgba(0,0,0,.12)}mark.__cynthia_find.__cynthia_find_cur{background:#ff9f0a!important;box-shadow:0 0 0 2px rgba(255,159,10,.55)}';
(doc.head||doc.documentElement).appendChild(st);
}catch(e){}
}
function clearFindMarks(doc){
if(!doc)return;
try{
var ms=doc.querySelectorAll('mark.__cynthia_find');
for(var i=ms.length-1;i>=0;i--){
var m=ms[i],p=m.parentNode;if(!p)continue;
p.replaceChild(doc.createTextNode(m.textContent||''),m);
if(p.normalize)p.normalize();
}
}catch(e){}
}
function updateFindCount(cur,total){
if(!findCount)return;
if(!total)findCount.textContent='0/0';
else findCount.textContent=(cur+1)+'/'+total;
}
function highlightDoc(doc,q){
var marks=[];if(!doc||!doc.body||!q)return marks;
var nodes=[];var walker;
try{walker=doc.createTreeWalker(doc.body,4,null,false);}catch(e){return marks;}
var n;while((n=walker.nextNode()))nodes.push(n);
var skip='|SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT|SELECT|OPTION|SVG|CANVAS|IFRAME|OBJECT|TITLE|HEAD|META|LINK|';
var ql=q.toLowerCase(),qlen=q.length;
var re=null;if(findState.regex){try{re=new RegExp(q,'gi');}catch(e){return marks;}}
for(var i=0;i<nodes.length;i++){
var node=nodes[i];if(!node.nodeValue||!node.parentNode)continue;
var p=node.parentElement;if(!p)continue;
if(skip.indexOf('|'+String(p.tagName||'').toUpperCase()+'|')>=0)continue;
if(p.isContentEditable)continue;
var text=node.nodeValue;
var ranges=[];
if(re){
re.lastIndex=0;var mt,guard=0;
while((mt=re.exec(text))&&guard<400){
guard++;
if(mt[0].length===0){re.lastIndex++;continue;}
ranges.push({idx:mt.index,len:mt[0].length});
if(re.lastIndex>text.length)break;
}
}else{
var lower=text.toLowerCase(),pos=0,idx;
while((idx=lower.indexOf(ql,pos))>=0){ranges.push({idx:idx,len:qlen});pos=idx+qlen;}
}
if(!ranges.length)continue;
var frag=doc.createDocumentFragment();var last=0,found=false;
ranges.forEach(function(rg){
if(rg.idx<last)return;
found=true;
if(rg.idx>last)frag.appendChild(doc.createTextNode(text.slice(last,rg.idx)));
var mk=doc.createElement('mark');mk.className='__cynthia_find';mk.textContent=text.slice(rg.idx,rg.idx+rg.len);
frag.appendChild(mk);marks.push(mk);
last=rg.idx+rg.len;
});
if(found){
if(last<text.length)frag.appendChild(doc.createTextNode(text.slice(last)));
try{node.parentNode.replaceChild(frag,node);}catch(e){}
}
}
return marks;
}
function setFindCurrent(idx){
if(!findState.marks.length){updateFindCount(0,0);return;}
if(idx<0)idx=findState.marks.length-1;
if(idx>=findState.marks.length)idx=0;
findState.idx=idx;
for(var i=0;i<findState.marks.length;i++)findState.marks[i].classList.toggle('__cynthia_find_cur',i===idx);
var m=findState.marks[idx];
try{m.scrollIntoView({block:'center',inline:'nearest'});}catch(e){try{m.scrollIntoView();}catch(err){}}
updateFindCount(idx,findState.marks.length);
}
function runFind(resetIndex){
var q=findInput?findInput.value:'';
findState.query=q;
var doc=activeDoc();
if(findState.doc&&findState.doc!==doc)clearFindMarks(findState.doc);
if(findState.doc===doc&&findState.marks.length){clearFindMarks(doc);findState.marks=[];}
findState.doc=doc;
if(!doc||!q){findState.marks=[];updateFindCount(0,0);return;}
if(findState.regex){try{new RegExp(q,'gi');}catch(e){findState.marks=[];if(findCount)findCount.textContent='bad regex';return;}}
injectFindStyle(doc);
findState.marks=highlightDoc(doc,q);
if(!findState.marks.length){updateFindCount(0,0);return;}
var idx=resetIndex===false?Math.min(Math.max(findState.idx,0),findState.marks.length-1):0;
setFindCurrent(idx);
}
function findStep(dir){
if(!findState.open)return;
if(!findState.marks.length){runFind(false);return;}
setFindCurrent(findState.idx+dir);
}
function openFind(){
if(!findBar)return;
findBar.hidden=false;findState.open=true;
closeMenu();closeCtx();hideSuggest();
var doc=activeDoc();
if(!doc||!activeTab()||!activeTab().url){
if(findInput)findInput.value='';
updateFindCount(0,0);
if(findInput)findInput.focus();
if(PX.toast)PX.toast('Open a page to find text in it');
return;
}
var sel='';try{sel=trim(doc.getSelection?String(doc.getSelection()):'');}catch(e){}
if(sel&&sel.length<80&&findInput&&document.activeElement!==findInput)findInput.value=sel;
if(findInput){findInput.focus();try{findInput.select();}catch(e){}}
if(findInput&&findInput.value)runFind(true);else{clearFindMarks(findState.doc);findState.marks=[];updateFindCount(0,0);}
}
function closeFind(){
if(findBar)findBar.hidden=true;
findState.open=false;
clearFindMarks(findState.doc);findState.marks=[];findState.doc=null;findState.idx=-1;
updateFindCount(0,0);
try{var t=activeTab();if(t&&t.iframe&&t.iframe.contentWindow)t.iframe.contentWindow.focus();}catch(e){}
}
function applyZoom(tab){
if(!tab)return;
var z=clampZoom(tab.zoom||1);tab.zoom=z;
try{
var doc=tab.iframe.contentDocument;
if(doc&&doc.documentElement){
if(Math.abs(z-1)<0.001)doc.documentElement.style.removeProperty('zoom');
else doc.documentElement.style.setProperty('zoom',String(z));
}
}catch(e){}
}
function paintMenuZoom(){
var el=document.getElementById('b-menu-zoom');
if(!el)return;
var tab=activeTab();el.textContent=Math.round((tab&&tab.url?clampZoom(tab.zoom):1)*100)+'%';
}
function zoomStep(delta){
var tab=activeTab();
if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to zoom');return;}
tab.zoom=clampZoom((tab.zoom||1)+delta);
applyZoom(tab);
try{v8SaveSiteZoom(siteKeyForTab(tab),tab.zoom);}catch(e){}
paintMenuZoom();
if(!menuPop||menuPop.hidden){if(PX.toast)PX.toast('Zoom '+Math.round(tab.zoom*100)+'%',{duration:1100});}
saveSoon();
}
function zoomReset(){
var tab=activeTab();
if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to zoom');return;}
tab.zoom=1;applyZoom(tab);try{v8SaveSiteZoom(siteKeyForTab(tab),1);}catch(e){}paintMenuZoom();
if(!menuPop||menuPop.hidden){if(PX.toast)PX.toast('Zoom 100%',{duration:1100});}
saveSoon();
}
function syncFocusUI(){
root.classList.toggle('chrome-hidden',focusMode);
if(focusBtn){
focusBtn.classList.toggle('on',focusMode);
focusBtn.title=focusMode?'Exit focus mode (Ctrl/⌘+Shift+F)':'Focus mode — hide browser chrome (Ctrl/⌘+Shift+F)';
}
if(restoreBtn)restoreBtn.title=focusMode?'Exit focus mode (Esc)':'Focus mode';
}
function setFocusMode(on){
on=!!on;
if(focusMode===on)return;
focusMode=on;syncFocusUI();closeMenu();closeCtx();hideSuggest();
try{if(typeof v7FocusSound==='function')v7FocusSound(on);}catch(e){}
try{
if(focusMode){
if(document.documentElement.requestFullscreen&&!document.fullscreenElement){
var pr=document.documentElement.requestFullscreen();
if(pr&&pr.catch)pr.catch(function(){});
}
}else if(document.fullscreenElement&&document.exitFullscreen){
var pr2=document.exitFullscreen();
if(pr2&&pr2.catch)pr2.catch(function(){});
}
}catch(e){}
}
function toggleFocus(){setFocusMode(!focusMode);}
function suggestOpen(){return !!(suggestEl&&!suggestEl.hidden);}
function hideSuggest(){
if(suggestEl){suggestEl.hidden=true;suggestEl.innerHTML='';}
suggestItems=[];suggestIndex=-1;
if(addr){addr.setAttribute('aria-expanded','false');addr.removeAttribute('aria-activedescendant');}
}
function moveSuggest(dir){
if(!suggestItems.length)return;
suggestIndex=(suggestIndex+dir+suggestItems.length)%suggestItems.length;
var rows=suggestEl.querySelectorAll('.os-item');
for(var i=0;i<rows.length;i++){
var on=i===suggestIndex;rows[i].classList.toggle('sel',on);rows[i].setAttribute('aria-selected',on?'true':'false');
if(on){try{rows[i].scrollIntoView({block:'nearest'});}catch(e){}}
}
if(addr&&suggestItems[suggestIndex])addr.setAttribute('aria-activedescendant','os-item-'+suggestIndex);
}
function showSuggest(){
if(!suggestEl)return;
var q=trim(addr.value);var lower=q.toLowerCase();
var items=[];var seen={};
function add(it){var key=it.key||(it.type+'|'+it.title);if(seen[key])return;seen[key]=1;items.push(it);}
var at=activeTab();
state.tabs.forEach(function(t){
if(t.id===state.active)return;
var title=tabTitle(t);var disp=t.url?displayUrl(t.url):'New Tab';
if(!q||title.toLowerCase().indexOf(lower)>=0||disp.toLowerCase().indexOf(lower)>=0){
add({type:'tab',key:'tab|'+t.id,plain:false,icon:t.incognito?'◐':((hostOf(t.url)||'?').charAt(0)||'?').toUpperCase(),hue:!t.incognito&&t.url?hueOf(hostOf(t.url)):null,title:title,hint:(t.incognito?'Private tab · ':'')+disp,kbd:'Tab',run:function(){setActive(t.id);}});
}
});
if(q){
if(looksUrl(q)){
var nu=normalizeUrl(q);
add({type:'url',key:'url|'+nu,plain:true,icon:'↗',title:nu,hint:'Open through Cynthia proxy',kbd:'Enter',run:function(){navigateActive('/p/'+nu);}});
}else{
var sbang=parseBang(q);
if(sbang){
add({type:'search',key:'search|'+q,plain:true,icon:'!',title:'Search for “'+sbang.query+'”',hint:'with '+v7BangLabel(sbang),kbd:'Enter',run:function(){navigateActive(v7BangTarget(sbang));}});
}else{
add({type:'search',key:'search|'+q,plain:true,icon:'⌕',title:'Search for “'+q+'”',hint:'with '+engineLabel(getEngine()),kbd:'Enter',run:function(){navigateActive(searchPath(q,getEngine()));}});
}
}
}
try{
getLists().bm.forEach(function(b){
if(!b||!b.url)return;
var title=b.title||b.url;
if(!q||b.url.toLowerCase().indexOf(lower)>=0||title.toLowerCase().indexOf(lower)>=0){
add({type:'bm',key:'bm|'+b.url,icon:((hostOf(b.url)||'?').charAt(0)||'?').toUpperCase(),hue:hueOf(hostOf(b.url)),title:title,hint:b.url,kbd:'★',run:function(){if(at&&at.incognito){if(PX.toast)PX.toast('Opening bookmark in private tab');}navigateActive('/p/'+b.url);}});
}
});
}catch(e){}
var incogActive=!!(at&&at.incognito);
if(!incogActive){
try{
getLists().hist.forEach(function(h){
if(!h||!h.q)return;
if(q&&h.q.toLowerCase().indexOf(lower)<0)return;
if(h.kind==='url'){
add({type:'hist',key:'hu|'+h.q,icon:((hostOf(h.q)||'?').charAt(0)||'?').toUpperCase(),hue:hueOf(hostOf(h.q)),title:h.q,hint:'From history',kbd:'',run:function(){navigateActive('/p/'+h.q);}});
}else{
add({type:'hist',key:'hs|'+h.q,plain:true,icon:'⌕',title:h.q,hint:'Search history',kbd:'',run:function(){navigateActive(searchPath(h.q,getEngine()));}});
}
});
}catch(e){}
}
try{if(typeof v7SuggestExtras==='function')v7SuggestExtras(q,lower,add,at);}catch(e){}
if(!items.length){hideSuggest();return;}
suggestItems=items.slice(0,9);suggestIndex=-1;
var html='';
for(var i=0;i<suggestItems.length;i++){
var it=suggestItems[i];
html+='<button type="button" class="os-item" role="option" id="os-item-'+i+'" data-idx="'+i+'" aria-selected="false">'+
'<span class="os-ic'+(it.plain?' plain':'')+'"'+(it.hue!=null?' style="--h:'+it.hue+'"':'')+' aria-hidden="true">'+esc(it.icon)+'</span>'+
'<span class="os-tx"><strong>'+esc(it.title)+'</strong><small>'+esc(it.hint)+'</small></span>'+
(it.kbd?'<kbd>'+esc(it.kbd)+'</kbd>':'')+'</button>';
}
suggestEl.innerHTML=html;suggestEl.hidden=false;addr.setAttribute('aria-expanded','true');
}
function menuOpen(){return !!(menuPop&&!menuPop.hidden);}
function closeMenu(){if(menuPop)menuPop.hidden=true;if(menuBtn)menuBtn.setAttribute('aria-expanded','false');}
function ctxOpen(){return !!(ctxPop&&!ctxPop.hidden);}
function closeCtx(){if(ctxPop)ctxPop.hidden=true;}
function menuRow(act,icon,label,opts){
opts=opts||{};
return '<button type="button" class="bmi'+(opts.on?' on':'')+'" role="menuitem'+(opts.toggle?'checkbox':'')+'"'+(opts.toggle?' aria-checked="'+(opts.on?'true':'false')+'"':'')+' data-act="'+act+'"'+(opts.disabled?' disabled':'')+'>'+
'<span class="bmi-ic" aria-hidden="true">'+icon+'</span><span class="bmi-tx"><strong>'+esc(label)+'</strong>'+(opts.sub?'<small>'+esc(opts.sub)+'</small>':'')+'</span>'+
(opts.kbd?'<kbd>'+esc(opts.kbd)+'</kbd>':'')+
(opts.toggle?'<span class="bmi-tog"><span class="b-m-toggle'+(opts.on?' on':'')+'" aria-hidden="true"></span></span>':'')+
'</button>';
}
function positionMenuNear(el,anchor){
if(!el||!anchor)return;
var r=anchor.getBoundingClientRect();
el.style.top=(r.bottom+8)+'px';
el.style.right=Math.max(8,window.innerWidth-r.right)+'px';
el.style.left='auto';
}
function openMenu(){
if(!menuPop)return;
closeCtx();hideSuggest();
var tab=activeTab();
var path=tab?tab.url:'';
var target=targetUrl(path);
var has=!!path;
var isInc=!!(tab&&tab.incognito);
var zoom=Math.round((tab&&has?clampZoom(tab.zoom):1)*100);
var starred=false;try{starred=!!(target&&!isInc&&PX.isStarred&&PX.isStarred(target));}catch(e){}
var reading=path.indexOf('/read/')===0;
var host=siteKeyForTab(tab);
var rules=host?getSiteRules(host):defaultSiteRules();
var blocking=!host||rules.trackers!==false;
var html='';
if(host){
html+='<div class="bmenu-section">';
html+=menuRow('blocker','⊘','Block ads & trackers',{on:blocking,toggle:true,sub:blocking?'On for '+host:'Off for '+host});
html+='</div>';
}
html+='<div class="bmenu-section">';
html+=menuRow('find','⌕','Find in page',{kbd:'Ctrl F',disabled:!has});
html+='<div class="bmenu-zoom"><span class="bmenu-zoom-lbl">Zoom</span><div class="bmenu-zoom-ctl"><button type="button" class="bz-btn" data-act="zoom-out"'+(has?'':' disabled')+' aria-label="Zoom out">−</button><button type="button" class="bz-val" id="b-menu-zoom" data-act="zoom-reset"'+(has?'':' disabled')+'>'+zoom+'%</button><button type="button" class="bz-btn" data-act="zoom-in"'+(has?'':' disabled')+' aria-label="Zoom in">+</button></div></div>';
html+='</div>';
html+='<div class="bmenu-section">';
html+=menuRow('bookmark',starred?'★':'☆',starred?'Remove bookmark':'Bookmark this page',{on:starred,disabled:!target||isInc,sub:isInc?'Off in private tabs':(!target?'Open a web page first':'')});
html+=menuRow('reader','▤',reading?'Open proxied page':'Reader mode',{on:reading,disabled:!target});
html+=menuRow('share','⇄','Share page',{disabled:!target});
html+=menuRow('direct','↗','Open direct',{sub:'Not proxied — reveals your IP',disabled:!target});
html+='</div>';
html+='<div class="bmenu-section">';
html+=menuRow('new-private','◐','New private tab',{kbd:'Ctrl ⇧ N'});
html+=menuRow('history','◷','History',{kbd:'Ctrl H'});
html+=menuRow('theme','⚙','Settings');
html+='</div>';
menuPop.innerHTML=html;menuPop.hidden=false;
if(menuBtn)menuBtn.setAttribute('aria-expanded','true');
positionMenuNear(menuPop,menuBtn);
}
function keysOpen(){return !!(keysEl&&!keysEl.hidden);}
function closeKeys(){if(keysEl)keysEl.hidden=true;}
function reloadActiveTab(){
var tab=activeTab();if(!tab||!tab.url)return;
tab.loading=true;renderTabs();paintChrome(true);
try{tab.iframe.contentWindow.location.reload();}catch(e){try{tab.iframe.src=tab.url;}catch(err){}}
}
function setShortcutOverride(id,combo){
var o=shortcutOverrides();var def='';SHORTCUT_DEFS.forEach(function(d){if(d.id===id)def=d.def||'';});
if(combo===def)delete o[id];else o[id]=combo;
bSet('px_shortcuts_v1',o);
}
function openKeys(){
if(!keysEl){
keysEl=document.createElement('div');keysEl.id='b-keys';keysEl.className='b-overview b-keys';keysEl.hidden=true;
keysEl.addEventListener('click',function(e){if(e.target===keysEl||(e.target&&e.target.closest&&e.target.closest('[data-keys-close]')))closeKeys();});
root.appendChild(keysEl);
}
var cur=getShortcuts();var groups=['Browser','Page','Tabs','View','Tools'];var rh='';
groups.forEach(function(g){
var defs=SHORTCUT_DEFS.filter(function(d){return d.group===g;});if(!defs.length)return;
rh+='<div class="b-key-grp-h">'+esc(g)+'</div>';
defs.forEach(function(d){
var v=cur[d.id]||'';var conflict='';
if(v){SHORTCUT_DEFS.forEach(function(o){if(o.id!==d.id&&cur[o.id]&&normalizeComboString(cur[o.id])===normalizeComboString(v))conflict=o.label;});}
rh+='<div class="b-key-row"><span class="b-key-lbl">'+esc(d.label)+(conflict?' <em style="color:var(--amber,#ffb020);font-style:normal">· also '+esc(conflict)+'</em>':'')+'</span><input class="b-sc-input" data-sc-id="'+esc(d.id)+'" readonly value="'+esc(v||'Unset')+'" title="Click, then press a new shortcut. Backspace clears it."></div>';
});
});
var stat=[
['Ctrl / ⌘ L','Focus address bar'],['Ctrl / ⌘ R','Reload page'],['Ctrl / ⌘ Tab','Next / previous tab'],['Ctrl / ⌘ 1–9','Jump to tab'],
['Alt ← / →','Back / forward'],['Right-click tab','Tab actions'],['Drag tab','Reorder tabs'],['Esc','Close panels & overlays'],['?','This shortcut sheet']
];
rh+='<div class="b-key-grp-h">Fixed keys</div>';
stat.forEach(function(r){rh+='<div class="b-key-row"><span class="b-key-lbl">'+esc(r[1])+'</span><kbd>'+esc(r[0])+'</kbd></div>';});
keysEl.innerHTML='<div class="b-keys-card" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts"><div class="b-keys-head"><div><span class="b-drawer-eyebrow">Editor</span><strong>Keyboard shortcuts</strong><small>Click any shortcut and press a new key combo. Backspace clears it. Changes save instantly.</small></div><button type="button" class="b-ov-x" data-keys-close aria-label="Close keyboard shortcuts">×</button></div><div class="b-m-inline" style="padding:0 18px 10px"><button type="button" class="b-m-btn" id="b-keys-reset">Reset all to defaults</button><span class="b-m-note">Custom shortcuts are stored in this browser.</span></div><div class="b-keys-grid">'+rh+'</div></div>';
keysEl.querySelectorAll('.b-sc-input').forEach(function(inp){
var id=inp.getAttribute('data-sc-id');
inp.addEventListener('keydown',function(e){
e.preventDefault();e.stopPropagation();
if(e.key==='Escape'){inp.blur();return;}
if(e.key==='Backspace'||e.key==='Delete'){setShortcutOverride(id,'');inp.value='Unset';inp.classList.remove('capturing');return;}
var combo=comboFromEvent(e);if(!combo)return;
var norm=normalizeComboString(combo);
setShortcutOverride(id,norm);inp.value=norm||'Unset';inp.blur();
if(PX.toast)PX.toast('Shortcut saved · '+norm);
var map=getShortcuts();var conflict='';
SHORTCUT_DEFS.forEach(function(o){if(o.id!==id&&map[o.id]&&normalizeComboString(map[o.id])===norm)conflict=o.label;});
if(conflict&&PX.toast)PX.toast('Note: '+norm+' is also used by '+conflict,{duration:2400});
});
inp.addEventListener('focus',function(){inp.classList.add('capturing');inp.value='Press keys…';});
inp.addEventListener('blur',function(){inp.classList.remove('capturing');var map=getShortcuts();inp.value=map[id]||'Unset';});
});
var rst=keysEl.querySelector('#b-keys-reset');if(rst)rst.addEventListener('click',function(){try{localStorage.removeItem('px_shortcuts_v1');}catch(e){}openKeys();if(PX.toast)PX.toast('Shortcuts reset to defaults');});
closeMenu();closeCtx();hideSuggest();
keysEl.hidden=false;
}
function copyActiveLink(){
var tab=activeTab();if(!tab||!tab.url)return;
var text=targetUrl(tab.url)||(location.origin+tab.url);
try{
if(PX.copyText)PX.copyText(text);
else if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text);
if(PX.toast)PX.toast('Link copied');
}catch(e){if(PX.toast)PX.toast('Could not copy link',{error:true});}
}
function openSummaryDrawer(tab,target,selection){
if(!drawer||!drawerBody||!target)return;
closeMenu();closeCtx();hideSuggest();
selection=trim(selection||'');
summaryContext={url:selection?'':target,title:tab?tabTitle(tab):target,text:selection};
if(drawerSub)drawerSub.textContent=(selection?'Selected text · ':'')+summaryContext.title+' · '+hostOf(target);
if(sumQ)sumQ.value='';
drawer.hidden=false;
if(PX.summaryRequest){
if(selection)PX.summaryRequest({action:'ask',question:'Explain this selected text clearly in the context of the page: "'+selection.slice(0,200)+'"',text:selection,title:summaryContext.title},drawerBody,{loading:'Reading the selection and explaining it…'});
else PX.summaryRequest({action:'summarize',url:target,title:summaryContext.title},drawerBody,{loading:'Reading the page and summarizing…'});
}
else drawerBody.textContent='Summary tools are unavailable in this build.';
setTimeout(function(){if(sumQ)try{sumQ.focus();}catch(e){}} ,80);
}
function closeSummaryDrawer(){
if(!drawer)return;
if(drawerBody&&drawerBody.__pxAbort){try{drawerBody.__pxAbort();drawerBody.__pxAbort=null;}catch(e){}}
drawer.hidden=true;
if(drawerBody)drawerBody.classList.remove('show');
}
function menuAction(act,idx,btn){
if(act==='zoom-in'){zoomStep(0.1);return;}
if(act==='zoom-out'){zoomStep(-0.1);return;}
if(act==='zoom-reset'){zoomReset();return;}
closeMenu();
var tab=activeTab(),target=tab?targetUrl(tab.url):'';
if(typeof v7MenuAction==='function'&&v7MenuAction(act,idx,btn,tab,target))return;
if(act==='find')openFind();
else if(act==='focus')toggleFocus();
else if(act==='duplicate')duplicateTab(tab);
else if(act==='pin')togglePin(tab);
else if(act==='blocker'){var bhost=siteKeyForTab(tab);if(!bhost)return;var brules=getSiteRules(bhost);brules.trackers=brules.trackers===false;saveSiteRules(bhost,brules);if(PX.toast)PX.toast(brules.trackers?'Ad & tracker blocker on for '+bhost:'Ad & tracker blocker off for '+bhost,{duration:2200});reloadActiveTab();}
else if(act==='bookmark'){if(!tab||!target)return;if(tab.incognito){if(PX.toast)PX.toast('Bookmarks are off in private tabs');return;}try{if(PX.toggleStar)PX.toggleStar(target,tabTitle(tab));}catch(e){}renderBookmarksBar();paintChrome(true);}
else if(act==='reader'){if(!tab||!target)return;if(tab.url.indexOf('/read/')===0)navigateActive('/p/'+target);else navigateActive('/read/'+target);}
else if(act==='text'){if(target)navigateActive('/text/'+target);}
else if(act==='screenshot'){if(tab&&target)openScreenshotEditor(tab,target);}
else if(act==='translate'){openTranslatePanel();}
else if(act==='pip'){openPip();}
else if(act==='save-offline'){if(tab&&target&&window.PX&&PX.saveOffline)PX.saveOffline(target,tabTitle(tab));}
else if(act==='pdf'){if(target)newTab('/api/pdf?url='+encodeURIComponent(target)+'&inline=1',true);}
else if(act==='share'){if(tab&&target)openShareModal(tab,target);}
else if(act==='tools')openToolsHub();
else if(act==='history')openHistoryPanel();
else if(act==='bookmarks')openBookmarksManager();
else if(act==='reading')openReadingPanel();
else if(act==='rules')openSiteRulesPanel();
else if(act==='privacy')openPrivacyPanel();
else if(act==='routes')openRoutesPanel();
else if(act==='game')openGameModePanel();
else if(act==='userscripts')openUserscriptsPanel();
else if(act==='performance')openPerformancePanel();
else if(act==='theme')openThemeEditor();
else if(act==='dashboard')openDashboardCustomize();
else if(act==='copy')copyActiveLink();
else if(act==='direct'){if(target){closeMenu();try{window.open(target,'_blank','noopener');}catch(e){}if(PX.toast)PX.toast('Opened directly — that site can see your IP',{duration:2400});}}
else if(act==='queue'){toggleQueue(tab,target);openMenu();}
else if(act==='queue-rm'){removeQueue(parseInt(idx,10)||0);openMenu();}
else if(act==='open-queue'){var qi=parseInt(idx,10)||0;var qitem=queue[qi];if(qitem)navigateActive('/p/'+normalizeUrl(qitem.url));}
else if(act==='summary'){if(tab&&target)openSummaryDrawer(tab,target);}
else if(act==='summary-selection'){if(tab&&target&&menuSelection)openSummaryDrawer(tab,target,menuSelection);}
else if(act==='save-session'){saveCurrentSession();openMenu();}
else if(act==='restore-session'){restoreSession(parseInt(idx,10)||0);}
else if(act==='session-rm'){var si=parseInt(idx,10)||0;if(sessions[si]){sessions.splice(si,1);saveSessions();openMenu();}}
else if(act==='shortcuts'){openKeys();}
else if(act==='new-private')newPrivateTab();
else if(act==='split')splitToggle();
else if(act==='reopen')reopenClosed();
else if(act==='reopen-idx')reopenClosed(parseInt(idx,10)||0);
else if(act==='overview')openOverview();
}
function openTabCtx(tab,x,y){
if(!ctxPop||!tab)return;
closeMenu();hideSuggest();closeCtx();
ctxTargetId=tab.id;
var html='';
html+=menuRow('ctx-duplicate','⧉','Duplicate tab');
html+=menuRow('ctx-pin',tab.pinned?'📌':'📍',tab.pinned?'Unpin tab':'Pin tab');
if(tab.url)html+=menuRow('ctx-reload','↻','Reload tab');
if(tab.url)html+=menuRow('ctx-hibernate',tab.hibernated?'☀':'☾',tab.hibernated?'Wake tab':'Hibernate tab');
html+=menuRow('ctx-close','×','Close tab');
html+='<div class="bmenu-sep"></div>';
html+='<div class="ctx-group-row" role="group" aria-label="Tab group"><span class="ctx-group-lbl">Group</span>';
['red','amber','green','blue','violet'].forEach(function(g){html+='<button type="button" class="ctx-dot ctx-dot-'+g+(tab.group===g?' on':'')+'" data-act="ctx-group" data-group="'+g+'" aria-label="'+g+' group" title="'+g+' group"></button>';});
html+='<button type="button" class="ctx-dot ctx-dot-none" data-act="ctx-group" data-group="" aria-label="Remove from group" title="Remove from group">∅</button></div>';
html+='<div class="bmenu-sep"></div>';
html+=menuRow('ctx-new','＋','New tab');
html+=menuRow('ctx-private','◐','New private tab');
ctxPop.innerHTML=html;ctxPop.hidden=false;
ctxPop.style.left=Math.max(8,Math.min(x,window.innerWidth-230))+'px';
ctxPop.style.top=Math.max(8,Math.min(y,window.innerHeight-250))+'px';
ctxPop.style.right='auto';
}
function ctxAction(act,group){
var tab=findTab(ctxTargetId);
closeCtx();
if(act==='ctx-duplicate')duplicateTab(tab);
else if(act==='ctx-pin')togglePin(tab);
else if(act==='ctx-reload'){if(tab&&tab.url){var wasActive=state.active===tab.id;if(wasActive)reloadBtn&&reloadBtn.click();}}
else if(act==='ctx-hibernate'&&tab){try{v8ToggleTabHibernate(tab);}catch(e){}}
else if(act==='ctx-close'&&tab)closeTab(tab.id);
else if(act==='ctx-group'&&tab)setTabGroup(tab,group);
else if(act==='ctx-new')makeTab();
else if(act==='ctx-private')newPrivateTab();
}
function overviewOpen(){return !!(overview&&!overview.hidden);}
function closeOverview(){if(overview)overview.hidden=true;}
function renderOverview(){
if(!overviewGrid)return;
if(overviewTitle)overviewTitle.textContent='Tabs · '+state.tabs.length;
var html='';
state.tabs.forEach(function(t){
var host=t.url?hostOf(t.url):'';
var initial=t.incognito?'◐':((host||'✦').charAt(0)||'✦').toUpperCase();
var hue=t.url&&!t.incognito?hueOf(host):0;
html+='<button type="button" class="b-ov-card'+(t.id===state.active?' active':'')+'" data-ov-tab="'+t.id+'">'+
'<span class="b-ov-fav'+(t.incognito?' private':'')+'"'+(t.url&&!t.incognito?' style="--h:'+hue+'"':'')+'>'+esc(initial)+'</span>'+
'<span class="b-ov-tx"><strong>'+esc(tabTitle(t))+'</strong><small>'+esc(t.incognito?'Private tab':(t.url?displayUrl(t.url):'Start page'))+'</small></span>'+
(t.pinned?'<span class="b-ov-tag">Pinned</span>':'')+
'</button>';
});
html+='<button type="button" class="b-ov-card b-ov-new" data-ov-new="normal"><span class="b-ov-plus">＋</span><span class="b-ov-tx"><strong>New tab</strong><small>Start page &amp; search</small></span></button>';
html+='<button type="button" class="b-ov-card b-ov-new b-ov-private" data-ov-new="private"><span class="b-ov-plus">◐</span><span class="b-ov-tx"><strong>New private tab</strong><small>Wiped on close</small></span></button>';
overviewGrid.innerHTML=html;
}
function openOverview(){
if(!overview)return;
closeMenu();closeCtx();hideSuggest();renderOverview();
overview.hidden=false;
}
function bindFrame(tab,doc){
try{
if(doc&&isInternal(tab.url)&&!doc.getElementById('__cynthia_frame_css')){
var st=doc.createElement('style');st.id='__cynthia_frame_css';
st.textContent='.topbar,.mobile-dock,.foot{display:none!important}body{padding-bottom:0!important}';
(doc.head||doc.documentElement).appendChild(st);
}
try{if(window.PX&&PX.syncFrameTheme)PX.syncFrameTheme();}catch(e){}
if(doc&&isInternal(tab.url)&&(doc.body||doc.documentElement)&&!doc.getElementById('c-stars')&&!doc.getElementById('c-stars-frame')){
try{
var fcv=doc.createElement('canvas');fcv.id='c-stars-frame';fcv.className='c-stars-frame';fcv.setAttribute('aria-hidden','true');
(doc.body||doc.documentElement).appendChild(fcv);
if(typeof cMountStars==='function')cMountStars(fcv,doc,doc.defaultView||window,true);
}catch(e){}
}
if(doc&&!doc.__cynthiaBw){
doc.__cynthiaBw=true;
doc.addEventListener('mousedown',function(){closeMenu();closeCtx();hideSuggest();},true);
doc.addEventListener('click',function(ev){
var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;if(!a)return;
var tgt=String(a.getAttribute('target')||'').toLowerCase();
if(tgt!=='_blank'&&tgt!=='_top'&&tgt!=='_parent')return;
var href=a.getAttribute('href')||'';
if(href.charAt(0)!=='/'||href.charAt(1)==='/')return;
ev.preventDefault();ev.stopPropagation();
if(tgt==='_blank'){newTab(href,true);}else{navigateActive(href);}
},true);
doc.addEventListener('keydown',handleBrowserKey,true);
if(!doc.__cynthiaSelBound){doc.__cynthiaSelBound=true;doc.addEventListener('selectionchange',function(){try{var sl=doc.getSelection?doc.getSelection():null;tab.selection=sl?trim(String(sl.toString())).slice(0,1800):'';}catch(e){}});}
}
var win=doc&&doc.defaultView;
if(win&&!win.__cynthiaNavHooks){
win.__cynthiaNavHooks=true;
var sched=function(){setTimeout(syncActiveUrl,0);};
try{win.addEventListener('popstate',sched);win.addEventListener('hashchange',sched);win.addEventListener('load',sched);}catch(e){}
try{var hp=win.history&&win.history.pushState;if(hp&&!hp.__cynthiaHook){var wp=function(){var r=hp.apply(this,arguments);sched();return r;};wp.__cynthiaHook=true;win.history.pushState=wp;}}catch(e){}
try{var hr=win.history&&win.history.replaceState;if(hr&&!hr.__cynthiaHook){var wr=function(){var r=hr.apply(this,arguments);sched();return r;};wr.__cynthiaHook=true;win.history.replaceState=wr;}}catch(e){}
}
try{var te=doc&&doc.querySelector&&doc.querySelector('title');if(te&&win&&win.MutationObserver&&!te.__cynthiaTitleObs){te.__cynthiaTitleObs=true;new win.MutationObserver(function(){setTimeout(syncActiveUrl,0);}).observe(te,{childList:true,subtree:true,characterData:true});}}catch(e){}
try{if(typeof v7BindFrame==='function')v7BindFrame(tab,doc);}catch(e){}
}catch(e){}
}
function syncActiveUrl(){
var tab=activeTab();if(!tab||!tab.url||tab.lazy)return;
try{
var loc=tab.iframe.contentWindow.location;if(!loc)return;
var path=loc.pathname+loc.search+loc.hash;
if(path.charAt(0)!=='/')return;
var title='';try{title=tab.iframe.contentDocument&&tab.iframe.contentDocument.title||'';}catch(e){}
title=cleanTitle(title,path);
if(path!==tab.url||title!==tab.title){
tab.url=path;tab.title=title;
try{recordPageVisit(tab,tab.iframe.contentDocument);}catch(e){}
if(tab.id===state.active){paintPanes();paintChrome(false);}
renderTabs();saveSoon();
}
}catch(e){}
}
function hibernateStaleTabs(){
if(document.hidden)return;
var mins=hibernateMinutes();if(!mins)return;
var now=Date.now();var changed=false;
state.tabs.forEach(function(t){
if(t.id===state.active||t.lazy||!t.url||t.pinned||t.incognito||t.id===splitId)return;
if(pipState&&pipState.tabId===t.id)return;
if(t.lastActive&&now-t.lastActive>mins*60000){
t.lazy=true;t.loading=false;
try{t.iframe.src='about:blank';}catch(e){}
changed=true;
}
});
if(changed){renderTabs();paintChrome(true);saveSoon();}
}
function applyFramePermissions(tab){
if(!tab||!tab.iframe)return;
var host=siteKeyForTab(tab);var r=getSiteRules(host);
var allow=['clipboard-write','fullscreen'];
if(r.camera!==false)allow.push('camera');
if(r.microphone!==false)allow.push('microphone');
if(r.geolocation!==false)allow.push('geolocation');
if(r.notifications!==false)allow.push('notifications');
try{tab.iframe.setAttribute('allow',allow.join('; '));}catch(e){}
}
function onFrameLoad(tab){
if(!tab||!tab.iframe||tab.lazy)return;
if(state.tabs.indexOf(tab)<0)return;
var frame=tab.iframe;var href='';var loc=null;
try{loc=frame.contentWindow.location;href=loc.href;}catch(e){return;}
if(!href||href==='about:blank'){
if(tab.url){tab.url='';tab.title='';tab.loading=false;if(tab.id===state.active)paintPanes();renderTabs();paintChrome(true);saveSoon();}
return;
}
var path=loc.pathname+loc.search+loc.hash;
if(path.charAt(0)!=='/')return;
tab.url=path;tab.loading=false;if(tab.id===state.active)tab.lastActive=Date.now();
var title='';try{title=frame.contentDocument&&frame.contentDocument.title||'';}catch(e){}
tab.title=cleanTitle(title,path);
bindFrame(tab,frame.contentDocument);
applyFramePermissions(tab);
applyZoom(tab);
try{recordPageVisit(tab,frame.contentDocument);}catch(e){}
try{if(typeof v7OnFrameLoad==='function')v7OnFrameLoad(tab);}catch(e){}
try{
var host=siteKeyForTab(tab);
if(host){var rr=getSiteRules(host);var def=defaultSiteRules();var nondef=false;['js','images','autoplay','trackers','referrer'].forEach(function(k){if(rr[k]!==def[k])nondef=true;});if(nondef)saveSiteRules(host,rr);}
}catch(e){}
if(tab.id===state.active){paintPanes();paintChrome(true);if(findState.open)setTimeout(function(){runFind(false);},40);}
renderTabs();saveSoon();
}
function go(raw){
var v=trim(raw);if(!v)return;
var low=v.toLowerCase();
if(v.indexOf('cynthia://')===0){var rest=v.slice(10);navigateActive(rest?'/'+rest:'');return;}
if(v.charAt(0)==='/'){navigateActive(v);return;}
if(low.indexOf('reader:')===0){var r=trim(v.slice(7));if(looksUrl(r)){navigateActive('/read/'+normalizeUrl(r));return;}}
var bang=parseBang(v);
if(bang){navigateActive(bang.url?'/p/'+bang.url:searchPath(bang.query,bang.engine));return;}
try{
var km=/^!?([a-z0-9_-]{1,16})\s+(.+)$/i.exec(v);
if(km&&typeof getCustomEngines==='function'){
var kw=km[1].toLowerCase();
var eng=getCustomEngines().filter(function(e){return e.keyword&&String(e.keyword).toLowerCase()===kw;})[0];
if(eng){navigateActive(searchPath(trim(km[2]),eng.id));return;}
}
}catch(e){}
if(looksUrl(v)){navigateActive('/p/'+normalizeUrl(v));return;}
navigateActive(searchPath(v,getEngine()));
}
function handleBrowserKey(e){
var mod=e.ctrlKey||e.metaKey;var k=String(e.key||'').toLowerCase();
if(e.key==='Escape'){
if(shellModalOpen()){e.preventDefault();closeShellModal();return;}
if(keysOpen()){e.preventDefault();closeKeys();return;}
if(menuOpen()){e.preventDefault();closeMenu();return;}
if(ctxOpen()){e.preventDefault();closeCtx();return;}
if(overviewOpen()){e.preventDefault();closeOverview();return;}
if(drawer&&!drawer.hidden){e.preventDefault();closeSummaryDrawer();return;}
if(findState.open){e.preventDefault();closeFind();return;}
if(gameMode){e.preventDefault();setGameMode(false);return;}
if(focusMode){e.preventDefault();setFocusMode(false);return;}
if(suggestOpen()){e.preventDefault();hideSuggest();addr.blur();return;}
}
if(bModalEl&&!mod)return;
var ids=['palette','find','find-next','focus','zoom-in','zoom-out','zoom-reset','newtab','closetab','reopen','private','overview','split','sidebar','history','bookmarks','notifications','translate','screenshot','game','pip','tools'];
for(var i=0;i<ids.length;i++){
var id=ids[i];
if(matchShortcut(e,id)){
e.preventDefault();
if(id==='find-next')findStep(e.shiftKey?-1:1);
else runShortcut(id);
return;
}
}
if(mod&&!e.altKey){
if(e.shiftKey&&e.key==='Tab'){e.preventDefault();cycle(-1);return;}
if(!typingTarget(e)&&e.key==='Tab'){e.preventDefault();cycle(e.shiftKey?-1:1);return;}
if(!e.shiftKey){
if(k==='l'){e.preventDefault();addr.focus();addr.select();return;}
if(k==='r'){e.preventDefault();if(reloadBtn&&!reloadBtn.disabled)reloadBtn.click();return;}
if(k==='='||k==='+'){e.preventDefault();zoomStep(0.1);return;}
if(k==='-'||k==='_'){e.preventDefault();zoomStep(-0.1);return;}
if(k==='0'){e.preventDefault();zoomReset();return;}
if(k.length===1&&k>='1'&&k<='9'){
var n=parseInt(k,10);
if(n===9){if(state.tabs.length){e.preventDefault();setActive(state.tabs[state.tabs.length-1].id);}}
else if(state.tabs[n-1]){e.preventDefault();setActive(state.tabs[n-1].id);}
return;
}
}
}
if(e.altKey&&!mod){
if(e.key==='ArrowLeft'){e.preventDefault();if(backBtn&&!backBtn.disabled)backBtn.click();return;}
if(e.key==='ArrowRight'){e.preventDefault();if(fwdBtn&&!fwdBtn.disabled)fwdBtn.click();return;}
}
var tg=(e.target&&e.target.tagName||'').toLowerCase();
var typing=tg==='input'||tg==='textarea'||tg==='select'||(e.target&&e.target.isContentEditable);
if(e.key==='?'&&!mod&&!e.altKey&&!typing&&!bModalEl){e.preventDefault();openKeys();return;}
}
function typingTarget(e){
var tg=(e.target&&e.target.tagName||'').toLowerCase();
return tg==='input'||tg==='textarea'||tg==='select'||(e.target&&e.target.isContentEditable);
}
omni.addEventListener('submit',function(e){
e.preventDefault();
if(suggestIndex>=0&&suggestItems[suggestIndex]){var it=suggestItems[suggestIndex];hideSuggest();addr.blur();it.run();return;}
go(addr.value);hideSuggest();addr.blur();
});
addr.addEventListener('focus',function(){
setTimeout(function(){try{addr.select();}catch(e){}showSuggest();},0);
});
addr.addEventListener('input',function(){clearTimeout(sugTimer);sugTimer=setTimeout(showSuggest,40);});
addr.addEventListener('blur',function(){setTimeout(hideSuggest,140);});
addr.addEventListener('keydown',function(e){
if(e.key==='ArrowDown'){if(suggestOpen()){e.preventDefault();moveSuggest(1);}return;}
if(e.key==='ArrowUp'){if(suggestOpen()){e.preventDefault();moveSuggest(-1);}return;}
if(e.key==='Escape'){
if(suggestOpen()){e.preventDefault();e.stopPropagation();hideSuggest();addr.blur();}
else{addr.blur();paintChrome(true);}
return;
}
if(e.key==='Tab'&&!e.shiftKey&&suggestOpen()&&suggestIndex>=0){e.preventDefault();var it=suggestItems[suggestIndex];hideSuggest();addr.blur();it.run();return;}
});
if(suggestEl){
suggestEl.addEventListener('mousedown',function(e){e.preventDefault();});
suggestEl.addEventListener('click',function(e){
var row=e.target&&e.target.closest?e.target.closest('.os-item'):null;if(!row)return;
var i=parseInt(row.getAttribute('data-idx'),10);var it=suggestItems[i];if(!it)return;
hideSuggest();addr.blur();it.run();
});
suggestEl.addEventListener('mousemove',function(e){
var row=e.target&&e.target.closest?e.target.closest('.os-item'):null;if(!row)return;
var i=parseInt(row.getAttribute('data-idx'),10);if(i===suggestIndex)return;
suggestIndex=i;var rows=suggestEl.querySelectorAll('.os-item');
for(var j=0;j<rows.length;j++){var on=j===i;rows[j].classList.toggle('sel',on);rows[j].setAttribute('aria-selected',on?'true':'false');}
});
}
if(backBtn)backBtn.addEventListener('click',function(){var tab=activeTab();if(!tab||!tab.url)return;try{tab.iframe.contentWindow.history.back();}catch(e){}});
if(fwdBtn)fwdBtn.addEventListener('click',function(){var tab=activeTab();if(!tab||!tab.url)return;try{tab.iframe.contentWindow.history.forward();}catch(e){}});
if(reloadBtn)reloadBtn.addEventListener('click',function(){
var tab=activeTab();if(!tab||!tab.url)return;
tab.loading=true;paintChrome(true);renderTabs();
try{tab.iframe.contentWindow.location.reload();}catch(e){try{tab.iframe.src=tab.url;}catch(err){}}
});
if(homeBtn)homeBtn.addEventListener('click',function(){openHome();});
if(newBtn)newBtn.addEventListener('click',makeTab);
if(brandBtn)brandBtn.addEventListener('click',function(){openHome();});
if(starBtn)starBtn.addEventListener('click',function(){
var tab=activeTab();if(!tab)return;
if(tab.incognito){if(PX.toast)PX.toast('Bookmarks are off in private tabs');return;}
var target=targetUrl(tab.url);if(!target)return;
try{if(PX.toggleStar)PX.toggleStar(target,tabTitle(tab));}catch(e){}
renderBookmarksBar();paintChrome(true);
});
var sidebarToggleBtn=document.getElementById('b-sidebar-toggle');
if(sidebarToggleBtn)sidebarToggleBtn.addEventListener('click',toggleSidebar);
var notifBtn=document.getElementById('b-notif');
if(notifBtn)notifBtn.addEventListener('click',function(){openNotifCenter();});
if(readerBtn)readerBtn.addEventListener('click',function(){
var tab=activeTab();if(!tab)return;var target=targetUrl(tab.url);if(!target)return;
if(tab.url.indexOf('/read/')===0)navigateActive('/p/'+target);else navigateActive('/read/'+target);
});
if(focusBtn)focusBtn.addEventListener('click',toggleFocus);
if(restoreBtn)restoreBtn.addEventListener('click',function(){setFocusMode(false);});
if(menuBtn)menuBtn.addEventListener('click',function(){if(menuOpen())closeMenu();else openMenu();});
if(menuPop){
menuPop.addEventListener('click',function(e){
var b=e.target&&e.target.closest?e.target.closest('[data-act]'):null;if(!b||b.disabled)return;
menuAction(b.getAttribute('data-act'),b.getAttribute('data-idx'),b);
});
}
if(ctxPop){
ctxPop.addEventListener('click',function(e){
var b=e.target&&e.target.closest?e.target.closest('[data-act]'):null;if(!b||b.disabled)return;
ctxAction(b.getAttribute('data-act'),b.getAttribute('data-group')||'');
});
}
tabsEl.addEventListener('contextmenu',function(e){
var b=e.target&&e.target.closest?e.target.closest('.btab'):null;if(!b)return;
e.preventDefault();var tab=findTab(b.getAttribute('data-tab-id'));if(tab)openTabCtx(tab,e.clientX,e.clientY);
});
tabsEl.addEventListener('wheel',function(e){
if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){tabsEl.scrollLeft+=e.deltaY;e.preventDefault();}
},{passive:false});
if(findBar){
findInput.addEventListener('input',function(){clearTimeout(findTimer);findTimer=setTimeout(function(){runFind(true);},45);});
findInput.addEventListener('keydown',function(e){
if(e.key==='Enter'){e.preventDefault();findStep(e.shiftKey?-1:1);return;}
if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeFind();return;}
});
findPrev.addEventListener('click',function(){findStep(-1);});
findNext.addEventListener('click',function(){findStep(1);});
findClose.addEventListener('click',closeFind);
var fRe=document.getElementById('b-find-regex'),fAll=document.getElementById('b-find-alltabs');
if(fRe)fRe.addEventListener('click',function(){findState.regex=!findState.regex;fRe.classList.toggle('on',findState.regex);runFind(true);});
if(fAll)fAll.addEventListener('click',openFindAllPanel);
}
if(overview){
overview.addEventListener('click',function(e){
if(e.target===overview){closeOverview();return;}
if(e.target&&e.target.closest&&e.target.closest('[data-ov-close]')){closeOverview();return;}
var t=e.target&&e.target.closest?e.target.closest('[data-ov-tab]'):null;
if(t){var id=t.getAttribute('data-ov-tab');closeOverview();setActive(id);return;}
var n=e.target&&e.target.closest?e.target.closest('[data-ov-new]'):null;
if(n){var kind=n.getAttribute('data-ov-new');closeOverview();if(kind==='private')newPrivateTab();else makeTab();}
});
}
if(drawerClose)drawerClose.addEventListener('click',closeSummaryDrawer);
if(sumForm){
sumForm.addEventListener('submit',function(e){
e.preventDefault();
var q=trim(sumQ?sumQ.value:'');if(!q||!summaryContext.url||!drawerBody)return;
if(sumBtn)sumBtn.disabled=true;
if(PX.summaryRequest){
var payload={action:'ask',title:summaryContext.title,question:q};
if(summaryContext.url)payload.url=summaryContext.url;
if(summaryContext.text)payload.text=summaryContext.text;
var pr=PX.summaryRequest(payload,drawerBody,{loading:'Looking for the answer in this page…'});
if(pr&&pr.then)pr.then(function(d){if(sumBtn)sumBtn.disabled=false;if(d&&sumQ)sumQ.value='';});else if(sumBtn)sumBtn.disabled=false;
}else if(sumBtn)sumBtn.disabled=false;
});
}
document.addEventListener('mousedown',function(e){
if(menuOpen()&&menuPop&&!menuPop.contains(e.target)&&e.target!==menuBtn&&(!menuBtn||!menuBtn.contains(e.target)))closeMenu();
if(ctxOpen()&&ctxPop&&!ctxPop.contains(e.target))closeCtx();
if(suggestOpen()&&suggestEl&&!suggestEl.contains(e.target)&&e.target!==addr)hideSuggest();
if(overviewOpen()&&overview&&e.target===overview)closeOverview();
});
document.addEventListener('keydown',handleBrowserKey);
window.addEventListener('blur',function(){setTimeout(hideSuggest,140);});
document.addEventListener('fullscreenchange',function(){
if(!document.fullscreenElement&&root.classList.contains('chrome-hidden')){focusMode=false;syncFocusUI();}
});
var homeForm=document.getElementById('home-search');
if(homeForm){
var engineSel=homeForm.querySelector('select[name=engine]');
if(engineSel){
var savedEngine=getEngine();
try{if(savedEngine)engineSel.value=savedEngine;}catch(e){}
engineSel.addEventListener('change',function(){try{localStorage.setItem(ENGINE_STORE,engineSel.value);}catch(e){}});
}
homeForm.addEventListener('submit',function(e){
e.preventDefault();var inp=homeForm.querySelector('input[name=q]');if(!inp)return;
var v=trim(inp.value);if(!v)return;
var bang=parseBang(v);
var eng=bang?(bang.engine||bang.engine):(engineSel?engineSel.value:getEngine());
var target=bang?(bang.url?('/p/'+bang.url):searchPath(bang.query,eng)):(looksUrl(v)?('/p/'+normalizeUrl(v)):searchPath(v,eng));
navigateActive(target);
});
}
document.addEventListener('click',function(e){
if(e.defaultPrevented)return;
var a=e.target&&e.target.closest?e.target.closest('#browser-start a[href]'):null;if(!a)return;
var href=a.getAttribute('href')||'';if(href.charAt(0)!=='/'||href.charAt(1)==='/')return;
if(a.hasAttribute('data-focus-search'))return;
e.preventDefault();navigateActive(href);
});
setInterval(function(){
if(document.hidden)return;
syncActiveUrl();
hibernateStaleTabs();
},2500);
if(PX)PX.isIncognito=function(){var t=activeTab();return !!(t&&t.incognito);};
function bGet(key,def){try{var v=localStorage.getItem(key);return v==null?def:JSON.parse(v);}catch(e){return def;}}
function bSet(key,val){try{localStorage.setItem(key,JSON.stringify(val));return true;}catch(e){return false;}}
function siteKeyForTab(tab){
if(!tab||!tab.url)return '';
var u=targetUrl(tab.url);if(!u)return '';
try{return new URL(u).host.toLowerCase();}catch(e){return '';}
}
function baseHostKey(h){h=String(h||'').toLowerCase().split(':')[0];var p=h.split('.');return p.length>2?p.slice(-2).join('.'):h;}
function ruleCookieName(h){return 'px_rules_'+String(h||'').toLowerCase().replace(/[^a-z0-9.-]/g,'_');}
function defaultSiteRules(){return {js:true,images:true,autoplay:true,trackers:true,referrer:true,proxy:true,camera:true,microphone:true,geolocation:true,notifications:true};}
function getSiteRules(host){
var out=defaultSiteRules();if(!host)return out;
var map=bGet('px_site_rules_v1',{});if(!map||typeof map!=='object')map={};
var r=map[String(host).toLowerCase()]||map[baseHostKey(host)];
if(r&&typeof r==='object'){['js','images','autoplay','trackers','referrer','proxy','camera','microphone','geolocation','notifications'].forEach(function(k){if(r[k]!==undefined)out[k]=!!r[k];});}
return out;
}
function saveSiteRules(host,rules){
if(!host)return;
rules=rules||defaultSiteRules();
var allDefault=true;['js','images','autoplay','trackers','referrer','proxy','camera','microphone','geolocation','notifications'].forEach(function(k){if(rules[k]===false)allDefault=false;});
var map=bGet('px_site_rules_v1',{});if(!map||typeof map!=='object')map={};
var h=String(host).toLowerCase();
if(allDefault){delete map[h];try{delete map[baseHostKey(h)];}catch(e){}}
else{map[h]={js:rules.js!==false,images:rules.images!==false,autoplay:rules.autoplay!==false,trackers:rules.trackers!==false,referrer:rules.referrer!==false,proxy:rules.proxy!==false,camera:rules.camera!==false,microphone:rules.microphone!==false,geolocation:rules.geolocation!==false,notifications:rules.notifications!==false};}
bSet('px_site_rules_v1',map);
var names=[h];var bh=baseHostKey(h);if(bh&&bh!==h)names.push(bh);
try{
names.forEach(function(n){
var cn=ruleCookieName(n);
if(allDefault)document.cookie=cn+'=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
else document.cookie=cn+'='+encodeURIComponent(JSON.stringify(rules))+' ; path=/; max-age=31536000; SameSite=Lax';
});
}catch(e){}
}
function shellModalOpen(){return !!bModalEl;}
var bModalEl=null,bModalCfg=null;
function closeShellModal(){
if(!bModalEl)return;
var m=bModalEl;var cfg=bModalCfg;bModalEl=null;bModalCfg=null;
try{if(cfg&&typeof cfg.onClose==='function')cfg.onClose();}catch(e){}
try{m.remove();}catch(e){}
}
function openShellModal(cfg){
closeShellModal();
cfg=cfg||{};
var m=document.createElement('div');m.className='b-modal';
var cardClass='b-modal-card'+(cfg.wide?' wide':'')+(cfg.narrow?' narrow':'');
m.innerHTML='<div class="'+cardClass+'" role="dialog" aria-modal="true" aria-label="'+esc(cfg.title||'Cynthia Browser')+'">'+
'<div class="b-modal-head"><div><span class="b-eyebrow">'+esc(cfg.eyebrow||'Cynthia Browser')+'</span><strong>'+esc(cfg.title||'')+'</strong>'+(cfg.sub?'<small>'+esc(cfg.sub)+'</small>':'')+'</div><button type="button" class="b-modal-close" aria-label="Close">×</button></div>'+
'<div class="b-modal-body"></div></div>';
var body=m.querySelector('.b-modal-body');
if(cfg.body)body.innerHTML=cfg.body;
root.appendChild(m);
bModalEl=m;bModalCfg=cfg;
m.addEventListener('mousedown',function(e){if(e.target===m)closeShellModal();});
m.querySelector('.b-modal-close').addEventListener('click',closeShellModal);
if(typeof cfg.onMount==='function'){try{cfg.onMount(body,m);}catch(e){}}
setTimeout(function(){var f=body.querySelector('[autofocus],input,textarea,select,button');if(f&&f.focus&&!body.querySelector('.b-shot-wrap'))try{f.focus();}catch(e){}},40);
return m;
}
function notifList(){var l=bGet('px_notifications_v1',[]);return Array.isArray(l)?l:[];}
function notifSeenAt(){var n=parseInt(localStorage.getItem('px_notif_seen_v1')||'0',10);return isNaN(n)?0:n;}
function notifMarkSeen(){try{localStorage.setItem('px_notif_seen_v1',String(Date.now()));}catch(e){}updateNotifDot();}
function updateNotifDot(){
var dot=document.getElementById('b-notif-dot');if(!dot)return;
var list=notifList();var seen=notifSeenAt();var unread=0;
for(var i=0;i<list.length;i++)if((list[i].at||0)>seen)unread++;
dot.hidden=unread===0;
var btn=document.getElementById('b-notif');if(btn)btn.title='Notification center'+(unread?' · '+unread+' new':'');
}
function openNotifCenter(){
var list=notifList();var dnd=false;try{dnd=localStorage.getItem('px_notify_dnd')==='1';}catch(e){}
var html='<div class="b-m-row"><div class="b-m-row-tx"><strong>Do Not Disturb</strong><small>Keep recording toasts here, but hide them on screen.</small></div><button type="button" class="b-m-toggle'+(dnd?' on':'')+'" id="b-notif-dnd" aria-label="Toggle Do Not Disturb"></button></div>';
html+='<div class="b-m-section"><div class="b-m-title">Recent notifications</div><div class="b-m-list" id="b-notif-list"></div></div>';
openShellModal({eyebrow:'Activity',title:'Notification center',sub:'Everything Cynthia Browser has told you recently.',narrow:true,body:html,onMount:function(body){
function paint(){
var l=notifList();var el=body.querySelector('#b-notif-list');if(!el)return;
if(!l.length){el.innerHTML='<div class="b-m-empty">No notifications yet.</div>';return;}
var h='';
l.slice(0,40).forEach(function(n){
var t='';try{t=new Date(n.at||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}catch(e){}
h+='<div class="b-m-item"><span class="b-m-ic plain">'+(n.error?'!':'✓')+'</span><div class="b-m-item-main"><strong>'+esc(n.msg||'')+'</strong><small>'+esc(t)+'</small></div></div>';
});
el.innerHTML=h;
}
paint();
var tog=body.querySelector('#b-notif-dnd');if(tog)tog.addEventListener('click',function(){
var on=tog.classList.toggle('on');try{localStorage.setItem('px_notify_dnd',on?'1':'0');}catch(e){}
});
var clear=document.createElement('button');clear.type='button';clear.className='b-m-btn';clear.textContent='Clear notifications';
clear.addEventListener('click',function(){bSet('px_notifications_v1',[]);paint();notifMarkSeen();});
body.appendChild(clear);
}});
notifMarkSeen();
}
document.addEventListener('px-notify',function(){updateNotifDot();});
function mixHex(a,b,t){
function p(h){h=String(h||'').replace('#','');if(h.length===3)h=h.charAt(0)+h.charAt(0)+h.charAt(1)+h.charAt(1)+h.charAt(2)+h.charAt(2);return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0];}
var x=p(a),y=p(b);var r=Math.round(x[0]+(y[0]-x[0])*t),g=Math.round(x[1]+(y[1]-x[1])*t),bl=Math.round(x[2]+(y[2]-x[2])*t);
return '#'+[r,g,bl].map(function(v){var s=Math.max(0,Math.min(255,v)).toString(16);return s.length<2?'0'+s:s;}).join('');
}
function hexToRgbStr(h){var c=mixHex(h,'#000000',0);var m=c.match(/^#(..)(..)(..)$/);if(!m)return '124,58,237';return parseInt(m[1],16)+','+parseInt(m[2],16)+','+parseInt(m[3],16);}
function applyShellBg(){var bg=bGet('px_shell_bg_v1','aurora');if(!bg||bg==='aurora')root.removeAttribute('data-bg');else root.setAttribute('data-bg',bg);}
function getThemeSchedule(){return bGet('px_theme_schedule_v1',{auto:false,dark:'20:00',light:'07:00'});}
function applyThemeSchedule(){
var s=getThemeSchedule();if(!s||!s.auto)return;
function toMin(v){var p=String(v||'0:0').split(':');return (parseInt(p[0],10)||0)*60+(parseInt(p[1],10)||0);}
var now=new Date();var cur=now.getHours()*60+now.getMinutes();var d=toMin(s.dark),l=toMin(s.light);
var isDark=d>l?(cur>=d||cur<l):(cur>=d&&cur<l);
try{localStorage.setItem('px_theme',isDark?'dark':'light');}catch(e){}
if(window.PX&&PX.setTheme)PX.setTheme(isDark?'dark':'light');
}
var THEME_BGS=[['aurora','Aurora'],['mesh','Mesh'],['sunset','Sunset'],['forest','Forest'],['mono','Mono'],['stars','Stars'],['nebula','Nebula'],['minimal','Minimal']];
function themeBgGradient(id){return id==='mesh'?'radial-gradient(circle at 25% 25%,#8b5cf6,transparent 60%),linear-gradient(135deg,#22b8ff,#0f172a)':id==='sunset'?'linear-gradient(135deg,#ff7a3d,#ff4f9a,#8b5cf6)':id==='forest'?'linear-gradient(135deg,#22d3a6,#0ea5a5,#0f172a)':id==='mono'?'linear-gradient(135deg,#e5e7eb,#374151)':id==='stars'?'radial-gradient(circle at 30% 30%,#fff,#1e1b4b 40%,#05060b)':id==='nebula'?'radial-gradient(circle at 22% 28%,#a855f7,transparent 42%),radial-gradient(circle at 78% 72%,#22d3ee,transparent 45%),linear-gradient(135deg,#1e1b4b,#05060b)':id==='minimal'?'linear-gradient(135deg,#111827,#030712)':'linear-gradient(135deg,#ff4f9a,#8b5cf6,#22b8ff)';}
function openThemeEditor(){
var curT='';try{curT=localStorage.getItem('px_theme')||'system';}catch(e){curT='system';}
var curA='';try{curA=localStorage.getItem('px_accent')||'rose';}catch(e){curA='rose';}
var sched=getThemeSchedule();var bg=bGet('px_shell_bg_v1','aurora');
var accents=[['rose','Rose','#ff4f9a','#8b5cf6'],['violet','Violet','#8b5cf6','#4f7cff'],['ocean','Ocean','#22b8ff','#3b6dff'],['emerald','Emerald','#22d3a6','#0ea5a5'],['amber','Amber','#ffb020','#ff7a3d'],['slate','Slate','#8b9bb4','#5b6b85']];
var html='<div class="b-m-section"><div class="b-m-title">Theme</div><div class="b-m-inline" id="b-theme-mode">';
[['system','System'],['light','Light'],['dark','Dark']].forEach(function(x){html+='<button type="button" class="b-m-btn'+(curT===x[0]?' primary':'')+'" data-tmode="'+x[0]+'">'+x[1]+'</button>';});
html+='</div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Accent color</div><div class="b-m-swatch-row" id="b-theme-acc">';
accents.forEach(function(a){html+='<button type="button" class="b-m-swatch'+(curA===a[0]?' on':'')+'" data-acc="'+a[0]+'" title="'+a[1]+'" style="background:linear-gradient(135deg,'+a[2]+','+a[3]+')"></button>';});
html+='<input type="color" id="b-theme-custom" title="Custom accent" value="#8b5cf6" style="width:32px;height:32px;border:0;background:transparent;padding:0;cursor:pointer"></div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Auto schedule</div><div class="b-m-row"><div class="b-m-row-tx"><strong>Switch theme automatically</strong><small>Dark at '+esc(sched.dark)+' · Light at '+esc(sched.light)+'</small></div><button type="button" class="b-m-toggle'+(sched.auto?' on':'')+'" id="b-theme-auto"></button></div>'+
'<div class="b-m-inline"><label class="b-m-note">Dark at <input type="time" class="b-m-input" id="b-theme-dark" value="'+esc(sched.dark)+'" style="width:118px"></label><label class="b-m-note">Light at <input type="time" class="b-m-input" id="b-theme-light" value="'+esc(sched.light)+'" style="width:118px"></label></div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Shell background</div><div class="b-m-swatch-row" id="b-theme-bg">';
THEME_BGS.forEach(function(x){var grad=themeBgGradient(x[0]);html+='<button type="button" class="b-m-swatch'+(bg===x[0]?' on':'')+'" data-bgopt="'+x[0]+'" title="'+x[1]+'" style="background:'+grad+'"></button>';});
html+='</div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Theme presets</div><div class="b-m-inline" id="b-theme-presets"></div><div class="b-m-inline"><input class="b-m-input" id="b-theme-preset-name" placeholder="Preset name (e.g. Midnight)" style="max-width:220px"><button type="button" class="b-m-btn primary" id="b-theme-preset-save">Save current</button></div><p class="b-m-note">Save your theme, accent, background and schedule, then switch between combos with one click.</p></div>';
html+='<div class="b-m-section"><div class="b-m-title">Startup</div><div class="b-m-row"><div class="b-m-row-tx"><strong>Restore tabs on launch</strong><small>Off = always open the home screen first</small></div><button type="button" class="b-m-toggle'+(bGet('px_startup_restore_v1',false)?' on':'')+'" id="b-startup-restore"></button></div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Private mode</div><div class="b-m-inline"><label class="b-m-note">Auto-clear private tabs after <select class="b-m-select" id="b-priv-auto" style="width:auto;margin-left:6px">';
[[0,'Off'],[5,'5 minutes'],[15,'15 minutes'],[30,'30 minutes'],[60,'1 hour']].forEach(function(o){html+='<option value="'+o[0]+'"'+(Number(bGet('px_private_auto_min_v1',0))===o[0]?' selected':'')+'>'+o[1]+'</option>';});
html+='</select></label></div><p class="b-m-note">Private tabs keep isolated cookies and are wiped when the last private tab closes. With a timer on, inactive private tabs are closed and wiped automatically.</p></div>';
html+=typeof v7ThemeStudioHtml==='function'?v7ThemeStudioHtml():'';
openShellModal({eyebrow:'Personalize',title:'Theme editor',sub:'Theme, accent, schedule, backgrounds, presets, custom CSS and import/export.',body:html,onMount:function(body){
function paintMode(t){body.querySelectorAll('[data-tmode]').forEach(function(b){b.classList.toggle('primary',b.getAttribute('data-tmode')===t);});}
body.querySelectorAll('[data-tmode]').forEach(function(b){b.addEventListener('click',function(){var t=b.getAttribute('data-tmode');try{localStorage.setItem('px_theme',t);}catch(e){}if(window.PX&&PX.setTheme)PX.setTheme(t);paintMode(t);});});
body.querySelectorAll('[data-acc]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-acc');try{localStorage.removeItem('px_accent_custom');localStorage.setItem('px_accent',k);}catch(e){}if(window.PX&&PX.setAccent)PX.setAccent(k);body.querySelectorAll('[data-acc]').forEach(function(x){x.classList.toggle('on',x===b);});});});
var cc=body.querySelector('#b-theme-custom');if(cc)cc.addEventListener('input',function(){var a=cc.value,b=mixHex(a,'#7c3aed',0.42);var obj={a:a,b:b,r:hexToRgbStr(a),r2:hexToRgbStr(b)};try{localStorage.setItem('px_accent_custom',JSON.stringify(obj));localStorage.setItem('px_accent','custom');}catch(e){}if(window.PX&&PX.setAccent)PX.setAccent('custom');body.querySelectorAll('[data-acc]').forEach(function(x){x.classList.remove('on');});});
var autoBtn=body.querySelector('#b-theme-auto');if(autoBtn)autoBtn.addEventListener('click',function(){var s=getThemeSchedule();s.auto=!s.auto;bSet('px_theme_schedule_v1',s);autoBtn.classList.toggle('on',s.auto);if(s.auto)applyThemeSchedule();});
var dIn=body.querySelector('#b-theme-dark'),lIn=body.querySelector('#b-theme-light');
function saveTimes(){var s=getThemeSchedule();if(dIn)s.dark=dIn.value||'20:00';if(lIn)s.light=lIn.value||'07:00';bSet('px_theme_schedule_v1',s);if(s.auto)applyThemeSchedule();}
if(dIn)dIn.addEventListener('change',saveTimes);if(lIn)lIn.addEventListener('change',saveTimes);
body.querySelectorAll('[data-bgopt]').forEach(function(b){b.addEventListener('click',function(){var v=b.getAttribute('data-bgopt');bSet('px_shell_bg_v1',v);applyShellBg();body.querySelectorAll('[data-bgopt]').forEach(function(x){x.classList.toggle('on',x===b);});});});
var prBox=body.querySelector('#b-theme-presets');
function paintPresets(){
if(!prBox)return;
var pinned=THEME_PRESET_PRESETS.map(function(p,i){return '<button type="button" class="b-m-btn" data-builtin-preset="'+i+'">'+esc(p.name)+'</button>';}).join('');
var saved=getThemePresets().map(function(p,i){return '<span class="b-m-inline" style="gap:4px"><button type="button" class="b-m-btn" data-preset-apply="'+i+'">'+esc(p.name||('Preset '+(i+1)))+'</button><button type="button" class="b-m-btn danger" data-preset-del="'+i+'" title="Delete preset">×</button></span>';}).join('');
prBox.innerHTML=pinned+saved;
prBox.querySelectorAll('[data-builtin-preset]').forEach(function(b){b.addEventListener('click',function(){var p=THEME_PRESET_PRESETS[parseInt(b.getAttribute('data-builtin-preset'),10)];if(p){applyThemeSnapshot(p);syncThemeEditor(body);if(PX.toast)PX.toast('Applied '+p.name+' preset');}});});
prBox.querySelectorAll('[data-preset-apply]').forEach(function(b){b.addEventListener('click',function(){var p=getThemePresets()[parseInt(b.getAttribute('data-preset-apply'),10)];if(p){applyThemeSnapshot(p);syncThemeEditor(body);if(PX.toast)PX.toast('Applied '+(p.name||'preset'));}});});
prBox.querySelectorAll('[data-preset-del]').forEach(function(b){b.addEventListener('click',function(){var l=getThemePresets();l.splice(parseInt(b.getAttribute('data-preset-del'),10),1);saveThemePresets(l);paintPresets();});});
}
function syncThemeEditor(body){
var t='system';try{t=localStorage.getItem('px_theme')||'system';}catch(e){}
var a='rose';try{a=localStorage.getItem('px_accent')||'rose';}catch(e){}
var bg2=bGet('px_shell_bg_v1','aurora');
body.querySelectorAll('[data-tmode]').forEach(function(x){x.classList.toggle('primary',x.getAttribute('data-tmode')===t);});
body.querySelectorAll('[data-acc]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-acc')===a);});
body.querySelectorAll('[data-bgopt]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-bgopt')===bg2);});
}
paintPresets();
var ps=body.querySelector('#b-theme-preset-save');if(ps)ps.addEventListener('click',function(){var inp=body.querySelector('#b-theme-preset-name');var name=trim(inp?inp.value:'');var snap=snapshotTheme();snap.name=name||('Preset '+(getThemePresets().length+1));var l=getThemePresets();l.push(snap);saveThemePresets(l);if(inp)inp.value='';paintPresets();if(PX.toast)PX.toast('Saved theme preset');});
var sr=body.querySelector('#b-startup-restore');if(sr)sr.addEventListener('click',function(){var v=!bGet('px_startup_restore_v1',false);bSet('px_startup_restore_v1',v);sr.classList.toggle('on',v);if(PX.toast)PX.toast(v?'Tabs will be restored on launch':'Home screen will always open first');});
var pa=body.querySelector('#b-priv-auto');if(pa)pa.addEventListener('change',function(){var v=Number(pa.value)||0;bSet('px_private_auto_min_v1',v);if(PX.toast)PX.toast(v?'Private tabs auto-clear after '+v+' min':'Private auto-clear off');});
try{if(typeof v7BindThemeStudio==='function')v7BindThemeStudio(body);}catch(e){}
}});
}
setInterval(applyThemeSchedule,60000);
var DASH_KEY='px_dashboard_v1';
function getDash(){var d=bGet(DASH_KEY,null);if(!d||typeof d!=='object'){d={clock:true,weather:true,city:'London',shortcuts:[{title:'Poki',url:'https://poki.com'},{title:'CrazyGames',url:'https://www.crazygames.com'},{title:'Wikipedia',url:'https://en.wikipedia.org'}]};}if(!Array.isArray(d.shortcuts))d.shortcuts=[];return d;}
var weatherCache=bGet('px_weather_cache_v1',null);
function weatherCodeText(c){var m={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Rime fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Snow',73:'Snow',75:'Heavy snow',80:'Showers',81:'Showers',82:'Heavy showers',95:'Thunderstorm',96:'Hailstorm',99:'Hailstorm'};return m[c]||'Weather';}
function renderDashboard(){
var dash=document.getElementById('b-dash');if(!dash)return;
var cfg=getDash();
var nt=document.getElementById('newtab-view');
if(nt){
var tm=document.getElementById('nt-time');var dt=document.getElementById('nt-date');
if(tm)tm.style.display=cfg.clock===false?'none':'';
if(dt)dt.style.display=cfg.clock===false?'none':'';
}
var h='';
if(cfg.weather!==false)h+='<div class="b-dash-card b-dash-weather" id="b-dash-weather"><div class="w-meta"><strong id="b-dash-city">'+esc(cfg.city||'London')+'</strong><small id="b-dash-wdesc">Loading weather…</small></div><span class="w-temp" id="b-dash-temp">--°</span></div>';
if(cfg.shortcuts&&cfg.shortcuts.length){
h+='<div class="b-dash-shortcuts" id="b-dash-sc">';
cfg.shortcuts.slice(0,8).forEach(function(s,i){if(!s||!s.url)return;h+='<button type="button" class="b-dash-sc" data-dash-sc="'+i+'"><span>'+esc(s.title||hostOf(s.url)||s.url)+'</span></button>';});
h+='</div>';
}
h+='<button type="button" class="b-dash-custom" id="b-dash-custom">⚙ Customize dashboard</button>';
dash.innerHTML=h;
var scEl=dash.querySelector('#b-dash-sc');if(scEl)scEl.addEventListener('click',function(e){var b=e.target&&e.target.closest?e.target.closest('[data-dash-sc]'):null;if(!b)return;var cfg2=getDash();var item=cfg2.shortcuts[parseInt(b.getAttribute('data-dash-sc'),10)];if(!item||!item.url)return;var u=trim(item.url);if(u.charAt(0)==='/'){navigateActive(u);return;}if(looksUrl(u))navigateActive('/p/'+normalizeUrl(u));else navigateActive(searchPath(u,getEngine()));});
var cb=dash.querySelector('#b-dash-custom');if(cb)cb.addEventListener('click',openDashboardCustomize);
updateDashClock();if(cfg.weather!==false)loadWeather();
}
function updateDashClock(){
var t=document.getElementById('b-dash-time'),d=document.getElementById('b-dash-date');if(!t||!d)return;
var n=new Date();
try{t.textContent=n.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});d.textContent=n.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});}catch(e){}
}
setInterval(updateDashClock,1000);
function loadWeather(){
var cfg=getDash();var city=trim(cfg.city||'');if(!city)return;
var now=Date.now();
function paint(w){var te=document.getElementById('b-dash-temp'),de=document.getElementById('b-dash-wdesc'),ci=document.getElementById('b-dash-city');if(ci)ci.textContent=city;if(te)te.textContent=Math.round(w.temp)+'°';if(de)de.textContent=w.desc+(w.wind!=null?' · '+Math.round(w.wind)+' km/h':'');}
if(weatherCache&&weatherCache.city===city&&now-weatherCache.at<600000){paint(weatherCache.data);return;}
fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(city)).then(function(r){return r.json();}).then(function(g){
var loc=g&&g.results&&g.results[0];if(!loc)throw new Error('City not found');
return fetch('https://api.open-meteo.com/v1/forecast?latitude='+loc.latitude+'&longitude='+loc.longitude+'&current_weather=true').then(function(r){return r.json();}).then(function(f){
var cw=f&&f.current_weather;if(!cw)throw new Error('No weather');
var data={temp:Number(cw.temperature)||0,desc:weatherCodeText(cw.weathercode),wind:cw.windspeed};
weatherCache={city:city,at:Date.now(),data:data};bSet('px_weather_cache_v1',weatherCache);paint(data);
});
}).catch(function(){var de=document.getElementById('b-dash-wdesc');if(de)de.textContent='Weather unavailable offline';});
}
function openDashboardCustomize(){
var cfg=getDash();var bg=bGet('px_shell_bg_v1','aurora');
var html='<div class="b-m-section"><div class="b-m-title">Widgets</div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Clock &amp; date</strong><small>Show local time on the start page</small></div><button type="button" class="b-m-toggle'+(cfg.clock!==false?' on':'')+'" data-dash-tog="clock"></button></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Weather</strong><small>Live conditions from Open-Meteo</small></div><button type="button" class="b-m-toggle'+(cfg.weather!==false?' on':'')+'" data-dash-tog="weather"></button></div>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-dash-city-in" placeholder="Weather city (e.g. London)" value="'+esc(cfg.city||'')+'" style="max-width:240px"><button type="button" class="b-m-btn" id="b-dash-weather-refresh">Update weather</button></div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Start page background</div><div class="b-m-swatch-row" id="b-dash-bgs">';
THEME_BGS.forEach(function(x){html+='<button type="button" class="b-m-swatch'+(bg===x[0]?' on':'')+'" data-dash-bg="'+x[0]+'" title="'+x[1]+'" style="background:'+themeBgGradient(x[0])+'"></button>';});
html+='</div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Pinned shortcuts</div><div class="b-m-list" id="b-dash-sc-list"></div>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-dash-sc-title" placeholder="Title" style="max-width:150px"><input class="b-m-input" id="b-dash-sc-url" placeholder="https://example.com" style="flex:1;min-width:160px"><button type="button" class="b-m-btn primary" id="b-dash-sc-add">Add shortcut</button></div></div>';
openShellModal({eyebrow:'New tab',title:'Customize dashboard',sub:'Wallpaper, widgets and shortcuts for your start page.',body:html,onMount:function(body){
function paintSc(){
var list=body.querySelector('#b-dash-sc-list');if(!list)return;var c=getDash();
if(!c.shortcuts.length){list.innerHTML='<div class="b-m-empty">No pinned shortcuts yet.</div>';return;}
list.innerHTML=c.shortcuts.map(function(s,i){return '<div class="b-m-item"><span class="b-m-ic plain">↗</span><div class="b-m-item-main"><strong>'+esc(s.title||s.url)+'</strong><small>'+esc(s.url)+'</small></div><button type="button" class="b-m-btn danger" data-sc-rm="'+i+'">Remove</button></div>';}).join('');
list.querySelectorAll('[data-sc-rm]').forEach(function(b){b.addEventListener('click',function(){var c2=getDash();c2.shortcuts.splice(parseInt(b.getAttribute('data-sc-rm'),10),1);bSet(DASH_KEY,c2);paintSc();renderDashboard();});});
}
paintSc();
body.querySelectorAll('[data-dash-tog]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-dash-tog');var c=getDash();c[k]=!(c[k]!==false);b.classList.toggle('on',c[k]);bSet(DASH_KEY,c);renderDashboard();});});
var cityIn=body.querySelector('#b-dash-city-in');var wr=body.querySelector('#b-dash-weather-refresh');
if(wr)wr.addEventListener('click',function(){var c=getDash();c.city=trim(cityIn?cityIn.value:'');bSet(DASH_KEY,c);weatherCache=null;bSet('px_weather_cache_v1',null);loadWeather();renderDashboard();});
body.querySelectorAll('[data-dash-bg]').forEach(function(b){b.addEventListener('click',function(){bSet('px_shell_bg_v1',b.getAttribute('data-dash-bg'));applyShellBg();body.querySelectorAll('[data-dash-bg]').forEach(function(x){x.classList.toggle('on',x===b);});});});
var add=body.querySelector('#b-dash-sc-add');if(add)add.addEventListener('click',function(){var ti=trim(body.querySelector('#b-dash-sc-title').value),ur=trim(body.querySelector('#b-dash-sc-url').value);if(!ur)return;var c=getDash();c.shortcuts.push({title:ti||hostOf(ur)||ur,url:ur});bSet(DASH_KEY,c);body.querySelector('#b-dash-sc-title').value='';body.querySelector('#b-dash-sc-url').value='';paintSc();renderDashboard();});
}});
}
var sidebarEl=document.getElementById('b-sidebar');
var sidebarOpen=false;
var GROUP_COLORS=['red','amber','green','blue','violet'];
var GROUP_HEX={red:'#ff5d6c',amber:'#ffb020',green:'#34d399',blue:'#4f9dff',violet:'#a78bfa'};
function getGroupMeta(){return bGet('px_group_meta_v1',{})||{};}
function setGroupMeta(g,patch){var m=getGroupMeta();m[g]=Object.assign({},m[g]||{},patch||{});bSet('px_group_meta_v1',m);}
function groupName(g){var m=getGroupMeta();return (m[g]&&m[g].name)||(g?g.charAt(0).toUpperCase()+g.slice(1):'Ungrouped');}
function groupCollapsed(g){var m=getGroupMeta();return !!(m[g]&&m[g].collapsed);}
var GROUP_PALETTE=['#ff5d6c','#ffb020','#34d399','#4f9dff','#a78bfa','#f472b6','#22d3ee'];
function groupColor(g){var m=getGroupMeta();return (m[g]&&m[g].color)||GROUP_HEX[g]||'#8b9cff';}
function setSidebar(open){
sidebarOpen=!!open;if(!sidebarEl)return;
sidebarEl.hidden=!sidebarOpen;root.classList.toggle('sidebar-open',sidebarOpen);
try{localStorage.setItem('px_sidebar_open_v1',sidebarOpen?'1':'0');}catch(e){}
var btn=document.getElementById('b-sidebar-toggle');if(btn)btn.classList.toggle('on',sidebarOpen);
if(sidebarOpen)renderSidebar();
}
function toggleSidebar(){setSidebar(!sidebarOpen);}
function renderSidebar(){
if(!sidebarEl)return;
if(!sidebarOpen){sidebarEl.innerHTML='';return;}
var h='<div class="b-side-head"><strong>Workspace tabs</strong><div class="b-m-inline"><button type="button" id="b-side-ws">Workspaces</button><button type="button" id="b-side-close" class="bs-close" aria-label="Close sidebar">×</button></div></div>';
var groups=[];var seen={};
state.tabs.forEach(function(t){
var g=t.group||'';
if(!seen[g]){seen[g]=1;groups.push({g:g,tabs:[]});}
for(var i=0;i<groups.length;i++)if(groups[i].g===g){groups[i].tabs.push(t);break;}
});
groups.sort(function(a,b){if(a.g==='')return -1;if(b.g==='')return 1;return GROUP_COLORS.indexOf(a.g)-GROUP_COLORS.indexOf(b.g);});
groups.forEach(function(grp){
var collapsed=grp.g?groupCollapsed(grp.g):false;
h+='<div class="bs-group'+(collapsed?' collapsed':'')+'" data-bs-group="'+esc(grp.g)+'">';
if(grp.g){
h+='<div class="bs-group-head" data-bs-toggle="'+esc(grp.g)+'" title="Click to collapse · double-click to rename"><button type="button" class="bs-group-dot" data-bs-color="'+esc(grp.g)+'" title="Change group color" style="background:'+groupColor(grp.g)+';border:0;padding:0;cursor:pointer"></button><span>'+esc(groupName(grp.g))+'</span><small>'+grp.tabs.length+'</small></div>';
}
h+='<div class="bs-group-items">';
grp.tabs.forEach(function(t){
var host=t.url?hostOf(t.url):'';var initial=t.incognito?'◐':((host||'✦').charAt(0)||'✦').toUpperCase();var hue=t.url&&!t.incognito?hueOf(host):0;
h+='<button type="button" class="bs-item'+(t.id===state.active?' active':'')+'" data-bs-tab="'+esc(t.id)+'"><span class="bs-fav"'+(t.url&&!t.incognito?' style="--h:'+hue+'"':'')+'>'+esc(initial)+'</span><span class="bs-title">'+esc(tabTitle(t))+'</span><button type="button" class="bs-x" data-bs-close="'+esc(t.id)+'" aria-label="Close tab">×</button></button>';
});
h+='</div></div>';
});
if(!state.tabs.length)h+='<div class="b-m-empty">No tabs open.</div>';
h+=typeof v7WidgetsHtml==='function'?v7WidgetsHtml():'';
h+='<div class="b-m-inline" style="margin-top:auto"><button type="button" class="b-m-btn" id="b-side-new">＋ New tab</button><button type="button" class="b-m-btn" id="b-side-split">◫ Split</button></div>';
sidebarEl.innerHTML=h;
var ws=sidebarEl.querySelector('#b-side-ws');if(ws)ws.addEventListener('click',openWorkspacesPanel);
var cl=sidebarEl.querySelector('#b-side-close');if(cl)cl.addEventListener('click',function(){setSidebar(false);});
var nb=sidebarEl.querySelector('#b-side-new');if(nb)nb.addEventListener('click',makeTab);
var sb=sidebarEl.querySelector('#b-side-split');if(sb)sb.addEventListener('click',splitToggle);
sidebarEl.querySelectorAll('[data-bs-tab]').forEach(function(b){b.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-bs-close]'))return;setActive(b.getAttribute('data-bs-tab'));});});
sidebarEl.querySelectorAll('[data-bs-close]').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();closeTab(b.getAttribute('data-bs-close'));});});
sidebarEl.querySelectorAll('[data-bs-toggle]').forEach(function(hd){
var g=hd.getAttribute('data-bs-toggle');
hd.addEventListener('click',function(){setGroupMeta(g,{collapsed:!groupCollapsed(g)});renderSidebar();});
hd.addEventListener('dblclick',function(e){e.preventDefault();var n=window.prompt('Group name',groupName(g));if(n!=null){setGroupMeta(g,{name:trim(n)||groupName(g)});renderSidebar();renderTabs();}});
});
sidebarEl.querySelectorAll('[data-bs-color]').forEach(function(dot){
dot.addEventListener('click',function(e){
e.stopPropagation();var g=dot.getAttribute('data-bs-color');var cur=groupColor(g);var i=GROUP_PALETTE.indexOf(cur);var next=GROUP_PALETTE[(i+1)%GROUP_PALETTE.length];
setGroupMeta(g,{color:next});renderSidebar();
});
});
try{if(typeof v7EnhanceSidebar==='function')v7EnhanceSidebar();}catch(e){}
}
var tabPreviewEl=null,tabPreviewTimer=0,tabPreviewTab=null;
function ensureTabPreview(){
if(tabPreviewEl)return tabPreviewEl;
tabPreviewEl=document.createElement('div');tabPreviewEl.className='b-tab-preview';tabPreviewEl.hidden=true;root.appendChild(tabPreviewEl);return tabPreviewEl;
}
function hideTabPreview(){clearTimeout(tabPreviewTimer);tabPreviewTab=null;if(tabPreviewEl)tabPreviewEl.hidden=true;}
function showTabPreview(tab,anchor){
if(!tab||!anchor)return;clearTimeout(tabPreviewTimer);
tabPreviewTimer=setTimeout(function(){
if(!tab||!isFinite(anchor.getBoundingClientRect().top))return;
var card=ensureTabPreview();tabPreviewTab=tab;
var host=tab.url?hostOf(tab.url):'';var initial=tab.incognito?'◐':((host||'✦').charAt(0)||'✦').toUpperCase();var hue=tab.url&&!tab.incognito?hueOf(host):0;
var target=tab.url?targetUrl(tab.url):'';
var html='<img class="b-tp-shot" alt="" src="'+(target?'/api/shot?url='+encodeURIComponent(target):'')+'" onerror="this.style.display=\'none\'">'+
'<div class="b-tp-meta"><span class="b-tp-fav"'+(hue?' style="--h:'+hue+'"':'')+'>'+esc(initial)+'</span><div class="b-tp-tx"><strong>'+esc(tabTitle(tab))+'</strong><small>'+esc(tab.url?displayUrl(tab.url):'Start page')+'</small></div></div>';
card.classList.remove('side');card.innerHTML=html;card.hidden=false;
var r=anchor.getBoundingClientRect();var w=286;var left=Math.max(8,Math.min(window.innerWidth-w-8,r.left));var top=r.bottom+8;
if(top+200>window.innerHeight)top=Math.max(8,r.top-208);
card.style.left=left+'px';card.style.top=top+'px';
},360);
}
function openWorkspacesPanel(){
function paint(body){
var h='<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-ws-save">＋ Save current workspace</button><button type="button" class="b-m-btn" id="b-ws-share-cur">⇪ Share current tabs</button></div><div class="b-m-inline"><input class="b-m-input" id="b-ws-import-code" placeholder="Paste a workspace share code (CYN1.…)" style="flex:1;min-width:180px" autocomplete="off"><button type="button" class="b-m-btn" id="b-ws-import-btn">Import code</button></div>';
if(!sessions.length)h+='<div class="b-m-empty">No saved workspaces yet. Save this window to restore its tabs later.</div>';
else h+='<div class="b-m-list">'+sessions.map(function(s,i){return '<div class="b-m-item"><span class="b-m-ic plain">▤</span><div class="b-m-item-main"><strong>'+esc(s.name||'Workspace')+'</strong><small>'+esc((s.tabs?s.tabs.length:0)+' tabs'+(s.at?' · '+new Date(s.at).toLocaleDateString():''))+'</small></div><button type="button" class="b-m-btn" data-ws-restore="'+i+'">Restore</button><button type="button" class="b-m-btn" data-ws-share="'+i+'">Share</button><button type="button" class="b-m-btn danger" data-ws-rm="'+i+'">Delete</button></div>';}).join('')+'</div>';
body.innerHTML=h;
var sv=body.querySelector('#b-ws-save');if(sv)sv.addEventListener('click',function(){saveCurrentSession();paint(body);});
var scb=body.querySelector('#b-ws-share-cur');if(scb)scb.addEventListener('click',function(){v7ShareCurrentWorkspace();});
var ib=body.querySelector('#b-ws-import-btn');if(ib)ib.addEventListener('click',function(){var inp=body.querySelector('#b-ws-import-code');if(inp&&v7ImportWorkspace(inp.value,false)){inp.value='';paint(body);}});
body.querySelectorAll('[data-ws-restore]').forEach(function(b){b.addEventListener('click',function(){restoreSession(parseInt(b.getAttribute('data-ws-restore'),10));closeShellModal();});});
body.querySelectorAll('[data-ws-share]').forEach(function(b){b.addEventListener('click',function(){v7ShareWorkspaceByIndex(parseInt(b.getAttribute('data-ws-share'),10));});});
body.querySelectorAll('[data-ws-rm]').forEach(function(b){b.addEventListener('click',function(){var i=parseInt(b.getAttribute('data-ws-rm'),10);sessions.splice(i,1);saveSessions();paint(body);});});
}
openShellModal({eyebrow:'Tabs',title:'Workspaces',sub:'Save and restore groups of tabs as a workspace.',body:'<div id="b-ws-body" style="display:flex;flex-direction:column;gap:10px"></div>',onMount:function(body){paint(body.querySelector('#b-ws-body'));}});
}
var BM_FOLDERS_KEY='px_bm_folders_v1';
var BM_ACTIVE_KEY='px_bm_active_folder';
function getBmFolders(){var l=bGet(BM_FOLDERS_KEY,[]);return Array.isArray(l)?l.filter(function(x){return typeof x==='string'&&x;}):[];}
function saveBmFolders(l){bSet(BM_FOLDERS_KEY,l.slice(0,30));}
function bmList(){try{return PX.bookmarks?PX.bookmarks():[];}catch(e){return [];}}
function bmSave(l){try{localStorage.setItem('px_bookmarks',JSON.stringify(l.slice(0,300)));}catch(e){}}
function renderBookmarksBar(){
var bar=document.getElementById('b-bookmarks');if(!bar)return;
var show=bGet('px_bm_bar_visible_v1',true);if(show===false){bar.hidden=true;return;}
bar.hidden=false;
var list=bmList();var folders=getBmFolders();var active=bGet(BM_ACTIVE_KEY,'')||'';
var h='<span class="b-bm-lab">★ Bookmarks</span>';
h+='<button type="button" class="b-bm-folder'+(active===''?' on':'')+'" data-bm-folder="">All</button>';
folders.forEach(function(f){h+='<button type="button" class="b-bm-folder'+(active===f?' on':'')+'" data-bm-folder="'+esc(f)+'">'+esc(f)+'</button>';});
if(active&&folders.indexOf(active)<0)active='';
var filtered=list.filter(function(b){return active===''?true:(b.folder||'')===active;});
filtered.forEach(function(b){
var host=hostOf(b.url)||'';var initial=((host||'?').charAt(0)||'?').toUpperCase();
h+='<button type="button" class="b-bm-item" draggable="true" data-bm-url="'+esc(b.url)+'" title="'+esc(b.title||b.url)+'"><span class="bm-fav" style="--h:'+hueOf(host)+'">'+esc(initial)+'</span><span class="bm-t">'+esc(b.title||host||b.url)+'</span><span class="bm-del" data-bm-del="'+esc(b.url)+'" title="Remove bookmark">×</span></button>';
});
h+='<button type="button" class="b-bm-add" id="b-bm-add" title="Bookmark this page">＋</button>';
h+='<button type="button" class="b-bm-folder" id="b-bm-manage" title="Manage bookmarks & folders">⋯</button>';
bar.innerHTML=h;
bar.querySelectorAll('[data-bm-folder]').forEach(function(b){b.addEventListener('click',function(){bSet(BM_ACTIVE_KEY,b.getAttribute('data-bm-folder'));renderBookmarksBar();});});
bar.querySelectorAll('[data-bm-del]').forEach(function(x){x.addEventListener('click',function(e){e.stopPropagation();var u=x.getAttribute('data-bm-del');bmSave(bmList().filter(function(b){return b.url!==u;}));if(window.PX&&PX.syncStars)PX.syncStars(u);renderBookmarksBar();});});
bar.querySelectorAll('[data-bm-url]').forEach(function(b){
b.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-bm-del]'))return;var u=b.getAttribute('data-bm-url');if(looksUrl(u))navigateActive('/p/'+normalizeUrl(u));else navigateActive('/p/'+u);});
b.addEventListener('dragstart',function(e){e.dataTransfer.setData('text/plain',b.getAttribute('data-bm-url'));try{e.dataTransfer.effectAllowed='move';}catch(err){}});
b.addEventListener('dragover',function(e){e.preventDefault();});
b.addEventListener('drop',function(e){e.preventDefault();var from=e.dataTransfer.getData('text/plain');var to=b.getAttribute('data-bm-url');if(!from||from===to)return;var l=bmList();var fi=-1,ti=-1;for(var i=0;i<l.length;i++){if(l[i].url===from)fi=i;if(l[i].url===to)ti=i;}if(fi<0||ti<0)return;var item=l.splice(fi,1)[0];l.splice(ti,0,item);bmSave(l);renderBookmarksBar();});
});
var add=bar.querySelector('#b-bm-add');if(add)add.addEventListener('click',function(){var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to bookmark');return;}var t=targetUrl(tab.url);if(!t)return;if(tab.incognito){if(PX.toast)PX.toast('Bookmarks are off in private tabs');return;}addBookmark(t,tabTitle(tab),active);});
var mg=bar.querySelector('#b-bm-manage');if(mg)mg.addEventListener('click',openBookmarksManager);
}
function addBookmark(url,title,folder,openManager){
if(!url)return;
var l=bmList();var ex=false;for(var i=0;i<l.length;i++)if(l[i].url===url){l[i].title=title||l[i].title;l[i].folder=folder||'';ex=true;break;}
if(!ex)l.unshift({url:url,title:title||url,host:hostOf(url),folder:folder||'',addedAt:Date.now()});
bmSave(l);if(window.PX&&PX.syncStars)PX.syncStars(url);renderBookmarksBar();renderSidebar();
if(PX.toast)PX.toast(ex?'Bookmark updated':'Saved to bookmarks');
if(openManager)openBookmarksManager();
}
function openBookmarksManager(){
var editFolder='';
function paint(body){
var list=bmList();var folders=getBmFolders();
var h='<div class="b-m-section"><div class="b-m-title">Folders</div><div class="b-m-inline">';
folders.forEach(function(f){h+='<button type="button" class="b-bm-folder" data-bmf="'+esc(f)+'">'+esc(f)+' <span data-bmf-del="'+esc(f)+'" title="Delete folder">×</span></button>';});
if(!folders.length)h+='<span class="b-m-note">No folders yet.</span>';
h+='</div><div class="b-m-inline"><input class="b-m-input" id="b-bmf-new" placeholder="New folder name" style="max-width:200px"><button type="button" class="b-m-btn" id="b-bmf-add">Add folder</button></div></div>';
var smarts=typeof v8SmartFolders==='function'?v8SmartFolders():[];
var autoDoms=typeof v8AutoSmartDomains==='function'?v8AutoSmartDomains(list):[];
h+='<div class="b-m-section"><div class="b-m-title">Smart folders</div>';
if(autoDoms.length){h+='<div class="b-m-inline"><span class="b-m-note">Top domains:</span>';autoDoms.forEach(function(d){h+='<button type="button" class="b-bm-folder" data-v8-smart-auto="'+esc(d)+'">'+esc(d)+' <span class="b-m-note">'+v8SmartFolderCount({type:'domain',value:d})+'</span></button>';});h+='</div>';}
if(smarts.length){h+='<div class="b-m-inline">';smarts.forEach(function(sf,i){h+='<button type="button" class="b-bm-folder" data-v8-smf-open="'+i+'">'+esc(sf.name)+' <span class="b-m-note">'+v8SmartFolderCount(sf)+'</span> <span data-v8-smf-del="'+i+'" title="Delete smart folder">×</span></button>';});h+='</div>';}
h+='<div class="b-m-inline"><input class="b-m-input" id="b-v8-smf-name" placeholder="Smart folder name" style="max-width:150px"><select class="b-m-select" id="b-v8-smf-type" style="width:118px"><option value="domain">Domain contains</option><option value="tag">Tag contains</option><option value="title">Title contains</option><option value="url">URL contains</option></select><input class="b-m-input" id="b-v8-smf-value" placeholder="Value (e.g. github.com or work)" style="flex:1;min-width:150px"><button type="button" class="b-m-btn primary" id="b-v8-smf-add">Add smart folder</button></div>';
h+='<p class="b-m-note">Smart folders update automatically as your bookmarks change. Tags are comma-separated and match the tag rule.</p></div>';
h+='<div class="b-m-section"><div class="b-m-title">Bookmarks · '+list.length+'</div><div class="b-m-list" id="b-bm-mgr-list">';
if(!list.length)h+='<div class="b-m-empty">No bookmarks yet. Click the star or use the bar’s + button on any page.</div>';
list.forEach(function(b,i){
var opts='<option value="">No folder</option>'+folders.map(function(f){return '<option value="'+esc(f)+'"'+(b.folder===f?' selected':'')+'>'+esc(f)+'</option>';}).join('');
h+='<div class="b-m-item"><span class="b-m-ic" style="--h:'+hueOf(hostOf(b.url))+'">'+esc(((hostOf(b.url)||'?').charAt(0)||'?').toUpperCase())+'</span><div class="b-m-item-main"><strong>'+esc(b.title||b.url)+'</strong><small>'+esc(b.url)+'</small></div><input class="b-m-input" data-bm-tags="'+i+'" value="'+esc((Array.isArray(b.tags)?b.tags:[]).join(', '))+'" placeholder="tags" title="Comma-separated tags" style="width:96px"><select class="b-m-select" data-bm-assign="'+i+'" style="width:112px">'+opts+'</select><button type="button" class="b-m-btn danger" data-bm-rm="'+i+'">×</button></div>';
});
h+='</div></div>';
h+='<div class="b-m-section"><div class="b-m-title">Import / export</div><div class="b-m-inline"><button type="button" class="b-m-btn" id="b-bm-export">Export HTML</button><button type="button" class="b-m-btn" id="b-bm-import-btn">Import HTML</button><input type="file" id="b-bm-import" accept=".html,.htm,text/html" hidden></div><p class="b-m-note">Exports the bookmarks bar as a standard HTML bookmarks file and imports links from other browsers.</p></div>';
body.innerHTML=h;
var addF=body.querySelector('#b-bmf-add');if(addF)addF.addEventListener('click',function(){var inp=body.querySelector('#b-bmf-new');var n=trim(inp?inp.value:'');if(!n)return;var fs=getBmFolders();if(fs.indexOf(n)<0){fs.push(n);saveBmFolders(fs);}paint(body);});
body.querySelectorAll('[data-bmf-del]').forEach(function(x){x.addEventListener('click',function(e){e.stopPropagation();var f=x.getAttribute('data-bmf-del');saveBmFolders(getBmFolders().filter(function(v){return v!==f;}));var l=bmList();l.forEach(function(b){if(b.folder===f)b.folder='';});bmSave(l);paint(body);renderBookmarksBar();});});
body.querySelectorAll('[data-bm-assign]').forEach(function(sel){sel.addEventListener('change',function(){var i=parseInt(sel.getAttribute('data-bm-assign'),10);var l=bmList();if(l[i]){l[i].folder=sel.value;bmSave(l);renderBookmarksBar();}});});
body.querySelectorAll('[data-bm-tags]').forEach(function(inp){inp.addEventListener('change',function(){var i=parseInt(inp.getAttribute('data-bm-tags'),10);var l=bmList();if(l[i]){l[i].tags=String(inp.value||'').split(',').map(function(x){return trim(x);}).filter(Boolean).slice(0,8);bmSave(l);if(PX.toast)PX.toast('Tags saved');}});});
body.querySelectorAll('[data-v8-smart-auto]').forEach(function(b){b.addEventListener('click',function(){v8OpenSmartFolder({type:'domain',value:b.getAttribute('data-v8-smart-auto'),name:'Domain: '+b.getAttribute('data-v8-smart-auto')});});});
body.querySelectorAll('[data-v8-smf-open]').forEach(function(b){b.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-v8-smf-del]'))return;var sf=v8SmartFolders()[parseInt(b.getAttribute('data-v8-smf-open'),10)];if(sf)v8OpenSmartFolder(sf);});});
body.querySelectorAll('[data-v8-smf-del]').forEach(function(x){x.addEventListener('click',function(e){e.stopPropagation();var i=parseInt(x.getAttribute('data-v8-smf-del'),10);var l=v8SmartFolders();l.splice(i,1);v8SaveSmartFolders(l);paint(body);});});
var addSmf=body.querySelector('#b-v8-smf-add');if(addSmf)addSmf.addEventListener('click',function(){var nm=trim(body.querySelector('#b-v8-smf-name').value),tp=body.querySelector('#b-v8-smf-type').value,val=trim(body.querySelector('#b-v8-smf-value').value);if(!nm||!val){if(PX.toast)PX.toast('Enter a smart folder name and value',{error:true});return;}var l=v8SmartFolders();l.push({id:'sf'+Date.now().toString(36),name:nm.slice(0,60),type:tp,value:val.slice(0,120)});v8SaveSmartFolders(l);paint(body);if(PX.toast)PX.toast('Smart folder added: '+nm);});
body.querySelectorAll('[data-bm-rm]').forEach(function(b){b.addEventListener('click',function(){var i=parseInt(b.getAttribute('data-bm-rm'),10);var l=bmList();var u=l[i]&&l[i].url;l.splice(i,1);bmSave(l);if(u&&window.PX&&PX.syncStars)PX.syncStars(u);paint(body);renderBookmarksBar();});});
var ex=body.querySelector('#b-bm-export');if(ex)ex.addEventListener('click',function(){
var lines=['<!DOCTYPE NETSCAPE-Bookmark-file-1>','<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">','<TITLE>Cynthia Browser Bookmarks</TITLE>','<H1>Bookmarks</H1>','<DL><p>'];
bmList().forEach(function(b){lines.push('  <DT><A HREF="'+esc(b.url)+'" ADD_DATE="'+Math.floor((b.addedAt||Date.now())/1000)+'"'+(b.folder?' TAGS="'+esc(b.folder)+'"':'')+'>'+esc(b.title||b.url)+'</A>');});
lines.push('</DL><p>');var blob=new Blob([lines.join('\n')],{type:'text/html'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cynthia-bookmarks.html';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},1500);if(PX.toast)PX.toast('Bookmarks exported');
});
var impBtn=body.querySelector('#b-bm-import-btn'),imp=body.querySelector('#b-bm-import');
if(impBtn&&imp)impBtn.addEventListener('click',function(){imp.click();});
if(imp)imp.addEventListener('change',function(){var f=imp.files&&imp.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var doc=new DOMParser().parseFromString(String(r.result||''),'text/html');var as=doc.querySelectorAll('a[href]');var l=bmList();var added=0;as.forEach(function(a){var u=a.getAttribute('href')||'';if(!/^https?:/i.test(u))return;if(l.some(function(b){return b.url===u;}))return;l.push({url:u,title:a.textContent||u,host:hostOf(u),folder:trim(a.getAttribute('tags')||''),addedAt:Date.now()});added++;});bmSave(l);paint(body);renderBookmarksBar();if(PX.toast)PX.toast('Imported '+added+' bookmark'+(added===1?'':'s'));}catch(e){if(PX.toast)PX.toast('Could not read that bookmark file',{error:true});}};r.readAsText(f);});
}
openShellModal({eyebrow:'Library',title:'Bookmarks & folders',sub:'Organize bookmarks, reorder from the bar, import or export HTML.',body:'<div id="b-bmg-body" style="display:flex;flex-direction:column;gap:12px"></div>',onMount:function(body){paint(body.querySelector('#b-bmg-body'));}});
}
document.addEventListener('px-bookmarks-changed',function(){renderBookmarksBar();});
function refreshBookmarksBarOnFocus(){renderBookmarksBar();}
var PAGE_INDEX_KEY='px_page_index_v1';
function normSpace(s){return String(s==null?'':s).replace(/\s+/g,' ').trim();}
function pageIndex(){var l=bGet(PAGE_INDEX_KEY,[]);return Array.isArray(l)?l:[];}
function recordPageVisit(tab,doc){
if(!tab||tab.incognito||!tab.url)return;
var target=targetUrl(tab.url);if(!target)return;
try{
var title=cleanTitle(doc&&doc.title||tab.title||'',tab.url);
var text='';try{text=normSpace(doc&&doc.body&&doc.body.innerText||'').slice(0,6000);}catch(e){}
var list=pageIndex().filter(function(x){return x&&x.url!==target;});
list.unshift({url:target,path:tab.url,title:title||hostOf(target)||target,host:hostOf(target),at:Date.now(),text:text});
bSet(PAGE_INDEX_KEY,list.slice(0,120));
}catch(e){}
}
function hlSnippet(text,q){
text=String(text==null?'':text);q=String(q||'');
if(!q)return esc(text);
var lower=text.toLowerCase(),ql=q.toLowerCase(),out='',pos=0,idx;
while((idx=lower.indexOf(ql,pos))>=0){
out+=esc(text.slice(pos,idx))+'<mark>'+esc(text.slice(idx,idx+ql.length))+'</mark>';
pos=idx+ql.length;if(ql.length===0)break;
}
out+=esc(text.slice(pos));return out;
}
function dayLabel(ts){
try{
var d=new Date(ts);var now=new Date();
var a=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
var b=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();
var diff=Math.round((a-b)/86400000);
if(diff===0)return 'Today';if(diff===1)return 'Yesterday';
return d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric',year:d.getFullYear()!==now.getFullYear()?'numeric':undefined});
}catch(e){return 'Earlier';}
}
function openHistoryPanel(){
var html='<div class="b-m-inline"><input class="b-m-input" id="b-hist-q" type="search" placeholder="Search titles, URLs and page text…" style="flex:1;min-width:160px"><button type="button" class="b-m-btn" id="b-hist-clear-searches">Clear searches</button><button type="button" class="b-m-btn" id="b-hist-clear">Clear history</button></div>'+
'<div id="b-hist-list" style="display:flex;flex-direction:column;gap:10px"></div>'+
'<div class="b-m-section"><div class="b-m-title">Recently closed tabs</div><div class="b-m-list" id="b-hist-closed"></div></div>';
openShellModal({eyebrow:'Activity',title:'History & timeline',sub:'Full-text search across pages you have opened, grouped by day.',wide:true,body:html,onMount:function(body){
function paint(){
var q=trim(body.querySelector('#b-hist-q').value).toLowerCase();
var idx=pageIndex();var out=[];
idx.forEach(function(p){
if(!q||((p.title||'')+' '+(p.url||'')+' '+p.text).toLowerCase().indexOf(q)>=0){
var snip='';if(q&&p.text){var pos=p.text.toLowerCase().indexOf(q);if(pos>=0)snip=p.text.slice(Math.max(0,pos-70),pos+130);else snip=p.text.slice(0,140);}else snip=p.text?p.text.slice(0,140):'';
out.push({kind:'page',p:p,snip:snip});
}
});
var known={};idx.forEach(function(p){known[p.url]=1;});
try{PX.historyList().forEach(function(h){if(!h||!h.q)return;if(h.kind==='url'&&known[h.q])return;if(!q||String(h.q).toLowerCase().indexOf(q)>=0)out.push({kind:'hist',h:h});});}catch(e){}
out.sort(function(a,b){var x=a.kind==='page'?a.p.at:(a.h.at||0),y=b.kind==='page'?b.p.at:(b.h.at||0);return y-x;});
var el=body.querySelector('#b-hist-list');
if(!out.length){el.innerHTML='<div class="b-m-empty">'+(q?'No history matches “'+esc(q)+'”':'No history yet. Pages you visit in Cynthia Browser are indexed here on this device.')+'</div>';}
else{
var h='';var last='';
out.slice(0,80).forEach(function(it){
var at=it.kind==='page'?it.p.at:(it.h.at||Date.now());var day=dayLabel(at);
if(day!==last){h+='<div class="b-m-title">'+esc(day)+'</div>';last=day;}
if(it.kind==='page'){
var p=it.p;var host=p.host||hostOf(p.url);var snip=q&&it.snip?hlSnippet(it.snip,q):esc(it.snip);
h+='<div class="b-m-item"><span class="b-m-ic" style="--h:'+hueOf(host)+'">'+esc(((host||'?').charAt(0)||'?').toUpperCase())+'</span><div class="b-m-item-main"><strong>'+hlSnippet(p.title||host||p.url,q)+'</strong><small>'+hlSnippet(p.url,q)+'</small>'+(snip?'<small style="color:var(--muted)">'+snip+'</small>':'')+'</div><button type="button" class="b-m-btn" data-hist-open="'+esc(p.path||('/p/'+p.url))+'">Open</button><button type="button" class="b-m-btn danger" data-hist-rm="'+esc(p.url)+'">×</button></div>';
}else{
var hu=it.h.kind==='url'||looksUrl(it.h.q);var hhost=hu?hostOf(it.h.q):'search';
h+='<div class="b-m-item"><span class="b-m-ic plain">'+(hu?'↗':'⌕')+'</span><div class="b-m-item-main"><strong>'+hlSnippet(it.h.q,q)+'</strong><small>'+(hu?'Visited page':'Search query')+'</small></div><button type="button" class="b-m-btn" data-hist-q-open="'+esc(it.h.q)+'" data-hist-q-kind="'+(hu?'url':'search')+'">Open</button><button type="button" class="b-m-btn danger" data-hist-q-rm="'+esc(it.h.q)+'" data-hist-q-rkind="'+(hu?'url':'search')+'" title="Delete from history">×</button></div>';
}
});
el.innerHTML=h;
el.querySelectorAll('[data-hist-open]').forEach(function(b){b.addEventListener('click',function(){navigateActive(b.getAttribute('data-hist-open'));closeShellModal();});});
el.querySelectorAll('[data-hist-rm]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-hist-rm');bSet(PAGE_INDEX_KEY,pageIndex().filter(function(x){return x.url!==u;}));paint();});});
el.querySelectorAll('[data-hist-q-open]').forEach(function(b){b.addEventListener('click',function(){var qv=b.getAttribute('data-hist-q-open');if(b.getAttribute('data-hist-q-kind')==='url')navigateActive('/p/'+normalizeUrl(qv));else navigateActive(searchPath(qv,getEngine()));closeShellModal();});});
el.querySelectorAll('[data-hist-q-rm]').forEach(function(b){b.addEventListener('click',function(){var qv=b.getAttribute('data-hist-q-rm'),kk=b.getAttribute('data-hist-q-rkind')||'search';var l=[];try{l=PX.historyList();}catch(e){}l=l.filter(function(x){return !(x&&x.q===qv&&((x.kind||'search')===kk));});try{PX.lsSet('px_history',l);}catch(e){}paint();if(PX.toast)PX.toast('Removed from history');});});
}
var ce=body.querySelector('#b-hist-closed');
if(ce){
if(!closed.length)ce.innerHTML='<div class="b-m-empty">No recently closed tabs.</div>';
else{
ce.innerHTML=closed.map(function(c,i){var host=hostOf(c.url);return '<div class="b-m-item"><span class="b-m-ic plain">↺</span><div class="b-m-item-main"><strong>'+esc(c.title||host||c.url)+'</strong><small>'+esc(c.url)+'</small></div><button type="button" class="b-m-btn" data-reopen-idx="'+i+'">Reopen</button></div>';}).join('');
ce.querySelectorAll('[data-reopen-idx]').forEach(function(b){b.addEventListener('click',function(){reopenClosed(parseInt(b.getAttribute('data-reopen-idx'),10));closeShellModal();});});
}
}
}
var inp=body.querySelector('#b-hist-q');if(inp)inp.addEventListener('input',paint);
var cs2=body.querySelector('#b-hist-clear-searches');if(cs2)cs2.addEventListener('click',function(){var l=[];try{l=PX.historyList().filter(function(x){return (x.kind||'search')!=='search';});}catch(e){}try{PX.lsSet('px_history',l);}catch(e){}paint();if(PX.toast)PX.toast('Search history cleared');});
var cl=body.querySelector('#b-hist-clear');if(cl)cl.addEventListener('click',function(){bSet(PAGE_INDEX_KEY,[]);if(window.PX&&PX.clearHistory)PX.clearHistory();paint();if(PX.toast)PX.toast('History cleared');});
paint();
}});
}
function openOfflineArticle(url){
openShellModal({eyebrow:'Offline',title:'Saved article',sub:hostOf(url),wide:true,body:'<div class="b-m-empty">Loading saved article…</div>',onMount:function(body){
if(!url)return;
if(window.PX&&PX.readOffline){
PX.readOffline(url).then(function(a){
body.innerHTML='<h2 style="font-family:var(--font);font-size:24px;line-height:1.22;letter-spacing:-.02em;margin:2px 0 4px">'+esc(a.title||'Untitled')+'</h2><p class="b-m-note">'+esc(a.siteName||hostOf(url))+' · '+(a.readingTime||1)+' min read · saved offline</p><div class="sum-box" style="border:1px solid var(--hair);border-radius:14px;padding:14px;background:var(--glass-2);font-size:13px;line-height:1.65">'+(a.contentHtml||'<p>No content stored.</p>')+'</div>';
}).catch(function(err){body.innerHTML='<div class="b-m-empty">Could not open offline copy: '+esc(err.message||err)+'</div>';});
}else body.innerHTML='<div class="b-m-empty">Offline reading is unavailable in this build.</div>';
}});
}
function openReadingPanel(){
function paint(body){
var h='<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-read-save">⤓ Save current page offline</button><a class="b-m-btn" href="/library" target="_self" id="b-read-lib">Open Library</a></div>';
h+='<div class="b-m-section"><div class="b-m-title">Reading queue · '+queue.length+'</div><div class="b-m-list" id="b-read-queue"></div></div>';
try{h+='<div class="b-m-section"><div class="b-m-title">Offline snapshots · '+PX.offlineMeta().length+'</div><div class="b-m-list" id="b-read-offline"></div></div>';}catch(e){}
body.innerHTML=h;
var qe=body.querySelector('#b-read-queue');
if(!queue.length)qe.innerHTML='<div class="b-m-empty">No pages queued. Add one from the menu or palette.</div>';
else{
qe.innerHTML=queue.map(function(it,i){var host=hostOf(it.url);return '<div class="b-m-item"><span class="b-m-ic plain">☰</span><div class="b-m-item-main"><strong>'+esc(it.title||host||it.url)+'</strong><small>'+esc(it.url)+'</small></div><button type="button" class="b-m-btn" data-rq-open="'+i+'">Open</button><button type="button" class="b-m-btn danger" data-rq-rm="'+i+'">×</button></div>';}).join('');
qe.querySelectorAll('[data-rq-open]').forEach(function(b){b.addEventListener('click',function(){var it=queue[parseInt(b.getAttribute('data-rq-open'),10)];if(it){navigateActive('/p/'+normalizeUrl(it.url));closeShellModal();}});});
qe.querySelectorAll('[data-rq-rm]').forEach(function(b){b.addEventListener('click',function(){removeQueue(parseInt(b.getAttribute('data-rq-rm'),10));paint(body);});});
}
var oe=body.querySelector('#b-read-offline');
if(oe){
var off=[];try{off=PX.offlineMeta();}catch(e){}
if(!off.length)oe.innerHTML='<div class="b-m-empty">Nothing saved offline yet. Save a page to read it without a connection.</div>';
else{
oe.innerHTML=off.map(function(x,i){var host=x.host||hostOf(x.url);return '<div class="b-m-item"><span class="b-m-ic" style="--h:'+hueOf(host)+'">'+esc(((host||'?').charAt(0)||'?').toUpperCase())+'</span><div class="b-m-item-main"><strong>'+esc(x.title||x.url)+'</strong><small>'+esc(x.url)+'</small></div><button type="button" class="b-m-btn" data-off-open="'+i+'">Read</button><button type="button" class="b-m-btn danger" data-off-rm="'+i+'">×</button></div>';}).join('');
oe.querySelectorAll('[data-off-open]').forEach(function(b){b.addEventListener('click',function(){var it=off[parseInt(b.getAttribute('data-off-open'),10)];if(it)openOfflineArticle(it.url);});});
oe.querySelectorAll('[data-off-rm]').forEach(function(b){b.addEventListener('click',function(){var it=off[parseInt(b.getAttribute('data-off-rm'),10)];if(!it)return;try{PX.lsSet('px_offline',PX.offlineMeta().filter(function(x){return x.url!==it.url;}));}catch(e){}try{caches.open('proxy-offline-v2').then(function(c){return c.delete('/__offline__?url='+encodeURIComponent(it.url));});}catch(e){}paint(body);});});
}
}
var ts=body.querySelector('#b-read-save');if(ts)ts.addEventListener('click',function(){var tab=activeTab();var target=tab?targetUrl(tab.url):'';if(!target||!window.PX||!PX.saveOffline){if(PX.toast)PX.toast('Open a page to save offline');return;}PX.saveOffline(target,tabTitle(tab)).then(function(ok){if(ok)paint(body);});});
var lb=body.querySelector('#b-read-lib');if(lb)lb.addEventListener('click',function(e){e.preventDefault();navigateActive('/library');closeShellModal();});
}
openShellModal({eyebrow:'Reading',title:'Reading list & offline',sub:'Queued pages and saved snapshots live in this browser.',wide:true,body:'<div id="b-read-body" style="display:flex;flex-direction:column;gap:12px"></div>',onMount:function(body){paint(body.querySelector('#b-read-body'));}});
}
var translateState={tabId:null,entries:[],translated:false,busy:false,spans:[]};
function v8TranslateLangMap(){var m=bGet('px_site_lang_v1',{});return m&&typeof m==='object'?m:{};}
function v8TranslateLangFor(host){if(!host)return '';var m=v8TranslateLangMap();return m[String(host).toLowerCase()]||'';}
function v8SaveTranslateLang(host,lang){if(!host||!lang)return;var m=v8TranslateLangMap();m[String(host).toLowerCase()]=lang;bSet('px_site_lang_v1',m);}
var TRANSLATE_LANGS=[['es','Spanish'],['fr','French'],['de','German'],['it','Italian'],['pt','Portuguese'],['nl','Dutch'],['ja','Japanese'],['ko','Korean'],['zh-CN','Chinese (Simplified)'],['ar','Arabic'],['hi','Hindi'],['ru','Russian'],['tr','Turkish'],['pl','Polish'],['en','English']];
function collectTranslatableDocs(docs,win,depth){
if(!win||depth>7)return;
try{var d=win.document;if(d&&d.body)docs.push(d);}catch(e){return;}
try{var fs=win.document.querySelectorAll('iframe,frame');for(var i=0;i<fs.length;i++){try{if(fs[i].contentWindow)collectTranslatableDocs(docs,fs[i].contentWindow,depth+1);}catch(e){}}}catch(e){}
}
function restoreTranslation(){
try{(translateState.spans||[]).forEach(function(sp){try{if(sp&&sp.parentNode)sp.parentNode.removeChild(sp);}catch(e){}});}catch(e){}
translateState.spans=[];
if(!translateState.entries.length){translateState.translated=false;return;}
translateState.entries.forEach(function(en){try{if(en.node)en.node.nodeValue=en.orig;}catch(e){}});
translateState.entries=[];translateState.translated=false;
}
function translateActivePage(lang,onProgress,bilingual){
var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to translate');return Promise.resolve(false);}
if(translateState.tabId!==tab.id)restoreTranslation();
if(translateState.translated&&translateState.tabId===tab.id)restoreTranslation();
var docs=[];try{collectTranslatableDocs(docs,tab.iframe.contentWindow,0);}catch(e){}
var entries=[];var skip='|SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|SVG|CANVAS|IFRAME|OBJECT|TITLE|HEAD|META|LINK|';
docs.forEach(function(doc){
try{
var walker=doc.createTreeWalker(doc.body,4,null,false);var n;
while((n=walker.nextNode())){
if(entries.length>=450)break;
var val=n.nodeValue;if(!val||!val.trim())continue;
var p=n.parentElement;if(!p)continue;
if(skip.indexOf('|'+String(p.tagName||'').toUpperCase()+'|')>=0)continue;
if(p.isContentEditable)continue;
var lead=(val.match(/^\s*/)||[''])[0],trail=(val.match(/\s*$/)||[''])[0];
var core=normSpace(val);if(core.length<2||!/[A-Za-z\u00C0-\uFFFF]/.test(core))continue;
entries.push({node:n,orig:val,lead:lead,trail:trail,core:core,trans:core});
}
}catch(e){}
});
if(!entries.length){if(PX.toast)PX.toast('No translatable text found on this page');return Promise.resolve(false);}
var thost=siteKeyForTab(tab);if(thost)v8SaveTranslateLang(thost,lang);
translateState={tabId:tab.id,entries:entries,translated:false,busy:true,spans:[],bilingual:!!bilingual};
var batches=[],cur=[],size=0;
entries.forEach(function(en){
if(cur.length>=18||size+en.core.length>1100){if(cur.length){batches.push(cur);cur=[];size=0;}}
cur.push(en);size+=en.core.length+1;
});
if(cur.length)batches.push(cur);
var done=0;
function next(){
if(done>=batches.length){
translateState.busy=false;translateState.translated=true;
if(PX.toast)PX.toast('Translated '+entries.length+' text blocks');
if(onProgress)onProgress(1,'Done');
return Promise.resolve(true);
}
var batch=batches[done];var q=batch.map(function(en){return en.core;}).join('\n');
return fetch('/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q:q,tl:lang})}).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
if(!x.ok||!x.d||!x.d.ok)throw new Error((x.d&&x.d.error)||'Translation failed');
var lines=String(x.d.text||'').split(/\n+/);
function put(en,trans){
en.trans=trans;
try{
if(bilingual){
var doc=en.node.ownerDocument;if(!doc)return;
var sp=doc.createElement('span');sp.className='v8-bi-trans';sp.textContent=' '+trans;
if(en.node.parentNode)en.node.parentNode.insertBefore(sp,en.node.nextSibling);
translateState.spans.push(sp);
}else{
en.node.nodeValue=en.lead+trans+en.trail;
}
}catch(e){}
}
if(lines.length===batch.length){
batch.forEach(function(en,i){put(en,lines[i]);});
}else{
for(var j=0;j<batch.length;j++)put(batch[j],x.d.text);
}
done++;if(onProgress)onProgress(done/batches.length,'Translating '+done+'/'+batches.length);return next();
}).catch(function(err){
translateState.busy=false;if(PX.toast)PX.toast('Translation failed: '+String(err.message||err),{error:true});
if(onProgress)onProgress(done/batches.length,String(err.message||err));return false;
});
}
if(onProgress)onProgress(0,'Translating '+batches.length+' batches…');
return next();
}
function openTranslatePanel(){
var tab=activeTab();var host=tab?siteKeyForTab(tab):'';var saved=v8TranslateLangFor(host)||'es';
var html='<div class="b-m-inline"><select class="b-m-select" id="b-tr-lang" style="max-width:220px">'+TRANSLATE_LANGS.map(function(l){return '<option value="'+l[0]+'"'+(l[0]===saved?' selected':'')+'>'+l[1]+'</option>';}).join('')+'</select><label class="b-m-note" style="display:inline-flex;align-items:center;gap:5px"><input type="checkbox" id="b-tr-bilingual" style="accent-color:var(--accent)"> Bilingual mode</label><button type="button" class="b-m-btn primary" id="b-tr-go">Translate page</button><button type="button" class="b-m-btn" id="b-tr-restore">Restore original</button></div>'+
'<div class="b-m-bar"><span id="b-tr-bar"></span></div><p class="b-m-note" id="b-tr-status">Translates visible text nodes in this tab using the proxy translation endpoint. Layout and links stay intact.'+(host?' This site remembers your last language ('+esc(host)+').':'')+'</p>';
openShellModal({eyebrow:'Page tools',title:'Translate page',sub:'Switch the language of a page you are reading.',body:html,onMount:function(body){
var bar=body.querySelector('#b-tr-bar'),st=body.querySelector('#b-tr-status');
var go=body.querySelector('#b-tr-go'),rs=body.querySelector('#b-tr-restore');
var bi=body.querySelector('#b-tr-bilingual');
if(go)go.addEventListener('click',function(){
var lang=body.querySelector('#b-tr-lang').value;if(go.disabled)return;go.disabled=true;
translateActivePage(lang,function(p,m){if(bar)bar.style.width=Math.round(p*100)+'%';if(st)st.textContent=m;},!!(bi&&bi.checked)).then(function(){go.disabled=false;});
});
if(rs)rs.addEventListener('click',function(){restoreTranslation();if(bar)bar.style.width='0%';if(st)st.textContent='Original text restored.';});
}});
}
function copyTextValue(text,label){
try{
if(window.PX&&PX.copyText){PX.copyText(text);return;}
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text);
if(PX.toast)PX.toast(label||'Copied');
}catch(e){if(PX.toast)PX.toast('Could not copy',{error:true});}
}
function openShareModal(tab,target){
if(!target){if(PX.toast)PX.toast('Open a page to share');return;}
var title=tab?tabTitle(tab):target;
var html='<div class="b-m-section"><div class="b-m-title">Page</div><div class="b-m-kv"><span>Title</span><strong>'+esc(title)+'</strong><span>URL</span><strong>'+esc(target)+'</strong></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Share card / snapshot link</div><div class="b-m-uri"><input class="b-m-input" id="b-sh-link" readonly value="Creating short link…"><button type="button" class="b-m-btn primary" id="b-sh-copy">Copy</button></div><div class="b-m-inline"><button type="button" class="b-m-btn" id="b-sh-card">Open share card</button><button type="button" class="b-m-btn" id="b-sh-copy-tabs">Copy tab list</button><button type="button" class="b-m-btn" id="b-sh-native">Share…</button></div></div>'+
'<div class="b-m-section" id="b-sh-qr-wrap" hidden><div class="b-m-title">QR code</div><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><img id="b-sh-qr" alt="QR code for share link" style="width:150px;height:150px;border-radius:14px;background:#fff;padding:7px;border:1px solid var(--hair)"><div class="b-m-note" style="flex:1;min-width:160px">Scan with a phone camera to open this page through Cynthia Browser.</div></div></div>';
openShellModal({eyebrow:'Share',title:'Share & QR',sub:'Short links, QR codes and tab state.',body:html,onMount:function(body){
var linkIn=body.querySelector('#b-sh-link');var shortUrl='';var cardPath='';
var localShare=location.origin+(tab&&tab.url&&tab.url.charAt(0)==='/'?tab.url:'/p/'+target);
function setLink(u,path){shortUrl=u;if(linkIn)linkIn.value=u;cardPath=path||u;var wrap=body.querySelector('#b-sh-qr-wrap'),qr=body.querySelector('#b-sh-qr');if(wrap&&qr&&u){wrap.hidden=false;qr.src='/api/qr?text='+encodeURIComponent(u);}}
fetch('/api/share',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:target,title:title})}).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
if(x.ok&&x.d&&(x.d.url||x.d.path)){var u=x.d.url||(location.origin+x.d.path);setLink(u,x.d.path||u);}
else setLink(localShare,'/s/new?url='+encodeURIComponent(target)+'&title='+encodeURIComponent(title));
}).catch(function(){setLink(localShare,'/s/new?url='+encodeURIComponent(target)+'&title='+encodeURIComponent(title));});
var cp=body.querySelector('#b-sh-copy');if(cp)cp.addEventListener('click',function(){copyTextValue(shortUrl||linkIn.value,'Share link copied');});
var card=body.querySelector('#b-sh-card');if(card)card.addEventListener('click',function(){if(cardPath){if(cardPath.charAt(0)==='/')navigateActive(cardPath);else try{window.open(cardPath,'_blank','noopener');}catch(e){}closeShellModal();}});
var ctp=body.querySelector('#b-sh-copy-tabs');if(ctp)ctp.addEventListener('click',function(){var lines=state.tabs.filter(function(t){return !t.incognito&&t.url;}).map(function(t){return tabTitle(t)+' — '+displayUrl(t.url);});copyTextValue(lines.join('\n')||localShare,'Tab list copied');});
var nat=body.querySelector('#b-sh-native');if(nat)nat.addEventListener('click',function(){if(navigator.share){navigator.share({title:title,url:shortUrl||localShare}).catch(function(){});}else if(PX.toast)PX.toast('Native sharing is not available in this browser');});
}});
}
var RENDER_REGIONS=[
{id:'render-oregon',name:'Render · Oregon',base:'https://cynthia-proxy-oregon.onrender.com',lat:45.52,lng:-122.68,region:'US West'},
{id:'render-ohio',name:'Render · Ohio',base:'https://cynthia-proxy-ohio.onrender.com',lat:39.96,lng:-83.0,region:'US East · Central'},
{id:'render-virginia',name:'Render · Virginia',base:'https://cynthia-proxy-virginia.onrender.com',lat:37.54,lng:-77.44,region:'US East'},
{id:'render-frankfurt',name:'Render · Frankfurt',base:'https://cynthia-proxy-frankfurt.onrender.com',lat:50.11,lng:8.68,region:'Europe'},
{id:'render-singapore',name:'Render · Singapore',base:'https://cynthia-proxy-singapore.onrender.com',lat:1.35,lng:103.82,region:'Asia Pacific'},
{id:'render-losangeles',name:'Render · Los Angeles',base:'https://cynthia-proxy-losangeles.onrender.com',lat:34.05,lng:-118.24,region:'US West · SoCal'},
{id:'render-seattle',name:'Render · Seattle',base:'https://cynthia-proxy-seattle.onrender.com',lat:47.61,lng:-122.33,region:'US West · Pacific NW'},
{id:'render-sandiego',name:'Render · San Diego',base:'https://cynthia-proxy-sandiego.onrender.com',lat:32.72,lng:-117.16,region:'US West · SoCal'},
{id:'render-chicago',name:'Render · Chicago',base:'https://cynthia-proxy-chicago.onrender.com',lat:41.88,lng:-87.63,region:'US Central'},
{id:'render-toronto',name:'Render · Toronto',base:'https://cynthia-proxy-toronto.onrender.com',lat:43.65,lng:-79.38,region:'Canada East'},
{id:'render-dallas',name:'Render · Dallas',base:'https://cynthia-proxy-dallas.onrender.com',lat:32.78,lng:-96.80,region:'US South · Central'},
{id:'render-newyork',name:'Render · New York',base:'https://cynthia-proxy-newyork.onrender.com',lat:40.71,lng:-74.01,region:'US East · NYC'},
{id:'render-miami',name:'Render · Miami',base:'https://cynthia-proxy-miami.onrender.com',lat:25.76,lng:-80.19,region:'US East · Florida'},
{id:'render-saopaulo',name:'Render · São Paulo',base:'https://cynthia-proxy-saopaulo.onrender.com',lat:-23.55,lng:-46.63,region:'South America'},
{id:'render-london',name:'Render · London',base:'https://cynthia-proxy-london.onrender.com',lat:51.51,lng:-0.13,region:'Europe · UK'},
{id:'render-amsterdam',name:'Render · Amsterdam',base:'https://cynthia-proxy-amsterdam.onrender.com',lat:52.37,lng:4.90,region:'Europe · Netherlands'},
{id:'render-paris',name:'Render · Paris',base:'https://cynthia-proxy-paris.onrender.com',lat:48.86,lng:2.35,region:'Europe · France'},
{id:'render-tokyo',name:'Render · Tokyo',base:'https://cynthia-proxy-tokyo.onrender.com',lat:35.68,lng:139.69,region:'Asia · Japan'},
{id:'render-sydney',name:'Render · Sydney',base:'https://cynthia-proxy-sydney.onrender.com',lat:-33.87,lng:151.21,region:'Oceania'},
{id:'render-seoul',name:'Render · Seoul',base:'https://cynthia-proxy-seoul.onrender.com',lat:37.57,lng:126.98,region:'Asia · Korea'}
];
function shellRoutes(){
var custom=bGet('px_custom_route_v1','');
var out=[
{id:'origin',name:'This origin',base:location.origin,lat:20.0,lng:0.0,region:'Auto'},
{id:'worker',name:'Cloudflare Worker',base:'https://cynthia-browser.crookshanksgamingyt.workers.dev',lat:51.5,lng:-0.12,region:'Global edge'},
{id:'pages',name:'Pages mirror',base:'https://cynthia-browser.pages.dev',lat:37.77,lng:-122.42,region:'Global edge'}
];
RENDER_REGIONS.forEach(function(r){out.push(Object.assign({},r));});
if(custom)out.push({id:'custom',name:'Custom route',base:custom,lat:-33.86,lng:151.2,region:'Custom'});
return out;
}
var EARTH_LAND_DOTS=null;
function earthInPoly(x,y,poly){
var inside=false;
for(var i=0,j=poly.length-1;i<poly.length;j=i++){
var xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
}
return inside;
}
function earthBuildLand(){
if(EARTH_LAND_DOTS)return EARTH_LAND_DOTS;
var polys=[
[[-168,66],[-161,70],[-155,71],[-140,70],[-125,70],[-115,73],[-100,74],[-85,73],[-75,68],[-63,60],[-55,52],[-60,47],[-67,45],[-70,42],[-74,40],[-76,35],[-81,31],[-80,25],[-83,29],[-90,29],[-97,26],[-97,21],[-90,21],[-88,17],[-84,10],[-79,9],[-77,8],[-82,8],[-86,11],[-92,15],[-98,16],[-105,20],[-110,24],[-115,30],[-118,34],[-124,40],[-125,48],[-132,54],[-140,60],[-150,59],[-155,58],[-160,55],[-165,60]],
[[-81,10],[-76,11],[-71,12],[-64,11],[-60,8],[-52,5],[-49,0],[-44,-2],[-38,-5],[-35,-8],[-38,-13],[-40,-20],[-44,-23],[-48,-28],[-52,-34],[-56,-38],[-58,-42],[-65,-45],[-68,-50],[-70,-54],[-73,-52],[-74,-45],[-72,-38],[-70,-30],[-70,-20],[-75,-14],[-78,-6],[-80,-2],[-79,2],[-77,7]],
[[-9,43],[-9,37],[-6,36],[-2,37],[0,39],[3,42],[6,43],[9,44],[12,44],[13,41],[16,39],[17,41],[15,44],[13,45],[15,46],[18,46],[20,43],[22,41],[24,40],[26,41],[28,41],[30,41],[33,37],[36,36],[35,32],[41,42],[40,46],[38,48],[40,50],[45,52],[50,55],[55,60],[60,65],[62,68],[55,70],[45,68],[40,68],[35,70],[30,71],[25,71],[18,70],[12,67],[8,63],[5,61],[5,58],[7,55],[9,54],[8,57],[11,58],[12,56],[10,54],[5,53],[2,51],[0,50],[-2,48],[-4,48],[-1,46],[-2,44],[-4,44]],
[[41,42],[36,36],[35,32],[35,29],[39,21],[43,13],[48,13],[52,16],[58,22],[60,25],[57,26],[52,25],[48,30],[51,29],[56,27],[61,25],[65,25],[67,23],[70,21],[72,19],[73,16],[76,9],[78,8],[80,10],[82,16],[87,21],[91,22],[94,17],[98,15],[100,13],[103,8],[104,2],[105,1],[107,6],[109,12],[110,20],[113,22],[117,23],[121,25],[122,30],[121,32],[119,35],[122,38],[124,40],[126,35],[129,35],[129,38],[128,42],[131,43],[135,44],[138,46],[141,46],[143,52],[141,54],[135,54],[132,55],[134,56],[137,60],[143,60],[150,62],[155,60],[160,61],[165,62],[170,64],[180,65],[180,68],[174,70],[165,70],[150,72],[135,72],[125,74],[112,76],[105,77],[95,77],[85,76],[70,73],[60,72],[55,70],[50,69],[45,68],[40,68],[41,60],[45,55],[48,50],[47,46],[45,43]],
[[-17,35],[-17,21],[-16,14],[-13,9],[-8,5],[-2,5],[4,6],[8,4],[9,0],[12,-5],[13,-10],[12,-17],[15,-23],[18,-29],[20,-34],[26,-34],[30,-30],[33,-26],[35,-22],[36,-16],[40,-12],[40,-5],[42,0],[46,4],[51,11],[48,12],[44,12],[43,11],[40,15],[38,20],[34,28],[33,31],[29,31],[25,32],[20,32],[15,32],[10,34],[3,36],[-2,35],[-9,33],[-13,28]],
[[113,-22],[114,-26],[115,-32],[117,-35],[122,-34],[126,-32],[131,-31],[135,-35],[137,-35],[140,-38],[145,-38],[148,-37],[150,-35],[153,-28],[153,-25],[151,-24],[149,-20],[146,-18],[145,-15],[143,-14],[142,-11],[141,-13],[139,-17],[137,-16],[136,-12],[132,-11],[130,-12],[128,-15],[124,-16],[122,-18],[117,-21]],
[[-52,60],[-45,60],[-38,66],[-30,69],[-22,70],[-18,75],[-20,80],[-30,83],[-45,83],[-58,81],[-65,76],[-58,70],[-52,64]],
[[-24,65],[-19,66],[-14,66],[-13,64],[-18,63],[-22,64]],
[[-5,58],[-2,58],[-1,54],[1,53],[0,51],[-2,51],[-5,50],[-5,54]],
[[-10,54],[-7,55],[-6,53],[-8,51],[-10,52]],
[[130,32],[131,33],[133,34],[135,34],[137,35],[140,36],[141,39],[141,42],[145,44],[145,42],[142,39],[140,35],[137,34],[135,33],[132,31]],
[[140,42],[144,43],[145,45],[142,46],[140,44]],
[[47,-15],[50,-15],[50,-20],[47,-25],[45,-25],[43,-22],[44,-17]],
[[172,-34],[175,-36],[178,-38],[177,-40],[174,-41],[173,-43],[170,-46],[167,-46],[166,-45],[169,-42],[172,-39]],
[[109,2],[112,4],[115,5],[118,4],[119,0],[117,-3],[114,-4],[111,-3],[109,-1]],
[[95,5],[98,4],[102,2],[105,-1],[106,-5],[104,-6],[101,-4],[98,0],[95,4]],
[[105,-6],[108,-6],[112,-7],[115,-8],[114,-9],[110,-8],[106,-7]],
[[131,-1],[136,-2],[141,-3],[145,-5],[149,-6],[151,-10],[148,-10],[144,-8],[138,-8],[134,-5],[131,-2]],
[[120,18],[122,17],[124,14],[126,10],[125,6],[122,6],[120,10],[119,14]],
[[80,9],[82,8],[81,6],[80,6],[79,8]],
[[120,25],[122,25],[122,23],[120,22]],
[[145,-41],[148,-41],[148,-43],[146,-44],[145,-42]],
[[-84,22],[-80,23],[-75,21],[-74,20],[-77,20],[-82,21]],
[[-74,19],[-69,19],[-68,18],[-72,17],[-74,18]]
];
var holes=[
[[-95,64],[-82,64],[-77,58],[-85,52],[-95,55]],
[[48,47],[54,46],[54,40],[50,37],[48,41]]
];
var dots=[];
for(var lat=-57.5;lat<=82;lat+=2.5){
for(var lon=-180;lon<180;lon+=2.5){
var hole=false;
for(var h=0;h<holes.length;h++){if(earthInPoly(lon,lat,holes[h])){hole=true;break;}}
if(hole)continue;
for(var p=0;p<polys.length;p++){
if(earthInPoly(lon,lat,polys[p])){dots.push([lat,lon]);break;}
}
}
}
EARTH_LAND_DOTS=dots;return dots;
}
function earthProject(lat,lon,rotLon,tilt,R,cx,cy){
var la=lat*Math.PI/180,lo=(lon-rotLon)*Math.PI/180;
var x=Math.cos(la)*Math.sin(lo),y=Math.sin(la),z=Math.cos(la)*Math.cos(lo);
var y2=y*Math.cos(tilt)-z*Math.sin(tilt),z2=y*Math.sin(tilt)+z*Math.cos(tilt);
return {x:cx+x*R,y:cy-y2*R,z:z2};
}
function earthVector(lat,lon){
var la=lat*Math.PI/180,lo=lon*Math.PI/180,cl=Math.cos(la);
return {x:cl*Math.sin(lo),y:Math.sin(la),z:cl*Math.cos(lo)};
}
function earthProjectVector(v,rotLon,tilt,R,cx,cy,scale){
var rr=scale||1, rl=rotLon*Math.PI/180;
var x=v.x*Math.cos(rl)-v.z*Math.sin(rl);
var z0=v.x*Math.sin(rl)+v.z*Math.cos(rl);
var y2=v.y*Math.cos(tilt)-z0*Math.sin(tilt);
var z2=v.y*Math.sin(tilt)+z0*Math.cos(tilt);
return {x:cx+x*R*rr,y:cy-y2*R*rr,z:z2};
}
function earthSlerp(va,vb,t){
var dot=Math.max(-1,Math.min(1,va.x*vb.x+va.y*vb.y+va.z*vb.z));
var om=Math.acos(dot);
if(om<0.0001)return {x:va.x+(vb.x-va.x)*t,y:va.y+(vb.y-va.y)*t,z:va.z+(vb.z-va.z)*t};
var so=Math.sin(om),w1=Math.sin((1-t)*om)/so,w2=Math.sin(t*om)/so;
return {x:va.x*w1+vb.x*w2,y:va.y*w1+vb.y*w2,z:va.z*w1+vb.z*w2};
}
function openRoutesPanel(){
var html='<p class="b-m-note">Spin the 3D Earth and pick a proxy region. Each route is a separate proxy copy with its own egress location — check latency and IP, then switch the whole browser or open just this page through it.</p>'+
'<div class="b-earth-wrap"><div class="b-earth-stage" id="b-earth-stage"><canvas id="b-earth-canvas" aria-label="3D proxy route globe"></canvas><span class="b-earth-badge">3D route map</span><span class="b-earth-tip" id="b-earth-tip">Drag to spin · click a node</span></div>'+
'<div class="b-earth-side"><div class="b-m-section"><div class="b-m-title">Selected route</div><div class="b-m-kv" id="b-earth-info"><span>Route</span><strong>—</strong><span>Egress IP</span><strong>—</strong><span>Location</span><strong>—</strong></div></div><div class="b-m-section"><div class="b-m-title">Routes</div><div class="b-m-list" id="b-route-list"></div></div></div></div>'+
'<div class="b-m-inline" style="margin-top:10px;flex-wrap:wrap"><button type="button" class="b-m-btn primary" id="b-route-use">Use selected route</button><button type="button" class="b-m-btn" id="b-route-open">Open page through route</button><button type="button" class="b-m-btn" id="b-route-direct">Open direct</button><span class="b-m-note" id="b-route-sel-label"></span></div>'+
'<div class="b-m-section" style="margin-top:12px"><div class="b-m-title">Custom route</div><div class="b-m-inline"><input class="b-m-input" id="b-route-custom" placeholder="https://my-cynthia.example.workers.dev" value="'+esc(bGet('px_custom_route_v1',''))+'" style="flex:1;min-width:180px"><button type="button" class="b-m-btn" id="b-route-custom-save">Save route</button></div></div>';
var earthRaf=0;
openShellModal({eyebrow:'Connection',title:'Proxy routes · 3D Earth',sub:'Choose where proxied traffic is fetched from.',wide:true,body:html,onClose:function(){if(earthRaf)cancelAnimationFrame(earthRaf);earthRaf=0;},onMount:function(body){
var tab=activeTab();var target=tab?targetUrl(tab.url):'';
var routes=shellRoutes();
var selected=routes[0];
var stage=body.querySelector('#b-earth-stage');
var cv=body.querySelector('#b-earth-canvas');
var tip=body.querySelector('#b-earth-tip');
var list=body.querySelector('#b-route-list');
var info=body.querySelector('#b-earth-info');
var selLabel=body.querySelector('#b-route-sel-label');
var rotLon=-40, tilt=0.36, dragging=false, moved=false, lastX=0, lastY=0, hoverId='', hits=[], land=earthBuildLand();
try{if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)tilt=0.36;}catch(e){}
var routeState={};
function paintList(){
list.innerHTML=routes.map(function(r){
var st=routeState[r.id]||{};
var on=selected&&selected.id===r.id;
var pill=st.status==='ok'?((st.ip?st.ip+' · ':'')+st.ms+' ms'):(st.status==='bad'?'offline / blocked':'checking…');
var cls=st.status==='ok'?' ok':(st.status==='bad'?' err':'');
return '<button type="button" class="b-m-item b-earth-item'+(on?' on':'')+'" data-route-id="'+esc(r.id)+'" style="width:100%;text-align:left;cursor:pointer"><span class="b-m-ic plain">'+(on?'●':'○')+'</span><span class="b-m-item-main"><strong>'+esc(r.name)+'</strong><small>'+esc(r.base.replace(/^https?:\/\//,''))+'</small></span><span class="b-m-pill'+cls+'">'+esc(pill)+'</span></button>';
}).join('');
list.querySelectorAll('[data-route-id]').forEach(function(b){b.addEventListener('click',function(){var r=routes.find(function(x){return x.id===b.getAttribute('data-route-id');});if(r)selectRoute(r);});});
}
function paintInfo(){
if(!selected)return;
var st=routeState[selected.id]||{};
if(info)info.innerHTML='<span>Route</span><strong>'+esc(selected.name)+'</strong><span>Egress IP</span><strong>'+esc(st.ip||'checking…')+'</strong><span>Location</span><strong>'+esc(st.loc||selected.region||'unknown')+'</strong><span>Latency</span><strong>'+esc(st.status==='ok'&&st.ms?st.ms+' ms':(st.status==='bad'?'offline / blocked':'checking…'))+'</strong><span>Coordinates</span><strong>'+esc((Number(selected.lat)||0).toFixed(2)+'°, '+(Number(selected.lng)||0).toFixed(2)+'°')+'</strong>';
if(selLabel)selLabel.textContent='Selected: '+selected.name+(selected.base===location.origin?' (current)':'');
}
function selectRoute(r){
if(!r)return;selected=r;paintList();paintInfo();
if(tip)tip.textContent='Selected '+r.name+' · '+r.region;
}
function useRoute(r){
if(!r)return;
if(r.base===location.origin){closeShellModal();if(PX.toast)PX.toast('Already using this route');return;}
try{location.href=r.base.replace(/\/$/,'')+'/';}catch(e){}
}
function openThrough(r){
if(!target){if(PX.toast)PX.toast('Open a page first');return;}
if(r.base===location.origin){closeShellModal();navigateActive('/p/'+target);return;}
try{window.open(r.base.replace(/\/$/,'')+'/p/'+target,'_blank','noopener');}catch(e){}
closeShellModal();
}
function pingRoute(r){
routeState[r.id]={status:'check'};
paintList();
var start=performance.now();var ctrl=null;try{ctrl=new AbortController();}catch(e){}
var timer=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}},5500);
fetch(r.base.replace(/\/$/,'')+'/api/egress?routeping='+Date.now(),{cache:'no-store',signal:ctrl?ctrl.signal:undefined}).then(function(resp){return resp.json();}).then(function(d){
clearTimeout(timer);
var ms=Math.round(performance.now()-start);
var ip=(d&&d.ip)||'';
routeState[r.id]={status:'ok',ms:ms,ip:ip,loc:''};
paintList();
if(selected&&selected.id===r.id)paintInfo();
if(!ip)return;
fetch('https://ipwho.is/'+encodeURIComponent(ip),{cache:'no-store'}).then(function(x){return x.json();}).then(function(g){
if(g&&g.success!==false){
if(typeof g.latitude==='number'&&typeof g.longitude==='number'){r.lat=g.latitude;r.lng=g.longitude;}
routeState[r.id].loc=[g.city,g.region,g.country].filter(Boolean).join(', ')||r.region||'unknown';
routeState[r.id].flag=g.flag&&g.flag.emoji||'';
paintList();if(selected&&selected.id===r.id)paintInfo();
}
}).catch(function(){routeState[r.id].loc=r.region||'proxy egress';paintList();});
}).catch(function(){clearTimeout(timer);routeState[r.id]={status:'bad'};paintList();if(selected&&selected.id===r.id)paintInfo();});
}
function resizeEarth(){
var r=stage.getBoundingClientRect();var dpr=Math.min(window.devicePixelRatio||1,2);
var w=Math.max(240,Math.round(r.width)),h=Math.max(260,Math.round(r.height));
if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';}
var ctx=cv.getContext('2d');if(ctx)ctx.setTransform(dpr,0,0,dpr,0,0);
return {w:w,h:h,ctx:ctx};
}
function nodePos(r,w,h){
var R=Math.min(w,h)*0.39,cx=w/2,cy=h/2;
return Object.assign({cx:cx,cy:cy,R:R},earthProject(r.lat||0,r.lng||0,rotLon,tilt,R,cx,cy));
}
function drawEarth(){
if(!cv.isConnected)return;
var dim=resizeEarth();var ctx=dim.ctx;var w=dim.w,h=dim.h;if(!ctx){earthRaf=requestAnimationFrame(drawEarth);return;}
var calm=false;try{calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
if(!dragging&&!calm)rotLon+=0.12;
var R=Math.min(w,h)*0.39,cx=w/2,cy=h/2;
var t=Date.now();
ctx.clearRect(0,0,w,h);
var glow=ctx.createRadialGradient(cx-R*0.28,cy-R*0.34,R*0.08,cx,cy,R*1.3);
glow.addColorStop(0,'rgba(96,126,255,.30)');glow.addColorStop(0.48,'rgba(33,46,110,.17)');glow.addColorStop(0.78,'rgba(18,26,70,.08)');glow.addColorStop(1,'rgba(3,5,15,0)');
ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,R*1.3,0,6.283);ctx.fill();
for(var i=0;i<68;i++){
var sx=((i*197.31+rotLon*0.35)%w+w)%w;
var sy=(i*i*37.77+13)%h;
var tw=.28+.30*Math.sin(t*0.0009*(1+(i%4))+i*1.73);
var sr=i%13===0?1.35:(i%5===0?1.0:0.55);
ctx.fillStyle=i%3?'rgba(200,214,255,'+tw.toFixed(3)+')':'rgba(160,185,255,'+(tw*0.8).toFixed(3)+')';
ctx.beginPath();ctx.arc(sx,sy,sr,0,6.283);ctx.fill();
}
var ocean=ctx.createRadialGradient(cx-R*0.38,cy-R*0.40,R*0.06,cx,cy,R*1.02);
ocean.addColorStop(0,'rgba(62,86,176,.82)');ocean.addColorStop(0.28,'rgba(34,52,126,.84)');ocean.addColorStop(0.62,'rgba(14,24,66,.90)');ocean.addColorStop(1,'rgba(4,8,24,.97)');
ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fillStyle=ocean;ctx.fill();
ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.clip();
for(var lat=-75;lat<=75;lat+=15){
ctx.beginPath();var pen=false;
for(var lon=-180;lon<=180;lon+=5){
var p=earthProject(lat,lon,rotLon,tilt,R,cx,cy);
if(p.z>0){if(pen)ctx.lineTo(p.x,p.y);else{ctx.moveTo(p.x,p.y);pen=true;}}else pen=false;
}
ctx.strokeStyle=lat===0?'rgba(165,190,255,.15)':'rgba(150,170,255,.065)';ctx.lineWidth=lat===0?0.85:0.6;ctx.stroke();
}
for(var lo=-180;lo<180;lo+=15){
ctx.beginPath();var pen2=false;
for(var la=-90;la<=90;la+=4){
var p2=earthProject(la,lo,rotLon,tilt,R,cx,cy);
if(p2.z>0){if(pen2)ctx.lineTo(p2.x,p2.y);else{ctx.moveTo(p2.x,p2.y);pen2=true;}}else pen2=false;
}
ctx.strokeStyle=lo===0?'rgba(160,185,255,.085)':'rgba(150,170,255,.05)';ctx.lineWidth=0.6;ctx.stroke();
}
if(selected){
var va=earthVector(selected.lat||0,selected.lng||0);
routes.forEach(function(r,ri){
if(!r||r.id===selected.id)return;
var vb=earthVector(r.lat||0,r.lng||0);
var dotv=Math.max(-1,Math.min(1,va.x*vb.x+va.y*vb.y+va.z*vb.z));
var om=Math.acos(dotv);
if(om<0.05||om>2.85)return;
ctx.beginPath();var penA=false;
for(var k=0;k<=32;k++){
var tt=k/32;var v=earthSlerp(va,vb,tt);
var ppA=earthProjectVector(v,rotLon,tilt,R,cx,cy,1.012+Math.sin(tt*Math.PI)*0.010);
if(ppA.z>0){if(penA)ctx.lineTo(ppA.x,ppA.y);else{ctx.moveTo(ppA.x,ppA.y);penA=true;}}else penA=false;
}
ctx.strokeStyle='rgba(140,180,255,.19)';ctx.lineWidth=0.8;ctx.setLineDash([2,5]);ctx.stroke();ctx.setLineDash([]);
var pk=((t*0.000075+ri*0.19)%1);
var vp=earthSlerp(va,vb,pk);
var ppP=earthProjectVector(vp,rotLon,tilt,R,cx,cy,1.024+Math.sin(pk*Math.PI)*0.010);
if(ppP.z>0.04){
ctx.fillStyle='rgba(200,230,255,.88)';ctx.beginPath();ctx.arc(ppP.x,ppP.y,1.25,0,6.283);ctx.fill();
}
});
}
var buckets=[[],[],[]];
for(var d=0;d<land.length;d++){
var pp=earthProject(land[d][0],land[d][1],rotLon,tilt,R,cx,cy);
if(pp.z<=0.025)continue;
var bi=pp.z>0.70?2:(pp.z>0.38?1:0);
buckets[bi].push(pp);
}
var dotStyles=[
{r:0.58,fill:'rgba(106,136,232,.32)'},
{r:0.78,fill:'rgba(132,162,244,.56)'},
{r:0.98,fill:'rgba(172,201,255,.86)'}
];
for(var b=0;b<3;b++){
var arr=buckets[b];if(!arr.length)continue;
var stl=dotStyles[b];
ctx.beginPath();
for(var di=0;di<arr.length;di++){
var dp=arr[di];
ctx.moveTo(dp.x+stl.r,dp.y);
ctx.arc(dp.x,dp.y,stl.r,0,6.283);
}
ctx.fillStyle=stl.fill;ctx.fill();
}
var shade=ctx.createRadialGradient(cx-R*0.42,cy-R*0.48,R*0.05,cx+R*0.25,cy+R*0.30,R*1.38);
shade.addColorStop(0,'rgba(205,225,255,.10)');shade.addColorStop(0.34,'rgba(120,150,255,.02)');shade.addColorStop(0.66,'rgba(0,0,10,.12)');shade.addColorStop(1,'rgba(0,0,12,.62)');
ctx.fillStyle=shade;ctx.fillRect(cx-R,cy-R,R*2,R*2);
var rim=ctx.createRadialGradient(cx,cy,R*0.68,cx,cy,R);
rim.addColorStop(0,'rgba(120,150,255,0)');rim.addColorStop(0.82,'rgba(120,150,255,.045)');rim.addColorStop(1,'rgba(155,185,255,.30)');
ctx.fillStyle=rim;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill();
var cres=ctx.createRadialGradient(cx-R*0.50,cy-R*0.52,R*0.02,cx-R*0.50,cy-R*0.52,R*1.25);
cres.addColorStop(0,'rgba(225,238,255,.13)');cres.addColorStop(0.25,'rgba(180,205,255,.05)');cres.addColorStop(0.55,'rgba(120,150,255,0)');cres.addColorStop(1,'rgba(0,0,10,0)');
ctx.fillStyle=cres;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill();
ctx.restore();
ctx.save();ctx.strokeStyle='rgba(150,180,255,.16)';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(cx,cy,R+1.4,0,6.283);ctx.stroke();ctx.restore();
ctx.strokeStyle='rgba(180,202,255,.42)';ctx.lineWidth=0.9;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.stroke();
hits=[];
routes.forEach(function(r){
var np=nodePos(r,w,h);
if(np.z<0.02)return;
hits.push({id:r.id,x:np.x,y:np.y,z:np.z});
var on=selected&&selected.id===r.id;
var hov=r.id===hoverId;
var pulse=0.5+0.5*Math.sin(t*0.004+(r.lat||0));
var rad=on?6.2:(hov?5.2:3.6);
var alpha=0.45+np.z*0.55;
var st=routeState[r.id]||{};
var statusCol=st.status==='ok'?'120,240,190':(st.status==='bad'?'255,130,155':'165,190,255');
ctx.save();ctx.globalAlpha=alpha;
var g=ctx.createRadialGradient(np.x,np.y,0,np.x,np.y,on?27:(hov?20:14));
g.addColorStop(0,on?'rgba(140,200,255,.60)':'rgba(150,180,255,.36)');
g.addColorStop(0.5,'rgba(120,155,255,.12)');g.addColorStop(1,'rgba(120,150,255,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(np.x,np.y,on?27:16,0,6.283);ctx.fill();
if(on){
var pr=(t*0.00042+(Math.abs(r.lat||0)*0.001))%1;
ctx.strokeStyle='rgba(170,215,255,'+(0.34*(1-pr)).toFixed(3)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(np.x,np.y,8+pr*20,0,6.283);ctx.stroke();
ctx.strokeStyle='rgba(190,225,255,'+(0.38+pulse*0.28).toFixed(3)+')';ctx.lineWidth=1.1;ctx.setLineDash([3,4]);ctx.lineDashOffset=-t*0.012;ctx.beginPath();ctx.arc(np.x,np.y,12.5,0,6.283);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
}
if(st.status==='check'){
ctx.strokeStyle='rgba(175,200,255,.55)';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(np.x,np.y,rad+3.3,-1.57,-1.57+((t*0.0045)%6.283));ctx.stroke();
}else{
ctx.strokeStyle='rgba('+statusCol+',.52)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(np.x,np.y,rad+2.7,0,6.283);ctx.stroke();
}
ctx.fillStyle=on?'#f2f8ff':(hov?'#d8e8ff':'#a8bfff');
ctx.beginPath();ctx.arc(np.x,np.y,rad,0,6.283);ctx.fill();
ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();ctx.arc(np.x-rad*0.28,np.y-rad*0.3,Math.max(0.8,rad*0.24),0,6.283);ctx.fill();
ctx.restore();
});
function drawPill(px,py,label,strong){
ctx.save();ctx.font=(strong?'600 10px':'500 9px')+' ui-sans-serif,system-ui,sans-serif';
var tw=ctx.measureText(label).width+14;
var lx=Math.max(8,Math.min(w-tw-8,px-tw/2));var ly=Math.max(8,py-30);
ctx.fillStyle=strong?'rgba(7,11,26,.84)':'rgba(7,11,26,.72)';
ctx.strokeStyle=strong?'rgba(165,190,255,.36)':'rgba(160,180,255,.22)';ctx.lineWidth=1;
ctx.beginPath();ctx.roundRect?ctx.roundRect(lx,ly,tw,20,10):ctx.rect(lx,ly,tw,20);ctx.fill();ctx.stroke();
ctx.fillStyle=strong?'#edf3ff':'#cddcff';ctx.fillText(label,lx+7,ly+13.5);
ctx.restore();
}
if(selected){
var sp=nodePos(selected,w,h);
if(sp.z>=0.02)drawPill(sp.x,sp.y,selected.name,true);
}
if(hoverId&&(!selected||hoverId!==selected.id)){
var hr=routes.find(function(z){return z.id===hoverId;});
if(hr){var hp=nodePos(hr,w,h);if(hp.z>=0.02)drawPill(hp.x,hp.y,hr.name,false);}
}
earthRaf=requestAnimationFrame(drawEarth);
}
function hitAt(x,y){
var best=null,bd=22;
hits.forEach(function(h){var d=Math.hypot(h.x-x,h.y-y);if(d<bd){bd=d;best=h;}});
return best;
}
stage.addEventListener('pointerdown',function(e){
e.preventDefault();try{stage.setPointerCapture(e.pointerId);}catch(err){}
dragging=true;moved=false;lastX=e.clientX;lastY=e.clientY;stage.classList.add('grabbing');
});
stage.addEventListener('pointermove',function(e){
var r=stage.getBoundingClientRect();var x=e.clientX-r.left,y=e.clientY-r.top;
if(dragging){
var dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
if(Math.abs(dx)+Math.abs(dy)>1)moved=true;
rotLon-=dx*0.32;tilt=Math.max(-0.9,Math.min(0.95,tilt+dy*0.004));
return;
}
var h=hitAt(x,y);
if((h&&h.id)!==hoverId){hoverId=h?h.id:'';stage.style.cursor=h?'pointer':'grab';
if(h){var rr=routes.find(function(z){return z.id===h.id;});if(tip&&rr)tip.textContent=rr.name+' · '+rr.region;}
else if(tip)tip.textContent='Drag to spin · click a node';
}
});
function endDrag(e){
if(!dragging)return;dragging=false;stage.classList.remove('grabbing');
if(!moved&&e){
var r=stage.getBoundingClientRect();
var h=hitAt(e.clientX-r.left,e.clientY-r.top);
if(h){var rr=routes.find(function(z){return z.id===h.id;});if(rr)selectRoute(rr);}
}
}
stage.addEventListener('pointerup',endDrag);
stage.addEventListener('pointercancel',endDrag);
stage.addEventListener('pointerleave',function(){if(!dragging&&hoverId){hoverId='';if(tip)tip.textContent='Drag to spin · click a node';}});
var useBtn=body.querySelector('#b-route-use');if(useBtn)useBtn.addEventListener('click',function(){useRoute(selected);});
var openBtn=body.querySelector('#b-route-open');if(openBtn)openBtn.addEventListener('click',function(){openThrough(selected);});
var dirBtn=body.querySelector('#b-route-direct');if(dirBtn)dirBtn.addEventListener('click',function(){
if(!target){if(PX.toast)PX.toast('Open a page first');return;}
try{window.open(target,'_blank','noopener');}catch(e){}
if(PX.toast)PX.toast('Opened directly — that site can see your IP',{duration:2400});
closeShellModal();
});
paintList();paintInfo();
routes.forEach(function(r){pingRoute(r);});
var save=body.querySelector('#b-route-custom-save');if(save)save.addEventListener('click',function(){
var v=trim(body.querySelector('#b-route-custom').value);if(v&&!/^https?:\/\//i.test(v))v='https://'+v;
try{if(v)localStorage.setItem('px_custom_route_v1',v);else localStorage.removeItem('px_custom_route_v1');}catch(e){}
routes=shellRoutes();selected=routes[routes.length-1]||routes[0];paintList();paintInfo();routes.forEach(function(r){if(!routeState[r.id])pingRoute(r);});
});
earthRaf=requestAnimationFrame(drawEarth);
}});
}
function openSiteRulesPanel(){
var tab=activeTab();var host=siteKeyForTab(tab);
if(!host){if(PX.toast)PX.toast('Open a website first');return;}
var rules=getSiteRules(host);
function row(key,label,desc){return '<div class="b-m-row"><div class="b-m-row-tx"><strong>'+esc(label)+'</strong><small>'+esc(desc)+'</small></div><button type="button" class="b-m-toggle'+(rules[key]!==false?' on':'')+'" data-rule="'+key+'"></button></div>';}
var html='<p class="b-m-note">Rules apply to <strong>'+esc(host)+'</strong> after a reload. They are stored locally and sent to the proxy for this site only.</p>'+
row('js','Allow JavaScript','Turn off to strip scripts and inline handlers from this site.')+
row('images','Load images','Turn off to hide images, video and CSS backgrounds to save data.')+
row('autoplay','Allow autoplay','Turn off to pause media until you interact with the page.')+
row('trackers','Block trackers','Turn off to allow ad and analytics requests on this site.')+
row('referrer','Spoof referrer','Turn off to let the site see its real referrer instead of the page URL.')+
row('proxy','Route through proxy','Turn off to open this site directly in a new window — the site will see your real IP.')+
row('camera','Camera permission','Allow this site to ask for your camera.')+
row('microphone','Microphone permission','Allow this site to ask for your microphone.')+
row('geolocation','Location permission','Allow this site to ask for your approximate location.')+
row('notifications','Notifications permission','Allow this site to show browser notifications.')+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-rules-save">Save &amp; reload</button><button type="button" class="b-m-btn" id="b-rules-reset">Reset to defaults</button><button type="button" class="b-m-btn" id="b-rules-appearance">Zoom &amp; CSS</button></div>';
openShellModal({eyebrow:'Privacy',title:'Site rules',sub:host,body:html,onMount:function(body){
body.querySelectorAll('[data-rule]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-rule');rules[k]=!(rules[k]!==false);b.classList.toggle('on',rules[k]);});});
var sv=body.querySelector('#b-rules-save');if(sv)sv.addEventListener('click',function(){
saveSiteRules(host,rules);closeShellModal();
if(rules.proxy===false){var tb=activeTab();var target=tb?targetUrl(tb.url):'';if(target){try{window.open(target,'_blank','noopener');}catch(e){}if(PX.toast)PX.toast('Direct mode saved — opened '+host+' outside the proxy');}return;}
reloadActiveTab();if(PX.toast)PX.toast('Rules saved for '+host);
});
var rs=body.querySelector('#b-rules-reset');if(rs)rs.addEventListener('click',function(){rules=defaultSiteRules();saveSiteRules(host,rules);closeShellModal();reloadActiveTab();if(PX.toast)PX.toast('Site rules reset');});
var ap=body.querySelector('#b-rules-appearance');if(ap)ap.addEventListener('click',function(){closeShellModal();setTimeout(openSiteAppearancePanel,30);});
}});
}
function collectFrameStats(tab){
var out={blocked:0,list:[],target:'',site:'',cp:'',frames:0};
if(!tab||!tab.iframe)return out;
function walk(doc,depth){
if(!doc||depth>7)return;
out.frames++;
try{
var w=doc.defaultView;
if(w){
out.blocked+=Number(w.__PROXY_BLOCKED__)||0;
if(Array.isArray(w.__PROXY_BLOCKED_LIST__))out.list=out.list.concat(w.__PROXY_BLOCKED_LIST__);
if(!out.target&&w.__PROXY_TARGET__)out.target=w.__PROXY_TARGET__;
if(!out.site&&w.__PROXY_SITE__)out.site=w.__PROXY_SITE__;
if(!out.cp&&w.__PROXY_CP__)out.cp=w.__PROXY_CP__;
}
}catch(e){}
try{var fs=doc.querySelectorAll('iframe,frame');for(var i=0;i<fs.length;i++){try{walk(fs[i].contentDocument,depth+1);}catch(e){}}}catch(e){}
}
try{walk(tab.iframe.contentDocument,0);}catch(e){}
var seen={};out.list=out.list.filter(function(x){if(!x||seen[x])return false;seen[x]=1;return true;}).slice(0,80);
return out;
}
function openPrivacyPanel(){
var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page first');return;}
var stats=collectFrameStats(tab);var host=siteKeyForTab(tab);var rules=getSiteRules(host);
var html='<div class="b-m-grid"><div class="b-m-row"><div class="b-m-row-tx"><strong>'+stats.blocked+'</strong><small>Trackers blocked</small></div></div><div class="b-m-row"><div class="b-m-row-tx"><strong>'+stats.frames+'</strong><small>Frames inspected</small></div></div><div class="b-m-row"><div class="b-m-row-tx"><strong>'+(rules.trackers!==false?'Blocking':'Allowed')+'</strong><small>Tracker rule</small></div></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Page</div><div class="b-m-kv"><span>Site</span><strong>'+esc(host||'—')+'</strong><span>Target</span><strong>'+esc(stats.target||targetUrl(tab.url)||'—')+'</strong><span>Runtime</span><strong>Cynthia proxy + site rules</strong></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Blocked requests · '+stats.list.length+'</div>'+(stats.list.length?'<div class="b-m-list">'+stats.list.map(function(u){var h='';try{h=new URL(u).hostname;}catch(e){}return '<div class="b-m-item"><span class="b-m-ic plain">⛔</span><div class="b-m-item-main"><strong>'+esc(h||'tracker')+'</strong><small>'+esc(u)+'</small></div></div>';}).join('')+'</div>':'<div class="b-m-empty">No blocked requests recorded for this page yet. The server also filters known tracker tags before the page loads.</div>')+'</div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-priv-allow">'+(rules.trackers!==false?'Allow trackers on this site':'Block trackers again')+'</button><button type="button" class="b-m-btn" id="b-priv-reload">Reload page</button><button type="button" class="b-m-btn" id="b-priv-inspect">Open proxy inspect</button></div>';
openShellModal({eyebrow:'Privacy',title:'Privacy dashboard',sub:host,body:html,onMount:function(body){
var allow=body.querySelector('#b-priv-allow');if(allow)allow.addEventListener('click',function(){rules.trackers=rules.trackers===false;saveSiteRules(host,rules);closeShellModal();reloadActiveTab();if(PX.toast)PX.toast(rules.trackers?'Trackers blocked again':'Trackers allowed on '+host);});
var re=body.querySelector('#b-priv-reload');if(re)re.addEventListener('click',function(){closeShellModal();reloadActiveTab();});
var ins=body.querySelector('#b-priv-inspect');if(ins)ins.addEventListener('click',openInspectPanel);
}});
}
function cookiePairs(){var out=[];try{(document.cookie||'').split(/;\s*/).forEach(function(p){if(!p)return;var eq=p.indexOf('=');if(eq<0)return;out.push({name:p.slice(0,eq),value:p.slice(eq+1)});});}catch(e){}return out;}
function setCookieRaw(name,value,maxAge){document.cookie=name+'='+value+'; path=/; max-age='+(maxAge==null?31536000:maxAge)+(maxAge===0?'; expires=Thu, 01 Jan 1970 00:00:00 GMT':'');}
function openStoragePanel(){
var html='<div class="b-m-inline"><button type="button" class="b-m-btn" id="b-st-clear-site">Clear site cookies</button><button type="button" class="b-m-btn" id="b-st-clear-px">Clear all proxied cookies</button><button type="button" class="b-m-btn" id="b-st-clear-local">Clear non-Cynthia storage</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Cookies</div><div class="b-m-list" id="b-st-cookies"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Local storage</div><div class="b-m-list" id="b-st-local"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Session storage</div><div class="b-m-list" id="b-st-session"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Export / import</div><div class="b-m-inline"><button type="button" class="b-m-btn" id="b-st-export">Export storage JSON</button><button type="button" class="b-m-btn" id="b-st-import-btn">Import JSON</button><button type="button" class="b-m-btn primary" id="b-st-encrypted">Encrypted backup…</button><input type="file" id="b-st-import" accept="application/json,.json" hidden></div><p class="b-m-note">Exports cookies and Web Storage from this origin. Import merges keys back into this browser. Use Encrypted backup for a password-protected export of everything.</p></div>';
openShellModal({eyebrow:'Privacy',title:'Cookies & site storage',sub:'Inspect, clear, export or import data stored by pages.',wide:true,body:html,onMount:function(body){
function paint(){
var tab=activeTab();var stats=collectFrameStats(tab);
var ce=body.querySelector('#b-st-cookies');
var cks=cookiePairs();
if(!cks.length)ce.innerHTML='<div class="b-m-empty">No cookies visible for this origin.</div>';
else ce.innerHTML=cks.slice(0,80).map(function(c){var nm=c.name;var val=String(c.value||'');return '<div class="b-m-item"><span class="b-m-ic plain">🍪</span><div class="b-m-item-main"><strong>'+esc(nm.slice(0,80))+'</strong><small>'+esc(val.slice(0,90))+(val.length>90?'…':'')+'</small></div><button type="button" class="b-m-btn danger" data-ck-rm="'+esc(nm)+'">×</button></div>';}).join('');
ce.querySelectorAll('[data-ck-rm]').forEach(function(b){b.addEventListener('click',function(){setCookieRaw(b.getAttribute('data-ck-rm'),'',0);paint();});});
var le=body.querySelector('#b-st-local');
var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k!=null)keys.push(k);}
keys.sort();
if(!keys.length)le.innerHTML='<div class="b-m-empty">Local storage is empty.</div>';
else le.innerHTML=keys.slice(0,120).map(function(k){var v='';try{v=String(localStorage.getItem(k)||'');}catch(e){}return '<div class="b-m-item"><span class="b-m-ic plain">'+(k.indexOf('px_')===0?'⚙':'◈')+'</span><div class="b-m-item-main"><strong>'+esc(k)+'</strong><small>'+esc(v.slice(0,90))+(v.length>90?'…':'')+'</small></div><button type="button" class="b-m-btn danger" data-ls-rm="'+esc(k)+'">×</button></div>';}).join('');
le.querySelectorAll('[data-ls-rm]').forEach(function(b){b.addEventListener('click',function(){try{localStorage.removeItem(b.getAttribute('data-ls-rm'));}catch(e){}paint();});});
var se=body.querySelector('#b-st-session');
var sk=[];for(var j=0;j<sessionStorage.length;j++){var kk=sessionStorage.key(j);if(kk!=null)sk.push(kk);}
if(!sk.length)se.innerHTML='<div class="b-m-empty">Session storage is empty.</div>';
else se.innerHTML=sk.slice(0,80).map(function(k){var v='';try{v=String(sessionStorage.getItem(k)||'');}catch(e){}return '<div class="b-m-item"><span class="b-m-ic plain">◈</span><div class="b-m-item-main"><strong>'+esc(k)+'</strong><small>'+esc(v.slice(0,80))+'</small></div><button type="button" class="b-m-btn danger" data-ss-rm="'+esc(k)+'">×</button></div>';}).join('');
se.querySelectorAll('[data-ss-rm]').forEach(function(b){b.addEventListener('click',function(){try{sessionStorage.removeItem(b.getAttribute('data-ss-rm'));}catch(e){}paint();});});
body.__siteCP=stats.cp||'';
}
paint();
var cs=body.querySelector('#b-st-clear-site');if(cs)cs.addEventListener('click',function(){var cp=body.__siteCP;var tab=activeTab();var target=tab?targetUrl(tab.url):'';var host=siteKeyForTab(tab);var n=0;cookiePairs().forEach(function(c){var hit=(cp&&c.name.indexOf(cp)===0)||(host&&c.name.indexOf('__p_')===0&&host&&false);if(hit){setCookieRaw(c.name,'',0);n++;}});if(!cp&&host){try{var cn=ruleCookieName(host);setCookieRaw(cn,'',0);}catch(e){}}paint();if(PX.toast)PX.toast(n?'Cleared '+n+' site cookie'+(n===1?'':'s'):'No site cookies matched');});
var cpAll=body.querySelector('#b-st-clear-px');if(cpAll)cpAll.addEventListener('click',function(){var n=0;cookiePairs().forEach(function(c){if(c.name.indexOf('__p_')===0){setCookieRaw(c.name,'',0);n++;}});paint();if(PX.toast)PX.toast('Cleared '+n+' proxied cookie'+(n===1?'':'s'));});
var cl=body.querySelector('#b-st-clear-local');if(cl)cl.addEventListener('click',function(){var rm=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('px_')!==0)rm.push(k);}rm.forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});try{sessionStorage.clear();}catch(e){}paint();if(PX.toast)PX.toast('Cleared '+rm.length+' non-Cynthia storage key'+(rm.length===1?'':'s'));});
var en=body.querySelector('#b-st-encrypted');if(en)en.addEventListener('click',function(){closeShellModal();setTimeout(openEncryptedBackupPanel,30);});
var ex=body.querySelector('#b-st-export');if(ex)ex.addEventListener('click',function(){var data={exportedAt:new Date().toISOString(),cookies:document.cookie,local:{},session:{}};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k!=null)data.local[k]=localStorage.getItem(k);}for(var j=0;j<sessionStorage.length;j++){var kk=sessionStorage.key(j);if(kk!=null)data.session[kk]=sessionStorage.getItem(kk);}var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cynthia-storage.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},1500);if(PX.toast)PX.toast('Storage exported');});
var ib=body.querySelector('#b-st-import-btn'),inp=body.querySelector('#b-st-import');
if(ib&&inp)ib.addEventListener('click',function(){inp.click();});
if(inp)inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var d=JSON.parse(String(r.result||'{}'));var lc=0,sc=0;Object.keys(d.local||{}).forEach(function(k){try{localStorage.setItem(k,String(d.local[k]));lc++;}catch(e){}});Object.keys(d.session||{}).forEach(function(k){try{sessionStorage.setItem(k,String(d.session[k]));sc++;}catch(e){}});paint();if(PX.toast)PX.toast('Imported '+lc+' local and '+sc+' session keys');}catch(e){if(PX.toast)PX.toast('Invalid storage JSON',{error:true});}};r.readAsText(f);});
}});
}
function openInspectPanel(){
var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to inspect');return;}
var stats=collectFrameStats(tab);
var resources=[];var frameTree=[];
function walk(doc,path,depth){
if(!doc||depth>7)return;var label=path;
try{var w=doc.defaultView;frameTree.push({label:label,title:(doc.title||'').slice(0,70),target:(w&&w.__PROXY_TARGET__)||'',blocked:(w&&w.__PROXY_BLOCKED__)||0,scripts:doc.scripts?doc.scripts.length:0});}catch(e){}
try{var perfs=(doc.defaultView&&doc.defaultView.performance&&doc.defaultView.performance.getEntriesByType)?doc.defaultView.performance.getEntriesByType('resource'):[];perfs.slice(0,120).forEach(function(p){resources.push({url:p.name,status:p.responseStatus||'',size:p.transferSize||p.encodedBodySize||0,dur:Math.round(p.duration||0),frame:label});});}catch(e){}
try{var fs=doc.querySelectorAll('iframe,frame');for(var i=0;i<fs.length;i++){try{walk(fs[i].contentDocument,label+'/'+i,depth+1);}catch(e){}}}catch(e){}
}
try{walk(tab.iframe.contentDocument,'top',0);}catch(e){}
function fmtSize(n){n=Number(n)||0;if(n<1024)return n+' B';if(n<1048576)return Math.round(n/1024)+' KB';return (n/1048576).toFixed(1)+' MB';}
var html='<div class="b-m-kv"><span>Proxied path</span><strong>'+esc(tab.url)+'</strong><span>Target URL</span><strong>'+esc(stats.target||targetUrl(tab.url)||'—')+'</strong><span>Site key</span><strong>'+esc(stats.site||siteKeyForTab(tab)||'—')+'</strong><span>Egress IP</span><strong id="b-ins-egress">checking…</strong></div>';
html+='<div class="b-m-section"><div class="b-m-title">Frames · '+frameTree.length+'</div><div class="b-m-list">'+frameTree.map(function(f){return '<div class="b-m-item"><span class="b-m-ic plain">▣</span><div class="b-m-item-main"><strong>'+esc(f.label)+' · '+esc(f.title||'(untitled)')+'</strong><small>'+esc(f.target||'—')+' · scripts '+f.scripts+' · blocked '+f.blocked+'</small></div></div>';}).join('')+'</div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Loaded resources · '+resources.length+'</div><div class="b-m-list">'+(resources.length?resources.slice(0,80).map(function(r){var u=r.url;var h='';try{h=new URL(u).hostname;}catch(e){}var short=u.length>120?u.slice(0,118)+'…':u;return '<div class="b-m-item"><span class="b-m-ic plain">'+(r.status&&Number(r.status)>=400?'!':'↧')+'</span><div class="b-m-item-main"><strong>'+esc(h||'resource')+' '+(r.status?'<span class="b-m-pill'+(Number(r.status)>=400?' err':'')+'">'+esc(r.status)+'</span>':'')+'</strong><small>'+esc(short)+' · '+fmtSize(r.size)+' · '+r.dur+' ms · '+esc(r.frame)+'</small></div></div>';}).join(''):'<div class="b-m-empty">No resource timing entries yet.</div>')+'</div></div>';
html+='<div class="b-m-section"><div class="b-m-title">Blocked requests · '+stats.list.length+'</div>'+(stats.list.length?'<div class="b-m-code">'+esc(stats.list.join('\n'))+'</div>':'<div class="b-m-empty">No blocked requests recorded in the runtime.</div>')+'</div>';
html+='<div class="b-m-inline"><button type="button" class="b-m-btn" id="b-ins-reload">Reload &amp; inspect again</button><button type="button" class="b-m-btn" id="b-ins-rules">Site rules</button></div>';
openShellModal({eyebrow:'Debug',title:'Proxy inspect mode',sub:'Rewritten frames, resource timing and blocked requests.',wide:true,body:html,onMount:function(body){
fetch('/api/egress').then(function(r){return r.json();}).then(function(d){var e=body.querySelector('#b-ins-egress');if(e)e.textContent=(d&&d.ip)||'unknown';}).catch(function(){var e=body.querySelector('#b-ins-egress');if(e)e.textContent='unavailable';});
var re=body.querySelector('#b-ins-reload');if(re)re.addEventListener('click',function(){closeShellModal();reloadActiveTab();});
var ru=body.querySelector('#b-ins-rules');if(ru)ru.addEventListener('click',openSiteRulesPanel);
}});
}
function hibernateMinutes(){var v=bGet('px_hibernate_min_v1',5);v=Number(v);if(!isFinite(v)||v<0)v=5;return v;}
function openPerformancePanel(){
var m=hibernateMinutes();
var html='<div class="b-m-section"><div class="b-m-title">Tab hibernation</div><div class="b-m-row"><div class="b-m-row-tx"><strong>Sleep inactive tabs after</strong><small>Inactive tabs are unloaded to save memory and reload when clicked.</small></div><select class="b-m-select" id="b-perf-min" style="width:130px"><option value="0"'+(m===0?' selected':'')+'>Off</option><option value="1"'+(m===1?' selected':'')+'>1 minute</option><option value="5"'+(m===5?' selected':'')+'>5 minutes</option><option value="15"'+(m===15?' selected':'')+'>15 minutes</option><option value="30"'+(m===30?' selected':'')+'>30 minutes</option><option value="60"'+(m===60?' selected':'')+'>1 hour</option></select></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-perf-sleep">Sleep inactive tabs now</button></div><p class="b-m-note">Pinned tabs, private tabs, the active tab, split-view tabs and the tab playing in the floating player are never put to sleep.</p></div>';
openShellModal({eyebrow:'Performance',title:'Performance & tab hibernation',sub:'Keep the browser light with sleeping tabs.',body:html,onMount:function(body){
var sel=body.querySelector('#b-perf-min');if(sel)sel.addEventListener('change',function(){bSet('px_hibernate_min_v1',Number(sel.value)||0);});
var sl=body.querySelector('#b-perf-sleep');if(sl)sl.addEventListener('click',function(){
var n=0;var now=Date.now();
state.tabs.forEach(function(t){if(t.id===state.active||t.lazy||!t.url||t.pinned||t.incognito||t.id===splitId)return;if(pipState&&pipState.tabId===t.id)return;t.lazy=true;t.loading=false;try{t.iframe.src='about:blank';}catch(e){}n++;});
renderTabs();paintChrome(true);saveSoon();closeShellModal();if(PX.toast)PX.toast(n?'Slept '+n+' inactive tab'+(n===1?'':'s'):'No tabs to sleep');
});
}});
}
var US_KEY='px_userscripts_v1';
function getUserscripts(){var l=bGet(US_KEY,[]);return Array.isArray(l)?l:[];}
function saveUserscripts(l){bSet(US_KEY,l.slice(0,80));}
var US_SAMPLES=[
['Force dark mode','*','(function(){var s=document.createElement(\'style\');s.textContent=\'html{filter:invert(1) hue-rotate(180deg)}img,video,canvas,picture{filter:invert(1) hue-rotate(180deg)}\';document.documentElement.appendChild(s);})();'],
['Hide cookie banners','*','(function(){var s=document.createElement(\'style\');s.textContent=\'[class*="cookie"],[id*="cookie"],[class*="consent"],[id*="consent"],[class*="gdpr"]{display:none!important}\';document.documentElement.appendChild(s);})();'],
['Game tweaks: block context menu','*','(function(){document.addEventListener(\'contextmenu\',function(e){e.preventDefault();},true);window.addEventListener(\'selectstart\',function(e){e.preventDefault();},true);})();'],
['Unlock text selection','*','(function(){var s=document.createElement(\'style\');s.textContent=\'*{user-select:text!important;-webkit-user-select:text!important}\';document.documentElement.appendChild(s);})();']
];
function openUserscriptsPanel(){
var editId=null;
function paint(body){
var list=getUserscripts();
var h='<div class="b-m-section"><div class="b-m-title">Your scripts · '+list.length+'</div><div class="b-m-list" id="b-us-list"></div></div>';
h+='<div class="b-m-section"><div class="b-m-title">'+ (editId?'Edit script':'New script') +'</div>'+
'<input class="b-m-input" id="b-us-name" placeholder="Script name" autofocus>'+
'<input class="b-m-input" id="b-us-pat" placeholder="Match pattern — * or example.com or *.poki.com" value="*">'+
'<textarea class="b-m-textarea" id="b-us-code" placeholder="// JavaScript that runs on matching proxied pages"></textarea>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-us-save">Save script</button><button type="button" class="b-m-btn" id="b-us-cancel">Clear</button></div>'+
'<div class="b-m-inline"><span class="b-m-note">Samples:</span>'+US_SAMPLES.map(function(s,i){return '<button type="button" class="b-m-btn" data-us-sample="'+i+'">'+esc(s[0])+'</button>';}).join('')+'</div>'+
'<p class="b-m-note">Userscripts run in every matching proxied page and frame after reload. Patterns support * wildcards and match the page host or URL.</p></div>';
body.innerHTML=h;
var le=body.querySelector('#b-us-list');
if(!list.length)le.innerHTML='<div class="b-m-empty">No userscripts yet. Add one below or start from a sample.</div>';
else le.innerHTML=list.map(function(s,i){return '<div class="b-m-item"><span class="b-m-ic plain">JS</span><div class="b-m-item-main"><strong>'+esc(s.name||'Userscript')+'</strong><small>'+esc(s.pattern||'*')+(s.enabled===false?' · disabled':'')+'</small></div><button type="button" class="b-m-btn" data-us-toggle="'+i+'">'+(s.enabled===false?'Enable':'Disable')+'</button><button type="button" class="b-m-btn" data-us-edit="'+i+'">Edit</button><button type="button" class="b-m-btn danger" data-us-rm="'+i+'">×</button></div>';}).join('');
le.querySelectorAll('[data-us-toggle]').forEach(function(b){b.addEventListener('click',function(){var l=getUserscripts();var i=parseInt(b.getAttribute('data-us-toggle'),10);if(l[i]){l[i].enabled=l[i].enabled===false;saveUserscripts(l);paint(body);}});});
le.querySelectorAll('[data-us-edit]').forEach(function(b){b.addEventListener('click',function(){var l=getUserscripts();var i=parseInt(b.getAttribute('data-us-edit'),10);var s=l[i];if(!s)return;editId=i;body.querySelector('#b-us-name').value=s.name||'';body.querySelector('#b-us-pat').value=s.pattern||'*';body.querySelector('#b-us-code').value=s.code||'';});});
le.querySelectorAll('[data-us-rm]').forEach(function(b){b.addEventListener('click',function(){var l=getUserscripts();l.splice(parseInt(b.getAttribute('data-us-rm'),10),1);saveUserscripts(l);editId=null;paint(body);});});
body.querySelectorAll('[data-us-sample]').forEach(function(b){b.addEventListener('click',function(){var s=US_SAMPLES[parseInt(b.getAttribute('data-us-sample'),10)];if(!s)return;var ti=body.querySelector('#b-us-name'),pa=body.querySelector('#b-us-pat'),co=body.querySelector('#b-us-code');if(ti)ti.value=s[0];if(pa)pa.value=s[1];if(co)co.value=s[2];});});
var sv=body.querySelector('#b-us-save');if(sv)sv.addEventListener('click',function(){var name=trim(body.querySelector('#b-us-name').value)||'Userscript';var pat=trim(body.querySelector('#b-us-pat').value)||'*';var code=body.querySelector('#b-us-code').value||'';if(!code.trim()){if(PX.toast)PX.toast('Add some JavaScript first');return;}var l=getUserscripts();if(editId!=null&&l[editId]){l[editId].name=name;l[editId].pattern=pat;l[editId].code=code;l[editId].enabled=true;}else l.unshift({name:name,pattern:pat,code:code,enabled:true});saveUserscripts(l);editId=null;paint(body);if(PX.toast)PX.toast('Userscript saved — reload pages to run it');});
var ca=body.querySelector('#b-us-cancel');if(ca)ca.addEventListener('click',function(){editId=null;body.querySelector('#b-us-name').value='';body.querySelector('#b-us-pat').value='*';body.querySelector('#b-us-code').value='';});
}
openShellModal({eyebrow:'Customize',title:'Userscripts & snippets',sub:'Run your own site fixes on matching proxied pages.',wide:true,body:'<div id="b-us-body" style="display:flex;flex-direction:column;gap:12px"></div>',onMount:function(body){paint(body.querySelector('#b-us-body'));}});
}
var gameMode=false,gamePollTimer=0,gamePressed={},gameOverlayEl=null;
var GAME_LAYOUTS={arrows:{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',label:'Arrows'},wasd:{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',label:'WASD'}};
function getGameCfg(){var c=bGet('px_game_cfg_v1',null);if(!c||typeof c!=='object')c={layout:'arrows'};if(!GAME_LAYOUTS[c.layout])c.layout='arrows';return c;}
function gameKeyName(code){
if(code==='Space')return ' ';if(code==='Enter')return 'Enter';
if(code.indexOf('Arrow')===0)return code;
if(code.indexOf('Key')===0)return code.slice(3).toLowerCase();
return code.toLowerCase();
}
function dispatchGameKey(code,down){
var tab=activeTab();if(!tab||!tab.iframe||tab.lazy)return;
function send(doc,depth){
if(!doc||depth>7)return;
try{
var w=doc.defaultView;if(!w)return;
var key=gameKeyName(code);
var kc={ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Space:32,Enter:13}[code]||(key.length===1?key.toUpperCase().charCodeAt(0):0);
var target=doc.activeElement||doc.body||doc.documentElement||doc;
try{
var ev=new w.KeyboardEvent(down?'keydown':'keyup',{key:key,code:code,keyCode:kc,which:kc,bubbles:true,cancelable:true});
try{Object.defineProperty(ev,'keyCode',{get:function(){return kc;}});Object.defineProperty(ev,'which',{get:function(){return kc;}});}catch(e){}
target.dispatchEvent(ev);
}catch(e){}
}catch(e){}
try{var fs=doc.querySelectorAll('iframe,frame');for(var i=0;i<fs.length;i++){try{send(fs[i].contentDocument,depth+1);}catch(e){}}}catch(e){}
}
try{send(tab.iframe.contentDocument,0);}catch(e){}
}
function ensureGameOverlay(){
if(gameOverlayEl)return gameOverlayEl;
var el=document.createElement('div');el.className='b-game-overlay';el.id='b-game-overlay';
el.innerHTML='<button type="button" class="b-game-exit" id="b-game-exit">Exit game mode</button>'+
'<div class="b-game-pad" id="b-game-pad"></div>'+
'<div class="b-game-actions">'+
'<button type="button" class="b-game-btn small" data-gact="start">Start</button>'+
'<button type="button" class="b-game-btn" data-gact="x">X</button>'+
'<button type="button" class="b-game-btn" data-gact="b">B</button>'+
'<button type="button" class="b-game-btn" data-gact="a">A</button>'+
'</div>';
root.appendChild(el);gameOverlayEl=el;
var exit=el.querySelector('#b-game-exit');if(exit)exit.addEventListener('click',function(){setGameMode(false);});
function paintPad(){
var cfg=getGameCfg();var lay=GAME_LAYOUTS[cfg.layout]||GAME_LAYOUTS.arrows;var pad=el.querySelector('#b-game-pad');if(!pad)return;
var pos={up:'grid-column:2;grid-row:1',left:'grid-column:1;grid-row:2',down:'grid-column:2;grid-row:3',right:'grid-column:3;grid-row:2'};
var labels={up:'▲',left:'◀',down:'▼',right:'▶'};
pad.innerHTML=['up','left','down','right'].map(function(k){return '<button type="button" class="b-game-btn" data-gact="'+k+'" style="'+pos[k]+'" aria-label="'+k+'">'+labels[k]+'</button>';}).join('');
bindHoldButtons();
}
function keyForAct(act){
var cfg=getGameCfg();var lay=GAME_LAYOUTS[cfg.layout]||GAME_LAYOUTS.arrows;
if(lay[act])return lay[act];
var m={a:'Space',b:'KeyZ',x:'KeyX',start:'Enter'};
return m[act]||'';
}
function bindHoldButtons(){
el.querySelectorAll('[data-gact]').forEach(function(b){
function down(ev){if(ev&&ev.preventDefault)ev.preventDefault();var act=b.getAttribute('data-gact');var code=keyForAct(act);if(!code)return;b.classList.add('down');if(!gamePressed[code]){gamePressed[code]=1;dispatchGameKey(code,true);}try{b.setPointerCapture&&ev.pointerId!=null&&b.setPointerCapture(ev.pointerId);}catch(e){}}
function up(ev){if(ev&&ev.preventDefault)ev.preventDefault();b.classList.remove('down');var act=b.getAttribute('data-gact');var code=keyForAct(act);if(!code)return;if(gamePressed[code]){delete gamePressed[code];dispatchGameKey(code,false);}}
b.addEventListener('pointerdown',down);
b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',function(ev){if(gamePressed[keyForAct(b.getAttribute('data-gact'))])up(ev);});
b.addEventListener('contextmenu',function(ev){ev.preventDefault();});
});
}
el.__paintPad=paintPad;el.__keyForAct=keyForAct;
paintPad();
return el;
}
function pollGamepad(){
if(!gameMode||!navigator.getGamepads)return;
var pads=navigator.getGamepads?navigator.getGamepads():[];var pad=null;for(var i=0;i<pads.length;i++){if(pads[i]&&pads[i].connected){pad=pads[i];break;}}
if(!pad)return;
var cfg=getGameCfg();var lay=GAME_LAYOUTS[cfg.layout]||GAME_LAYOUTS.arrows;
var want={};
var ax=pad.axes||[],bt=pad.buttons||[];
function pressed(i){try{return bt[i]&&bt[i].pressed;}catch(e){return false;}}
if(ax[0]<-0.45)want[lay.left]=1;if(ax[0]>0.45)want[lay.right]=1;if(ax[1]<-0.45)want[lay.up]=1;if(ax[1]>0.45)want[lay.down]=1;
if(pressed(14))want[lay.left]=1;if(pressed(15))want[lay.right]=1;if(pressed(12))want[lay.up]=1;if(pressed(13))want[lay.down]=1;
if(pressed(0))want.Space=1;if(pressed(1))want.KeyZ=1;if(pressed(2))want.KeyX=1;if(pressed(9))want.Enter=1;
Object.keys(gamePressed).forEach(function(k){if(!want[k]){delete gamePressed[k];dispatchGameKey(k,false);}});
Object.keys(want).forEach(function(k){if(!gamePressed[k]){gamePressed[k]=1;dispatchGameKey(k,true);}});
}
function setGameMode(on){
on=!!on;if(gameMode===on){if(on)renderGameSettingsToast();return;}
gameMode=on;root.classList.toggle('game-mode',on);
if(on){
ensureGameOverlay();if(gameOverlayEl&&gameOverlayEl.__paintPad)gameOverlayEl.__paintPad();
if(!focusMode)setFocusMode(true);else{try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement){var pr=document.documentElement.requestFullscreen();if(pr&&pr.catch)pr.catch(function(){});}}catch(e){}}
clearInterval(gamePollTimer);gamePollTimer=setInterval(pollGamepad,80);
if(PX.toast)PX.toast('Game mode on · '+GAME_LAYOUTS[getGameCfg().layout].label+' layout · controller ready');
}else{
clearInterval(gamePollTimer);gamePollTimer=0;
Object.keys(gamePressed).forEach(function(k){dispatchGameKey(k,false);});gamePressed={};
if(focusMode)setFocusMode(false);
if(PX.toast)PX.toast('Game mode off');
}
}
function toggleGameMode(){setGameMode(!gameMode);}
function renderGameSettingsToast(){
var lay=GAME_LAYOUTS[getGameCfg().layout].label;if(PX.toast)PX.toast('Game mode · '+lay+' controls · gamepad mapped');
}
function openGameModePanel(){
var cfg=getGameCfg();
var html='<p class="b-m-note">Game mode hides the browser chrome, goes fullscreen, shows touch controls and maps a connected gamepad to keys for the active game.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Enable game mode</strong><small>Overlay controls stay on top while you play.</small></div><button type="button" class="b-m-toggle'+(gameMode?' on':'')+'" id="b-game-tog"></button></div>'+
'<div class="b-m-section"><div class="b-m-title">Movement layout</div><div class="b-m-inline"><button type="button" class="b-m-btn'+(cfg.layout==='arrows'?' primary':'')+'" data-game-layout="arrows">Arrow keys</button><button type="button" class="b-m-btn'+(cfg.layout==='wasd'?' primary':'')+'" data-game-layout="wasd">WASD</button></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Controller mapping</div><div class="b-m-kv"><span>Left stick / D-pad</span><strong>Movement (layout above)</strong><span>A / south button</span><strong>Space</strong><span>B / east button</span><strong>Z</strong><span>X / west button</span><strong>X</strong><span>Start</span><strong>Enter</strong></div></div>';
openShellModal({eyebrow:'Gaming',title:'Game mode',sub:'Fullscreen, touch controls and controller mapping.',body:html,onMount:function(body){
var tog=body.querySelector('#b-game-tog');if(tog)tog.addEventListener('click',function(){setGameMode(!gameMode);tog.classList.toggle('on',gameMode);});
body.querySelectorAll('[data-game-layout]').forEach(function(b){b.addEventListener('click',function(){var c=getGameCfg();c.layout=b.getAttribute('data-game-layout');bSet('px_game_cfg_v1',c);body.querySelectorAll('[data-game-layout]').forEach(function(x){x.classList.toggle('primary',x===b);});if(gameOverlayEl&&gameOverlayEl.__paintPad)gameOverlayEl.__paintPad();});});
}});
}
var pipState=null,pipEl=null;
function findVideoInTab(tab){
if(!tab||!tab.iframe)return null;
var found=null;
function walk(doc,depth){
if(!doc||found||depth>7)return;
try{var vs=doc.querySelectorAll('video');for(var i=0;i<vs.length;i++){var v=vs[i];if(v&&v.readyState>=1){found=v;return;}if(!found)found=v;}}catch(e){}
try{var fs=doc.querySelectorAll('iframe,frame');for(var j=0;j<fs.length;j++){try{walk(fs[j].contentDocument,depth+1);}catch(e){}}}catch(e){}
}
try{walk(tab.iframe.contentDocument,0);}catch(e){}
return found;
}
function stopPip(){
if(!pipState)return;
try{if(pipState.raf)cancelAnimationFrame(pipState.raf);}catch(e){}
pipState=null;if(pipEl)pipEl.hidden=true;
}
function ensurePip(){
if(pipEl)return pipEl;
var el=document.createElement('div');el.className='b-pip';el.id='b-pip';el.hidden=true;
el.innerHTML='<div class="b-pip-head" id="b-pip-head"><span>▣</span><strong id="b-pip-title">Floating video</strong><button type="button" id="b-pip-close" title="Close floating player" aria-label="Close floating player">×</button></div>'+
'<canvas id="b-pip-canvas" width="480" height="270"></canvas>'+
'<div class="b-pip-ctl"><button type="button" id="b-pip-play">Pause</button><button type="button" id="b-pip-mute">Mute</button><button type="button" id="b-pip-full">Fullscreen</button><button type="button" id="b-pip-orig">Back to tab</button></div>';
root.appendChild(el);pipEl=el;
el.querySelector('#b-pip-close').addEventListener('click',stopPip);
el.querySelector('#b-pip-play').addEventListener('click',function(){if(!pipState||!pipState.video)return;var v=pipState.video;try{if(v.paused){v.play().catch(function(){});}else v.pause();}catch(e){}paintPipBtns();});
el.querySelector('#b-pip-mute').addEventListener('click',function(){if(!pipState||!pipState.video)return;pipState.video.muted=!pipState.video.muted;paintPipBtns();});
el.querySelector('#b-pip-full').addEventListener('click',function(){try{if(el.requestFullscreen&&!document.fullscreenElement)el.requestFullscreen().catch(function(){});else if(document.exitFullscreen&&document.fullscreenElement)document.exitFullscreen();}catch(e){}});
el.querySelector('#b-pip-orig').addEventListener('click',function(){if(!pipState)return;var t=findTab(pipState.tabId);if(t){setActive(t.id);try{var v=pipState.video;if(v&&v.scrollIntoView)v.scrollIntoView({block:'center'});}catch(e){}}stopPip();});
var head=el.querySelector('#b-pip-head');var drag=null;
head.addEventListener('pointerdown',function(e){if(e.target&&e.target.closest&&e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,left:el.getBoundingClientRect().left,top:el.getBoundingClientRect().top};try{head.setPointerCapture(e.pointerId);}catch(err){}});
head.addEventListener('pointermove',function(e){if(!drag)return;var l=Math.max(4,Math.min(window.innerWidth-120,drag.left+e.clientX-drag.x));var t=Math.max(4,Math.min(window.innerHeight-80,drag.top+e.clientY-drag.y));el.style.left=l+'px';el.style.top=t+'px';el.style.right='auto';el.style.bottom='auto';});
head.addEventListener('pointerup',function(){drag=null;});head.addEventListener('pointercancel',function(){drag=null;});
return el;
}
function paintPipBtns(){
if(!pipEl||!pipState)return;
var pb=pipEl.querySelector('#b-pip-play'),mb=pipEl.querySelector('#b-pip-mute');
if(pb)pb.textContent=pipState.video&&pipState.video.paused?'Play':'Pause';
if(mb)mb.textContent=pipState.video&&pipState.video.muted?'Unmute':'Mute';
}
function openPip(){
var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page with a video first');return;}
var video=findVideoInTab(tab);
if(!video){if(PX.toast)PX.toast('No video found on this page');return;}
stopPip();var el=ensurePip();var canvas=el.querySelector('#b-pip-canvas');var ctx=canvas.getContext('2d');
var title=el.querySelector('#b-pip-title');if(title)title.textContent=tabTitle(tab);
el.hidden=false;el.style.left='';el.style.top='';el.style.right='18px';el.style.bottom='18px';
try{var vw=video.videoWidth||480,vh=video.videoHeight||270;canvas.width=480;canvas.height=Math.max(120,Math.round(480*vh/vw)||270);}catch(e){canvas.width=480;canvas.height=270;}
pipState={tabId:tab.id,video:video,canvas:canvas,ctx:ctx,raf:0};
try{if(video.paused){var pp=video.play();if(pp&&pp.catch)pp.catch(function(){});}}catch(e){}
paintPipBtns();
var failed=false;
function loop(){
if(!pipState)return;
var v=pipState.video;
if(!v||!v.isConnected){stopPip();return;}
try{if(v.readyState>=2)pipState.ctx.drawImage(v,0,0,pipState.canvas.width,pipState.canvas.height);}catch(e){
if(!failed){failed=true;try{if(v.requestPictureInPicture){v.requestPictureInPicture().catch(function(){});stopPip();if(PX.toast)PX.toast('Opened native picture-in-picture');return;}}catch(e2){}}
}
paintPipBtns();
pipState.raf=requestAnimationFrame(loop);
}
try{pipState.raf=requestAnimationFrame(loop);}catch(e){}
if(PX.toast)PX.toast('Floating video on — it stays above other tabs');
}
var CUSTOM_ENGINES_KEY='px_custom_engines_v1';
var BUILTIN_ENGINE_LIST=[['bing','Bing'],['wiby','Wiby'],['wikipedia','Wikipedia'],['duckduckgo','DuckDuckGo'],['brave','Brave Search']];
function getCustomEngines(){var l=bGet(CUSTOM_ENGINES_KEY,[]);if(!Array.isArray(l))return [];return l.filter(function(e){return e&&e.id&&e.name&&e.url;}).slice(0,20);}
function saveCustomEngines(l){bSet(CUSTOM_ENGINES_KEY,l.slice(0,20));syncEngineSelects();}
function directBypassTarget(path){
if(!path||path.indexOf('/p/')!==0)return '';
var u='';try{u=targetUrl(path)||'';}catch(e){return '';}
if(!u)return '';
var h='';try{h=new URL(u).hostname.toLowerCase();}catch(e){return '';}
if(!h)return '';
var rules=getSiteRules(h);
return rules.proxy===false?u:'';
}
function customEngineById(id){if(!id)return null;var l=getCustomEngines();for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null;}
function customEngineUrl(q,eng){var ce=customEngineById(eng);if(!ce)return '';var tpl=trim(ce.url);var enc=encodeURIComponent(String(q==null?'':q));var hasTpl=/\{query\}|%s/.test(tpl);var out=tpl.replace(/\{query\}/g,function(){return enc;}).replace(/%s/g,function(){return enc;});if(!hasTpl)out+=(tpl.indexOf('?')>=0?'&':'?')+'q='+enc;try{var u=new URL(out);if(u.protocol!=='http:'&&u.protocol!=='https:')return '';return u.href;}catch(e){return '';}}
function syncEngineSelects(){
var list=getCustomEngines();
var sels=document.querySelectorAll('select[name=engine]');
for(var i=0;i<sels.length;i++){
var sel=sels[i];if(!sel||sel.disabled)continue;
var old=sel.querySelectorAll('option[data-custom-eng]');for(var x=0;x<old.length;x++)old[x].remove();
list.forEach(function(e){var o=document.createElement('option');o.value=e.id;o.textContent=e.name;o.setAttribute('data-custom-eng','1');sel.appendChild(o);});
var saved='';try{saved=localStorage.getItem(ENGINE_STORE)||'';}catch(err){}
if(saved){var has=false;for(var j=0;j<sel.options.length;j++)if(sel.options[j].value===saved)has=true;if(has)sel.value=saved;else if(saved.indexOf('custom_')===0){try{localStorage.removeItem(ENGINE_STORE);}catch(err2){}sel.value='bing';}}
}
}
function setDefaultEngine(id){
try{localStorage.setItem(ENGINE_STORE,id);}catch(e){}
syncEngineSelects();
if(PX.toast)PX.toast('Default search engine: '+engineLabel(id));
}
function openSearchEnginesPanel(){
var cur='';try{cur=localStorage.getItem(ENGINE_STORE)||'';}catch(e){}
if(!cur)cur='bing';
var html='<p class="b-m-note">Pick the default search engine used by the home screen and new tab. Add your own engine with a URL template: use <code>{query}</code> where the search terms go. Custom searches open through the proxy.</p>'+
'<div class="b-m-section"><div class="b-m-title">Engines</div><div class="b-m-list" id="b-eng-list"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Add custom search engine</div><div class="b-m-inline"><input class="b-m-input" id="b-eng-name" placeholder="Name (e.g. Google)" style="max-width:170px"><input class="b-m-input" id="b-eng-keyword" placeholder="Keyword (e.g. g)" title="Type g your search in the address bar" style="max-width:130px"><input class="b-m-input" id="b-eng-url" placeholder="https://www.google.com/search?q={query}" style="flex:1;min-width:220px"><button type="button" class="b-m-btn primary" id="b-eng-add">Add engine</button></div><p class="b-m-note">Examples: <code>https://www.google.com/search?q={query}</code> &middot; <code>https://search.marginalia.nu/search?query={query}</code> &middot; <code>https://www.ecosia.org/search?q={query}</code>. Optional shortcut keyword: type <code>g your search</code> or <code>!g your search</code> in the address bar.</p></div>';
openShellModal({eyebrow:'Search',title:'Search engines',sub:'Custom engine builder and default engine picker.',body:html,onMount:function(body){
var list=body.querySelector('#b-eng-list');
function paint(){
var custom=getCustomEngines();var active='';try{active=localStorage.getItem(ENGINE_STORE)||'bing';}catch(e){}
var h='';
BUILTIN_ENGINE_LIST.forEach(function(e){
h+='<div class="b-m-item"><span class="b-m-ic plain">⌕</span><div class="b-m-item-main"><strong>'+esc(e[1])+'</strong><small>Built-in engine</small></div>'+(active===e[0]?'<span class="b-m-pill ok">Default</span>':'')+'<button type="button" class="b-m-btn'+(active===e[0]?'':' primary')+'" data-eng-default="'+e[0]+'">'+(active===e[0]?'Active':'Set default')+'</button></div>';
});
custom.forEach(function(e){
h+='<div class="b-m-item"><span class="b-m-ic plain">↗</span><div class="b-m-item-main"><strong>'+esc(e.name)+'</strong><small>'+(e.keyword?'keyword !'+esc(e.keyword)+' · ':'')+esc(e.url)+'</small></div>'+(active===e.id?'<span class="b-m-pill ok">Default</span>':'')+'<button type="button" class="b-m-btn'+(active===e.id?'':' primary')+'" data-eng-default="'+esc(e.id)+'">'+(active===e.id?'Active':'Set default')+'</button><button type="button" class="b-m-btn danger" data-eng-del="'+esc(e.id)+'">×</button></div>';
});
list.innerHTML=h;
list.querySelectorAll('[data-eng-default]').forEach(function(b){b.addEventListener('click',function(){setDefaultEngine(b.getAttribute('data-eng-default'));paint();});});
list.querySelectorAll('[data-eng-del]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-eng-del');saveCustomEngines(getCustomEngines().filter(function(e){return e.id!==id;}));var cur2='';try{cur2=localStorage.getItem(ENGINE_STORE)||'';}catch(e){}if(cur2===id){try{localStorage.setItem(ENGINE_STORE,'bing');}catch(e){}syncEngineSelects();}paint();if(PX.toast)PX.toast('Custom engine removed');});});
}
paint();
var add=body.querySelector('#b-eng-add');if(add)add.addEventListener('click',function(){
var kwEl=body.querySelector('#b-eng-keyword');
var name=trim(body.querySelector('#b-eng-name').value),tpl=trim(body.querySelector('#b-eng-url').value),kw=trim(kwEl?kwEl.value:'').replace(/^!+/,'').toLowerCase();
if(!name||!tpl){if(PX.toast)PX.toast('Enter an engine name and URL template',{error:true});return;}
if(kw&&!/^[a-z0-9_-]{1,16}$/.test(kw)){if(PX.toast)PX.toast('Keyword must be 1-16 letters, numbers, _ or -',{error:true});return;}
if(kw&&getCustomEngines().some(function(e){return e.keyword&&String(e.keyword).toLowerCase()===kw;})){if(PX.toast)PX.toast('That shortcut keyword is already used',{error:true});return;}
if(!/^https?:\/\//i.test(tpl))tpl='https://'+tpl;
if(tpl.indexOf('{query}')<0&&tpl.indexOf('%s')<0)tpl+=(tpl.indexOf('?')>=0?'&':'?')+'q={query}';
try{var u=new URL(tpl.replace(/\{query\}/g,'test').replace(/%s/g,'test'));if(u.protocol!=='http:'&&u.protocol!=='https:')throw new Error('bad');}catch(e){if(PX.toast)PX.toast('That search URL is not valid',{error:true});return;}
var id='custom_'+Date.now().toString(36)+Math.floor(Math.random()*1000);
var l=getCustomEngines();l.push({id:id,name:name.slice(0,60),keyword:kw||undefined,url:tpl.slice(0,500)});saveCustomEngines(l);
body.querySelector('#b-eng-name').value='';if(kwEl)kwEl.value='';body.querySelector('#b-eng-url').value='';paint();if(PX.toast)PX.toast('Added '+name+(kw?' — shortcut '+kw+' ready':''));
});
}});
}
var THEME_PRESET_PRESETS=[
{name:'Midnight',theme:'dark',accent:'violet',bg:'nebula',schedule:{auto:false,dark:'20:00',light:'07:00'}},
{name:'Daylight',theme:'light',accent:'ocean',bg:'aurora',schedule:{auto:false,dark:'20:00',light:'07:00'}},
{name:'Nebula Rose',theme:'dark',accent:'rose',bg:'nebula',schedule:{auto:false,dark:'20:00',light:'07:00'}},
{name:'Minimal Mono',theme:'system',accent:'slate',bg:'minimal',schedule:{auto:false,dark:'20:00',light:'07:00'}},
{name:'Forest Calm',theme:'dark',accent:'emerald',bg:'forest',schedule:{auto:false,dark:'20:00',light:'07:00'}}
];
function getThemePresets(){var l=bGet('px_theme_presets_v1',[]);return Array.isArray(l)?l.filter(function(p){return p&&typeof p==='object';}):[];}
function saveThemePresets(l){bSet('px_theme_presets_v1',l.slice(0,30));}
function snapshotTheme(){
var out={theme:'system',accent:'rose',customAccent:null,bg:'aurora',schedule:getThemeSchedule()};
try{out.theme=localStorage.getItem('px_theme')||'system';}catch(e){}
try{out.accent=localStorage.getItem('px_accent')||'rose';var cu=localStorage.getItem('px_accent_custom');if(cu)out.customAccent=JSON.parse(cu);}catch(e){}
out.bg=bGet('px_shell_bg_v1','aurora');
return out;
}
function applyThemeSnapshot(p){
if(!p)return;
try{localStorage.setItem('px_theme',p.theme||'system');}catch(e){}
try{if(p.customAccent)localStorage.setItem('px_accent_custom',JSON.stringify(p.customAccent));else localStorage.removeItem('px_accent_custom');localStorage.setItem('px_accent',p.accent||'rose');}catch(e){}
bSet('px_shell_bg_v1',p.bg||'aurora');
if(p.schedule)bSet('px_theme_schedule_v1',p.schedule);
if(window.PX&&PX.setTheme)PX.setTheme(p.theme||'system');
if(window.PX&&PX.setAccent)PX.setAccent(p.accent||'rose');
applyShellBg();applyThemeSchedule();
}
function openTabSearchPanel(){
var html='<div class="b-m-inline"><input class="b-m-input" id="b-tabsearch-q" type="search" placeholder="Search open tabs by title or URL…" style="flex:1" autocomplete="off"></div><div class="b-m-list" id="b-tabsearch-list" style="margin-top:10px"></div>';
openShellModal({eyebrow:'Tabs',title:'Quick tab switcher',sub:'Jump to any open tab — also available in the command palette with Ctrl+K.',body:html,onMount:function(body){
var inp=body.querySelector('#b-tabsearch-q'),list=body.querySelector('#b-tabsearch-list');
function paint(){
var q=trim(inp.value).toLowerCase();
var ts=state.tabs.filter(function(t){return !q||((tabTitle(t)+' '+(t.url||'')).toLowerCase().indexOf(q)>=0);});
if(!ts.length){list.innerHTML='<div class="b-m-empty">No open tabs match.</div>';return;}
list.innerHTML=ts.map(function(t){
var host=t.url?hostOf(t.url):'';var initial=t.incognito?'◐':(((host||'✦').charAt(0)||'✦').toUpperCase());
return '<div class="b-m-item"><span class="b-m-ic'+(t.url&&!t.incognito?'':' plain')+'"'+(t.url&&!t.incognito?' style="--h:'+hueOf(host)+'"':'')+'>'+esc(initial)+'</span><div class="b-m-item-main"><strong>'+esc(tabTitle(t))+'</strong><small>'+esc(t.incognito?'Private tab':(t.url?displayUrl(t.url):'New tab'))+(t.group?' · '+esc(groupName(t.group)):'')+'</small></div><button type="button" class="b-m-btn primary" data-ts-tab="'+esc(t.id)+'">Switch</button></div>';
}).join('');
list.querySelectorAll('[data-ts-tab]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-ts-tab');closeShellModal();setActive(id);});});
}
inp.addEventListener('input',paint);paint();
setTimeout(function(){try{inp.focus();}catch(e){}},50);
}});
}
function duplicateTabGroups(){
var map={};var order=[];
state.tabs.forEach(function(t){
if(!t.url)return;
var target='';try{target=targetUrl(t.url)||t.url;}catch(e){target=t.url;}
var key=String(target||t.url).replace(/#.*$/,'').replace(/\/$/,'');
if(!key)return;
if(!map[key]){map[key]=[];order.push(key);}
map[key].push(t);
});
var out=[];order.forEach(function(k){if(map[k].length>1)out.push({key:k,tabs:map[k]});});
return out;
}
function openDuplicateTabsPanel(){
var groups=duplicateTabGroups();
var html='<p class="b-m-note">Find tabs pointing at the same address, jump between them, or keep just one copy.</p>';
if(!groups.length)html+='<div class="b-m-empty">No duplicate tabs found — your workspace is tidy.</div>';
else{
html+='<div class="b-m-list">';
groups.forEach(function(g,gi){
html+='<div class="b-m-item" style="flex-direction:column;align-items:stretch;gap:8px"><div class="b-m-item-main"><strong>'+esc(hostOf(g.key)||g.key)+'</strong><small>'+esc(g.key)+' &middot; '+g.tabs.length+' copies</small></div>';
g.tabs.forEach(function(t,ti){
html+='<div class="b-m-inline" style="justify-content:space-between;border-top:1px solid var(--hair);padding-top:6px"><span class="b-m-note">'+esc(tabTitle(t))+(t.id===state.active?' · active':'')+(t.pinned?' · pinned':'')+'</span><span class="b-m-inline"><button type="button" class="b-m-btn" data-dup-go="'+esc(t.id)+'">Switch</button><button type="button" class="b-m-btn primary" data-dup-keep="'+esc(g.key)+'|'+esc(t.id)+'">Keep only this</button></span></div>';
});
html+='</div>';
});
html+='</div>';
}
openShellModal({eyebrow:'Tabs',title:'Duplicate tab finder',sub:groups.length?groups.length+' duplicate group'+(groups.length===1?'':'s')+' found':'All clear',body:html,wide:true,onMount:function(body){
body.querySelectorAll('[data-dup-go]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-dup-go');closeShellModal();setActive(id);});});
body.querySelectorAll('[data-dup-keep]').forEach(function(b){b.addEventListener('click',function(){
var parts=String(b.getAttribute('data-dup-keep')).split('|');var key=parts[0],keep=parts[1];
var gs=duplicateTabGroups();var remap={};gs.forEach(function(g){remap[g.key]=g.tabs;});
var tabs=remap[key]||[];var closed=0;
tabs.forEach(function(t){if(t.id!==keep&&findTab(t.id)){closeTab(t.id);closed++;}});
closeShellModal();if(PX.toast)PX.toast(closed?'Kept one copy · closed '+closed+' duplicate'+(closed===1?'':'s'):'No duplicates left to close');
});});
}});
}
var NOTES_KEY='px_notes_v1';
function openNotesPanel(){
var val='';try{val=localStorage.getItem(NOTES_KEY)||'';}catch(e){}
var html='<p class="b-m-note">A private scratchpad saved on this device. Notes are never sent anywhere.</p>'+
'<textarea class="b-m-input" id="b-notes-ta" style="width:100%;min-height:260px;resize:vertical;font-family:var(--mono,ui-monospace,monospace);line-height:1.6" placeholder="Write notes, snippets, TODOs…" spellcheck="false">'+esc(val)+'</textarea>'+
'<div class="b-m-inline" style="justify-content:space-between;margin-top:8px"><span class="b-m-note" id="b-notes-count"></span><span class="b-m-inline"><button type="button" class="b-m-btn" id="b-notes-copy">Copy</button><button type="button" class="b-m-btn danger" id="b-notes-clear">Clear</button></span></div>';
openShellModal({eyebrow:'Tools',title:'Notes & scratchpad',sub:'Quick notes saved in this browser.',wide:true,body:html,onMount:function(body){
var ta=body.querySelector('#b-notes-ta'),count=body.querySelector('#b-notes-count');
function updCount(){if(count)count.textContent=String(ta.value.length)+' characters · saved locally';}
function save(){try{localStorage.setItem(NOTES_KEY,ta.value);}catch(e){}updCount();}
ta.addEventListener('input',save);updCount();
var cp=body.querySelector('#b-notes-copy');if(cp)cp.addEventListener('click',function(){if(window.PX&&PX.copyText)PX.copyText(ta.value);else {try{ta.select();document.execCommand('copy');}catch(e){}}if(PX.toast)PX.toast('Notes copied');});
var cl=body.querySelector('#b-notes-clear');if(cl)cl.addEventListener('click',function(){ta.value='';save();if(PX.toast)PX.toast('Scratchpad cleared');});
}});
}
var DL_KEY='px_downloads_v1';
function getDownloads(){var l=bGet(DL_KEY,[]);return Array.isArray(l)?l.filter(function(x){return x&&x.url;}).slice(0,60):[];}
function saveDownloads(l){bSet(DL_KEY,l.slice(0,60));}
function dlKind(it){
var name=String((it&&(it.name||it.url))||'').split('?')[0].split('#')[0];var ext=(name.match(/\.([a-z0-9]{1,6})$/i)||[])[1];ext=ext?ext.toLowerCase():'';
if(/^(zip|rar|7z|tar|gz|bz2|xz)$/.test(ext))return {id:'archive',label:'Archive',icon:'▤',ext:ext};
if(/^(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|md|rtf|epub|csv)$/.test(ext))return {id:'doc',label:'Document',icon:'▤',ext:ext};
if(/^(mp3|wav|flac|ogg|m4a|aac|mp4|mkv|webm|mov|avi|m4v)$/.test(ext))return {id:'media',label:'Media',icon:'▣',ext:ext};
if(/^(png|jpg|jpeg|gif|webp|svg|bmp|ico|avif)$/.test(ext))return {id:'image',label:'Image',icon:'◫',ext:ext};
if(/^(js|mjs|ts|css|html|htm|json|xml|py|rs|go|c|cpp|java|sh|exe|msi|apk|dmg)$/.test(ext))return {id:'code',label:'Code / app',icon:'</>',ext:ext};
return {id:'other',label:'File',icon:'⤓',ext:ext||'file'};
}
function openDownloadManager(){
var html='<p class="b-m-note">Paste a file link to fetch it through the proxy with live progress. You can pause a transfer and resume it later from this list. Files are saved by your browser to its Downloads folder — press Ctrl+J to open the browser downloads page.</p>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-dl-url" placeholder="https://example.com/file.pdf" style="flex:1;min-width:200px" autocomplete="off"><button type="button" class="b-m-btn primary" id="b-dl-go">Download</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Download queue</div><div class="b-m-inline"><select class="b-m-select" id="b-dl-type" style="width:160px"><option value="all">All file types</option><option value="archive">Archives</option><option value="doc">Documents</option><option value="media">Media</option><option value="image">Images</option><option value="code">Code / apps</option><option value="other">Other</option></select><span class="b-m-note" id="b-dl-count"></span></div><div class="b-m-list" id="b-dl-list"></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn danger" id="b-dl-clear">Clear finished</button><span class="b-m-note">Tip: use Ctrl+J anytime to open your browser downloads folder.</span></div>';
openShellModal({eyebrow:'Files',title:'Download manager',sub:'Proxy downloads with progress, pause/resume and file-type filters.',wide:true,body:html,onMount:function(body){
var list=body.querySelector('#b-dl-list'),inp=body.querySelector('#b-dl-url');
var typeSel=body.querySelector('#b-dl-type'),countEl=body.querySelector('#b-dl-count');
var tasks={};
function upd(url,patch){var l=getDownloads();for(var i=0;i<l.length;i++)if(l[i].url===url){Object.assign(l[i],patch);break;}saveDownloads(l);}
function paint(){
var allItems=getDownloads();
var filter=typeSel?typeSel.value:'all';
var items=filter==='all'?allItems:allItems.filter(function(it){return dlKind(it).id===filter;});
if(countEl)countEl.textContent=allItems.length+' item'+(allItems.length===1?'':'s')+(filter==='all'?'':' · '+items.length+' shown');
if(!items.length){list.innerHTML='<div class="b-m-empty">'+(allItems.length?'No downloads match this file type.':'No downloads yet. Paste a file URL above to start one.')+'</div>';return;}
list.innerHTML=items.map(function(it){
var st=it.status||'queued';var pct=Math.max(0,Math.min(100,Number(it.progress)||0));var kind=dlKind(it);
var sub=(hostOf(it.url)||'')+' · '+kind.label+(kind.ext&&kind.ext!=='file'?' .'+esc(kind.ext):'')+' · '+esc(String(st))+(it.size?' · '+Math.round(it.size/1024)+' KB':'')+(it.error?' · '+esc(it.error):'');
var bar=st==='downloading'?'<div style="height:3px;border-radius:99px;background:rgba(160,180,255,.16);overflow:hidden;margin-top:5px"><div style="height:100%;width:'+(pct||18)+'%;background:linear-gradient(90deg,var(--accent),var(--accent-2));transition:width .2s"></div></div>':'';
var act='';
if(st==='downloading')act='<button type="button" class="b-m-btn" data-dl-pause="'+esc(it.url)+'">Pause</button>';
else if(st==='paused'||st==='error'||st==='queued')act='<button type="button" class="b-m-btn primary" data-dl-run="'+esc(it.url)+'">'+(st==='paused'?'Resume':'Retry')+'</button>';
else if(st==='done')act='<a class="b-m-btn" href="'+esc(it.blobUrl||('#/'))+'" download>Saved</a>';
return '<div class="b-m-item" style="flex-direction:column;align-items:stretch"><div style="display:flex;align-items:center;gap:8px"><span class="b-m-ic plain">'+esc(kind.icon)+'</span><div class="b-m-item-main"><strong>'+esc(it.name||hostOf(it.url)||it.url)+'</strong><small>'+sub+'</small>'+bar+'</div>'+act+'<button type="button" class="b-m-btn danger" data-dl-rm="'+esc(it.url)+'">×</button></div></div>';
}).join('');
list.querySelectorAll('[data-dl-pause]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-dl-pause');if(tasks[u]){upd(u,{status:'paused'});try{tasks[u].ctrl.abort();}catch(e){}delete tasks[u];}paint();});});
list.querySelectorAll('[data-dl-run]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-dl-run');var it=getDownloads().find(function(x){return x.url===u;});if(it)startTask(it);});});
list.querySelectorAll('[data-dl-rm]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-dl-rm');if(tasks[u]){try{tasks[u].ctrl.abort();}catch(e){}delete tasks[u];}saveDownloads(getDownloads().filter(function(x){return x.url!==u;}));paint();});});
}
function startTask(item){
if(tasks[item.url])return;
var ctrl=null;try{ctrl=new AbortController();}catch(e){}
tasks[item.url]={ctrl:ctrl};
upd(item.url,{status:'downloading',progress:0,error:''});paint();
var lastPaint=0;
fetch('/download?url='+encodeURIComponent(item.url),{signal:ctrl?ctrl.signal:undefined}).then(function(resp){
if(!resp.ok)throw new Error('HTTP '+resp.status);
var total=Number(resp.headers.get('content-length'))||0;
if(!resp.body||!resp.body.getReader)return resp.blob();
var reader=resp.body.getReader(),chunks=[],loaded=0;
function pump(){
return reader.read().then(function(r){
if(r.done)return new Blob(chunks,{type:resp.headers.get('content-type')||'application/octet-stream'});
chunks.push(r.value);loaded+=r.value.byteLength;
var pct=total?Math.min(99,Math.round(loaded/total*100)):10;
if(Date.now()-lastPaint>120||pct>=99){lastPaint=Date.now();upd(item.url,{progress:pct,loaded:loaded,total:total,size:loaded});var row=list.querySelector('[data-dl-pause="'+item.url+'"]');if(row){paint();}}
return pump();
});
}
return pump();
}).then(function(blob){
delete tasks[item.url];
upd(item.url,{status:'done',progress:100,size:blob.size});
try{
var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=item.name||'download';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},6000);
}catch(e){}
paint();if(PX.toast)PX.toast('Download complete: '+(item.name||hostOf(item.url)));
}).catch(function(err){
delete tasks[item.url];
if(err&&err.name==='AbortError'){paint();return;}
upd(item.url,{status:'error',error:String(err&&err.message||'failed')});paint();
});
}
if(typeSel)typeSel.addEventListener('change',paint);
function start(url,title){
var norm='';if(looksUrl(url))norm=normalizeUrl(url);if(!norm)return false;
var name=title||'';if(!name){try{name=decodeURIComponent(new URL(norm).pathname.split('/').pop()||'');}catch(e){}}
var l=getDownloads();var existing=l.find(function(x){return x.url===norm;});
if(!existing){l.unshift({url:norm,name:name||hostOf(norm)||norm,at:Date.now(),status:'queued',progress:0});saveDownloads(l);existing=l[0];}
startTask(existing);paint();return true;
}
paint();
var go=body.querySelector('#b-dl-go');if(go)go.addEventListener('click',function(){var v=trim(inp.value);if(!v){if(PX.toast)PX.toast('Paste a file URL first');return;}if(!start(v)){if(PX.toast)PX.toast('That URL is not valid',{error:true});return;}inp.value='';});
if(inp)inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(go)go.click();}});
var cl=body.querySelector('#b-dl-clear');if(cl)cl.addEventListener('click',function(){Object.keys(tasks).forEach(function(u){try{tasks[u].ctrl.abort();}catch(e){}});tasks={};saveDownloads([]);paint();if(PX.toast)PX.toast('Download queue cleared');});
}});
}
var HEADERS_KEY='px_custom_headers_v1';
function getCustomHeaders(){var o=bGet(HEADERS_KEY,{});if(!o||typeof o!=='object'||Array.isArray(o))return {};var out={};Object.keys(o).forEach(function(k){var v=String(o[k]==null?'':o[k]).trim();if(k&&v)out[k]=v;});return out;}
function applyCustomHeadersCookie(){
var h=getCustomHeaders();var json={};var keys=Object.keys(h);
keys.forEach(function(k){json[k]=h[k];});
try{
if(!keys.length){document.cookie='__px_chdr=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';return;}
var b64=btoa(unescape(encodeURIComponent(JSON.stringify(json))));
document.cookie='__px_chdr='+encodeURIComponent(b64)+'; path=/; max-age=31536000; SameSite=Lax';
}catch(e){}
}
function openHeadersPanel(){
var html='<p class="b-m-note">Extra HTTP headers sent to proxied websites. Useful for custom auth, language or debugging. Restricted headers like Host, Cookie and Content-Length are ignored. Reload a proxied page after changing these.</p>'+
'<div class="b-m-section"><div class="b-m-title">Active headers</div><div class="b-m-list" id="b-hdr-list"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Add header</div><div class="b-m-inline"><input class="b-m-input" id="b-hdr-name" placeholder="Header name (e.g. X-Debug)" style="max-width:190px"><input class="b-m-input" id="b-hdr-val" placeholder="Value" style="flex:1;min-width:170px"><button type="button" class="b-m-btn primary" id="b-hdr-add">Add header</button></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn" id="b-hdr-reload">Save &amp; reload page</button><button type="button" class="b-m-btn danger" id="b-hdr-clear">Remove all headers</button></div>';
openShellModal({eyebrow:'Network',title:'Custom request headers',sub:'Extra headers for proxied requests.',wide:true,body:html,onMount:function(body){
var list=body.querySelector('#b-hdr-list');
function paint(){
var h=getCustomHeaders();var keys=Object.keys(h);
if(!keys.length){list.innerHTML='<div class="b-m-empty">No custom headers set. Proxied pages use standard browser headers.</div>';return;}
list.innerHTML=keys.map(function(k){return '<div class="b-m-item"><span class="b-m-ic plain">⇄</span><div class="b-m-item-main"><strong>'+esc(k)+'</strong><small>'+esc(String(h[k]).slice(0,120))+'</small></div><button type="button" class="b-m-btn danger" data-hdr-rm="'+esc(k)+'">×</button></div>';}).join('');
list.querySelectorAll('[data-hdr-rm]').forEach(function(b){b.addEventListener('click',function(){var o=getCustomHeaders();delete o[b.getAttribute('data-hdr-rm')];bSet(HEADERS_KEY,o);applyCustomHeadersCookie();paint();if(PX.toast)PX.toast('Header removed');});});
}
paint();
var add=body.querySelector('#b-hdr-add');if(add)add.addEventListener('click',function(){
var name=trim(body.querySelector('#b-hdr-name').value),val=trim(body.querySelector('#b-hdr-val').value);
if(!name||!val){if(PX.toast)PX.toast('Enter both a header name and value',{error:true});return;}
if(!/^[A-Za-z0-9!#$%&'*+.^_\x60|~-]+$/.test(name)){if(PX.toast)PX.toast('That header name has invalid characters',{error:true});return;}
if(/^(host|cookie|content-length|connection|transfer-encoding|upgrade|set-cookie)$/i.test(name)){if(PX.toast)PX.toast(name+' cannot be overridden for safety',{error:true});return;}
var o=getCustomHeaders();o[name]=val.slice(0,2000);bSet(HEADERS_KEY,o);applyCustomHeadersCookie();
body.querySelector('#b-hdr-name').value='';body.querySelector('#b-hdr-val').value='';paint();if(PX.toast)PX.toast('Header added — reload a page to apply');
});
var re=body.querySelector('#b-hdr-reload');if(re)re.addEventListener('click',function(){applyCustomHeadersCookie();closeShellModal();reloadActiveTab();if(PX.toast)PX.toast('Reloading with custom headers');});
var cl=body.querySelector('#b-hdr-clear');if(cl)cl.addEventListener('click',function(){bSet(HEADERS_KEY,{});applyCustomHeadersCookie();paint();if(PX.toast)PX.toast('Custom headers removed');});
}});
}
function openSpeedTestPanel(){
var html='<p class="b-m-note">Compare the round-trip to the Cynthia proxy edge and to a direct external endpoint from this browser. Lower is faster; direct also reveals your IP.</p>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-speed-run">Run speed test</button><button type="button" class="b-m-btn" id="b-speed-routes">Per-route speed test</button><span class="b-m-note" id="b-speed-egress">Egress IP: checking…</span></div>'+
'<div class="b-m-section"><div class="b-m-title">Results</div><div class="b-m-list" id="b-speed-out"><div class="b-m-empty">Press Run speed test to measure latency.</div></div></div>';
openShellModal({eyebrow:'Network',title:'Proxy speed test',sub:'Latency test for proxied vs direct requests.',wide:true,body:html,onMount:function(body){
var out=body.querySelector('#b-speed-out'),eg=body.querySelector('#b-speed-egress');
function pingProxy(){
var times=[];var chain=Promise.resolve();
[0,1,2].forEach(function(i){chain=chain.then(function(){var t0=performance.now();return fetch('/api/egress?routeping='+Date.now()+'-'+i,{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){times.push(Math.round(performance.now()-t0));if(i===0&&d&&d.ip&&eg)eg.textContent='Egress IP: '+d.ip;return d;});});});
return chain.then(function(){return times;});
}
function pingDirect(){
return new Promise(function(resolve){
var t0=performance.now();var done=false;var timer=setTimeout(function(){if(!done){done=true;resolve(null);}},4500);
fetch('https://api.ipify.org?format=json',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){if(done)return;done=true;clearTimeout(timer);resolve({ms:Math.round(performance.now()-t0),ip:d&&d.ip||''});}).catch(function(){if(done)return;done=true;clearTimeout(timer);resolve(null);});
});
}
function run(){
var btn=body.querySelector('#b-speed-run');if(btn)btn.disabled=true;
out.innerHTML='<div class="b-m-empty">Testing proxy edge and direct connection…</div>';
Promise.all([pingProxy().catch(function(){return [];}),pingDirect()]).then(function(res){
var proxy=res[0]||[],direct=res[1];
var h='';
if(proxy.length){var min=Math.min.apply(null,proxy),avg=Math.round(proxy.reduce(function(a,b){return a+b;},0)/proxy.length);h+='<div class="b-m-item"><span class="b-m-ic plain">⚡</span><div class="b-m-item-main"><strong>Proxy edge · '+min+' ms best</strong><small>3 samples: '+proxy.join(' ms, ')+' ms · average '+avg+' ms</small></div><span class="b-m-pill ok">fast</span></div>';}
else h+='<div class="b-m-empty">Could not reach the proxy edge.</div>';
if(direct)h+='<div class="b-m-item"><span class="b-m-ic plain">↗</span><div class="b-m-item-main"><strong>Direct connection · '+direct.ms+' ms</strong><small>External endpoint'+(direct.ip?' · your IP '+direct.ip:'')+'</small></div><span class="b-m-pill">direct</span></div>';
else h+='<div class="b-m-item"><span class="b-m-ic plain">↗</span><div class="b-m-item-main"><strong>Direct connection unavailable</strong><small>The direct endpoint timed out or was blocked by the browser.</small></div></div>';
out.innerHTML=h;if(btn)btn.disabled=false;
});
}
var btn=body.querySelector('#b-speed-run');if(btn)btn.addEventListener('click',run);
var rb=body.querySelector('#b-speed-routes');if(rb)rb.addEventListener('click',function(){closeShellModal();setTimeout(openRouteSpeedTestPanel,30);});
run();
}});
}
function openCompatibilityReport(){
var tab=activeTab();if(!tab||!tab.url){if(PX.toast)PX.toast('Open a page to run a compatibility report');return;}
var stats=collectFrameStats(tab);var doc=null;try{doc=tab.iframe.contentDocument||null;}catch(e){}
var title='',textLen=0,scripts=0,images=0,frames=0,links=0,bodyText='';
try{if(doc){title=doc.title||'';bodyText=doc.body?String(doc.body.innerText||''):'';textLen=bodyText.length;scripts=doc.scripts?doc.scripts.length:0;images=doc.images?doc.images.length:0;frames=doc.querySelectorAll('iframe,frame').length;links=doc.links?doc.links.length:0;}}catch(e){}
var target=targetUrl(tab.url)||'';var internal=isInternal(tab.url);
var issues=[];
if(!doc)issues.push('The tab frame could not be inspected (cross-origin or not loaded yet).');
if(tab.lazy)issues.push('This tab is hibernating; activate it to load its content.');
if(stats.frames>1)issues.push('Nested frames detected ('+stats.frames+' frames) — some embedded players may need site rules adjusted.');
if(stats.blocked>0)issues.push(stats.blocked+' tracker request'+(stats.blocked===1?'':'s')+' blocked on this page.');
if(!target&&!internal)issues.push('No proxy target could be resolved for this tab.');
if(doc&&/content is blocked|refused to connect|cannot be loaded|blocked by/i.test((title+' '+bodyText).slice(0,3000)))issues.push('The page text mentions a blocked or refused connection. Try reloading, or open in Reader mode.');
if(doc&&textLen<80&&!internal)issues.push('Very little readable text was extracted — the page may be a canvas app or still loading.');
var html='<div class="b-m-grid"><div class="b-m-row"><div class="b-m-row-tx"><strong>'+esc(tabTitle(tab))+'</strong><small>'+esc(displayUrl(tab.url))+'</small></div></div><div class="b-m-row"><div class="b-m-row-tx"><strong>'+(target?'Proxied':'Internal')+'</strong><small>'+esc(target||tab.url)+'</small></div></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Page health</div><div class="b-m-kv"><span>Frame loaded</span><strong>'+(doc?'Yes':'No / inaccessible')+'</strong><span>Title</span><strong>'+esc(title||'—')+'</strong><span>Readable text</span><strong>'+textLen.toLocaleString()+' chars</strong><span>Scripts</span><strong>'+scripts+'</strong><span>Images</span><strong>'+images+'</strong><span>Nested frames</span><strong>'+frames+'</strong><span>Links</span><strong>'+links+'</strong><span>Trackers blocked</span><strong>'+stats.blocked+'</strong></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Findings · '+issues.length+'</div>'+(issues.length?'<div class="b-m-list">'+issues.map(function(x){return '<div class="b-m-item"><span class="b-m-ic plain">!</span><div class="b-m-item-main"><strong>'+esc(x)+'</strong></div></div>';}).join('')+'</div>':'<div class="b-m-empty">No compatibility issues detected. Scripts, frames and text look healthy.</div>')+'</div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-compat-reload">Reload page</button>'+(target?'<button type="button" class="b-m-btn" id="b-compat-reader">Open in Reader</button><button type="button" class="b-m-btn" id="b-compat-text">Open text-only</button>':'')+'<button type="button" class="b-m-btn" id="b-compat-rules">Site rules</button><button type="button" class="b-m-btn" id="b-compat-inspect">Inspect</button></div>';
openShellModal({eyebrow:'Diagnostics',title:'Site compatibility report',sub:'Frame, script and embed health for the active tab.',wide:true,body:html,onMount:function(body){
var re=body.querySelector('#b-compat-reload');if(re)re.addEventListener('click',function(){closeShellModal();reloadActiveTab();});
var rd=body.querySelector('#b-compat-reader');if(rd)rd.addEventListener('click',function(){closeShellModal();navigateActive('/read/'+target);});
var tx=body.querySelector('#b-compat-text');if(tx)tx.addEventListener('click',function(){closeShellModal();navigateActive('/text/'+target);});
var ru=body.querySelector('#b-compat-rules');if(ru)ru.addEventListener('click',openSiteRulesPanel);
var ins=body.querySelector('#b-compat-inspect');if(ins)ins.addEventListener('click',openInspectPanel);
}});
}
function clearSelectedBrowsingData(opts){
var done=[];
if(opts.history){bSet(PAGE_INDEX_KEY,[]);try{if(window.PX&&PX.clearHistory)PX.clearHistory();}catch(e){}done.push('history');}
if(opts.cookies){var n=0;try{String(document.cookie||'').split(';').forEach(function(part){var eq=part.indexOf('=');if(eq<0)return;var nm=part.slice(0,eq).trim();if(nm.indexOf('__p_')===0||nm.indexOf('px_rules_')===0||nm==='__px_chdr'){document.cookie=nm+'=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';n++;}});}catch(e){}done.push(n+' cookies');}
if(opts.cache){try{if(window.caches&&caches.keys)caches.keys().then(function(keys){keys.forEach(function(k){caches.delete(k);});});}catch(e){}done.push('cache');}
if(opts.rules){try{localStorage.removeItem('px_site_rules_v1');}catch(e){}done.push('site rules');}
if(opts.offline){try{localStorage.removeItem('px_offline');}catch(e){}try{if(window.caches&&caches.keys)caches.keys().then(function(keys){keys.forEach(function(k){if(k.indexOf('proxy-offline')>=0)caches.delete(k);});});}catch(e){}done.push('offline reading');}
if(opts.notes){try{localStorage.removeItem(NOTES_KEY);localStorage.removeItem(DL_KEY);localStorage.removeItem(HEADERS_KEY);localStorage.removeItem('px_custom_engines_v1');}catch(e){}done.push('notes, downloads, headers & custom engines');}
if(opts.closeTabs){applyCustomHeadersCookie();var ids=state.tabs.map(function(t){return t.id;});ids.forEach(function(id){if(findTab(id))closeTab(id);});done.push('tabs');}
return done;
}
function openClearDataPanel(){
var rows=[['history','History & page index','Search queries and visited pages'],['cookies','Proxied cookies & rules cookies','Sign-ins stored for proxied sites'],['cache','Cache storage','Offline caches and cached shell assets'],['offline','Offline reading snapshots','Saved offline pages'],['rules','Per-site rules','JS, images, tracker toggles for sites'],['notes','Notes, downloads, headers & custom engines','Local tool data'],['closeTabs','Open tabs','Close every tab and return to a clean workspace']];
var html='<p class="b-m-note">Pick what to clear, then wipe it in one tap. Theme, accent and browser settings stay.</p><div class="b-m-list">';
rows.forEach(function(r){html+='<div class="b-m-item"><span class="b-m-ic plain">♻</span><div class="b-m-item-main"><strong>'+esc(r[1])+'</strong><small>'+esc(r[2])+'</small></div><input type="checkbox" class="b-m-check" data-clear-opt="'+r[0]+'" checked style="width:18px;height:18px;accent-color:var(--accent)"></div>';});
html+='</div><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-clear-run">Clear selected data</button><button type="button" class="b-m-btn" id="b-clear-all">Clear everything now</button></div>';
openShellModal({eyebrow:'Privacy',title:'Clear browsing data',sub:'One-tap cleanup for history, cookies, cache and site data.',wide:true,body:html,onMount:function(body){
function collect(){
var o={};body.querySelectorAll('[data-clear-opt]').forEach(function(c){o[c.getAttribute('data-clear-opt')]=c.checked;});return o;
}
var run=body.querySelector('#b-clear-run');if(run)run.addEventListener('click',function(){var done=clearSelectedBrowsingData(collect());closeShellModal();if(PX.toast)PX.toast('Cleared: '+(done.join(', ')||'nothing selected'));});
var all=body.querySelector('#b-clear-all');if(all)all.addEventListener('click',function(){var done=clearSelectedBrowsingData({history:true,cookies:true,cache:true,offline:true,rules:true,notes:true});closeShellModal();if(PX.toast)PX.toast('One-tap cleanup done — cleared '+(done.join(', ')));});
}});
}
function runPrivateAutoClear(){
var mins=Number(bGet('px_private_auto_min_v1',0))||0;if(mins<=0)return;
var priv=[];state.tabs.forEach(function(t){if(t.incognito)priv.push(t);});if(!priv.length)return;
var now=Date.now();var activePrivate=false,recent=false;
priv.forEach(function(t){if(t.id===state.active)activePrivate=true;if(now-(t.lastActive||0)<mins*60000)recent=true;});
if(activePrivate||recent)return;
var ids=priv.map(function(t){return t.id;});
ids.forEach(function(id){if(findTab(id))closeTab(id);});
try{endPrivateSessionIfUnused();}catch(e){}
if(PX.toast)PX.toast('Private tabs auto-cleared after '+mins+' min');
}
setInterval(runPrivateAutoClear,30000);
var SHORTCUT_DEFS=[
{id:'palette',group:'Browser',label:'Command palette',def:'Ctrl+K'},
{id:'find',group:'Page',label:'Find in page',def:'Ctrl+F'},
{id:'find-next',group:'Page',label:'Next find match',def:'Ctrl+G'},
{id:'focus',group:'Page',label:'Focus mode',def:'Ctrl+Shift+F'},
{id:'zoom-in',group:'Page',label:'Zoom in',def:'Ctrl+='},
{id:'zoom-out',group:'Page',label:'Zoom out',def:'Ctrl+-'},
{id:'zoom-reset',group:'Page',label:'Reset zoom',def:'Ctrl+0'},
{id:'newtab',group:'Tabs',label:'New tab',def:'Ctrl+T'},
{id:'closetab',group:'Tabs',label:'Close tab',def:'Ctrl+W'},
{id:'reopen',group:'Tabs',label:'Reopen closed tab',def:'Ctrl+Shift+T'},
{id:'private',group:'Tabs',label:'New private tab',def:'Ctrl+Shift+N'},
{id:'overview',group:'Tabs',label:'Tab overview',def:'Ctrl+Shift+A'},
{id:'split',group:'Tabs',label:'Toggle split view',def:'Ctrl+Shift+S'},
{id:'sidebar',group:'View',label:'Toggle vertical tabs',def:'Ctrl+Shift+B'},
{id:'history',group:'Tools',label:'History & timeline',def:'Ctrl+H'},
{id:'bookmarks',group:'Tools',label:'Bookmarks & folders',def:'Ctrl+Shift+O'},
{id:'notifications',group:'Tools',label:'Notification center',def:''},
{id:'translate',group:'Tools',label:'Translate page',def:''},
{id:'screenshot',group:'Tools',label:'Screenshot editor',def:''},
{id:'game',group:'Tools',label:'Game mode',def:'Ctrl+Shift+G'},
{id:'pip',group:'Tools',label:'Float video (PiP)',def:''},
{id:'tools',group:'Tools',label:'Power tools hub',def:''}
];
function shortcutOverrides(){var o=bGet('px_shortcuts_v1',{});return o&&typeof o==='object'?o:{};}
function getShortcuts(){var out={};SHORTCUT_DEFS.forEach(function(d){out[d.id]=d.def||'';});var o=shortcutOverrides();Object.keys(o).forEach(function(k){if(out[k]!==undefined)out[k]=String(o[k]||'');});return out;}
function normalizeComboKey(key){
key=String(key||'');if(key===' '||key==='Spacebar')return 'Space';
if(key==='+'||key==='=')return '=';
if(key==='_'||key==='-')return '-';
if(key.length===1)return key.toUpperCase();
return key;
}
function comboFromEvent(e){
var parts=[];if(e.ctrlKey||e.metaKey)parts.push('Ctrl');if(e.altKey)parts.push('Alt');if(e.shiftKey)parts.push('Shift');
var k=normalizeComboKey(e.key);
if(['Control','Meta','Alt','Shift'].indexOf(k)>=0)return '';
parts.push(k);return parts.join('+');
}
function normalizeComboString(s){
s=String(s||'').trim();if(!s)return '';
var parts=s.split('+');var mods=[],key='';
parts.forEach(function(p,i){var low=p.toLowerCase();if(low==='ctrl'||low==='cmd'||low==='meta'||low==='⌘')mods.push('Ctrl');else if(low==='alt'||low==='option')mods.push('Alt');else if(low==='shift')mods.push('Shift');else key=p;});
if(!key)return '';
var order=['Ctrl','Alt','Shift'];var out=[];order.forEach(function(m){if(mods.indexOf(m)>=0)out.push(m);});out.push(normalizeComboKey(key));return out.join('+');
}
function matchShortcut(e,id){
var map=getShortcuts();var combo=map[id];if(!combo)return false;
var ev=comboFromEvent(e);if(!ev)return false;
return normalizeComboString(combo)===ev;
}
function runShortcut(id){
var tab=activeTab();var target=tab?targetUrl(tab.url):'';
if(id==='palette'){if(PX.openPalette)PX.openPalette();return;}
if(id==='find'){openFind();return;}
if(id==='find-next'){findStep(1);return;}
if(id==='focus'){toggleFocus();return;}
if(id==='zoom-in'){zoomStep(0.1);return;}
if(id==='zoom-out'){zoomStep(-0.1);return;}
if(id==='zoom-reset'){zoomReset();return;}
if(id==='newtab'){makeTab();return;}
if(id==='closetab'){closeActive();return;}
if(id==='reopen'){reopenClosed();return;}
if(id==='private'){newPrivateTab();return;}
if(id==='overview'){openOverview();return;}
if(id==='split'){splitToggle();return;}
if(id==='sidebar'){toggleSidebar();return;}
if(id==='history'){openHistoryPanel();return;}
if(id==='bookmarks'){openBookmarksManager();return;}
if(id==='notifications'){openNotifCenter();return;}
if(id==='translate'){openTranslatePanel();return;}
if(id==='screenshot'){if(target)openScreenshotEditor(tab,target);return;}
if(id==='game'){toggleGameMode();return;}
if(id==='pip'){openPip();return;}
if(id==='tools'){openToolsHub();return;}
}
var TOOL_GRID=[
['history','◷','History & timeline','Full-text page index, timeline & reopen'],
['bookmarks','★','Bookmarks & folders','Bookmarks bar, folders, import & export'],
['reading','☰','Reading list & offline','Queue and saved offline snapshots'],
['translate','文','Translate page','Translate visible text in place'],
['screenshot','▣','Screenshot editor','Crop, blur, annotate, copy or save'],
['share','⇄','Share & QR','Short link, QR code and tab list'],
['routes','⇄','Proxy routes · 3D Earth','20 Render routes, Worker, Pages, custom'],
['rules','⚙','Site rules','Per-site JS, images, autoplay, trackers'],
['privacy','🛡','Privacy dashboard','Blocked trackers and allowlist'],
['storage','🍪','Cookies & storage','Inspect, clear, export or import data'],
['inspect','⌕','Proxy inspect mode','Rewritten frames, resources & failures'],
['userscripts','JS','Userscripts & snippets','Custom fixes for matching sites'],
['game','🎮','Game mode','Fullscreen, touch controls & gamepad'],
['pip','▣','Float video','Picture-in-picture across tabs'],
['performance','⚡','Tab hibernation','Sleep inactive tabs to save memory'],
['theme','🎨','Theme editor','Accent, schedule & shell background'],
['dashboard','⊞','Dashboard customize','Widgets, background & shortcuts'],
['shortcuts','⌨','Shortcut editor','Remap keyboard shortcuts'],
['notifications','🔔','Notification center','History, clear & Do Not Disturb'],
['workspaces','▤','Workspaces','Save and restore tab groups'],
['tabsearch','⌕','Quick tab switcher','Jump to any open tab with search'],
['duplicates','⧉','Duplicate tab finder','Find and merge repeated tabs'],
['engines','⌕','Search engines','Custom engine builder and default picker'],
['notes','✎','Notes & scratchpad','Quick notes saved on this device'],
['downloads','⤓','Download manager','Proxy downloads and recent files'],
['headers','⇄','Custom request headers','Extra headers for proxied requests'],
['speed','⚡','Proxy speed test','Measure proxy vs direct latency'],
['compat','✓','Compatibility report','Frame, script and embed health'],
['clear','♻','Clear browsing data','One-tap history, cookies, cache & rules'],
['compare','⇄','Compare engines','Race two search engines side by side'],
['overview','▦','Tab overview','All open tabs at a glance'],
['split','◫','Split view','Two tabs side by side'],
['private','◐','New private tab','Isolated cookies and history'],
['offline','⤓','Save page offline','Keep a readable snapshot'],
['profiles','◫','Browser profiles','Separate work, school and personal spaces'],
['tour','?','Quick tour','Guided walkthrough of Cynthia Browser'],
['smart-route','⚡','Smart Route','Auto-pick the fastest healthy proxy route'],
['site-routes','⇄','Per-site route rules','Choose a proxy region for each website'],
['traffic','▥','Live traffic graph','Recent route activity, latency and failures'],
['kill-switch','■','Proxy kill switch','Block all proxied traffic instantly'],
['request-log','◷','Request history log','Searchable log of proxied requests'],
['region-presets','◎','Region presets','One-click route bundles'],
['bangs','!','Search bangs','!yt, !gh, !wiki and custom bangs'],
['tab-timeline','◷','Tab timeline','Opened, visited and closed tabs in order'],
['rewind','↺','Session rewind','Restore tabs from 5, 15 or 30 minutes ago'],
['autogroups','▤','Auto-group tabs','Group tabs by site and topic'],
['ws-share','⇪','Workspace share codes','Share tab sets with a code or link'],
['link-previews','👁','Hover link previews','Preview links before clicking'],
['widget-dock','⊞','Sidebar widget dock','Live widgets under vertical tabs'],
['vtab-previews','▤','Vertical tab previews','Rich hover previews in the sidebar'],
['gestures','↝','Mouse gestures','Right-drag navigation shortcuts'],
['vim','⌨','Vim-style navigation','Single-key scrolling and tab control'],
['theme-studio','🎨','Theme Studio 2.0','Custom CSS plus theme import/export'],
['soundscapes','♪','Focus soundscapes','Generated rain, waves, noise and pads'],
['highlights','✎','Highlights & annotations','Mark passages and attach notes'],
['reader2','▤','Reader 2.0 studio','Typography, text-to-speech and saved progress'],
['page-actions','✧','Page actions','Explain, summarize, rewrite or translate'],
['consent','🍪','Consent banner cleaner','Auto-hide cookie walls and consent pop-ups'],
['blocklist','🚫','Tracker blocklist editor','Add your own blocked domains'],
['fullshot','⤢','Full-page screenshot','Capture the whole scrolling page'],
['media-player','▣','Media mini-player','Floating audio and video controls']
];
function openTool(id){
if(id==='history')return openHistoryPanel();
if(id==='bookmarks')return openBookmarksManager();
if(id==='reading')return openReadingPanel();
if(id==='translate')return openTranslatePanel();
if(id==='screenshot'){var t=activeTab();var tg=t?targetUrl(t.url):'';if(!tg){if(PX.toast)PX.toast('Open a page to screenshot');return;}return openScreenshotEditor(t,tg);}
if(id==='share'){var t2=activeTab();var tg2=t2?targetUrl(t2.url):'';if(!tg2){if(PX.toast)PX.toast('Open a page to share');return;}return openShareModal(t2,tg2);}
if(id==='routes')return openRoutesPanel();
if(id==='rules')return openSiteRulesPanel();
if(id==='privacy')return openPrivacyPanel();
if(id==='storage')return openStoragePanel();
if(id==='inspect')return openInspectPanel();
if(id==='userscripts')return openUserscriptsPanel();
if(id==='game')return openGameModePanel();
if(id==='pip')return openPip();
if(id==='performance')return openPerformancePanel();
if(id==='theme')return openThemeEditor();
if(id==='dashboard')return openDashboardCustomize();
if(id==='shortcuts')return openKeys();
if(id==='notifications')return openNotifCenter();
if(id==='workspaces')return openWorkspacesPanel();
if(id==='overview')return openOverview();
if(id==='split')return splitToggle();
if(id==='private')return newPrivateTab();
if(id==='tabsearch')return openTabSearchPanel();
if(id==='duplicates')return openDuplicateTabsPanel();
if(id==='engines')return openSearchEnginesPanel();
if(id==='notes')return openNotesPanel();
if(id==='downloads')return openDownloadManager();
if(id==='headers')return openHeadersPanel();
if(id==='speed')return openSpeedTestPanel();
if(id==='compat')return openCompatibilityReport();
if(id==='clear')return openClearDataPanel();
if(id==='compare'){closeShellModal();return navigateActive('/compare');}
if(id==='offline'){var t3=activeTab();var tg3=t3?targetUrl(t3.url):'';if(!tg3||!window.PX||!PX.saveOffline){if(PX.toast)PX.toast('Open a page to save offline');return;}return PX.saveOffline(tg3,tabTitle(t3));}
if(id==='profiles')return openProfilesPanel();
if(id==='tour')return openTour();
if(typeof v7OpenTool==='function'&&v7OpenTool(id))return;
}
function openToolsHub(){
var html='<div class="b-m-grid" id="b-tools-grid">'+TOOL_GRID.map(function(t){return '<button type="button" class="b-m-item" data-tool="'+t[0]+'" style="text-align:left;cursor:pointer"><span class="b-m-ic plain">'+t[1]+'</span><span class="b-m-item-main"><strong>'+esc(t[2])+'</strong><small>'+esc(t[3])+'</small></span></button>';}).join('')+'</div>';
openShellModal({eyebrow:'Power tools',title:'Browser tools',sub:'Every Cynthia Browser power feature in one place.',wide:true,body:html,onMount:function(body){
body.querySelectorAll('[data-tool]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-tool');closeShellModal();setTimeout(function(){openTool(id);},30);});});
}});
}
if(window.PX){
PX.shellCommands=function(q){
q=String(q||'').toLowerCase();
var all=[];
function add(label,hint,icon,group,run){all.push({label:label,hint:hint,icon:icon,group:group||'Browser',run:function(){closePaletteIfOpen();run();}});}
function closePaletteIfOpen(){try{if(window.PX&&PX.closePalette)PX.closePalette();}catch(e){}}
state.tabs.slice(0,30).forEach(function(t){var title=tabTitle(t);add('Switch to tab: '+title,displayUrl(t.url)||'New tab','▭','Open tabs',function(){setActive(t.id);});});
add('Power tools hub','all browser tools','⚙','Browser',openToolsHub);
add('New tab','open a fresh start page','＋','Tabs',makeTab);
add('Tab overview','see every open tab','▦','Tabs',openOverview);
add('Toggle split view','two tabs side by side','◫','Tabs',splitToggle);
add('Toggle vertical tabs','sidebar tab list','☰','View',toggleSidebar);
add('New private tab','isolated cookies','◐','Tabs',newPrivateTab);
add('Save workspace','keep these tabs for later','▤','Tabs',saveCurrentSession);
add('Workspaces','restore saved workspaces','▤','Tabs',openWorkspacesPanel);
add('Browser profiles','separate work and personal spaces','◫','Tabs',openProfilesPanel);
add('Quick tour','guided walkthrough','?','Help',openTour);
add('History & timeline','full-text page history','◷','Tools',openHistoryPanel);
add('Bookmarks & folders','manage bookmarks','★','Tools',openBookmarksManager);
add('Reading list & offline','queue and snapshots','☰','Tools',openReadingPanel);
add('Save current page offline','readable snapshot','⤓','Tools',function(){openTool('offline');});
add('Translate page','in-place translation','文','Tools',openTranslatePanel);
add('Screenshot editor','crop, blur, annotate','▣','Tools',function(){openTool('screenshot');});
add('Share & QR','short link and QR code','⇄','Tools',function(){openTool('share');});
add('Proxy route switcher','3D Earth, Render regions, Worker, Pages, custom','⇄','Connection',openRoutesPanel);
add('Site rules','per-site JS, images, trackers','⚙','Privacy',openSiteRulesPanel);
add('Privacy dashboard','blocked trackers per page','🛡','Privacy',openPrivacyPanel);
add('Cookies & storage','inspect, clear, export, import','🍪','Privacy',openStoragePanel);
add('Proxy inspect mode','frames, resources, requests','⌕','Debug',openInspectPanel);
add('Userscripts & snippets','custom fixes for sites','JS','Tools',openUserscriptsPanel);
add('Game mode','fullscreen, touch controls, gamepad','🎮','Gaming',openGameModePanel);
add('Float video (PiP)','floating player across tabs','▣','Media',openPip);
add('Tab hibernation','sleep inactive tabs','⚡','Performance',openPerformancePanel);
add('Theme editor','accent, schedule, background','🎨','Appearance',openThemeEditor);
add('Customize dashboard','widgets, background, shortcuts','⊞','Appearance',openDashboardCustomize);
add('Shortcut editor','remap keyboard shortcuts','⌨','Settings',openKeys);
add('Notification center','history and Do Not Disturb','🔔','Settings',openNotifCenter);
add('Search open tabs','quick tab switcher','⌕','Tabs',openTabSearchPanel);
add('Find duplicate tabs','repeated URLs','⧉','Tabs',openDuplicateTabsPanel);
add('Search engines','custom engine builder','⌕','Settings',openSearchEnginesPanel);
add('Notes & scratchpad','local notes','✎','Tools',openNotesPanel);
add('Download manager','proxy file downloads','⤓','Tools',openDownloadManager);
add('Custom request headers','extra headers for proxied sites','⇄','Network',openHeadersPanel);
add('Proxy speed test','proxy vs direct latency','⚡','Network',openSpeedTestPanel);
add('Site compatibility report','frame, scripts & embeds','✓','Diagnostics',openCompatibilityReport);
add('Clear browsing data','history, cookies, cache & rules','♻','Privacy',openClearDataPanel);
add('Compare search engines','race results side by side','⇄','Search',function(){navigateActive('/compare');});
add('Toggle restore tabs on launch','startup behavior','↻','Settings',function(){var v=!bGet('px_startup_restore_v1',false);bSet('px_startup_restore_v1',v);if(PX.toast)PX.toast(v?'Tabs will restore on launch':'Home opens first on launch');});
add('Toggle bookmarks bar','show or hide the bar','★','View',function(){var v=bGet('px_bm_bar_visible_v1',true);bSet('px_bm_bar_visible_v1',v===false);renderBookmarksBar();});
add('Toggle notification DND','hide toasts while recording','🔕','Settings',function(){var d=false;try{d=localStorage.getItem('px_notify_dnd')==='1';localStorage.setItem('px_notify_dnd',d?'0':'1');}catch(e){}if(PX.toast)PX.toast(d?'Do Not Disturb off':'Do Not Disturb on');});
if(typeof v7PaletteAdd==='function')v7PaletteAdd(add);
if(!q)return all.slice(0,26);
return all.filter(function(it){return (it.label+' '+it.hint).toLowerCase().indexOf(q)>=0;}).slice(0,16);
};
}
function findInTabs(q){
q=String(q||'');if(!q)return [];
var results=[];var useRe=false;try{useRe=findState.regex;}catch(e){}
var re=null;if(useRe){try{re=new RegExp(q,'gi');}catch(e){re=null;}}
state.tabs.forEach(function(t){
if(!t.url||t.lazy)return;
var doc=null;try{doc=t.iframe.contentDocument;}catch(e){}
if(!doc||!doc.body)return;
var text='';try{text=normSpace(doc.body.innerText||'');}catch(e){}
if(!text)return;
var hits=[];var lower=text.toLowerCase(),ql=q.toLowerCase();
if(useRe&&re){
re.lastIndex=0;var m,count=0;while((m=re.exec(text))&&count<5){if(m[0]===''){re.lastIndex++;continue;}hits.push(text.slice(Math.max(0,m.index-35),m.index+m[0].length+55));count++;if(re.lastIndex>200000)break;}
if(hits.length)results.push({tab:t,count:hits.length,snippets:hits});
}else{
var pos=0,count2=0;while((pos=lower.indexOf(ql,pos))>=0&&count2<5){hits.push(text.slice(Math.max(0,pos-35),pos+ql.length+55));pos+=ql.length;count2++;}
if(hits.length)results.push({tab:t,count:hits.length,snippets:hits});
}
});
return results;
}
function openFindAllPanel(prefill){
var q=trim(prefill!=null?prefill:(findInput?findInput.value:''));
if(!q){
var ph='<div class="b-m-section"><div class="b-m-inline"><input class="b-m-input" id="b-v8-fa-q" placeholder="Text to find across all open tabs…" autocomplete="off" style="flex:1"><button type="button" class="b-m-btn primary" id="b-v8-fa-go">Search all tabs</button></div><p class="b-m-note">Searches the visible text of every loaded tab. Click a snippet to jump straight to that match in its tab.</p></div>';
openShellModal({eyebrow:'Find',title:'Search all tabs',sub:'Global find across every open tab',body:ph,onMount:function(body){
var inp=body.querySelector('#b-v8-fa-q');var go=body.querySelector('#b-v8-fa-go');
function submit(){var v=trim(inp.value);if(!v){if(PX.toast)PX.toast('Type something to find',{error:true});inp.focus();return;}if(findInput)findInput.value=v;closeShellModal();setTimeout(function(){openFindAllPanel(v);},40);}
if(go)go.addEventListener('click',submit);
if(inp)inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();submit();}});
setTimeout(function(){try{if(inp)inp.focus();}catch(e){}},60);
}});
return;
}
if(findInput)findInput.value=q;
var res=findInTabs(q);
var html='<p class="b-m-note">'+(findState.regex?'Regex':'Text')+' search for “'+esc(q)+'” across every loaded tab.</p>';
if(!res.length)html+='<div class="b-m-empty">No matches in other loaded tabs.</div>';
else html+='<div class="b-m-list">'+res.map(function(r,i){
return '<div class="b-m-item" style="flex-direction:column;align-items:stretch"><div style="display:flex;align-items:center;gap:8px"><span class="b-m-ic plain">⌕</span><div class="b-m-item-main"><strong>'+esc(tabTitle(r.tab))+'</strong><small>'+esc(displayUrl(r.tab.url))+' · '+r.count+' match'+(r.count===1?'':'es')+' shown</small></div><button type="button" class="b-m-btn" data-fa-open="'+i+'">Open tab</button></div><div style="display:flex;flex-direction:column;gap:4px;margin-top:4px">'+r.snippets.map(function(s,j){return '<button type="button" class="b-m-code" data-fa-jump="'+i+':'+j+'" style="display:block;width:100%;text-align:left;cursor:pointer" title="Jump to this match">'+hlSnippet(s,q)+'</button>';}).join('')+'</div></div>';
}).join('')+'</div>';
function jump(r,idx){
closeShellModal();setActive(r.tab.id);
if(findInput)findInput.value=q;
setTimeout(function(){
openFind();runFind(true);
for(var k=0;k<(idx||0);k++){try{findStep(1);}catch(e){}}
},70);
}
openShellModal({eyebrow:'Find',title:'Search all tabs',sub:q,wide:true,body:html,onMount:function(body){
body.querySelectorAll('[data-fa-open]').forEach(function(b){b.addEventListener('click',function(){var r=res[parseInt(b.getAttribute('data-fa-open'),10)];if(r)jump(r,0);});});
body.querySelectorAll('[data-fa-jump]').forEach(function(b){b.addEventListener('click',function(){var p=b.getAttribute('data-fa-jump').split(':');var r=res[parseInt(p[0],10)];if(r)jump(r,parseInt(p[1],10)||0);});});
}});
}
function openScreenshotEditor(tab,target,full){
if(!target){if(PX.toast)PX.toast('Open a page to screenshot');return;}
var title=tab?tabTitle(tab):hostOf(target);
var html='<div class="b-shot-wrap" id="b-shot-wrap"><div class="b-shot-loading">Capturing a screenshot through Cynthia Browser…</div></div>'+
'<div class="b-shot-tools" id="b-shot-tools">'+
'<button type="button" class="b-m-btn on" data-shot-tool="pen">✎ Pen</button>'+
'<button type="button" class="b-m-btn" data-shot-tool="rect">▭ Rectangle</button>'+
'<button type="button" class="b-m-btn" data-shot-tool="blur">◌ Blur</button>'+
'<button type="button" class="b-m-btn" data-shot-tool="crop">⌗ Crop</button>'+
'<button type="button" class="b-m-btn" data-shot-tool="arrow">➜ Arrow</button>'+
'<button type="button" class="b-m-btn" data-shot-tool="text">T Text</button>'+
'<input type="color" id="b-shot-color" value="#ff3b30" title="Annotation color" style="width:30px;height:30px;border:0;background:transparent;padding:0;cursor:pointer">'+
'<select class="b-m-select" id="b-shot-size" style="width:76px" title="Brush size"><option value="2">2 px</option><option value="4" selected>4 px</option><option value="8">8 px</option><option value="14">14 px</option></select>'+
'<button type="button" class="b-m-btn" id="b-shot-full">⤢ Full page</button>'+
'<button type="button" class="b-m-btn" id="b-shot-undo">↶ Undo</button>'+
'<button type="button" class="b-m-btn" id="b-shot-copy">Copy</button>'+
'<button type="button" class="b-m-btn primary" id="b-shot-download">Download PNG</button>'+
'</div>';
openShellModal({eyebrow:'Capture',title:'Screenshot editor',sub:title+' · '+target,wide:true,body:html,onMount:function(body){
var wrap=body.querySelector('#b-shot-wrap');
var fb=body.querySelector('#b-shot-full');if(fb)fb.addEventListener('click',function(){if(full)return;closeShellModal();setTimeout(function(){openScreenshotEditor(tab,target,true);},40);});
var img=null;var canvas=null;var ctx=null;var tool='pen';var color='#ff3b30';var size=4;var drag=null;var snap=null;var undos=[];
function pushUndo(){try{undos.push(canvas.toDataURL('image/png'));if(undos.length>12)undos.shift();}catch(e){}}
function paintUndo(){var b=body.querySelector('#b-shot-undo');if(b)b.disabled=!undos.length;}
function setup(){
canvas=document.createElement('canvas');canvas.width=img.naturalWidth||1200;canvas.height=img.naturalHeight||800;ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);wrap.innerHTML='';wrap.appendChild(canvas);paintUndo();
function pos(e){var r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*(canvas.width/r.width),y:(e.clientY-r.top)*(canvas.height/r.height)};}
function redrawBase(){if(snap)ctx.putImageData(snap,0,0);}
canvas.addEventListener('pointerdown',function(e){
if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId);}catch(err){}
var p=pos(e);
if(tool==='text'){
var txt=window.prompt('Text to add:','');
if(txt){pushUndo();ctx.fillStyle=color;ctx.font='700 '+Math.round(14+size*3)+'px system-ui,sans-serif';ctx.textBaseline='top';ctx.fillText(txt,p.x,p.y);paintUndo();}
return;
}
pushUndo();
if(tool==='pen'){ctx.beginPath();ctx.moveTo(p.x,p.y);drag={x:p.x,y:p.y,pen:true};}
else{snap=ctx.getImageData(0,0,canvas.width,canvas.height);drag={x:p.x,y:p.y,pen:false};}
});
canvas.addEventListener('pointermove',function(e){
if(!drag)return;var p=pos(e);
if(drag.pen){
ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineTo(p.x,p.y);ctx.stroke();return;
}
redrawBase();
var x=Math.min(drag.x,p.x),y=Math.min(drag.y,p.y),w=Math.abs(p.x-drag.x),h=Math.abs(p.y-drag.y);
if(tool==='rect'){
ctx.strokeStyle=color;ctx.lineWidth=size;ctx.strokeRect(x,y,w,h);
}else if(tool==='blur'){
ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.filter='blur(12px)';ctx.drawImage(canvas,0,0);ctx.restore();ctx.filter='none';
ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
}else if(tool==='crop'){
ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.clearRect(x,y,w,h);ctx.drawImage(img,0,0);
ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
}else if(tool==='arrow'){
var ang=Math.atan2(p.y-drag.y,p.x-drag.x);var hl=Math.max(10,size*4);
ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=size;ctx.lineCap='round';
ctx.beginPath();ctx.moveTo(drag.x,drag.y);ctx.lineTo(p.x,p.y);ctx.stroke();
ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-hl*Math.cos(ang-0.42),p.y-hl*Math.sin(ang-0.42));ctx.lineTo(p.x-hl*Math.cos(ang+0.42),p.y-hl*Math.sin(ang+0.42));ctx.closePath();ctx.fill();
}
});
function finish(e){
if(!drag)return;var p=pos(e||{clientX:0,clientY:0});var d=drag;drag=null;
if(tool==='crop'){
var x=Math.round(Math.min(d.x,p.x)),y=Math.round(Math.min(d.y,p.y)),w=Math.round(Math.abs(p.x-d.x)),h=Math.round(Math.abs(p.y-d.y));
if(w>8&&h>8){
var tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
try{tmp.getContext('2d').putImageData(ctx.getImageData(x,y,w,h),0,0);canvas.width=w;canvas.height=h;ctx=canvas.getContext('2d');ctx.drawImage(tmp,0,0);}catch(err){}
}else{redrawBase();}
}
snap=null;paintUndo();
}
canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
body.querySelectorAll('[data-shot-tool]').forEach(function(b){b.addEventListener('click',function(){tool=b.getAttribute('data-shot-tool');body.querySelectorAll('[data-shot-tool]').forEach(function(x){x.classList.toggle('on',x===b);});});});
var col=body.querySelector('#b-shot-color');if(col)col.addEventListener('input',function(){color=col.value;});
var sz=body.querySelector('#b-shot-size');if(sz)sz.addEventListener('change',function(){size=Number(sz.value)||4;});
var un=body.querySelector('#b-shot-undo');if(un)un.addEventListener('click',function(){var d=undos.pop();if(!d)return;var im=new Image();im.onload=function(){canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);paintUndo();};im.src=d;paintUndo();});
var cp=body.querySelector('#b-shot-copy');if(cp)cp.addEventListener('click',function(){try{canvas.toBlob(function(blob){if(!blob)return;if(navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem){navigator.clipboard.write([new ClipboardItem({'image/png':blob})]).then(function(){if(PX.toast)PX.toast('Screenshot copied to clipboard');},function(){if(PX.toast)PX.toast('Copy failed — use Download instead',{error:true});});}else if(PX.toast)PX.toast('Clipboard images are not available — use Download instead',{error:true});},'image/png');}catch(e){if(PX.toast)PX.toast('Copy failed',{error:true});}});
var dl=body.querySelector('#b-shot-download');if(dl)dl.addEventListener('click',function(){try{canvas.toBlob(function(blob){if(!blob)return;var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(full?'cynthia-fullpage.png':'cynthia-screenshot.png');document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},1500);if(PX.toast)PX.toast('Screenshot downloaded');},'image/png');}catch(e){if(PX.toast)PX.toast('Download failed',{error:true});}});
}
fetch('/api/shot?url='+encodeURIComponent(target)+(full?'&full=1':'')).then(function(r){if(!r.ok)throw new Error('Screenshot service returned HTTP '+r.status);return r.blob();}).then(function(blob){
var url=URL.createObjectURL(blob);var im=new Image();im.onload=function(){img=im;setup();setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},3000);};im.onerror=function(){wrap.innerHTML='<div class="b-shot-loading">Could not decode the screenshot.</div>';};im.src=url;
}).catch(function(err){wrap.innerHTML='<div class="b-shot-loading">Could not capture screenshot: '+esc(err.message||err)+'</div>';});
}});
}
function cToast(msg,opts){try{if(window.PX&&PX.toast)PX.toast(msg,opts||{});}catch(e){}}
function toastSafe(msg,opts){cToast(msg,opts);}
function cToday(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function cStats(){var s=bGet('px_c_stats_v1',{minutes:0,games:0,quests:0});if(!s||typeof s!=='object')s={minutes:0,games:0,quests:0};s.minutes=Number(s.minutes)||0;s.games=Number(s.games)||0;s.quests=Number(s.quests)||0;return s;}
function cSaveStats(s){bSet('px_c_stats_v1',s);}
function cAccounts(){var l=bGet('px_c_accounts_v1',[]);return Array.isArray(l)?l:[];}
function cCurrentAccount(){var a=bGet('px_c_account_v1',null);return a&&a.username?a:null;}
var cServerSynced=false;try{cServerSynced=localStorage.getItem('px_c_account_synced_v1')==='1';}catch(e){}
function cSetServerSynced(on){cServerSynced=!!on;try{if(on)localStorage.setItem('px_c_account_synced_v1','1');else localStorage.removeItem('px_c_account_synced_v1');}catch(e){}}
function cSetLocalAccount(username,handle){bSet('px_c_account_v1',{username:username,handle:handle||username});}
function cApplyRemoteUser(user){
if(!user||!user.username)return;
cSetLocalAccount(user.username,user.handle||user.username);
var local=cStats();var rs=user.stats||{};
var merged={minutes:Math.max(local.minutes,Number(rs.minutes)||0),games:Math.max(local.games,Number(rs.games)||0),quests:Math.max(local.quests,Number(rs.quests)||0)};
cSaveStats(merged);
cSetJoined(user.joined===true);
cUpdateAccountUI();
var dirty=merged.minutes>(Number(rs.minutes)||0)||merged.games>(Number(rs.games)||0)||merged.quests>(Number(rs.quests)||0);
if(dirty)cSyncAccountProfile(true);
}
function cSyncAccountProfile(){
var a=cCurrentAccount();if(!a)return Promise.resolve(null);
var s=cStats();
return fetch('/api/auth/profile',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({stats:s,joined:cIsJoined()})})
.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.error?j.error:('HTTP '+r.status));return j;});})
.then(function(j){if(j&&j.user){var prev=cCurrentAccount();var h=j.user.handle||j.user.username;if(!prev||prev.handle!==h||prev.username!==j.user.username){cSetLocalAccount(j.user.username,h);cUpdateAccountUI();}}return j;})
.catch(function(){return null;});
}
var cCloudPulled=false;
var C_SYNC_EXCLUDE={'px_c_account_v1':1,'px_c_accounts_v1':1,'px_c_account_synced_v1':1,'px_c_guest_v1':1,'px_c_joined_v1':1,'px_c_board_local_v1':1,'px_c_chat_v1':1,'px_c_stats_v1':1,'px_c_feedback_v1':1,'px_c_banner_v1':1,'px_c_welcome_v1':1,'px_profiles_v1':1,'px_profile_active_v1':1,'px_custom_route_v1':1,'px_weather_cache_v1':1,'px_notif_seen_v1':1,'px_cloud_sync_at_v1':1};
function cGatherSyncData(){
var out={};
try{
for(var i=0;i<localStorage.length;i++){
var k=localStorage.key(i);
if(!k||k.indexOf('px_')!==0||C_SYNC_EXCLUDE[k])continue;
if(k.indexOf('px_offline')===0)continue;
var v=localStorage.getItem(k);
if(typeof v==='string'&&v.length<80000)out[k]=v;
}
}catch(e){}
return out;
}
function cApplySyncData(data,opts){
if(!data||typeof data!=='object')return 0;
var changed=0;
Object.keys(data).forEach(function(k){
if(!/^px_/.test(k)||C_SYNC_EXCLUDE[k])return;
var remote=String(data[k]==null?'':data[k]);
var local=null;try{local=localStorage.getItem(k);}catch(e){}
if(k==='px_bookmarks'||k==='px_history'||k==='px_reading'){
var rl=[],ll=[];try{rl=JSON.parse(remote)||[];}catch(e){}try{ll=local?JSON.parse(local)||[]:[];}catch(e){}
if(!Array.isArray(rl))rl=[];if(!Array.isArray(ll))ll=[];
var seen={};var merged=[];
var keyFor=k==='px_bookmarks'?function(x){return x&&x.url;}:function(x){return x&&(x.q||x.url);};
ll.concat(rl).forEach(function(x){var kk=keyFor(x);if(!kk||seen[kk])return;seen[kk]=1;merged.push(x);});
if(k==='px_history'){merged.sort(function(a,b){return (Number(b.at)||0)-(Number(a.at)||0);});merged=merged.slice(0,2000);}
var val=JSON.stringify(merged);
if(val!==local){try{localStorage.setItem(k,val);}catch(e){}changed++;}
}else if(!opts||!opts.preferRemote){
if((local===null||local===undefined)&&remote!==local){try{localStorage.setItem(k,remote);}catch(e){}changed++;}
}else if(local!==remote){
try{localStorage.setItem(k,remote);}catch(e){}changed++;
}
});
return changed;
}
function cSyncCloud(silent){
var a=cCurrentAccount();if(!a||!cServerSynced){if(!silent)cToast('Sync this account across devices first');return Promise.resolve(null);}
var data=cGatherSyncData();
return cFetchJSON('/api/sync',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({data:data})}).then(function(j){
try{localStorage.setItem('px_cloud_sync_at_v1',String(Date.now()));}catch(e){}
if(!silent)cToast('Bookmarks, history & settings synced to your account');
return j;
}).catch(function(){if(!silent)cToast('Cloud sync is offline',{error:true});return null;});
}
function cPullCloud(silent){
var a=cCurrentAccount();if(!a||!cServerSynced)return Promise.resolve(null);
return cFetchJSON('/api/sync',{credentials:'same-origin',cache:'no-store'}).then(function(j){
if(!j||!j.data){return cSyncCloud(true);}
var changed=cApplySyncData(j.data,{preferRemote:false});
if(changed){
try{if(window.PX&&PX.syncStars)PX.syncStars('');}catch(e){}
try{window.dispatchEvent(new CustomEvent('px-cloud-synced'));}catch(e){}
if(!silent)cToast('Browser data synced from your account');
}
return cSyncCloud(true);
}).catch(function(){return null;});
}
function cRefreshAccount(){
var had=cCurrentAccount();
return cFetchJSON('/api/auth/me',{credentials:'same-origin',cache:'no-store'}).then(function(j){
if(j&&j.authenticated&&j.user){cSetServerSynced(true);cApplyRemoteUser(j.user);if(!cCloudPulled){cCloudPulled=true;setTimeout(function(){cPullCloud(true);},260);}return j.user;}
if(had){cSetServerSynced(false);cUpdateAccountUI();}
return null;
}).catch(function(){return null;});
}
function cSimpleHash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return 'fnv'+(h>>>0).toString(16);}
function cHashPass(str){
return new Promise(function(resolve){
try{
if(window.crypto&&crypto.subtle&&window.TextEncoder){
crypto.subtle.digest('SHA-256',new TextEncoder().encode('cynthia:'+str)).then(function(buf){
var arr=new Uint8Array(buf);var out='';for(var i=0;i<arr.length;i++){out+=('0'+arr[i].toString(16)).slice(-2);}resolve(out);
},function(){resolve(cSimpleHash(str));});
return;
}
}catch(e){}
resolve(cSimpleHash(str));
});
}
function cGuestName(){var g='';try{g=localStorage.getItem('px_c_guest_v1')||'';}catch(e){}if(!g){g='Guest-'+Math.floor(100+Math.random()*900);try{localStorage.setItem('px_c_guest_v1',g);}catch(e){}}return g;}
function cIdentity(){var a=cCurrentAccount();if(a)return {name:a.handle||a.username,handle:a.handle||a.username,signedIn:true};var g=cGuestName();return {name:g,handle:g,signedIn:false};}
function cUpdateAccountUI(){var btn=document.getElementById('c-signin');if(!btn)return;var a=cCurrentAccount();btn.textContent=a?('@'+(a.handle||a.username)):'Sign in';btn.title=a?'Open your Cynthia profile':'Sign in or create an account';}
function cIsJoined(){try{return localStorage.getItem('px_c_joined_v1')==='1';}catch(e){return false;}}
function cSetJoined(on){try{if(on)localStorage.setItem('px_c_joined_v1','1');else localStorage.removeItem('px_c_joined_v1');}catch(e){}}
function cNameMatch(name){var id=cIdentity();return String(name||'').toLowerCase()===String(id.name||'').toLowerCase();}
function cFetchJSON(url,opts){
return fetch(url,opts||{}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.error?j.error:('HTTP '+r.status));return j;});});
}
function cLocalBoard(){var l=bGet('px_c_board_local_v1',[]);return Array.isArray(l)?l:[];}
function cLocalBoardUpdate(){var s=cStats();var id=cIdentity();var list=cLocalBoard();var entry={name:id.name,minutes:s.minutes,quests:s.quests,at:Date.now()};var idx=-1;for(var i=0;i<list.length;i++){if(String(list[i].name||'').toLowerCase()===id.name.toLowerCase()){idx=i;break;}}if(idx>=0)list[idx]=entry;else list.push(entry);bSet('px_c_board_local_v1',list);}
function cSyncBoard(silent){
var id=cIdentity();var s=cStats();
return cFetchJSON('/api/leaderboard',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:id.name,minutes:s.minutes,quests:s.quests})}).then(function(j){if(!silent)cToast('Leaderboard stats synced');return j;}).catch(function(){cLocalBoardUpdate();if(!silent)cToast('Saved locally - community board is offline',{error:true});return null;});
}
var cJoinAfterAuth=false;
function cAfterAuth(){
closeShellModal();
if(cIsJoined())cSyncBoard(true);
if(cJoinAfterAuth){
cJoinAfterAuth=false;cSetJoined(true);cSyncBoard(true);cSyncAccountProfile();
var a=cCurrentAccount();
if(a)cToast('You are on the leaderboard as @'+(a.handle||a.username));
setTimeout(function(){openLeaderboardModal();},180);
}
}
function cJoinLeaderboard(){
var a=cCurrentAccount();
if(!a){cJoinAfterAuth=true;openAccountModal('create','Create an account to join the leaderboard. It syncs across every device you sign in on.');return;}
cSetJoined(true);cSyncBoard(true);cToast('You are on the leaderboard as @'+(a.handle||a.username));
var w=document.getElementById('c-welcome');if(w)w.hidden=true;
}
function cTickTime(){
try{if(document.visibilityState==='hidden')return;}catch(e){}
var s=cStats();s.minutes=Math.round((s.minutes+0.25)*100)/100;cSaveStats(s);
}
function openLeaderboardModal(){
var id=cIdentity();var joined=cIsJoined();
var html='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:9px"><span class="b-m-note">Ranked by time spent in Cynthia Browser.</span><span style="font-size:10px;color:var(--muted)">You: <strong>'+esc(id.name)+'</strong> &middot; '+esc(cStats().minutes.toFixed(1))+' min</span></div>';
html+='<div class="c-board" id="c-board-list"><div class="b-m-empty">Loading leaderboard...</div></div>';
html+='<div class="c-board-foot"><span class="b-m-note" id="c-board-status"></span><span style="display:inline-flex;gap:6px;flex-wrap:wrap"><button type="button" class="b-m-btn primary" id="c-board-join" style="display:none">Join leaderboard</button><button type="button" class="b-m-btn" id="c-board-sync" style="display:none">Sync stats</button><button type="button" class="b-m-btn" id="c-board-leave" style="display:none">Leave</button></span></div>';
openShellModal({eyebrow:'Community',title:'Leaderboard',sub:'See who has been exploring with Cynthia Browser the longest.',wide:true,body:html,onMount:function(body){
function paint(list,offline){
var el=body.querySelector('#c-board-list');if(!el)return;
var arr=(list||[]).slice().sort(function(a,b){var dm=(Number(b.minutes)||0)-(Number(a.minutes)||0);if(dm)return dm;return (Number(b.quests)||0)-(Number(a.quests)||0);});
if(!arr.length){el.innerHTML='<div class="b-m-empty">No entries yet. Be the first to join!</div>';}
else{
var h='';
arr.slice(0,50).forEach(function(e,i){
var mine=cNameMatch(e.name);
h+='<div class="c-board-row'+(mine?' me':'')+'"><span class="c-board-rank">'+(i+1)+'</span><span class="c-board-name">'+esc(e.name||'Guest')+(mine?' (you)':'')+'</span><span class="c-board-stat">'+esc((Number(e.minutes)||0).toFixed(1))+' min &middot; '+esc(String(Number(e.quests)||0))+' quests</span></div>';
});
el.innerHTML=h;
}
var st=body.querySelector('#c-board-status');if(st)st.textContent=offline?'Community board offline - showing saved local scores.':(joined?'Joined as '+id.name+'.':'Join to put your name on the board.');
var jb=body.querySelector('#c-board-join');if(jb)jb.style.display=joined?'none':'inline-flex';
var sb=body.querySelector('#c-board-sync');if(sb)sb.style.display=joined?'inline-flex':'none';
var lb=body.querySelector('#c-board-leave');if(lb)lb.style.display=joined?'inline-flex':'none';
}
function load(){
cFetchJSON('/api/leaderboard').then(function(j){paint(j.entries||[],false);}).catch(function(){
var l=cLocalBoard();
if(cIsJoined()){var s=cStats();var idn=cIdentity();var found=false;for(var i=0;i<l.length;i++){if(String(l[i].name||'').toLowerCase()===idn.name.toLowerCase()){l[i]={name:idn.name,minutes:s.minutes,quests:s.quests,at:Date.now()};found=true;}}if(!found)l.push({name:idn.name,minutes:s.minutes,quests:s.quests,at:Date.now()});}
paint(l,true);
});
}
var jb=body.querySelector('#c-board-join');if(jb)jb.addEventListener('click',function(){
var a=cCurrentAccount();
if(!a){cJoinAfterAuth=true;openAccountModal('create','Create an account to join the leaderboard. It syncs across every device you sign in on.');return;}
joined=true;cSetJoined(true);cSyncBoard(true).then(load);setTimeout(load,150);
});
var sb=body.querySelector('#c-board-sync');if(sb)sb.addEventListener('click',function(){cSyncBoard(false).then(load);});
var lb=body.querySelector('#c-board-leave');if(lb)lb.addEventListener('click',function(){
var idn=cIdentity();
cFetchJSON('/api/leaderboard',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:idn.name,leave:true})}).catch(function(){});
var loc=cLocalBoard().filter(function(e){return String(e.name||'').toLowerCase()!==idn.name.toLowerCase();});bSet('px_c_board_local_v1',loc);
joined=false;cSetJoined(false);cToast('You left the leaderboard');load();
});
load();
}});
}
function openAccountModal(mode,notice){
var cur=cCurrentAccount();if(cur){openProfileModal();return;}
mode=mode==='signin'?'signin':'create';
var html='<div class="c-acct-tabs"><button type="button" class="c-acct-tab'+(mode==='signin'?' active':'')+'" data-auth-tab="signin">Sign in</button><button type="button" class="c-acct-tab'+(mode==='create'?' active':'')+'" data-auth-tab="create">Create account</button><button type="button" class="c-acct-tab" data-auth-tab="recover">Recover</button></div>';
html+='<p class="b-m-note" style="margin:10px 0 12px;line-height:1.55">No email needed - just pick a username and password. Your Cynthia account works on every device you sign in from.</p>';
if(notice)html+='<div class="b-m-note" style="margin-bottom:8px;color:#a9e8c4">'+esc(notice)+'</div>';
html+='<form id="c-auth-form" style="display:flex;flex-direction:column;gap:9px" autocomplete="off">';
html+='<div class="c-field"><label for="c-auth-user">Username</label><input id="c-auth-user" type="text" maxlength="16" placeholder="3-16 characters" autocomplete="username"><small>Letters, numbers, dots, dashes and underscores.</small></div>';
html+='<div class="c-field" id="c-auth-handle-row"><label for="c-auth-handle">@handle (public)</label><input id="c-auth-handle" type="text" maxlength="16" placeholder="shown to other people" autocomplete="off"><small>This is what appears on the leaderboard and in chat.</small></div>';
html+='<div class="c-field"><label for="c-auth-pass">Password</label><input id="c-auth-pass" type="password" maxlength="64" placeholder="At least 10 characters" autocomplete="new-password"><small id="c-auth-pass-hint">Use 10 or more characters. Sent securely to Cynthia and hashed on the server.</small></div>';
html+='<div class="c-field" id="c-auth-code-row" style="display:none"><label for="c-auth-code">Recovery code</label><input id="c-auth-code" type="text" maxlength="32" placeholder="CYN-XXXX-XXXX-XXXX" autocomplete="off"><small>Use the one-time code from Profile → Password &amp; recovery.</small></div>';
html+='<label class="c-check" id="c-auth-agree-row"><input type="checkbox" id="c-auth-agree"> <span>I agree to the <button type="button" class="c-foot-link" id="c-auth-privacy" style="color:#b7adff">Privacy Policy</button> and <button type="button" class="c-foot-link" id="c-auth-terms" style="color:#b7adff">Terms</button>.</span></label>';
html+='<div class="c-acct-err" id="c-auth-err"></div>';
html+='<button type="submit" class="c-acct-btn" id="c-auth-submit">Create account</button>';
html+='</form>';
openShellModal({eyebrow:'Cynthia account',title:'Cynthia Account',sub:'Your handle, chats and leaderboard entry in one place across every device.',narrow:true,body:html,onMount:function(body){
var tab=mode;
var userInput=body.querySelector('#c-auth-user');
var handleInput=body.querySelector('#c-auth-handle');
var passInput=body.querySelector('#c-auth-pass');
var codeInput=body.querySelector('#c-auth-code');
var agreeInput=body.querySelector('#c-auth-agree');
var errEl=body.querySelector('#c-auth-err');
var submitBtn=body.querySelector('#c-auth-submit');
var handleTouched=false;
function showErr(m){if(errEl)errEl.textContent=m||'';}
function setMode(m){
tab=m;
body.querySelectorAll('[data-auth-tab]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-auth-tab')===m);});
var hr=body.querySelector('#c-auth-handle-row');if(hr)hr.style.display=m==='create'?'':'none';
var ar=body.querySelector('#c-auth-agree-row');if(ar)ar.style.display=m==='create'?'flex':'none';
var cr=body.querySelector('#c-auth-code-row');if(cr)cr.style.display=m==='recover'?'':'none';
if(submitBtn)submitBtn.textContent=m==='create'?'Create account':(m==='recover'?'Reset password':'Sign in');
var hint=body.querySelector('#c-auth-pass-hint');if(hint)hint.textContent=m==='create'?'Use 10 or more characters. Sent securely to Cynthia and hashed on the server.':(m==='recover'?'Choose a new password for your account (10+ characters).':'Enter your password to sign in on any device.');
var passLab=body.querySelector('label[for="c-auth-pass"]');if(passLab)passLab.textContent=m==='recover'?'New password':'Password';
showErr('');
}
body.querySelectorAll('[data-auth-tab]').forEach(function(b){b.addEventListener('click',function(){setMode(b.getAttribute('data-auth-tab'));});});
if(handleInput)handleInput.addEventListener('input',function(){handleTouched=true;});
if(userInput)userInput.addEventListener('input',function(){if(tab==='create'&&handleInput&&!handleTouched){handleInput.value=userInput.value.toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,16);}});
var pv=body.querySelector('#c-auth-privacy');if(pv)pv.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openPrivacyInfo();});
var tm=body.querySelector('#c-auth-terms');if(tm)tm.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();openTermsInfo();});
setMode(mode);
function isOffline(msg){return /failed to fetch|networkerror|network request failed|load failed|fetch/i.test(msg||'');}
function finishAuth(user,msg){
if(submitBtn)submitBtn.disabled=false;
cSetServerSynced(true);
cApplyRemoteUser(user);
cToast(msg||('Signed in as @'+(user.handle||user.username)));
cCloudPulled=true;
setTimeout(function(){cPullCloud(true);},240);
cAfterAuth();
}
var form=body.querySelector('#c-auth-form');
if(form)form.addEventListener('submit',function(e){
e.preventDefault();
var u=String((userInput&&userInput.value)||'').trim();
var p=String((passInput&&passInput.value)||'');
var h=String((handleInput&&handleInput.value)||'').trim().toLowerCase().replace(/^@+/,'');
if(tab==='recover'){
var rc=String((codeInput&&codeInput.value)||'').trim().toUpperCase();
if(!u){showErr('Enter your username.');return;}
if(!rc){showErr('Enter your recovery code.');return;}
if(p.length<10){showErr('New password must be at least 10 characters.');return;}
if(submitBtn)submitBtn.disabled=true;
cFetchJSON('/api/auth/recover',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,code:rc,newPassword:p})}).then(function(){
if(submitBtn)submitBtn.disabled=false;
toastSafe('Password reset - sign in with your new password');
if(passInput)passInput.value='';if(codeInput)codeInput.value='';
setMode('signin');showErr('');
}).catch(function(err){
if(submitBtn)submitBtn.disabled=false;
showErr(String((err&&err.message)||'Could not reset password.'));
});
return;
}
if(tab==='create'){
if(!/^[A-Za-z0-9._-]{3,16}$/.test(u)){showErr('Username must be 3-16 characters (letters, numbers, . _ -).');return;}
if(!/^[A-Za-z0-9._-]{2,16}$/.test(h)){showErr('Handle must be 2-16 characters (letters, numbers, . _ -).');return;}
if(p.length<10){showErr('Password must be at least 10 characters.');return;}
if(!agreeInput||!agreeInput.checked){showErr('Please agree to the Privacy Policy and Terms.');return;}
if(submitBtn)submitBtn.disabled=true;
cFetchJSON('/api/auth/register',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,handle:h,password:p,stats:cStats(),joined:cIsJoined()})}).then(function(j){
finishAuth(j.user||{username:u,handle:h},'Account created - welcome @'+(j.user&&(j.user.handle||j.user.username)||h));
}).catch(function(err){
var msg=String((err&&err.message)||'');
if(isOffline(msg)){
cHashPass(p).then(function(hash){
var next=cAccounts().filter(function(a){return String(a.username||'').toLowerCase()!==u.toLowerCase();});
next.push({username:u,handle:h,hash:hash,createdAt:Date.now()});bSet('px_c_accounts_v1',next);
cSetLocalAccount(u,h);cSetServerSynced(false);cUpdateAccountUI();cToast('Account created on this device only - reconnect when online to sync');cAfterAuth();
});
return;
}
if(submitBtn)submitBtn.disabled=false;
showErr(msg||'Could not create account. Try again.');
});
}else{
if(!u||!p){showErr('Enter your username and password.');return;}
if(submitBtn)submitBtn.disabled=true;
cFetchJSON('/api/auth/login',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:p})}).then(function(j){
finishAuth(j.user,'Signed in as @'+((j.user&&(j.user.handle||j.user.username))||u));
}).catch(function(err){
var msg=String((err&&err.message)||'');
var legacy=null;
if(/no account found/i.test(msg)){
legacy=cAccounts().find(function(a){return String(a.username||'').toLowerCase()===u.toLowerCase()||String(a.handle||'').toLowerCase()===u.toLowerCase().replace(/^@+/,'');});
if(legacy){
cHashPass(p).then(function(hash){
if(hash!==legacy.hash){if(submitBtn)submitBtn.disabled=false;showErr('That password does not match.');return;}
return cFetchJSON('/api/auth/register',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({username:legacy.username,handle:legacy.handle||legacy.username,password:p,stats:cStats(),joined:cIsJoined()})}).then(function(j){
finishAuth(j.user,'Account synced - welcome back @'+((j.user&&(j.user.handle||j.user.username))||u));
});
}).catch(function(err2){
if(submitBtn)submitBtn.disabled=false;
showErr(String((err2&&err2.message)||'Could not sync account. Try again.'));
});
return;
}
if(submitBtn)submitBtn.disabled=false;
showErr('No account found with that username. Switch to Create account to make one.');
return;
}
if(isOffline(msg)){
var local=legacy||cAccounts().find(function(a){return String(a.username||'').toLowerCase()===u.toLowerCase()||String(a.handle||'').toLowerCase()===u.toLowerCase().replace(/^@+/,'');});
if(local){
cHashPass(p).then(function(hash){
if(hash!==local.hash){if(submitBtn)submitBtn.disabled=false;showErr('That password does not match.');return;}
if(submitBtn)submitBtn.disabled=false;
cSetLocalAccount(local.username,local.handle||local.username);cSetServerSynced(false);cUpdateAccountUI();cToast('Signed in on this device only - reconnect when online');cAfterAuth();
});
return;
}
}
if(submitBtn)submitBtn.disabled=false;
showErr(msg||'Could not sign in. Try again.');
});
}
});
}});
}
function openProfileModal(){
var a=cCurrentAccount();if(!a){openAccountModal('create');return;}
var s=cStats();var joined=cIsJoined();
var html='<div class="c-profile-head"><div class="c-profile-av">'+esc(String(a.username||'C').charAt(0).toUpperCase())+'</div><div class="c-profile-meta"><strong>'+esc(a.username)+'</strong><small>@'+esc(a.handle||a.username)+' &middot; '+(cServerSynced?'site-wide account':'local account')+'</small></div></div>';
if(!cServerSynced)html+='<div class="b-m-note" style="margin-top:10px;line-height:1.55">This account is only stored on this device. Sign in again with the same password to turn on site-wide sync across all your devices.</div>';
html+='<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">';
html+='<div class="c-board-row"><span class="c-board-name">Time in Cynthia</span><span class="c-board-stat">'+esc(s.minutes.toFixed(1))+' min</span></div>';
html+='<div class="c-board-row"><span class="c-board-name">Games launched</span><span class="c-board-stat">'+esc(String(s.games))+'</span></div>';
html+='<div class="c-board-row"><span class="c-board-name">Leaderboard</span><span class="c-board-stat">'+(joined?'Joined':'Not joined')+'</span></div>';
html+='<div class="c-board-row"><span class="c-board-name">Cloud sync</span><span class="c-board-stat">'+(cServerSynced?'Bookmarks, history & settings':'Connect account first')+'</span></div>';
html+='</div>';
html+='<div class="b-prof-actions"><button type="button" class="b-m-btn primary" id="c-prof-board">Leaderboard</button><button type="button" class="b-m-btn" id="c-prof-cloud">Sync browser data</button><button type="button" class="b-m-btn" id="c-prof-devices">Devices &amp; sync code</button><button type="button" class="b-m-btn" id="c-prof-security">Password &amp; recovery</button>'+(cServerSynced?'':'<button type="button" class="b-m-btn primary" id="c-prof-sync">Sync across devices</button>')+'<button type="button" class="b-m-btn" id="c-prof-signout">Sign out</button><button type="button" class="b-m-btn" id="c-prof-delete" style="margin-left:auto;color:#ff9fb2">Delete account</button></div>';
openShellModal({eyebrow:'Your profile',title:'@'+(a.handle||a.username),sub:cServerSynced?'Your Cynthia account is synced across every device you sign in on.':'Local Cynthia account on this device.',narrow:true,body:html,onMount:function(body){
var b1=body.querySelector('#c-prof-board');if(b1)b1.addEventListener('click',openLeaderboardModal);
var b2=body.querySelector('#c-prof-sync');if(b2)b2.addEventListener('click',function(){
try{localStorage.removeItem('px_c_account_v1');}catch(e){}
cSetServerSynced(false);cUpdateAccountUI();openAccountModal('signin','Sign in with the same password to sync this account across devices.');
});
var bc=body.querySelector('#c-prof-cloud');if(bc)bc.addEventListener('click',function(){cSyncCloud(false);});
var bd=body.querySelector('#c-prof-devices');if(bd)bd.addEventListener('click',openDeviceManagerModal);
var bs=body.querySelector('#c-prof-security');if(bs)bs.addEventListener('click',openSecurityModal);
var b3=body.querySelector('#c-prof-signout');if(b3)b3.addEventListener('click',function(){
cSyncAccountProfile();
var done=function(){try{localStorage.removeItem('px_c_account_v1');}catch(e){}cSetServerSynced(false);cUpdateAccountUI();closeShellModal();cToast('Signed out');};
cFetchJSON('/api/auth/logout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:'{}'}).then(done,done);
});
var b4=body.querySelector('#c-prof-delete');if(b4)b4.addEventListener('click',function(){
if(!window.confirm('Delete your Cynthia account? This signs you out on every device and removes your leaderboard entry.'))return;
var name=(a.handle||a.username);
var finish=function(){
cFetchJSON('/api/leaderboard',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({name:name,leave:true})}).catch(function(){});
var next=cAccounts().filter(function(x){return String(x.username||'').toLowerCase()!==String(a.username||'').toLowerCase();});bSet('px_c_accounts_v1',next);
try{localStorage.removeItem('px_c_account_v1');}catch(e){}
cSetJoined(false);cSetServerSynced(false);cUpdateAccountUI();closeShellModal();cToast('Account deleted');
};
cFetchJSON('/api/auth/delete',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:'{}'}).then(finish).catch(finish);
});
}});
}
function openDeviceManagerModal(){
var a=cCurrentAccount();if(!a){openAccountModal('signin');return;}
var html='<p class="b-m-note">Sign in on any device with your username and password — your account, stats, bookmarks, history and settings follow you. Use a sync code to identify your account or copy it into support.</p>'+
'<div class="b-m-section"><div class="b-m-title">Sync code</div><div class="b-sync-code"><span id="c-dev-code">…</span><button type="button" class="b-m-btn" id="c-dev-code-copy">Copy</button></div><p class="b-m-note">This is a public account identifier, not your password.</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Signed-in devices</div><div class="b-m-list" id="c-dev-list"><div class="b-m-empty">Loading devices…</div></div></div>'+
'<div class="b-m-inline" style="margin-top:4px"><button type="button" class="b-m-btn" id="c-dev-refresh">Refresh</button><button type="button" class="b-m-btn danger" id="c-dev-revoke-others">Sign out all other devices</button></div>';
openShellModal({eyebrow:'Account security',title:'Devices & sync code',sub:'Manage every device signed in to @'+(a.handle||a.username)+'.',body:html,onMount:function(body){
var list=body.querySelector('#c-dev-list');var codeEl=body.querySelector('#c-dev-code');var code='';
function copyCode(){if(!code)return;try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code);if(PX.toast)PX.toast('Sync code copied');}catch(e){}}
function load(){
cFetchJSON('/api/auth/sessions',{credentials:'same-origin',cache:'no-store'}).then(function(j){
code=j.syncCode||'';if(codeEl)codeEl.textContent=code||'Unavailable';
var arr=j.sessions||[];
if(!arr.length){list.innerHTML='<div class="b-m-empty">No active sessions listed.</div>';return;}
list.innerHTML=arr.map(function(x){
return '<div class="b-profile-row'+(x.current?' active':'')+'"><span class="b-m-ic plain">'+(x.current?'●':'○')+'</span><div class="b-m-item-main"><strong>'+esc(x.label||'Device')+(x.current?' · This device':'')+'</strong><small>Signed in '+(x.createdAt?new Date(x.createdAt).toLocaleString():'recently')+'</small></div>'+(x.current?'':'<button type="button" class="b-m-btn danger" data-rev-id="'+esc(x.id)+'">Sign out</button>')+'</div>';
}).join('');
list.querySelectorAll('[data-rev-id]').forEach(function(b){b.addEventListener('click',function(){
var id=b.getAttribute('data-rev-id');
cFetchJSON('/api/auth/sessions/revoke',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id:id})}).then(function(){if(PX.toast)PX.toast('Device signed out');load();}).catch(function(err){if(PX.toast)PX.toast(String(err&&err.message||'Could not revoke device'),{error:true});});
});});
}).catch(function(err){
if(codeEl)codeEl.textContent='Unavailable';
list.innerHTML='<div class="b-m-empty">Could not load devices: '+esc(String(err&&err.message||err))+'</div>';
});
}
var cc=body.querySelector('#c-dev-code-copy');if(cc)cc.addEventListener('click',copyCode);
var rf=body.querySelector('#c-dev-refresh');if(rf)rf.addEventListener('click',load);
var ro=body.querySelector('#c-dev-revoke-others');if(ro)ro.addEventListener('click',function(){
cFetchJSON('/api/auth/sessions/revoke',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({others:true})}).then(function(j){
if(PX.toast)PX.toast('Signed out '+(j.revoked||0)+' other device'+((j.revoked||0)===1?'':'s'));
load();
}).catch(function(err){if(PX.toast)PX.toast(String(err&&err.message||'Could not sign out devices'),{error:true});});
});
load();
}});
}
function openSecurityModal(){
var a=cCurrentAccount();if(!a){openAccountModal('signin');return;}
var html='<div class="b-m-section"><div class="b-m-title">Change password</div>'+
'<div class="c-field"><label for="c-sec-cur">Current password</label><input id="c-sec-cur" type="password" autocomplete="current-password"></div>'+
'<div class="c-field"><label for="c-sec-new">New password</label><input id="c-sec-new" type="password" autocomplete="new-password" placeholder="At least 10 characters"></div>'+
'<div class="c-field"><label for="c-sec-new2">Confirm new password</label><input id="c-sec-new2" type="password" autocomplete="new-password"></div>'+
'<div class="c-acct-err" id="c-sec-err"></div><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="c-sec-save">Update password</button></div></div>'+
'<div class="b-m-section" style="margin-top:14px"><div class="b-m-title">Recovery code</div>'+
'<p class="b-m-note">Generate a one-time recovery code so you can reset your password if you forget it. It is shown once — store it somewhere safe.</p>'+
'<div class="c-field"><label for="c-sec-rpass">Confirm current password</label><input id="c-sec-rpass" type="password" autocomplete="current-password"></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn" id="c-sec-gen">Generate recovery code</button></div>'+
'<div class="b-sync-code" id="c-sec-code" style="display:none"><span id="c-sec-code-val"></span><button type="button" class="b-m-btn" id="c-sec-code-copy">Copy</button></div>'+
'<div class="c-acct-err" id="c-sec-rerr"></div></div>';
openShellModal({eyebrow:'Account security',title:'Password & recovery',sub:'Protect @'+(a.handle||a.username)+' on every device.',body:html,onMount:function(body){
var errEl=body.querySelector('#c-sec-err');var rerr=body.querySelector('#c-sec-rerr');
var sv=body.querySelector('#c-sec-save');if(sv)sv.addEventListener('click',function(){
var cur=String(body.querySelector('#c-sec-cur').value||'');var nw=String(body.querySelector('#c-sec-new').value||'');var nw2=String(body.querySelector('#c-sec-new2').value||'');
if(errEl)errEl.textContent='';
if(nw.length<10){if(errEl)errEl.textContent='New password must be at least 10 characters.';return;}
if(nw!==nw2){if(errEl)errEl.textContent='New passwords do not match.';return;}
sv.disabled=true;
cFetchJSON('/api/auth/password',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({currentPassword:cur,newPassword:nw})}).then(function(){
sv.disabled=false;body.querySelector('#c-sec-cur').value='';body.querySelector('#c-sec-new').value='';body.querySelector('#c-sec-new2').value='';
toastSafe('Password updated');
}).catch(function(err){sv.disabled=false;if(errEl)errEl.textContent=String(err&&err.message||'Could not update password.');});
});
var gen=body.querySelector('#c-sec-gen');var codeBox=body.querySelector('#c-sec-code');var codeVal=body.querySelector('#c-sec-code-val');var code='';
if(gen)gen.addEventListener('click',function(){
var rp=String(body.querySelector('#c-sec-rpass').value||'');if(rerr)rerr.textContent='';
gen.disabled=true;
cFetchJSON('/api/auth/recovery',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({password:rp})}).then(function(j){
gen.disabled=false;code=j.code||'';if(codeVal)codeVal.textContent=code;if(codeBox)codeBox.style.display=code?'flex':'none';
body.querySelector('#c-sec-rpass').value='';toastSafe('Recovery code generated — save it now');
}).catch(function(err){gen.disabled=false;if(rerr)rerr.textContent=String(err&&err.message||'Could not generate code.');});
});
var cc=body.querySelector('#c-sec-code-copy');if(cc)cc.addEventListener('click',function(){if(!code)return;try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code);toastSafe('Recovery code copied');}catch(e){}});
}});
}
var PROFILES_KEY='px_profiles_v1',PROFILE_ACTIVE_KEY='px_profile_active_v1';
function cProfileSkipKey(k){
if(!k||k.indexOf('px_')!==0)return true;
if(k.indexOf('px_c_')===0)return true;
return k==='px_profiles_v1'||k==='px_profile_active_v1'||k==='px_cloud_sync_at_v1'||k==='px_weather_cache_v1'||k==='px_notif_seen_v1';
}
function cProfileSnapshot(){
var out={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(cProfileSkipKey(k))continue;var v=localStorage.getItem(k);if(typeof v==='string'&&v.length<90000)out[k]=v;}}catch(e){}
return out;
}
function cProfileRestore(data){
try{
var keys=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(!cProfileSkipKey(k))keys.push(k);}
keys.forEach(function(k){try{localStorage.removeItem(k);}catch(e){}});
Object.keys(data||{}).forEach(function(k){try{localStorage.setItem(k,String(data[k]));}catch(e){}});
}catch(e){}
}
function cGetProfiles(){
var l=bGet(PROFILES_KEY,[]);
if(!Array.isArray(l)||!l.length){l=[{id:'default',name:'Personal',data:{},createdAt:Date.now()}];bSet(PROFILES_KEY,l);try{if(!localStorage.getItem(PROFILE_ACTIVE_KEY))localStorage.setItem(PROFILE_ACTIVE_KEY,'default');}catch(e){}}
return l.filter(function(p){return p&&p.id;});
}
function cSaveProfiles(l){bSet(PROFILES_KEY,l);}
function cActiveProfileId(){
var id='';try{id=localStorage.getItem(PROFILE_ACTIVE_KEY)||'';}catch(e){}
var l=cGetProfiles();if(!l.some(function(p){return p.id===id;})){id=l[0].id;try{localStorage.setItem(PROFILE_ACTIVE_KEY,id);}catch(e){}}
return id;
}
function cActiveProfile(){var id=cActiveProfileId();return cGetProfiles().find(function(p){return p.id===id;})||null;}
function cSnapCurrentProfile(){var l=cGetProfiles();var id=cActiveProfileId();l.forEach(function(p){if(p.id===id)p.data=cProfileSnapshot();});cSaveProfiles(l);}
function cSwitchProfile(id){
var l=cGetProfiles();if(!l.some(function(p){return p.id===id;}))return;
cSnapCurrentProfile();l=cGetProfiles();var target=l.find(function(p){return p.id===id;});
try{localStorage.setItem(PROFILE_ACTIVE_KEY,id);}catch(e){}
cProfileRestore(target&&target.data||{});
try{localStorage.setItem(PROFILE_ACTIVE_KEY,id);}catch(e){}
location.reload();
}
function openProfilesPanel(){
function paint(body){
var list=cGetProfiles();var active=cActiveProfileId();
var h='<p class="b-m-note">Profiles keep separate tabs, bookmarks, history, settings and notes for different parts of your life — all under the same synced Cynthia account.</p>';
h+='<div class="b-m-list">'+list.map(function(p){
var on=p.id===active;var d=p.data||{};var bm=0;try{bm=(JSON.parse(d.px_bookmarks||'[]')||[]).length;}catch(e){}
return '<div class="b-profile-row'+(on?' active':'')+'"><span class="b-m-ic plain">'+(on?'●':'○')+'</span><div class="b-m-item-main"><strong>'+esc(p.name||'Profile')+(on?' · Active':'')+'</strong><small>'+esc(String(Object.keys(d).length))+' saved items · '+bm+' bookmarks</small></div>'+(on?'':'<button type="button" class="b-m-btn primary" data-prof-switch="'+esc(p.id)+'">Switch</button>')+'<button type="button" class="b-m-btn" data-prof-rename="'+esc(p.id)+'">Rename</button>'+(list.length>1?'<button type="button" class="b-m-btn danger" data-prof-del="'+esc(p.id)+'">×</button>':'')+'</div>';
}).join('')+'</div>';
h+='<div class="b-m-section"><div class="b-m-title">New profile</div><div class="b-m-inline"><input class="b-m-input" id="b-prof-name" placeholder="Work, School, Gaming…" maxlength="24" style="flex:1"><button type="button" class="b-m-btn primary" id="b-prof-create">Create profile</button></div><p class="b-m-note">The new profile starts fresh with its own tabs, bookmarks and settings.</p></div>';
body.innerHTML=h;
body.querySelectorAll('[data-prof-switch]').forEach(function(b){b.addEventListener('click',function(){
cSwitchProfile(b.getAttribute('data-prof-switch'));
});});
body.querySelectorAll('[data-prof-rename]').forEach(function(b){b.addEventListener('click',function(){
var id=b.getAttribute('data-prof-rename');var l=cGetProfiles();var p=l.find(function(x){return x.id===id;});if(!p)return;
var n=window.prompt('Profile name',p.name||'Profile');if(n==null)return;
p.name=trim(n).slice(0,24)||p.name;cSaveProfiles(l);paint(body);
});});
body.querySelectorAll('[data-prof-del]').forEach(function(b){b.addEventListener('click',function(){
var id=b.getAttribute('data-prof-del');var l=cGetProfiles();if(l.length<=1)return;
if(id===cActiveProfileId()){var other=l.find(function(x){return x.id!==id;});if(!other)return;if(!window.confirm('Delete this profile and switch to '+(other.name||'another profile')+'?'))return;cSaveProfiles(l.filter(function(x){return x.id!==id;}));cSwitchProfile(other.id);return;}
cSaveProfiles(l.filter(function(x){return x.id!==id;}));paint(body);
});});
var cr=body.querySelector('#b-prof-create');if(cr)cr.addEventListener('click',function(){
var inp=body.querySelector('#b-prof-name');var name=trim(inp&&inp.value).slice(0,24)||('Profile '+(cGetProfiles().length+1));
cSnapCurrentProfile();
var l=cGetProfiles();var id='p'+Date.now().toString(36)+Math.floor(Math.random()*90+10);
l.push({id:id,name:name,data:{},createdAt:Date.now()});cSaveProfiles(l);
try{localStorage.setItem(PROFILE_ACTIVE_KEY,id);}catch(e){}
cProfileRestore({});
try{localStorage.setItem(PROFILE_ACTIVE_KEY,id);}catch(e){}
location.reload();
});
}
openShellModal({eyebrow:'Workspace',title:'Browser profiles',sub:'Separate spaces for work, school and personal browsing.',body:'<div id="b-prof-body" style="display:flex;flex-direction:column;gap:12px"></div>',onMount:function(body){paint(body.querySelector('#b-prof-body'));}});
}
var cTourEls=[];
function cEndTour(){cTourEls.forEach(function(el){try{el.remove();}catch(e){}});cTourEls=[];try{localStorage.setItem('px_tour_seen_v1','1');}catch(e){}}
function openTour(){
cEndTour();
var steps=[
{title:'Welcome to Cynthia Browser',text:'This quick tour shows where everything lives. You can replay it any time from the Tools hub.',sel:''},
{title:'Home screen',text:'The cosmic home screen opens first. Search from here, pick a widget, or hit + to open a new tab.',sel:'#cosmic'},
{title:'Tabs & new tab',text:'New tabs open the Cynthia start page with the full browser bar, omnibox and tabs.',sel:'#b-newtab'},
{title:'Back & forward',text:'Navigate with the toolbar, or use the quick menu for workspaces, routes and tools.',sel:'#b-menu'},
{title:'Account sync',text:'Sign in to sync your account, stats, bookmarks, history and settings across devices.',sel:'#c-signin'},
{title:'Power tools',text:'The Tools hub has 35+ utilities: routes, 3D Earth, profiles, downloads, notes, privacy and more.',sel:'#c-nav-tools'},
{title:'You are all set',text:'Press Ctrl/⌘+K for the command palette and Ctrl/⌘+Shift+F for focus mode.',sel:''}
];
var idx=0;
var dim=document.createElement('div');dim.className='b-tour-dim';document.body.appendChild(dim);
var card=document.createElement('div');card.className='b-tour-card';document.body.appendChild(card);
cTourEls=[dim,card];
function show(){
cTourEls.forEach(function(el){if(el!==dim&&el!==card)try{el.classList.remove('b-tour-highlight');}catch(e){}});
cTourEls=cTourEls.filter(function(el){return el===dim||el===card;});
var st=steps[idx];
var target=st.sel?document.querySelector(st.sel):null;
if(target){target.classList.add('b-tour-highlight');cTourEls.push(target);try{target.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}}
card.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px"><span style="font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Tour · '+(idx+1)+' / '+steps.length+'</span><button type="button" class="b-m-btn" id="c-tour-skip" style="min-height:22px;padding:0 8px;font-size:9px">Skip</button></div><h3>'+esc(st.title)+'</h3><p>'+esc(st.text)+'</p><div style="display:flex;gap:6px;justify-content:flex-end"><button type="button" class="b-m-btn" id="c-tour-prev"'+(idx===0?' disabled':'')+'>Back</button><button type="button" class="b-m-btn primary" id="c-tour-next">'+(idx===steps.length-1?'Finish':'Next')+'</button></div>';
var sk=card.querySelector('#c-tour-skip');if(sk)sk.addEventListener('click',cEndTour);
var pv=card.querySelector('#c-tour-prev');if(pv)pv.addEventListener('click',function(){if(idx>0){idx--;show();}});
var nx=card.querySelector('#c-tour-next');if(nx)nx.addEventListener('click',function(){if(idx<steps.length-1){idx++;show();}else cEndTour();});
}
show();
}
var cDlDeferredInstall=null;
try{window.addEventListener('beforeinstallprompt',function(e){try{e.preventDefault();}catch(err){}cDlDeferredInstall=e;});}catch(e){}
function cDlPlatform(){
var ua='';try{ua=String(navigator.userAgent||'');}catch(e){}
if(/CrOS/.test(ua))return 'chromeos';
if(/Mac OS X|Macintosh/.test(ua))return 'macos';
if(/Windows|Win32|Win64/.test(ua))return 'windows';
return '';
}
function cDlIcon(name){
if(name==='windows')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5 10.5 3.4v8.1H3V4.5Zm0 15 7.5 1.1v-8H3v6.9Zm8.5 1.2L21 22V12.6h-9.5v8.1Zm0-17.4v8.1H21V2L11.5 3.3Z" fill="currentColor" stroke="none"/></svg>';
if(name==='macos')return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="16" height="10.5" rx="2"/><path d="M2.5 18.5h19"/><path d="M9 18.5h6"/></svg>';
if(name==='chromeos')return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.1"/><path d="M12 3.8v5M4.9 16.1l4.4-2.5M19.1 16.1l-4.4-2.5"/></svg>';
return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 19h16"/></svg>';
}
function openDownloadAppModal(){
var plat=cDlPlatform();
function tag(id){return plat===id?'<span class="c-dl-tag">This device</span>':'';}
var html='';
html+='<div class="c-dl-hero"><span class="c-dl-hero-ic">'+cDlIcon('download')+'</span><div class="c-dl-hero-tx"><strong>Take Cynthia with you</strong><small>Dedicated app windows for Windows, macOS and ChromeOS. Every launcher checks the main links and falls back to backup mirrors if a domain is blocked.</small></div></div>';
html+='<div class="c-dl-grid">';
html+='<div class="c-dl-card'+(plat==='windows'?' recommended':'')+'"><div class="c-dl-top"><span class="c-dl-ic win">'+cDlIcon('windows')+'</span><div class="c-dl-top-tx"><strong>Windows</strong><small>Windows 10 / 11</small></div>'+tag('windows')+'</div><p>Opens Cynthia in its own standalone app window using Chrome or Edge. Automatically switches to a backup mirror if the main site is blocked.</p><a class="c-dl-btn primary" href="/download/windows" download="Cynthia-Browser-Windows.cmd">Download for Windows</a><span class="c-dl-meta">Cynthia-Browser-Windows.cmd · launcher file · no admin needed</span></div>';
html+='<div class="c-dl-card'+(plat==='macos'?' recommended':'')+'"><div class="c-dl-top"><span class="c-dl-ic mac">'+cDlIcon('macos')+'</span><div class="c-dl-top-tx"><strong>macOS</strong><small>macOS 10.15+</small></div>'+tag('macos')+'</div><p>A proper macOS app bundle that launches Cynthia in a clean window with Chrome, Edge or Safari and falls back to a mirror if needed.</p><a class="c-dl-btn primary" href="/download/macos" download="Cynthia-Browser-macOS.zip">Download for macOS</a><span class="c-dl-meta">Cynthia-Browser-macOS.zip · unzip, then right-click Open</span></div>';
html+='<div class="c-dl-card'+(plat==='chromeos'?' recommended':'')+'"><div class="c-dl-top"><span class="c-dl-ic cros">'+cDlIcon('chromeos')+'</span><div class="c-dl-top-tx"><strong>ChromeOS</strong><small>Chromebook</small></div>'+tag('chromeos')+'</div><p>Install Cynthia as a full-screen ChromeOS app from your browser, or download a portable launcher that tests backup mirrors.</p><button type="button" class="c-dl-btn primary" id="c-dl-install">'+(cDlDeferredInstall?'Install Cynthia Browser':'Install for ChromeOS')+'</button><a class="c-dl-btn" href="/download/chromeos" download="Cynthia-Browser-ChromeOS.html">Download portable launcher</a><span class="c-dl-meta">Cynthia-Browser-ChromeOS.html · works offline as a launcher</span><div class="c-dl-steps" id="c-dl-steps" hidden><strong>Install as a ChromeOS app</strong><ol><li>Open Cynthia in Chrome.</li><li>Click the install icon in the address bar — or open the menu (three dots) → Cast, save and share → Install page as app.</li><li>Confirm Install. Cynthia will appear in your launcher and shelf like any other app.</li></ol></div></div>';
html+='</div>';
html+='<div class="c-dl-note"><strong>Blocked at school or work?</strong> The Windows and macOS launchers (and the ChromeOS portable launcher) test the main addresses first and automatically use the backup Render mirror when the main domains are blocked. Use the installed app or download the launcher from a connection where Cynthia opens.</div>';
html+='<div class="c-dl-foot"><span class="c-dl-foot-tx">Already using Chrome or Edge? You can also install Cynthia as an app from the browser address bar.</span><button type="button" class="b-m-btn" id="c-dl-copy">Copy link</button></div>';
openShellModal({eyebrow:'Get the app',title:'Download Cynthia Browser',sub:'Full app support for Windows, macOS and ChromeOS — with backup mirrors built in.',wide:true,body:html,onMount:function(body){
var inst=body.querySelector('#c-dl-install');
var steps=body.querySelector('#c-dl-steps');
if(inst)inst.addEventListener('click',function(){
if(cDlDeferredInstall){
var p=cDlDeferredInstall;
inst.disabled=true;
var failed=false;
function fallback(){
if(failed)return;failed=true;cDlDeferredInstall=null;
inst.disabled=false;inst.textContent='Install for ChromeOS';
if(steps)steps.hidden=false;
}
try{
var promptResult=p.prompt();
if(promptResult&&promptResult.catch)promptResult.catch(fallback);
var choice=p.userChoice;
if(choice&&choice.then){
choice.then(function(res){
cDlDeferredInstall=null;
if(res&&res.outcome==='accepted'){inst.disabled=true;inst.textContent='Installed';cToast('Cynthia Browser installed');}
else{fallback();}
}).catch(fallback);
}else{inst.disabled=false;}
}catch(e){fallback();}
}else{
if(steps)steps.hidden=!steps.hidden;
if(steps&&!steps.hidden)cToast('Follow the steps to install Cynthia as an app');
}
});
var copy=body.querySelector('#c-dl-copy');
if(copy)copy.addEventListener('click',function(){
var link=location.origin+'/';
try{if(window.PX&&PX.copyText){PX.copyText(link);return;}}catch(e){}
try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link);}catch(e){}
cToast('App link copied');
});
}});
}
function openAppsModal(){
var apps=[
{ic:'↓',name:'Download app',desc:'Get Cynthia for Windows, macOS or ChromeOS.',run:function(){openDownloadAppModal();}},
{ic:'S',name:'Search',desc:'Jump back to the Cynthia search box.',run:function(){var q=document.getElementById('q');if(q){q.focus();if(q.select)q.select();}}},
{ic:'C',name:'Compare engines',desc:'Race two search engines side by side.',go:'/compare'},
{ic:'L',name:'Your library',desc:'Bookmarks, history and saved reading.',go:'/library'},
{ic:'T',name:'Tools & APIs',desc:'QR, PDF, screenshots, extension and more.',go:'/tools'},
{ic:'E',name:'What sites see',desc:'Compare your IP with the proxy egress IP.',go:'/whoami'},
{ic:'R',name:'Reader demo',desc:'Try clean reader mode on Wikipedia.',go:'/read/https://en.wikipedia.org/wiki/Cloudflare'},
{ic:'H',name:'History',desc:'Search every page you have visited.',run:function(){openHistoryPanel();}},
{ic:'B',name:'Bookmarks',desc:'Open and organise saved sites.',run:function(){openBookmarksManager();}},
{ic:'O',name:'Offline reading',desc:'Articles saved for later.',run:function(){openReadingPanel();}},
{ic:'K',name:'Keyboard shortcuts',desc:'See and customise every shortcut.',run:function(){openKeys();}}
];
var html='<div class="c-grid">';
apps.forEach(function(a,i){
html+='<button type="button" class="c-app-card" data-app-idx="'+i+'"><span class="c-app-ic">'+esc(a.ic)+'</span><span class="c-app-t"><strong>'+esc(a.name)+'</strong><small>'+esc(a.desc)+'</small></span></button>';
});
html+='</div>';
openShellModal({eyebrow:'Cynthia apps',title:'Apps',sub:'Shortcuts to everything Cynthia Browser can do.',wide:true,body:html,onMount:function(body){
body.querySelectorAll('[data-app-idx]').forEach(function(btn){
btn.addEventListener('click',function(){
var a=apps[parseInt(btn.getAttribute('data-app-idx'),10)];if(!a)return;
closeShellModal();
if(a.go){navigateActive(a.go);return;}
if(typeof a.run==='function'){try{a.run();}catch(e){}}
});
});
}});
}
var C_GAMES=[
{ic:'2',name:'2048',desc:'Slide and merge tiles to reach 2048.',url:'https://play2048.co/'},
{ic:'D',name:'Drive Mad',desc:'Keep the truck steady through tricky tracks.',url:'https://poki.com/en/g/drive-mad'},
{ic:'S',name:'Slope',desc:'Dodge obstacles on a fast downhill run.',url:'https://poki.com/en/g/slope'},
{ic:'K',name:'Krunker',desc:'Fast browser FPS with blocky arenas.',url:'https://krunker.io/'},
{ic:'H',name:'Shell Shockers',desc:'Egg-based multiplayer shooter mayhem.',url:'https://shellshock.io/'},
{ic:'A',name:'Little Alchemy 2',desc:'Combine elements and discover new things.',url:'https://littlealchemy2.com/'},
{ic:'W',name:'Wordle',desc:'Guess the five-letter word of the day.',url:'https://www.nytimes.com/games/wordle/index.html'},
{ic:'G',name:'Agar.io',desc:'Grow your cell and swallow smaller ones.',url:'https://agar.io/'}
];
function openGamesModal(){
var html='<div class="c-grid">';
C_GAMES.forEach(function(g,i){
html+='<button type="button" class="c-app-card" data-game-idx="'+i+'"><span class="c-app-ic">'+esc(g.ic)+'</span><span class="c-app-t"><strong>'+esc(g.name)+'</strong><small>'+esc(g.desc)+'</small></span></button>';
});
html+='</div><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px"><span class="b-m-note">Games open in a tab through the Cynthia proxy.</span><button type="button" class="b-m-btn" id="c-games-mode">Game mode</button></div>';
openShellModal({eyebrow:'Play',title:'Games',sub:'Quick-launch games that work right inside Cynthia Browser.',wide:true,body:html,onMount:function(body){
body.querySelectorAll('[data-game-idx]').forEach(function(btn){
btn.addEventListener('click',function(){
var g=C_GAMES[parseInt(btn.getAttribute('data-game-idx'),10)];if(!g)return;
var s=cStats();s.games++;cSaveStats(s);
closeShellModal();cToast('Launching '+g.name+' through the proxy...');
navigateActive('/p/'+normalizeUrl(g.url));
if(cIsJoined())cSyncBoard(true);
});
});
var gm=body.querySelector('#c-games-mode');if(gm)gm.addEventListener('click',function(){closeShellModal();try{toggleGameMode();}catch(e){}});
}});
}
function openChatModal(){
var id=cIdentity();
var html='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px"><span class="b-m-note" id="c-chat-note">Chatting as <strong>@'+esc(id.name)+'</strong>. Messages are public to other Cynthia users.</span>'+(id.signedIn?'':'<button type="button" class="b-m-btn" id="c-chat-signin" style="height:24px;padding:0 8px;font-size:9px">Use a custom handle</button>')+'</div>';
html+='<div class="c-chat-log" id="c-chat-log"><div class="c-chat-empty">Loading chat...</div></div>';
html+='<form class="c-chat-form" id="c-chat-form"><input class="c-chat-input" id="c-chat-input" type="text" maxlength="300" placeholder="Say something to the room..." autocomplete="off"><button type="submit" class="c-chat-send" id="c-chat-send">Send</button></form>';
var chatStopped=false;var chatPoll=0;
openShellModal({eyebrow:'Community',title:'Cynthia Chat',sub:'A live room for everyone using Cynthia Browser.',wide:true,body:html,onClose:function(){chatStopped=true;if(chatPoll)clearInterval(chatPoll);},onMount:function(body){
var log=body.querySelector('#c-chat-log');
function paint(list){
if(chatStopped||!log)return;
if(!list||!list.length){log.innerHTML='<div class="c-chat-empty">No messages yet. Say hi to the room!</div>';return;}
var stick=log.scrollHeight-log.scrollTop-log.clientHeight<70;
var h='';
list.forEach(function(m){
var mine=cNameMatch(m.name);
var initial=String(m.name||'?').replace(/^@/,'').charAt(0).toUpperCase()||'?';
var t='';try{t=new Date(m.at||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}catch(e){}
h+='<div class="c-chat-msg'+(mine?' me':'')+'"><div class="c-chat-avatar">'+esc(initial)+'</div><div class="c-chat-bubble"><div class="c-chat-meta"><strong>'+esc(m.name||'Guest')+'</strong><span>'+esc(t)+'</span></div><div class="c-chat-text">'+esc(m.text||'')+'</div></div></div>';
});
log.innerHTML=h;if(stick)log.scrollTop=log.scrollHeight;
}
function load(){
if(chatStopped)return;
cFetchJSON('/api/chat').then(function(j){paint(j.messages||[]);}).catch(function(){
var l=bGet('px_c_chat_v1',[]);if(!Array.isArray(l))l=[];
paint(l);
var n=body.querySelector('#c-chat-note');if(n)n.innerHTML='Offline mode - messages stay on this device.';
});
}
var form=body.querySelector('#c-chat-form');
var input=body.querySelector('#c-chat-input');
if(form)form.addEventListener('submit',function(e){
e.preventDefault();
var text=String((input&&input.value)||'').trim();if(!text)return;
var who=cIdentity();
if(input)input.value='';
cFetchJSON('/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:who.name,text:text})}).then(function(){load();}).catch(function(){
var l=bGet('px_c_chat_v1',[]);if(!Array.isArray(l))l=[];
l.push({id:'local'+Date.now(),name:who.name,text:text,at:Date.now()});
if(l.length>80)l=l.slice(-80);bSet('px_c_chat_v1',l);paint(l);
var n=body.querySelector('#c-chat-note');if(n)n.innerHTML='Offline mode - messages stay on this device.';
});
});
var si=body.querySelector('#c-chat-signin');if(si)si.addEventListener('click',function(){openAccountModal('create','Create an account to choose your public handle.');});
load();chatPoll=setInterval(load,4000);
}});
}
function openProxyModal(){
var html='<div class="c-board-row" style="margin-bottom:9px"><span class="c-app-ic" style="width:34px;height:34px;border-radius:10px;font-size:10px">IP</span><div class="c-profile-meta" style="flex:1;min-width:0"><strong>Proxy egress IP</strong><small id="c-proxy-ip">Checking...</small></div><button type="button" class="b-m-btn" id="c-proxy-copy" style="height:26px;padding:0 9px;font-size:9.5px">Copy</button></div>';
html+='<form id="c-proxy-go" style="display:flex;gap:6px;margin-bottom:10px"><input id="c-proxy-url" class="c-chat-input" placeholder="Paste a link to open through the proxy..." spellcheck="false" autocomplete="off"><button type="submit" class="c-chat-send">Open</button></form>';
html+='<div class="c-grid">';
html+='<button type="button" class="c-app-card" data-proxy-act="routes"><span class="c-app-ic">R</span><span class="c-app-t"><strong>Proxy routes</strong><small>See every route Cynthia serves.</small></span></button>';
html+='<button type="button" class="c-app-card" data-proxy-act="rules"><span class="c-app-ic">S</span><span class="c-app-t"><strong>Site rules</strong><small>Per-site scripts, images and trackers.</small></span></button>';
html+='<button type="button" class="c-app-card" data-proxy-act="privacy"><span class="c-app-ic">P</span><span class="c-app-t"><strong>Privacy dashboard</strong><small>Requests, cache and tracker stats.</small></span></button>';
html+='<button type="button" class="c-app-card" data-proxy-act="whoami"><span class="c-app-ic">E</span><span class="c-app-t"><strong>What sites see</strong><small>Your IP versus the proxy egress IP.</small></span></button>';
html+='<button type="button" class="c-app-card" data-proxy-act="tools"><span class="c-app-ic">T</span><span class="c-app-t"><strong>Tools hub</strong><small>More power tools and APIs.</small></span></button>';
html+='<button type="button" class="c-app-card" data-proxy-act="theme"><span class="c-app-ic">G</span><span class="c-app-t"><strong>Appearance</strong><small>Theme, accent and backdrop options.</small></span></button>';
html+='</div><p class="b-m-note" style="margin-top:9px;line-height:1.55">Cynthia fetches pages in the cloud and rewrites them for your browser, so sites see the proxy address. It is not a VPN - avoid signing into sensitive accounts through a public proxy.</p>';
openShellModal({eyebrow:'Proxy',title:'Cynthia Proxy',sub:'Quick controls for the proxy that powers your tabs.',wide:true,body:html,onMount:function(body){
var ip='';
cFetchJSON('/api/egress').then(function(j){ip=j.ip||'';var el=body.querySelector('#c-proxy-ip');if(el)el.textContent=ip||'Unavailable';}).catch(function(){var el=body.querySelector('#c-proxy-ip');if(el)el.textContent='Unavailable';});
var cp=body.querySelector('#c-proxy-copy');if(cp)cp.addEventListener('click',function(){if(ip&&window.PX&&PX.copyText)PX.copyText(ip);else cToast('Egress IP is still loading',{error:true});});
var form=body.querySelector('#c-proxy-go');if(form)form.addEventListener('submit',function(e){
e.preventDefault();var inp=body.querySelector('#c-proxy-url');var v=String((inp&&inp.value)||'').trim();if(!v)return;
closeShellModal();if(looksUrl(v))navigateActive('/p/'+normalizeUrl(v));else navigateActive(searchPath(v,getEngine()));
});
body.querySelectorAll('[data-proxy-act]').forEach(function(b){b.addEventListener('click',function(){
var act=b.getAttribute('data-proxy-act');closeShellModal();
if(act==='routes')openRoutesPanel();
else if(act==='rules')openSiteRulesPanel();
else if(act==='privacy')openPrivacyPanel();
else if(act==='whoami')navigateActive('/whoami');
else if(act==='tools')openToolsHub();
else if(act==='theme')openThemeEditor();
});});
}});
}
function openHelpModal(){
var html='<div class="c-help-faq">';
html+='<details open><summary>What is Cynthia Browser?</summary><p>A tabbed browser shell and web proxy that runs in the cloud. You get a start page, proxy tabs, reader mode, tools and community extras in one place.</p></details>';
html+='<details><summary>How does the proxy work?</summary><p>When you open a page in Cynthia Browser, the request goes through our proxy worker instead of directly from your device. Pages are rewritten so links and assets keep loading through the proxy. It is not a VPN, so avoid logging into sensitive accounts.</p></details>';
html+='<details><summary>Where is my account stored?</summary><p>Your Cynthia account is stored securely on Cynthia servers so you can sign in on any device. No email is collected, passwords are hashed, and chat and leaderboard entries use your public handle, so pick one you are happy to share.</p></details>';
html+='<details><summary>How do I play games?</summary><p>Open the Games tile and pick a game. It launches in a new browser tab through the proxy. Game mode in the menu can help when a game uses arrow keys or WASD.</p></details>';
html+='<details><summary>How do I remove my account?</summary><p>Sign in, open your profile and choose Delete account. That removes your account on every device you signed in on, along with its leaderboard entry.</p></details>';
html+='</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button type="button" class="b-m-btn primary" id="c-help-keys">Keyboard shortcuts</button><button type="button" class="b-m-btn" id="c-help-tools">Tools hub</button><button type="button" class="b-m-btn" id="c-help-feedback">Send feedback</button></div>';
openShellModal({eyebrow:'Help',title:'Help & Q&A',sub:'Quick answers about Cynthia Browser.',wide:true,body:html,onMount:function(body){
var k=body.querySelector('#c-help-keys');if(k)k.addEventListener('click',function(){openKeys();});
var t=body.querySelector('#c-help-tools');if(t)t.addEventListener('click',function(){openToolsHub();});
var f=body.querySelector('#c-help-feedback');if(f)f.addEventListener('click',function(){openFeedbackModal();});
}});
}
function openChangelog(){
var items=[
'Night-sky start page with animated stars, a moon mark and a single Launch search bar.',
'Site-wide Cynthia accounts - sign in on any device with the same username and password, no email needed.',
'Community leaderboard ranked by time spent exploring, with a join card you can dismiss.',
'Cynthia Chat room for quick public messages, plus direct leaderboard sync and leave controls.',
'Apps hub, Games room and Proxy quick controls for routes, site rules and privacy.',
'Everything from before is still here: multi-tab browsing, reader mode, tools, offline reading and more.'
];
var html='<div class="b-m-note" style="margin-bottom:9px">Version v6.1 "Night Sky" - what changed in Cynthia Browser.</div><div class="c-help-faq">';
items.forEach(function(t){html+='<div class="c-board-row" style="align-items:flex-start;gap:8px"><span style="color:#a9e8c4;font-weight:800">+</span><span style="font-size:10.5px;line-height:1.5;color:var(--text)">'+esc(t)+'</span></div>';});
html+='</div>';
openShellModal({eyebrow:'What is new',title:'Changelog',sub:'Cynthia Browser v6.0.0 + Night Sky update.',wide:true,body:html});
}
function openFeedbackModal(){
var html='<p class="b-m-note" style="margin-bottom:9px;line-height:1.55">Found a bug? Want a feature? Tell us what would make Cynthia Browser better.</p>';
html+='<div class="c-field"><label for="c-fb-text">Your feedback</label><textarea id="c-fb-text" rows="4" maxlength="1200" placeholder="Tell us what happened or what you want to see..."></textarea></div>';
html+='<div style="display:flex;justify-content:flex-end;gap:6px;margin-top:10px"><button type="button" class="b-m-btn" id="c-fb-cancel">Cancel</button><button type="button" class="b-m-btn primary" id="c-fb-send">Send feedback</button></div>';
openShellModal({eyebrow:'Feedback',title:'Tell us what you think',sub:'Feedback is saved on this device for now.',narrow:true,body:html,onMount:function(body){
var c=body.querySelector('#c-fb-cancel');if(c)c.addEventListener('click',closeShellModal);
var s=body.querySelector('#c-fb-send');if(s)s.addEventListener('click',function(){
var ta=body.querySelector('#c-fb-text');var v=String((ta&&ta.value)||'').trim();
if(!v){cToast('Write a little feedback first.',{error:true});return;}
var list=bGet('px_c_feedback_v1',[]);if(!Array.isArray(list))list=[];
list.push({text:v,at:Date.now()});if(list.length>50)list=list.slice(-50);bSet('px_c_feedback_v1',list);
closeShellModal();cToast('Thanks - feedback saved on this device.');
});
}});
}
function openPrivacyInfo(){
openShellModal({eyebrow:'Cynthia Browser',title:'Privacy',narrow:true,body:'<div class="b-m-note" style="display:flex;flex-direction:column;gap:8px;line-height:1.65"><p>Cynthia Browser is a web proxy: pages you open in a tab are fetched by our server and rewritten so they can load in the browser shell. Sites therefore see the proxy address rather than your own.</p><p>Your Cynthia account, stats and leaderboard membership are stored on Cynthia servers so you can sign in across devices; passwords are hashed and never stored in plain text. Preferences stay on this device, and we never ask for your email or real name. Chat messages and leaderboard handles are public to other people using the community features.</p><p>Cynthia Browser is not a VPN. Avoid signing into banking, email or other sensitive accounts while browsing through a public proxy.</p><p>You can erase local data at any time by clearing site data for this origin or deleting your account from your profile.</p></div>'});
}
function openTermsInfo(){
openShellModal({eyebrow:'Cynthia Browser',title:'Terms',narrow:true,body:'<div class="b-m-note" style="display:flex;flex-direction:column;gap:8px;line-height:1.65"><p>Use Cynthia Browser for lawful browsing and keep chat messages friendly. You are responsible for what you search for, open and send.</p><p>Accounts are site-wide and stay signed in on each device where you use them until you sign out or delete the account. Keep your password safe - anyone with it can sign in to your account on another device.</p><p>Games and third-party sites open through the proxy remain the responsibility of their own owners and are subject to their terms. The service is provided as-is without guarantees of availability.</p></div>'});
}
function cInitBanner(){
var b=document.getElementById('c-banner');if(!b)return;
try{if(localStorage.getItem('px_c_banner_v1')==='1')b.hidden=true;}catch(e){}
var x=document.getElementById('c-banner-x');
if(x)x.addEventListener('click',function(){b.hidden=true;try{localStorage.setItem('px_c_banner_v1','1');}catch(e){}});
var btn=document.getElementById('c-banner-btn');if(btn)btn.addEventListener('click',openChangelog);
}
function cInitWelcome(){
var w=document.getElementById('c-welcome');if(!w)return;
var dismissed=false;try{dismissed=!!localStorage.getItem('px_c_welcome_v1');}catch(e){}
if(dismissed||cIsJoined())return;
setTimeout(function(){
if(!document.getElementById('cosmic'))return;
var d=false;try{d=!!localStorage.getItem('px_c_welcome_v1');}catch(e){}
if(d||cIsJoined())return;
w.hidden=false;cFitLanding();
},800);
var no=document.getElementById('c-welcome-no');var yes=document.getElementById('c-welcome-yes');var rem=document.getElementById('c-welcome-remember');
if(no)no.addEventListener('click',function(){
if(rem&&rem.checked){try{localStorage.setItem('px_c_welcome_v1','dismissed');}catch(e){}}
w.hidden=true;cFitLanding();
});
if(yes)yes.addEventListener('click',function(){
if(rem&&rem.checked){try{localStorage.setItem('px_c_welcome_v1','joined');}catch(e){}}
w.hidden=true;cJoinLeaderboard();cFitLanding();
});
}
function cFitLanding(){
var cos=document.getElementById('cosmic');if(!cos)return;
cos.classList.remove('c-tight','c-tighter');
if(cos.scrollHeight>cos.clientHeight+1)cos.classList.add('c-tight');
if(cos.scrollHeight>cos.clientHeight+1)cos.classList.add('c-tighter');
}
function cBindNav(){
function byId(id){return document.getElementById(id);}
var brand=byId('c-home-brand');
if(brand)brand.addEventListener('click',function(e){
if(e.target&&e.target.closest&&e.target.closest('#c-brand-ver')){openChangelog();return;}
var q=byId('q');if(q){q.focus();if(q.select)q.select();}
});
var ver=byId('c-brand-ver');if(ver)ver.addEventListener('click',function(e){e.stopPropagation();openChangelog();});
var sign=byId('c-signin');if(sign)sign.addEventListener('click',function(){if(cCurrentAccount())openProfileModal();else openAccountModal('signin');});
var theme=byId('c-theme');if(theme)theme.addEventListener('click',function(){
var cur='dark';try{cur=localStorage.getItem('px_theme')||'dark';}catch(e){}
var next=cur==='dark'?'light':'dark';
try{if(window.PX&&PX.setTheme)PX.setTheme(next);else{localStorage.setItem('px_theme',next);document.documentElement.setAttribute('data-theme',next);}}catch(e){}
});
var shield=byId('c-shield');if(shield)shield.addEventListener('click',function(){try{openPrivacyPanel();}catch(e){openPrivacyInfo();}});
var palette=byId('c-palette');if(palette)palette.addEventListener('click',function(){try{if(window.PX&&PX.openPalette)PX.openPalette();}catch(e){}});
var settings=byId('c-settings');if(settings)settings.addEventListener('click',function(){try{openThemeEditor();}catch(e){}});
var tools=byId('c-nav-tools');if(tools)tools.addEventListener('click',function(){try{openToolsHub();}catch(e){}});
var help=byId('c-nav-help');if(help)help.addEventListener('click',openHelpModal);
var feedback=byId('c-nav-feedback');if(feedback)feedback.addEventListener('click',openFeedbackModal);
var fp=byId('c-foot-privacy');if(fp)fp.addEventListener('click',openPrivacyInfo);
var ft=byId('c-foot-terms');if(ft)ft.addEventListener('click',openTermsInfo);
var fab=byId('c-chat-fab');if(fab)fab.addEventListener('click',openChatModal);
document.querySelectorAll('[data-c-tool]').forEach(function(btn){
btn.addEventListener('click',function(){
var tool=btn.getAttribute('data-c-tool');
if(tool==='apps')openAppsModal();
else if(tool==='games')openGamesModal();
else if(tool==='chat')openChatModal();
else if(tool==='leaderboard')openLeaderboardModal();
else if(tool==='proxy')openProxyModal();
else if(tool==='download')openDownloadAppModal();
else if(tool==='settings'){try{openThemeEditor();}catch(e){}}
});
});
}
function cInitStars(){
var cv=document.getElementById('c-stars');if(cv&&cv.getContext)cMountStars(cv,document,window,false);
var scv=document.getElementById('b-shell-stars');if(scv&&scv.getContext)cMountStars(scv,document,window,true);
}
function cMountStars(cv,doc,win,standalone){
doc=doc||document;win=win||window;
if(!cv||!cv.getContext||cv.__cStarsMounted)return;
cv.__cStarsMounted=true;
var ctx=cv.getContext('2d');if(!ctx)return;
var reduce=false;try{reduce=!!(win.matchMedia&&win.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){}
function nextRAF(fn){try{return (win.requestAnimationFrame||window.requestAnimationFrame)(fn);}catch(e){return 0;}}
var W=0,H=0,DPR=1,lastW=0,lastH=0,lastDPR=0,stars=[],nodes=[],trail=[],ripples=[],shooters=[],nextShoot=0,raf=0,lastT=0;
var ptr={x:0,y:0,cx:0,cy:0,active:false};
function build(){
var count=Math.round(Math.max(60,Math.min(130,(W*H)/11000)));stars=[];
for(var i=0;i<count;i++){var ang=Math.random()*6.283;var spd=0.025+Math.random()*0.065;stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.2+0.25,p:Math.random()*6.28,s:Math.random()*1.4+0.4,dx:Math.cos(ang)*spd,dy:Math.sin(ang)*spd});}
var nn=Math.round(Math.max(12,Math.min(20,W/70)));nodes=[];
for(var j=0;j<nn;j++){
var hx=14+Math.random()*Math.max(28,W-28),hy=14+Math.random()*Math.max(28,H-28);
nodes.push({x:hx,y:hy,hx:hx,hy:hy,r:Math.random()*1.5+0.8,p:Math.random()*6.28,ph:Math.random()*6.28,amp:3+Math.random()*4});
}
}
function measure(){
var r=cv.getBoundingClientRect();
var w=Math.round(r.width||0),h=Math.round(r.height||0);
if(!w||!h){
if(standalone){w=win.innerWidth||doc.documentElement.clientWidth||doc.body.clientWidth;h=win.innerHeight||doc.documentElement.clientHeight||doc.body.clientHeight;}
else{var host=cv.parentElement||doc.body;w=host.clientWidth||win.innerWidth;h=host.clientHeight||win.innerHeight;}
}
W=Math.max(1,w);H=Math.max(1,h);
}
function resize(){
measure();
var dpr=Math.min(win.devicePixelRatio||1,2);
if(W===lastW&&H===lastH&&dpr===lastDPR)return;
lastW=W;lastH=H;lastDPR=dpr;DPR=dpr;
cv.width=Math.max(1,Math.round(W*DPR));cv.height=Math.max(1,Math.round(H*DPR));
ctx.setTransform(DPR,0,0,DPR,0,0);build();trail=[];ripples=[];shooters=[];nextShoot=0;
if(ptr.active)remapPointer();
}
function remapPointer(){
if(!ptr.active)return;
var r=cv.getBoundingClientRect();
if(!r.width||!r.height)return;
ptr.x=Math.max(0,Math.min(W,(ptr.cx-r.left)*(W/r.width)));
ptr.y=Math.max(0,Math.min(H,(ptr.cy-r.top)*(H/r.height)));
}
function pointerPos(e){
var r=cv.getBoundingClientRect();
var rw=r.width||W,rh=r.height||H;
return {
x:Math.max(0,Math.min(W,(e.clientX-r.left)*(W/rw))),
y:Math.max(0,Math.min(H,(e.clientY-r.top)*(H/rh)))
};
}
function topClip(){
if(!standalone||cv.id!=='b-shell-stars')return 0;
var ch=doc.querySelector('.browser-chrome');
if(!ch)return 0;
try{var cs=win.getComputedStyle?win.getComputedStyle(ch):null;if(cs&&(cs.display==='none'||cs.visibility==='hidden'))return 0;}catch(e){}
var r=ch.getBoundingClientRect();
if(!r||r.height<=0)return 0;
var cr=cv.getBoundingClientRect();
var rh=cr.height||H;
var y=r.bottom-cr.top;
if(rh>0)y=y*(H/rh);
return Math.max(0,Math.min(H,y));
}
function onMove(e){
if(e&&typeof e.clientX==='number'){ptr.cx=e.clientX;ptr.cy=e.clientY;}
var p=pointerPos(e);
if(ptr.active&&!reduce){
var dx=p.x-ptr.x,dy=p.y-ptr.y;
if(dx*dx+dy*dy>36){
trail.push({x:p.x,y:p.y,vx:(Math.random()-0.5)*18,vy:(Math.random()-0.5)*18,life:1,ttl:0.65+Math.random()*0.4,r:Math.random()*1.3+0.45});
if(trail.length>28)trail.shift();
}
}
ptr.x=p.x;ptr.y=p.y;ptr.active=true;
if(reduce&&!raf)draw(0);
}
function onLeave(){ptr.active=false;}
function onDown(e){
if(e&&typeof e.clientX==='number'){ptr.cx=e.clientX;ptr.cy=e.clientY;}
var p=pointerPos(e);
ptr.x=p.x;ptr.y=p.y;ptr.active=true;
if(reduce)return;
ripples.push({x:p.x,y:p.y,age:0,dur:1.2,max:Math.min(W,H)*0.14+74});
if(ripples.length>4)ripples.shift();
for(var j=0;j<12;j++){
var a=Math.PI*2*j/12+Math.random()*0.34;
var sp=22+Math.random()*34;
trail.push({x:p.x,y:p.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,ttl:0.85+Math.random()*0.55,r:Math.random()*1.2+0.9,glow:true});
}
}
function draw(t){
raf=0;if(!cv.isConnected)return;if(!standalone&&cv.offsetParent===null)return;
ctx.clearRect(0,0,W,H);
var now=t||0;
var dt=0;
if(!reduce){
if(!lastT||now<lastT)lastT=now;
dt=Math.min(0.05,Math.max(0.001,(now-lastT)/1000));
lastT=now;
}
var clipTop=topClip();
var ptrIn=ptr.active&&ptr.y>=clipTop;
for(var i=0;i<stars.length;i++){
var st=stars[i];var tw=0.45+0.55*(0.5+0.5*Math.sin(now*0.001*st.s+st.p));
if(!reduce){st.x+=st.dx;st.y+=st.dy;if(st.x<-2)st.x=W+2;if(st.x>W+2)st.x=-2;if(st.y<-2)st.y=H+2;if(st.y>H+2)st.y=-2;}
var sx=st.x,sy=st.y;
var near=0;
if(ptrIn&&sy>=clipTop){
var sdx=sx-ptr.x,sdy=sy-ptr.y;var sd=Math.sqrt(sdx*sdx+sdy*sdy);
var linkR=Math.min(172,Math.max(W,H)*0.19);
if(sd<linkR){
near=1-sd/linkR;
ctx.strokeStyle='rgba(176,190,255,'+(near*0.36).toFixed(3)+')';
ctx.lineWidth=0.55+near*0.38;
ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ptr.x,ptr.y);ctx.stroke();
}
}
var att=tw*0.55+near*0.5;
ctx.beginPath();ctx.arc(sx,sy,st.r+near*0.55,0,6.283);ctx.fillStyle='rgba(214,224,255,'+(Math.min(1,att)).toFixed(3)+')';ctx.fill();
}
if(clipTop>0){ctx.save();ctx.beginPath();ctx.rect(0,clipTop,W,H-clipTop);ctx.clip();}
for(var ti=trail.length-1;ti>=0;ti--){
var tr=trail[ti];
if(!reduce){
tr.x+=tr.vx*dt;tr.y+=tr.vy*dt;
var td=Math.pow(tr.glow?0.42:0.12,dt);
tr.vx*=td;tr.vy*=td;
tr.life-=dt/(tr.ttl||0.8);
}
if(tr.life<=0){trail.splice(ti,1);continue;}
var ta=Math.pow(tr.life,1.35);
if(tr.glow){
ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r*3.4*(0.45+0.55*tr.life),0,6.283);
ctx.fillStyle='rgba(178,194,255,'+(ta*0.13).toFixed(3)+')';ctx.fill();
}
ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r*(0.38+0.62*tr.life),0,6.283);
ctx.fillStyle='rgba(206,218,255,'+(ta*0.58).toFixed(3)+')';ctx.fill();
}
if(!reduce){
if(!nextShoot)nextShoot=now+1600+Math.random()*3200;
if(now>nextShoot&&shooters.length<2){
var fromLeft=Math.random()<0.5;
var spd=7.5+Math.random()*4.5;
shooters.push({x:fromLeft?-90:W+90,y:Math.random()*H*0.52,vx:(fromLeft?1:-1)*spd,vy:2+Math.random()*2.2,life:1,fade:1/(42+Math.random()*40),w:1.8+Math.random()*1.2,tail:15+Math.random()*10});
nextShoot=now+4200+Math.random()*7600;
}
}
for(var si=shooters.length-1;si>=0;si--){
var sh=shooters[si];
if(!reduce){sh.x+=sh.vx;sh.y+=sh.vy;sh.life-=sh.fade;}
if(sh.life<=0||sh.x<-180||sh.x>W+180||sh.y>H+120){shooters.splice(si,1);continue;}
var tx2=sh.x-sh.vx*sh.tail,ty2=sh.y-sh.vy*sh.tail;
var sg=ctx.createLinearGradient(sh.x,sh.y,tx2,ty2);
sg.addColorStop(0,'rgba(255,255,255,'+(0.95*Math.min(1,sh.life*1.6)).toFixed(3)+')');
sg.addColorStop(0.38,'rgba(200,214,255,'+(0.55*Math.min(1,sh.life*1.5)).toFixed(3)+')');
sg.addColorStop(1,'rgba(150,170,255,0)');
ctx.strokeStyle=sg;ctx.lineWidth=sh.w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sh.x,sh.y);ctx.lineTo(tx2,ty2);ctx.stroke();
var hg=ctx.createRadialGradient(sh.x,sh.y,0,sh.x,sh.y,11);
hg.addColorStop(0,'rgba(255,255,255,'+(0.9*sh.life).toFixed(3)+')');
hg.addColorStop(0.42,'rgba(190,205,255,'+(0.42*sh.life).toFixed(3)+')');
hg.addColorStop(1,'rgba(150,170,255,0)');
ctx.fillStyle=hg;ctx.beginPath();ctx.arc(sh.x,sh.y,11,0,6.283);ctx.fill();
}
for(var ri=ripples.length-1;ri>=0;ri--){
var rp=ripples[ri];
if(reduce){ripples.splice(ri,1);continue;}
rp.age+=dt;
var rpP=Math.min(1,rp.age/rp.dur);
if(rpP>=1){ripples.splice(ri,1);continue;}
var rpE=1-Math.pow(1-rpP,2);
var rpR=6+(rp.max-6)*rpE;
var rpFade=Math.pow(1-rpP,1.8);
ctx.strokeStyle='rgba(196,208,255,'+(rpFade*0.46).toFixed(3)+')';
ctx.lineWidth=0.35+1.15*(1-rpP);
ctx.beginPath();ctx.arc(rp.x,rp.y,rpR,0,6.283);ctx.stroke();
var rpP2=Math.max(0,Math.min(1,(rp.age-0.14)/rp.dur));
if(rpP2>0&&rpP2<1){
var rpE2=1-Math.pow(1-rpP2,2);
var rpFade2=Math.pow(1-rpP2,1.8);
ctx.strokeStyle='rgba(168,183,255,'+(rpFade2*0.24).toFixed(3)+')';
ctx.lineWidth=0.3+0.85*(1-rpP2);
ctx.beginPath();ctx.arc(rp.x,rp.y,4+(rp.max*0.66-4)*rpE2,0,6.283);ctx.stroke();
}
if(rpP<0.62){
var flash=Math.pow(1-rpP/0.62,2.1);
var fR=34+rp.max*0.12;
var fg=ctx.createRadialGradient(rp.x,rp.y,0,rp.x,rp.y,fR);
fg.addColorStop(0,'rgba(236,241,255,'+(flash*0.42).toFixed(3)+')');
fg.addColorStop(0.4,'rgba(178,192,255,'+(flash*0.2).toFixed(3)+')');
fg.addColorStop(1,'rgba(150,165,255,0)');
ctx.fillStyle=fg;ctx.beginPath();ctx.arc(rp.x,rp.y,fR,0,6.283);ctx.fill();
}
}
var maxD=Math.min(W,H)*0.24+48;
for(var a=0;a<nodes.length;a++){
var n=nodes[a];
if(!reduce){
var tx=n.hx+Math.sin(now*0.00034+n.ph)*n.amp+Math.sin(now*0.00013+n.ph*2.1)*2.2;
var ty=n.hy+Math.cos(now*0.00029+n.ph*1.6)*n.amp+Math.cos(now*0.00011+n.ph*1.3)*2;
if(ptrIn){
var pdx=ptr.x-tx,pdy=ptr.y-ty;var pd=Math.sqrt(pdx*pdx+pdy*pdy)||1;
var localR=Math.min(W,H)*0.32+70;
if(pd<localR){
var pull=(1-pd/localR)*7;
tx+=pdx/pd*pull;ty+=pdy/pd*pull;
}
}
var ox=tx-n.hx,oy=ty-n.hy;var od=Math.sqrt(ox*ox+oy*oy);var maxOff=13;
if(od>maxOff){tx=n.hx+ox/od*maxOff;ty=n.hy+oy/od*maxOff;}
n.x+=(tx-n.x)*0.085;n.y+=(ty-n.y)*0.085;
n.x=Math.max(4,Math.min(W-4,n.x));n.y=Math.max(4,Math.min(H-4,n.y));
}
for(var b=a+1;b<nodes.length;b++){
var m=nodes[b];var dx=m.x-n.x,dy=m.y-n.y;var d=Math.sqrt(dx*dx+dy*dy);
if(d<maxD){var breathe=0.72+0.28*Math.sin(now*0.00085+a*1.7+b*0.9);var al=(1-d/maxD)*0.18*breathe;ctx.strokeStyle='rgba(168,180,255,'+al.toFixed(3)+')';ctx.lineWidth=0.65+breathe*0.22;ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(m.x,m.y);ctx.stroke();}
}
var pulse=0.55+0.45*Math.sin(now*0.0011+n.p);
var glow=0;
if(ptrIn){
var cdx=ptr.x-n.x,cdy=ptr.y-n.y;var cd=Math.sqrt(cdx*cdx+cdy*cdy)||1;
var connR=Math.min(Math.max(W,H)*0.34,300);
if(cd<connR){
var cf=1-cd/connR;
var grad=ctx.createLinearGradient(n.x,n.y,ptr.x,ptr.y);
grad.addColorStop(0,'rgba(155,170,255,'+(cf*0.32).toFixed(3)+')');
grad.addColorStop(0.55,'rgba(196,208,255,'+(cf*0.55).toFixed(3)+')');
grad.addColorStop(1,'rgba(244,246,255,'+(cf*0.86).toFixed(3)+')');
ctx.strokeStyle=grad;ctx.lineWidth=0.6+cf*1.1;
ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(ptr.x,ptr.y);ctx.stroke();
glow=cf;
}
}
if(glow>0){
var hg=ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,4+glow*14);
hg.addColorStop(0,'rgba(222,230,255,'+(0.38*glow).toFixed(3)+')');
hg.addColorStop(1,'rgba(170,185,255,0)');
ctx.fillStyle=hg;ctx.beginPath();ctx.arc(n.x,n.y,4+glow*14,0,6.283);ctx.fill();
}
ctx.beginPath();ctx.arc(n.x,n.y,n.r+glow*0.85,0,6.283);
ctx.fillStyle='rgba(232,238,255,'+(0.55*pulse+0.2+glow*0.25).toFixed(3)+')';ctx.fill();
}
if(ptrIn){
var hR=118;
var rg=ctx.createRadialGradient(ptr.x,ptr.y,0,ptr.x,ptr.y,hR);
rg.addColorStop(0,'rgba(196,206,255,0.2)');
rg.addColorStop(0.35,'rgba(145,160,255,0.08)');
rg.addColorStop(1,'rgba(130,145,255,0)');
ctx.fillStyle=rg;ctx.beginPath();ctx.arc(ptr.x,ptr.y,hR,0,6.283);ctx.fill();
var spin=(now||0)*0.0011;
ctx.strokeStyle='rgba(210,220,255,0.22)';ctx.lineWidth=0.8;
ctx.beginPath();ctx.arc(ptr.x,ptr.y,15+Math.sin((now||0)*0.003)*2,spin,spin+1.2);ctx.stroke();
ctx.beginPath();ctx.arc(ptr.x,ptr.y,20+Math.cos((now||0)*0.0024)*2,spin+2.2,spin+3.3);ctx.stroke();
var cg=ctx.createRadialGradient(ptr.x,ptr.y,0,ptr.x,ptr.y,8);
cg.addColorStop(0,'rgba(255,255,255,0.98)');
cg.addColorStop(0.35,'rgba(208,218,255,0.7)');
cg.addColorStop(1,'rgba(160,175,255,0)');
ctx.fillStyle=cg;ctx.beginPath();ctx.arc(ptr.x,ptr.y,8,0,6.283);ctx.fill();
ctx.beginPath();ctx.arc(ptr.x,ptr.y,2,0,6.283);ctx.fillStyle='rgba(255,255,255,0.96)';ctx.fill();
}
if(clipTop>0)ctx.restore();
(function(){
var fadeTop=clipTop>0?clipTop:0;
var fadeH=Math.max(64,Math.min(112,H*0.15));
var fadeG=ctx.createLinearGradient(0,fadeTop,0,fadeTop+fadeH);
fadeG.addColorStop(0,'rgba(0,0,0,1)');
fadeG.addColorStop(0.35,'rgba(0,0,0,0.6)');
fadeG.addColorStop(0.7,'rgba(0,0,0,0.2)');
fadeG.addColorStop(1,'rgba(0,0,0,0)');
ctx.save();
ctx.globalCompositeOperation='destination-out';
ctx.fillStyle=fadeG;
ctx.fillRect(0,fadeTop,W,fadeH);
ctx.restore();
})();
if(!reduce)raf=nextRAF(draw);
}
resize();
if(standalone){
doc.addEventListener('pointermove',onMove,{passive:true});
doc.addEventListener('pointerdown',onDown,{passive:true});
try{doc.documentElement.addEventListener('pointerleave',onLeave,{passive:true});}catch(e){}
try{win.addEventListener('blur',onLeave);}catch(e){}
}else{
var host=cv.parentElement||doc;
host.addEventListener('pointermove',onMove,{passive:true});
host.addEventListener('pointerenter',onMove,{passive:true});
host.addEventListener('pointerleave',onLeave,{passive:true});
host.addEventListener('pointercancel',onLeave,{passive:true});
host.addEventListener('pointerdown',onDown,{passive:true});
}
win.addEventListener('resize',function(){resize();if(reduce)draw(0);else if(!raf)raf=nextRAF(draw);});
try{
if(win.ResizeObserver){
var ro=new win.ResizeObserver(function(){resize();if(reduce)draw(0);else if(!raf)raf=nextRAF(draw);});
ro.observe(cv);
if(!standalone){var hp=cv.parentElement;if(hp&&hp!==cv)ro.observe(hp);}
}
}catch(e){}
try{
var mqDpr=win.matchMedia?win.matchMedia('(resolution: '+Math.min(win.devicePixelRatio||1,2)+'dppx)'):null;
if(mqDpr&&mqDpr.addEventListener)mqDpr.addEventListener('change',function(){resize();if(reduce)draw(0);else if(!raf)raf=nextRAF(draw);});
}catch(e){}
if(reduce)draw(0);else raf=nextRAF(draw);
if(!standalone){
try{
var hostEl=doc.getElementById('browser')||doc.documentElement;
var mo=new win.MutationObserver(function(){
resize();
if(cv.offsetParent!==null&&!reduce&&!raf){raf=nextRAF(draw);}
else if(reduce)draw(0);
});
mo.observe(hostEl,{attributes:true,attributeFilter:['class']});
}catch(e){}
}
}
function cMountMeteorLayer(){
var cv=document.getElementById('b-meteor-layer');if(!cv||!cv.getContext||cv.__cMeteorMounted)return;
cv.__cMeteorMounted=true;
var ctx=cv.getContext('2d');if(!ctx)return;
var reduce=false;try{reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){}
var W=0,H=0,DPR=1,lastW=0,lastH=0,lastDPR=0,lastT=0,nextMeteor=0,meteor=null,raf=0;
function active(){
if(state.home||reduce)return false;
var at=activeTab();if(!at||!at.url)return false;
return isInternal(at.url);
}
function measure(){
var host=cv.parentElement||document.body;
var r=host.getBoundingClientRect();
W=Math.max(1,Math.round(r.width||window.innerWidth));
H=Math.max(1,Math.round(r.height||window.innerHeight));
var dpr=Math.min(window.devicePixelRatio||1,2);
if(W!==lastW||H!==lastH||dpr!==lastDPR){
lastW=W;lastH=H;lastDPR=dpr;DPR=dpr;
cv.width=Math.max(1,Math.round(W*DPR));cv.height=Math.max(1,Math.round(H*DPR));
ctx.setTransform(DPR,0,0,DPR,0,0);
}
}
function spawn(now){
var left=Math.random()<0.5;
var speedX=Math.max(520,Math.min(1250,W/(1.1+Math.random()*0.55)));
var slope=0.22+Math.random()*0.36;
var speedY=speedX*slope;
var startY=Math.random()*H*0.42;
meteor={x:left?-170:W+170,y:startY,vx:(left?1:-1)*speedX,vy:speedY,tail:130+Math.random()*150,w:1.9+Math.random()*1.2,life:1};
nextMeteor=now+4500+Math.random()*8500;
}
function frame(t){
raf=0;if(!cv.isConnected)return;
var now=t||performance.now();
var dt=Math.min(0.06,lastT?(now-lastT)/1000:0.016);lastT=now;
measure();
if(!active()){
if(cv.style.display!=='none'){cv.style.display='none';ctx.clearRect(0,0,W,H);}
meteor=null;nextMeteor=now+1200+Math.random()*2800;
raf=requestAnimationFrame(frame);return;
}
if(cv.style.display!=='block'){
cv.style.display='block';cv.width=Math.max(1,Math.round(W*DPR));cv.height=Math.max(1,Math.round(H*DPR));ctx.setTransform(DPR,0,0,DPR,0,0);
}
ctx.clearRect(0,0,W,H);
if(!nextMeteor)nextMeteor=now+1200+Math.random()*2800;
if(!meteor&&now>=nextMeteor)spawn(now);
if(meteor){
meteor.x+=meteor.vx*dt;meteor.y+=meteor.vy*dt;meteor.life-=dt*0.55;
if(meteor.life<=0||meteor.x<-300||meteor.x>W+300||meteor.y>H+260){meteor=null;}
else{
var mag=Math.sqrt(meteor.vx*meteor.vx+meteor.vy*meteor.vy)||1;
var tx=meteor.x-meteor.vx/mag*meteor.tail,ty=meteor.y-meteor.vy/mag*meteor.tail;
var grd=ctx.createLinearGradient(meteor.x,meteor.y,tx,ty);
grd.addColorStop(0,'rgba(255,255,255,'+(0.95*Math.min(1,meteor.life*1.7)).toFixed(3)+')');
grd.addColorStop(0.35,'rgba(200,214,255,'+(0.55*Math.min(1,meteor.life*1.5)).toFixed(3)+')');
grd.addColorStop(1,'rgba(150,170,255,0)');
ctx.strokeStyle=grd;ctx.lineWidth=meteor.w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(meteor.x,meteor.y);ctx.lineTo(tx,ty);ctx.stroke();
var hg=ctx.createRadialGradient(meteor.x,meteor.y,0,meteor.x,meteor.y,12);
hg.addColorStop(0,'rgba(255,255,255,'+(0.92*meteor.life).toFixed(3)+')');
hg.addColorStop(0.4,'rgba(190,205,255,'+(0.42*meteor.life).toFixed(3)+')');
hg.addColorStop(1,'rgba(150,170,255,0)');
ctx.fillStyle=hg;ctx.beginPath();ctx.arc(meteor.x,meteor.y,12,0,6.283);ctx.fill();
}
}
raf=requestAnimationFrame(frame);
}
window.addEventListener('resize',function(){lastW=0;});
try{
var mo=new MutationObserver(function(){lastW=0;});
mo.observe(document.getElementById('browser')||document.documentElement,{attributes:true,attributeFilter:['class']});
}catch(e){}
if(reduce){cv.style.display='none';return;}
raf=requestAnimationFrame(frame);
}
function cMoonPhase(d){
var ref=Date.UTC(2000,0,6,18,14,0);var syn=29.530588853;
var days=((d?d.getTime():Date.now())-ref)/86400000;var phase=((days%syn)+syn)%syn;var frac=phase/syn;
var names=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
var idx=Math.floor((frac*8)+0.5)%8;var lit=Math.round((1-Math.cos(2*Math.PI*frac))/2*100);
return {name:names[idx],lit:lit};
}
function cUpdateNewTabClock(){
var te=document.getElementById('nt-time');if(!te)return;
var d=new Date();var h=d.getHours();var hr=h%12;if(hr===0)hr=12;var mm=String(d.getMinutes()).padStart(2,'0');
te.textContent=hr+':'+mm+' '+(h<12?'AM':'PM');
var de=document.getElementById('nt-date');
if(de){var ds='';try{ds=d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});}catch(e){ds=d.toDateString();}var mp=cMoonPhase(d);de.textContent=ds+' · '+mp.name+', '+mp.lit+'% lit';}
}
function cBindNewTab(){
var ntForm=document.getElementById('nt-search');
if(ntForm&&!ntForm.__cBound){
ntForm.__cBound=true;
var engineSel=ntForm.querySelector('select[name=engine]');
if(engineSel){try{var saved=getEngine();if(saved)engineSel.value=saved;}catch(e){}engineSel.addEventListener('change',function(){try{localStorage.setItem(ENGINE_STORE,engineSel.value);}catch(e){}});}
ntForm.addEventListener('submit',function(e){
e.preventDefault();var inp=document.getElementById('nt-q');var v=String((inp&&inp.value)||'').trim();if(!v)return;
try{if(window.PX&&PX.addHistory&&!(window.PX.isIncognito&&PX.isIncognito()))PX.addHistory(v,looksUrl(v)?'url':'search');}catch(err){}
var bng=parseBang(v);
if(bng)navigateActive(v7BangTarget(bng));else if(looksUrl(v))navigateActive('/p/'+normalizeUrl(v));else navigateActive(searchPath(v,getEngine()));
});
}
document.querySelectorAll('[data-nt-url]').forEach(function(sc){
if(sc.__cBound)return;sc.__cBound=true;
sc.addEventListener('click',function(){var u=sc.getAttribute('data-nt-url');if(u)navigateActive('/p/'+normalizeUrl(u));});
});
}
function cBoot(){
if(!document.getElementById('cosmic'))return;
cInitStars();
if(typeof cMountMeteorLayer==='function')cMountMeteorLayer();
cBindNav();
cBindNewTab();
cUpdateNewTabClock();
cInitBanner();
cUpdateAccountUI();
cRefreshAccount();
cInitWelcome();
cFitLanding();
window.addEventListener('resize',function(){cFitLanding();});
setInterval(cUpdateNewTabClock,5000);
setInterval(cTickTime,15000);
setInterval(function(){if(cIsJoined())cSyncBoard(true);},120000);
setInterval(function(){if(cCurrentAccount()&&cServerSynced)cSyncAccountProfile();},300000);
setInterval(function(){if(cCurrentAccount()&&cServerSynced)cSyncCloud(true);},300000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&cCurrentAccount()&&cServerSynced)cRefreshAccount();});
}
try{cBoot();}catch(e){}
function v7Toast(msg,opts){try{if(window.PX&&PX.toast)PX.toast(msg,opts||{});}catch(e){}}
function v7Pad2(n){n=Number(n)||0;return n<10?'0'+n:String(n);}
function v7FmtTime(ts){var d=new Date(ts);return v7Pad2(d.getHours())+':'+v7Pad2(d.getMinutes())+':'+v7Pad2(d.getSeconds());}
function v7FmtShort(ts){var d=new Date(ts);return v7Pad2(d.getHours())+':'+v7Pad2(d.getMinutes());}
var V7_SMART_KEY='px_smart_route_v1';
function v7SmartCfg(){
var c=bGet(V7_SMART_KEY,null);
if(!c||typeof c!=='object')c={};
if(typeof c.enabled!=='boolean')c.enabled=false;
if(typeof c.autoSwitch!=='boolean')c.autoSwitch=false;
if(typeof c.route!=='string')c.route='';
if(typeof c.name!=='string')c.name='';
if(typeof c.base!=='string')c.base='';
c.ms=Number(c.ms)||0;c.at=Number(c.at)||0;
return c;
}
function v7SaveSmart(c){bSet(V7_SMART_KEY,c);}
function v7PingBase(base,timeoutMs){
return new Promise(function(resolve){
var start=0;try{start=performance.now();}catch(e){start=Date.now();}
var ctrl=null;try{ctrl=new AbortController();}catch(e){}
var timer=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}resolve({ok:false,ms:0,ip:''});},timeoutMs||5200);
var done=false;
function finish(res){if(done)return;done=true;clearTimeout(timer);resolve(res);}
try{
fetch(String(base).replace(/\/$/,'')+'/api/egress?routeping='+Date.now(),{cache:'no-store',signal:ctrl?ctrl.signal:undefined})
.then(function(r){return r.json();})
.then(function(d){
var ms=0;try{ms=Math.round(performance.now()-start);}catch(e){ms=Date.now()-start;}
finish({ok:true,ms:ms,ip:(d&&d.ip)||''});
}).catch(function(){finish({ok:false,ms:0,ip:''});});
}catch(e){finish({ok:false,ms:0,ip:''});}
});
}
function v7SmartScan(cb){
var routes=shellRoutes();
var results=[];var left=routes.length;
if(!left){if(cb)cb([],null);return;}
routes.forEach(function(r){
v7PingBase(r.base).then(function(res){
results.push({route:r,ok:res.ok,ms:res.ms,ip:res.ip});
left--;
if(left<=0){
results.sort(function(a,b){
if(a.ok!==b.ok)return a.ok?-1:1;
return (a.ms||99999)-(b.ms||99999);
});
var best=null;for(var i=0;i<results.length;i++){if(results[i].ok){best=results[i];break;}}
var cfg=v7SmartCfg();cfg.at=Date.now();
if(best){cfg.route=best.route.id;cfg.name=best.route.name;cfg.base=best.route.base;cfg.ms=best.ms;}
v7SaveSmart(cfg);
if(cb)cb(results,best);
}
});
});
}
function v7SmartTick(){
var cfg=v7SmartCfg();
if(!cfg.enabled)return;
function run(){
v7SmartScan(function(results,best){
if(!best||!cfg.enabled)return;
var current=v7CurrentRoute();
var curRes=null;
for(var i=0;i<results.length;i++){if(results[i].route.id===current.id){curRes=results[i];break;}}
if(cfg.autoSwitch&&best&&best.route.base!==location.origin){
var down=curRes&&!curRes.ok;
var slow=curRes&&curRes.ok&&curRes.ms>Math.max(2600,best.ms*3+700);
var lastSwitch=0;try{lastSwitch=Number(localStorage.getItem('px_v7_auto_switch_at')||0);}catch(e){}
if((down||slow)&&Date.now()-lastSwitch>10*60*1000){
try{localStorage.setItem('px_v7_auto_switch_at',String(Date.now()));}catch(e){}
v7Toast('Smart Route: '+current.name+(down?' is down':' is slow')+' — auto-failing over to '+best.route.name+' ('+best.ms+' ms)',{duration:3000});
setTimeout(function(){try{location.href=best.route.base.replace(/\/$/,'')+'/';}catch(e){}},900);
return;
}
}
if(curRes&&!curRes.ok&&cfg.failover!==false){
v7Toast('Smart Route: '+current.name+' looks unreachable. Fastest is '+best.route.name+' ('+best.ms+' ms)',{duration:3000});
}
});
}
if(Date.now()-(cfg.at||0)>90000)run();
}
function openSmartRoutePanel(){
var cfg=v7SmartCfg();
var html='<p class="b-m-note">Smart Route tests every proxy route in the background, keeps the fastest healthy one and can fail over when your current route stops answering. It never sends your traffic anywhere except the routes you already see in the 3D Earth switcher.</p>'+
'<div class="b-m-section"><div class="b-m-title">Smart routing</div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Enable Smart Route</strong><small>Background health checks &amp; failover alerts</small></div><button type="button" class="b-m-toggle'+(cfg.enabled?' on':'')+'" id="b-v7-smart-on"></button></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Auto-switch on outage</strong><small>Reload this browser on the fastest route if the current one is unreachable</small></div><button type="button" class="b-m-toggle'+(cfg.autoSwitch?' on':'')+'" id="b-v7-smart-auto"></button></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Failover alerts</strong><small>Toast when the current route fails a health check</small></div><button type="button" class="b-m-toggle'+(cfg.failover!==false?' on':'')+'" id="b-v7-smart-alerts"></button></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-smart-scan">Test all routes now</button><button type="button" class="b-m-btn" id="b-v7-smart-use">Use fastest route</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Route latency</div><div class="b-m-list" id="b-v7-smart-list"><div class="b-m-empty">Testing routes…</div></div></div>'+
'<p class="b-m-note" id="b-v7-smart-last"></p>';
var scanResults=[],scanBest=null;
openShellModal({eyebrow:'Connection',title:'Smart Route',sub:'Auto-pick the fastest healthy proxy route.',body:html,onMount:function(body){
var list=body.querySelector('#b-v7-smart-list');
var last=body.querySelector('#b-v7-smart-last');
function paint(){
if(!scanResults.length){list.innerHTML='<div class="b-m-empty">Testing routes…</div>';return;}
list.innerHTML=scanResults.map(function(res){
var ms=res.ok?res.ms+' ms':'offline / blocked';
return '<div class="b-m-item"><span class="b-m-ic plain">'+(res.ok?'●':'○')+'</span><div class="b-m-item-main"><strong>'+esc(res.route.name)+'</strong><small>'+esc(res.route.base.replace(/^https?:\/\//,''))+(res.ip?' · '+esc(res.ip):'')+'</small></div><span class="b-m-pill'+(res.ok?' ok':' err')+'">'+esc(ms)+'</span></div>';
}).join('');
if(last)last.textContent=scanBest?('Fastest right now: '+scanBest.route.name+' at '+scanBest.ms+' ms. Saved to Smart Route.'):'No route responded — check your connection.';
var c=v7SmartCfg();
}
function runScan(){
list.innerHTML='<div class="b-m-empty">Testing routes…</div>';
if(last)last.textContent='';
v7SmartScan(function(results,best){
scanResults=results;scanBest=best;paint();
if(PX.toast&&best)PX.toast('Smart Route: fastest is '+best.route.name+' ('+best.ms+' ms)',{duration:2000});
});
}
var on=body.querySelector('#b-v7-smart-on');
if(on)on.addEventListener('click',function(){var c=v7SmartCfg();c.enabled=!c.enabled;v7SaveSmart(c);on.classList.toggle('on',c.enabled);if(c.enabled){v7SmartTick();v7Toast('Smart Route on');}else v7Toast('Smart Route off');});
var auto=body.querySelector('#b-v7-smart-auto');
if(auto)auto.addEventListener('click',function(){var c=v7SmartCfg();c.autoSwitch=!c.autoSwitch;v7SaveSmart(c);auto.classList.toggle('on',c.autoSwitch);});
var alerts=body.querySelector('#b-v7-smart-alerts');
if(alerts)alerts.addEventListener('click',function(){var c=v7SmartCfg();c.failover=c.failover===false;v7SaveSmart(c);alerts.classList.toggle('on',c.failover!==false);});
var scanBtn=body.querySelector('#b-v7-smart-scan');if(scanBtn)scanBtn.addEventListener('click',runScan);
var useBtn=body.querySelector('#b-v7-smart-use');if(useBtn)useBtn.addEventListener('click',function(){
var best=scanBest;
if(!best){var c=v7SmartCfg();if(c.base&&c.route){var r=v7RouteById(c.route);if(r)best={route:r,ms:c.ms};}}
if(!best){if(PX.toast)PX.toast('Run a route test first');return;}
if(best.route.base===location.origin){closeShellModal();v7Toast('Already on the fastest route: '+best.route.name);return;}
try{location.href=best.route.base.replace(/\/$/,'')+'/';}catch(e){}
});
runScan();
}});
}
var V7_SITE_ROUTE_KEY='px_site_route_rules_v1';
function v7SiteRouteMap(){var m=bGet(V7_SITE_ROUTE_KEY,{});return m&&typeof m==='object'?m:{};}
function v7SaveSiteRouteMap(m){bSet(V7_SITE_ROUTE_KEY,m);}
function v7RouteById(id){var l=shellRoutes();for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null;}
function v7HostBase(h){h=String(h||'').toLowerCase().split(':')[0];var p=h.split('.');return p.length>2?p.slice(-2).join('.'):h;}
function v7HostRuleRoute(host){
var m=v7SiteRouteMap();host=String(host||'').toLowerCase().replace(/^www\./,'');
if(m[host])return m[host];
var base=v7HostBase(host);
if(base&&m[base])return m[base];
return '';
}
function v7ApplySiteRoute(path){
if(!path||path.indexOf('/p/')!==0)return false;
var target=targetUrl(path);if(!target)return false;
var host='';try{host=new URL(target).hostname.toLowerCase();}catch(e){return false;}
var rid=v7HostRuleRoute(host);if(!rid||rid==='origin')return false;
var route=v7RouteById(rid);if(!route||route.base===location.origin)return false;
var dest=route.base.replace(/\/$/,'')+'/p/'+target;
v7Toast('Site rule: opening '+host+' through '+route.name,{duration:2200});
try{window.open(dest,'_blank','noopener');}catch(e){try{location.href=dest;}catch(err){}}
return true;
}
function openSiteRouteRulesPanel(){
var tab=activeTab();var host=tab?siteKeyForTab(tab):'';
var routes=shellRoutes();var map=v7SiteRouteMap();
var opts=routes.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>';}).join('');
var html='<p class="b-m-note">Send chosen websites through a specific proxy route. When a rule matches a link, Cynthia opens that page on the selected route in a new window so the rest of your session keeps its route.</p>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-v7-sr-host" placeholder="example.com" value="'+esc(host)+'" style="flex:1;min-width:170px" autocomplete="off"><select class="b-m-select" id="b-v7-sr-route" style="width:auto;max-width:230px">'+opts+'</select><button type="button" class="b-m-btn primary" id="b-v7-sr-add">Save rule</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Site route rules</div><div class="b-m-list" id="b-v7-sr-list"></div></div>'+
'<p class="b-m-note">Rules use the hostname or base domain (for example <code>youtube.com</code> covers <code>www.youtube.com</code>). Set a rule to “This origin” to remove special routing.</p>';
openShellModal({eyebrow:'Connection',title:'Per-site routes',sub:'Choose a proxy region for individual websites.',body:html,onMount:function(body){
var list=body.querySelector('#b-v7-sr-list'),hostIn=body.querySelector('#b-v7-sr-host'),routeSel=body.querySelector('#b-v7-sr-route');
if(routes.length&&routeSel){for(var i=0;i<routes.length;i++){if(routes[i].id===v7CurrentRoute().id){routeSel.value=routes[i].id;break;}}}
function paint(){
var cur=v7SiteRouteMap();var keys=Object.keys(cur);
if(!keys.length){list.innerHTML='<div class="b-m-empty">No site rules yet. Pick a hostname above and choose where it should go.</div>';return;}
list.innerHTML=keys.map(function(k){
var r=v7RouteById(cur[k]);var name=r?r.name:(cur[k]||'This origin');
return '<div class="b-m-item"><span class="b-m-ic plain">⇄</span><div class="b-m-item-main"><strong>'+esc(k)+'</strong><small>'+esc(name)+'</small></div><button type="button" class="b-m-btn" data-v7-sr-open="'+esc(k)+'">Open page</button><button type="button" class="b-m-btn danger" data-v7-sr-del="'+esc(k)+'">×</button></div>';
}).join('');
list.querySelectorAll('[data-v7-sr-del]').forEach(function(b){b.addEventListener('click',function(){var m=v7SiteRouteMap();delete m[b.getAttribute('data-v7-sr-del')];v7SaveSiteRouteMap(m);paint();v7Toast('Site route rule removed');});});
list.querySelectorAll('[data-v7-sr-open]').forEach(function(b){b.addEventListener('click',function(){
var m=v7SiteRouteMap();var h=b.getAttribute('data-v7-sr-open');var rid=m[h];var r=rid?v7RouteById(rid):null;
var u=tab?targetUrl(tab.url):'';if(!u||!siteKeyForTab(tab)||siteKeyForTab(tab)!==h){u='https://'+h+'/';}
if(r&&r.base!==location.origin){try{window.open(r.base.replace(/\/$/,'')+'/p/'+u,'_blank','noopener');}catch(e){}closeShellModal();}
else{navigateActive('/p/'+u);closeShellModal();}
});});
}
var add=body.querySelector('#b-v7-sr-add');
if(add)add.addEventListener('click',function(){
var h=trim(hostIn?hostIn.value:'').toLowerCase().replace(/^https?:\/\//,'').split('/')[0].replace(/^www\./,'');
if(!h||!/^[a-z0-9.-]+$/.test(h)){v7Toast('Enter a valid hostname like example.com',{error:true});return;}
var rid=routeSel?routeSel.value:'origin';
var m=v7SiteRouteMap();m[h]=rid;v7SaveSiteRouteMap(m);paint();
var r=v7RouteById(rid);
v7Toast('Saved: '+h+' → '+(r?r.name:'This origin'));
});
paint();
}});
}
var V7_TRAFFIC_KEY='px_traffic_log_v1';
var V7_REQ_KEY='px_request_log_v1';
var v7PendingNav={};
var v7PeekCache={};
function v7TrafficLog(){var l=bGet(V7_TRAFFIC_KEY,[]);return Array.isArray(l)?l:[];}
function v7RequestLog(){var l=bGet(V7_REQ_KEY,[]);return Array.isArray(l)?l:[];}
function v7CurrentRoute(){
var routes=shellRoutes();
for(var i=0;i<routes.length;i++){
try{if(String(routes[i].base).replace(/\/$/,'')===location.origin)return routes[i];}catch(e){}
}
return {id:'origin',name:'This route',base:location.origin,region:'Auto'};
}
function v7TrackStart(tab,path){
if(!tab||!path)return;
var target=targetUrl(path)||'';
var host=hostOf(target)||hostOf(path)||'browser';
var route=v7CurrentRoute();
v7PendingNav[tab.id]={at:Date.now(),path:path,url:target,host:host,route:route.name||'This route',routeId:route.id,title:tab.title||''};
var urlForLog=target||path;
v7TimelineLog('open',tab,urlForLog,tab.title||host);
}
function v7TrackFinish(tab,ok){
if(!tab)return;
var p=v7PendingNav[tab.id];if(!p)return;
delete v7PendingNav[tab.id];
var ms=Math.max(1,Date.now()-p.at);
if(!p.path)return;
var title=(tab.title||p.title||p.host||p.url||p.path);
var entry={at:Date.now(),host:p.host||'browser',route:p.route,routeId:p.routeId,ms:ms,ok:ok!==false,url:p.url||'',path:p.path,title:title};
var tl=v7TrafficLog();tl.push(entry);if(tl.length>240)tl=tl.slice(-240);bSet(V7_TRAFFIC_KEY,tl);
var rl=v7RequestLog();
rl.push({at:entry.at,url:p.url||'',path:p.path,host:entry.host,title:title,route:entry.route,routeId:entry.routeId,ms:ms,status:ok===false?'error':'ok',method:'GET'});
if(rl.length>260)rl=rl.slice(-260);bSet(V7_REQ_KEY,rl);
v7TimelineLog('visit',tab,p.url||p.path,title);
v7RefreshWidgets();
v7TakeRewind(false);
}
function v7TodayStart(){var d=new Date();d.setHours(0,0,0,0);return d.getTime();}
function openTrafficPanel(){
var html='<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-tr-refresh">Refresh</button><button type="button" class="b-m-btn" id="b-v7-tr-log">Open request log</button><button type="button" class="b-m-btn danger" id="b-v7-tr-clear">Clear traffic</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Requests · last 2 minutes</div><div class="b-v7-chart-wrap"><canvas id="b-v7-chart" width="760" height="190"></canvas></div><div class="b-v7-chart-legend"><span><i class="ok"></i> healthy</span><span><i class="bad"></i> failed</span><span id="b-v7-chart-meta"></span></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Route activity</div><div class="b-m-list" id="b-v7-tr-routes"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Recent route activity</div><div class="b-m-list" id="b-v7-tr-recent"></div></div>';
var timer=0;
openShellModal({eyebrow:'Network',title:'Live traffic',sub:'Route activity, latency and failure history for this browser.',wide:true,body:html,onClose:function(){if(timer)clearInterval(timer);},onMount:function(body){
var cv=body.querySelector('#b-v7-chart'),ctx=cv?cv.getContext('2d'):null;
var meta=body.querySelector('#b-v7-chart-meta'),routesEl=body.querySelector('#b-v7-tr-routes'),recentEl=body.querySelector('#b-v7-tr-recent');
function drawChart(){
if(!ctx||!cv)return;
var log=v7TrafficLog();var now=Date.now();var span=120000;var buckets=24;var bin=span/buckets;
var counts=[],okCounts=[];
for(var i=0;i<buckets;i++){counts.push(0);okCounts.push(0);}
log.forEach(function(e){
var age=now-e.at;if(age<0||age>span)return;
var idx=Math.min(buckets-1,Math.floor((span-age)/bin));
counts[idx]++;if(e.ok!==false)okCounts[idx]++;
});
var max=1;counts.forEach(function(c){if(c>max)max=c;});
var w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);
ctx.fillStyle='rgba(120,140,255,.05)';ctx.fillRect(0,0,w,h);
ctx.strokeStyle='rgba(160,180,255,.09)';ctx.lineWidth=1;
for(var gy=0;gy<4;gy++){var y=12+(h-34)*gy/3;ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke();}
var bw=(w-16)/buckets;
for(var b=0;b<buckets;b++){
var val=counts[b];var hh=val?Math.max(3,(h-34)*val/max):0;
var x=8+b*bw;var yy=h-18-hh;
var g=ctx.createLinearGradient(0,yy,0,h-18);
g.addColorStop(0,'rgba(140,200,255,.95)');g.addColorStop(1,'rgba(124,58,237,.35)');
ctx.fillStyle=g;ctx.beginPath();ctx.roundRect?ctx.roundRect(x+1,yy,Math.max(2,bw-2),hh,3):ctx.rect(x+1,yy,Math.max(2,bw-2),hh);ctx.fill();
if(okCounts[b]<val){ctx.fillStyle='rgba(255,120,150,.85)';ctx.fillRect(x+1,yy,Math.max(2,bw-2),Math.min(4,hh));}
}
var total=0;log.forEach(function(e){if(now-e.at<=span)total++;});
if(meta)meta.textContent=total+' request'+(total===1?'':'s')+' in the last 2 min · peak '+max+'/bucket';
}
function paintRoutes(){
var log=v7TrafficLog();var now=Date.now();var map={};
log.forEach(function(e){
if(now-e.at>24*60*60*1000)return;
var k=e.route||'This route';if(!map[k])map[k]={n:0,ms:0,fail:0};map[k].n++;map[k].ms+=Number(e.ms)||0;if(e.ok===false)map[k].fail++;
});
var keys=Object.keys(map);
if(!keys.length){routesEl.innerHTML='<div class="b-m-empty">No traffic recorded yet. Open a page and come back.</div>';return;}
routesEl.innerHTML=keys.sort(function(a,b){return map[b].n-map[a].n;}).map(function(k){
var m=map[k];var avg=Math.round(m.ms/m.n);
return '<div class="b-m-item"><span class="b-m-ic plain">⇄</span><div class="b-m-item-main"><strong>'+esc(k)+'</strong><small>'+m.n+' requests · avg '+avg+' ms'+(m.fail?' · '+m.fail+' failed':'')+'</small></div><span class="b-m-pill'+(m.fail?' err':' ok')+'">'+(m.fail?'issues':'healthy')+'</span></div>';
}).join('');
}
function paintRecent(){
var log=v7TrafficLog().slice(-12).reverse();
if(!log.length){recentEl.innerHTML='<div class="b-m-empty">Recent routes will show up here.</div>';return;}
recentEl.innerHTML=log.map(function(e){
return '<div class="b-m-item"><span class="b-m-ic plain">'+(e.ok===false?'!':'↗')+'</span><div class="b-m-item-main"><strong>'+esc(e.title||e.host||e.url||'Page')+'</strong><small>'+esc(v7FmtTime(e.at))+' · '+esc(e.route||'This route')+' · '+(Number(e.ms)||0)+' ms'+(e.ok===false?' · failed':'')+'</small></div></div>';
}).join('');
}
function refresh(){drawChart();paintRoutes();paintRecent();}
body.querySelector('#b-v7-tr-refresh').addEventListener('click',refresh);
body.querySelector('#b-v7-tr-log').addEventListener('click',function(){closeShellModal();openRequestHistoryPanel();});
body.querySelector('#b-v7-tr-clear').addEventListener('click',function(){bSet(V7_TRAFFIC_KEY,[]);refresh();v7RefreshWidgets();v7Toast('Traffic history cleared');});
refresh();timer=setInterval(refresh,2000);
}});
}
function openRequestHistoryPanel(){
var html='<div class="b-m-inline"><input class="b-m-input" id="b-v7-rl-q" placeholder="Filter requests by URL, title or host…" style="flex:1;min-width:190px" autocomplete="off"><button type="button" class="b-m-btn" id="b-v7-rl-export">Copy JSON</button><button type="button" class="b-m-btn danger" id="b-v7-rl-clear">Clear log</button></div>'+
'<p class="b-m-note">Every proxied page load, search and reader request made by this browser is listed here — newest first. Private tabs are not recorded.</p>'+
'<div class="b-m-list" id="b-v7-rl-list"></div>';
openShellModal({eyebrow:'History',title:'Request history',sub:'A detailed, searchable log of proxied requests.',wide:true,body:html,onMount:function(body){
var list=body.querySelector('#b-v7-rl-list'),qIn=body.querySelector('#b-v7-rl-q');
function paint(){
var q=trim(qIn?qIn.value:'').toLowerCase();
var items=v7RequestLog().slice().reverse();
if(q)items=items.filter(function(e){return ((e.url||'')+' '+(e.title||'')+' '+(e.host||'')+' '+(e.route||'')).toLowerCase().indexOf(q)>=0;});
if(!items.length){list.innerHTML='<div class="b-m-empty">'+(q?'No requests match that filter.':'No requests logged yet. Open a page and it will appear here.')+'</div>';return;}
list.innerHTML=items.slice(0,160).map(function(e,i){
var openPath=e.path||(e.url?'/p/'+e.url:'');
return '<div class="b-m-item"><span class="b-m-ic plain">'+(e.status==='ok'?'↗':'!')+'</span><div class="b-m-item-main"><strong>'+esc(e.title||e.url||e.path||'Request')+'</strong><small>'+esc(v7FmtTime(e.at))+' · '+esc(e.host||'')+' · '+esc(e.route||'')+' · '+(Number(e.ms)||0)+' ms · '+esc(e.status||'ok')+'</small></div>'+(openPath?'<button type="button" class="b-m-btn" data-v7-rl-open="'+esc(openPath)+'">Open</button>':'')+'<button type="button" class="b-m-btn" data-v7-rl-copy="'+esc(e.url||e.path||'')+'">Copy</button></div>';
}).join('');
list.querySelectorAll('[data-v7-rl-open]').forEach(function(b){b.addEventListener('click',function(){var p=b.getAttribute('data-v7-rl-open');if(p){closeShellModal();navigateActive(p);}});});
list.querySelectorAll('[data-v7-rl-copy]').forEach(function(b){b.addEventListener('click',function(){copyTextValue(b.getAttribute('data-v7-rl-copy'),'Request URL copied');});});
}
if(qIn)qIn.addEventListener('input',paint);
body.querySelector('#b-v7-rl-export').addEventListener('click',function(){copyTextValue(JSON.stringify(v7RequestLog().slice(-200),null,2),'Request log JSON copied');});
body.querySelector('#b-v7-rl-clear').addEventListener('click',function(){bSet(V7_REQ_KEY,[]);paint();v7Toast('Request log cleared');});
paint();
}});
}
var V7_KILL_KEY='px_kill_switch_v1';
var v7KillNoticeTimer=0;
function v7KillActive(){return bGet(V7_KILL_KEY,false)===true;}
function v7KillBlocked(path){
if(!v7KillActive()||!path)return false;
return /^\/(?:p\/|search\b|read\/|text\/|download\b|api\/(?:shot|pdf|translate|peek)|compare\b)/.test(path)||/^https?:/i.test(path);
}
function v7PauseAllMedia(){
state.tabs.forEach(function(t){
try{
var docs=[];collectTranslatableDocs(docs,t.iframe.contentWindow,0);
docs.forEach(function(d){try{d.querySelectorAll('video,audio').forEach(function(m){try{m.pause();}catch(e){}});}catch(e){}});
}catch(e){}
});
}
function v7EnforceKillOverlay(){
var ov=document.getElementById('b-kill-overlay');if(!ov)return;
ov.setAttribute('aria-hidden',v7KillActive()?'false':'true');
}
function v7SetKill(on){
on=!!on;bSet(V7_KILL_KEY,on);root.classList.toggle('v7-kill',on);
if(on){v7PauseAllMedia();closeMenu();closeCtx();hideSuggest();}
v7EnforceKillOverlay();v7RefreshWidgets();
v7Toast(on?'Proxy kill switch ON — proxied traffic is blocked':'Proxy kill switch OFF — browsing resumed',{duration:2300});
}
function v7KillNotice(){
v7Toast('Proxy kill switch is active — turn it off to load pages',{error:true,duration:2400});
var ov=document.getElementById('b-kill-overlay');
if(ov){ov.classList.add('pulse');clearTimeout(v7KillNoticeTimer);v7KillNoticeTimer=setTimeout(function(){ov.classList.remove('pulse');},700);}
}
function openKillSwitchPanel(){
var on=v7KillActive();
var html='<p class="b-m-note">The kill switch is a hard stop for proxied traffic. While it is on, page loads, searches, reader pages, screenshots and media playback are blocked and an overlay covers every tab. Your open tabs and session stay saved — turn it off to resume exactly where you left off.</p>'+
'<div class="b-v7-kill-card'+(on?' on':'')+'"><div><strong id="b-v7-kill-state">'+(on?'Kill switch is ON':'Kill switch is OFF')+'</strong><small>'+(on?'All proxied traffic blocked':'Traffic is flowing normally through your selected route')+'</small></div><button type="button" class="b-v7-kill-big'+(on?' on':'')+'" id="b-v7-kill-toggle" aria-pressed="'+(on?'true':'false')+'"><span></span></button></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn" id="b-v7-kill-pause">⏸ Pause all media</button><button type="button" class="b-m-btn" id="b-v7-kill-route">⇄ Smart Route</button><button type="button" class="b-m-btn" id="b-v7-kill-killall">✕ Close all proxies</button></div>'+
'<div class="b-m-section"><div class="b-m-title">What the kill switch blocks</div><div class="b-m-kv"><span>Proxied pages</span><strong>/p/ links &amp; embedded frames</strong><span>Searches</span><strong>/search requests</strong><span>Reader &amp; text</span><strong>/read/ and /text/ pages</strong><span>Media</span><strong>All playing audio/video paused</strong><span>Still allowed</span><strong>This shell, settings and tools</strong></div></div>';
openShellModal({eyebrow:'Privacy',title:'Proxy kill switch',sub:'Cut proxied traffic instantly, without losing your tabs.',body:html,onMount:function(body){
var btn=body.querySelector('#b-v7-kill-toggle'),stateEl=body.querySelector('#b-v7-kill-state');
function sync(){
var active=v7KillActive();
btn.classList.toggle('on',active);btn.setAttribute('aria-pressed',active?'true':'false');
stateEl.textContent=active?'Kill switch is ON':'Kill switch is OFF';
var card=btn.closest('.b-v7-kill-card');if(card)card.classList.toggle('on',active);
}
btn.addEventListener('click',function(){v7SetKill(!v7KillActive());sync();});
body.querySelector('#b-v7-kill-pause').addEventListener('click',function(){v7PauseAllMedia();v7Toast('Paused all media in open tabs');});
body.querySelector('#b-v7-kill-route').addEventListener('click',function(){closeShellModal();openSmartRoutePanel();});
body.querySelector('#b-v7-kill-killall').addEventListener('click',function(){
v7SetKill(true);
state.tabs.slice().forEach(function(t){if(!t.incognito&&t.url)closeTab(t.id);});
closeShellModal();v7Toast('Kill switch on — all proxy tabs closed');
});
}});
}
var V7_REGION_PRESETS_KEY='px_region_presets_v1';
var V7_BUILTIN_PRESETS=[
{id:'fastest',name:'Fastest · Smart Route',route:'smart',builtin:true},
{id:'us-west',name:'US West · Oregon',route:'render-oregon',builtin:true},
{id:'us-east',name:'US East · Virginia',route:'render-virginia',builtin:true},
{id:'europe',name:'Europe · Frankfurt',route:'render-frankfurt',builtin:true},
{id:'asia',name:'Asia Pacific · Singapore',route:'render-singapore',builtin:true},
{id:'edge',name:'Cloudflare Worker · Global',route:'worker',builtin:true}
];
function v7CustomPresets(){var l=bGet(V7_REGION_PRESETS_KEY,[]);return Array.isArray(l)?l.filter(function(p){return p&&p.name&&p.route;}):[];}
function v7SaveCustomPresets(l){bSet(V7_REGION_PRESETS_KEY,l.slice(0,30));}
function v7PresetRouteName(p){
if(p.route==='smart')return 'Smart Route picks the fastest live region';
var r=v7RouteById(p.route);return r?r.name:(p.route||'This origin');
}
function v7UsePreset(p){
if(!p)return;
if(p.route==='smart'){closeShellModal();openSmartRoutePanel();return;}
var r=v7RouteById(p.route);if(!r){v7Toast('That route is no longer available',{error:true});return;}
try{bSet('px_region_preset_active_v1',p.id);}catch(e){}
if(r.base===location.origin){v7Toast('Already using '+r.name);return;}
v7Toast('Switching to '+r.name+'…',{duration:1600});
try{location.href=r.base.replace(/\/$/,'')+'/';}catch(e){}
}
function openRegionPresetsPanel(){
var routes=shellRoutes();
var opts=routes.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>';}).join('');
var html='<p class="b-m-note">Region presets are one-click route bundles. Built-in presets cover the fastest live region and each continent; save your own preset for the route you use most, then switch in one click.</p>'+
'<div class="b-m-section"><div class="b-m-title">Presets</div><div class="b-m-list" id="b-v7-rp-list"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Save current route as a preset</div><div class="b-m-inline"><input class="b-m-input" id="b-v7-rp-name" placeholder="Preset name (e.g. Gaming US)" style="flex:1;min-width:160px"><select class="b-m-select" id="b-v7-rp-route" style="width:auto;max-width:230px">'+opts+'</select><button type="button" class="b-m-btn primary" id="b-v7-rp-save">Save preset</button></div></div>';
openShellModal({eyebrow:'Connection',title:'Region presets',sub:'Quick-switch route bundles for gaming, work and travel.',body:html,onMount:function(body){
var list=body.querySelector('#b-v7-rp-list'),sel=body.querySelector('#b-v7-rp-route');
if(sel){var cur=v7CurrentRoute();sel.value=cur.id;}
function paint(){
var all=V7_BUILTIN_PRESETS.concat(v7CustomPresets());
list.innerHTML=all.map(function(p,i){
var custom=!p.builtin;var idx=custom?i-V7_BUILTIN_PRESETS.length:-1;
return '<div class="b-m-item"><span class="b-m-ic plain">'+(p.route==='smart'?'⚡':'◎')+'</span><div class="b-m-item-main"><strong>'+esc(p.name)+'</strong><small>'+esc(v7PresetRouteName(p))+'</small></div><button type="button" class="b-m-btn primary" data-v7-rp-use="'+i+'">Use</button>'+(custom?'<button type="button" class="b-m-btn danger" data-v7-rp-del="'+idx+'">×</button>':'')+'</div>';
}).join('');
list.querySelectorAll('[data-v7-rp-use]').forEach(function(b){b.addEventListener('click',function(){var p=all[parseInt(b.getAttribute('data-v7-rp-use'),10)];if(p)v7UsePreset(p);});});
list.querySelectorAll('[data-v7-rp-del]').forEach(function(b){b.addEventListener('click',function(){var l=v7CustomPresets();l.splice(parseInt(b.getAttribute('data-v7-rp-del'),10),1);v7SaveCustomPresets(l);paint();v7Toast('Preset removed');});});
}
var save=body.querySelector('#b-v7-rp-save');
if(save)save.addEventListener('click',function(){
var name=trim(body.querySelector('#b-v7-rp-name').value);if(!name){v7Toast('Give your preset a name',{error:true});return;}
var rid=sel?sel.value:'origin';var l=v7CustomPresets();
l.push({id:'p'+Date.now().toString(36),name:name.slice(0,50),route:rid});v7SaveCustomPresets(l);
body.querySelector('#b-v7-rp-name').value='';paint();v7Toast('Saved preset: '+name);
});
paint();
}});
}
var V7_BANGS_KEY='px_bangs_v1';
var V7_BUILTIN_BANGS=[
{name:'yt',label:'YouTube',url:'https://www.youtube.com/results?search_query={query}'},
{name:'gh',label:'GitHub',url:'https://github.com/search?q={query}'},
{name:'wiki',label:'Wikipedia',engine:'wikipedia'},
{name:'w',label:'Wikipedia',engine:'wikipedia'},
{name:'g',label:'Google',url:'https://www.google.com/search?q={query}'},
{name:'ddg',label:'DuckDuckGo',engine:'duckduckgo'},
{name:'b',label:'Bing',engine:'bing'},
{name:'br',label:'Brave Search',engine:'brave'},
{name:'r',label:'Reddit',url:'https://www.reddit.com/search/?q={query}'},
{name:'so',label:'Stack Overflow',url:'https://stackoverflow.com/search?q={query}'},
{name:'am',label:'Amazon',url:'https://www.amazon.com/s?k={query}'},
{name:'maps',label:'Google Maps',url:'https://www.google.com/maps/search/{query}'},
{name:'npm',label:'npm',url:'https://www.npmjs.com/search?q={query}'},
{name:'mdn',label:'MDN',url:'https://developer.mozilla.org/en-US/search?q={query}'},
{name:'tw',label:'Twitch',url:'https://www.twitch.tv/search?term={query}'},
{name:'imdb',label:'IMDb',url:'https://www.imdb.com/find/?q={query}'},
{name:'poki',label:'Poki games',url:'https://poki.com/en/search?q={query}'}
];
function v7CustomBangs(){var l=bGet(V7_BANGS_KEY,[]);if(!Array.isArray(l))return [];return l.filter(function(b){return b&&typeof b.name==='string'&&b.name&&typeof b.url==='string'&&b.url;}).slice(0,60);}
function v7SaveCustomBangs(l){bSet(V7_BANGS_KEY,l.slice(0,60));}
function v7AllBangs(){
var out=V7_BUILTIN_BANGS.slice();
v7CustomBangs().forEach(function(b){out.push({name:String(b.name).toLowerCase().replace(/^!+/,''),label:b.label||b.name,url:b.url,custom:true});});
return out;
}
function v7ResolveBang(name,query){
name=String(name||'').toLowerCase().replace(/^!+/,'');if(!name)return null;
var all=v7AllBangs();var hit=null;
for(var i=0;i<all.length;i++){if(String(all[i].name).toLowerCase()===name){hit=all[i];break;}}
if(!hit)return null;
if(hit.engine)return {name:hit.name,engine:hit.engine,query:query,label:hit.label};
var tpl=String(hit.url||'').trim();if(!tpl)return null;
var enc=encodeURIComponent(query);
var hasTpl=/\{query\}|%s/.test(tpl);
var u=tpl.replace(/\{query\}/g,function(){return enc;}).replace(/%s/g,function(){return enc;});
if(!hasTpl)u+=(tpl.indexOf('?')>=0?'&':'?')+'q='+enc;
try{var parsed=new URL(u);if(parsed.protocol!=='http:'&&parsed.protocol!=='https:')return null;u=parsed.href;}catch(e){return null;}
return {name:hit.name,engine:'',query:query,url:u,label:hit.label};
}
function v7BangTarget(bang){if(!bang)return '';return bang.url?'/p/'+bang.url:searchPath(bang.query,bang.engine);}
function v7BangLabel(bang){return (bang&&bang.label)||(bang&&bang.name)||'bang';}
function v7SuggestExtras(q,lower,add,at){
if(!q||q.charAt(0)!=='!')return;
var sp=q.indexOf(' ');sp=sp<0?q.length:sp;
var namePart=q.slice(1,sp).toLowerCase();var rest=trim(q.slice(sp));
var all=v7AllBangs();
if(namePart){
var exact=null;
all.forEach(function(b){
var bn=String(b.name).toLowerCase();
if(bn===namePart)exact=b;
if(bn.indexOf(namePart)===0){
var resolved=rest?v7ResolveBang(bn,rest):null;
add({type:'bang',key:'bang|'+bn,plain:true,icon:'!',title:'!'+bn+' · '+(b.label||bn),hint:rest&&resolved?('Search '+v7BangLabel(resolved)+' for “'+rest+'”'):('Bang · '+v7BangLabel(b)+(rest?' · press Enter to search':'')) ,kbd:rest?'Enter':'Tab',run:function(){
if(rest){var bng=v7ResolveBang(bn,rest);if(bng)navigateActive(v7BangTarget(bng));}
else{addr.value='!'+bn+' ';addr.focus();addr.setSelectionRange(addr.value.length,addr.value.length);}
}});
}
});
}
if(!rest&&all.length){
add({type:'banghelp',key:'banghelp',plain:true,icon:'⌕',title:'Search bangs',hint:'!yt !gh !wiki !g !ddg !r !so !mdn — type a query after the bang',kbd:'',run:function(){openBangsPanel();}});
}
}
function openBangsPanel(){
var html='<p class="b-m-note">Search bangs start with <code>!</code> in the address bar, home search or new-tab search. Try <code>!yt lofi beats</code>, <code>!gh react</code> or <code>!wiki black holes</code>. Add your own with a URL template — <code>{query}</code> is replaced with your search terms.</p>'+
'<div class="b-m-section"><div class="b-m-title">Built-in bangs</div><div class="b-m-list" id="b-v7-bangs-builtin"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Custom bangs</div><div class="b-m-list" id="b-v7-bangs-custom"></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Add a custom bang</div><div class="b-m-inline"><input class="b-m-input" id="b-v7-bang-name" placeholder="!name" style="width:110px" autocomplete="off"><input class="b-m-input" id="b-v7-bang-label" placeholder="Label" style="width:130px" autocomplete="off"><input class="b-m-input" id="b-v7-bang-url" placeholder="https://example.com/search?q={query}" style="flex:1;min-width:200px" autocomplete="off"><button type="button" class="b-m-btn primary" id="b-v7-bang-add">Add bang</button></div></div>';
openShellModal({eyebrow:'Search',title:'Search bangs',sub:'Power-search any site from the omnibox with ! shortcuts.',wide:true,body:html,onMount:function(body){
var builtinEl=body.querySelector('#b-v7-bangs-builtin'),customEl=body.querySelector('#b-v7-bangs-custom');
builtinEl.innerHTML=V7_BUILTIN_BANGS.map(function(b){
return '<div class="b-m-item"><span class="b-m-ic plain">!</span><div class="b-m-item-main"><strong>!'+esc(b.name)+' · '+esc(b.label||b.name)+'</strong><small>'+esc(b.engine?('Engine · '+b.engine):(b.url||''))+'</small></div><button type="button" class="b-m-btn" data-v7-bang-try="'+esc(b.name)+'">Try</button></div>';
}).join('');
function paint(){
var l=v7CustomBangs();
if(!l.length){customEl.innerHTML='<div class="b-m-empty">No custom bangs yet. Add one below — for example !bangs https://duckduckgo.com/?q={query}.</div>';return;}
customEl.innerHTML=l.map(function(b,i){
return '<div class="b-m-item"><span class="b-m-ic plain">!</span><div class="b-m-item-main"><strong>!'+esc(String(b.name).replace(/^!+/,''))+' · '+esc(b.label||b.name)+'</strong><small>'+esc(b.url)+'</small></div><button type="button" class="b-m-btn danger" data-v7-bang-del="'+i+'">×</button></div>';
}).join('');
customEl.querySelectorAll('[data-v7-bang-del]').forEach(function(btn){btn.addEventListener('click',function(){var l2=v7CustomBangs();l2.splice(parseInt(btn.getAttribute('data-v7-bang-del'),10),1);v7SaveCustomBangs(l2);paint();v7Toast('Custom bang removed');});});
}
body.querySelectorAll('[data-v7-bang-try]').forEach(function(btn){btn.addEventListener('click',function(){var name=btn.getAttribute('data-v7-bang-try');addr.value='!'+name+' ';closeShellModal();try{addr.focus();addr.setSelectionRange(addr.value.length,addr.value.length);showSuggest();}catch(e){}});});
var addBtn=body.querySelector('#b-v7-bang-add');
addBtn.addEventListener('click',function(){
var name=trim(body.querySelector('#b-v7-bang-name').value).toLowerCase().replace(/^!+/,'').replace(/\s+/g,'');
var label=trim(body.querySelector('#b-v7-bang-label').value)||name;
var url=trim(body.querySelector('#b-v7-bang-url').value);
if(!name||!/^[a-z0-9_-]+$/.test(name)){v7Toast('Bang name can use letters, numbers, _ and -',{error:true});return;}
if(!url||!/^https?:\/\//i.test(url)){v7Toast('URL template must start with http:// or https://',{error:true});return;}
if(url.indexOf('{query}')<0&&url.indexOf('%s')<0)url+=(url.indexOf('?')>=0?'&':'?')+'q={query}';
try{var test=new URL(url.replace(/\{query\}/g,'test').replace(/%s/g,'test'));if(test.protocol!=='http:'&&test.protocol!=='https:')throw new Error('bad');}catch(e){v7Toast('That URL template is not valid',{error:true});return;}
var l=v7CustomBangs().filter(function(b){return String(b.name).toLowerCase().replace(/^!+/,'')!==name;});
l.push({name:name,label:label.slice(0,50),url:url.slice(0,600)});v7SaveCustomBangs(l);
body.querySelector('#b-v7-bang-name').value='';body.querySelector('#b-v7-bang-label').value='';body.querySelector('#b-v7-bang-url').value='';
paint();v7Toast('Added bang !'+name);
});
paint();
}});
}
var V7_TIMELINE_KEY='px_tab_timeline_v1';
function v7TimelineList(){var l=bGet(V7_TIMELINE_KEY,[]);return Array.isArray(l)?l:[];}
function v7TimelineLog(kind,tab,url,title){
if(tab&&tab.incognito)return;
var u=url||(tab?targetUrl(tab.url):'')||'';if(!u&&!title)return;
var l=v7TimelineList();var last=l[l.length-1];
if(last&&last.kind===kind&&last.url===u&&Date.now()-last.at<8000)return;
l.push({at:Date.now(),kind:kind||'visit',tabId:tab?tab.id:'',url:u,title:String(title||'').slice(0,160),host:hostOf(u)||''});
if(l.length>300)l=l.slice(-300);bSet(V7_TIMELINE_KEY,l);
}
function v7DayLabel(ts){
var d=new Date(ts);var t=new Date();t.setHours(0,0,0,0);
var start=d.getTime();d.setHours(0,0,0,0);
if(d.getTime()===t.getTime())return 'Today';
if(t.getTime()-d.getTime()===86400000)return 'Yesterday';
try{return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});}catch(e){return String(d.getDate());}
}
function openTabTimelinePanel(){
var html='<div class="b-m-inline"><input class="b-m-input" id="b-v7-tl-q" placeholder="Filter timeline…" style="flex:1;min-width:190px" autocomplete="off"><button type="button" class="b-m-btn danger" id="b-v7-tl-clear">Clear timeline</button></div><div id="b-v7-tl-body" class="b-v7-timeline"></div>';
openShellModal({eyebrow:'History',title:'Tab timeline',sub:'Every tab opened, visited and closed in chronological order.',wide:true,body:html,onMount:function(body){
var bodyEl=body.querySelector('#b-v7-tl-body'),qIn=body.querySelector('#b-v7-tl-q');
function paint(){
var q=trim(qIn.value).toLowerCase();var l=v7TimelineList().slice().reverse();
if(q)l=l.filter(function(e){return ((e.title||'')+' '+(e.url||'')+' '+(e.kind||'')).toLowerCase().indexOf(q)>=0;});
if(!l.length){bodyEl.innerHTML='<div class="b-m-empty">No timeline events yet. Open or close a tab and it appears here.</div>';return;}
var html='';var lastDay='';
l.slice(0,220).forEach(function(e){
var day=v7DayLabel(e.at);if(day!==lastDay){lastDay=day;html+='<div class="b-v7-tl-day">'+esc(day)+'</div>';}
var icon=e.kind==='close'?'×':(e.kind==='open'?'＋':'↗');
var path=e.url?(e.url.indexOf('/')===0?e.url:'/p/'+e.url):'';
html+='<div class="b-v7-tl-item"><span class="b-v7-tl-dot">'+icon+'</span><div class="b-v7-tl-tx"><strong>'+esc(e.title||e.host||e.url||'Page')+'</strong><small>'+esc(v7FmtTime(e.at))+' · '+esc(e.kind||'visit')+' · '+esc(e.host||e.url||'')+'</small></div>'+(path?'<button type="button" class="b-m-btn" data-v7-tl-open="'+esc(path)+'">Open</button>':'')+'</div>';
});
bodyEl.innerHTML=html;
bodyEl.querySelectorAll('[data-v7-tl-open]').forEach(function(b){b.addEventListener('click',function(){closeShellModal();navigateActive(b.getAttribute('data-v7-tl-open'));});});
}
qIn.addEventListener('input',paint);
body.querySelector('#b-v7-tl-clear').addEventListener('click',function(){bSet(V7_TIMELINE_KEY,[]);paint();v7Toast('Timeline cleared');});
paint();
}});
}
var V7_REWIND_KEY='px_rewinds_v1';
function v7RewindList(){var l=bGet(V7_REWIND_KEY,[]);return Array.isArray(l)?l:[];}
function v7TakeRewind(force){
var tabs=[];var activeIdx=0;
state.tabs.forEach(function(t){
if(t.incognito||!t.url)return;
if(t.id===state.active)activeIdx=tabs.length;
tabs.push({url:t.url,title:t.title||tabTitle(t),group:t.group||''});
});
if(!tabs.length)return;
var sig=tabs.map(function(t){return t.url;}).join('|');
var list=v7RewindList();var last=list[list.length-1];
if(last&&last.sig===sig&&!force)return;
if(!force&&last&&Date.now()-last.at<3500)return;
list.push({at:Date.now(),sig:sig,tabs:tabs.slice(0,20),active:activeIdx});
var cutoff=Date.now()-45*60*1000;
list=list.filter(function(s){return s&&s.at>=cutoff;});
if(list.length>80)list=list.slice(-80);
bSet(V7_REWIND_KEY,list);
v7RefreshWidgets();
}
function v7RestoreSnapshot(snap,replace){
if(!snap||!Array.isArray(snap.tabs)||!snap.tabs.length)return;
var oldToast=window.PX&&PX.toast;if(replace&&oldToast){try{PX.toast=function(){};}catch(e){}}
try{
if(replace){state.tabs.slice().forEach(function(t){if(!t.incognito)try{closeTab(t.id);}catch(e){}});}
var chosen=null;var want=Math.max(0,Math.min(snap.tabs.length-1,Number(snap.active)||0));
snap.tabs.forEach(function(item,i){
var up=safePath(item.url)||(looksUrl(item.url)?'/p/'+normalizeUrl(item.url):'');if(!up)return;
var tb=newTab(up,false,{title:item.title||'',group:item.group||'',lazy:false});
if(i===want)chosen=tb;
});
if(chosen)setActive(chosen.id);
}finally{if(replace&&oldToast){try{PX.toast=oldToast;}catch(e){}}}
v7Toast('Rewound to '+snap.tabs.length+' tab'+(snap.tabs.length===1?'':'s')+' at '+v7FmtShort(snap.at),{duration:2200});
}
function openRewindPanel(){
var range=15;
var html='<p class="b-m-note">Cynthia quietly remembers your open tabs every few seconds. Rewind to any moment from the last 5, 15 or 30 minutes and get that exact tab set back.</p>'+
'<div class="b-m-inline" id="b-v7-rw-range"><button type="button" class="b-m-btn" data-rw-min="5">5 min</button><button type="button" class="b-m-btn primary" data-rw-min="15">15 min</button><button type="button" class="b-m-btn" data-rw-min="30">30 min</button><button type="button" class="b-m-btn" id="b-v7-rw-now">Snapshot now</button></div>'+
'<div class="b-m-list" id="b-v7-rw-list"></div>';
openShellModal({eyebrow:'Tabs',title:'Session rewind',sub:'Go back in time to an earlier tab session.',wide:true,body:html,onMount:function(body){
var list=body.querySelector('#b-v7-rw-list');
function paint(){
var cutoff=Date.now()-range*60000;var l=v7RewindList().filter(function(s){return s.at>=cutoff;}).slice().reverse();
if(!l.length){list.innerHTML='<div class="b-m-empty">No snapshots in this window yet. Keep browsing for a moment or tap “Snapshot now”.</div>';return;}
list.innerHTML=l.map(function(s,i){
var names=s.tabs.slice(0,4).map(function(t){return t.title||hostOf(t.url)||'Page';}).join(' · ');
return '<div class="b-m-item"><span class="b-m-ic plain">↺</span><div class="b-m-item-main"><strong>'+esc(v7FmtTime(s.at))+' · '+s.tabs.length+' tab'+(s.tabs.length===1?'':'s')+'</strong><small>'+esc(names+(s.tabs.length>4?' …':''))+'</small></div><button type="button" class="b-m-btn primary" data-v7-rw-restore="'+i+'">Restore</button><button type="button" class="b-m-btn" data-v7-rw-open="'+i+'">Open tabs</button></div>';
}).join('');
list.querySelectorAll('[data-v7-rw-restore]').forEach(function(b){b.addEventListener('click',function(){var s=l[parseInt(b.getAttribute('data-v7-rw-restore'),10)];if(s){closeShellModal();v7RestoreSnapshot(s,true);}});});
list.querySelectorAll('[data-v7-rw-open]').forEach(function(b){b.addEventListener('click',function(){var s=l[parseInt(b.getAttribute('data-v7-rw-open'),10)];if(s){closeShellModal();v7RestoreSnapshot(s,false);}});});
}
body.querySelectorAll('[data-rw-min]').forEach(function(b){b.addEventListener('click',function(){range=parseInt(b.getAttribute('data-rw-min'),10)||15;body.querySelectorAll('[data-rw-min]').forEach(function(x){x.classList.toggle('primary',x===b);});paint();});});
body.querySelector('#b-v7-rw-now').addEventListener('click',function(){v7TakeRewind(true);paint();v7Toast('Snapshot saved');});
paint();
}});
}
var V7_GROUP_RULES=[
{g:'social',name:'Social',color:'#a78bfa',re:/(facebook|instagram|twitter|x\.com|tiktok|reddit|discord|threads|bluesky|linkedin|snapchat|pinterest)/},
{g:'media',name:'Media',color:'#ff5d6c',re:/(youtube|youtu\.be|netflix|twitch|spotify|hulu|disney|primevideo|soundcloud|vimeo|music)/},
{g:'dev',name:'Dev',color:'#4f9dff',re:/(github|gitlab|stackoverflow|npmjs|vercel|cloudflare|developer\.|mdn|replit|codepen|huggingface|docker)/},
{g:'games',name:'Games',color:'#34d399',re:/(poki|crazygames|roblox|steampowered|epicgames|itch\.io|miniclip|game|chess)/},
{g:'news',name:'News',color:'#ffb020',re:/(news|bbc|cnn|nytimes|guardian|reuters|washingtonpost|theverge|apnews)/},
{g:'shopping',name:'Shopping',color:'#f472b6',re:/(amazon|ebay|etsy|walmart|shopify|aliexpress|target|bestbuy)/},
{g:'work',name:'Work',color:'#60a5fa',re:/(docs\.google|drive\.google|mail\.google|outlook|office|notion|slack|trello|asana|figma|zoom)/}
];
function v7AutoGroupTabs(){
var count=0;var byGroup={};
var baseCounts={};
state.tabs.forEach(function(t){
if(t.incognito||!t.url)return;
var target=targetUrl(t.url);if(!target)return;
var host='';try{host=new URL(target).hostname.toLowerCase().replace(/^www\./,'');}catch(e){return;}
var base=v7HostBase(host);if(base){if(!baseCounts[base])baseCounts[base]={n:0,tabs:[]};baseCounts[base].n++;baseCounts[base].tabs.push(t);}
});
state.tabs.forEach(function(t){
if(t.incognito||!t.url)return;
var target=targetUrl(t.url);if(!target)return;
var host='';try{host=new URL(target).hostname.toLowerCase().replace(/^www\./,'');}catch(e){return;}
var chosen=null;
for(var i=0;i<V7_GROUP_RULES.length;i++){if(V7_GROUP_RULES[i].re.test(host)){chosen=V7_GROUP_RULES[i];break;}}
if(chosen){
var key=chosen.g;setGroupMeta(key,{name:chosen.name,color:chosen.color});
if(t.group!==key){t.group=key;count++;}
byGroup[key]=byGroup[key]||[];byGroup[key].push(t);
return;
}
var base=v7HostBase(host);if(base&&baseCounts[base]&&baseCounts[base].n>=2){
var g='site-'+base.replace(/[^a-z0-9]/g,'').slice(0,12);
var pal=GROUP_PALETTE&&GROUP_PALETTE.length?GROUP_PALETTE:huePaletteFallback(base);
var color=pal[Math.abs(hueOf(base))%pal.length];
setGroupMeta(g,{name:base,color:color});
if(t.group!==g){t.group=g;count++;}
byGroup[g]=byGroup[g]||[];byGroup[g].push(t);
}
});
function huePaletteFallback(s){return ['#ff5d6c','#ffb020','#34d399','#4f9dff','#a78bfa']; }
renderTabs();if(sidebarOpen)renderSidebar();saveSoon();
v7Toast(count?'Auto-grouped '+count+' tab'+(count===1?'':'s'):'Tabs are already organized by site and topic',{duration:2000});
}
function v7B64Encode(str){
var bytes=encodeURIComponent(str).replace(/%([0-9A-F]{2})/g,function(m,p1){return String.fromCharCode(parseInt(p1,16));});
return btoa(bytes).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function v7B64Decode(code){
var s=String(code||'').replace(/-/g,'+').replace(/_/g,'/');
while(s.length%4)s+='=';
var raw=atob(s);
return decodeURIComponent(raw.split('').map(function(c){return '%'+('00'+c.charCodeAt(0).toString(16)).slice(-2);}).join(''));
}
function v7EncodeWorkspace(ws){
var tabs=(ws&&Array.isArray(ws.tabs)?ws.tabs:[]).slice(0,20).map(function(t){
return [String(t.url||'').slice(0,2000),String(t.title||'').slice(0,160)];
}).filter(function(t){return t[0];});
var payload={v:1,n:String((ws&&ws.name)||'Shared workspace').slice(0,80),a:Number(ws&&ws.active)||0,t:tabs};
return 'CYN1.'+v7B64Encode(JSON.stringify(payload));
}
function v7DecodeWorkspace(code){
try{
var s=String(code||'').trim().replace(/\s+/g,'');
if(s.indexOf('CYN1.')===0)s=s.slice(5);
var d=JSON.parse(v7B64Decode(s));
if(!d||!Array.isArray(d.t))return null;
var tabs=[];
d.t.forEach(function(item){
if(!Array.isArray(item)||!item[0])return;
var u=String(item[0]);var path='';
if(u.charAt(0)==='/'&&u.charAt(1)!=='/')path=u;
else if(/^https?:\/\//i.test(u))path='/p/'+u;
else if(looksUrl(u))path='/p/'+normalizeUrl(u);
if(!path)return;
tabs.push({url:path.slice(0,2000),title:String(item[1]||'').slice(0,160)});
});
if(!tabs.length)return null;
return {name:String(d.n||'Shared workspace').slice(0,80),tabs:tabs.slice(0,20),active:Math.max(0,Math.min(tabs.length-1,Number(d.a)||0))};
}catch(e){return null;}
}
function v7WorkspaceCurrent(){
var tabs=[];var active=0;
state.tabs.forEach(function(t){
if(t.incognito||!t.url)return;
if(t.id===state.active)active=tabs.length;
tabs.push({url:t.url,title:tabTitle(t)});
});
return {name:'Current tabs · '+tabs.length+' tab'+(tabs.length===1?'':'s'),tabs:tabs,active:active};
}
function v7ImportWorkspace(code,restore){
var ws=v7DecodeWorkspace(code);
if(!ws||!ws.tabs.length){v7Toast('That workspace code is invalid or incomplete',{error:true});return null;}
var s={id:'ws'+Date.now().toString(36),name:ws.name,at:Date.now(),tabs:ws.tabs.map(function(t){return {url:t.url,title:t.title};}),active:ws.active};
sessions.unshift(s);sessions=sessions.slice(0,8);saveSessions();
if(restore){
var chosen=null;
s.tabs.forEach(function(item,i){
var up=safePath(item.url);if(!up)return;
var tb=newTab(up,false,{title:item.title,lazy:false});
if(i===s.active)chosen=tb;
});
if(chosen)setActive(chosen.id);
}
v7Toast('Workspace imported: '+ws.name+' ('+ws.tabs.length+' tabs)',{duration:2200});
return ws;
}
function openWorkspaceSharePanel(ws){
var payload=ws||v7WorkspaceCurrent();
var code=v7EncodeWorkspace(payload);
var link=location.origin+'/?ws='+encodeURIComponent(code);
var html='<p class="b-m-note">Share a whole set of tabs without an account. The code packs tab titles and addresses into a link — anyone who opens it in Cynthia Browser gets the workspace saved to their Workspaces list.</p>'+
'<div class="b-m-section"><div class="b-m-title">Share code · '+payload.tabs.length+' tab'+(payload.tabs.length===1?'':'s')+'</div><textarea class="b-m-textarea" id="b-v7-ws-code" readonly spellcheck="false" style="min-height:86px">'+esc(code)+'</textarea><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-ws-copy">Copy code</button><button type="button" class="b-m-btn" id="b-v7-ws-copylink">Copy share link</button><button type="button" class="b-m-btn" id="b-v7-ws-test">Open link</button></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Import a share code</div><textarea class="b-m-textarea" id="b-v7-ws-import" placeholder="Paste a CYN1.… workspace code here" spellcheck="false" style="min-height:70px"></textarea><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-ws-import-save">Import to Workspaces</button><button type="button" class="b-m-btn" id="b-v7-ws-import-open">Import &amp; open tabs</button></div></div>'+
'<p class="b-m-note">Codes are self-contained, so no server ever sees your workspace. Only share codes with people you trust.</p>';
openShellModal({eyebrow:'Workspaces',title:'Workspace share codes',sub:'Copy a code or link to hand your tab set to someone else.',wide:true,body:html,onMount:function(body){
var codeEl=body.querySelector('#b-v7-ws-code');
body.querySelector('#b-v7-ws-copy').addEventListener('click',function(){copyTextValue(code,'Workspace code copied');});
body.querySelector('#b-v7-ws-copylink').addEventListener('click',function(){copyTextValue(link,'Workspace link copied');});
body.querySelector('#b-v7-ws-test').addEventListener('click',function(){closeShellModal();try{location.href=link;}catch(e){}});
var imp=body.querySelector('#b-v7-ws-import');
body.querySelector('#b-v7-ws-import-save').addEventListener('click',function(){if(v7ImportWorkspace(imp.value,false)){imp.value='';}});
body.querySelector('#b-v7-ws-import-open').addEventListener('click',function(){if(v7ImportWorkspace(imp.value,true)){closeShellModal();}});
}});
}
function v7ShareWorkspaceByIndex(i){var s=sessions[i];if(!s)return;closeShellModal();openWorkspaceSharePanel({name:s.name,tabs:s.tabs,active:s.active||0});}
function v7ShareCurrentWorkspace(){openWorkspaceSharePanel(v7WorkspaceCurrent());}
function v7ImportWorkspaceFromInput(code){return v7ImportWorkspace(code,false);}
var V7_LINK_PREVIEW_KEY='px_link_preview_v1';
function v7LinkPreviewOn(){return bGet(V7_LINK_PREVIEW_KEY,true)!==false;}
function v7EnsureLinkPreview(){
var el=document.getElementById('b-link-preview');if(el)return el;
el=document.createElement('div');el.id='b-link-preview';el.className='b-link-preview';el.hidden=true;root.appendChild(el);return el;
}
function v7HideLinkPreview(){var el=document.getElementById('b-link-preview');if(el)el.hidden=true;}
function v7ShowLinkPreview(url,mx,my,title,excerpt,domain){
var el=v7EnsureLinkPreview();var host=domain||hostOf(url)||url;
el.innerHTML='<div class="b-lp-host"><span>'+esc(host)+'</span><em>link preview</em></div>'+
(title?'<strong>'+esc(title)+'</strong>':'')+
'<div class="b-lp-url">'+esc(url)+'</div>'+
(excerpt?'<p>'+esc(String(excerpt).slice(0,170))+'</p>':'');
el.hidden=false;
var r=el.getBoundingClientRect();
var left=Math.max(8,Math.min(window.innerWidth-r.width-8,mx+14));
var top=my+18;
if(top+r.height>window.innerHeight-8)top=Math.max(8,my-r.height-14);
el.style.left=left+'px';el.style.top=top+'px';
}
function v7LinkTargetFrom(raw,tab){
raw=String(raw||'').trim();if(!raw||raw.charAt(0)==='#'||/^(?:javascript|mailto|tel|sms):/i.test(raw))return '';
if(raw.indexOf('/p/')===0)return targetUrl(raw)||'';
if(/^https?:\/\//i.test(raw))return raw;
try{return new URL(raw,targetUrl(tab&&tab.url)||location.href).href;}catch(e){return '';}
}
function v7BindLinkPreview(doc,tab){
if(!doc||doc.__v7LinkBound)return;doc.__v7LinkBound=true;
var timer=0,lastUrl='';
function hide(){clearTimeout(timer);v7HideLinkPreview();}
doc.addEventListener('mouseover',function(e){
if(!v7LinkPreviewOn()||v7KillActive())return;
var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a){hide();return;}
var url=v7LinkTargetFrom(a.getAttribute('href'),tab);if(!url||/^https?:\/\/(?:localhost|127\.0\.0\.1)/i.test(url)&&false){hide();return;}
if(url===lastUrl&&!document.getElementById('b-link-preview').hidden)return;
lastUrl=url;clearTimeout(timer);
timer=setTimeout(function(){
if(!v7LinkPreviewOn()||v7KillActive())return;
if(!a.isConnected)return;
var fr=null;try{fr=tab&&tab.iframe?tab.iframe.getBoundingClientRect():null;}catch(err){}
var mx=(e.clientX||0)+(fr?fr.left:0),my=(e.clientY||0)+(fr?fr.top:0);
v7ShowLinkPreview(url,mx,my,'','','');
var cached=v7PeekCache[url];
if(cached){if(cached.at&&Date.now()-cached.at<300000){if(cached.ok)v7ShowLinkPreview(url,mx,my,cached.title,cached.excerpt,cached.siteName||hostOf(url));return;}}
fetch('/api/peek?url='+encodeURIComponent(url),{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
if(!d||!d.ok||!d.preview)return;
var p=d.preview;v7PeekCache[url]={at:Date.now(),ok:true,title:p.title||'',excerpt:p.excerpt||p.description||'',siteName:p.siteName||hostOf(url)};
if(lastUrl===url&&v7LinkPreviewOn()&&!v7KillActive()){
var el=document.getElementById('b-link-preview');if(el&&!el.hidden)v7ShowLinkPreview(url,mx,my,p.title,p.excerpt||p.description,p.siteName||hostOf(url));
}
}).catch(function(){});
},240);
});
doc.addEventListener('mouseout',function(e){
var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;
if(e.relatedTarget&&a.contains(e.relatedTarget))return;
hide();lastUrl='';
});
doc.addEventListener('mousedown',hide,true);
try{if(doc.defaultView)doc.defaultView.addEventListener('scroll',hide,{passive:true,capture:true});}catch(e){}
doc.addEventListener('keydown',hide,true);
}
function openLinkPreviewPanel(){
var on=v7LinkPreviewOn();
var html='<p class="b-m-note">Hover any link inside a proxied page and Cynthia shows a glass card with the real destination plus a title and excerpt fetched through the proxy. Preview metadata is cached for five minutes.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Link previews on hover</strong><small>Works in proxied pages and internal Cynthia pages</small></div><button type="button" class="b-m-toggle'+(on?' on':'')+'" id="b-v7-lp-toggle"></button></div>'+
'<p class="b-m-note">Tip: hold the mouse still on a link for a moment so Cynthia can fetch its preview without racing the pointer.</p>';
openShellModal({eyebrow:'Pages',title:'Hover link previews',sub:'See where a link goes before you click.',body:html,onMount:function(body){
var t=body.querySelector('#b-v7-lp-toggle');if(t)t.addEventListener('click',function(){var v=!v7LinkPreviewOn();bSet(V7_LINK_PREVIEW_KEY,v);t.classList.toggle('on',v);if(!v)v7HideLinkPreview();v7Toast(v?'Link previews on':'Link previews off');});
}});
}
var V7_WIDGET_KEY='px_widget_dock_v1';
var V7_WIDGETS=[['clock','Clock'],['traffic','Traffic'],['route','Route & kill'],['queue','Reading queue'],['notes','Quick note'],['rewind','Rewind'],['sound','Soundscape']];
function v7WidgetCfg(){
var c=bGet(V7_WIDGET_KEY,null);if(!c||typeof c!=='object')c={};
if(!Array.isArray(c.order))c.order=['clock','traffic','route','queue','notes'];
if(!Array.isArray(c.off))c.off=[];
var known=V7_WIDGETS.map(function(w){return w[0];});
c.order=c.order.filter(function(x){return known.indexOf(x)>=0;});
known.forEach(function(k){if(c.order.indexOf(k)<0)c.order.push(k);});
return c;
}
function v7WidgetEnabled(k){return v7WidgetCfg().off.indexOf(k)<0;}
function v7WidgetTrafficSummary(){
var log=v7TrafficLog();var start=v7TodayStart();var n=0,ms=0;
log.forEach(function(e){if(e.at>=start){n++;ms+=Number(e.ms)||0;}});
return {n:n,avg:n?Math.round(ms/n):0,total:log.length};
}
function v7WidgetsHtml(){
if(!sidebarEl)return '';
var cfg=v7WidgetCfg();var enabled=cfg.order.filter(function(k){return cfg.off.indexOf(k)<0;});
var h='<div class="bs-widgets" id="b-bs-widgets"><div class="bs-widgets-head"><span>Widget dock</span><button type="button" id="b-bs-widget-cfg" title="Customize widgets" aria-label="Customize widgets">⚙</button></div>';
if(!enabled.length)h+='<div class="bs-widget-empty">Widgets are hidden. Tap ⚙ to turn them on.</div>';
enabled.forEach(function(k){
if(k==='clock')h+='<div class="bs-widget" data-v7-w="clock"><strong id="b-v7-w-clock">--:--</strong><small id="b-v7-w-date">—</small></div>';
else if(k==='traffic')h+='<div class="bs-widget" data-v7-w="traffic"><div class="bs-widget-row"><strong id="b-v7-w-traffic">0 requests</strong><button type="button" class="bs-widget-link" data-v7-w-open="traffic">graph</button></div><small id="b-v7-w-traffic-sub">today</small><canvas id="b-v7-w-spark" class="bs-spark" width="220" height="34" aria-hidden="true"></canvas></div>';
else if(k==='route')h+='<div class="bs-widget" data-v7-w="route"><div class="bs-widget-row"><strong id="b-v7-w-route">Route</strong><button type="button" class="bs-widget-link" data-v7-w-open="routes">switch</button></div><small id="b-v7-w-route-sub">—</small></div>';
else if(k==='queue')h+='<div class="bs-widget" data-v7-w="queue"><div class="bs-widget-row"><strong id="b-v7-w-queue">Reading queue</strong><button type="button" class="bs-widget-link" data-v7-w-open="reading">open</button></div><small id="b-v7-w-queue-sub">0 saved</small></div>';
else if(k==='notes')h+='<div class="bs-widget" data-v7-w="notes"><strong>Quick note</strong><textarea id="b-v7-w-notes" class="bs-widget-note" rows="3" placeholder="Scratch something…" spellcheck="false">'+esc((function(){try{return localStorage.getItem('px_notes_quick_v1')||'';}catch(e){return '';}})())+'</textarea></div>';
else if(k==='rewind')h+='<div class="bs-widget" data-v7-w="rewind"><div class="bs-widget-row"><strong>Session rewind</strong><button type="button" class="bs-widget-link" data-v7-w-open="rewind">open</button></div><small id="b-v7-w-rewind">—</small></div>';
else if(k==='sound')h+='<div class="bs-widget" data-v7-w="sound"><div class="bs-widget-row"><strong>Focus sound</strong><button type="button" class="bs-widget-link" data-v7-w-open="sound">choose</button></div><small id="b-v7-w-sound">Off</small></div>';
});
h+='</div>';
return h;
}
function v7DrawSpark(){
var cv=document.getElementById('b-v7-w-spark');if(!cv)return;
var ctx=cv.getContext('2d');if(!ctx)return;
var w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);
var log=v7TrafficLog();var now=Date.now();var span=120000;var n=20;var bin=span/n;var counts=[];
for(var i=0;i<n;i++)counts.push(0);
log.forEach(function(e){var age=now-e.at;if(age<0||age>span)return;var idx=Math.min(n-1,Math.floor((span-age)/bin));counts[idx]++;});
var max=1;counts.forEach(function(c){if(c>max)max=c;});
var grad=ctx.createLinearGradient(0,0,w,0);grad.addColorStop(0,'rgba(140,200,255,.95)');grad.addColorStop(1,'rgba(167,139,250,.95)');
ctx.strokeStyle=grad;ctx.lineWidth=2;ctx.lineJoin='round';ctx.beginPath();
counts.forEach(function(c,i){var x=3+(w-6)*i/(n-1);var y=h-4-(h-8)*(c/max);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
ctx.stroke();
ctx.fillStyle='rgba(140,200,255,.16)';ctx.lineTo(w-3,h-2);ctx.lineTo(3,h-2);ctx.closePath();ctx.fill();
}
function v7RefreshWidgets(){
if(!sidebarOpen||!sidebarEl)return;
var cfg=v7WidgetCfg();
var clock=document.getElementById('b-v7-w-clock');
if(clock){var d=new Date();clock.textContent=v7Pad2(d.getHours())+':'+v7Pad2(d.getMinutes());var dateEl=document.getElementById('b-v7-w-date');if(dateEl){try{dateEl.textContent=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});}catch(e){dateEl.textContent=d.toDateString();}}}
var tr=document.getElementById('b-v7-w-traffic');
if(tr){var s=v7WidgetTrafficSummary();tr.textContent=s.n+' request'+(s.n===1?'':'s');var sub=document.getElementById('b-v7-w-traffic-sub');if(sub)sub.textContent='today · avg '+s.avg+' ms';v7DrawSpark();}
var rt=document.getElementById('b-v7-w-route');
if(rt){var r=v7CurrentRoute();rt.textContent=r.name||'This route';var sc=v7SmartCfg();var rsub=document.getElementById('b-v7-w-route-sub');if(rsub)rsub.textContent=(v7KillActive()?'KILL SWITCH ON':(sc.enabled&&sc.name?('Smart best: '+sc.name):'Traffic flowing'));}
var qu=document.getElementById('b-v7-w-queue');
if(qu){var qsub=document.getElementById('b-v7-w-queue-sub');if(qsub)qsub.textContent=queue.length+' saved';}
var rw=document.getElementById('b-v7-w-rewind');
if(rw){var l=v7RewindList();var last=l[l.length-1];rw.textContent=last?('Latest '+v7FmtShort(last.at)+' · '+last.tabs.length+' tabs'):'No snapshot yet';}
var so=document.getElementById('b-v7-w-sound');
if(so){var type=(typeof v7Sound!=='undefined'&&v7Sound.type)||'off';so.textContent=type==='off'?'Off':('Playing · '+type);}
}
function v7BindSidebarWidgets(){
if(!sidebarEl||sidebarEl.__v7WidgetsBound)return;sidebarEl.__v7WidgetsBound=true;
sidebarEl.addEventListener('click',function(e){
var cfgBtn=e.target&&e.target.closest?e.target.closest('#b-bs-widget-cfg'):null;
if(cfgBtn){openWidgetDockPanel();return;}
var op=e.target&&e.target.closest?e.target.closest('[data-v7-w-open]'):null;
if(op){var k=op.getAttribute('data-v7-w-open');if(k==='traffic')openTrafficPanel();else if(k==='routes')openRoutesPanel();else if(k==='reading')openReadingPanel();else if(k==='rewind')openRewindPanel();else if(k==='sound')openSoundscapePanel();return;}
});
sidebarEl.addEventListener('input',function(e){
var ta=e.target&&e.target.id==='b-v7-w-notes'?e.target:null;
if(ta){try{localStorage.setItem('px_notes_quick_v1',ta.value);}catch(err){}}
});
}
function openWidgetDockPanel(){
var html='<p class="b-m-note">Choose which live widgets sit in the vertical-tabs sidebar dock. Open the sidebar from the toolbar or with the sidebar button to see them.</p><div class="b-m-list" id="b-v7-wd-list"></div><div class="b-m-inline"><button type="button" class="b-m-btn" id="b-v7-wd-open">Open sidebar</button></div>';
openShellModal({eyebrow:'Appearance',title:'Sidebar widget dock',sub:'Live widgets tucked under your vertical tabs.',body:html,onMount:function(body){
var list=body.querySelector('#b-v7-wd-list');
function paint(){
var cfg=v7WidgetCfg();
list.innerHTML=cfg.order.map(function(k,i){
var def=V7_WIDGETS.filter(function(w){return w[0]===k;})[0]||[k,k];var on=cfg.off.indexOf(k)<0;
return '<div class="b-m-item"><span class="b-m-ic plain">'+(on?'◉':'○')+'</span><div class="b-m-item-main"><strong>'+esc(def[1])+'</strong><small>'+(on?'Visible in the sidebar dock':'Hidden')+'</small></div><button type="button" class="b-m-btn" data-v7-wd-up="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="b-m-btn" data-v7-wd-down="'+i+'" '+(i===cfg.order.length-1?'disabled':'')+'>↓</button><button type="button" class="b-m-toggle'+(on?' on':'')+'" data-v7-wd-toggle="'+esc(k)+'"></button></div>';
}).join('');
list.querySelectorAll('[data-v7-wd-toggle]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-v7-wd-toggle');var c=v7WidgetCfg();if(c.off.indexOf(k)>=0)c.off=c.off.filter(function(x){return x!==k;});else c.off.push(k);bSet(V7_WIDGET_KEY,c);paint();if(sidebarOpen)renderSidebar();});});
list.querySelectorAll('[data-v7-wd-up]').forEach(function(b){b.addEventListener('click',function(){var i=parseInt(b.getAttribute('data-v7-wd-up'),10);var c=v7WidgetCfg();if(i>0){var t=c.order[i-1];c.order[i-1]=c.order[i];c.order[i]=t;bSet(V7_WIDGET_KEY,c);paint();if(sidebarOpen)renderSidebar();}});});
list.querySelectorAll('[data-v7-wd-down]').forEach(function(b){b.addEventListener('click',function(){var i=parseInt(b.getAttribute('data-v7-wd-down'),10);var c=v7WidgetCfg();if(i<c.order.length-1){var t=c.order[i+1];c.order[i+1]=c.order[i];c.order[i]=t;bSet(V7_WIDGET_KEY,c);paint();if(sidebarOpen)renderSidebar();}});});
}
body.querySelector('#b-v7-wd-open').addEventListener('click',function(){closeShellModal();setSidebar(true);});
paint();
}});
}
var V7_VTAB_KEY='px_vtab_previews_v1';
var v7SidePreviewTimer=0;
function v7SidePreviewOn(){return bGet(V7_VTAB_KEY,true)!==false;}
function v7ShowSidePreview(tab,anchor){
if(!tab||!anchor)return;
clearTimeout(v7SidePreviewTimer);
var card=ensureTabPreview();card.classList.add('side');card.classList.add('b-side-preview');
var host=tab.url?hostOf(tab.url):'';var initial=tab.incognito?'◐':((host||'✦').charAt(0)||'✦').toUpperCase();var hue=tab.url&&!tab.incognito?hueOf(host):0;
var target=tab.url?targetUrl(tab.url):'';
var group=tab.group?(' · '+groupName(tab.group)):'';
card.innerHTML='<img class="b-tp-shot" alt="" src="'+(target?'/api/shot?url='+encodeURIComponent(target):'')+'" onerror="this.style.display=\'none\'">'+
'<div class="b-tp-meta"><span class="b-tp-fav"'+(hue?' style="--h:'+hue+'"':'')+'>'+esc(initial)+'</span><div class="b-tp-tx"><strong>'+esc(tabTitle(tab))+'</strong><small>'+esc(tab.url?displayUrl(tab.url):'Start page')+'</small></div></div>'+
'<div class="b-side-preview-meta"><span>'+(tab.incognito?'Private tab':(tab.loading?'Loading…':(tab.lazy?'Sleeping':'Open')))+group+'</span><span>'+(tab.zoom!==1?Math.round(tab.zoom*100)+'%':'')+'</span></div>';
card.hidden=false;
var r=anchor.getBoundingClientRect();var left=sidebarEl?sidebarEl.getBoundingClientRect().right+10:r.right+10;left=Math.max(8,Math.min(window.innerWidth-318,left));
var top=Math.max(8,Math.min(window.innerHeight-220,r.top-6));
card.style.left=left+'px';card.style.top=top+'px';
}
function v7BindSidebarPreview(){
if(!sidebarEl||sidebarEl.__v7PreviewBound)return;sidebarEl.__v7PreviewBound=true;
var hoverItem=null;
sidebarEl.addEventListener('mouseover',function(e){
if(!v7SidePreviewOn())return;
var item=e.target&&e.target.closest?e.target.closest('.bs-item[data-bs-tab]'):null;
if(!item||item===hoverItem)return;
hoverItem=item;var tab=findTab(item.getAttribute('data-bs-tab'));if(!tab)return;
clearTimeout(v7SidePreviewTimer);
v7SidePreviewTimer=setTimeout(function(){if(item.isConnected&&v7SidePreviewOn())v7ShowSidePreview(tab,item);},320);
});
sidebarEl.addEventListener('mouseout',function(e){
var item=e.target&&e.target.closest?e.target.closest('.bs-item[data-bs-tab]'):null;if(!item)return;
if(e.relatedTarget&&item.contains(e.relatedTarget))return;
hoverItem=null;clearTimeout(v7SidePreviewTimer);hideTabPreview();
});
sidebarEl.addEventListener('scroll',function(){clearTimeout(v7SidePreviewTimer);hideTabPreview();},true);
}
function openVTabPreviewPanel(){
var on=v7SidePreviewOn();
var html='<p class="b-m-note">Vertical tab previews show a richer card when you hover a tab in the vertical sidebar — screenshot, address, group and loading state — positioned beside the sidebar so it never covers the tab list.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Vertical tab previews</strong><small>Show large preview cards beside the sidebar</small></div><button type="button" class="b-m-toggle'+(on?' on':'')+'" id="b-v7-vt-toggle"></button></div>'+
'<p class="b-m-note">Open the vertical tabs sidebar from the toolbar or the “Toggle vertical tabs” command in the palette.</p>';
openShellModal({eyebrow:'Appearance',title:'Vertical tab previews',sub:'Rich hover previews for the sidebar tab list.',body:html,onMount:function(body){
var t=body.querySelector('#b-v7-vt-toggle');if(t)t.addEventListener('click',function(){var v=!v7SidePreviewOn();bSet(V7_VTAB_KEY,v);t.classList.toggle('on',v);if(v)setSidebar(true);else hideTabPreview();v7Toast(v?'Vertical previews on':'Vertical previews off');});
}});
}
function v7EnhanceSidebar(){
if(!sidebarEl||!sidebarOpen)return;
v7BindSidebarWidgets();
v7BindSidebarPreview();
v7RefreshWidgets();
}
var V7_GESTURES_KEY='px_gestures_v1';
var v7Gesture={active:false,trail:[],anchorX:0,anchorY:0,lastX:0,lastY:0,offsetX:0,offsetY:0,suppressUntil:0};
function v7GesturesOn(){return bGet(V7_GESTURES_KEY,true)!==false;}
function v7GestureLabel(seq){
var map={L:'Back',R:'Forward',U:'New tab',D:'Close tab',UD:'Reload page',DU:'Reopen closed tab',LR:'Duplicate tab',RL:'Duplicate tab',UL:'Close other tabs'};
return map[seq]||'Keep dragging…';
}
function v7GestureGlyph(dir){return dir==='L'?'←':(dir==='R'?'→':(dir==='U'?'↑':(dir==='D'?'↓':dir)));}
function v7GestureHud(show){
var el=document.getElementById('b-gesture-hud');if(!el)return;
if(!show){el.hidden=true;return;}
el.hidden=false;
el.style.left=Math.max(8,Math.min(window.innerWidth-210,v7Gesture.lastX+18))+'px';
el.style.top=Math.max(8,Math.min(window.innerHeight-80,v7Gesture.lastY+18))+'px';
}
function v7GesturePaint(){
var el=document.getElementById('b-gesture-hud');if(!el)return;
var seq=v7Gesture.trail.join('');
var glyphs=v7Gesture.trail.map(v7GestureGlyph).join(' ');
el.innerHTML='<span class="b-gh-arrows">'+(glyphs||'●')+'</span><span class="b-gh-label">'+(seq?v7GestureLabel(seq):'Mouse gesture')+'</span>';
v7GestureHud(true);
}
function v7GestureStart(e,ox,oy){
if(e.button!==2||!v7GesturesOn()||v7KillActive())return;
v7Gesture.active=true;v7Gesture.trail=[];v7Gesture.anchorX=e.clientX;v7Gesture.anchorY=e.clientY;v7Gesture.lastX=e.clientX+(ox||0);v7Gesture.lastY=e.clientY+(oy||0);v7Gesture.offsetX=ox||0;v7Gesture.offsetY=oy||0;
v7GesturePaint();
}
function v7GestureMove(e){
if(!v7Gesture.active)return;
var dx=e.clientX-v7Gesture.anchorX,dy=e.clientY-v7Gesture.anchorY;
if(Math.hypot(dx,dy)<26)return;
var dir=Math.abs(dx)>=Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U');
var trail=v7Gesture.trail;
if(trail[trail.length-1]!==dir){trail.push(dir);if(trail.length>4)trail.shift();v7Gesture.anchorX=e.clientX;v7Gesture.anchorY=e.clientY;}
v7Gesture.lastX=e.clientX+v7Gesture.offsetX;v7Gesture.lastY=e.clientY+v7Gesture.offsetY;
v7GesturePaint();
}
function v7GestureEnd(e){
if(!v7Gesture.active)return;
v7Gesture.active=false;
var seq=v7Gesture.trail.join('');
v7Gesture.trail=[];
setTimeout(function(){v7GestureHud(false);},450);
if(!seq)return;
v7Gesture.suppressUntil=Date.now()+500;
setTimeout(function(){v7RunGesture(seq);},10);
}
function v7RunGesture(seq){
var tab=activeTab();
var did=false;
if(seq==='L'){if(tab&&tab.url){try{tab.iframe.contentWindow.history.back();did=true;}catch(e){}}}
else if(seq==='R'){if(tab&&tab.url){try{tab.iframe.contentWindow.history.forward();did=true;}catch(e){}}}
else if(seq==='U'){makeTab();did=true;}
else if(seq==='D'){closeActive();did=true;}
else if(seq==='UD'||seq==='DU'){if(seq==='UD'){if(tab&&tab.url){reloadActiveTab();did=true;}}else{reopenClosed();did=true;}}
else if(seq==='LR'||seq==='RL'){if(tab)duplicateTab(tab);did=true;}
else if(seq==='UL'){
if(tab&&state.tabs.length>1){
var oldToast=window.PX&&PX.toast;if(oldToast){try{PX.toast=function(){};}catch(e){}}
try{state.tabs.slice().forEach(function(t){if(t.id!==tab.id)closeTab(t.id);});}finally{if(oldToast){try{PX.toast=oldToast;}catch(e){}}}
did=true;
}
}
if(did)v7Toast('Gesture: '+(seq.split('').map(v7GestureGlyph).join(' '))+' · '+v7GestureLabel(seq),{duration:1400});
}
function openGesturesPanel(){
var on=v7GesturesOn();
var rows=[['←','Back'],['→','Forward'],['↑','New tab'],['↓','Close tab'],['↑ ↓','Reload page'],['↓ ↑','Reopen closed tab'],['← →','Duplicate tab'],['↑ ←','Close other tabs']];
var html='<p class="b-m-note">Hold the right mouse button inside a page and drag in a direction to run a gesture. A glowing trail shows the gesture in progress; release to run it. Normal right-click menus still work when you do not drag.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Mouse gestures</strong><small>Right-button drag navigation</small></div><button type="button" class="b-m-toggle'+(on?' on':'')+'" id="b-v7-gest-toggle"></button></div>'+
'<div class="b-m-section"><div class="b-m-title">Gesture map</div><div class="b-m-list">'+rows.map(function(r){return '<div class="b-m-item"><span class="b-m-ic plain">'+esc(r[0])+'</span><div class="b-m-item-main"><strong>'+esc(r[1])+'</strong><small>Hold right button &amp; drag '+esc(r[0])+'</small></div></div>';}).join('')+'</div></div>';
openShellModal({eyebrow:'Controls',title:'Mouse gestures',sub:'Navigate with a flick of the right mouse button.',body:html,onMount:function(body){
var t=body.querySelector('#b-v7-gest-toggle');if(t)t.addEventListener('click',function(){var v=!v7GesturesOn();bSet(V7_GESTURES_KEY,v);t.classList.toggle('on',v);v7Toast(v?'Mouse gestures on':'Mouse gestures off');});
}});
}
function v7BindGestures(doc,tab){
if(!doc||doc.__v7GesturesBound)return;doc.__v7GesturesBound=true;
function off(){try{var r=tab&&tab.iframe?tab.iframe.getBoundingClientRect():{left:0,top:0};return {x:r.left,y:r.top};}catch(e){return {x:0,y:0};}}
doc.addEventListener('mousedown',function(e){if(e.button!==2)return;var o=off();v7GestureStart(e,o.x,o.y);},true);
doc.addEventListener('mousemove',function(e){if(v7Gesture.active)v7GestureMove(e);},true);
doc.addEventListener('mouseup',function(e){if(e.button!==2)return;v7GestureEnd(e);},true);
doc.addEventListener('contextmenu',function(e){if(Date.now()<v7Gesture.suppressUntil||v7Gesture.active&&v7Gesture.trail.length){e.preventDefault();e.stopPropagation();}},true);
try{if(doc.defaultView)doc.defaultView.addEventListener('blur',function(){if(v7Gesture.active){v7Gesture.active=false;v7GestureHud(false);}});}catch(e){}
}
var V7_VIM_KEY='px_vim_nav_v1';
var v7VimPending={key:'',at:0};
var v7VimHudTimer=0;
function v7VimOn(){return bGet(V7_VIM_KEY,false)===true;}
function v7VimHud(msg){
var el=document.getElementById('b-vim-hud');if(!el)return;
if(!msg){el.hidden=true;return;}
el.hidden=false;el.textContent=msg;clearTimeout(v7VimHudTimer);v7VimHudTimer=setTimeout(function(){el.hidden=true;},1400);
}
function v7ActiveScrollDoc(){
var doc=null;try{doc=activeDoc();}catch(e){}
if(!doc||!doc.documentElement)return null;
return doc;
}
function v7VimScroll(dx,dy){
var doc=v7ActiveScrollDoc();if(!doc)return;
var w=doc.defaultView||window;
try{w.scrollBy({left:dx,top:dy,behavior:'auto'});}catch(e){try{w.scrollBy(dx,dy);}catch(err){}}
}
function v7VimPage(mult){
var doc=v7ActiveScrollDoc();if(!doc)return;
var w=doc.defaultView||window;var step=Math.max(240,(w.innerHeight||600)*(mult||0.85));
v7VimScroll(0,step);
}
function v7VimKey(e){
if(!v7VimOn()||e.ctrlKey||e.metaKey||e.altKey)return;
if(typingTarget(e)||shellModalOpen()||keysOpen()||menuOpen()||ctxOpen()||suggestOpen())return;
if(document.getElementById('b-reader2')&&!document.getElementById('b-reader2').hidden)return;
var k=e.key;
if(!k||k.length>1&&k!=='Escape')return;
var now=Date.now();
if(k==='Escape'){v7VimPending.key='';return;}
if(v7VimPending.key==='g'&&now-v7VimPending.at<1200){
v7VimPending.key='';
if(k==='g'){var doc=v7ActiveScrollDoc();if(doc)try{(doc.defaultView||window).scrollTo(0,0);}catch(err){}v7VimHud('gg · top');e.preventDefault();return;}
}
if(v7VimPending.key==='g'){v7VimPending.key='';}
if(k==='g'){v7VimPending.key='g';v7VimPending.at=now;v7VimHud('g…');e.preventDefault();return;}
var doc=v7ActiveScrollDoc();var w=doc?(doc.defaultView||window):null;var handled=true;var msg='';
if(k==='j'){v7VimScroll(0,95);msg='j · down';}
else if(k==='k'){v7VimScroll(0,-95);msg='k · up';}
else if(k==='d'){v7VimPage(0.5);msg='d · half page down';}
else if(k==='u'){v7VimPage(-0.5);msg='u · half page up';}
else if(k==='h'){v7VimScroll(-95,0);msg='h · left';}
else if(k==='l'){v7VimScroll(95,0);msg='l · right';}
else if(k==='f'){v7VimPage(0.9);msg='f · page down';}
else if(k==='b'){v7VimPage(-0.9);msg='b · page up';}
else if(k==='G'){if(w&&doc){try{w.scrollTo(0,doc.documentElement.scrollHeight);}catch(err){}}msg='G · bottom';}
else if(k==='r'){reloadActiveTab();msg='r · reload';}
else if(k==='o'){focusStart();msg='o · search';}
else if(k==='/'){openFind();msg='/ · find';}
else if(k==='n'){findStep(1);msg='n · next match';}
else if(k==='N'){findStep(-1);msg='N · previous match';}
else if(k==='H'){if(backBtn&&!backBtn.disabled)backBtn.click();msg='H · back';}
else if(k==='L'){if(fwdBtn&&!fwdBtn.disabled)fwdBtn.click();msg='L · forward';}
else if(k==='t'){makeTab();msg='t · new tab';}
else if(k==='x'){closeActive();msg='x · close tab';}
else if(k==='y'){copyActiveLink();msg='y · copy link';}
else if(k==='p'){reopenClosed();msg='p · reopen tab';}
else if(k==='?'){openKeys();msg='? · shortcuts';}
else handled=false;
if(handled){e.preventDefault();e.stopPropagation();if(msg)v7VimHud(msg);}
}
function openVimPanel(){
var on=v7VimOn();
var keys=[['j / k','Scroll down / up'],['d / u','Half page down / up'],['f / b','Full page down / up'],['h / l','Scroll left / right'],['g g','Jump to top'],['G','Jump to bottom'],['r','Reload page'],['o','Open start/search'],['/','Find in page'],['n / N','Next / previous match'],['H / L','Back / forward history'],['t','New tab'],['x','Close tab'],['y','Copy current link'],['p','Reopen closed tab']];
var html='<p class="b-m-note">Vim navigation lets you drive the browser with single keys — no Ctrl or Alt needed. It stays out of the way whenever you are typing in an input, a search box or a panel.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Vim-style navigation</strong><small>Single-key scrolling, tabs and history</small></div><button type="button" class="b-m-toggle'+(on?' on':'')+'" id="b-v7-vim-toggle"></button></div>'+
'<div class="b-m-section"><div class="b-m-title">Key map</div><div class="b-v7-keys">'+keys.map(function(x){return '<div class="b-v7-key"><kbd>'+esc(x[0])+'</kbd><span>'+esc(x[1])+'</span></div>';}).join('')+'</div></div>';
openShellModal({eyebrow:'Controls',title:'Vim navigation',sub:'Keyboard-first browsing with single-key shortcuts.',wide:true,body:html,onMount:function(body){
var t=body.querySelector('#b-v7-vim-toggle');if(t)t.addEventListener('click',function(){var v=!v7VimOn();bSet(V7_VIM_KEY,v);t.classList.toggle('on',v);v7Toast(v?'Vim navigation on — press j/k to scroll':'Vim navigation off');});
}});
}
var V7_CSS_KEY='px_custom_css_v1';
function v7GetCustomCss(){try{return localStorage.getItem(V7_CSS_KEY)||'';}catch(e){return '';}}
function v7ApplyCustomCssToDoc(doc){
if(!doc)return;
var css=v7GetCustomCss();
var st=doc.getElementById?doc.getElementById('b-v7-custom-css'):null;
if(!css){if(st&&st.parentNode)st.parentNode.removeChild(st);return;}
if(!st){st=doc.createElement('style');st.id='b-v7-custom-css';(doc.head||doc.documentElement||doc.body).appendChild(st);}
st.textContent=css.replace(/<\/style/gi,'<\\/style');
}
function v7ApplyCustomCss(){
try{v7ApplyCustomCssToDoc(document);}catch(e){}
state.tabs.forEach(function(t){
try{var docs=[];collectTranslatableDocs(docs,t.iframe.contentWindow,0);docs.forEach(function(d){try{v7ApplyCustomCssToDoc(d);}catch(e){}});}catch(e){}
});
}
function v7ThemeStudioHtml(){
var css=v7GetCustomCss();
return '<div class="b-m-section" id="b-v7-theme-studio"><div class="b-m-title">Theme Studio 2.0 · custom CSS</div>'+
'<textarea class="b-m-textarea" id="b-v7-css" spellcheck="false" placeholder="&#10;.b-modal-card{border-radius:28px}">'+esc(css)+'</textarea>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-css-apply">Apply CSS</button><button type="button" class="b-m-btn danger" id="b-v7-css-clear">Clear CSS</button><button type="button" class="b-m-btn" id="b-v7-theme-export">⤓ Export theme</button><button type="button" class="b-m-btn" id="b-v7-theme-import-file">⤒ Import JSON</button><input type="file" id="b-v7-theme-file" accept="application/json,.json" hidden></div>'+
'<details class="b-v7-paste"><summary>Paste theme JSON instead</summary><textarea class="b-m-textarea" id="b-v7-theme-paste" spellcheck="false" placeholder="Paste an exported Cynthia theme JSON here…" style="min-height:70px;margin-top:6px"></textarea><button type="button" class="b-m-btn primary" id="b-v7-theme-import-paste" style="margin-top:6px">Apply pasted JSON</button></details>'+
'<p class="b-m-note" id="b-v7-theme-msg">Custom CSS is injected into Cynthia’s shell and framed pages. Export saves your theme, presets and custom CSS as a JSON file you can import on another device.</p></div>';
}
function v7ApplyThemeImport(text,body){
try{
var data=JSON.parse(String(text||''));
if(!data||typeof data!=='object')throw new Error('Not a theme file');
if(data.theme&&typeof data.theme==='object'){
if(data.theme.schedule&&typeof data.theme.schedule==='object'){var sch=getThemeSchedule();Object.assign(sch,data.theme.schedule);bSet('px_theme_schedule_v1',sch);}
applyThemeSnapshot(data.theme);
}
if(Array.isArray(data.presets))saveThemePresets(data.presets);
if(typeof data.customCss==='string'){try{localStorage.setItem(V7_CSS_KEY,data.customCss);}catch(e){}v7ApplyCustomCss();var ta=body?body.querySelector('#b-v7-css'):null;if(ta)ta.value=data.customCss;}
if(body){
var t='system';try{t=localStorage.getItem('px_theme')||'system';}catch(e){}
var a='rose';try{a=localStorage.getItem('px_accent')||'rose';}catch(e){}
var bg=bGet('px_shell_bg_v1','aurora');
body.querySelectorAll('[data-tmode]').forEach(function(x){x.classList.toggle('primary',x.getAttribute('data-tmode')===t);});
body.querySelectorAll('[data-acc]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-acc')===a);});
body.querySelectorAll('[data-bgopt]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-bgopt')===bg);});
var dIn=body.querySelector('#b-theme-dark'),lIn=body.querySelector('#b-theme-light');if(dIn){var s2=getThemeSchedule();dIn.value=s2.dark||'20:00';if(lIn)lIn.value=s2.light||'07:00';}
}
v7Toast('Theme imported — custom CSS and presets applied',{duration:2200});
return true;
}catch(e){v7Toast('Could not import theme: '+String(e&&e.message||e),{error:true});return false;}
}
function v7BindThemeStudio(body){
var ta=body.querySelector('#b-v7-css'),msg=body.querySelector('#b-v7-theme-msg');
function setMsg(t){if(msg)msg.textContent=t;}
var applyBtn=body.querySelector('#b-v7-css-apply');
if(applyBtn)applyBtn.addEventListener('click',function(){
try{localStorage.setItem(V7_CSS_KEY,ta?ta.value:'');}catch(e){}
v7ApplyCustomCss();v7Toast('Custom CSS applied across the browser');setMsg('Custom CSS saved and applied.');
});
var clearBtn=body.querySelector('#b-v7-css-clear');
if(clearBtn)clearBtn.addEventListener('click',function(){if(ta)ta.value='';try{localStorage.removeItem(V7_CSS_KEY);}catch(e){}v7ApplyCustomCss();v7Toast('Custom CSS cleared');setMsg('Custom CSS removed.');});
var exp=body.querySelector('#b-v7-theme-export');
if(exp)exp.addEventListener('click',function(){
var payload={format:'cynthia-theme',version:2,exportedAt:Date.now(),theme:snapshotTheme(),presets:getThemePresets(),customCss:v7GetCustomCss()};
var json=JSON.stringify(payload,null,2);
try{
var blob=new Blob([json],{type:'application/json'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download='cynthia-theme.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},1500);
}catch(e){}
try{copyTextValue(json,'Theme JSON copied');}catch(e){}
setMsg('Exported cynthia-theme.json and copied the JSON to your clipboard.');
v7Toast('Theme exported — check your downloads');
});
var impBtn=body.querySelector('#b-v7-theme-import-file'),fileIn=body.querySelector('#b-v7-theme-file');
if(impBtn&&fileIn){impBtn.addEventListener('click',function(){fileIn.click();});fileIn.addEventListener('change',function(){var f=fileIn.files&&fileIn.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){if(v7ApplyThemeImport(String(rd.result||''),body)){setMsg('Imported '+f.name);}fileIn.value='';};rd.onerror=function(){v7Toast('Could not read that file',{error:true});};rd.readAsText(f);});}
var pasteBtn=body.querySelector('#b-v7-theme-import-paste'),pasteIn=body.querySelector('#b-v7-theme-paste');
if(pasteBtn&&pasteIn)pasteBtn.addEventListener('click',function(){if(v7ApplyThemeImport(pasteIn.value,body)){pasteIn.value='';setMsg('Imported pasted theme JSON.');}});
}
var V7_SOUND_KEY='px_soundscape_v1';
var v7Sound={ctx:null,master:null,nodes:[],type:'off',startedByFocus:false};
function v7SoundCfg(){
var c=bGet(V7_SOUND_KEY,null);if(!c||typeof c!=='object')c={};
if(typeof c.type!=='string')c.type='off';
c.volume=typeof c.volume==='number'?Math.max(0,Math.min(1,c.volume)):0.4;
if(typeof c.autoFocus!=='boolean')c.autoFocus=false;
return c;
}
function v7SoundSave(patch){var c=v7SoundCfg();Object.assign(c,patch||{});bSet(V7_SOUND_KEY,c);return c;}
function v7SoundNoiseBuffer(ctx,seconds,brown){
var len=Math.max(1,Math.floor(ctx.sampleRate*seconds));
var buf=ctx.createBuffer(1,len,ctx.sampleRate);var data=buf.getChannelData(0);
var last=0;
for(var i=0;i<len;i++){
var white=Math.random()*2-1;
if(brown){last=(last+0.02*white)/1.02;data[i]=last*3.2;}else data[i]=white*0.7;
}
return buf;
}
function v7SoundStop(){
try{v7Sound.nodes.forEach(function(n){try{if(n.stop)n.stop();}catch(e){}try{if(n.disconnect)n.disconnect();}catch(e){}});}catch(e){}
v7Sound.nodes=[];
try{if(v7Sound.ctx&&v7Sound.ctx.state!=='closed'){var cl=v7Sound.ctx.close();if(cl&&cl.catch)cl.catch(function(){});}}catch(e){}
v7Sound.ctx=null;v7Sound.master=null;v7Sound.type='off';v7Sound.startedByFocus=false;
v7RefreshWidgets();
}
function v7SoundStart(type){
if(!type||type==='off'){v7SoundStop();v7SoundSave({type:'off'});return true;}
var AC=window.AudioContext||window.webkitAudioContext;
if(!AC){v7Toast('Web Audio is not available in this browser',{error:true});return false;}
v7SoundStop();
var ctx;
try{ctx=new AC();}catch(e){v7Toast('Could not start audio: '+String(e&&e.message||e),{error:true});return false;}
var cfg=v7SoundCfg();var master=ctx.createGain();master.gain.value=cfg.volume;master.connect(ctx.destination);
v7Sound.ctx=ctx;v7Sound.master=master;v7Sound.type=type;
function add(n){v7Sound.nodes.push(n);return n;}
try{
if(type==='rain'){
var src=add(ctx.createBufferSource());src.buffer=v7SoundNoiseBuffer(ctx,4,false);src.loop=true;
var lp=add(ctx.createBiquadFilter());lp.type='lowpass';lp.frequency.value=5200;
var hp=add(ctx.createBiquadFilter());hp.type='highpass';hp.frequency.value=380;
var g=add(ctx.createGain());g.gain.value=0.34;
src.connect(hp);hp.connect(lp);lp.connect(g);g.connect(master);src.start();
var r2=add(ctx.createBufferSource());r2.buffer=v7SoundNoiseBuffer(ctx,3,true);r2.loop=true;
var l2=add(ctx.createBiquadFilter());l2.type='lowpass';l2.frequency.value=900;
var g2=add(ctx.createGain());g2.gain.value=0.26;r2.connect(l2);l2.connect(g2);g2.connect(master);r2.start();
}else if(type==='brown'){
var s=add(ctx.createBufferSource());s.buffer=v7SoundNoiseBuffer(ctx,5,true);s.loop=true;
var l=add(ctx.createBiquadFilter());l.type='lowpass';l.frequency.value=720;
var gg=add(ctx.createGain());gg.gain.value=0.55;s.connect(l);l.connect(gg);gg.connect(master);s.start();
}else if(type==='waves'){
var w=add(ctx.createBufferSource());w.buffer=v7SoundNoiseBuffer(ctx,6,false);w.loop=true;
var wl=add(ctx.createBiquadFilter());wl.type='lowpass';wl.frequency.value=820;
var wg=add(ctx.createGain());wg.gain.value=0.26;
var lfo=add(ctx.createOscillator());lfo.type='sine';lfo.frequency.value=0.11;
var lfoG=add(ctx.createGain());lfoG.gain.value=0.2;
w.connect(wl);wl.connect(wg);wg.connect(master);lfo.connect(lfoG);lfoG.connect(wg.gain);w.start();lfo.start();
}else if(type==='cafe'){
var c1=add(ctx.createBufferSource());c1.buffer=v7SoundNoiseBuffer(ctx,4,true);c1.loop=true;
var cf=add(ctx.createBiquadFilter());cf.type='bandpass';cf.frequency.value=520;cf.Q.value=0.7;
var cg=add(ctx.createGain());cg.gain.value=0.42;c1.connect(cf);cf.connect(cg);cg.connect(master);c1.start();
var c2=add(ctx.createBufferSource());c2.buffer=v7SoundNoiseBuffer(ctx,3,false);c2.loop=true;
var ch=add(ctx.createBiquadFilter());ch.type='highpass';ch.frequency.value=1800;
var cg2=add(ctx.createGain());cg2.gain.value=0.045;c2.connect(ch);ch.connect(cg2);cg2.connect(master);c2.start();
}else if(type==='pad'){
var freqs=[130.81,196.0,261.63];var pg=add(ctx.createGain());pg.gain.value=0.06;pg.connect(master);
var filt=add(ctx.createBiquadFilter());filt.type='lowpass';filt.frequency.value=640;filt.connect(pg);
freqs.forEach(function(f,i){
var o=add(ctx.createOscillator());o.type=i===0?'sine':'triangle';o.frequency.value=f+(i-1)*0.6;
var og=add(ctx.createGain());og.gain.value=0.32/(i+1);o.connect(og);og.connect(filt);o.start();
});
var plfo=add(ctx.createOscillator());plfo.frequency.value=0.06;var plg=add(ctx.createGain());plg.gain.value=180;plfo.connect(plg);plg.connect(filt.frequency);plfo.start();
}else{return false;}
}catch(e){v7SoundStop();v7Toast('Could not build that soundscape',{error:true});return false;}
try{if(ctx.state==='suspended'){var rs=ctx.resume();if(rs&&rs.catch)rs.catch(function(){});}}catch(e){}
v7SoundSave({type:type});v7RefreshWidgets();return true;
}
function v7FocusSound(on){
var cfg=v7SoundCfg();if(!cfg.autoFocus||cfg.type==='off')return;
if(on){if(v7Sound.type==='off'){v7SoundStart(cfg.type);v7Sound.startedByFocus=true;}}
else if(v7Sound.startedByFocus){v7SoundStop();}
}
function openSoundscapePanel(){
var cfg=v7SoundCfg();
var opts=[['off','Off','Silence',0,0,0,0],['rain','Rain on glass','Soft rain and low rumble',105,200,255,0.34],['brown','Brown noise','Deep warm rumble',200,170,130,0.5],['waves','Deep waves','Slow ocean swell',60,150,230,0.4],['pad','Cosmic pad','Warm ambient drone',170,120,255,0.36],['cafe','Cafe hum','Gentle room murmur',220,190,150,0.38]];
var html='<p class="b-m-note">Procedural focus soundscapes are generated live in your browser with Web Audio — no audio files are downloaded and nothing leaves this device. Turn one on, then use Focus mode for a distraction-free session.</p>'+
'<div class="b-v7-sound-grid" id="b-v7-sound-grid">'+opts.map(function(o){
return '<button type="button" class="b-v7-sound-card'+(cfg.type===o[0]?' on':'')+'" data-v7-sound="'+o[0]+'"><span class="b-v7-sound-orb" style="background:radial-gradient(circle at 35% 30%,rgba('+o[4]+','+o[5]+','+o[6]+',.95),rgba('+o[4]+','+o[5]+','+o[6]+',.25))"></span><strong>'+esc(o[1])+'</strong><small>'+esc(o[2])+'</small></button>';
}).join('')+'</div>'+
'<div class="b-m-inline"><label class="b-m-note" style="flex:1;min-width:180px">Volume <input type="range" id="b-v7-sound-vol" min="0" max="1" step="0.01" value="'+cfg.volume+'" style="width:100%;accent-color:var(--accent)"></label><button type="button" class="b-m-btn" id="b-v7-sound-stop">■ Stop sound</button></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Auto-play in Focus mode</strong><small>Start the selected soundscape when Focus mode begins and stop it when you leave</small></div><button type="button" class="b-m-toggle'+(cfg.autoFocus?' on':'')+'" id="b-v7-sound-auto"></button></div>'+
'<p class="b-m-note" id="b-v7-sound-status">'+(cfg.type==='off'?'No soundscape playing.':'Playing: '+cfg.type)+'</p>';
openShellModal({eyebrow:'Focus',title:'Focus soundscapes',sub:'Generated ambient sound for deep work and reading.',wide:true,body:html,onMount:function(body){
var status=body.querySelector('#b-v7-sound-status');
var cards=body.querySelectorAll('[data-v7-sound]');
function sync(){
var c=v7SoundCfg();
body.querySelectorAll('[data-v7-sound]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v7-sound')===c.type);});
if(status)status.textContent=v7Sound.type==='off'?'No soundscape playing.':('Playing: '+v7Sound.type+' · volume '+Math.round(c.volume*100)+'%');
}
cards.forEach(function(b){b.addEventListener('click',function(){var type=b.getAttribute('data-v7-sound');if(type==='off'){v7SoundStop();v7SoundSave({type:'off'});sync();return;}if(v7SoundStart(type)){sync();v7Toast('Focus sound: '+type);}});});
var vol=body.querySelector('#b-v7-sound-vol');if(vol)vol.addEventListener('input',function(){var v=Math.max(0,Math.min(1,Number(vol.value)||0));v7SoundSave({volume:v});if(v7Sound.master)try{v7Sound.master.gain.value=v;}catch(e){}sync();});
var stop=body.querySelector('#b-v7-sound-stop');if(stop)stop.addEventListener('click',function(){v7SoundStop();v7SoundSave({type:'off'});sync();v7RefreshWidgets();});
var auto=body.querySelector('#b-v7-sound-auto');if(auto)auto.addEventListener('click',function(){var c=v7SoundCfg();var v=!c.autoFocus;v7SoundSave({autoFocus:v});auto.classList.toggle('on',v);});
sync();
}});
}
var V7_HL_KEY='px_highlights_v1';
var V7_HL_COLORS=[['yellow','#ffe066'],['green','#7ef0b2'],['pink','#ff9ecb'],['blue','#8ecbff']];
function v7Highlights(){var l=bGet(V7_HL_KEY,[]);return Array.isArray(l)?l.filter(function(h){return h&&h.id&&h.url&&h.text;}):[];}
function v7SaveHighlights(l){bSet(V7_HL_KEY,l.slice(0,400));}
function v7HlColorCss(color){var m={yellow:'#ffe066',green:'#7ef0b2',pink:'#ff9ecb',blue:'#8ecbff'};return m[color]||m.yellow;}
function v7InjectHighlightCss(doc){
if(!doc||doc.getElementById('b-v7-hl-css'))return;
var st=doc.createElement('style');st.id='b-v7-hl-css';
st.textContent='mark.b-hl{padding:0 .08em;border-radius:3px;color:#111!important;box-shadow:0 0 0 1px rgba(0,0,0,.08);font:inherit;cursor:pointer;box-decoration-break:clone;-webkit-box-decoration-break:clone} mark.b-hl[data-hlc="yellow"]{background:#ffe066!important} mark.b-hl[data-hlc="green"]{background:#7ef0b2!important} mark.b-hl[data-hlc="pink"]{background:#ff9ecb!important} mark.b-hl[data-hlc="blue"]{background:#8ecbff!important} mark.b-hl.v7-flash{outline:2px solid #4f9dff;outline-offset:2px}';
try{(doc.head||doc.documentElement).appendChild(st);}catch(e){}
}
function v7RemoveHighlightMarks(doc){
if(!doc)return;
try{doc.querySelectorAll('mark.b-hl').forEach(function(m){var p=m.parentNode;if(!p)return;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m);try{p.normalize();}catch(e){}});}catch(e){}
}
function v7ApplyHighlightsToDoc(doc,url){
if(!doc||!doc.body||!url)return;
v7InjectHighlightCss(doc);v7RemoveHighlightMarks(doc);
var list=v7Highlights().filter(function(h){return h.url===url;}).slice(0,40);
if(!list.length)return;
list.forEach(function(h){
var needle=String(h.text||'').trim();if(needle.length<2)return;
var low=needle.toLowerCase();var targetNodes=[];
try{var walker=doc.createTreeWalker(doc.body,4,null,false);var n;while((n=walker.nextNode())){var val=n.nodeValue;if(!val||val.length<1)continue;var pe=n.parentElement;if(!pe)continue;var tag=String(pe.tagName||'').toLowerCase();if(tag==='script'||tag==='style'||tag==='textarea'||tag==='noscript'||tag==='title')continue;if(pe.closest&&pe.closest('mark.b-hl'))continue;targetNodes.push(n);}}catch(e){}
var done=false;
for(var i=0;i<targetNodes.length&&!done;i++){
var node=targetNodes[i];var v=node.nodeValue||'';var idx=v.toLowerCase().indexOf(low);if(idx<0)continue;
try{
var mark=doc.createElement('mark');mark.className='b-hl';mark.setAttribute('data-hlid',h.id);mark.setAttribute('data-hlc',h.color||'yellow');if(h.note)mark.title=h.note;
var mid=node.splitText(idx);mid.splitText(needle.length);mid.parentNode.insertBefore(mark,mid);mark.appendChild(mid);done=true;
}catch(e){}
}
});
}
function v7AddHighlight(text,note,color){
var tab=activeTab();var url=tab?targetUrl(tab.url):'';if(!url){v7Toast('Open a web page first',{error:true});return false;}
text=trim(text||'');if(text.length<2){v7Toast('Select or type some text to highlight',{error:true});return false;}
var list=v7Highlights();
var entry={id:'h'+Date.now().toString(36)+Math.floor(Math.random()*999),url:url,text:text.slice(0,600),note:trim(note||'').slice(0,400),color:color||'yellow',at:Date.now()};
list.push(entry);v7SaveHighlights(list);
try{v7ApplyHighlightsToDoc(activeDoc(),url);}catch(e){}
return true;
}
function openHighlightsPanel(focusId){
var tab=activeTab();var url=tab?targetUrl(tab.url):'';
var selection='';try{var d=activeDoc();var sl=d&&d.getSelection?d.getSelection():null;if(sl)selection=trim(String(sl.toString()));}catch(e){}
if(!selection&&tab&&tab.selection)selection=trim(tab.selection);
selection=selection.slice(0,600);
var color='yellow';
var html='<p class="b-m-note">Highlight text on any proxied page and attach notes. Highlights are restored automatically when you revisit the page and saved only in this browser.</p>'+
'<div class="b-m-section"><div class="b-m-title">New highlight · '+esc(url?hostOf(url):'no page open')+'</div>'+
'<div class="b-v7-selection" id="b-v7-hl-sel">'+(selection?'“'+esc(selection.slice(0,260))+(selection.length>260?'…':'')+'”':'No text selected. Select text on the page, or type a phrase below.')+'</div>'+
'<textarea class="b-m-textarea" id="b-v7-hl-text" placeholder="Text to highlight (filled from your selection)…" style="min-height:56px">'+esc(selection)+'</textarea>'+
'<input class="b-m-input" id="b-v7-hl-note" placeholder="Annotation note (optional)" autocomplete="off">'+
'<div class="b-m-inline"><div class="b-v7-hl-colors" id="b-v7-hl-colors">'+V7_HL_COLORS.map(function(c){return '<button type="button" class="b-v7-hl-dot'+(c[0]===color?' on':'')+'" data-v7-hl-color="'+c[0]+'" title="'+c[0]+'" style="background:'+c[1]+'"></button>';}).join('')+'</div><button type="button" class="b-m-btn primary" id="b-v7-hl-add">✎ Highlight &amp; save</button></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Highlights on this page</div><div class="b-m-list" id="b-v7-hl-list"></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn danger" id="b-v7-hl-clear-page">Clear this page’s highlights</button><button type="button" class="b-m-btn" id="b-v7-hl-copy-all">Copy all as notes</button><button type="button" class="b-m-btn" id="b-v7-hl-export-md">Export Markdown</button><button type="button" class="b-m-btn" id="b-v7-hl-export-study">Study sheet</button><button type="button" class="b-m-btn" id="b-v7-hl-export-json">Export JSON</button></div>';
openShellModal({eyebrow:'Reading',title:'Highlights & annotations',sub:'Mark passages and keep notes beside them.',wide:true,body:html,onMount:function(body){
var listEl=body.querySelector('#b-v7-hl-list');
function paint(){
var all=v7Highlights();
var mine=url?all.filter(function(h){return h.url===url;}):all;
if(!mine.length){listEl.innerHTML='<div class="b-m-empty">No highlights here yet. Select text above and hit “Highlight &amp; save”.</div>';return;}
listEl.innerHTML=mine.slice().reverse().map(function(h){
return '<div class="b-m-item" style="align-items:flex-start"><span class="b-v7-hl-dot on" style="background:'+v7HlColorCss(h.color)+';margin-top:3px"></span><div class="b-m-item-main"><strong style="white-space:normal">'+esc(h.text)+'</strong><small style="white-space:normal">'+(h.note?('Note: '+esc(h.note)):'No note')+' · '+esc(v7FmtShort(h.at))+'</small></div><button type="button" class="b-m-btn" data-v7-hl-locate="'+esc(h.id)+'">Find</button><button type="button" class="b-m-btn" data-v7-hl-note-edit="'+esc(h.id)+'">Note</button><button type="button" class="b-m-btn danger" data-v7-hl-del="'+esc(h.id)+'">×</button></div>';
}).join('');
listEl.querySelectorAll('[data-v7-hl-del]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-v7-hl-del');v7SaveHighlights(v7Highlights().filter(function(h){return h.id!==id;}));if(url){try{v7ApplyHighlightsToDoc(activeDoc(),url);}catch(e){}}paint();});});
listEl.querySelectorAll('[data-v7-hl-locate]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-v7-hl-locate');closeShellModal();setTimeout(function(){try{var d=activeDoc();var m=d&&d.querySelector('mark.b-hl[data-hlid="'+id+'"]');if(m){m.scrollIntoView({block:'center',behavior:'smooth'});m.classList.add('v7-flash');setTimeout(function(){m.classList.remove('v7-flash');},1800);}else v7Toast('Text not found on the page right now');}catch(e){}},80);});});
listEl.querySelectorAll('[data-v7-hl-note-edit]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-v7-hl-note-edit');var all2=v7Highlights();var h=all2.filter(function(x){return x.id===id;})[0];if(!h)return;var note=window.prompt('Annotation note',h.note||'');if(note==null)return;h.note=String(note).slice(0,400);v7SaveHighlights(all2);if(url){try{v7ApplyHighlightsToDoc(activeDoc(),url);}catch(e){}}paint();});});
}
body.querySelectorAll('[data-v7-hl-color]').forEach(function(b){b.addEventListener('click',function(){color=b.getAttribute('data-v7-hl-color');body.querySelectorAll('[data-v7-hl-color]').forEach(function(x){x.classList.toggle('on',x===b);});});});
var addBtn=body.querySelector('#b-v7-hl-add');
addBtn.addEventListener('click',function(){
var text=trim(body.querySelector('#b-v7-hl-text').value);
if(!text)text=selection;
var note=trim(body.querySelector('#b-v7-hl-note').value);
if(v7AddHighlight(text,note,color)){body.querySelector('#b-v7-hl-text').value='';body.querySelector('#b-v7-hl-note').value='';paint();v7Toast('Highlight saved');}
});
var clearBtn=body.querySelector('#b-v7-hl-clear-page');
clearBtn.addEventListener('click',function(){if(!url)return;v7SaveHighlights(v7Highlights().filter(function(h){return h.url!==url;}));try{v7ApplyHighlightsToDoc(activeDoc(),url);}catch(e){}paint();v7Toast('Highlights cleared for this page');});
var copyAll=body.querySelector('#b-v7-hl-copy-all');
copyAll.addEventListener('click',function(){var mine=(url?v7Highlights().filter(function(h){return h.url===url;}):v7Highlights());copyTextValue(mine.map(function(h){return '> '+h.text+(h.note?'\nNote: '+h.note:'')+'\n— '+(h.url||'');}).join('\n\n')||'No highlights yet','Highlights copied as notes');});
var exMd=body.querySelector('#b-v7-hl-export-md');if(exMd)exMd.addEventListener('click',function(){v8ExportHighlightsMarkdown(url?'current':'all');});
var exSt=body.querySelector('#b-v7-hl-export-study');if(exSt)exSt.addEventListener('click',function(){v8ExportHighlightsStudy(url?'current':'all');});
var exJs=body.querySelector('#b-v7-hl-export-json');if(exJs)exJs.addEventListener('click',function(){v8ExportHighlightsJson(url?'current':'all');});
paint();
}});
}
var V7_R2_KEY='px_reader2_v1';
var V7_R2_PROGRESS_KEY='px_reader_progress_v1';
var v7R2={target:'',title:'',article:null,saveTimer:0,utter:null,speaking:false,cfg:null};
function v7R2Cfg(){
var c=bGet(V7_R2_KEY,null);if(!c||typeof c!=='object')c={};
if(typeof c.font!=='string')c.font='serif';
c.size=Math.max(14,Math.min(32,Number(c.size)||18));
if(typeof c.width!=='string')c.width='normal';
c.line=Math.max(1.3,Math.min(2.4,Number(c.line)||1.7));
if(typeof c.paper!=='string')c.paper='dark';
c.rate=Math.max(0.5,Math.min(2.5,Number(c.rate)||1));
return c;
}
function v7R2SaveCfg(c){bSet(V7_R2_KEY,c);}
function v7R2ProgressAll(){var o=bGet(V7_R2_PROGRESS_KEY,{});return o&&typeof o==='object'?o:{};}
function v7R2ProgressFor(url){var o=v7R2ProgressAll();var v=o[url];return v&&typeof v==='object'?v:null;}
function v7R2ProgressSave(url,pct){
var o=v7R2ProgressAll();o[url]={pct:Math.max(0,Math.min(1,Number(pct)||0)),at:Date.now()};
var keys=Object.keys(o);if(keys.length>150){keys.sort(function(a,b){return (o[a].at||0)-(o[b].at||0);});keys.slice(0,keys.length-150).forEach(function(k){delete o[k];});}
bSet(V7_R2_PROGRESS_KEY,o);
}
function v7SanitizeHtml(html){
var doc=null;try{doc=new DOMParser().parseFromString(String(html||''),'text/html');}catch(e){return '';}
if(!doc||!doc.body)return '';
try{
doc.querySelectorAll('script,style,iframe,frame,object,embed,link,meta,form,button,input,select,textarea,noscript').forEach(function(el){el.remove();});
doc.querySelectorAll('*').forEach(function(el){
var attrs=Array.prototype.slice.call(el.attributes||[]);
attrs.forEach(function(a){
var n=String(a.name||'').toLowerCase();var v=String(a.value||'');
if(n.indexOf('on')===0||n==='srcdoc'||(n==='href'||n==='src'||n==='xlink:href')&&/^\s*javascript:/i.test(v))el.removeAttribute(a.name);
});
if(el.tagName==='A'&&el.getAttribute('href')){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');}
});
}catch(e){}
return doc.body.innerHTML;
}
function v7IsReader2Open(){var el=document.getElementById('b-reader2');return !!(el&&!el.hidden);}
function v7StopR2Speech(){
v7R2.speaking=false;
try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}
var btn=document.querySelector('#b-r2-tts');if(btn)btn.textContent='▶ Read aloud';
}
function closeReader2(){
var el=document.getElementById('b-reader2');if(!el)return;
v7StopR2Speech();el.hidden=true;root.classList.remove('reader2-open');
if(v7R2.saveTimer){clearTimeout(v7R2.saveTimer);v7R2.saveTimer=0;}
try{if(document.getElementById('b-r2-scroll'))v7R2SaveProgressNow();}catch(e){}
}
function v7R2SaveProgressNow(){
var el=document.getElementById('b-r2-scroll');if(!el||!v7R2.target)return;
var max=el.scrollHeight-el.clientHeight;var pct=max>0?el.scrollTop/max:0;
v7R2ProgressSave(v7R2.target,pct);
}
function v7R2ApplyLook(){
var el=document.getElementById('b-reader2');var cnt=document.getElementById('b-r2-article');if(!el||!cnt)return;
var c=v7R2Cfg();
el.setAttribute('data-r2-font',c.font);el.setAttribute('data-r2-paper',c.paper);
cnt.style.fontSize=c.size+'px';cnt.style.lineHeight=String(c.line);
cnt.style.maxWidth=c.width==='narrow'?'620px':(c.width==='wide'?'860px':'740px');
var iw=el.querySelector('#b-r2-width');if(iw)iw.value=c.width;
var is=el.querySelector('#b-r2-sizeval');if(is)is.textContent=c.size+' px';
var ir=el.querySelector('#b-r2-rate');if(ir)ir.value=String(c.rate);
}
function v7R2Speak(){
var syn=window.speechSynthesis;if(!syn||typeof SpeechSynthesisUtterance==='undefined'){v7Toast('Text-to-speech is not available in this browser',{error:true});return;}
var article=v7R2.article;if(!article)return;
var text=String(article.text||'').replace(/\s+/g,' ').trim();if(!text){v7Toast('No readable text to speak');return;}
if(syn.speaking&&!syn.paused){syn.pause();var btn=document.querySelector('#b-r2-tts');if(btn)btn.textContent='▶ Resume';return;}
if(syn.paused){syn.resume();var btn2=document.querySelector('#b-r2-tts');if(btn2)btn2.textContent='⏸ Pause';return;}
syn.cancel();
var chunks=[];var maxLen=220;var sentences=text.split(/(?<=[.!?])\s+/);var cur='';
sentences.forEach(function(s){if((cur+' '+s).length>maxLen){if(cur)chunks.push(cur);if(s.length>maxLen){for(var i=0;i<s.length;i+=maxLen)chunks.push(s.slice(i,i+maxLen));}else cur=s;}else cur=cur?cur+' '+s:s;});
if(cur)chunks.push(cur);
var rate=v7R2Cfg().rate;v7R2.speaking=true;
var btn3=document.querySelector('#b-r2-tts');if(btn3)btn3.textContent='⏸ Pause';
var idx=0;
function next(){
if(!v7R2.speaking||idx>=chunks.length){v7R2.speaking=false;if(btn3)btn3.textContent='▶ Read aloud';return;}
var u=new SpeechSynthesisUtterance(chunks[idx++]);u.rate=rate;u.pitch=1;u.lang=(navigator.language||'en-US');
u.onend=next;u.onerror=function(){v7R2.speaking=false;if(btn3)btn3.textContent='▶ Read aloud';};
syn.speak(u);
}
next();
}
function openReader2(url,title){
var tab=activeTab();var target=url||(tab?targetUrl(tab.url):'');
if(!target){
var lhtml='<p class="b-m-note">Reader 2.0 turns any proxied article into a clean reading layout with typography controls, text-to-speech and saved progress. Open a page first, or paste a URL to read it right now.</p>'+
'<p class="b-m-note">You can also choose Reader 2.0 from the browser menu on any open page.</p>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-v7-r2-url" placeholder="https://example.com/article" style="flex:1;min-width:190px" autocomplete="off"><button type="button" class="b-m-btn primary" id="b-v7-r2-go">Open in Reader 2.0</button></div>';
openShellModal({eyebrow:'Reading',title:'Reader 2.0',sub:'Typography, text-to-speech and saved reading progress.',body:lhtml,onMount:function(body){
function go(){
var v=trim(body.querySelector('#b-v7-r2-url').value);
if(!v){v7Toast('Enter a page address',{error:true});return;}
var t=looksUrl(v)?normalizeUrl(v):'';
if(!t){v7Toast('Enter a valid http(s) URL',{error:true});return;}
closeShellModal();setTimeout(function(){openReader2(t,hostOf(t));},45);
}
body.querySelector('#b-v7-r2-go').addEventListener('click',go);
var inp=body.querySelector('#b-v7-r2-url');inp.addEventListener('keydown',function(e){if(e.key==='Enter')go();});
setTimeout(function(){try{inp.focus();}catch(e){}},60);
}});
return;
}
v7EnsureReader2();
var el=document.getElementById('b-reader2');
el.hidden=false;root.classList.add('reader2-open');
v7StopR2Speech();
var scroll=el.querySelector('#b-r2-scroll');var art=el.querySelector('#b-r2-article');
art.innerHTML='<div class="b-r2-loading"><div class="spin"></div><p>Extracting a clean copy of this page…</p></div>';
el.querySelector('#b-r2-title').textContent=title||hostOf(target)||'Article';
el.querySelector('#b-r2-sub').textContent=hostOf(target)||target;
var fill=el.querySelector('#b-r2-progfill');if(fill)fill.style.width='0%';
v7R2.target=target;v7R2.title=title||hostOf(target)||'Article';v7R2.article=null;
fetch('/api/article?url='+encodeURIComponent(target)).then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});}).then(function(x){
if(!x.ok||!x.d||!x.d.ok||!x.d.article)throw new Error((x.d&&x.d.error)||'Could not extract this page');
var a=x.d.article;v7R2.article=a;
el.querySelector('#b-r2-title').textContent=a.title||v7R2.title;
el.querySelector('#b-r2-sub').textContent=(a.siteName||hostOf(target))+' · '+(a.readingTime||1)+' min read · '+(a.wordCount||0)+' words';
var safe=v7SanitizeHtml(a.contentHtml||(''+(a.text||'').split(/\n{2,}/).map(function(p){return '<p>'+esc(p)+'</p>';}).join('')));
art.innerHTML='<h1>'+esc(a.title||v7R2.title)+'</h1>'+(a.image?'<img class="b-r2-hero" src="'+esc(a.image)+'" alt="" loading="lazy">':'')+'<div class="b-r2-copy">'+safe+'</div>';
v7R2ApplyLook();
var sc=el.querySelector('#b-r2-scroll');
var prog=v7R2ProgressFor(target);
setTimeout(function(){
try{if(prog&&prog.pct>0.01)sc.scrollTop=Math.round((sc.scrollHeight-sc.clientHeight)*prog.pct);}catch(e){}
v7R2UpdateProgress();
},60);
}).catch(function(err){
art.innerHTML='<div class="b-r2-loading"><p>Could not build Reader 2.0 for this page.</p><p class="b-m-note">'+esc(String(err&&err.message||err))+'</p><p><a class="b-m-btn primary" href="/read/'+esc(target)+'" target="_self">Open classic Reader mode</a></p></div>';
});
}
function v7R2UpdateProgress(){
var el=document.getElementById('b-reader2');if(!el)return;
var sc=el.querySelector('#b-r2-scroll');var fill=el.querySelector('#b-r2-progfill');var st=el.querySelector('#b-r2-status');
if(!sc)return;
var max=Math.max(1,sc.scrollHeight-sc.clientHeight);var pct=Math.max(0,Math.min(1,sc.scrollTop/max));
if(fill)fill.style.width=Math.round(pct*100)+'%';
var words=(v7R2.article&&Number(v7R2.article.wordCount))||0;
var left=Math.max(0,Math.ceil(((v7R2.article&&Number(v7R2.article.readingTime))||1)*(1-pct)));
if(st)st.textContent=Math.round(pct*100)+'% read · ~'+left+' min left'+(words?' · '+words+' words':'');
if(v7R2.saveTimer)clearTimeout(v7R2.saveTimer);
v7R2.saveTimer=setTimeout(function(){v7R2.saveTimer=0;v7R2SaveProgressNow();},450);
}
function v7EnsureReader2(){
if(document.getElementById('b-reader2'))return;
var el=document.createElement('div');el.id='b-reader2';el.className='b-reader2';el.hidden=true;
el.innerHTML='<div class="b-r2-shell">'+
'<div class="b-r2-bar"><div class="b-r2-heading"><span class="b-r2-eyebrow">Cynthia Reader 2.0</span><strong id="b-r2-title">Article</strong><small id="b-r2-sub">Loading…</small></div>'+
'<div class="b-r2-actions"><button type="button" class="b-m-btn" id="b-r2-tts">▶ Read aloud</button><button type="button" class="b-m-btn" id="b-r2-tts-stop" title="Stop reading aloud">■</button><select class="b-m-select" id="b-r2-rate" title="Speech rate" style="width:auto"><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select><button type="button" class="b-m-btn" id="b-r2-orig">↗ Original</button><button type="button" class="b-m-btn danger" id="b-r2-close" aria-label="Close Reader 2.0">×</button></div></div>'+
'<div class="b-r2-progress"><span id="b-r2-progfill"></span></div>'+
'<div class="b-r2-tools"><div class="b-r2-toolgroup"><span>Font</span><button type="button" data-r2-font="serif">Serif</button><button type="button" data-r2-font="sans">Sans</button><button type="button" data-r2-font="dyslexic">Dyslexic</button></div>'+
'<div class="b-r2-toolgroup"><span>Size</span><button type="button" id="b-r2-smaller">A−</button><span id="b-r2-sizeval">18 px</span><button type="button" id="b-r2-bigger">A+</button></div>'+
'<div class="b-r2-toolgroup"><span>Width</span><select id="b-r2-width" class="b-m-select" style="width:auto"><option value="narrow">Narrow</option><option value="normal">Normal</option><option value="wide">Wide</option></select></div>'+
'<div class="b-r2-toolgroup"><span>Line</span><input type="range" id="b-r2-line" min="1.4" max="2.2" step="0.1" value="1.7" style="width:90px;accent-color:var(--accent)"></div>'+
'<div class="b-r2-toolgroup"><span>Paper</span><button type="button" data-r2-paper="dark">Dark</button><button type="button" data-r2-paper="sepia">Sepia</button><button type="button" data-r2-paper="light">Light</button><button type="button" data-r2-paper="night">Night</button></div></div>'+
'<div class="b-r2-scroll" id="b-r2-scroll"><article class="b-r2-article" id="b-r2-article"></article></div>'+
'<div class="b-r2-foot"><span id="b-r2-status">Ready</span><span>Reader 2.0 · typography, text-to-speech and saved progress</span></div></div>';
root.appendChild(el);
el.addEventListener('click',function(e){if(e.target===el)closeReader2();});
el.querySelector('#b-r2-close').addEventListener('click',closeReader2);
el.querySelector('#b-r2-orig').addEventListener('click',function(){if(v7R2.target){closeReader2();navigateActive('/p/'+v7R2.target);}});
el.querySelector('#b-r2-tts').addEventListener('click',v7R2Speak);
el.querySelector('#b-r2-tts-stop').addEventListener('click',function(){v7StopR2Speech();});
el.querySelector('#b-r2-rate').addEventListener('change',function(e){var c=v7R2Cfg();c.rate=Number(e.target.value)||1;v7R2SaveCfg(c);if(v7R2.speaking){v7StopR2Speech();setTimeout(v7R2Speak,120);}});
el.querySelectorAll('[data-r2-font]').forEach(function(b){b.addEventListener('click',function(){var c=v7R2Cfg();c.font=b.getAttribute('data-r2-font');v7R2SaveCfg(c);v7R2ApplyLook();});});
el.querySelectorAll('[data-r2-paper]').forEach(function(b){b.addEventListener('click',function(){var c=v7R2Cfg();c.paper=b.getAttribute('data-r2-paper');v7R2SaveCfg(c);v7R2ApplyLook();});});
el.querySelector('#b-r2-smaller').addEventListener('click',function(){var c=v7R2Cfg();c.size=Math.max(14,c.size-1);v7R2SaveCfg(c);v7R2ApplyLook();});
el.querySelector('#b-r2-bigger').addEventListener('click',function(){var c=v7R2Cfg();c.size=Math.min(32,c.size+1);v7R2SaveCfg(c);v7R2ApplyLook();});
el.querySelector('#b-r2-width').addEventListener('change',function(e){var c=v7R2Cfg();c.width=e.target.value;v7R2SaveCfg(c);v7R2ApplyLook();});
el.querySelector('#b-r2-line').addEventListener('input',function(e){var c=v7R2Cfg();c.line=Number(e.target.value)||1.7;v7R2SaveCfg(c);v7R2ApplyLook();});
el.querySelector('#b-r2-scroll').addEventListener('scroll',v7R2UpdateProgress,{passive:true});
v7R2ApplyLook();
}
function openPageActionsPanel(presetAction){
var tab=activeTab();var target=tab?targetUrl(tab.url):'';
var selection='';try{var d=activeDoc();var sl=d&&d.getSelection?d.getSelection():null;if(sl)selection=trim(String(sl.toString()));}catch(e){}
if(!selection&&tab&&tab.selection)selection=trim(tab.selection);
selection=selection.slice(0,12000);
var pageText='';try{var doc=activeDoc();if(doc&&doc.body)pageText=trim(String(doc.body.innerText||'')).slice(0,12000);}catch(e){}
var title=tab?tabTitle(tab):(hostOf(target)||'Page');
var langs=typeof TRANSLATE_LANGS!=='undefined'?TRANSLATE_LANGS:[['es','Spanish'],['fr','French'],['de','German'],['ja','Japanese'],['en','English']];
var html='<p class="b-m-note">Run page actions on the text you selected or on the readable text of the current page. Requests go through Cynthia’s /api/summarize endpoint. Results are generated locally from the page text.</p>'+
'<div class="b-m-inline"><label class="b-m-note">Source <select class="b-m-select" id="b-pa-scope" style="width:auto;margin-left:6px"><option value="auto">Auto (selection first)</option><option value="selection"'+(selection?'':' disabled')+'>Selected text'+(selection?' ('+selection.length+' chars)':' (none)')+'</option><option value="page"'+(pageText||target?'':' disabled')+'>Whole page'+(pageText?' ('+pageText.length+' chars)':'')+'</option></select></label>'+
'<label class="b-m-note">Translate to <select class="b-m-select" id="b-pa-lang" style="width:auto;margin-left:6px">'+langs.map(function(l){return '<option value="'+esc(l[1])+'">'+esc(l[1])+'</option>';}).join('')+'</select></label></div>'+
'<div class="b-pa-source" id="b-pa-source">'+(selection?('Selection ready: “'+esc(selection.slice(0,220))+(selection.length>220?'…':'')+'”'):(pageText?'No selection — will use the page’s readable text.':'Open a page to use page actions actions.'))+'</div>'+
'<div class="b-m-inline" id="b-pa-actions">'+
'<button type="button" class="b-m-btn primary" data-pa-action="explain">✧ Explain</button>'+
'<button type="button" class="b-m-btn" data-pa-action="summarize">☰ Summarize</button>'+
'<button type="button" class="b-m-btn" data-pa-action="rewrite" data-pa-style="clear and concise">✎ Rewrite · clear</button>'+
'<button type="button" class="b-m-btn" data-pa-action="rewrite" data-pa-style="short bullet points">• Rewrite · bullets</button>'+
'<button type="button" class="b-m-btn" data-pa-action="rewrite" data-pa-style="formal and professional">▤ Rewrite · formal</button>'+
'<button type="button" class="b-m-btn" data-pa-action="translate">文 Translate</button>'+
'</div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn" id="b-pa-copy">Copy result</button></div>'+
'<div class="b-pa-result sum-box" id="b-pa-result"><div class="b-m-empty">Pick an action above — Explain, Summarize, Rewrite or Translate.</div></div>';
openShellModal({eyebrow:'Cynthia',title:'Page actions',sub:'Explain, summarize, rewrite or translate what you are reading.',wide:true,body:html,onMount:function(body){
var result=body.querySelector('#b-pa-result');var scopeSel=body.querySelector('#b-pa-scope');var langSel=body.querySelector('#b-pa-lang');
function currentSource(){
var scope=scopeSel.value;
if(scope==='auto')scope=selection?'selection':'page';
if(scope==='selection'){
if(!selection){v7Toast('Select some text on the page first',{error:true});return null;}
return {scope:'selection',text:selection,url:''};
}
var text=pageText;
if(!target&&!text){v7Toast('Open a page first',{error:true});return null;}
return {scope:'page',text:text,url:target};
}
function run(btn){
var src=currentSource();if(!src)return;
var action=btn.getAttribute('data-pa-action');
var style=btn.getAttribute('data-pa-style')||'clear and concise';
var payload={action:action,title:title,scope:src.scope,style:style,lang:langSel?langSel.value:'Spanish'};
if(src.scope==='selection'){payload.text=src.text;}
else{if(src.url)payload.url=src.url;if(src.text)payload.text=src.text;}
if(action==='summarize'&&src.scope==='selection'){payload.action='summarize';}
var loading=action==='explain'?'Explaining this text clearly…':(action==='rewrite'?'Rewriting the text…':(action==='translate'?'Translating into '+(payload.lang||'Spanish')+'…':'Summarizing the page…'));
if(window.PX&&PX.summaryRequest){PX.summaryRequest(payload,result,{loading:loading});}
else{
result.innerHTML='<div class="sum-loading"><div class="spin"></div><p>'+esc(loading)+'</p></div>';
fetch('/api/summarize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json();}).then(function(d){if(!d.ok)throw new Error(d.error||'Summary failed');result.innerHTML='<div class="sum-answer">'+esc(d.answer||d.summary||'No result')+'</div>';}).catch(function(err){result.innerHTML='<div class="sum-error">'+esc(String(err.message||err))+'</div>';});
}
}
body.querySelectorAll('[data-pa-action]').forEach(function(b){b.addEventListener('click',function(){run(b);});});
var copyBtn=body.querySelector('#b-pa-copy');if(copyBtn)copyBtn.addEventListener('click',function(){var t=trim(result.innerText||result.textContent||'');copyTextValue(t,'Result copied');});
if(presetAction){var pb=body.querySelector('[data-pa-action="'+presetAction+'"]');if(pb)setTimeout(function(){run(pb);},30);}
}});
}
var V7_CONSENT_KEY='px_consent_cleaner_v1';
var V7_CONSENT_LOG_KEY='px_consent_log_v1';
function v7ConsentOn(){return bGet(V7_CONSENT_KEY,true)!==false;}
function v7ConsentLog(){var l=bGet(V7_CONSENT_LOG_KEY,[]);return Array.isArray(l)?l:[];}
function v7CleanConsent(doc,tab){
if(!v7ConsentOn()||!doc||!doc.body)return 0;
var selectors='#onetrust-banner-sdk,#onetrust-consent-sdk,.onetrust-pc-dark-filter,#CybotCookiebotDialog,#cookiebot,#qc-cmp2-container,.qc-cmp2-container,#didomi-host,.didomi-popup-container,.fc-consent-root,[id^="sp_message_container"],[class*="cookie-banner" i],[id*="cookie-banner" i],[class*="cookie-consent" i],[id*="cookie-consent" i],[class*="consent-banner" i],[id*="consent-banner" i],[class*="gdpr" i],[id*="gdpr" i],[aria-label*="cookie" i],[aria-label*="consent" i]';
var els=[];try{els=Array.prototype.slice.call(doc.querySelectorAll(selectors));}catch(e){}
var count=0;
els.slice(0,30).forEach(function(el){
try{
if(!el||el.getAttribute('data-v7-consent-done'))return;
var tag=String(el.tagName||'').toUpperCase();if(tag==='HTML'||tag==='BODY'||tag==='MAIN'||tag==='ARTICLE')return;
var cs=null;try{cs=doc.defaultView?doc.defaultView.getComputedStyle(el):null;}catch(e){}
var inline=el.style||{};
var disp=cs?cs.display:(inline.display||'');
var vis=cs?cs.visibility:(inline.visibility||'');
if(disp==='none'||vis==='hidden')return;
var pos=cs?cs.position:(inline.position||'');
var z=cs?Number(cs.zIndex):Number(inline.zIndex);
var fixed=pos==='fixed'||pos==='sticky';
var ident=String(el.id||'')+' '+(typeof el.className==='string'?el.className:'');
var known=/onetrust|cybotcookiebot|cookiebot|qc-cmp|didomi|fc-consent|sp_message|consent-|cookie-|gdpr|cmp/i.test(ident);
var txt=String(el.innerText||el.textContent||'').slice(0,900);
var kw=/(cookie|consent|privacy|gdpr|tracking|accept|agree|allow all|got it|manage preferences|reject)/i.test(txt);
var btnkw=false;
try{el.querySelectorAll('button,a,[role="button"]').forEach(function(b){var t=String(b.innerText||b.textContent||'').trim();if(t.length<40&&/^(accept|accept all|allow all|agree|i agree|got it|ok|consent|reject|dismiss|close|manage|save|continue)/i.test(t))btnkw=true;});}catch(e){}
var dialog=el.getAttribute('role')==='dialog'||el.getAttribute('aria-modal')==='true';
var looksConsent=(known&&(btnkw||kw))||(kw&&btnkw&&(fixed||dialog||z>200));
if(!looksConsent)return;
el.setAttribute('data-v7-consent-done','1');el.style.setProperty('display','none','important');count++;
}catch(e){}
});
if(count){
try{if(doc.body&&doc.defaultView){var oc=doc.defaultView.getComputedStyle(doc.body).overflow;if(oc==='hidden'){doc.body.style.setProperty('overflow-y','auto','important');}if(doc.documentElement){var oh=doc.defaultView.getComputedStyle(doc.documentElement).overflow;if(oh==='hidden')doc.documentElement.style.setProperty('overflow-y','auto','important');}}}catch(e){}
var host=tab?siteKeyForTab(tab):'';if(host){
var log=v7ConsentLog();var today=v7TodayStart();var hit=null;
for(var i=0;i<log.length;i++)if(log[i].host===host&&log[i].at>=today){hit=log[i];break;}
if(hit)hit.count+=count;else log.unshift({host:host,count:count,at:Date.now()});
if(log.length>80)log=log.slice(0,80);bSet(V7_CONSENT_LOG_KEY,log);
if(!tab.__v7ConsentToast){tab.__v7ConsentToast=true;v7Toast('Consent banner cleaned ('+count+')',{duration:1400});}
}
}
return count;
}
function v7BindConsent(doc,tab){
if(!doc||doc.__v7ConsentBound||!v7ConsentOn()||!doc.body)return;doc.__v7ConsentBound=true;
try{
var timer=0;var obs=new MutationObserver(function(){if(timer)return;timer=setTimeout(function(){timer=0;try{v7CleanConsent(doc,tab);}catch(e){}},900);});
obs.observe(doc.body,{childList:true,subtree:true});
setTimeout(function(){try{obs.disconnect();}catch(e){}},15000);
}catch(e){}
}
function openConsentPanel(){
var on=v7ConsentOn();
var html='<p class="b-m-note">Consent banners covers cookie walls, GDPR dialogs and “accept all” overlays. Cynthia looks for fixed banners with consent wording and common consent-management platforms, hides them, restores page scrolling and remembers how many banners were cleaned per site.</p>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Consent banner cleaner</strong><small>Auto-hide cookie walls on proxied pages</small></div><button type="button" class="b-m-toggle'+(on?' on':'')+'" id="b-v7-cc-toggle"></button></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-cc-clean">Clean this page now</button><button type="button" class="b-m-btn danger" id="b-v7-cc-clear">Clear history</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Cleaned on these sites</div><div class="b-m-list" id="b-v7-cc-list"></div></div>'+
'<p class="b-m-note">Heuristics are intentionally conservative so normal page content stays visible. If a banner slips through, use “Clean this page now”.</p>';
openShellModal({eyebrow:'Privacy',title:'Consent banner cleaner',sub:'Remove cookie walls and consent pop-ups automatically.',wide:true,body:html,onMount:function(body){
var listEl=body.querySelector('#b-v7-cc-list');
function paint(){
var log=v7ConsentLog();
if(!log.length){listEl.innerHTML='<div class="b-m-empty">No consent banners cleaned yet.</div>';return;}
listEl.innerHTML=log.map(function(x,i){return '<div class="b-m-item"><span class="b-m-ic plain">🍪</span><div class="b-m-item-main"><strong>'+esc(x.host)+'</strong><small>'+esc(x.count||1)+' banner'+(x.count===1?'':'s')+' cleaned · '+esc(v7FmtShort(x.at))+'</small></div><button type="button" class="b-m-btn danger" data-v7-cc-del="'+i+'">×</button></div>';}).join('');
listEl.querySelectorAll('[data-v7-cc-del]').forEach(function(b){b.addEventListener('click',function(){var l=v7ConsentLog();l.splice(parseInt(b.getAttribute('data-v7-cc-del'),10),1);bSet(V7_CONSENT_LOG_KEY,l);paint();});});
}
var t=body.querySelector('#b-v7-cc-toggle');if(t)t.addEventListener('click',function(){var v=!v7ConsentOn();bSet(V7_CONSENT_KEY,v);t.classList.toggle('on',v);v7Toast(v?'Consent cleaner on':'Consent cleaner off');});
body.querySelector('#b-v7-cc-clean').addEventListener('click',function(){var tab=activeTab();var doc=null;try{doc=activeDoc();}catch(e){}var n=doc?v7CleanConsent(doc,tab):0;paint();v7Toast(n?('Cleaned '+n+' consent banner'+(n===1?'':'s')):'No consent banner detected on this page');});
body.querySelector('#b-v7-cc-clear').addEventListener('click',function(){bSet(V7_CONSENT_LOG_KEY,[]);paint();v7Toast('Consent cleaner history cleared');});
paint();
}});
}
var V7_BLOCKLIST_KEY='px_custom_blocklist_v1';
var V7_BLOCKLIST_COOKIE='px_custom_blocklist';
function v7Blocklist(){
var l=bGet(V7_BLOCKLIST_KEY,[]);if(!Array.isArray(l))return [];
return l.map(v7NormalizeBlockRule).filter(Boolean).slice(0,200);
}
function v7NormalizeBlockRule(v){
var s=String(v||'').trim().toLowerCase();
s=s.replace(/^https?:\/\//,'').split('/')[0].split('?')[0].replace(/^\*\./,'').replace(/^www\./,'');
if(!s||s.length>120||!/^[a-z0-9.*_-]+$/.test(s))return '';
return s;
}
function v7SyncBlocklistCookie(){
try{var list=v7Blocklist();document.cookie=V7_BLOCKLIST_COOKIE+'='+encodeURIComponent(list.join(','))+'; path=/; max-age=31536000; SameSite=Lax';}catch(e){}
}
function v7SaveBlocklist(l){
var out=[];l.forEach(function(x){var n=v7NormalizeBlockRule(x);if(n&&out.indexOf(n)<0)out.push(n);});
bSet(V7_BLOCKLIST_KEY,out.slice(0,200));v7SyncBlocklistCookie();return out;
}
function openBlocklistPanel(){
var html='<p class="b-m-note">Cynthia ships with a curated tracker and ad host blocklist. Add your own domains here and the proxy blocks matching tags and requests on the next page load — use a domain like <code>ads.example.com</code> (subdomains included) or a fragment like <code>tracker</code>.</p>'+
'<div class="b-m-inline"><input class="b-m-input" id="b-v7-bl-input" placeholder="ads.example.com" style="flex:1;min-width:190px" autocomplete="off"><button type="button" class="b-m-btn primary" id="b-v7-bl-add">Add rule</button><button type="button" class="b-m-btn" id="b-v7-bl-reload">↻ Reload page</button></div>'+
'<div class="b-m-section"><div class="b-m-title">Custom block rules · <span id="b-v7-bl-count">0</span></div><div class="b-m-list" id="b-v7-bl-list"></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn danger" id="b-v7-bl-clear">Remove all custom rules</button></div>'+
'<p class="b-m-note">Custom rules are sent to the proxy through a first-party cookie and are included in the rewritten page runtime, so blocked requests also show up in the Privacy dashboard for each page.</p>';
openShellModal({eyebrow:'Privacy',title:'Tracker blocklist editor',sub:'Extend the built-in tracker blocker with your own rules.',body:html,onMount:function(body){
var listEl=body.querySelector('#b-v7-bl-list'),countEl=body.querySelector('#b-v7-bl-count'),inp=body.querySelector('#b-v7-bl-input');
function paint(){
var l=v7Blocklist();countEl.textContent=String(l.length);
if(!l.length){listEl.innerHTML='<div class="b-m-empty">No custom rules yet. The built-in blocklist is always active.</div>';return;}
listEl.innerHTML=l.map(function(rule,i){return '<div class="b-m-item"><span class="b-m-ic plain">🚫</span><div class="b-m-item-main"><strong>'+esc(rule)+'</strong><small>Blocked by the proxy on every page</small></div><button type="button" class="b-m-btn danger" data-v7-bl-del="'+i+'">×</button></div>';}).join('');
listEl.querySelectorAll('[data-v7-bl-del]').forEach(function(b){b.addEventListener('click',function(){var l2=v7Blocklist();l2.splice(parseInt(b.getAttribute('data-v7-bl-del'),10),1);v7SaveBlocklist(l2);paint();});});
}
body.querySelector('#b-v7-bl-add').addEventListener('click',function(){
var raw=trim(inp.value);var n=v7NormalizeBlockRule(raw);
if(!n){v7Toast('Enter a domain or fragment like ads.example.com',{error:true});return;}
var l=v7Blocklist();if(l.indexOf(n)>=0){v7Toast('That rule already exists');return;}
l.push(n);v7SaveBlocklist(l);inp.value='';paint();v7Toast('Added block rule: '+n+' — reload pages to apply');
});
body.querySelector('#b-v7-bl-reload').addEventListener('click',function(){closeShellModal();reloadActiveTab();});
body.querySelector('#b-v7-bl-clear').addEventListener('click',function(){v7SaveBlocklist([]);paint();v7Toast('Custom block rules cleared');});
paint();
}});
}
var v7Mini={el:null,tabId:'',list:[],index:0,media:null,raf:0,drag:null,seeking:false,posKey:'px_media_mini_pos_v1'};
function v7CollectMedia(tab){
var out=[];if(!tab||!tab.iframe)return out;
function walk(doc,depth){
if(!doc||depth>7)return;
try{doc.querySelectorAll('video,audio').forEach(function(m){out.push(m);});}catch(e){}
try{doc.querySelectorAll('iframe,frame').forEach(function(f){try{walk(f.contentDocument,depth+1);}catch(e){}});}catch(e){}
}
try{walk(tab.iframe.contentDocument,0);}catch(e){}
return out;
}
function v7FmtMediaTime(s){
s=Number(s)||0;if(!isFinite(s)||s<0)s=0;
var m=Math.floor(s/60),sec=Math.floor(s%60);
if(m>=60){var h=Math.floor(m/60);m=m%60;return h+':'+v7Pad2(m)+':'+v7Pad2(sec);}
return m+':'+v7Pad2(sec);
}
function v7EnsureMiniPlayer(){
if(v7Mini.el)return v7Mini.el;
var el=document.createElement('div');el.className='b-media-mini';el.id='b-media-mini';el.hidden=true;
el.innerHTML='<div class="b-mm-head" id="b-mm-head"><span class="b-mm-ic">▣</span><strong id="b-mm-title">Media mini-player</strong><span class="b-mm-count" id="b-mm-count"></span><button type="button" id="b-mm-close" title="Close mini-player" aria-label="Close mini-player">×</button></div>'+
'<div class="b-mm-stage" id="b-mm-stage"><canvas id="b-mm-canvas" width="480" height="270"></canvas><div class="b-mm-audio" id="b-mm-audio"><span>♪</span><i></i><i></i><i></i><i></i></div></div>'+
'<div class="b-mm-seekrow"><span id="b-mm-cur">0:00</span><input type="range" id="b-mm-seek" min="0" max="1000" value="0" aria-label="Seek"><span id="b-mm-dur">0:00</span></div>'+
'<div class="b-mm-controls"><button type="button" id="b-mm-prev" title="Previous media">⏮</button><button type="button" id="b-mm-play" title="Play / pause">▶</button><button type="button" id="b-mm-next" title="Next media">⏭</button><button type="button" id="b-mm-mute" title="Mute">🔊</button><input type="range" id="b-mm-vol" min="0" max="1" step="0.01" value="1" aria-label="Volume"><select id="b-mm-speed" title="Playback speed"><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select><button type="button" id="b-mm-loop" title="Loop">↻</button><button type="button" id="b-mm-expand" title="Expand">⤢</button></div>';
root.appendChild(el);v7Mini.el=el;
el.querySelector('#b-mm-close').addEventListener('click',function(){v7MiniClose(true);});
el.querySelector('#b-mm-play').addEventListener('click',v7MiniToggle);
el.querySelector('#b-mm-prev').addEventListener('click',function(){v7MiniSwitch(-1);});
el.querySelector('#b-mm-next').addEventListener('click',function(){v7MiniSwitch(1);});
el.querySelector('#b-mm-mute').addEventListener('click',function(){var m=v7Mini.media;if(!m)return;m.muted=!m.muted;v7MiniPaint();});
var vol=el.querySelector('#b-mm-vol');vol.addEventListener('input',function(){var m=v7Mini.media;if(!m)return;m.volume=Math.max(0,Math.min(1,Number(vol.value)));if(m.volume>0)m.muted=false;});
var seek=el.querySelector('#b-mm-seek');
seek.addEventListener('input',function(){v7Mini.seeking=true;var m=v7Mini.media;if(m&&isFinite(m.duration)&&m.duration>0)try{m.currentTime=(Number(seek.value)/1000)*m.duration;}catch(e){}});
seek.addEventListener('change',function(){v7Mini.seeking=false;});
var speed=el.querySelector('#b-mm-speed');speed.addEventListener('change',function(){var m=v7Mini.media;if(m)try{m.playbackRate=Number(speed.value)||1;}catch(e){}});
el.querySelector('#b-mm-loop').addEventListener('click',function(){var m=v7Mini.media;if(!m)return;m.loop=!m.loop;v7MiniPaint();});
el.querySelector('#b-mm-expand').addEventListener('click',function(){el.classList.toggle('expanded');});
var head=el.querySelector('#b-mm-head');
head.addEventListener('pointerdown',function(e){
if(e.target&&e.target.closest&&e.target.closest('button'))return;
var r=el.getBoundingClientRect();v7Mini.drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};
try{head.setPointerCapture(e.pointerId);}catch(err){}
});
head.addEventListener('pointermove',function(e){
if(!v7Mini.drag)return;
var l=Math.max(4,Math.min(window.innerWidth-160,v7Mini.drag.left+e.clientX-v7Mini.drag.x));
var t=Math.max(4,Math.min(window.innerHeight-90,v7Mini.drag.top+e.clientY-v7Mini.drag.y));
el.style.left=l+'px';el.style.top=t+'px';el.style.right='auto';el.style.bottom='auto';
try{bSet(v7Mini.posKey,{left:l,top:t});}catch(err){}
});
function endDrag(){v7Mini.drag=null;}
head.addEventListener('pointerup',endDrag);head.addEventListener('pointercancel',endDrag);
return el;
}
function v7MiniCurrent(){
var m=v7Mini.media;
if(m&&m.isConnected)return m;
var tab=findTab(v7Mini.tabId);var list=v7CollectMedia(tab);
if(!list.length)return null;
v7Mini.list=list;v7Mini.index=Math.max(0,Math.min(v7Mini.index,list.length-1));v7Mini.media=list[v7Mini.index];
return v7Mini.media;
}
function v7MiniAttach(idx,autoplay){
if(!v7Mini.el)return;
var m=v7Mini.media;if(m){try{if(autoplay)m.pause();}catch(e){}}
var l=v7Mini.list;if(!l.length)return;
v7Mini.index=((idx%l.length)+l.length)%l.length;v7Mini.media=l[v7Mini.index];
var media=v7Mini.media;if(!media)return;
try{media.playbackRate=Number(v7Mini.el.querySelector('#b-mm-speed').value)||1;if(!media.loop)media.loop=false;}catch(e){}
var src='';try{src=media.currentSrc||media.src||'';}catch(e){}
var tab=findTab(v7Mini.tabId);
var title=(tab?tabTitle(tab):'Media')+(media.tagName==='AUDIO'?' · audio':' · video');
v7Mini.el.querySelector('#b-mm-title').textContent=title;
v7Mini.el.querySelector('#b-mm-count').textContent=(v7Mini.index+1)+'/'+l.length;
if(autoplay){try{var pr=media.play();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}}
v7MiniPaint();
}
function v7MiniToggle(){
var m=v7MiniCurrent();if(!m)return;
try{if(m.paused){var pr=m.play();if(pr&&pr.catch)pr.catch(function(){v7Toast('Tap the page once to allow playback',{duration:1800});});}else m.pause();}catch(e){}
v7MiniPaint();
}
function v7MiniSwitch(dir){
if(!v7Mini.list.length)return;
v7MiniAttach(v7Mini.index+dir,true);
}
function v7MiniPaint(){
if(!v7Mini.el||v7Mini.el.hidden)return;
var m=v7Mini.media;var el=v7Mini.el;
var play=el.querySelector('#b-mm-play'),mute=el.querySelector('#b-mm-mute'),cur=el.querySelector('#b-mm-cur'),dur=el.querySelector('#b-mm-dur'),seek=el.querySelector('#b-mm-seek'),vol=el.querySelector('#b-mm-vol'),loop=el.querySelector('#b-mm-loop'),speed=el.querySelector('#b-mm-speed');
var audio=el.querySelector('#b-mm-audio'),cv=el.querySelector('#b-mm-canvas'),stage=el.querySelector('#b-mm-stage');
if(!m){if(play)play.textContent='▶';return;}
if(play)play.textContent=m.paused?'▶':'⏸';
if(mute)mute.textContent=m.muted||m.volume===0?'🔇':'🔊';
if(loop)loop.classList.toggle('on',!!m.loop);
var d=0;try{d=isFinite(m.duration)?m.duration:0;}catch(e){}
var t=0;try{t=m.currentTime||0;}catch(e){}
if(cur)cur.textContent=v7FmtMediaTime(t);
if(dur)dur.textContent=d?v7FmtMediaTime(d):'live';
if(seek&&!v7Mini.seeking&&d>0){seek.value=String(Math.round((t/d)*1000));}
if(vol&&Math.abs(Number(vol.value)-(m.muted?0:m.volume))>0.01)vol.value=String(m.muted?0:m.volume);
try{if(speed&&Number(speed.value)!==m.playbackRate)speed.value=String(m.playbackRate);}catch(e){}
var isVideo=m.tagName==='VIDEO';
if(audio)audio.style.display=isVideo?'none':'flex';
if(cv)cv.style.display=isVideo?'block':'none';
if(isVideo){
try{var ctx=cv.getContext('2d');if(m.readyState>=2&&m.videoWidth){var vw=m.videoWidth,vh=m.videoHeight;var ch=Math.round(cv.width*vh/vw);if(ch!==cv.height&&ch>0)cv.height=ch;ctx.drawImage(m,0,0,cv.width,cv.height);}}catch(e){}
}
if(stage)stage.classList.toggle('playing',!m.paused);
}
function v7MiniLoop(){
if(!v7Mini.el||v7Mini.el.hidden)return;
var m=v7MiniCurrent();
if(!m){v7MiniClose(true);v7Toast('Media ended or left the page');return;}
v7MiniPaint();
v7Mini.raf=requestAnimationFrame(v7MiniLoop);
}
function v7MiniClose(silent){
if(v7Mini.el)v7Mini.el.hidden=true;
if(v7Mini.raf){try{cancelAnimationFrame(v7Mini.raf);}catch(e){}v7Mini.raf=0;}
v7Mini.media=null;
if(!silent)v7Toast('Mini-player closed — media keeps playing in its tab');
}
function openMiniPlayer(){
var tab=activeTab();
var list=(tab&&tab.url)?v7CollectMedia(tab):[];
if(!list.length){
var found=[];
state.tabs.forEach(function(t){if(!t||!t.url)return;var m=v7CollectMedia(t);if(m.length)found.push({tab:t,n:m.length});});
var rows=found.map(function(x){var host=hostOf(targetUrl(x.tab.url)||x.tab.url)||'Page';return '<div class="b-m-item"><span class="b-m-ic plain">▣</span><div class="b-m-item-main"><strong>'+esc(tabTitle(x.tab))+'</strong><small>'+esc(host)+' · '+x.n+' media element'+(x.n===1?'':'s')+'</small></div><button type="button" class="b-m-btn primary" data-v7-mm-pick="'+esc(x.tab.id)+'">Open mini-player</button></div>';}).join('');
var mhtml='<p class="b-m-note">The media mini-player pops out a floating glass controller for audio or video playing in your tabs — play/pause, seek, volume, speed, loop and switch between media on the page.</p>'+
(rows?'<div class="b-m-section"><div class="b-m-title">Media found in open tabs</div><div class="b-m-list">'+rows+'</div></div>':'<div class="b-m-empty">No audio or video found in your open tabs yet. Open a page with a video or audio player, then try again.</div>')+
'<p class="b-m-note">Standard proxied videos and audio elements work directly. Cross-origin embedded players inside third-party frames may not be readable.</p>';
openShellModal({eyebrow:'Media',title:'Media mini-player',sub:'Floating audio and video controls.',body:mhtml,onMount:function(body){
body.querySelectorAll('[data-v7-mm-pick]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-v7-mm-pick');var t=findTab(id);if(!t)return;closeShellModal();setActive(id);setTimeout(function(){openMiniPlayer();},160);});});
}});
return;
}
var el=v7EnsureMiniPlayer();
if(v7Mini.raf){try{cancelAnimationFrame(v7Mini.raf);}catch(e){}v7Mini.raf=0;}
v7Mini.tabId=tab.id;v7Mini.list=list;
var idx=0;for(var i=0;i<list.length;i++){try{if(!list[i].paused&&!list[i].ended){idx=i;break;}}catch(e){}}
el.hidden=false;el.classList.remove('expanded');
var pos=bGet(v7Mini.posKey,null);
if(pos&&typeof pos.left==='number'&&typeof pos.top==='number'){el.style.left=pos.left+'px';el.style.top=pos.top+'px';el.style.right='auto';el.style.bottom='auto';}
else{el.style.left='';el.style.top='';el.style.right='18px';el.style.bottom='18px';}
v7MiniAttach(idx,false);
v7Mini.raf=requestAnimationFrame(v7MiniLoop);
v7Toast('Media mini-player on — seek, volume, speed and playlist controls');
}
var V7_TOOL_IDS=['smart-route','site-routes','traffic','kill-switch','request-log','region-presets','bangs','tab-timeline','rewind','autogroups','ws-share','link-previews','widget-dock','vtab-previews','gestures','vim','theme-studio','soundscapes','highlights','reader2','page-actions','consent','blocklist','fullshot','media-player'];
function openV7ToolsHub(){
var html='<p class="b-m-note">All 25 new power tools in one place — routing, privacy, customization, reading, page actions and media.</p><div class="b-m-grid" id="b-v7-tools-grid">'+TOOL_GRID.filter(function(t){return V7_TOOL_IDS.indexOf(t[0])>=0;}).map(function(t){return '<button type="button" class="b-m-item" data-v7-tool="'+t[0]+'" style="text-align:left;cursor:pointer"><span class="b-m-ic plain">'+t[1]+'</span><span class="b-m-item-main"><strong>'+esc(t[2])+'</strong><small>'+esc(t[3])+'</small></span></button>';}).join('')+'</div>';
openShellModal({eyebrow:'Power suite',title:'New in v7 · 25 tools',sub:'Every new feature from the v7 drop.',wide:true,body:html,onMount:function(body){
body.querySelectorAll('[data-v7-tool]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-v7-tool');closeShellModal();setTimeout(function(){openTool(id);},30);});});
}});
}
function v7MenuSections(tab,target,has,isInc){
var kill=v7KillActive();
var h='<div class="bmenu-section"><div class="bmenu-label">Power suite · v7</div>';
h+=menuRow('smart-route','⚡','Smart Route',{sub:'Auto-pick the fastest healthy proxy'});
h+=menuRow('kill-switch',kill?'■':'□',kill?'Kill switch is ON':'Proxy kill switch',{sub:kill?'Proxied traffic blocked':'Cut all proxied traffic instantly',on:kill});
h+=menuRow('site-routes','⇄','Per-site routes',{sub:'Choose a proxy region per website'});
h+=menuRow('traffic','▥','Live traffic & request log',{sub:'Latency graph, route activity & history'});
h+=menuRow('bangs','!','Search bangs',{sub:'!yt, !gh, !wiki and custom bangs'});
h+=menuRow('rewind','↺','Session rewind',{sub:'5 / 15 / 30 minute tab snapshots'});
h+=menuRow('timeline','◷','Tab timeline',{sub:'Opened, visited and closed tabs'});
h+=menuRow('full-shot','⤢','Full-page screenshot',{disabled:!target||isInc,sub:isInc?'Off in private tabs':'Capture the whole scrolling page'});
h+=menuRow('page-actions','✧','Page actions',{disabled:!target,sub:'Explain, rewrite, translate, summarize'});
h+=menuRow('reader2','▤','Reader 2.0 studio',{disabled:!target,sub:'Typography, TTS & saved progress'});
h+=menuRow('highlights','✎','Highlights & annotations',{sub:'Mark passages and keep notes'});
h+=menuRow('media-player','▣','Media mini-player',{disabled:!target,sub:'Floating audio & video controls'});
h+=menuRow('theme-studio','🎨','Theme Studio 2.0',{sub:'Custom CSS & theme import/export'});
h+=menuRow('soundscapes','♪','Focus soundscapes',{sub:'Rain, waves, brown noise & cosmic pad'});
h+=menuRow('v7hub','✦','All 25 new tools',{sub:'Open the v7 power suite hub'});
h+='</div>';
h+='<div class="bmenu-section"><div class="bmenu-label">v8 upgrades</div>';
h+=menuRow('v8-route-speed','⇅','Route speed test',{sub:'Latency + download speed for every proxy'});
h+=menuRow('v8-route-health','♥','Route health dashboard',{sub:'Which proxy routes are awake or down'});
h+=menuRow('v8-audio','🎚','Tab audio mixer',{sub:'Per-tab volume, mute & boost'});
h+=menuRow('v8-zapper','⌫','Element zapper',{sub:'Click annoying page elements to hide them'});
h+=menuRow('v8-backup','⇩','Encrypted backup',{sub:'Export or restore all browser data'});
h+=menuRow('v8-digest','✧','Reading digest',{sub:'Summary of all open tabs'});
h+=menuRow('v8-focus-schedule','◷','Focus schedule',{sub:'Scheduled site blocking & soundscape'});
h+=menuRow('v8-site-appearance','⚙','Per-site zoom & CSS',{sub:'Remember zoom and inject custom styles'});
h+=menuRow('v8-find-tabs','⌕','Search all tabs',{sub:'Find text across every open tab'});
h+=menuRow('v8-pwa','⇩','Install app & offline',{sub:'PWA install prompt and offline cache'});
h+='</div>';
return h;
}
function v7MenuAction(act,idx,btn,tab,target){
if(act==='smart-route'){openSmartRoutePanel();return true;}
if(act==='kill-switch'){v7SetKill(!v7KillActive());return true;}
if(act==='site-routes'){openSiteRouteRulesPanel();return true;}
if(act==='traffic'){openTrafficPanel();return true;}
if(act==='request-log'){openRequestHistoryPanel();return true;}
if(act==='region-presets'){openRegionPresetsPanel();return true;}
if(act==='bangs'){openBangsPanel();return true;}
if(act==='timeline'||act==='tab-timeline'){openTabTimelinePanel();return true;}
if(act==='rewind'){openRewindPanel();return true;}
if(act==='autogroups'){v7AutoGroupTabs();return true;}
if(act==='ws-share'){v7ShareCurrentWorkspace();return true;}
if(act==='link-previews'){openLinkPreviewPanel();return true;}
if(act==='widget-dock'){openWidgetDockPanel();return true;}
if(act==='vtab-previews'){openVTabPreviewPanel();return true;}
if(act==='gestures'){openGesturesPanel();return true;}
if(act==='vim'){openVimPanel();return true;}
if(act==='theme-studio'){openThemeEditor();return true;}
if(act==='soundscapes'){openSoundscapePanel();return true;}
if(act==='highlights'){openHighlightsPanel();return true;}
if(act==='reader2'){openReader2();return true;}
if(act==='page-actions'){openPageActionsPanel();return true;}
if(act==='consent'){openConsentPanel();return true;}
if(act==='blocklist'){openBlocklistPanel();return true;}
if(act==='full-shot'){if(tab&&target)openScreenshotEditor(tab,target,true);else v7Toast('Open a page to screenshot');return true;}
if(act==='media-player'){openMiniPlayer();return true;}
if(act==='v7hub'){openV7ToolsHub();return true;}
if(act==='v8-route-speed'){openRouteSpeedTestPanel();return true;}
if(act==='v8-route-health'){openRouteHealthPanel();return true;}
if(act==='v8-audio'){openAudioMixerPanel();return true;}
if(act==='v8-zapper'){openZapperPanel();return true;}
if(act==='v8-backup'){openEncryptedBackupPanel();return true;}
if(act==='v8-digest'){openReadingDigestPanel();return true;}
if(act==='v8-focus-schedule'){openFocusSchedulePanel();return true;}
if(act==='v8-site-appearance'){openSiteAppearancePanel();return true;}
if(act==='v8-find-tabs'){openFindAllPanel();return true;}
if(act==='v8-pwa'){openPwaPanel();return true;}
return false;
}
function v7OpenTool(id){
if(id==='smart-route'){openSmartRoutePanel();return true;}
if(id==='site-routes'){openSiteRouteRulesPanel();return true;}
if(id==='traffic'){openTrafficPanel();return true;}
if(id==='kill-switch'){openKillSwitchPanel();return true;}
if(id==='request-log'){openRequestHistoryPanel();return true;}
if(id==='region-presets'){openRegionPresetsPanel();return true;}
if(id==='bangs'){openBangsPanel();return true;}
if(id==='tab-timeline'){openTabTimelinePanel();return true;}
if(id==='rewind'){openRewindPanel();return true;}
if(id==='autogroups'){v7AutoGroupTabs();return true;}
if(id==='ws-share'){v7ShareCurrentWorkspace();return true;}
if(id==='link-previews'){openLinkPreviewPanel();return true;}
if(id==='widget-dock'){openWidgetDockPanel();return true;}
if(id==='vtab-previews'){openVTabPreviewPanel();return true;}
if(id==='gestures'){openGesturesPanel();return true;}
if(id==='vim'){openVimPanel();return true;}
if(id==='theme-studio'){openThemeEditor();return true;}
if(id==='soundscapes'){openSoundscapePanel();return true;}
if(id==='highlights'){openHighlightsPanel();return true;}
if(id==='reader2'){openReader2();return true;}
if(id==='page-actions'){openPageActionsPanel();return true;}
if(id==='consent'){openConsentPanel();return true;}
if(id==='blocklist'){openBlocklistPanel();return true;}
if(id==='fullshot'){var tab=activeTab();var tg=tab?targetUrl(tab.url):'';if(!tg){v7Toast('Open a page to screenshot');return true;}openScreenshotEditor(tab,tg,true);return true;}
if(id==='media-player'){openMiniPlayer();return true;}
return false;
}
function v7PaletteAdd(add){
add('Smart Route','auto-pick fastest proxy route','⚡','Connection',openSmartRoutePanel);
add('Per-site route rules','choose a route for each website','⇄','Connection',openSiteRouteRulesPanel);
add('Live traffic graph','recent route activity & latency','▥','Network',openTrafficPanel);
add('Proxy kill switch','block all proxied traffic instantly','■','Privacy',openKillSwitchPanel);
add('Request history log','searchable proxy request log','◷','Network',openRequestHistoryPanel);
add('Region presets','one-click route bundles','◎','Connection',openRegionPresetsPanel);
add('Search bangs','!yt !gh !wiki and custom bangs','!','Search',openBangsPanel);
add('Tab timeline','opened, visited and closed tabs','◷','Tabs',openTabTimelinePanel);
add('Session rewind','restore tabs from 5/15/30 min ago','↺','Tabs',openRewindPanel);
add('Auto-group tabs by site','organize tabs by topic & host','▤','Tabs',v7AutoGroupTabs);
add('Workspace share codes','share tabs with a code or link','⇪','Tabs',v7ShareCurrentWorkspace);
add('Hover link previews','preview links before clicking','👁','Pages',openLinkPreviewPanel);
add('Sidebar widget dock','live widgets under vertical tabs','⊞','Appearance',openWidgetDockPanel);
add('Vertical tab previews','rich previews beside the sidebar','▤','Appearance',openVTabPreviewPanel);
add('Mouse gestures','right-drag navigation','↝','Controls',openGesturesPanel);
add('Vim-style navigation','single-key browsing','⌨','Controls',openVimPanel);
add('Theme Studio 2.0','custom CSS + theme import/export','🎨','Appearance',openThemeEditor);
add('Focus soundscapes','rain, waves, noise & cosmic pad','♪','Focus',openSoundscapePanel);
add('Highlights & annotations','mark text and save notes','✎','Reading',openHighlightsPanel);
add('Reader 2.0 studio','typography, TTS & reading progress','▤','Reading',function(){openReader2();});
add('Page actions','explain, rewrite, translate, summarize','✧','Tools',function(){openPageActionsPanel();});
add('Consent banner cleaner','auto-hide cookie consent walls','🍪','Privacy',openConsentPanel);
add('Tracker blocklist editor','add your own blocked domains','🚫','Privacy',openBlocklistPanel);
add('Full-page screenshot','capture the entire scrolling page','⤢','Capture',function(){openTool('fullshot');});
add('Media mini-player','floating audio & video controls','▣','Media',openMiniPlayer);
add('All new v7 tools','open the 25-tool power suite hub','✦','Browser',openV7ToolsHub);
add('Route speed test','latency & download speed for every proxy','⇅','Connection',openRouteSpeedTestPanel);
add('Route health dashboard','awake, asleep and failing proxy routes','♥','Connection',openRouteHealthPanel);
add('Tab audio mixer','per-tab volume, mute-by-site and boost','🎚','Media',openAudioMixerPanel);
add('Element zapper','click page elements to hide them','⌫','Tools',openZapperPanel);
add('Encrypted backup','AES-256 export and restore of browser data','⇩','Settings',openEncryptedBackupPanel);
add('Reading digest','Summary of all open tabs','✧','Reading',openReadingDigestPanel);
add('Focus schedule','scheduled site blocking and soundscape','◷','Focus',openFocusSchedulePanel);
add('Per-site zoom & CSS','remember zoom and inject custom styles','⚙','Appearance',openSiteAppearancePanel);
add('Search all tabs','find text across every open tab','⌕','Tabs',openFindAllPanel);
add('Install app & offline','PWA install prompt and offline caching','⇩','Browser',openPwaPanel);
}
function v7TrackFinishSafe(tab,ok){try{v7TrackFinish(tab,ok);}catch(e){}}
function v7OnFrameLoad(tab){
if(!tab||!tab.iframe)return;
var doc=null;try{doc=tab.iframe.contentDocument;}catch(e){}
if(!doc)return;
v7TrackFinishSafe(tab,true);
try{v7BindFrame(tab,doc);}catch(e){}
try{v7ApplyCustomCssToDoc(doc);}catch(e){}
try{v7InjectHighlightCss(doc);v7ApplyHighlightsToDoc(doc,targetUrl(tab.url));}catch(e){}
if(v7ConsentOn()){
try{v7CleanConsent(doc,tab);}catch(e){}
setTimeout(function(){if(doc)try{v7CleanConsent(doc,tab);}catch(e){}},700);
setTimeout(function(){if(doc)try{v7CleanConsent(doc,tab);}catch(e){}},2200);
}
try{if(typeof v8OnFrameLoad==='function')v8OnFrameLoad(tab,doc);}catch(e){}
try{
var title=doc.title||'';
if(v7SmartCfg().enabled&&/could not|couldn.t load|proxy error|upstream|unreachable/i.test(title)){
var cfg=v7SmartCfg();var best=v7RouteById(cfg.route);
if(cfg.failover!==false&&best&&best.base!==location.origin)v7Toast('This route had trouble loading the page — Smart Route recommends '+best.name,{duration:2800});
}
}catch(e){}
}
function v7BindFrame(tab,doc){
if(!doc||doc.__v7FrameBound)return;
doc.__v7FrameBound=true;
try{v7BindLinkPreview(doc,tab);}catch(e){}
try{v7BindGestures(doc,tab);}catch(e){}
try{doc.addEventListener('keydown',v7VimKey,true);}catch(e){}
try{
var win=doc.defaultView;
var blocker=function(ev){
var t=ev.target;
if(v7KillActive()){
if(ev.type==='click'){
var ak=t&&t.closest?t.closest('a[href]'):null;if(!ak)return;
ev.preventDefault();ev.stopImmediatePropagation();v7KillNotice();
}else if(ev.type==='submit'){
ev.preventDefault();ev.stopImmediatePropagation();v7KillNotice();
}
return;
}
if(ev.type!=='click')return;
if(ev.defaultPrevented||ev.button!==0||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
var a=t&&t.closest?t.closest('a[href]'):null;if(!a)return;
var raw=a.getAttribute('href');if(!raw||raw.charAt(0)==='#'||/^javascript:/i.test(raw))return;
var url=v7LinkTargetFrom(raw,tab);if(!url)return;
var host='';try{host=new URL(url).hostname.toLowerCase();}catch(e){return;}
var rid=v7HostRuleRoute(host);if(!rid||rid==='origin')return;
var route=v7RouteById(rid);if(!route||route.base===location.origin)return;
if(a.hasAttribute&&a.hasAttribute('download'))return;
ev.preventDefault();ev.stopImmediatePropagation();
v7Toast('Site rule: opening '+host+' through '+route.name,{duration:2000});
try{window.open(route.base.replace(/\/$/,'')+'/p/'+url,'_blank','noopener');}catch(err){}
};
if(win){win.addEventListener('click',blocker,true);win.addEventListener('submit',blocker,true);}
else{doc.addEventListener('click',blocker,true);doc.addEventListener('submit',blocker,true);}
}catch(e){}
try{
doc.addEventListener('click',function(ev){
var mk=ev.target&&ev.target.closest?ev.target.closest('mark.b-hl[data-hlid]'):null;
if(mk){var id=mk.getAttribute('data-hlid');try{openHighlightsPanel(id);}catch(e){}}
},false);
}catch(e){}
try{v7BindConsent(doc,tab);}catch(e){}
}
function v7EnsureOverlays(){
if(!document.getElementById('b-kill-overlay')){
var ov=document.createElement('div');ov.id='b-kill-overlay';ov.className='b-kill-overlay';ov.setAttribute('aria-hidden','true');
ov.innerHTML='<div class="b-kill-card"><div class="b-kill-orb">■</div><strong>Proxy kill switch active</strong><p>All proxied page loads, searches, reader pages, screenshots and media are blocked. Your tabs and session are safe — turn the kill switch off to resume.</p><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v7-kill-off">Turn off &amp; resume</button><button type="button" class="b-m-btn" id="b-v7-kill-open">Kill switch settings</button></div></div>';
root.appendChild(ov);
ov.querySelector('#b-v7-kill-off').addEventListener('click',function(){v7SetKill(false);});
ov.querySelector('#b-v7-kill-open').addEventListener('click',function(){openKillSwitchPanel();});
}
v7EnsureLinkPreview();
if(!document.getElementById('b-gesture-hud')){var gh=document.createElement('div');gh.id='b-gesture-hud';gh.className='b-gesture-hud';gh.hidden=true;root.appendChild(gh);}
if(!document.getElementById('b-vim-hud')){var vh=document.createElement('div');vh.id='b-vim-hud';vh.className='b-vim-hud';vh.hidden=true;root.appendChild(vh);}
v7EnforceKillOverlay();
}
function v7BindGlobalGestures(){
if(document.__v7GesturesGlobal)return;document.__v7GesturesGlobal=true;
document.addEventListener('mousedown',function(e){if(e.button===2&&v7GesturesOn()&&!v7KillActive())v7GestureStart(e,0,0);},true);
document.addEventListener('mousemove',function(e){if(v7Gesture.active)v7GestureMove(e);},true);
document.addEventListener('mouseup',function(e){if(e.button===2&&v7Gesture.active)v7GestureEnd(e);},true);
document.addEventListener('contextmenu',function(e){if(Date.now()<v7Gesture.suppressUntil){e.preventDefault();e.stopPropagation();}},true);
window.addEventListener('blur',function(){if(v7Gesture.active){v7Gesture.active=false;v7GestureHud(false);}});
}
function v7Boot(){
if(typeof C_SYNC_EXCLUDE==='object'&&C_SYNC_EXCLUDE){
['px_traffic_log_v1','px_request_log_v1','px_tab_timeline_v1','px_rewinds_v1','px_highlights_v1','px_reader_progress_v1','px_consent_log_v1'].forEach(function(k){C_SYNC_EXCLUDE[k]=1;});
}
try{v7SyncBlocklistCookie();}catch(e){}
try{v7ApplyCustomCss();}catch(e){}
try{v7EnsureOverlays();root.classList.toggle('v7-kill',v7KillActive());}catch(e){}
try{v7BindGlobalGestures();}catch(e){}
try{document.addEventListener('keydown',v7VimKey,true);}catch(e){}
try{
document.addEventListener('keydown',function(e){
if(e.key==='Escape'&&v7IsReader2Open()&&!shellModalOpen()&&!keysOpen()&&!menuOpen()&&!ctxOpen()&&!suggestOpen()&&!(drawer&&!drawer.hidden)){closeReader2();}
});
}catch(e){}
try{window.addEventListener('pagehide',function(){try{v7SoundStop();v7StopR2Speech();}catch(e){}});}catch(e){}
try{
var sp=new URLSearchParams(location.search);var wsCode=sp.get('ws');
if(wsCode){
var ws=v7DecodeWorkspace(wsCode);
if(ws){history.replaceState(null,'','/');setTimeout(function(){var oldToast=window.PX&&PX.toast;if(oldToast){try{PX.toast=function(){};}catch(e){}}var imported=v7ImportWorkspace(wsCode,true);if(oldToast){try{PX.toast=oldToast;}catch(e){}}if(imported)v7Toast('Opened shared workspace: '+imported.name+' ('+imported.tabs.length+' tabs)',{duration:2400});},450);}
}
}catch(e){}
try{if(typeof v8Boot==='function')v8Boot();}catch(e){}
try{
setTimeout(function(){try{v7TakeRewind(true);}catch(e){}},1200);
setInterval(function(){try{v7TakeRewind(false);}catch(e){}},20000);
setInterval(function(){if(sidebarOpen)v7RefreshWidgets();},15000);
setInterval(function(){try{v7SmartTick();}catch(e){}},60000);
setTimeout(function(){try{v7SmartTick();}catch(e){}},6000);
}catch(e){}
try{
if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
window.__v7={shellRoutes:shellRoutes,openTool:openTool,closeShellModal:closeShellModal,openMenu:openMenu,closeMenu:closeMenu,parseBang:parseBang,v7BangTarget:v7BangTarget,v7WorkspaceCurrent:v7WorkspaceCurrent,v7EncodeWorkspace:v7EncodeWorkspace,v7DecodeWorkspace:v7DecodeWorkspace,v7SaveCustomBangs:v7SaveCustomBangs,v7ResolveBang:v7ResolveBang,v7SmartCfg:v7SmartCfg,v7TrafficLog:v7TrafficLog,v7RequestLog:v7RequestLog,bSet:bSet,bGet:bGet,v7Highlights:v7Highlights,v7ApplyHighlightsToDoc:v7ApplyHighlightsToDoc,v7RemoveHighlightMarks:v7RemoveHighlightMarks,v7CleanConsent:v7CleanConsent,v7R2Cfg:v7R2Cfg,v7R2SaveCfg:v7R2SaveCfg,v7R2ApplyLook:v7R2ApplyLook,v7EnsureReader2:v7EnsureReader2,v7GesturesOn:v7GesturesOn,v7VimOn:v7VimOn,v7LinkPreviewOn:v7LinkPreviewOn,v7SidePreviewOn:v7SidePreviewOn,v7ConsentOn:v7ConsentOn,v7SaveBlocklist:v7SaveBlocklist,v7Blocklist:v7Blocklist,v7KillActive:v7KillActive,v7KillBlocked:v7KillBlocked,v7SetKill:v7SetKill,v7ApplyCustomCss:v7ApplyCustomCss,v7SoundCfg:v7SoundCfg,v7SoundStart:v7SoundStart,v7SoundStop:v7SoundStop,v7TimelineList:v7TimelineList,v7RewindList:v7RewindList,setSidebar:setSidebar,newTab:newTab,v7TakeRewind:v7TakeRewind,openThemeEditor:openThemeEditor,openReader2:openReader2,v7UsePreset:v7UsePreset,v7ApplySiteRoute:v7ApplySiteRoute,v7OpenTool:v7OpenTool,v7PaletteAdd:v7PaletteAdd,shellCommands:PX.shellCommands};
}
}catch(e){}
}
function v8T(msg,opts){
try{if(window.PX&&PX.toast)PX.toast(msg,opts||{});else if(typeof v7Toast==='function')v7Toast(msg,opts||{});}catch(e){}
}
function v8Now(){try{return performance.now();}catch(e){return Date.now();}}
function v8DownloadBlob(name,blob){
try{
var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
document.body.appendChild(a);a.click();a.remove();
setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}},1600);
return true;
}catch(e){return false;}
}
function v8B64(bytes){
var s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);
return btoa(s);
}
function v8Unb64(str){
var bin=atob(String(str||''));var out=new Uint8Array(bin.length);
for(var i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
return out;
}
var V8_SITE_APP_KEY='px_site_appearance_v1';
function v8SiteApps(){var m=bGet(V8_SITE_APP_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SaveSiteApps(m){bSet(V8_SITE_APP_KEY,m&&typeof m==='object'?m:{});}
function v8SaveSiteZoom(host,zoom){
if(!host)return;var z=Number(zoom);if(!isFinite(z)||z<=0)z=1;
var apps=v8SiteApps();var cur=apps[host]&&typeof apps[host]==='object'?apps[host]:{};
if(Math.abs(z-1)<0.001){if(cur.zoom)delete cur.zoom;}else{cur.zoom=z;}
if(cur.zoom||cur.css)apps[host]=cur;else delete apps[host];
v8SaveSiteApps(apps);
}
function v8ApplySiteApp(tab,doc){
if(!tab||!doc)return;
var host=siteKeyForTab(tab);if(!host)return;
var apps=v8SiteApps();var cfg=apps[host]&&typeof apps[host]==='object'?apps[host]:null;
var desired=cfg&&Number(cfg.zoom)?clampZoom(Number(cfg.zoom)):1;
if(tab.__v8SiteHost!==host){
tab.__v8SiteHost=host;
if(Math.abs((tab.zoom||1)-desired)>0.001){tab.zoom=desired;try{applyZoom(tab);}catch(e){}try{paintMenuZoom();}catch(e){}}
}else if(Math.abs((tab.zoom||1)-desired)>0.001){
tab.zoom=desired;try{applyZoom(tab);}catch(e){}try{paintMenuZoom();}catch(e){}
}
try{
var id='cy-site-css';var st=doc.getElementById(id);
var css=cfg&&cfg.css?String(cfg.css):'';
if(css){
if(!st){st=doc.createElement('style');st.id=id;(doc.head||doc.documentElement).appendChild(st);}
if(st.textContent!==css)st.textContent=css;
}else if(st){st.textContent='';}
}catch(e){}
}
var V8_ZAP_KEY='px_zap_rules_v1';
function v8ZapRules(){var m=bGet(V8_ZAP_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SaveZapRules(m){bSet(V8_ZAP_KEY,m&&typeof m==='object'?m:{});}
function v8CssEsc(s){
try{if(window.CSS&&CSS.escape)return CSS.escape(String(s));}catch(e){}
return String(s).replace(/([^a-zA-Z0-9_-])/g,'\\$1');
}
function v8ZapSelector(el){
var doc=el&&el.ownerDocument;if(!doc)return '';
if(el.id){var idsel='#'+v8CssEsc(el.id);try{if(doc.querySelectorAll(idsel).length===1)return idsel;}catch(e){}}
var parts=[];var cur=el;var depth=0;
while(cur&&cur.nodeType===1&&depth<5){
var tag=cur.tagName.toLowerCase();if(tag==='body'||tag==='html')break;
var part=tag;
if(cur.id){part='#'+v8CssEsc(cur.id);parts.unshift(part);break;}
var cls='';try{cls=typeof cur.className==='string'?cur.className:'';}catch(e){}
var classes=String(cls).split(/\s+/).filter(Boolean).slice(0,2);
if(classes.length)part+='.'+classes.map(v8CssEsc).join('.');
var par=cur.parentElement;
if(par){
var sibs=[];try{sibs=Array.prototype.slice.call(par.children).filter(function(x){return x.tagName===cur.tagName;});}catch(e){}
if(sibs.length>1)part+=':nth-of-type('+(sibs.indexOf(cur)+1)+')';
}
parts.unshift(part);
try{var sel=parts.join(' > ');if(doc.querySelectorAll(sel).length===1)return sel;}catch(e){}
cur=par;depth++;
}
return parts.join(' > ');
}
function v8ApplyZapRules(doc,host){
if(!doc)return;
try{
var map=v8ZapRules();var arr=Array.isArray(map[host])?map[host]:[];
var id='cy-zap-style';var st=doc.getElementById(id);
if(!arr.length){if(st)st.textContent='';return;}
var css=arr.join(',\n')+'{display:none!important}';
if(!st){st=doc.createElement('style');st.id=id;(doc.head||doc.documentElement).appendChild(st);}
if(st.textContent!==css)st.textContent=css;
}catch(e){}
}
var v8Zap={active:false,tabId:null,doc:null,host:'',hover:null,hoverOld:null,hint:null,onMove:null,onClick:null,onKey:null};
function v8ZapClearHover(){
var el=v8Zap.hover,old=v8Zap.hoverOld;
if(el&&old){
try{
['outline','outline-offset','cursor'].forEach(function(p){
try{if(old[p])el.style.setProperty(p,old[p],'important');else el.style.removeProperty(p);}catch(e){}
});
}catch(e){}
}
v8Zap.hover=null;v8Zap.hoverOld=null;
}
function v8ZapStop(){
if(!v8Zap.active)return;
v8ZapClearHover();
try{if(v8Zap.doc&&v8Zap.onMove)v8Zap.doc.removeEventListener('mousemove',v8Zap.onMove,true);}catch(e){}
try{if(v8Zap.doc&&v8Zap.onClick)v8Zap.doc.removeEventListener('click',v8Zap.onClick,true);}catch(e){}
try{if(v8Zap.doc&&v8Zap.onKey)v8Zap.doc.removeEventListener('keydown',v8Zap.onKey,true);}catch(e){}
try{window.removeEventListener('keydown',v8Zap.onKey,true);}catch(e){}
try{if(v8Zap.hint&&v8Zap.hint.parentNode)v8Zap.hint.parentNode.removeChild(v8Zap.hint);}catch(e){}
v8Zap={active:false,tabId:null,doc:null,host:'',hover:null,hoverOld:null,hint:null,onMove:null,onClick:null,onKey:null};
}
function v8StartZapper(){
var tab=activeTab();if(!tab||!tab.url||!targetUrl(tab.url)){v8T('Open a website tab to use the element zapper',{error:true});return;}
var doc=null;try{doc=tab.iframe.contentDocument;}catch(e){}
if(!doc||!doc.body){v8T('This tab is not ready to zap yet',{error:true});return;}
v8ZapStop();
v8Zap.active=true;v8Zap.tabId=tab.id;v8Zap.doc=doc;v8Zap.host=siteKeyForTab(tab)||'internal';
var hint=document.createElement('div');hint.className='b-v8-zap-hint';
hint.textContent='Element zapper · hover & click an element to hide it · Esc to exit';
document.body.appendChild(hint);v8Zap.hint=hint;
v8Zap.onMove=function(e){
var el=e.target;
if(!el||el.nodeType!==1||el===doc.body||el===doc.documentElement)return;
if(el===v8Zap.hover)return;
v8ZapClearHover();
v8Zap.hover=el;
v8Zap.hoverOld={
outline:el.style.getPropertyValue('outline'),
'outline-offset':el.style.getPropertyValue('outline-offset'),
cursor:el.style.getPropertyValue('cursor')
};
try{el.style.setProperty('outline','2px dashed #ff5d6c','important');el.style.setProperty('outline-offset','2px','important');el.style.setProperty('cursor','crosshair','important');}catch(err){}
if(v8Zap.hint){var tag=el.tagName.toLowerCase();var cls='';try{cls=typeof el.className==='string'?el.className:'';}catch(err2){}v8Zap.hint.textContent='Zap '+tag+(cls?' .'+cls.split(/\s+/)[0]:'')+' · click to hide · Esc to exit';}
};
v8Zap.onClick=function(e){
try{e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}catch(err){}
var el=v8Zap.hover||e.target;if(!el||el.nodeType!==1)return;
var sel=v8ZapSelector(el);
if(!sel){v8T('Could not build a selector for that element',{error:true});return;}
var host=v8Zap.host||'internal';
var map=v8ZapRules();var arr=Array.isArray(map[host])?map[host].slice():[];
if(arr.indexOf(sel)<0)arr.push(sel);arr=arr.slice(-40);map[host]=arr;v8SaveZapRules(map);
v8ZapClearHover();
try{el.remove();}catch(err){try{el.style.display='none';}catch(err2){}}
v8ApplyZapRules(v8Zap.doc,host);
v8T('Element zapped · '+arr.length+' rule'+(arr.length===1?'':'s')+' saved for '+host);
};
v8Zap.onKey=function(e){if(e.key==='Escape'){try{e.preventDefault();e.stopPropagation();}catch(err){}v8ZapStop();v8T('Element zapper closed');}};
doc.addEventListener('mousemove',v8Zap.onMove,true);
doc.addEventListener('click',v8Zap.onClick,true);
doc.addEventListener('keydown',v8Zap.onKey,true);
window.addEventListener('keydown',v8Zap.onKey,true);
v8T('Element zapper active — click elements to hide them');
}
function openZapperPanel(){
var tab=activeTab();var host=tab?siteKeyForTab(tab):'';
var map=v8ZapRules();var hosts=Object.keys(map).filter(function(h){return Array.isArray(map[h])&&map[h].length;});
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Element zapper</strong><small>Click any annoying element on the page to remove it. Rules are saved per site and applied automatically on future visits.</small></div><button type="button" class="b-m-btn primary" id="b-v8-zap-start"'+(host?'':' disabled')+'>Start zapper</button></div>'+
'<p class="b-m-note">'+(host?'Active site: '+esc(host)+'. Hover an element to see a dashed outline, click to hide it. Press Esc to exit.':'Open a website tab to start zapping.')+'</p></div>';
html+='<div class="b-m-section"><div class="b-m-title">Saved zapper rules · '+hosts.length+' site'+(hosts.length===1?'':'s')+'</div><div class="b-m-list" id="b-v8-zap-list">';
if(!hosts.length)html+='<div class="b-m-empty">No saved rules yet. Start the zapper and click something to hide it.</div>';
hosts.forEach(function(h){
var arr=map[h]||[];
html+='<div class="b-m-row"><div class="b-m-row-tx"><strong>'+esc(h)+'</strong><small>'+esc(arr.slice(-3).join(' · '))+(arr.length>3?' … ('+arr.length+' rules)':'')+'</small></div><div class="b-m-inline"><button type="button" class="b-m-btn" data-v8-zap-clear="'+esc(h)+'">Clear site</button><button type="button" class="b-m-btn danger" data-v8-zap-del="'+esc(h)+'">Remove</button></div></div>';
});
html+='</div><div class="b-m-inline"><button type="button" class="b-m-btn danger" id="b-v8-zap-clearall">Clear all rules</button></div></div>';
openShellModal({eyebrow:'Tools',title:'Element zapper',sub:'Hide parts of pages you never want to see again.',wide:true,body:html,onMount:function(body){
var start=body.querySelector('#b-v8-zap-start');
if(start)start.addEventListener('click',function(){closeShellModal();setTimeout(v8StartZapper,40);});
body.querySelectorAll('[data-v8-zap-clear]').forEach(function(b){b.addEventListener('click',function(){var h=b.getAttribute('data-v8-zap-clear');var m=v8ZapRules();m[h]=[];v8SaveZapRules(m);try{v8ApplyZapRules(activeDoc(),h);}catch(e){}closeShellModal();setTimeout(openZapperPanel,30);v8T('Zapper rules cleared for '+h);});});
body.querySelectorAll('[data-v8-zap-del]').forEach(function(b){b.addEventListener('click',function(){var h=b.getAttribute('data-v8-zap-del');var m=v8ZapRules();delete m[h];v8SaveZapRules(m);try{v8ApplyZapRules(activeDoc(),h);}catch(e){}closeShellModal();setTimeout(openZapperPanel,30);v8T('Removed rules for '+h);});});
var all=body.querySelector('#b-v8-zap-clearall');if(all)all.addEventListener('click',function(){v8SaveZapRules({});try{v8ApplyZapRules(activeDoc(),host||'internal');}catch(e){}closeShellModal();setTimeout(openZapperPanel,30);v8T('All zapper rules cleared');});
}});
}
function v8ToggleTabHibernate(tab){
if(!tab||!tab.url){v8T('Nothing to hibernate');return;}
if(tab.hibernated){
tab.hibernated=false;tab.lastActive=Date.now();
if(tab.lazy)loadLazy(tab);else{tab.loading=true;try{tab.iframe.src=tab.url;}catch(e){}}
renderTabs();v8T('Tab awake');
return;
}
tab.hibernated=true;tab.lazy=true;tab.loading=false;
try{tab.iframe.src='about:blank';}catch(e){}
if(tab.id===state.active){
var next=null;for(var i=0;i<state.tabs.length;i++){var t=state.tabs[i];if(t.id!==tab.id&&!t.pinned)next=t;}
if(next)setActive(next.id);else{paintPanes();paintChrome(true);}
}
renderTabs();try{saveSoon();}catch(e){}
v8T('Tab hibernated — click it to wake');
}
var V8_SPEED_KEY='px_route_speed_v1';
var V8_SPEED_HIST_KEY='px_route_speed_hist_v1';
var V8_SPEED_SAMPLES_KEY='px_route_speed_samples_v1';
function v8PingRoute(r,timeoutMs){
return new Promise(function(resolve){
var base=String(r&&r.base||'').replace(/\/$/,'');
var t0=v8Now();var ctrl=null;try{ctrl=new AbortController();}catch(e){}
var done=false;
function fin(x){if(done)return;done=true;clearTimeout(timer);resolve(x);}
var timer=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}fin({ok:false,ms:Math.max(1,Math.round(v8Now()-t0)),status:0,ip:''});},timeoutMs||15000);
try{
fetch(base+'/api/egress?routeping='+Date.now()+'-'+Math.random().toString(36).slice(2,7),{cache:'no-store',signal:ctrl?ctrl.signal:undefined})
.then(function(resp){return resp.json().catch(function(){return null;}).then(function(d){return {resp:resp,d:d};});})
.then(function(x){
var ms=Math.max(1,Math.round(v8Now()-t0));
fin({ok:!!(x.resp&&x.resp.ok)&&!!(x.d&&x.d.ip!==undefined),ms:ms,status:x.resp?x.resp.status:0,ip:(x.d&&x.d.ip)||'',runtime:(x.d&&x.d.runtime)||''});
}).catch(function(){fin({ok:false,ms:Math.max(1,Math.round(v8Now()-t0)),status:0,ip:''});});
}catch(e){fin({ok:false,ms:1,status:0,ip:''});}
});
}
function v8BenchRoute(r,timeoutMs){
return new Promise(function(resolve){
var base=String(r&&r.base||'').replace(/\/$/,'');var bytes=131072;
var t0=v8Now();var ctrl=null;try{ctrl=new AbortController();}catch(e){}
var done=false;
function fin(x){if(done)return;done=true;clearTimeout(timer);resolve(x);}
var timer=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}fin({ok:false,ms:Math.max(1,Math.round(v8Now()-t0)),bytes:0,mbps:0});},timeoutMs||16000);
try{
fetch(base+'/api/routebench?bytes='+bytes+'&routeping='+Date.now()+'-'+Math.random().toString(36).slice(2,7),{cache:'no-store',signal:ctrl?ctrl.signal:undefined})
.then(function(resp){return resp.arrayBuffer().then(function(buf){
var ms=Math.max(1,Math.round(v8Now()-t0));var b=buf?buf.byteLength:0;var ok=!!(resp.ok&&b>0);
fin({ok:ok,ms:ms,bytes:b,mbps:ok?(b*8/(ms/1000)/1e6):0});
});})
.catch(function(){fin({ok:false,ms:Math.max(1,Math.round(v8Now()-t0)),bytes:0,mbps:0});});
}catch(e){fin({ok:false,ms:1,bytes:0,mbps:0});}
});
}
function v8SpeedAll(){var m=bGet(V8_SPEED_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SpeedSave(m){bSet(V8_SPEED_KEY,m&&typeof m==='object'?m:{});}
function v8SpeedHist(){var l=bGet(V8_SPEED_HIST_KEY,[]);return Array.isArray(l)?l:[];}
function v8SpeedSamples(){var m=bGet(V8_SPEED_SAMPLES_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SpeedClass(res){
if(!res)return 'idle';
if(!res.ok)return 'bad';
if(res.ms<=900)return 'fast';
if(res.ms<=2600)return 'ok';
return 'slow';
}
function v8SpeedLabel(res){
if(!res)return 'not tested';
if(!res.ok)return 'asleep / down';
return res.ms+' ms'+(res.mbps?(' · '+res.mbps.toFixed(1)+' Mbps'):'');
}
function openRouteSpeedTestPanel(){
var routes=shellRoutes();
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Per-route speed test</strong><small>Each test pings /api/egress for latency, then downloads 128 KB from /api/routebench to estimate bandwidth. Free Render routes sleep after inactivity — a 16s timeout marks them asleep.</small></div><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-sp-run">Test all routes</button><button type="button" class="b-m-btn" id="b-v8-sp-health">Health dashboard</button></div></div>'+
'<div class="b-m-inline"><span class="b-m-note" id="b-v8-sp-status">'+routes.length+' routes · idle</span></div></div>'+
'<div class="b-m-section"><div class="b-m-title">History · average download Mbps</div><div class="b-v8-hist" id="b-v8-sp-hist"></div><p class="b-m-note">Every full test adds a bar. Hover a bar for the date, average latency and fastest route.</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Routes</div><div class="b-m-list" id="b-v8-sp-list"></div></div>';
openShellModal({eyebrow:'Connection',title:'Route speed test',sub:'Latency, download speed and history for all '+routes.length+' routes.',wide:true,body:html,onMount:function(body){
var listEl=body.querySelector('#b-v8-sp-list');var histEl=body.querySelector('#b-v8-sp-hist');
var statusEl=body.querySelector('#b-v8-sp-status');var runBtn=body.querySelector('#b-v8-sp-run');
var running=false;
function paintHist(){
var hist=v8SpeedHist();if(!hist.length){histEl.innerHTML='<span class="b-m-note" style="align-self:center">No history yet — run a test to start the graph.</span>';return;}
var max=0;hist.forEach(function(h){if(h&&h.avgMbps>max)max=h.avgMbps;});
histEl.innerHTML=hist.slice(-30).map(function(h){
if(!h)return '';
var pct=max>0?Math.max(4,Math.round((h.avgMbps/max)*100)):(h.avgMs?12:4);
var cls=h.avgMbps>0?'':' empty';
var dt='';try{dt=new Date(h.at).toLocaleString();}catch(e){dt='';}
var tip=dt+' — '+(h.avgMbps?h.avgMbps.toFixed(1)+' Mbps avg':'0 Mbps')+' · '+(h.avgMs||0)+' ms'+(h.best?' · best '+h.best:'')+' · '+h.ok+'/'+h.total+' awake';
return '<div class="b-v8-hist-bar'+cls+'" style="height:'+pct+'%" title="'+esc(tip)+'"></div>';
}).join('');
}
function renderRows(){
var data=v8SpeedAll();var samples=v8SpeedSamples();
listEl.innerHTML=routes.map(function(r){
var res=data[r.id]||null;var cls=v8SpeedClass(res);
var samplesArr=Array.isArray(samples[r.id])?samples[r.id]:[];
var spark='';if(samplesArr.length>1){var smax=0;samplesArr.forEach(function(s){if(s.ms>smax)smax=s.ms;});spark='<div class="b-v8-hist" style="height:26px;padding:3px 4px;gap:2px;width:86px;flex:none" title="Latency history">'+samplesArr.slice(-12).map(function(s){var hh=smax>0?Math.max(12,Math.round((s.ms/smax)*100)):20;return '<div class="b-v8-hist-bar'+(s.ok?'':' empty')+'" style="height:'+hh+'%;flex:1 1 4px;min-width:3px;max-width:8px"></div>';}).join('')+'</div>';}
return '<div class="b-m-row" data-v8-sp-row="'+esc(r.id)+'"><div class="b-m-row-tx"><strong>'+esc(r.name)+'</strong><small>'+esc(r.region||'')+(res&&res.at?' · '+esc(new Date(res.at).toLocaleTimeString()):'')+'</small></div>'+
'<span class="b-v8-pill t-'+cls+'" data-v8-sp-pill>'+esc(v8SpeedLabel(res))+'</span>'+spark+
'<div class="b-m-inline"><button type="button" class="b-m-btn" data-v8-sp-test="'+esc(r.id)+'">Test</button><button type="button" class="b-m-btn" data-v8-sp-use="'+esc(r.id)+'">Use</button></div></div>';
}).join('');
listEl.querySelectorAll('[data-v8-sp-test]').forEach(function(b){b.addEventListener('click',function(){var r=v8RouteById(b.getAttribute('data-v8-sp-test'));if(r)testOne(r,data);});});
listEl.querySelectorAll('[data-v8-sp-use]').forEach(function(b){b.addEventListener('click',function(){var r=v8RouteById(b.getAttribute('data-v8-sp-use'));if(!r)return;v8T('Switching to '+r.name+'…');setTimeout(function(){location.href=String(r.base).replace(/\/$/,'')+'/';},450);});});
}
function storeResult(r,res,bench){
var data=v8SpeedAll();
var out={ok:!!(res&&res.ok&&bench&&bench.ok),ms:res&&res.ok?res.ms:(res?res.ms:0),mbps:bench&&bench.ok?bench.mbps:0,ip:(res&&res.ip)||'',at:Date.now()};
data[r.id]=out;v8SpeedSave(data);
var samples=v8SpeedSamples();var arr=Array.isArray(samples[r.id])?samples[r.id]:[];
arr.push({at:out.at,ms:out.ms,mbps:Number(out.mbps.toFixed(2)),ok:out.ok});if(arr.length>20)arr=arr.slice(-20);samples[r.id]=arr;bSet(V8_SPEED_SAMPLES_KEY,samples);
return out;
}
function testOne(r,data){
var row=listEl.querySelector('[data-v8-sp-row="'+r.id+'"]');
var pill=row?row.querySelector('[data-v8-sp-pill]'):null;
if(pill){pill.className='b-v8-pill t-waking';pill.textContent='testing…';}
var rowBtns=row?row.querySelectorAll('button'):[];
rowBtns.forEach(function(b){b.disabled=true;});
function done(res,bench){
var out=storeResult(r,res,bench);
var latest=v8SpeedAll();
var p=listEl.querySelector('[data-v8-sp-row="'+r.id+'"] [data-v8-sp-pill]');
if(p){p.className='b-v8-pill t-'+v8SpeedClass(out);p.textContent=v8SpeedLabel(out);}
if(row){row.querySelectorAll('button').forEach(function(b){b.disabled=false;});}
var small=row?row.querySelector('small'):null;if(small)small.textContent=(r.region||'')+' · '+new Date(out.at).toLocaleTimeString();
return out;
}
return v8PingRoute(r,15000).then(function(res){
if(!res.ok)return done(res,null);
return v8BenchRoute(r,16000).then(function(bench){return done(res,bench);});
});
}
var runAll=function(){
if(running)return;running=true;if(runBtn)runBtn.disabled=true;
if(statusEl)statusEl.textContent='Testing all '+routes.length+' routes…';
var left=routes.length;var results=[];
var jobs=routes.map(function(r){
return testOne(r).then(function(out){results.push({r:r,out:out});left--;if(statusEl)statusEl.textContent='Testing routes… '+left+' remaining';return out;});
});
Promise.all(jobs).then(function(){
var total=results.length;var ok=results.filter(function(x){return x.out.ok;}).length;
var avgMs=0,avgMbps=0,bestName='';
results.forEach(function(x){if(x.out.ok){avgMs+=x.out.ms;avgMbps+=x.out.mbps;}});
if(ok){avgMs=Math.round(avgMs/ok);avgMbps=avgMbps/ok;}
var best=results.filter(function(x){return x.out.ok;}).sort(function(a,b){return b.out.mbps-a.out.mbps;})[0];
if(best)bestName=best.r.name;
var hist=v8SpeedHist();hist.push({at:Date.now(),avgMs:avgMs,avgMbps:Number(avgMbps.toFixed(2)),best:bestName,ok:ok,total:total});if(hist.length>40)hist=hist.slice(-40);bSet(V8_SPEED_HIST_KEY,hist);
paintHist();renderRows();running=false;if(runBtn)runBtn.disabled=false;
if(statusEl)statusEl.textContent='Last full test · '+ok+'/'+total+' awake · avg '+avgMs+' ms · '+avgMbps.toFixed(1)+' Mbps'+(bestName?' · fastest '+bestName:'');
});
};
if(runBtn)runBtn.addEventListener('click',runAll);
var hb=body.querySelector('#b-v8-sp-health');if(hb)hb.addEventListener('click',function(){closeShellModal();setTimeout(openRouteHealthPanel,30);});
paintHist();renderRows();
}});
}
var V8_HEALTH_KEY='px_route_health_v1';
function v8HealthAll(){var m=bGet(V8_HEALTH_KEY,{});return m&&typeof m==='object'?m:{};}
function v8HealthSave(m){bSet(V8_HEALTH_KEY,m&&typeof m==='object'?m:{});}
function v8HealthClass(h,prev){
if(!h)return 'asleep';
if(h.state)return h.state;
if(h.ok)return h.ms<=900?'awake':(h.ms<=3200?'awake':'slow');
return prev&&prev.state==='awake'?'failing':'asleep';
}
function v8HealthLabel(h){
if(!h)return 'unknown';
if(h.state==='waking')return 'waking…';
if(h.ok)return (h.ms<=3000?'awake':'slow')+' · '+h.ms+' ms';
if(h.state==='failing')return 'failing';
return 'asleep';
}
function openRouteHealthPanel(){
var routes=shellRoutes();
var cfg=v7SmartCfg();
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Route health dashboard</strong><small>See which of the '+routes.length+' proxy routes are awake, slow, failing or asleep. Free Render services wake automatically on a request — the Wake button sends a long-timeout ping.</small></div><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-hl-test">Test all</button><button type="button" class="b-m-btn" id="b-v8-hl-wake">Wake all asleep</button></div></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Auto-failover</strong><small>When Smart Route is on, automatically switch away from a route that is down or much slower than the healthiest one.</small></div><button type="button" class="b-m-toggle'+(cfg.enabled&&cfg.autoSwitch?' on':'')+'" id="b-v8-hl-auto" title="Toggle auto-failover"></button></div>'+
'<div class="b-m-inline"><span class="b-m-note" id="b-v8-hl-status">Loading health…</span></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Routes</div><div class="b-m-list" id="b-v8-hl-list"></div></div>';
openShellModal({eyebrow:'Connection',title:'Route health dashboard',sub:'Awake, slow, failing and sleeping proxy routes at a glance.',wide:true,body:html,onMount:function(body){
var listEl=body.querySelector('#b-v8-hl-list');var statusEl=body.querySelector('#b-v8-hl-status');
var testBtn=body.querySelector('#b-v8-hl-test');var wakeBtn=body.querySelector('#b-v8-hl-wake');var autoBtn=body.querySelector('#b-v8-hl-auto');
var busy=false;
function counts(){
var data=v8HealthAll();var c={awake:0,slow:0,failing:0,asleep:0,unknown:0};
routes.forEach(function(r){var h=data[r.id];if(!h)c.unknown++;else{var cls=v8HealthClass(h);if(cls==='awake')c.awake++;else if(cls==='slow')c.slow++;else if(cls==='failing')c.failing++;else c.asleep++;}});
return c;
}
function paint(){
var data=v8HealthAll();
listEl.innerHTML=routes.map(function(r){
var h=data[r.id]||null;var cls=h?h.state==='waking'?'waking':v8HealthClass(h):'idle';
var label=v8HealthLabel(h);
var last=h&&h.at?new Date(h.at).toLocaleTimeString():'not checked';
return '<div class="b-m-row" data-v8-hl-row="'+esc(r.id)+'"><div class="b-m-row-tx"><strong>'+esc(r.name)+'</strong><small>'+esc(r.region||'')+' · '+esc(last)+(h&&h.ip?' · '+esc(h.ip):'')+'</small></div>'+
'<span class="b-v8-pill t-'+cls+'" data-v8-hl-pill>'+esc(label)+'</span>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn" data-v8-hl-check="'+esc(r.id)+'">Test</button><button type="button" class="b-m-btn" data-v8-hl-wakeone="'+esc(r.id)+'">Wake</button><button type="button" class="b-m-btn" data-v8-hl-use="'+esc(r.id)+'">Use</button></div></div>';
}).join('');
listEl.querySelectorAll('[data-v8-hl-check]').forEach(function(b){b.addEventListener('click',function(){var r=v7RouteById(b.getAttribute('data-v8-hl-check'));if(r)checkOne(r,15000);});});
listEl.querySelectorAll('[data-v8-hl-wakeone]').forEach(function(b){b.addEventListener('click',function(){var r=v7RouteById(b.getAttribute('data-v8-hl-wakeone'));if(r)wakeOne(r);});});
listEl.querySelectorAll('[data-v8-hl-use]').forEach(function(b){b.addEventListener('click',function(){var r=v7RouteById(b.getAttribute('data-v8-hl-use'));if(!r)return;v8T('Switching to '+r.name+'…');setTimeout(function(){location.href=String(r.base).replace(/\/$/,'')+'/';},450);});});
var c=counts();
if(statusEl)statusEl.textContent='Checked: '+(routes.length-c.unknown)+'/'+routes.length+' · awake '+c.awake+' · slow '+c.slow+' · failing '+c.failing+' · asleep '+c.asleep;
}
function setPill(id,cls,text){
var p=listEl.querySelector('[data-v8-hl-row="'+id+'"] [data-v8-hl-pill]');if(p){p.className='b-v8-pill t-'+cls;p.textContent=text;}
}
function saveOne(r,res,timeoutMs){
var data=v8HealthAll();var prev=data[r.id]||null;
var cls;
if(res&&res.ok)cls=res.ms<=3000?'awake':'slow';
else cls=prev&&prev.state==='awake'?'failing':'asleep';
data[r.id]={ok:!!(res&&res.ok),ms:res&&res.ms?res.ms:0,ip:res&&res.ip?res.ip:'',state:cls,at:Date.now()};
v8HealthSave(data);
paint();
return data[r.id];
}
function checkOne(r,timeoutMs){
var data=v8HealthAll();var prev=data[r.id]||null;
data[r.id]=Object.assign({},prev,{state:'waking',at:Date.now()});v8HealthSave(data);
setPill(r.id,'waking','checking…');
return v8PingRoute(r,timeoutMs||15000).then(function(res){return saveOne(r,res,timeoutMs);});
}
function wakeOne(r,timeoutMs,silent){
var data=v8HealthAll();var prev=data[r.id]||null;
data[r.id]=Object.assign({},prev,{state:'waking',at:Date.now()});v8HealthSave(data);
setPill(r.id,'waking','waking…');
if(!silent)v8T('Waking '+r.name+' — free Render services can take up to 45 seconds');
return v8PingRoute(r,timeoutMs||45000).then(function(res){var out=saveOne(r,res,timeoutMs);if(!silent)v8T(out.ok?(r.name+' is awake ('+out.ms+' ms)'):(r.name+' did not wake up yet'),out.ok?{}:{error:true});return out;});
}
function testAll(timeoutMs){
if(busy)return;busy=true;if(testBtn)testBtn.disabled=true;
if(statusEl)statusEl.textContent='Testing all '+routes.length+' routes…';
var left=routes.length;
Promise.all(routes.map(function(r){
return checkOne(r,timeoutMs||15000).then(function(res){left--;if(statusEl)statusEl.textContent='Testing routes… '+left+' remaining';return {route:r,res:res};});
})).then(function(results){
busy=false;if(testBtn)testBtn.disabled=false;paint();
var cfg2=v7SmartCfg();
if(cfg2.enabled&&cfg2.autoSwitch){
var best=results.filter(function(x){return x.res.ok;}).sort(function(a,b){return a.res.ms-b.res.ms;})[0];
if(best){cfg2.route=best.route.id;cfg2.name=best.route.name;cfg2.base=best.route.base;cfg2.ms=best.res.ms;cfg2.at=Date.now();v7SaveSmart(cfg2);}
}
var c=counts();if(statusEl)statusEl.textContent='Test complete · awake '+c.awake+' · slow '+c.slow+' · failing '+c.failing+' · asleep '+c.asleep;
});
}
if(testBtn)testBtn.addEventListener('click',function(){testAll(15000);});
if(wakeBtn)wakeBtn.addEventListener('click',function(){
if(busy)return;var data=v8HealthAll();
var targets=routes.filter(function(r){var h=data[r.id];return !(h&&h.ok);});
if(!targets.length){v8T('Every route is already awake');return;}
busy=true;if(wakeBtn)wakeBtn.disabled=true;var left=targets.length;
if(statusEl)statusEl.textContent='Waking '+targets.length+' asleep route'+(targets.length===1?'':'s')+' — this can take up to 45s…';
Promise.all(targets.map(function(r){return wakeOne(r,45000,true).then(function(){left--;if(statusEl)statusEl.textContent='Waking routes… '+left+' remaining';});})).then(function(){
busy=false;if(wakeBtn)wakeBtn.disabled=false;paint();
var c=counts();if(statusEl)statusEl.textContent='Wake complete · awake '+c.awake+' · slow '+c.slow+' · failing '+c.failing+' · asleep '+c.asleep;
v8T('Wake attempt complete — '+c.awake+' route'+(c.awake===1?'':'s')+' awake');
});
});
if(autoBtn)autoBtn.addEventListener('click',function(){
var c=v7SmartCfg();var on=!(c.enabled&&c.autoSwitch);
c.enabled=on;c.autoSwitch=on;
if(on&&!c.route){try{v7SmartScan(function(){});}catch(e){}}
v7SaveSmart(c);autoBtn.classList.toggle('on',on);
v8T(on?'Auto-failover enabled — Smart Route will pick the healthiest route':'Auto-failover disabled');
});
paint();
var data=v8HealthAll();var known=routes.filter(function(r){return data[r.id];}).length;
if(!known)setTimeout(function(){testAll(15000);},250);
}});
}
var V8_TAB_AUDIO_KEY='px_tab_audio_v1';
var V8_SITE_AUDIO_KEY='px_site_audio_v1';
function v8TabAudio(){var m=bGet(V8_TAB_AUDIO_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SiteAudio(){var m=bGet(V8_SITE_AUDIO_KEY,{});return m&&typeof m==='object'?m:{};}
function v8SetMedia(media,vol,muted,doc){
try{
var win=(doc&&doc.defaultView)||window;
if(vol>1&&!media.__v8Boost&&!media.__v8BoostFailed){
var AC=win.AudioContext||win.webkitAudioContext;
if(AC){
try{
var ctx=new AC();var src=ctx.createMediaElementSource(media);var gain=ctx.createGain();
src.connect(gain);gain.connect(ctx.destination);
media.__v8Boost={ctx:ctx,gain:gain};
}catch(err){media.__v8BoostFailed=true;}
}
}
if(media.__v8Boost){
try{if(media.__v8Boost.ctx.state==='suspended'){var p=media.__v8Boost.ctx.resume();if(p&&p.catch)p.catch(function(){});}}catch(err){}
try{media.__v8Boost.gain.gain.value=vol>1?vol:1;}catch(err){}
}
media.volume=Math.max(0,Math.min(1,vol));
media.muted=!!muted;
}catch(e){}
}
function v8ApplyAudioTab(tab){
if(!tab||!tab.iframe)return;
var doc=null;try{doc=tab.iframe.contentDocument;}catch(e){}
if(!doc)return;
var host=siteKeyForTab(tab)||'';
var ta=v8TabAudio()[String(tab.id)]||{};var sa=(host&&v8SiteAudio()[host])||{};
var vol=Number(ta.vol);if(!isFinite(vol)||vol<0)vol=1;vol=Math.max(0,Math.min(2,vol));
var muted=!!(ta.muted||sa.muted);
function walk(d,depth){
if(!d||depth>2)return;
try{d.querySelectorAll('audio,video').forEach(function(m){v8SetMedia(m,vol,muted,d);});}catch(e){}
try{
Array.prototype.forEach.call(d.querySelectorAll('iframe,frame'),function(f){
try{var fd=f.contentDocument;if(fd)walk(fd,depth+1);}catch(e){}
});
}catch(e){}
}
walk(doc,0);
}
function v8CountMediaInDoc(d,depth){
if(!d||depth>2)return 0;
var n=0;try{n+=d.querySelectorAll('audio,video').length;}catch(e){}
try{Array.prototype.forEach.call(d.querySelectorAll('iframe,frame'),function(f){try{var fd=f.contentDocument;if(fd)n+=v8CountMediaInDoc(fd,depth+1);}catch(e){}});}catch(e){}
return n;
}
function openAudioMixerPanel(){
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Tab audio mixer</strong><small>Set a volume for each tab, mute individual tabs, mute an entire website, or boost above 100% (up to 200%). Volume changes apply to all audio and video elements in the tab, including nested frames.</small></div><button type="button" class="b-m-btn" id="b-v8-au-refresh">Refresh</button></div><p class="b-m-note">Boost above 100% uses Web Audio gain and takes effect the next time media plays if the page blocked it.</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Open tabs</div><div class="b-m-list" id="b-v8-au-list"></div></div>';
var timer=0;
openShellModal({eyebrow:'Media',title:'Tab audio mixer',sub:'Per-tab volume, mute-by-site and boost over 100%.',wide:true,body:html,onClose:function(){if(timer)clearInterval(timer);},onMount:function(body){
var listEl=body.querySelector('#b-v8-au-list');
function mediaCount(tab){try{var d=tab.iframe.contentDocument;return d?v8CountMediaInDoc(d,0):0;}catch(e){return 0;}}
function render(){
var tas=v8TabAudio();var sas=v8SiteAudio();var tabs=state.tabs.slice();
if(!tabs.length){listEl.innerHTML='<div class="b-m-empty">No tabs open.</div>';return;}
listEl.innerHTML=tabs.map(function(t){
var host=siteKeyForTab(t)||'';var ta=tas[String(t.id)]||{};var sa=sas[host]||{};
var vol=Number(ta.vol);if(!isFinite(vol)||vol<0)vol=1;vol=Math.max(0,Math.min(2,vol));
var muted=!!ta.muted;var siteMuted=!!sa.muted;
var title=tabTitle(t)||'New tab';var count=mediaCount(t);
return '<div class="b-v8-audio-row" data-v8-au-row="'+t.id+'"><span class="b-m-ic" style="--h:'+hueOf(host||'cynthia')+'">'+esc(((host||'✦').charAt(0)||'✦').toUpperCase())+'</span>'+
'<div class="b-m-row-tx"><strong>'+esc(title)+'</strong><small>'+esc(host||'Start page')+' · <span data-v8-au-count="'+t.id+'">'+count+' media</span>'+(t.id===state.active?' · active':'')+'</small></div>'+
'<div class="b-m-inline"><input type="range" min="0" max="200" step="5" value="'+Math.round(vol*100)+'" data-v8-au-vol="'+t.id+'" title="Tab volume"><span class="b-m-note" data-v8-au-val="'+t.id+'" style="width:38px;text-align:right">'+Math.round(vol*100)+'%</span></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn'+(muted?' primary':'')+'" data-v8-au-mute="'+t.id+'">'+(muted?'Unmute':'Mute tab')+'</button>'+
(host?'<button type="button" class="b-m-btn'+(siteMuted?' primary':'')+'" data-v8-au-site="'+t.id+'" data-host="'+esc(host)+'">'+(siteMuted?'Site muted':'Mute site')+'</button>':'')+'</div></div>';
}).join('');
listEl.querySelectorAll('[data-v8-au-vol]').forEach(function(inp){
inp.addEventListener('input',function(){
var id=inp.getAttribute('data-v8-au-vol');var pct=Math.max(0,Math.min(200,Number(inp.value)||100));var vol=pct/100;
var tas2=v8TabAudio();var cur=tas2[String(id)]||{};cur.vol=vol;tas2[String(id)]=cur;bSet(V8_TAB_AUDIO_KEY,tas2);
var lbl=listEl.querySelector('[data-v8-au-val="'+id+'"]');if(lbl)lbl.textContent=pct+'%';
var tb=findTab(Number(id));if(tb)v8ApplyAudioTab(tb);
});
});
listEl.querySelectorAll('[data-v8-au-mute]').forEach(function(btn){
btn.addEventListener('click',function(){
var id=btn.getAttribute('data-v8-au-mute');var tas2=v8TabAudio();var cur=tas2[String(id)]||{};cur.muted=!cur.muted;tas2[String(id)]=cur;bSet(V8_TAB_AUDIO_KEY,tas2);
var tb=findTab(Number(id));if(tb)v8ApplyAudioTab(tb);render();
});
});
listEl.querySelectorAll('[data-v8-au-site]').forEach(function(btn){
btn.addEventListener('click',function(){
var host=btn.getAttribute('data-host');if(!host)return;var sas2=v8SiteAudio();var cur=sas2[host]||{};cur.muted=!cur.muted;sas2[host]=cur;bSet(V8_SITE_AUDIO_KEY,sas2);
state.tabs.forEach(function(t){if((siteKeyForTab(t)||'')===host)v8ApplyAudioTab(t);});render();
v8T((cur.muted?'Muted ':'Unmuted ')+host);
});
});
}
function refreshCounts(){
var tabs=state.tabs;
tabs.forEach(function(t){var el=listEl.querySelector('[data-v8-au-count="'+t.id+'"]');if(el)el.textContent=mediaCount(t)+' media';});
if(listEl.querySelectorAll('[data-v8-au-row]').length!==tabs.length)render();
}
var rf=body.querySelector('#b-v8-au-refresh');if(rf)rf.addEventListener('click',render);
render();timer=setInterval(refreshCounts,1400);
}});
}
var V8_SMART_BM_KEY='px_bm_smart_v1';
function v8SmartFolders(){var l=bGet(V8_SMART_BM_KEY,[]);return Array.isArray(l)?l.filter(function(x){return x&&x.name&&x.value;}):[];}
function v8SaveSmartFolders(l){bSet(V8_SMART_BM_KEY,Array.isArray(l)?l.slice(0,40):[]);}
function v8BookmarkMatches(b,rule){
if(!b||!rule||!rule.value)return false;
var val=String(rule.value||'').toLowerCase().trim();if(!val)return false;
var url=String(b.url||'').toLowerCase();var title=String(b.title||'').toLowerCase();
var host='';try{host=hostOf(b.url).toLowerCase();}catch(e){}
var tagList=(Array.isArray(b.tags)?b.tags:[]).map(function(x){return String(x).toLowerCase().trim();}).filter(Boolean);
if(rule.type==='domain')return host===val||host.indexOf(val)>=0;
if(rule.type==='tag')return tagList.indexOf(val)>=0||tagList.some(function(t){return t.indexOf(val)>=0;});
if(rule.type==='title')return title.indexOf(val)>=0;
if(rule.type==='url')return url.indexOf(val)>=0;
return title.indexOf(val)>=0||url.indexOf(val)>=0||tagList.indexOf(val)>=0;
}
function v8SmartFolderCount(rule){try{return bmList().filter(function(b){return v8BookmarkMatches(b,rule);}).length;}catch(e){return 0;}}
function v8AutoSmartDomains(list){
var counts={};var arr=Array.isArray(list)?list:bmList();
arr.forEach(function(b){var h='';try{h=hostOf(b.url).toLowerCase();}catch(e){}if(!h)return;counts[h]=(counts[h]||0)+1;});
return Object.keys(counts).sort(function(a,b){return counts[b]-counts[a];}).slice(0,6);
}
function v8OpenSmartFolder(rule){
var matches=bmList().filter(function(b){return v8BookmarkMatches(b,rule);});
var name=rule.name||((rule.type||'smart')+': '+rule.value);
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>'+esc(name)+'</strong><small>'+matches.length+' bookmark'+(matches.length===1?'':'s')+' match this smart folder</small></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-smf-openall"'+(matches.length?'':' disabled')+'>Open all in tabs</button></div></div></div>'+
'<div class="b-m-section"><div class="b-m-list" id="b-v8-smf-list"></div></div>';
openShellModal({eyebrow:'Bookmarks',title:name,sub:'Smart folder results update automatically as your bookmarks change.',wide:true,body:html,onMount:function(body){
var listEl=body.querySelector('#b-v8-smf-list');
function paint(){
if(!matches.length){listEl.innerHTML='<div class="b-m-empty">No bookmarks match yet. Add tags or bookmarks in the bookmark manager.</div>';return;}
listEl.innerHTML=matches.map(function(b,i){
var host='';try{host=hostOf(b.url);}catch(e){}
return '<div class="b-m-item"><span class="b-m-ic" style="--h:'+hueOf(host)+'">'+esc(((host||'?').charAt(0)||'?').toUpperCase())+'</span><div class="b-m-item-main"><strong>'+esc(b.title||b.url)+'</strong><small>'+esc(b.url)+(Array.isArray(b.tags)&&b.tags.length?' · '+esc(b.tags.join(', ')):'')+'</small></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" data-v8-smf-go="'+i+'">Open</button><button type="button" class="b-m-btn" data-v8-smf-newtab="'+i+'">New tab</button><button type="button" class="b-m-btn danger" data-v8-smf-rm="'+i+'">Remove</button></div></div>';
}).join('');
listEl.querySelectorAll('[data-v8-smf-go]').forEach(function(btn){btn.addEventListener('click',function(){var b=matches[parseInt(btn.getAttribute('data-v8-smf-go'),10)];if(!b)return;closeShellModal();if(looksUrl(b.url))navigateActive('/p/'+normalizeUrl(b.url));else navigateActive(b.url);});});
listEl.querySelectorAll('[data-v8-smf-newtab]').forEach(function(btn){btn.addEventListener('click',function(){var b=matches[parseInt(btn.getAttribute('data-v8-smf-newtab'),10)];if(!b)return;var path=looksUrl(b.url)?('/p/'+normalizeUrl(b.url)):b.url;newTab(path,true,{title:b.title||''});closeShellModal();});});
listEl.querySelectorAll('[data-v8-smf-rm]').forEach(function(btn){btn.addEventListener('click',function(){var b=matches[parseInt(btn.getAttribute('data-v8-smf-rm'),10)];if(!b)return;matches=matches.filter(function(x){return x.url!==b.url;});try{bmSave(bmList().filter(function(x){return x.url!==b.url;}));}catch(e){}paint();if(PX.toast)PX.toast('Bookmark removed');});});
}
var all=body.querySelector('#b-v8-smf-openall');if(all)all.addEventListener('click',function(){
if(!matches.length)return;var n=0;matches.slice(0,12).forEach(function(b){var path=looksUrl(b.url)?('/p/'+normalizeUrl(b.url)):b.url;try{newTab(path,false,{title:b.title||''});n++;}catch(e){}});
closeShellModal();v8T('Opened '+n+' bookmark'+(n===1?'':'s')+' in background tabs');
});
paint();
}});
}
async function v8EncryptBackup(data,password){
if(!window.crypto||!crypto.subtle)throw new Error('Encryption needs HTTPS or localhost');
var enc=new TextEncoder();
var salt=crypto.getRandomValues(new Uint8Array(16));
var iv=crypto.getRandomValues(new Uint8Array(12));
var key=await crypto.subtle.importKey('raw',enc.encode(String(password)),'PBKDF2',false,['deriveKey']);
var aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:150000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt']);
var plain=enc.encode(JSON.stringify(data));
var cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},aes,plain);
return {
app:'cynthia-browser',kind:'encrypted-backup',version:1,createdAt:new Date().toISOString(),
alg:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:150000,
salt:v8B64(salt),iv:v8B64(iv),ciphertext:v8B64(new Uint8Array(cipher))
};
}
async function v8DecryptBackup(fileObj,password){
if(!window.crypto||!crypto.subtle)throw new Error('Decryption needs HTTPS or localhost');
var enc=new TextEncoder();var dec=new TextDecoder();
var salt=v8Unb64(fileObj.salt),iv=v8Unb64(fileObj.iv),ct=v8Unb64(fileObj.ciphertext);
var key=await crypto.subtle.importKey('raw',enc.encode(String(password)),'PBKDF2',false,['deriveKey']);
var aes=await crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:Number(fileObj.iterations)||150000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['decrypt']);
var plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:iv},aes,ct);
return JSON.parse(dec.decode(plain));
}
function v8CollectBackup(){
var data={format:'cynthia-backup',version:1,exportedAt:new Date().toISOString(),origin:location.origin,local:{},session:{},cookies:''};
try{data.cookies=document.cookie||'';}catch(e){}
try{
for(var i=0;i<localStorage.length;i++){
var k=localStorage.key(i);if(!k)continue;
if(k.indexOf('px_')!==0)continue;
var v=localStorage.getItem(k);if(typeof v==='string')data.local[k]=v;
}
}catch(e){}
try{
for(var j=0;j<sessionStorage.length;j++){
var sk=sessionStorage.key(j);if(!sk)continue;
if(sk.indexOf('px_')!==0)continue;
var sv=sessionStorage.getItem(sk);if(typeof sv==='string')data.session[sk]=sv;
}
}catch(e){}
data.count=Object.keys(data.local).length+Object.keys(data.session).length;
return data;
}
function v8ApplyBackup(data){
if(!data||data.format!=='cynthia-backup'||!data.local||typeof data.local!=='object')throw new Error('Not a Cynthia Browser backup');
var n=0;
Object.keys(data.local).forEach(function(k){
if(!/^px_/.test(k))return;
try{localStorage.setItem(k,String(data.local[k]));n++;}catch(e){}
});
if(data.session&&typeof data.session==='object'){
Object.keys(data.session).forEach(function(k){if(!/^px_/.test(k))return;try{sessionStorage.setItem(k,String(data.session[k]));}catch(e){}});
}
if(data.cookies){
try{
String(data.cookies).split(';').forEach(function(pair){
var idx=pair.indexOf('=');if(idx<0)return;
var name=pair.slice(0,idx).trim();var val=pair.slice(idx+1);
if(name.indexOf('px_')!==0)return;
document.cookie=name+'='+val+';path=/;max-age=31536000;samesite=lax';
});
}catch(e){}
}
return n;
}
function openEncryptedBackupPanel(){
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Encrypted backup</strong><small>Exports every Cynthia Browser setting stored in this origin: tabs &amp; session, bookmarks, history, settings &amp; theme, proxy routes, highlights, notes, userscripts, site rules and more. Encrypted locally with AES-256-GCM using your password (PBKDF2, 150k iterations).</small></div></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Export</div><div class="b-m-inline"><input type="password" class="b-m-input" id="b-v8-bk-pass" placeholder="Backup password (min 6 characters)" autocomplete="new-password" style="max-width:280px"><button type="button" class="b-m-btn primary" id="b-v8-bk-export">Export encrypted backup</button></div><p class="b-m-note">Keep the password safe — the file cannot be restored without it.</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Import / restore</div><div class="b-m-inline"><button type="button" class="b-m-btn" id="b-v8-bk-import-btn">Choose backup file…</button><input type="file" id="b-v8-bk-file" accept=".json,.cynthia,application/json" hidden><span class="b-m-note" id="b-v8-bk-fname">No file selected</span></div><p class="b-m-note">Choose a backup file, enter its password above, then restore. Existing keys with the same name are overwritten and other keys are kept.</p></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-bk-restore" disabled>Restore from backup</button><button type="button" class="b-m-btn" id="b-v8-bk-reload" hidden>Reload browser now</button><span class="b-m-note" id="b-v8-bk-status">Ready</span></div>';
openShellModal({eyebrow:'Settings',title:'Encrypted backup',sub:'Password-protected export and restore of your whole browser.',wide:true,body:html,onMount:function(body){
var pass=body.querySelector('#b-v8-bk-pass'),status=body.querySelector('#b-v8-bk-status');
var exp=body.querySelector('#b-v8-bk-export'),fileInput=body.querySelector('#b-v8-bk-file');
var impBtn=body.querySelector('#b-v8-bk-import-btn'),restore=body.querySelector('#b-v8-bk-restore'),reload=body.querySelector('#b-v8-bk-reload');
var fname=body.querySelector('#b-v8-bk-fname');var picked=null;
exp.addEventListener('click',function(){
var p=String(pass.value||'');if(p.length<6){(body.querySelector('#b-v8-bk-pass').value='');v8T('Use a password of at least 6 characters',{error:true});return;}
status.textContent='Encrypting…';exp.disabled=true;
var data=v8CollectBackup();
v8EncryptBackup(data,p).then(function(obj){
var blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});
var d=new Date();var stamp=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
var ok=v8DownloadBlob('cynthia-backup-'+stamp+'.cynthia.json',blob);
status.textContent=ok?('Encrypted '+data.count+' items · downloaded'):'Download failed';
if(ok)v8T('Encrypted backup downloaded ('+data.count+' items)');
exp.disabled=false;
}).catch(function(err){status.textContent='Encryption failed';exp.disabled=false;v8T('Backup failed: '+(err&&err.message||err),{error:true});});
});
impBtn.addEventListener('click',function(){fileInput.click();});
fileInput.addEventListener('change',function(){
var f=fileInput.files&&fileInput.files[0];if(!f)return;picked=f;fname.textContent=f.name+' ('+Math.max(1,Math.round(f.size/1024))+' KB)';restore.disabled=false;status.textContent='File loaded — enter password and restore';
});
restore.addEventListener('click',function(){
if(!picked){v8T('Choose a backup file first',{error:true});return;}
var p=String(pass.value||'');if(!p){v8T('Enter the backup password',{error:true});return;}
status.textContent='Reading & decrypting…';restore.disabled=true;
var reader=new FileReader();
reader.onload=function(){
var obj=null;try{obj=JSON.parse(String(reader.result||''));}catch(e){status.textContent='Not a valid backup file';restore.disabled=false;v8T('Invalid backup file',{error:true});return;}
v8DecryptBackup(obj,p).then(function(data){
var n=v8ApplyBackup(data);
status.textContent='Restored '+n+' keys · reload to apply';
if(reload)reload.hidden=false;
v8T('Backup restored ('+n+' keys)');
}).catch(function(err){status.textContent='Decrypt failed — wrong password or corrupted file';restore.disabled=false;v8T('Restore failed: '+(err&&err.message||err),{error:true});});
};
reader.onerror=function(){status.textContent='Could not read file';restore.disabled=false;};
reader.readAsText(picked);
});
if(reload)reload.addEventListener('click',function(){location.reload();});
}});
}
function v8DigestSources(){
var tabs=(state.tabs||[]).filter(function(t){return t&&t.url&&!t.incognito&&targetUrl(t.url);});
var out=[];
tabs.forEach(function(t){
var src={id:t.id,title:tabTitle(t)||hostOf(t.url)||'Untitled',url:targetUrl(t.url),host:siteKeyForTab(t)||hostOf(t.url)||'',text:'',words:0};
var doc=null;try{if(!t.lazy)doc=t.iframe.contentDocument;}catch(e){}
if(doc&&doc.body){
var txt='';try{txt=String(doc.body.innerText||doc.body.textContent||'').replace(/\s+/g,' ').trim();}catch(e){}
if(txt){src.words=txt.split(/\s+/).length;src.text=txt.slice(0,2800);}
}
out.push(src);
});
out.sort(function(a,b){return (b.words||0)-(a.words||0);});
return out.slice(0,10);
}
function v8BuildDigestText(sources){
var chunks=[];var total=0;
sources.forEach(function(s,i){
var body=s.text||'(Tab is sleeping or has no readable text — title only.)';
if(total+body.length>11000)body=body.slice(0,Math.max(300,11000-total));
total+=body.length;
chunks.push('['+(i+1)+'] '+s.title+'\nURL: '+s.url+'\n'+body);
});
return chunks.join('\n\n---\n\n');
}
function v8DigestFallback(sources){
var bullets=sources.map(function(s){
var snip='';if(s.text){var cut=s.text.slice(0,220);var m=cut.match(/^[\s\S]*?[.!?](?:\s|$)/);var first=m?m[0]:cut;snip=first.slice(0,180);}
return '<li><strong>'+esc(s.title)+'</strong>'+(snip?' — '+esc(snip):'')+' <span class="b-m-note">('+s.words+' words)</span></li>';
}).join('');
return '<p class="b-m-note">Summary unavailable, so here is a local digest of your open tabs:</p><ul style="margin:6px 0;padding-left:18px;font-size:12px;line-height:1.65">'+bullets+'</ul>';
}
function openReadingDigestPanel(){
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Reading digest</strong><small>Summarizes up to 10 open website tabs into one daily briefing using the proxy summary endpoint. Sleeping tabs and internal pages contribute their title only.</small></div><div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-dg-run">Refresh digest</button><button type="button" class="b-m-btn" id="b-v8-dg-copy">Copy digest</button></div></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Briefing</div><div id="b-v8-dg-out" style="font-size:12px;line-height:1.65"><div class="b-m-empty">Building digest…</div></div></div>'+
'<div class="b-m-section"><div class="b-m-title">Sources</div><div class="b-m-list" id="b-v8-dg-src"></div></div>';
openShellModal({eyebrow:'Reading',title:'Reading digest',sub:'A briefing of everything you have open right now.',wide:true,body:html,onMount:function(body){
var outEl=body.querySelector('#b-v8-dg-out'),srcEl=body.querySelector('#b-v8-dg-src');
var runBtn=body.querySelector('#b-v8-dg-run'),copyBtn=body.querySelector('#b-v8-dg-copy');
var sources=[];var lastPlain='';
function paintSources(){
if(!sources.length){srcEl.innerHTML='<div class="b-m-empty">No website tabs are open. Open a few pages and refresh the digest.</div>';return;}
srcEl.innerHTML=sources.map(function(s,i){
return '<div class="b-v8-src"><span class="b-m-ic" style="--h:'+hueOf(s.host||'cynthia')+'">'+esc(((s.host||'✦').charAt(0)||'✦').toUpperCase())+'</span><div class="b-v8-src-main"><strong>'+esc(s.title)+'</strong><small>'+esc(s.host||'')+' · '+(s.words||0)+' words'+(s.words?'':' · title only')+'</small></div><button type="button" class="b-m-btn" data-v8-dg-switch="'+i+'">Switch tab</button></div>';
}).join('');
srcEl.querySelectorAll('[data-v8-dg-switch]').forEach(function(b){
b.addEventListener('click',function(){var s=sources[parseInt(b.getAttribute('data-v8-dg-switch'),10)];if(!s)return;var t=findTab(s.id);if(!t)return;if(t.lazy)loadLazy(t);setActive(t.id);closeShellModal();});
});
}
function setDigest(html,plain){
outEl.innerHTML=html;lastPlain=plain||'';
}
function run(){
sources=v8DigestSources();paintSources();
if(!sources.length){setDigest('<div class="b-m-empty">Nothing to summarize — open some website tabs first.</div>','');return;}
if(runBtn)runBtn.disabled=true;
outEl.innerHTML='<div class="b-m-empty">Reading '+sources.length+' tab'+(sources.length===1?'':'s')+' and building a digest…</div>';
var payload={action:'summarize',title:'Daily reading digest of '+sources.length+' open tabs',url:sources[0].url,text:v8BuildDigestText(sources)};
fetch('/api/summarize',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)})
.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.error)||('HTTP '+r.status));return j;});})
.then(function(d){
var summary=String(d.summary||d.answer||'').trim();
var bullets=Array.isArray(d.bullets)?d.bullets:[];
if(!summary&&!bullets.length)throw new Error('Empty summary response');
var html='';var plain='';
if(summary){html+='<p style="margin:0 0 8px">'+esc(summary).replace(/\n/g,'<br>')+'</p>';plain+=summary+'\n\n';}
if(bullets.length){html+='<ul style="margin:0 0 8px;padding-left:18px">'+bullets.map(function(b){return '<li style="margin-bottom:4px">'+esc(String(b))+'</li>';}).join('')+'</ul>';plain+=bullets.map(function(b){return '- '+b;}).join('\n')+'\n';}
html+='<p class="b-m-note" style="margin-top:8px">Digest based on '+sources.length+' open tab'+(sources.length===1?'':'s')+'.</p>';
html+='<div class="b-m-list" style="margin-top:10px">'+sources.map(function(s,i){return '<div class="b-v8-src"><div class="b-v8-src-main"><strong>'+(i+1)+'. '+esc(s.title)+'</strong><small>'+esc(s.host||'')+' · '+(s.words||0)+' words</small></div><button type="button" class="b-m-btn" data-v8-dg-switch2="'+i+'">Switch tab</button></div>';}).join('')+'</div>';
setDigest(html,plain+'Sources:\n'+sources.map(function(s){return '- '+s.title+' — '+s.url;}).join('\n'));
outEl.querySelectorAll('[data-v8-dg-switch2]').forEach(function(b){b.addEventListener('click',function(){var s=sources[parseInt(b.getAttribute('data-v8-dg-switch2'),10)];if(!s)return;var t=findTab(s.id);if(!t)return;if(t.lazy)loadLazy(t);setActive(t.id);closeShellModal();});});
if(runBtn)runBtn.disabled=false;
}).catch(function(err){
var localHtml=v8DigestFallback(sources);
setDigest(localHtml+ '<p class="b-m-note" style="margin-top:8px">('+esc(err&&err.message||String(err))+')</p>',outEl.innerText);
if(runBtn)runBtn.disabled=false;
});
}
if(runBtn)runBtn.addEventListener('click',run);
if(copyBtn)copyBtn.addEventListener('click',function(){if(!lastPlain){v8T('No digest to copy yet');return;}try{copyTextValue(lastPlain,'Digest copied');}catch(e){v8T('Could not copy digest',{error:true});}});
run();
}});
}
function v8HighlightList(scope){
try{
var all=v7Highlights();
if(scope==='current'){
var tab=activeTab();var u=tab?tab.url:'';
if(u)return all.filter(function(h){return h.url===u;});
}
return all;
}catch(e){return [];}
}
function v8HighlightMarkdown(scope){
var list=v8HighlightList(scope);var md='# Cynthia Browser highlights\n\n';
if(!list.length)return md+'_No highlights saved yet._\n';
var groups={};var order=[];
list.forEach(function(h){var u=h.url||'Saved highlights';if(!groups[u]){groups[u]=[];order.push(u);}groups[u].push(h);});
order.forEach(function(u){
var host='';try{host=hostOf(u);}catch(e){}
md+='## '+(host||'Saved highlights')+'\n';
if(u&&u!=='Saved highlights')md+='<'+u+'>\n\n';
groups[u].forEach(function(h){
md+='> '+String(h.text||'').replace(/\n/g,'\n> ')+'\n\n';
if(h.note)md+='**Note:** '+h.note+'\n\n';
});
md+='---\n\n';
});
return md;
}
function v8HighlightStudySheet(scope){
var list=v8HighlightList(scope);
var md='# Cynthia Browser study sheet\n\nGenerated '+new Date().toLocaleString()+'\n\n';
if(!list.length)return md+'_No highlights saved yet._\n';
list.forEach(function(h,i){
var host='';try{host=hostOf(h.url||'');}catch(e){}
md+='### Card '+(i+1)+(host?' · '+host:'')+'\n\n';
md+='**Quote / prompt**\n\n> '+String(h.text||'').replace(/\n/g,'\n> ')+'\n\n';
md+='**Key takeaway**\n\n'+(h.note?h.note:'_Add your own takeaway while reviewing._')+'\n\n';
md+='- [ ] Review this card\n\n';
});
md+='\n---\n\n**How to use:** open this file in any Markdown or notes app; each card gives you a quote and a space to recall the key point.\n';
return md;
}
function v8ExportHighlightsMarkdown(scope){
var md=v8HighlightMarkdown(scope);
var ok=v8DownloadBlob('cynthia-highlights.md',new Blob([md],{type:'text/markdown;charset=utf-8'}));
v8T(ok?'Highlights exported as Markdown':'Could not download Markdown',ok?{}:{error:true});
}
function v8ExportHighlightsStudy(scope){
var md=v8HighlightStudySheet(scope);
var ok=v8DownloadBlob('cynthia-study-sheet.md',new Blob([md],{type:'text/markdown;charset=utf-8'}));
v8T(ok?'Study sheet exported':'Could not download study sheet',ok?{}:{error:true});
}
function v8ExportHighlightsJson(scope){
var list=v8HighlightList(scope);
var payload={app:'cynthia-browser',kind:'highlights',exportedAt:new Date().toISOString(),count:list.length,highlights:list};
var ok=v8DownloadBlob('cynthia-highlights.json',new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
v8T(ok?'Highlights exported as JSON':'Could not download JSON',ok?{}:{error:true});
}
var V8_FOCUS_KEY='px_focus_schedule_v1';
var v8Focus={soundStarted:false,wasWindow:false,wasBlocked:false};
function v8FocusCfg(){
var c=bGet(V8_FOCUS_KEY,null);if(!c||typeof c!=='object')c={};
if(typeof c.enabled!=='boolean')c.enabled=false;
if(!Array.isArray(c.days))c.days=[1,2,3,4,5];
c.days=c.days.map(function(d){return Number(d);}).filter(function(d){return d>=0&&d<=6;});
if(typeof c.start!=='string')c.start='09:00';
if(typeof c.end!=='string')c.end='17:00';
if(typeof c.sites!=='string')c.sites='youtube.com\nreddit.com\nx.com\ntiktok.com';
if(typeof c.sound!=='boolean')c.sound=false;
if(typeof c.bypassUntil!=='number')c.bypassUntil=0;
return c;
}
function v8FocusSave(c){bSet(V8_FOCUS_KEY,c);}
function v8FocusMins(t){var p=String(t||'0:0').split(':');return (parseInt(p[0],10)||0)*60+(parseInt(p[1],10)||0);}
function v8FocusActive(now){
var c=v8FocusCfg();if(!c.enabled)return false;
if(c.bypassUntil&&Date.now()<c.bypassUntil)return false;
now=now||new Date();var day=now.getDay();
if(c.days.indexOf(day)<0)return false;
var cur=now.getHours()*60+now.getMinutes();var s=v8FocusMins(c.start),e=v8FocusMins(c.end);
if(s===e)return false;
if(s<e)return cur>=s&&cur<e;
return cur>=s||cur<e;
}
function v8FocusHostList(c){
return String(c.sites||'').split(/[\n,]+/).map(function(x){
x=String(x||'').trim().toLowerCase();if(!x)return '';
x=x.replace(/^[a-z]+:\/\//,'').replace(/\/.*$/,'').replace(/^www\./,'');
return x;
}).filter(Boolean);
}
function v8FocusHostBlocked(host,c){
host=String(host||'').toLowerCase().replace(/^www\./,'');if(!host)return false;
var list=v8FocusHostList(c);if(!list.length)return false;
for(var i=0;i<list.length;i++){
var pat=list[i];
if(pat==='*')return true;
if(pat.indexOf('*')>=0){
var rx=new RegExp('^'+pat.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&').replace(/\*/g,'.*')+'$');
if(rx.test(host))return true;
}else if(host===pat)return true;
else if(host.length>pat.length&&host.slice(-(pat.length+1))==='.'+pat)return true;
}
return false;
}
function v8FocusPauseMedia(tab){
if(!tab||!tab.iframe)return;
var doc=null;try{doc=tab.iframe.contentDocument;}catch(e){}
if(!doc)return;
try{Array.prototype.forEach.call(doc.querySelectorAll('audio,video'),function(m){try{m.pause();}catch(e){}});}catch(e){}
}
function v8FocusSoundStart(){
if(v8Focus.soundStarted)return;
var sc=null;try{sc=v7SoundCfg();}catch(e){}
if(!sc||sc.type==='off')return;
try{if(v7Sound&&v7Sound.type&&v7Sound.type!=='off')return;}catch(e){}
try{var ok=v7SoundStart(sc.type);if(ok)v8Focus.soundStarted=true;}catch(e){}
}
function v8FocusSoundStop(){
if(!v8Focus.soundStarted)return;
v8Focus.soundStarted=false;
try{v7SoundStop();}catch(e){}
}
function v8FocusCheck(){
var c=v8FocusCfg();var winActive=v8FocusActive();
if(winActive){
if(c.sound)v8FocusSoundStart();else v8FocusSoundStop();
}else{
if(v8Focus.wasWindow)v8FocusSoundStop();
}
v8Focus.wasWindow=winActive;
var tab=activeTab();var host=tab?siteKeyForTab(tab):'';
var blocked=!!(winActive&&host&&v8FocusHostBlocked(host,c));
var overlay=document.getElementById('b-v8-focus-overlay');
if(blocked){
if(!overlay){
overlay=document.createElement('div');overlay.id='b-v8-focus-overlay';overlay.className='b-v8-focus';
overlay.innerHTML='<div class="b-v8-focus-card"><div class="b-v8-focus-ico">◷</div><h3>Focus schedule active</h3><p id="b-v8-focus-msg"></p><div class="b-m-inline" style="justify-content:center"><button type="button" class="b-m-btn" id="b-v8-focus-manage">Manage schedule</button><button type="button" class="b-m-btn primary" id="b-v8-focus-off">Turn off schedule</button></div></div>';
document.body.appendChild(overlay);
var off=overlay.querySelector('#b-v8-focus-off');if(off)off.addEventListener('click',function(){var cc=v8FocusCfg();cc.enabled=false;v8FocusSave(cc);v8FocusCheck();v8T('Focus schedule turned off');});
var mg=overlay.querySelector('#b-v8-focus-manage');if(mg)mg.addEventListener('click',function(){openFocusSchedulePanel();});
}
var msg=overlay.querySelector('#b-v8-focus-msg');
if(msg)msg.innerHTML='<strong>'+esc(host)+'</strong> is blocked during your focus window ('+esc(c.start)+' – '+esc(c.end)+').'+(c.sound?' A focus soundscape is playing automatically.':'')+'<br>Stay on task — or manage the schedule if you need a break.';
overlay.classList.add('on');
if(!v8Focus.wasBlocked)v8FocusPauseMedia(tab);
}else{
if(overlay)overlay.classList.remove('on');
}
v8Focus.wasBlocked=blocked;
}
function openFocusSchedulePanel(){
var c=v8FocusCfg();var dayNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var daysHtml=dayNames.map(function(d,i){return '<label class="b-m-note" style="display:inline-flex;align-items:center;gap:4px;margin-right:8px"><input type="checkbox" data-v8-fs-day="'+i+'"'+(c.days.indexOf(i)>=0?' checked':'')+' style="accent-color:var(--accent)">'+d+'</label>';}).join('');
var active=v8FocusActive();
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Focus schedule</strong><small>Automatically block distracting sites during scheduled windows and optionally start your chosen focus soundscape. Blocked pages are covered by a focus screen and their audio is paused.</small></div><button type="button" class="b-m-toggle'+(c.enabled?' on':'')+'" id="b-v8-fs-enabled" title="Enable schedule"></button></div>'+
'<div class="b-m-inline" style="align-items:center"><span class="b-m-note">Schedule is '+(c.enabled?(active?'<strong style="color:var(--accent)">active now</strong>':'enabled'):'off')+'</span></div></div>'+
'<div class="b-m-section"><div class="b-m-title">When</div><div class="b-m-inline"><label class="b-m-note">Days</label><div>'+daysHtml+'</div></div>'+
'<div class="b-m-inline"><label class="b-m-note">From <input type="time" class="b-m-input" id="b-v8-fs-start" value="'+esc(c.start)+'" style="width:110px"></label><label class="b-m-note">To <input type="time" class="b-m-input" id="b-v8-fs-end" value="'+esc(c.end)+'" style="width:110px"></label></div>'+
'<p class="b-m-note">Times use your device clock. Windows crossing midnight (e.g. 22:00 to 06:00) work too.</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Blocked sites</div><textarea class="b-m-textarea" id="b-v8-fs-sites" placeholder="youtube.com&#10;reddit.com&#10;*.tiktok.com">'+esc(c.sites)+'</textarea><p class="b-m-note">One host per line or comma-separated. Wildcards like *.example.com are supported. Leave empty to block nothing.</p></div>'+
'<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Auto-start focus soundscape</strong><small>Starts the soundscape chosen in Focus soundscapes when the window begins, and stops it when the window ends.</small></div><button type="button" class="b-m-toggle'+(c.sound?' on':'')+'" id="b-v8-fs-sound"></button></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-fs-save">Save schedule</button><button type="button" class="b-m-btn" id="b-v8-fs-bypass">Bypass for 10 min</button><span class="b-m-note" id="b-v8-fs-status">'+(active?'Focus is active right now.':'')+'</span></div>';
openShellModal({eyebrow:'Focus',title:'Focus schedule',sub:'Scheduled site blocking with automatic focus soundscapes.',wide:true,body:html,onMount:function(body){
var enabled=body.querySelector('#b-v8-fs-enabled');
var sound=body.querySelector('#b-v8-fs-sound');
var status=body.querySelector('#b-v8-fs-status');
if(enabled)enabled.addEventListener('click',function(){enabled.classList.toggle('on');});
if(sound)sound.addEventListener('click',function(){sound.classList.toggle('on');});
function collect(){
var cc=v8FocusCfg();
cc.enabled=enabled?enabled.classList.contains('on'):cc.enabled;
cc.sound=sound?sound.classList.contains('on'):false;
cc.start=body.querySelector('#b-v8-fs-start').value||'09:00';
cc.end=body.querySelector('#b-v8-fs-end').value||'17:00';
var days=[];body.querySelectorAll('[data-v8-fs-day]').forEach(function(cb){if(cb.checked)days.push(Number(cb.getAttribute('data-v8-fs-day')));});
cc.days=days;
cc.sites=body.querySelector('#b-v8-fs-sites').value||'';
return cc;
}
var save=body.querySelector('#b-v8-fs-save');if(save)save.addEventListener('click',function(){
var cc=collect();cc.bypassUntil=0;v8FocusSave(cc);v8FocusCheck();
if(status)status.textContent='Saved · '+(v8FocusActive()?'active now':'not active right now');
v8T('Focus schedule saved');
});
var bypass=body.querySelector('#b-v8-fs-bypass');if(bypass)bypass.addEventListener('click',function(){
var cc=v8FocusCfg();cc.bypassUntil=Date.now()+10*60*1000;v8FocusSave(cc);v8FocusCheck();
if(status)status.textContent='Bypassed for 10 minutes';v8T('Focus bypassed for 10 minutes');
});
}});
}
function openSiteAppearancePanel(){
var tab=activeTab();var host=tab?siteKeyForTab(tab):'';
var apps=v8SiteApps();var cfg=(host&&apps[host]&&typeof apps[host]==='object')?apps[host]:{};
var curZoom=Math.round(clampZoom(Number(cfg.zoom)||1)*100);
var zoomPresets=[50,60,70,80,90,100,110,120,130,140,150,180,200];
var hostList=Object.keys(apps).filter(function(h){var v=apps[h];return v&&(Number(v.zoom)||v.css);});
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Per-site zoom &amp; custom CSS</strong><small>'+(host?'Site: '+esc(host)+' — ':'Open a website tab to edit its settings. ')+'Zoom and CSS are remembered for each domain and applied automatically when pages load. Zoom changes with Ctrl +/− also save for the current site.</small></div></div></div>';
if(host){
html+='<div class="b-m-section"><div class="b-m-title">'+esc(host)+'</div>'+
'<div class="b-m-inline"><label class="b-m-note">Default zoom</label><select class="b-m-select" id="b-v8-sa-zoom" style="width:110px">'+zoomPresets.map(function(z){return '<option value="'+z+'"'+(z===curZoom?' selected':'')+'>'+z+'%</option>';}).join('')+'</select><span class="b-m-note">Current tab: '+Math.round((tab.zoom||1)*100)+'%</span></div>'+
'<div class="b-m-section"><div class="b-m-title">Custom CSS for this site</div><textarea class="b-m-textarea" id="b-v8-sa-css" placeholder="\nbody { background: #000 !important; }\nheader { display: none !important; }">'+esc(cfg.css||'')+'</textarea></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-sa-save">Save &amp; apply</button><button type="button" class="b-m-btn" id="b-v8-sa-remove">Remove site settings</button></div></div>';
}
html+='<div class="b-m-section"><div class="b-m-title">Configured sites · '+hostList.length+'</div><div class="b-m-list" id="b-v8-sa-list">';
if(!hostList.length)html+='<div class="b-m-empty">No per-site appearance settings yet.</div>';
hostList.forEach(function(h){
var v=apps[h]||{};
html+='<div class="b-m-row"><div class="b-m-row-tx"><strong>'+esc(h)+'</strong><small>'+(Number(v.zoom)?Math.round(Number(v.zoom)*100)+'% zoom':'default zoom')+(v.css?' · custom CSS ('+String(v.css).length+' chars)':'')+'</small></div><button type="button" class="b-m-btn danger" data-v8-sa-del="'+esc(h)+'">Remove</button></div>';
});
html+='</div></div>';
openShellModal({eyebrow:'Appearance',title:'Per-site zoom & CSS',sub:'Remember zoom per website and inject your own CSS.',wide:true,body:html,onMount:function(body){
var save=body.querySelector('#b-v8-sa-save');
if(save)save.addEventListener('click',function(){
if(!host)return;
var z=Number(body.querySelector('#b-v8-sa-zoom').value)||100;
var css=body.querySelector('#b-v8-sa-css').value||'';
var map=v8SiteApps();var cur=map[host]&&typeof map[host]==='object'?map[host]:{};
var zz=clampZoom(z/100);
if(Math.abs(zz-1)<0.01)delete cur.zoom;else cur.zoom=zz;
cur.css=css;
if(cur.zoom||cur.css)map[host]=cur;else delete map[host];
v8SaveSiteApps(map);
if(tab){tab.zoom=zz;try{applyZoom(tab);}catch(e){}try{paintMenuZoom();}catch(e){}try{v8ApplySiteApp(tab,activeDoc());}catch(e){}}
v8T('Saved per-site settings for '+host);
});
var rem=body.querySelector('#b-v8-sa-remove');
if(rem)rem.addEventListener('click',function(){
if(!host)return;var map=v8SiteApps();delete map[host];v8SaveSiteApps(map);
if(tab){tab.zoom=1;try{applyZoom(tab);}catch(e){}try{paintMenuZoom();}catch(e){}try{v8ApplySiteApp(tab,activeDoc());}catch(e){}}
v8T('Removed site settings for '+host);
});
body.querySelectorAll('[data-v8-sa-del]').forEach(function(b){
b.addEventListener('click',function(){
var h=b.getAttribute('data-v8-sa-del');var map=v8SiteApps();delete map[h];v8SaveSiteApps(map);
if(h===host&&tab){tab.zoom=1;try{applyZoom(tab);}catch(e){}try{v8ApplySiteApp(tab,activeDoc());}catch(e){}}
closeShellModal();setTimeout(openSiteAppearancePanel,30);
});
});
}});
}
var v8DeferredInstall=null;
try{
window.addEventListener('beforeinstallprompt',function(e){try{e.preventDefault();}catch(err){}v8DeferredInstall=e;});
}catch(e){}
function v8CacheShell(){
if(!('caches' in window))return Promise.resolve(0);
var urls=['/','/library','/tools','/manifest.webmanifest','/icon.svg'];
return caches.keys().then(function(keys){
var shell=null;for(var i=0;i<keys.length;i++){if(keys[i].indexOf('proxy-shell-')===0){shell=keys[i];break;}}
return caches.open(shell||'proxy-shell-v21');
}).then(function(cache){
return Promise.all(urls.map(function(u){
return fetch(u,{cache:'reload'}).then(function(r){if(r&&r.ok)return cache.put(u,r.clone());}).catch(function(){});
})).then(function(){return urls.length;});
});
}
function openPwaPanel(){
var standalone=false;try{standalone=window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){}
var online=navigator.onLine!==false;
var sw='unknown';try{sw=navigator.serviceWorker?(navigator.serviceWorker.controller?'active':'registered'):'unsupported';}catch(e){}
var html='<div class="b-m-section"><div class="b-m-row"><div class="b-m-row-tx"><strong>Cynthia Browser app</strong><small>Install the browser shell as an app and keep the shell, library and saved offline articles available without a connection.</small></div><span class="b-v8-pill '+(standalone?'t-awake':'')+'">'+(standalone?'installed':'browser tab')+'</span></div>'+
'<div class="b-m-row"><div class="b-m-row-tx"><strong>Status</strong><small>Connection: '+(online?'online':'offline')+' · Service worker: '+esc(sw)+' · Offline snapshots: '+(function(){try{return PX.offlineMeta().length;}catch(e){return 0;}})()+'</small></div></div>'+
'<div class="b-m-inline"><button type="button" class="b-m-btn primary" id="b-v8-pwa-install"'+(standalone||!v8DeferredInstall?' disabled':'')+'>Install app</button><button type="button" class="b-m-btn" id="b-v8-pwa-cache">Cache app shell offline</button><button type="button" class="b-m-btn" id="b-v8-pwa-save">Save current page offline</button></div>'+
'<p class="b-m-note" id="b-v8-pwa-note">'+(standalone?'This app is already installed on this device.':(v8DeferredInstall?'Your browser is ready to install Cynthia Browser. Click Install app.':'The browser has not offered an install prompt yet. In Chrome/Edge use the address bar install icon or menu > Install Cynthia Browser / Add to Home Screen.'))+'</p></div>'+
'<div class="b-m-section"><div class="b-m-title">Offline tips</div><p class="b-m-note">• Cached shell pages (home, library, tools, new tab) load even when the network is down.<br>• Save an article from the Reading list or the button above to read it offline.<br>• Proxied websites still need a connection; if a tab fails while offline, reconnect and reload it.</p></div>';
openShellModal({eyebrow:'Browser',title:'Install app & offline',sub:'PWA install prompt and offline shell management.',wide:true,body:html,onMount:function(body){
var note=body.querySelector('#b-v8-pwa-note');
var inst=body.querySelector('#b-v8-pwa-install');
if(inst)inst.addEventListener('click',function(){
if(!v8DeferredInstall)return;var dp=v8DeferredInstall;inst.disabled=true;dp.prompt();
dp.userChoice.then(function(choice){v8DeferredInstall=null;if(choice&&choice.outcome==='accepted'){v8T('Cynthia Browser installed');if(note)note.textContent='Installed! Look for Cynthia Browser in your dock or home screen.';}else if(note)note.textContent='Install dismissed — you can install any time from the browser menu.';}).catch(function(){inst.disabled=false;});
});
var cache=body.querySelector('#b-v8-pwa-cache');
if(cache)cache.addEventListener('click',function(){
cache.disabled=true;if(note)note.textContent='Caching app shell for offline use…';
v8CacheShell().then(function(n){if(note)note.textContent='Cached '+n+' shell files for offline use.';cache.disabled=false;v8T('App shell cached for offline');}).catch(function(err){if(note)note.textContent='Offline cache failed: '+(err&&err.message||err);cache.disabled=false;});
});
var save=body.querySelector('#b-v8-pwa-save');
if(save)save.addEventListener('click',function(){
var tab=activeTab();var target=tab?targetUrl(tab.url):'';
if(!target||!window.PX||!PX.saveOffline){v8T('Open a website page to save it offline',{error:true});return;}
save.disabled=true;if(note)note.textContent='Saving page offline…';
PX.saveOffline(target,tabTitle(tab)).then(function(){if(note)note.textContent='Page saved offline.';if(save)save.disabled=false;v8T('Page saved offline');}).catch(function(err){if(note)note.textContent='Could not save offline: '+(err&&err.message||err);if(save)save.disabled=false;});
});
}});
}
function v8OnFrameLoad(tab,doc){
if(!tab||!doc)return;
var host=siteKeyForTab(tab)||'internal';
try{if(v8Zap.active&&(v8Zap.tabId!==tab.id||v8Zap.doc!==doc))v8ZapStop();}catch(e){}
try{v8ApplySiteApp(tab,doc);}catch(e){}
try{v8ApplyZapRules(doc,host);}catch(e){}
try{v8ApplyAudioTab(tab);}catch(e){}
try{
if(!doc.__v8AudioBind&&doc.addEventListener){
doc.__v8AudioBind=true;
doc.addEventListener('play',function(e){try{var el=e.target;if(el&&(el.tagName==='AUDIO'||el.tagName==='VIDEO'))v8ApplyAudioTab(tab);}catch(err){}},true);
}
}catch(e){}
try{v8FocusCheck();}catch(e){}
try{
var cfg=v7SmartCfg();
if(cfg&&cfg.enabled&&cfg.autoSwitch){
var title=(doc.title||'');
if(/could not|couldn.t load|couldn't load|proxy error|upstream|unreachable|bad gateway/i.test(title)){
var best=cfg.route?v7RouteById(cfg.route):null;
if(best&&String(best.base).replace(/\/$/,'')!==location.origin){
var now=Date.now();var last=0;try{last=Number(sessionStorage.getItem('px_v8_failover_at')||0);}catch(e){}
if(now-last>45000){
try{sessionStorage.setItem('px_v8_failover_at',String(now));}catch(e){}
v8T('Route trouble — auto-failing over to '+best.name,{duration:3000});
var target=String(best.base).replace(/\/$/,'')+(tab.url&&tab.url.charAt(0)==='/'?tab.url:'/');
setTimeout(function(){try{location.href=target;}catch(e){}},1200);
}
}
}
}
}catch(e){}
}
function v8Boot(){
try{
window.addEventListener('offline',function(){v8T('You are offline — cached shell pages and saved offline articles still work',{duration:3200});});
window.addEventListener('online',function(){v8T('Back online');});
document.addEventListener('click',function(){setTimeout(function(){try{v8FocusCheck();}catch(e){}},80);},true);
setInterval(function(){try{v8FocusCheck();}catch(e){}},15000);
setTimeout(function(){try{v8FocusCheck();}catch(e){}},1000);
if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
window.__v8={
openRouteSpeedTestPanel:openRouteSpeedTestPanel,
openRouteHealthPanel:openRouteHealthPanel,
openAudioMixerPanel:openAudioMixerPanel,
openZapperPanel:openZapperPanel,
v8StartZapper:v8StartZapper,
openEncryptedBackupPanel:openEncryptedBackupPanel,
openReadingDigestPanel:openReadingDigestPanel,
openFocusSchedulePanel:openFocusSchedulePanel,
openSiteAppearancePanel:openSiteAppearancePanel,
openPwaPanel:openPwaPanel,
openFindAllPanel:typeof openFindAllPanel==='function'?openFindAllPanel:null,
v8EncryptBackup:v8EncryptBackup,
v8DecryptBackup:v8DecryptBackup,
v8CollectBackup:v8CollectBackup,
v8ApplyBackup:v8ApplyBackup,
v8HighlightMarkdown:v8HighlightMarkdown,
v8HighlightStudySheet:v8HighlightStudySheet,
v8FocusCheck:v8FocusCheck,
v8FocusActive:v8FocusActive,
v8ToggleTabHibernate:v8ToggleTabHibernate,
v8ApplySiteApp:v8ApplySiteApp,
v8ZapRules:v8ZapRules,
v8SmartFolders:v8SmartFolders,
v8SmartFolderCount:v8SmartFolderCount,
v8OpenSmartFolder:v8OpenSmartFolder,
v8DigestSources:v8DigestSources,
v8SpeedHist:v8SpeedHist,
v8HealthAll:v8HealthAll,
v8ApplyAudioTab:v8ApplyAudioTab,
translateActivePage:translateActivePage,
restoreTranslation:restoreTranslation,
v8FocusCfg:v8FocusCfg,
v8FocusSave:v8FocusSave,
v7SaveHighlights:v7SaveHighlights,
openBookmarksManager:openBookmarksManager
};
}
(state.tabs||[]).forEach(function(t){
if(!t||t.lazy||!t.iframe)return;
try{var d=t.iframe.contentDocument;if(d&&d.body)v8OnFrameLoad(t,d);}catch(e){}
});
}catch(e){}
}
loadClosed();loadLists();
var saved=null;
try{var raw=localStorage.getItem(STORE);if(raw){var d=JSON.parse(raw);if(d&&Array.isArray(d.tabs))saved=d;}}catch(e){}
var restoreLaunch=bGet('px_startup_restore_v1',false);
if(saved&&saved.tabs.length){
var list=saved.tabs.slice(0,20);
var activeIdx=Math.max(0,Math.min(list.length-1,parseInt(saved.active,10)||0));
var chosen=null;
for(var i=0;i<list.length;i++){
var item=list[i]||{};var up=safePath(item.url);
var isActive=i===activeIdx;
var tb=newTab(up,false,{title:item.title||'',pinned:!!item.pinned,zoom:item.zoom,lazy:!!up&&!isActive,group:item.group||'',newTabView:!up});
if(isActive)chosen=tb;
}
booting=false;
state.home=restoreLaunch?!!saved.home:true;
if(!chosen)chosen=state.tabs[0];
if(chosen){state.active=chosen.id;ensureJarForActive(chosen);}
paintPanes();renderTabs();paintChrome(true);
try{if(typeof cFitLanding==='function')setTimeout(cFitLanding,30);}catch(e){}
}else{
booting=false;
state.tabs=[];state.active=null;state.home=true;
paintPanes();renderTabs();paintChrome(true);
try{if(typeof cFitLanding==='function')setTimeout(cFitLanding,30);}catch(e){}
}
try{
var sp=new URLSearchParams(location.search);var su=trim(sp.get('url')||'');var st=trim(sp.get('text')||'');var stitle=trim(sp.get('title')||'');
if(su||st){
var sharedRaw=firstUrl(su)||firstUrl(st)||su||st;
if(sharedRaw){
history.replaceState(null,'','/');
var sharedPath=looksUrl(sharedRaw)?('/p/'+normalizeUrl(sharedRaw)):searchPath(sharedRaw,getEngine());
if(state.tabs.length===1&&!state.tabs[0].url&&!state.tabs[0].incognito)loadUrl(state.tabs[0],sharedPath);
else newTab(sharedPath,true,{title:stitle});
}
}
}catch(e){}
try{applyShellBg();}catch(e){}
try{applyThemeSchedule();}catch(e){}
try{syncEngineSelects();}catch(e){}
try{applyCustomHeadersCookie();}catch(e){}
try{renderDashboard();}catch(e){}
try{renderBookmarksBar();}catch(e){}
try{updateNotifDot();}catch(e){}
try{setSidebar(localStorage.getItem('px_sidebar_open_v1')==='1');}catch(e){}
try{if(typeof v7Boot==='function')v7Boot();}catch(e){}
window.addEventListener('focus',refreshBookmarksBarOnFocus);
document.addEventListener('px-notify',updateNotifDot);
window.addEventListener('pagehide',function(){saveNow();restoreNormalJarOnExit();});
window.addEventListener('beforeunload',function(){saveNow();restoreNormalJarOnExit();});
})();