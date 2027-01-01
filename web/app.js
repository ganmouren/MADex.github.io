'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const main = $('#main'), editor = $('#editor'), confirmBox = $('#confirm');
const staticSite=window.MAD_STATIC===true;
const readOnly=true;
if (readOnly) $('#actions').hidden=true;
const titles = {works:'作品库', authors:'作者名录', orgs:'组织', events:'MAD 比赛'};
const icons = {
  plus:'M12 5V19 M5 12H19', close:'M6 6L18 18 M6 18L18 6', edit:'M4 16L16 4Q17 3 18 4L20 6Q21 7 20 8L8 20L3 21Z M14 6L18 10',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  list:'M4 6H5 M4 12H5 M4 18H5 M9 6H20 M9 12H20 M9 18H20',
  search:'M17.5 10.5a7 7 0 1 1-14 0a7 7 0 1 1 14 0ZM16 16L21 21',
  up:'M6 18 18 6 M6 6H18V18', right:'M5 12H19 M13 6L19 12L13 18', back:'M20 12H4 M10 6L4 12L10 18',
  data:'M4 6C4 1 20 1 20 6V18C20 23 4 23 4 18Z M4 6C4 11 20 11 20 6 M4 12C4 17 20 17 20 12',
  down:'M12 3V15 M7 10L12 15L17 10 M4 15V20H20V15', upload:'M12 15V3 M7 8L12 3L17 8 M4 15V20H20V15',
  merge:'M5 20V16Q5 12 12 12Q19 12 19 16V20 M12 12V3 M7 8L12 3L17 8',
  film:'M3 4H21V20H3Z M7 4V20 M17 4V20 M3 9H7 M3 15H7 M17 9H21 M17 15H21',
  folder:'M3 7V5H10L12 8H21V19H3Z M3 11H21', arrow:'M6 9L12 15L18 9',
  user:'M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0ZM4 20C4 12 20 12 20 20',
  sort:'M8 20V4L4 8M16 4V20L20 16', link:'M9 15L15 9 M11 7L14 4C19 -1 25 6 20 10L17 13 M13 17L10 20C5 25 -1 18 4 14L7 11'
};
function icon(name, size=18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
function esc(value='') {
  return String(value ?? '').replace(/[&<>"']/g, key => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[key]));
}
const norm = s => String(s || '').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const uniq = list => [...new Set(list.filter(Boolean))];
const zh = new Intl.Collator('zh-CN-u-co-pinyin', {numeric:true,sensitivity:'base'});
const initials='ABCDEFGHJKLMNOPQRSTWXYZ';
const initialsFloor=Array.from('阿八嚓咑妸发旮哈讥咔垃妈拏噢妑七呥仨他屲夕丫帀');
const letterOrder='ABCDEFGHIJKLMNOPQRSTUVWXYZ#';
function sortKey(a) {
  const key=norm(a.sortName||a.name).normalize('NFD').replace(/\p{M}/gu,'').replace(/^[\s\p{P}\p{S}]+/u,'');
  const first=Array.from(key)[0]||'';
  if (/^[a-z]$/.test(first)) return first.toUpperCase();
  if (/\p{Script=Han}/u.test(first)) {
    const i=initialsFloor.findLastIndex(floor=>zh.compare(first,floor)>=0);
    return initials[Math.max(i,0)];
  }
  return '#';
}
function compareAuthors(a,b) {
  const head=letterOrder.indexOf(sortKey(a))-letterOrder.indexOf(sortKey(b));
  return head||zh.compare(a.sortName||a.name,b.sortName||b.name)||zh.compare(a.name,b.name);
}
// Source priority is independent of resolution. Never promote a repost just
// because it has an HD thumbnail. Only use an upload's own verified cover.
function sourceRank(link,role){
  if(role==='作者投稿'||role==='作者长版'){
    const site=platform(link);
    return site==='哔哩哔哩'?0:site==='YouTube'?1:2;
  }
  if(role==='原稿暂不可用')return 5;
  return role==='转载'?4:3;
}
function imageSources(src,format,links=[],roles={},covers={}){
  if(format==='avatar'){
    if(!src)return [];
    if(/\.hdslb\.com\/bfs\/face\//i.test(src))return uniq([src.split('@')[0]+'@192w_192h_1c.webp',src]);
    return [src];
  }
  const youtubeId=x=>String(x).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/)|ytimg\.com\/vi(?:_webp)?\/)([-\w]{11})/i)?.[1];
  const directBili=x=>/^https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\//i.test(x);
  const uploads=links.filter(l=>safe(l));
  const candidates=[];
  function add(image,link){
    const rank=Math.max(1,sourceRank(link,roles[link]));
    const push=(url,quality)=>candidates.push({url,rank,quality});
    const yt=youtubeId(link)||youtubeId(image);
    if(yt){
      const prefix='https://i.ytimg.com/vi/'+yt+'/';
      push(prefix+'maxresdefault.jpg',1280);
      push(prefix+'sddefault.jpg',640);
      push(prefix+'hqdefault.jpg',480);
    }
    if(!image)return;
    if(/\.hdslb\.com\/bfs\//i.test(image))push(image.split('@')[0],1280);
    if(/\.nimg\.jp\/thumbnails\/\d+\/[\d.]+(?:\.L)?$/.test(image))push(image.replace(/\.L$/,'')+'.L',640);
    const width=Number(image.match(/@(\d+)w/)?.[1]);
    push(image,width||(/\.nimg\.jp|\.ytimg\.com/.test(image)?320:800));
  }
  let assigned=false;
  for(const link of uploads){
    const image=covers[link]?safe(covers[link],true):'';
    if(image&&image===src)assigned=true;
    if(image||youtubeId(link))add(image,link);
  }
  if(src&&!assigned){
    const id=youtubeId(src),sm=src.match(/\.nimg\.jp\/thumbnails\/(\d+)\//)?.[1];
    const host=new URL(src,location.href).hostname;
    const matches=uploads.filter(l=>id?youtubeId(l)===id:sm?l.match(/(?:sm|nm|so)(\d+)/)?.[1]===sm:
      host.endsWith('.hdslb.com')?directBili(l):new URL(l).hostname===host);
    // A CDN URL alone cannot distinguish two uploads on the same platform.
    if(!id||!matches.length)add(src,matches.length===1?matches[0]:'');
  }
  return uniq(candidates.sort((a,b)=>a.rank-b.rank||b.quality-a.quality).map(c=>c.url));
}

function photo(src,format,links=[],roles={},covers={}){
  const [preferred,...fallback]=imageSources(src,format,links,roles,covers);
  if(!preferred)return '';
  return `<img src="${esc(preferred)}" ${fallback.length?`data-alt-src="${esc(JSON.stringify(fallback))}"`:''} loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="">`;
}
function nextImage(img){
  const remaining=JSON.parse(img.dataset.altSrc||'[]');
  const url=remaining.shift();
  if(!url){img.remove();return;}
  img.dataset.altSrc=JSON.stringify(remaining);
  img.src=url;
}
document.addEventListener('load',e=>{
  const node=e.target;
  if(node instanceof HTMLImageElement&&node.closest('.cover')&&node.naturalWidth<=160&&node.dataset.altSrc&&node.dataset.altSrc!=='[]')nextImage(node);
},true);
function avatar(a) {
  const src=safe(a.avatar,true);
  return `<span class="avatar" aria-hidden="true">${esc(Array.from(a.name)[0])}${src?photo(src,'avatar'):''}</span>`;
}
const sorted = list => uniq(list).sort(zh.compare);
// Static exports include a real HTML entry point for each public route.
// Keep fragments for the local editor and for ZIP previews opened via file://.
const pathsOn=readOnly&&location.protocol!=='file:';
const siteRoot=staticSite?new URL('.',document.currentScript.src).pathname:'/';
const sectionPath=(...parts)=>siteRoot+parts.filter(Boolean).map(encodeURIComponent).join('/');
const linkFor=(section,id='')=>{
  if(!pathsOn)return '#'+section+(id?'/'+encodeURIComponent(id):'');
  return section==='works'?siteRoot:sectionPath(section,id);
};
const toAuthor=name=>{
  const a=findAuthor(name);
  return pathsOn&&a?linkFor('authors',a.id):'#author/'+encodeURIComponent(name);
};
const authorPath=(a,category)=>toAuthor(a.name)+(category?(pathsOn?'?type=':'/')+category:'');
const directoryPath=(section,letter)=>{
  const path=linkFor(section);
  if(!pathsOn)return path+(letter?'/'+encodeURIComponent(letter):'');
  const params=new URLSearchParams();
  if(section==='orgs'){
    const region=new URLSearchParams(location.search).get('region');
    if(region&&teams.some(o=>o.region&&regionSlug(o.region)===region))params.set('region',region);
  }
  if(letter)params.set('letter',letter);
  return path+(params.size?'?'+params:'');
};
const toEvent=(name,tab='')=>{
  const slug=db.editions?.[name]?.slug;
  return pathsOn&&slug?sectionPath('events',slug,name.slice(-4),tab):'#event/'+encodeURIComponent(name)+(tab?'/'+tab:'');
};
function routeParts(){
  if(pathsOn&&window.MAD_BOOKMARK){
    const parts=window.MAD_BOOKMARK.split('/');
    delete window.MAD_BOOKMARK;
    return parts;
  }
  if(!pathsOn||/^#(?:works|authors?|events?|orgs?)(?:\/|$)/.test(location.hash))return location.hash.slice(1).split('/');
  const [kind,id='',extra='',tab='']=location.pathname.slice(siteRoot.length).replace(/(?:^|\/)index\.html$/,'').split('/');
  const search=new URLSearchParams(location.search);
  let decoded=id;
  try{decoded=decodeURIComponent(id)}catch{}
  if(kind==='events'&&id){
    if(id==='bilibili'&&readOnly){
      const target=coHosted['bilibili MAD 创作大赛 '+extra];
      if(target&&db.editions[target]?.cohost)return ['event',encodeURIComponent(target),...(tab?[tab]:[])];
    }
    const names=Object.keys(db.editions||{}).filter(n=>db.editions[n].slug===id).sort().reverse();
    const name=extra?names.find(n=>n.endsWith(' '+extra)):names[0];
    return ['event',encodeURIComponent(name||'未知赛事'),...(tab?[tab]:[])];
  }
  if(kind==='authors'&&id){
    const a=authorById.get(db.authorRedirects?.[decoded]||decoded);
    const requested=extra||search.get('type');
    const category=Object.hasOwn(workTypes,requested)?requested:'';
    if(a||id.length>1)return ['author',a?encodeURIComponent(a.name):id,...(category?[category]:[])];
  }
  if(kind==='orgs'&&db.orgRedirects?.[decoded])return ['org',db.orgRedirects[decoded]];
  if(kind==='orgs'&&teams.some(o=>o.id===decoded))return ['org',id];
  return [kind||'works',id||search.get('letter')||''];
}
function canonicalPage(initial,requestedType){
  if(!pathsOn||page==='events'&&detail)return;
  let dest;
  if(subject)dest=authorPath(subject,Object.hasOwn(workTypes,requestedType)?requestedType:'');
  else if(page==='orgs'&&detail){
    const org=teams.find(o=>norm(o.id)===norm(detail))||teams.find(o=>o.abbr&&norm(o.abbr)===norm(detail));
    dest=org?toOrg(org.id):linkFor('orgs');
  }else if(page==='authors'&&detail)return;
  else if(page==='events'||page==='works')dest=linkFor(page)+location.search;
  else dest=directoryPath(page,initial);
  if(location.pathname+location.search+location.hash!==dest)history.replaceState(null,'',dest);
}
if(pathsOn) {
  if(staticSite){
    // History navigation changes document.baseURI. Resolve ordinary links once.
    for(const el of document.querySelectorAll('link[href],.top a:not([data-page])'))el.href=el.href;
    for(const el of document.querySelectorAll('.top img[src]'))el.src=el.src;
  }
  document.querySelectorAll('.top a[data-page],.top a[href^="#"]').forEach(a=>{
    const target=a.dataset.page||a.hash.slice(1);
    a.dataset.page=target;
    a.href=linkFor(target);
  });
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    const a=e.target.closest('a[href]');
    if(!a||a.target||a.origin!==location.origin||a.hasAttribute('download')||!a.pathname.startsWith(siteRoot))return;
    const path=a.pathname.slice(siteRoot.length);
    if(path&&!/^(?:events|authors|orgs|works)(?:\/|$)/.test(path))return;
    e.preventDefault();
    if(location.href!==a.href)history.pushState(null,'',a.href);
    onNavigate();
  });
  window.addEventListener('popstate',onNavigate);
}else{
  // The local files still work when opened without a web server.
  document.querySelectorAll('.top a[data-page]').forEach(a=>a.href='#'+a.dataset.page);
  if(staticSite)for(const key of ['about','resources']){
    const link=document.querySelector('.top a[href$="/'+key+'"]');
    if(link)link.href=new URL(key+'.html',document.currentScript.src).href;
  }
}

function safe(value, asset=false) {
  if (!value) return '';
  try {
    if (asset && staticSite && !/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^[\\/]{2}/.test(value)) return value;
    const u = asset ? new URL(value, location.href) : new URL(value);
    return ['https:','http:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
}
const domains = {'bilibili.com':'哔哩哔哩','b23.tv':'哔哩哔哩','nicovideo.jp':'Niconico','nico.ms':'Niconico',
  'youtube.com':'YouTube','youtu.be':'YouTube','acfun.cn':'AcFun','vimeo.com':'Vimeo','twitter.com':'X','x.com':'X',
  'douyin.com':'抖音','amvnews.ru':'AMVNews','akross.ru':'AKROSS','animemusicvideos.org':'AMV.org',
  'madproducer.com':'MAD Producer','madproducer.cn':'MAD Producer','mirai-mad.com':'黄金祭','tiktok.com':'TikTok','note.com':'note','twipla.jp':'TwiPla','hakoniwa-creatorsring.hateblo.jp':'官网'};
function platform(link) {
  const url=safe(link);
  if (!url) return '';
  const host = new URL(url).hostname.replace(/^www\./,'');
  return domains[Object.keys(domains).find(d=>host===d || host.endsWith('.'+d))] || host;
}
function linksHTML(list,roles={},titles={},labels=new Map()) {
  const counts = new Map();
  return uniq(list).filter(link=>safe(link)).map(link=>{
    const name = platform(link);
    const role=roles[link]||'';
    const duplicate=list.filter(l=>platform(l)===name).length>1;
    const label=labels.get(link)||(role&&(duplicate||role==='转载'||role==='作者长版'||role==='主办方发布'||role==='合作投稿')?name+' · '+role:name);
    const n=(counts.get(label)||0)+1;
    counts.set(label,n);
    return `<a class="out" href="${esc(safe(link))}" rel="noopener noreferrer" target="_blank" title="${esc(titles[link]||link)}">${esc(label)}${n>1?' '+n:''}${icon('up',13)}</a>`;
  }).join('');
}
function repostNote(link,title){
  const part=new URL(link).searchParams.get('p');
  const version=/补档|補檔|再うｐ/i.test(title)?'补档':
    /中文字幕|日语中字|中字版/.test(title)?'中字版':
    /修复版|修復版/.test(title)?'修复版':
    /高清版|高画質版/.test(title)?'高清版':'';
  return [version,/^[1-9]\d*$/.test(part)?'P'+part:''].filter(Boolean).join(' · ');
}
function workLinksHTML(w,uploads){
  const {linkRoles:roles={},linkTitles:titles={}}=w;
  const reposts=uploads.filter(l=>roles[l]==='转载');
  if(!reposts.length)return linksHTML(uploads,roles,titles);
  const originals=uploads.filter(l=>roles[l]!=='转载');
  const labels=new Map(),singles=new Map();
  for(const link of reposts){
    const site=platform(link);
    if(!new URL(link).searchParams.has('p'))singles.set(site,(singles.get(site)||0)+1);
  }
  for(const link of reposts){
    let note=w.repostLabels?.[link]||repostNote(link,titles[link]||'');
    // The platform and version already distinguish a sole standalone upload.
    if(singles.get(platform(link))===1&&!new URL(link).searchParams.has('p')){
      note=note.split(' · ')[0];
    }
    const kind=note.startsWith('单作转载')?note:['转载',note].filter(Boolean).join(' · ');
    labels.set(link,platform(link)+' · '+kind);
  }
  // Where the platform and version coincide, use the upload title to tell copies apart.
  const names=[...labels.values()];
  for(const [link,name] of labels){
    if(names.indexOf(name)===names.lastIndexOf(name)||!titles[link])continue;
    const title=titles[link].replace(/^(?:【[^】]+】|\[[^\]]+\])\s*/,'').trim();
    if(title)labels.set(link,name+' · '+(title.length>18?title.slice(0,18)+'…':title));
  }
  // Keep a direct Bilibili upload visible ahead of a compilation.
  const priority=l=>platform(l)!=='哔哩哔哩'?2:new URL(l).searchParams.has('p')?1:0;
  reposts.sort((a,b)=>priority(a)-priority(b));
  const render=list=>linksHTML(list,roles,titles,labels);
  if(reposts.length<3)return render([...originals,...reposts]);
  return render([...originals,reposts[0]])+
    `<details class="more-reposts"><summary>其他转载 · ${reposts.length-1}</summary><div>${render(reposts.slice(1))}</div></details>`;
}
let db={authors:[],works:[]}, authorById, authorByName, eventWorks, authorWorks, creditsByWork, countries;
let series=[],teams=[],affiliations=new Map(),groupedWorks=new Map(),medalEditions=new Set();
const orgsFor=a=>affiliations.get(a.id)||[];
let page='works', detail='', subject=null, timer, layout='grid';
try { if(localStorage.getItem('mad-layout')==='list') layout='list'; } catch { /* Storage can be disabled for local previews. */ }
let filters={}, limit=36;
// A delayed, non-interactive preview. It never takes focus or intercepts a click.
function coverHover(){
  const mouse=matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let active=null,timer=0,box=null;
  function hide(){
    clearTimeout(timer);
    box?.remove();box=null;active=null;
  }
  function reveal(card){
    if(card!==active||!card.isConnected||!card.matches(':hover')||document.querySelector('dialog[open]'))return hide();
    const img=card.querySelector('img');
    if(!img)return;
    if(!img.complete){
      img.addEventListener('load',()=>{if(active===card&&!box)reveal(card)},{once:true});
      return;
    }
    if(!img.naturalWidth||img.naturalWidth<110)return;
    const figure=document.createElement('div'),pic=new Image();
    figure.className='art-hover';figure.setAttribute('aria-hidden','true');
    pic.alt='';pic.referrerPolicy='no-referrer';
    const ratio=img.naturalWidth/img.naturalHeight;
    const w=Math.floor(Math.min(innerWidth*.91,innerHeight*.89*ratio));
    if(w<=img.getBoundingClientRect().width*1.02)return;
    const h=Math.round(w/ratio);
    Object.assign(figure.style,{width:w+'px',height:h+'px',left:Math.round((innerWidth-w)/2)+'px',top:Math.round((innerHeight-h)/2)+'px'});
    pic.src=img.currentSrc||img.src;
    figure.appendChild(pic);document.body.appendChild(figure);box=figure;
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||!mouse.matches||e.buttons)return;
    const card=e.target.closest('.work:not(.no-upload) .cover:not(.vacant-cover)');
    if(!card||card===active)return;
    hide();active=card;timer=setTimeout(()=>reveal(card),520);
  });
  document.addEventListener('pointerout',e=>{
    if(active&&(!e.relatedTarget||!active.contains(e.relatedTarget)))hide();
  });
  for(const name of ['scroll','pointerdown','resize','blur','pagehide','keydown','hashchange','popstate'])window.addEventListener(name,hide,true);
  document.addEventListener('visibilitychange',hide);
  new MutationObserver(()=>{if(active&&!active.isConnected)hide()}).observe(main,{childList:true,subtree:true});
}
coverHover();
// Store only confirmed catalogue queries in this browser. Management fields are excluded.
function recentSearches(){
  const isQuery=el=>el instanceof HTMLInputElement&&el.id==='q'&&el.type==='search'&&!!el.closest('main .search');
  let el,panel,key,idx=-1;
  function values(){
    try{
      const rows=JSON.parse(localStorage.getItem(key)||'[]');
      return Array.isArray(rows)?rows.filter(x=>typeof x==='string'&&x.length<=100).slice(0,8):[];
    }catch{return []}
  }
  function write(rows){
    try{if(rows.length)localStorage.setItem(key,JSON.stringify(rows.slice(0,8)));else localStorage.removeItem(key)}catch{}
  }
  function remember(){
    const q=el?.value.trim().replace(/\s+/g,' ');
    if(q&&q.length<=100)write([q,...values().filter(v=>v.toLowerCase()!==q.toLowerCase())]);
  }
  function close(){
    panel?.remove();panel=null;idx=-1;
    el?.setAttribute('aria-expanded','false');el?.removeAttribute('aria-activedescendant');
  }
  function choose(q){
    el.value=q;el.dispatchEvent(new Event('input',{bubbles:true}));remember();el.focus();close();
  }
  function open(){
    close();
    if(!el||!el.isConnected||document.activeElement!==el||el.value.trim())return;
    const rows=values();if(!rows.length)return;
    const rect=el.closest('.search').getBoundingClientRect();
    panel=document.createElement('section');panel.className='search-recent';panel.id='search-recent';
    const up=innerHeight-rect.bottom<205&&rect.top>innerHeight-rect.bottom;
    Object.assign(panel.style,{width:rect.width+'px',left:rect.left+'px',maxHeight:Math.max(75,(up?rect.top:innerHeight-rect.bottom)-18)+'px',[up?'bottom':'top']:((up?innerHeight-rect.top:rect.bottom)+6)+'px'});
    panel.innerHTML='<header>最近搜索<button type="button" data-clear>清空</button></header><div id="query-suggestions" role="listbox" aria-label="最近搜索">'+rows.map((q,i)=>'<div id="query-hist-'+i+'" role="option" aria-selected="false"><button type="button" data-use="'+i+'">'+icon('search',15)+'<span>'+esc(q)+'</span></button><button type="button" aria-label="删除这条搜索记录" data-remove="'+i+'">'+icon('close',15)+'</button></div>').join('')+'</div>';
    panel.addEventListener('pointerdown',ev=>ev.preventDefault());
    panel.onclick=ev=>{
      const b=ev.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-use'))return choose(rows[Number(b.dataset.use)]);
      write(b.hasAttribute('data-clear')?[]:rows.filter((v,i)=>i!==Number(b.dataset.remove)));open();
    };
    document.body.appendChild(panel);el.setAttribute('aria-expanded','true');
  }
  document.addEventListener('focusin',ev=>{
    if(!isQuery(ev.target))return;
    el=ev.target;key='madex-recent-1-'+(detail&&page!=='events'?'works':page);
    el.setAttribute('role','combobox');el.setAttribute('aria-autocomplete','list');el.setAttribute('aria-controls','query-suggestions');open();
  });
  document.addEventListener('pointerdown',ev=>{if(el&&!panel?.contains(ev.target)&&ev.target!==el){if(document.activeElement===el)remember();close()}},true);
  document.addEventListener('click',ev=>{if(el&&ev.target===el&&!panel)open()});
  document.addEventListener('input',ev=>{if(ev.target===el)open()});
  document.addEventListener('focusout',ev=>{if(ev.target===el){remember();close()}});
  document.addEventListener('keydown',ev=>{
    if(!el||ev.target!==el||ev.isComposing||ev.keyCode===229)return;
    if(ev.key==='Enter'){
      if(panel&&idx>=0)choose(values()[idx]);else{remember();close()}ev.preventDefault();return;
    }
    if(ev.key==='Escape'&&panel){close();ev.preventDefault();ev.stopImmediatePropagation();return}
    if(!['ArrowDown','ArrowUp'].includes(ev.key)||el.value)return;
    if(!panel)open();if(!panel)return;
    const opts=[...panel.querySelectorAll('[role=option]')];
    ev.preventDefault();
    idx=idx===-1?(ev.key==='ArrowDown'?0:opts.length-1):(idx+(ev.key==='ArrowDown'?1:-1)+opts.length)%opts.length;
    opts.forEach((x,i)=>x.setAttribute('aria-selected',String(i===idx)));
    el.setAttribute('aria-activedescendant',opts[idx].id);opts[idx].scrollIntoView({block:'nearest'});
  },true);
  window.addEventListener('resize',close);
  window.addEventListener('scroll',ev=>{if(panel&&!panel.contains(ev.target))close()},true);
  window.addEventListener('pagehide',()=>{if(document.activeElement===el)remember();close()});
  new MutationObserver(()=>{if(el&&!el.isConnected){close();el=null}}).observe(main,{childList:true,subtree:true});
}
recentSearches();
function secondaryTitles(w){
  // Normalize only for comparison. Display the selected upload title verbatim.
  const normalize=s=>String(s||'').normalize('NFKC')
    .replace(/^(?:补档|補檔|中文字幕)\s*/,'')
    .replace(/【[^】]*(?:AMV|MAD)[^】]*】/ig,'')
    .replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase();
  const main=normalize(w.title);
  const distinct=t=>normalize(t)&&normalize(t)!==main;
  const chinese=t=>distinct(t)&&/\p{Script=Han}/u.test(normalize(t))&&!/[ぁ-んァ-ヺ]/.test(t)&&!/^第[一二三四五六七八九十百零\d]+位/.test(t);
  const authorRoles=['作者投稿','作者长版','合作投稿'];
  const author=[],single=[],parts=[];
  for(const link of w.links||[]){
    const role=w.linkRoles?.[link], title=w.linkTitles?.[link];
    if(!title||platform(link)!=='哔哩哔哩')continue;
    if(authorRoles.includes(role))author.push(title);
    else if(role==='转载'){
      const isPart=new URL(link).searchParams.has('p');
      (isPart?parts:single).push(title);
    }
  }
  const source=w.translationSource;
  const fromAuthor=source&&authorRoles.includes(w.linkRoles?.[source]);
  const preferred=fromAuthor&&w.subtitle?w.subtitle:author.find(chinese);
  // A reviewed translation can disambiguate uploads titled only with a rank or a comment.
  const reviewed=source&&w.linkRoles?.[source]==='转载'&&w.subtitle===w.linkTitles?.[source];
  const repost=reviewed?w.subtitle:single.find(chinese);
  const fallback=distinct(w.subtitle)?w.subtitle:parts.find(t=>chinese(t)&&!/^\[日\]/.test(t));
  const selected=preferred||repost||fallback;
  return selected?[selected]:[];
}
// Both organisers published a single jury result in these editions.
// Preserve the source records for management and combine them in the reading view.
const coHosted={'bilibili MAD 创作大赛 2023':'风华回战 2023','bilibili MAD 创作大赛 2024':'风华回战 2024'};
function coHostedView(input){
  if(!readOnly||!input.editions)return input;
  const editions={...input.editions},merged={};
  for(const [old,primary] of Object.entries(coHosted)){
    const main=editions[primary],partner=editions[old];
    if(!main||!partner)continue;
    const year=primary.slice(-4);
    const sources=key=>{
      const seen=new Set();
      return [...(main[key]||[]),...(partner[key]||[])].filter(link=>{
        const url=link.url?.replace(/\/$/,'');
        if(!url||seen.has(url))return false;
        seen.add(url);return true;
      }).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
    };
    const ed={...main,announcements:sources('announcements'),collections:sources('collections'),cohost:old,
      subtitle:(year==='2023'?'第四届':'第五届')+' · 与 bilibili MAD 创作大赛联办',
      description:[main.description,'两项活动采用同一套评审和主要奖项，作品与成绩在此合并展示。'].filter(Boolean).join('')};
    if(/^有独立投稿或分 P 的作品/.test(ed.scope||''))ed.scope='';
    editions[primary]=ed;merged[old]=primary;delete editions[old];
  }
  const works=input.works.map(w=>{
    if(!w.events.some(k=>merged[k]))return w;
    const results={...w.results},screenings={...w.screenings};
    for(const key of w.events){
      const name=merged[key];if(!name)continue;
      const result={...results[key],...results[name]};
      for(const field of ['awards','nominations']){
        const all=uniq([...(results[name]?.[field]||[]),...(results[key]?.[field]||[])]);
        if(all.length)result[field]=all;
      }
      results[name]=result;delete results[key];
      if(screenings[key]&&!screenings[name])screenings[name]=screenings[key];
      delete screenings[key];
    }
    return {...w,events:uniq(w.events.map(k=>merged[k]||k)),results,screenings};
  });
  return {...input,works,editions};
}
function indexLibrary(data) {
  authorRows=null;
  data=coHostedView(data);
  if (!Array.isArray(data?.authors) || !Array.isArray(data?.works)) throw new Error('作品库格式有误');
  series=data.works.filter(w=>w.kind==='team');
  db={...data,works:data.works.filter(w=>w.kind!=='team')};
  teams=[...(data.organizations||[])].sort((a,b)=>compareAuthors(orgOrder(a),orgOrder(b)));
  affiliations=new Map(db.authors.map(a=>[a.id,teams.filter(o=>o.members.includes(a.id)&&o.relations?.[a.id]?.role!=='参与合作')]));
  groupedWorks=new Map(data.works.map(w=>[w.id,teams.filter(o=>o.works.includes(w.id))]));
  authorById=new Map(db.authors.map(a=>[a.id,a]));
  authorByName=new Map();
  for (const a of db.authors) for (const name of [a.name,...a.aliases]) authorByName.set(norm(name),a);
  windIndex=new Map();
  for(const r of data.editions?.[windEdition]?.pending||[]){
    for(const id of new Set(r.credits.map(n=>findAuthor(n)?.id).filter(Boolean))){
      if(!windIndex.has(id))windIndex.set(id,[]);
      windIndex.get(id).push(r);
    }
  }
  eventWorks=new Map();
  authorWorks=new Map(db.authors.map(a=>[a.id,[]]));
  creditsByWork=new Map();
  medalEditions=new Set(Object.entries(data.editions||{}).filter(([,ed])=>ed.pending?.some(x=>prizeTier(x.result||{}))).map(([name])=>name));
  for (const w of data.works) {
    for(const [title,r] of Object.entries(w.results||{}))if(prizeTier(r))medalEditions.add(title);
    const people=new Map();
    for (const id of w.authors) {
      const author=authorById.get(id);
      if (author) people.set(norm(author.name),author);
    }
    for (const name of w.credits||[]) {
      const a=findAuthor(name)||{name,aliases:[]};
      if (norm(a.name)) people.set(norm(a.name),a);
    }
    const credits=[...people.values()];
    creditsByWork.set(w.id,credits);
    if(w.kind==='team') continue;
    for (const person of credits) authorWorks.get(person.id)?.push(w);
    for (const event of w.events) {
      if (!eventWorks.has(event)) eventWorks.set(event,[]);
      eventWorks.get(event).push(w);
    }
  }
  countries=sorted(db.authors.map(a=>a.country));
}

function button(action,label,symbol='',cls='',id='') {
  if(readOnly && !['more','grid','list','clear','retry'].includes(action)) return '';
  return `<button type="button" class="${cls}" data-action="${action}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${symbol?icon(symbol):''}<span>${esc(label)}</span></button>`;
}
function options(values,selected='') {
  return values.map(item=>{
    const [v,name] = Array.isArray(item) ? item : [item,item];
    return `<option value="${esc(v)}" ${selected===v?'selected':''}>${esc(name)}</option>`;
  }).join('');
}
function select(key,label,values) {
  return `<label class="select">${key==='sort'?icon('sort',16):''}<select aria-label="${label}" data-filter="${key}">${options(key==='sort'?values:[['',label],...values],filters[key])}</select>${icon('arrow',15)}</label>`;
}
function statsLine(labels) {
  return `<div class="numbers">${labels.map(([value,label])=>`<span><b>${value.toLocaleString('zh-CN')}</b>${label}</span>`).join('')}</div>`;
}
function workCounts(works) {
  return [[works.length,'部作品'],[uniq(works.flatMap(w=>creditsByWork.get(w.id).map(a=>norm(a.name)))).length,'位作者'],[uniq(works.flatMap(w=>w.events)).length,'场比赛']];
}
function findAuthor(name) {
  return authorByName.get(norm(name));
}
const toOrg=id=>pathsOn?linkFor('orgs',id):linkFor('org',id);
const orgLabel=o=>o.abbr||o.name;

const profileArt={
  '90623254':'https://anime.bang-dream.com/mygo/wordpress/wp-content/uploads/2023/05/23114232/anime_MyGO_hedder_0623.jpg'
};
const stockCovers=new Set([
 'cb1c3ef50e22b6096fde67febe863494caefebad','cd52d4ac1d336c940cc4958120170f7928d9e606',
 '9ccc0447aebf0656809b339b41aa5b3705f27c47','f49642b3683a08e3190f29d5a095386451f8952c',
 '44873d3568bdcb3d850d234e02a19602972450f1','70ce28bcbcb4b7d0b4f644b6f082d63a702653c1','PbkbCjh7cV'
]);
function originalBanner(raw){
  const link=safe(raw,true);
  if(!link||(/hdslb\.com\//i.test(link)&&stockCovers.has(link.split('/').pop().split('.')[0])))return '';
  return link;
}
function blankBanner(){
  return '<span class="org-banner atlas-banner" aria-hidden="true"><i></i></span>';
}
function profileBanner(entry){
  if(!entry)return '';
  const banner=profileArt[entry.id]||originalBanner(entry.cover)||originalBanner(entry.fallbackCover);
  if(!banner)return blankBanner();
  const other=originalBanner(entry.fallbackCover);
  if(entry.id==='90623254')return `<div class="org-banner mygo-pass" aria-hidden="true">
    <div class="ticket-art">
      <svg class="ticket-orbit" viewBox="0 0 460 265" preserveAspectRatio="xMinYMid slice" fill="none">
        <path d="M-26 200L190 -5H302L47 267H-26" fill="#0f4776"/>
        <path d="M-26 202L193 -8M36 272L305 -10M316 -12L56 272" stroke="#50a9d2" stroke-width="1.6"/>
        <g transform="rotate(-18 170 130)" stroke="#9bdcf4" opacity=".65"><ellipse cx="170" cy="130" rx="181" ry="54"/><ellipse cx="170" cy="130" rx="216" ry="76" stroke-dasharray="2 7" stroke-width="2"/></g>
        <path d="M253 21Q250 48 217 54Q250 55 254 86Q259 56 285 52Q256 47 253 21" fill="#d5f3ff"/>
        <path d="M293 62Q291 74 278 76Q291 79 293 90Q295 78 309 76Q295 75 293 62M304 174L309 191L326 195L309 199L304 215L300 199L283 195L300 191Z" fill="#f8bbcd"/>
        <path d="M18 258L121 155M0 252L107 145" stroke="#c6ebff" stroke-width="2"/>
      </svg>
      <span class="ticket-type">MyGO<span>!!!!!</span></span>
      <span class="ticket-bars"><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <div class="band-print"><img class="band-photo" src="${esc(banner)}" alt="" referrerpolicy="no-referrer" fetchpriority="high"></div>
  </div>`;
  const rest=uniq([other,...(entry.coverAlternates||[]).map(originalBanner)]).filter(x=>x&&x!==banner);
  return `<img class="org-banner" src="${esc(banner)}" data-backup="${esc(rest[0]||'')}" data-more-art="${esc(JSON.stringify(rest.slice(1)))}" alt="" referrerpolicy="no-referrer" fetchpriority="high">`;
}
const spelling={emc:'Rishi Zu',savs:'Xidian Shaini Shipin Zu',pldj:'Penglai Dianji',trmad:'Tianran MAD Zu'};
const orgOrder=o=>({name:orgLabel(o),sortName:spelling[o.id]||orgLabel(o)});
const orgTag=o=>`<a class="org-pill" href="${esc(toOrg(o.id))}">${esc(orgLabel(o))}${icon('right',12)}</a>`;
const windEdition='风华回战 2026';
let windIndex=new Map();
const windGaps=a=>windIndex.get(a.id)||[];
function windPeople(w){
  return w.placeholder?w.credits.map(findAuthor).filter(Boolean):(creditsByWork.get(w.id)||[]).filter(a=>a.id);
}
function windGroups(w){
  return [...new Set(windPeople(w).flatMap(orgsFor))];
}
function windTags(w,title){
  if(title!==windEdition)return '';
  const groups=windGroups(w);
  if(!groups.length)return '';
  if(windPeople(w).length>1)return '';
  return `<span class="wind-orgs">${groups.map(orgTag).join('')}</span>`;
}
function fieldsForAuthor(a) {
  const related=orgsFor(a);
  const gaps=Object.entries(db.editions||{}).flatMap(([name,ed])=>(ed.pending||[]).filter(row=>
     name!==windEdition&&!/不收录|未单独收录|不是完整|为练习|手书/.test(row.note||'')&&row.credits?.some(n=>findAuthor(n)?.id===a.id)
   ).map(row=>({name,title:row.title})));
  const holders=gaps.length?`<details class="author-gaps"><summary>比赛名单中还有 ${gaps.length} 条作品待补</summary><div>${gaps.map(g=>`<a href="${esc(toEvent(g.name))}">${esc(g.name)} · ${esc(g.title||'作品名待核实')}</a>`).join('')}</div></details>`:'';
  const altNames=Object.values(a.accountLabels||{}).filter(v=>v.startsWith('小号 · ')).map(v=>v.slice(5));
  const aliases=a.aliases.filter(v=>!altNames.includes(v));
  const badges=related.length?`<div class="profile-group"><span class="keylabel">所属组织</span>${related.map(orgTag).join('')}</div>`:'';
  return `<div class="profile-info">
    ${badges}
    ${aliases.length?`<div class="profile-alias"><span class="keylabel">别名</span>${aliases.map(n=>esc(n)).join('、')}</div>`:''}
    <div class="profile-links">${a.country?`<span>${esc(a.country)}</span>`:''}${linksHTML(a.profiles,a.accountLabels)}${authorGap(a,true)}</div>${hostedEvents("author",a.id)}${holders}
  </div>`;
}
const workTypes={amv:'AMV',still:'静止画',collab:'合作'};
function kindOf(w){
  if (w.kind==='collab'||w.kind==='team'||new Set(w.authors||[]).size>1||/(?:^|[^A-Za-z])MEP(?![A-Za-z])|合作MAD/i.test(w.title||''))return 'collab';
  if(w.kind==='unknown')return 'unknown';
  if (w.mixed)return 'still';
  if (Object.hasOwn(workTypes,w.kind))return w.kind;
  return w.authors.length>1 || (w.credits||[]).length>0 || /MEP/i.test(w.title)?'collab':'still';
}
function inCategory(w,category){
  return !category||kindOf(w)===category||!!w.mixed&&(category==='amv'||category==='still');
}
function categoryTabs(works) {
  if(page!=='works'&&!subject)return '';
  const entries=[['','全部'],...(subject?[['amv','AMV'],['still','静止画MAD'],['collab','参与合作']]:Object.entries(workTypes))];
  const totals=Object.fromEntries(Object.keys(workTypes).map(k=>[k,works.filter(w=>inCategory(w,k)).length]));
  return `<div class="org-tabs author-types work-types${subject?' personal-tabs':''}" role="group" aria-label="作品类型">${entries.map(([value,label])=>{
     const count=value?totals[value]:works.length+(subject?windGaps(subject).length:0);
     return `<button type="button" data-category="${value}" aria-pressed="${(filters.category||'')===value}">${label}<b>${count}</b></button>`;
  }).join('')}</div>`;
}
function memberIds(o){
  return o.members.filter(id=>o.relations?.[id]?.role!=='参与合作');
}
function orgCard(o) {
  return `<a class="entry org-entry" href="${esc(toOrg(o.id))}">
       ${avatar(o)}<div><strong>${esc(orgLabel(o))}</strong>${o.region?`<span class="org-location">${esc(o.region)}</span>`:''}${o.abbr&&o.abbr!==o.name?`<span class="abbr">${esc(o.name)}</span>`:''}
       <small>${esc(o.summary)}</small>${memberIds(o).length||o.works.length?`<div class="org-note">${[memberIds(o).length?memberIds(o).length+' 位成员':'',o.works.length?o.works.length+' 部组织作品':''].filter(Boolean).join('　')}</div>`:''}</div>${icon('right',17)}</a>`;
}
function renderOrg(detail) {
  const org=detail&&(teams.find(o=>norm(o.id)===norm(detail))||teams.find(o=>o.abbr&&norm(o.abbr)===norm(detail)));
  const teamLink='https://madproducer.cn/org';
  const anchor=(url,txt)=>safe(url)?`<a class="out" href="${esc(safe(url))}" target="_blank" rel="noopener noreferrer">${esc(txt)}${icon('up',14)}</a>`:'';
  if(!org) {
    document.title='组织 · MAD 图鉴';
    const regions=uniq(teams.map(o=>o.region).filter(Boolean)).sort((a,b)=>Number(b==='中国大陆')-Number(a==='中国大陆')||zh.compare(a,b));
    const regionParam=new URLSearchParams(location.search).get('region')||'';
    main.innerHTML=`<section class="hero"><div class="title"><h1>组织</h1></div>
      <div class="bio">${anchor(teamLink,'麦德工坊 · MAD 组织')}</div></section>
      <section class="tools"><label class="search">${icon('search',20)}
      <input id="q" type="search" autocomplete="off" placeholder="搜索组织名称或简称" aria-label="搜索组织名称或简称"><kbd>/</kbd></label>
      <label class="select"><select aria-label="全部地区" id="org-region">${options([['','全部地区'],...regions.map(r=>[regionSlug(r),r])],regionParam)}</select>${icon('arrow',15)}</label></section>
      <section id="teams" aria-label="组织名录"></section>`;
    function findTeams(){
      filters.q=$('#q').value;
      const area=$('#org-region').value;
      const found=teams.filter(o=>(!area||area===regionSlug(o.region))&&matches(o.name,o.id,o.abbr,o.summary,o.region||'',...o.aliases));
      $('#teams').innerHTML=found.length?directory(found,{label:orgOrder,render:orgCard,unit:'个组织',className:'org-list'}):
        '<p class="hint">没有找到符合条件的组织。</p>';
    }
    $('#org-region').onchange=ev=>{
      if(pathsOn){
        const target=new URL(location.href);target.searchParams.delete('letter');
        if(ev.target.value)target.searchParams.set('region',ev.target.value);else target.searchParams.delete('region');
        history.replaceState(null,'',target);
      }
      findTeams();
    };
    $('#q').oninput=findTeams;findTeams();return;
  }
  const people=memberIds(org).map(id=>authorById.get(id)).filter(Boolean).sort(compareAuthors);
  const worklist=[...db.works,...series].filter(w=>org.works.includes(w.id)).sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
  const members=new Set(people.map(a=>a.id));
  const catalogue=db.works.filter(w=>w.authors.some(id=>members.has(id))&&!org.works.includes(w.id)).sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
  document.title=orgLabel(org)+' · MAD 图鉴';
  const banner=profileBanner(org);
  const profile=uniq(org.profiles.map(u=>u.replace(/\/$/,''))).map((link,i)=>anchor(link,org.id==='tbmt'?'荆棘鸟_Official':platform(link))).join('');
  const ref=org.id!=='tbmt'&&org.source&&!org.profiles.includes(org.source)?anchor(org.source,org.id==='hakoniwa'?'活动介绍':'组织资料'):'';
  const tabs=[['group','组织作品',worklist],['people','成员',people],['edits','成员作品',catalogue]].filter(t=>t[2].length);
  main.innerHTML=`<section class="hero detail group-header with-banner">${banner}<a class="crumb" href="${linkFor('orgs')}">${icon('back',16)}组织</a>
    <div class="title">${avatar(org)}<h1>${esc(orgLabel(org))}</h1></div>
    <p>${esc([(org.name!==orgLabel(org)?org.name:''),org.summary].filter(Boolean).join(' · '))}</p>
    <div class="bio">${org.region?`<span class="region-tag">${esc(org.region)}</span>`:''}${profile}${ref}</div>${hostedEvents("org",org.id)}</section>
    ${tabs.length?`<div class="org-tabs" role="group" aria-label="组织内容">${tabs.map(([id,name,items])=>`<button type="button" data-tab="${id}">${name}<b>${items.length}</b></button>`).join('')}</div>
    <div id="org-content"></div>`:''}`;
  if (!tabs.length)return;
  const setTab=id=>{
    $$('.org-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===id)));
    const items=tabs.find(t=>t[0]===id)[2];
    $('#org-content').innerHTML=id==='people'?directory(people.map(a=>({author:a,name:a.name,count:authorWorks.get(a.id).length}))):
      `<div class="works grid">${items.map(card).join('')}</div>`;
  };
  $$('.org-tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
  setTab(tabs[0][0]);
}

// The year is part of a contest's identity. Links without a year open its latest edition.
function contestLabel(label) {
  const clean=String(label||'').normalize('NFKC').trim().replace(/\s+/g,' ');
  const suffix=clean.match(/^(.+?)[\s·—-]*((?:19|20)\d{2})年?$/);
  const prefix=!suffix&&clean.match(/^((?:19|20)\d{2})年?[\s·—-]*(.+)$/);
  let name=(suffix?.[1]||prefix?.[2]||clean).trim();
  if(/^mad\s*max$/i.test(name))name='MADMAX';
  return {name,year:suffix?.[2]||prefix?.[1]||'',key:compactContest(name)};
}
const compactContest=s=>norm(s).replace(/[\s_·—-]+/g,'');
const contestDate=s=>esc((s||'').replaceAll('-','.'));
function period(d){
  if(!d.start&&!d.end)return '';
  const dates=[d.start,d.end&&d.end!==d.start?d.end.slice(d.end.slice(0,4)===d.start?.slice(0,4)?5:0):''].filter(Boolean);
  return `<small class="date-range">${esc(d.periodLabel||'赛期')}　${dates.map(contestDate).join(' – ')}</small>`;
}
function contestMaterials(group,ed,tab){
  const external=item=>{
    const link=safe(item.url);
    if(!link)return '';
    const date=item.date?`<time datetime="${esc(item.date)}">${contestDate(item.date)}</time>`:'';
    return `<a class="event-source" target="_blank" rel="noopener noreferrer" href="${esc(link)}"><span>${esc(item.label)}</span>${date}${icon('up',15)}</a>`;
  };
  const section=(label,items,cls)=>items.length?`<section class="resource-set ${cls}"><h2>${esc(label)}</h2><div>${items.map(external).join('')}</div></section>`:'';
  if(tab==='announcements'){
    const noticeOrder=label=>{
      if(/结果|成绩|获奖|颁奖|結果|受賞|评选结果|順位|榜单|揭晓|発表.*賞|winners|results|palmarès/i.test(label))return 6;
      if(/入围|提名|入選|候选|名单|阵容|組合|对阵|选手|shortlist|finalists/i.test(label))return 4;
      if(/投票|展映|播出|放送|公映|观影|发布日程|放映|作品公开|playlist|release/i.test(label))return 5;
      if(/延期|变更|更正|修正|调整|补充|延长|通知|答疑/i.test(label))return 3;
      if(/预告|先导|宣传片|宣傳片|宣传视频|\bcm\b|\bpv\b|trailer/i.test(label))return 1;
      if(/征稿|公告|报名|章程|规则|招募|参赛|募集|告知|rules|entry|registration/i.test(label))return 2;
      return 8;
    };
    const list=[...(ed.announcements||[])];
    const isNotice=a=>!!a.date||noticeOrder(a.label)<8;
    const notices=list.filter(isNotice).sort((a,b)=>noticeOrder(a.label)-noticeOrder(b.label)||(a.date||'9999').localeCompare(b.date||'9999'));
    return section('比赛公告',notices,'announcements')+section('赛事资料',list.filter(a=>!isNotice(a)),'announcements');
  }
  const list=ed.collections||[];
  return section('比赛合集',list.filter(a=>!a.daily),'collection-links')+
    section(group.name==='蔷薇宴'?'分辑':'分日展映',list.filter(a=>a.daily),'daily-links');
}
function matchWorks(edition,round){
  return [...round.left,...round.right].map(p=>edition.works.get(p.workId)).filter(Boolean);
}
function screeningDay(result){
  const value=String(result?.day||'').trim();
  const m=value.match(/^(?:day\s*|第\s*)?(\d{1,3})(?:\s*[日天]|\s*[-–]\s*\d+)?$/i);
  return m?'Day '+Number(m[1]):value;
}
function daySections(rows,position,cards){
  const days=new Map();
  for(const row of rows){
    const key=screeningDay(position(row));
    if(!days.has(key))days.set(key,[]);
    days.get(key).push(row);
  }
  return [...days].sort(([a],[b])=>Number(!a)-Number(!b)||a.localeCompare(b,'zh-CN',{numeric:true})).map(([label,items])=>{
    if(!label)return '<section class="screen-day undated"><header><h2>其他作品</h2><small>'+items.length+' 部</small></header>'+cards(items)+'</section>';
    const dates=uniq(items.map(w=>position(w).eventDate).filter(Boolean));
    const when=dates.length===1?'<time datetime="'+esc(dates[0])+'">'+contestDate(dates[0])+'</time>':'';
    return '<section class="screen-day" data-day="'+esc(label)+'"><header><h2>'+esc(label)+'</h2>'+when+'<small>'+items.length+' 部</small></header>'+cards(items)+'</section>';
  }).join('');
}
function matchSlot(player,edition,m){
  const work=edition.works.get(player.workId);
  if(work)return card(work,edition.info.teamTotals?.length?edition.label:false);
  if(player.programmeOnly){
    const url=safe(player.publicURL),label=esc(player.title||'节目单');
    const title=url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}${icon('up',12)}</a>`:label;
    return `<div class="unlisted-slot programme-only">
      <div class="slot-mark">${icon('film',19)}<span>${esc(player.programmeNote||'节目单')}</span></div>
      <div class="slot-info"><strong>${title}</strong><span>${esc(player.author)}</span></div>
    </div>`;
  }
  if(!player.title&&/未提出|未交稿/.test(m.status||''))return `<div class="unlisted-slot"><span>${edition.label.startsWith('MADMAX')?'未提出':'未交稿'}</span></div>`;
  return `<div class="unlisted-slot" aria-label="暂未收录 ${esc(player.title)} ${esc(player.author)}">
    <div class="slot-mark">${icon('film',19)}<span>暂未收录</span></div>
    <div class="slot-info">${player.title?`<strong>${esc(player.title)}</strong>`:''}${player.author?`<span>${esc(player.author)}</span>`:''}</div>
  </div>`;
}
function isWin(value){return value==='胜'||value==='不战而胜';}
function voteSummary(m,key){
  if(!m.voteSources)return '';
  const s=m.voteSources;
  const value=channel=>s[channel]?.[key];
  const cell=(id,label)=>{
    const n=value(id);
    const link=safe(s[id]?.url);
    const name=link?`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" title="打开${label}投票">${label}${icon('up',11)}</a>`:label;
    return `<span>${name} <b>${Number.isInteger(n)?n+' 票':'—'}</b></span>`;
  };
  const known=['bili','x'].every(k=>Number.isInteger(value(k)));
  const combined=known?value('bili')+value('x'):value('official');
  const result=Number.isInteger(combined)?`<b>合计 ${combined} 票</b>`:'<span class="incomplete-score">总票待确认</span>';
  return `<div class="vote-summary">${cell('bili','B 站')}<i>+</i>${cell('x','X')}<i>=</i>${result}</div>`;
}
function matchCard(edition,m){
  const team=!!(m.leftLabel||m.rightLabel);
  const extent=Math.max(m.left.length,m.right.length);
  const chapter=safe(m.chapterURL);
  const jump=chapter?`<a class="round-replay" target="_blank" rel="noopener noreferrer" href="${esc(chapter)}" aria-label="回看${esc(m.day)}">回看本组 ${icon('up',13)}</a>`:'';
  const date=m.eventDate?`<time datetime="${esc(m.eventDate)}">${contestDate(m.eventDate)}</time>`:'';
  const round=m.round?`<span>第 ${esc(m.round)} 场</span>`:'';
  const status=edition.label.startsWith('MADMAX')?m.status?.replaceAll('未交稿','未提出'):m.status;
  const group=[m.group,status].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('');
  const side=key=>{
    const players=m[key], player=players[0];
    const work=edition.works.get(player.workId);
    const person=work&&work.authors.length===1?authorById.get(work.authors[0]):null;
    const label=m[key+'Label']||player.author||person?.name;
    const heading=person&&!team?`<a href="${esc(toAuthor(person.name))}">${esc(label)}</a>`:esc(label);
    const votes=!m.voteSources&&Number.isInteger(player.votes)?`<b class="votes">${player.votes}<small>票</small></b>`:
      edition.info.teamTotals?.length?'<span class="match-track">票数待核</span>':'';
    const verdict=m.status?(m.winner===key?'不战而胜':''):m.winner==='draw'?'平':m.winner===key?'胜':m.winner?'负':'';
    const outcome=verdict?`<span class="verdict ${isWin(verdict)?'victory':''}">${verdict}</span>`:'';
    const track=player.group&&player.group!==m.group?`<span class="match-track">${esc(player.group)}</span>`:'';
    return `<div class="match-side ${key}" style="grid-row:1/span ${extent+1}">
      <div class="side-heading"><strong>${heading}</strong>${track}${outcome}${votes}${voteSummary(m,key)}</div>
      ${players.map(x=>matchSlot(x,edition,m)).join('')}</div>`;
  };
  return `<section class="match-round ${team?'team-match':'solo-match'}" aria-label="${esc(edition.label+' '+m.day)}">
    <header class="round-heading"><h2>${esc(m.day)}</h2>${round}${group}${m.voteSources?'<span>B 站与 X 按组计票</span>':team?'<span>按组计票</span>':''}${date}${jump}</header>
    <div class="match-sides">${side('left')}<span class="versus">VS</span>${side('right')}</div>
  </section>`;
}
function editionMatches(edition,words,order){
  const rows=edition.info.matches.filter(m=>{
    if(!words.length)return true;
    const works=matchWorks(edition,m);
    const fields=[edition.label,m.day,m.group,m.eventDate,m.round?'第'+m.round+'场':'',m.leftLabel,m.rightLabel];
    for(const player of [...m.left,...m.right])fields.push(player.title,player.author,player.group);
    for(const work of works){
      fields.push(work.title,work.subtitle,...Object.values(work.linkTitles||{}));
      if(edition.info.teamTotals?.length)fields.push(...resultTerms(work));
      for(const person of creditsByWork.get(work.id)||[])fields.push(person.name,...(person.aliases||[]));
    }
    const text=compactContest(fields.join(' '));
    return words.every(word=>text.includes(word));
  });
  if(order==='reverse')rows.reverse();
  return rows.map(m=>matchCard(edition,m));
}

const contestIntro=new Map([
  ['MADMAX','日本静止画 MAD 对战赛。两位作者同场公开作品，由观众投票决定胜负。'],
  ['风华回战','Initial MAD Team 主办的年度 MAD 比赛。近几届入围作品分日展映，另评单项奖。'],
  ['黄金祭','Mirai MAD Team 自 2013 年举办的静止画 MAD 活动，曾采用邀请制、公开征稿和分组对战等形式。'],
  ['蔷薇宴','HOVER MAD TEAM 主办的综合 MAD 比赛。红蔷薇以动画系为主，白蔷薇以静止系和风格系为主。'],
  ['华语 MAD 文化祭','以华语歌曲为选曲主题的 MAD 比赛，简称华语祭。'],
  ['bilibili MAD 创作大赛','哔哩哔哩动画区面向 MAD、AMV 创作者举办的赛事，部分赛季与风华回战联办。'],
  ['QG SOLO MAD CONTEST','QG MAD CLUB 主办的对战赛，简称 QSC。入围作品一对一投票对决，赛道排名另行评定。']
]);

const regionIds={'中国大陆':'cn','日本':'jp','法国':'fr','俄罗斯':'ru','美国':'us','国际':'global','中国台湾':'tw','中国香港':'hk','韩国':'kr','德国':'de','意大利':'it','加拿大':'ca','英国':'gb','印度尼西亚':'id'};
const regionSlug=s=>regionIds[s]||s;
const fallbackRegion=ed=>ed.region||(['madmax','ngf','anipafe'].includes(ed.slug)?'日本':ed.slug==='japan-expo'?'法国':ed.slug?'中国大陆':'其他');
const organiserAliases={
 'initial mad team':'imt','initial mad team（imt）':'imt','mirai mad team':'mmt','hover mad team':'hmt','infinite team':'ift','南京高校mad研':'nump','qg mad club':'qmc','qmc':'qmc','蓬莱电机 mad team':'pldj','麦德工坊':'mps','mad producer studio':'mps'
};
function hostNames(ed){
  return (ed.organizer||'').split(/(?:、|，| × | \/ | ＆ | & )/).map(v=>v.trim()).filter(Boolean);
}
const hostKey=v=>norm(v).replace(/[\s_·.-]+/g,'').replace(/’/g,"'");
function hostEntity(n){
  const direct=organiserAliases[norm(n)]||organiserAliases[norm(n).replace(/\s+/g,'')];
  const org=teams.find(o=>direct?o.id===direct:[o.name,o.abbr,...(o.aliases||[])].some(q=>q&&hostKey(q)===hostKey(n)));
  if(org)return {type:'org',id:org.id,url:toOrg(org.id)};
  const a=findAuthor(n);
  return a?{type:'author',id:a.id,url:toAuthor(a.name)}:null;
}
function organiserHTML(ed){
  return hostNames(ed).map(n=>{
    const host=hostEntity(n);
    return host?`<a class="host-link" href="${esc(host.url)}">${esc(n)}${icon('right',13)}</a>`:esc(n);
  }).join('<span class="host-dot">·</span>');
}
function hostedEvents(type,id){
  const rows=Object.entries(db.editions||{}).filter(([label,ed])=>hostNames(ed).some(t=>{
    const host=hostEntity(t);return host?.type===type&&host.id===id;
  })).sort(([a],[b])=>b.slice(-4).localeCompare(a.slice(-4))||zh.compare(a,b));
  if(!rows.length)return '';
  return `<div class="hosted"><span class="keylabel">主办赛事</span><div>${rows.map(([name])=>`<a class="event-chip" href="${esc(toEvent(name))}">${esc(name)}</a>`).join('')}</div></div>`;
}
function editionMark(ed,name,large=false){
  const src=safe(ed.logo,true);
  const short=ed.slug==='mmgc'?'MMGC':ed.slug==='ngf'?'NGF':ed.slug==='madmax'?'MADMAX':(ed.slug||name).toUpperCase().slice(0,7);
  const cls='edition-mark'+(large?' mark-large':'');
  if(!src)return `<div class="${cls}"><span>${esc(short)}</span></div>`;
  return `<button type="button" class="${cls} zoom-poster" aria-label="放大${esc(name)}的封面"><span>${esc(short)}</span><img class="edition-logo" src="${esc(src)}" referrerpolicy="no-referrer" alt="${esc(name)}" loading="lazy"></button>`;
}
document.addEventListener('click',e=>{
  const button=e.target.closest('.zoom-poster');
  const img=button?.querySelector('img');
  if(!img)return;
  const modal=document.createElement('dialog');
  modal.className='poster-dialog';
  modal.setAttribute('aria-label',img.alt+' 封面');
  modal.innerHTML=`<header><strong>${esc(img.alt)}</strong><button type="button" aria-label="关闭大图" class="icon">${icon('close',22)}</button></header><img src="${esc(img.currentSrc||img.src)}" alt="${esc(img.alt)}" referrerpolicy="no-referrer">`;
  modal.onclick=evt=>{if(evt.target===modal||evt.target.closest('button,img'))modal.close()};
  modal.onclose=()=>{modal.remove();button.focus({preventScroll:true})};
  document.body.append(modal);
  modal.showModal();
});
const aniLists=[['overall','综合奖'],['music','选曲奖'],['structure','结构奖'],['humor','幽默奖'],['creative','创意奖'],['direction','演出奖'],['theme','主题奖']];
const aniRankTerms={music:/选曲|選曲/,structure:/结构|構成|构成/,humor:/幽默|諧謔|诙谐|谐谑|ユーモア/,creative:/创意|創意|クリエイティブ/,direction:/演出/,theme:/主题|テーマ|主題/};
function localizedAniAward(raw){
  const m=String(raw).match(/第\s*(\d+)\s*[名位]/);
  const category=aniLists.find(([key])=>aniRankTerms[key]?.test(raw));
  return category&&m?category[1]+'第 '+Number(m[1])+' 名':raw;
}
function aniRank(result,field){
  if(field==='overall')return result.rank||0;
  if(!aniRankTerms[field])return 0;
  const name=(result.awards||[]).find(s=>aniRankTerms[field].test(s));
  return Number(name?.match(/\d+/)?.[0]||0);
}

function awardTier(text){
  if(!text)return 0;
  const rules=[/(?:[一1]等[奖獎賞]|金奖|金獎|金賞|\bGold (?:Medal|Award)\b|^Gold$)/i,/(?:[二2]等[奖獎賞]|银奖|銀獎|銀賞|\bSilver (?:Medal|Award)\b|^Silver$)/i,/(?:[三3]等[奖獎賞]|铜奖|銅獎|銅賞|\bBronze (?:Medal|Award)\b|^Bronze$)/i];
  if(/提名|入围|候选|入圍|候補/.test(text))return 0;
  return rules.findIndex(re=>re.test(text))+1;
}
function prizeTier(r,board){
  const values=[...(r.awards||[]),r.result].map(awardTier).filter(Boolean);
  return values.length?Math.min(...values):0;
}
function cardTier(w,title,board){
  const r=w.results?.[title]||{};
  const actual=title?prizeTier(r,board):0;
  const position=board&&board!=='all'?aniRank(r,board):Number(r.rank);
  const n=title&&!medalEditions.has(title)&&[1,2,3].includes(position)?position:actual;
  const tier=n?['','gold','silver','bronze'][n]:'';
  return {tier:tier?' podium podium-'+tier:'',badge:''};
}
function roseBranch(r){
  const text=[r.group,r.section,...(r.awards||[])].filter(Boolean).join(' ');
  if(/红蔷薇|紅薔薇|红组|红区|红赛区/.test(text))return 'red';
  if(/白蔷薇|白薔薇|白组|白区|白赛区/.test(text))return 'white';
  return 'unsorted';
}
function awardPriority(r){
  if(prizeTier(r))return prizeTier(r);
  if((r.awards||[]).some(a=>!/入围|入圍/.test(a)))return 4;
  return r.nominations?.length?5:r.status==='入围'||r.awards?.length?6:7;
}
function showTournaments(detail,section){
  const groups=new Map(), allWorks=new Set();
  for(const label of uniq([...eventWorks.keys(),...Object.keys(db.editions||{})])){
    const {key,name,year}=contestLabel(label);
    if(!key)continue;
    if(!groups.has(key))groups.set(key,{name,editions:new Map(),works:new Set()});
    const group=groups.get(key);
    if(!group.editions.has(year))group.editions.set(year,{label,info:{},works:new Map()});
    const edition=group.editions.get(year);
    if(db.editions?.[label])edition.info=db.editions[label];
    for(const w of eventWorks.get(label)||[]){
      edition.works.set(w.id,w);
      group.works.add(w.id);allWorks.add(w.id);
    }
  }
  const requested=contestLabel(detail);
  const active=detail&&groups.get(requested.key);
  const years=g=>[...g.editions.keys()].sort((a,b)=>Number(b)-Number(a));
  const current=requested.year||(active?years(active)[0]:'');
  const edition=active&&active.editions.get(current);
  if(detail&&!edition){
    main.innerHTML=empty('未找到这一届比赛','可以从目录选择比赛和年份。',`<a class="out" href="${linkFor('events')}">全部比赛</a>`);
    return;
  }
  const ed=edition?.info||{};
  const mode=ed.matches?.length?'matches':'works';
  const hasWorks=mode==='matches'||edition?.works?.size>0||ed.pending?.length>0;
  const tab=section&&ed[section]?.length?section:!detail||hasWorks||ed.slug==='tos'?'works':ed.announcements?.length?'announcements':ed.collections?.length?'collections':'works';
  const link=(g,y,k='works')=>{
    const target=g.editions.get(y);
    return esc(toEvent(target.label,k!=='works'&&target.info[k]?.length?k:''));
  };
  const yearLink=(g,y,selected=false)=>{
    const entry=g.editions.get(y),n=entry.works.size+(entry.label===windEdition?(entry.info.pending?.length||0):0);
    return `<a class="tour-year" href="${link(g,y,tab)}" ${selected?'aria-current="page"':''} aria-label="${esc(g.name)} ${esc(y)}">${esc(y||'未标年份')}${detail||!n?'':`<span>${n} 部</span>`}${detail?'':editionGap(entry)}</a>`;
  };
  const calendar=`<a class="out" href="https://madproducer.cn/event" target="_blank" rel="noopener noreferrer">麦德工坊 · 赛事日历${icon('up',14)}</a>`;
  const sum=[...groups.values()].reduce((n,g)=>n+g.editions.size,0);
  const title=edition?.label||'MAD 比赛';
  const isWind=!!ed.preliminary&&tab==='works';
  const infoRows=Object.values(ed.preliminary?.entries||{});
  const linkToMonitor=isWind?`<span class="wind-summary">交稿表 ${infoRows.length} 份 · 初审已出 ${infoRows.filter(x=>x.status&&x.status!=='审核中').length} 份</span>`:'';
  const nav=active&&active.editions.size>1?`<div class="tour-years tour-nav" role="navigation" aria-label="选择比赛年份">${years(active).map(y=>yearLink(active,y,y===current)).join('')}</div>`:'';
  const choices=edition?[[mode==='matches'?'对阵':'参赛作品','works'],['公告','announcements'],['合集','collections']].filter(([,k])=>k==='works'?hasWorks||ed.slug==='tos':ed[k]?.length):[];
  const sections=choices.map(([txt,k])=>`<a href="${link(active,current,k)}" data-section="${k}" ${tab===k?'aria-current="page"':''}>${txt}${k!=='works'?`<span>${ed[k].length}</span>`:''}</a>`).join('');
  const toolbar=detail?`<div class="contest-bar">${nav}<div class="contest-switch" role="navigation" aria-label="${esc(title)} 内容">${sections}</div></div>`:'';
  const introFor=g=>infoFor(g).intro||contestIntro.get(g.name)||'';
  function infoFor(g){return g.editions.get(years(g)[0])?.info||{}}
  const context=detail?`<section class="edition-context">${ed.logo?editionMark(ed,title,true):''}<div class="edition-description">
    <div class="edition-kicker"><span class="region-tag">${esc(fallbackRegion(ed))}</span>${editionGap(edition)}${ed.subtitle?`<strong>${esc(ed.subtitle)}</strong>`:''}</div>
    ${ed.description||introFor(active)?`<p>${esc(ed.description||introFor(active))}</p>`:''}
    ${ed.scope?`<p class="edition-scope">${esc(ed.scope)}</p>`:''}
    ${ed.organizer?`<div class="hosts"><span>主办</span>${organiserHTML(ed)}</div>`:''}</div></section>`:'';
  const overview=detail?`<div class="edition-summary">${period(ed)}${linkToMonitor}</div>`:
    `<div class="bio">${calendar}</div>${statsLine([[groups.size,'项赛事'],[sum,'届比赛'],[allWorks.size,'部作品']])}`;
  const hint=isWind?'搜索作品、作者、组织或稿号':detail?'搜索作品或作者':'搜索比赛名称或年份';
  const sortOptions=!detail?[['new','最新届次'],['count','作品数优先'],['name','按名称排序']]:
    mode==='matches'?[['order','按展映顺序'],['reverse','按展映倒序']]:
    [['order','按比赛顺序'],['recent','最新发布'],['old','最早发布'],['name','按标题排序']];
  const isRose=!!(detail&&ed.slug==='rose'&&tab==='works');
  if(isWind)sortOptions.splice(title===windEdition?0:1,0,['submit','按交稿顺序'],['last-submit','最近交稿'],['screen-score','初审分数优先']);
  if(isRose)sortOptions.unshift(['award','按奖项排序']);
  else if(ed.slug==='moon-dream'||ed.slug==='nanjing-mad')sortOptions.splice(1,0,['award','按奖项排序']);
  const canFilter=isRose||isWind||!detail||mode==='matches'||edition.works.size+(ed.pending?.length||0)>4;
  const byLocation=uniq([...groups.values()].flatMap(g=>years(g).map(y=>fallbackRegion(g.editions.get(y).info)))).sort((a,b)=>{const order=c=>c==='中国大陆'?0:c==='日本'?1:2;return order(a)-order(b)||zh.compare(a,b)});
  const byYear=uniq([...groups.values()].flatMap(years)).sort().reverse();
  const params=new URLSearchParams(location.search);
  const pick=(tag,label,choices)=>`<label class="select"><select aria-label="${label}" id="tour-${tag}">${options([['',label],...choices],params.get(tag)||'')}</select>${icon('arrow',15)}</label>`;
  const quick=isWind?pick('review','全部初审状态',['通过初审','初审落选','拒稿','审核中','待公布'].filter(s=>infoRows.some(x=>(x.status||'待公布')===s)).map(x=>[x,x])):detail?'':pick('region','全部地区',byLocation.map(name=>[regionSlug(name),name]))+pick('year','全部年份',byYear);

  const isAni=detail&&ed.slug==='anipafe'&&tab==='works';
  const moon=ed.slug==='moon-dream'&&String(current)==='2026';
  const isTracks=detail&&(moon||ed.slug==='fhhz'&&['2020','2021'].includes(String(current)))&&tab==='works';
  const rankedEntries=detail&&tab==='works'&&mode!=='matches'?[...edition.works.values()].map(w=>w.results?.[title]||{}).concat((ed.pending||[]).map(r=>r.result||{})):[];
  const scheduled=rankedEntries.filter(r=>screeningDay(r)).length;
  const dayDefault=scheduled>0&&!isWind&&!isTracks&&!isAni&&!isRose&&!rankedEntries.some(r=>r.rank);
  if(scheduled&&!dayDefault)sortOptions.push(['day','按展映日分组']);
  const menu=isAni?aniLists.map(([id,label])=>[id,label,rankedEntries.filter(r=>aniRank(r,id)).length]).filter(r=>r[2]):[];
  const branches=isRose?[['all','全部'],['red','红蔷薇'],['white','白蔷薇']].map(([id,label])=>[id,label,rankedEntries.filter(r=>id==='all'||roseBranch(r)===id).length]).filter(b=>b[2]):[];
  const tracks=isTracks?[['amv',moon?'动画赛道':'动画组'],['still',moon?'静止与 PV 赛道':'静止组'],['other','其他参赛作品']].map(([id,label])=>[id,label,rankedEntries.filter(r=>trackOf(r)===id).length]).filter(r=>r[2]):[];
  function trackOf(r){return /^动画(?:组|赛道)$/.test(r?.group)?'amv':/^静止(?:组|与 PV 赛道)$/.test(r?.group)?'still':'other'}
  let track=tracks.some(([id])=>params.get('group')===id)?params.get('group'):'all';
  const trackNav=isTracks?`<div class="board-nav track-nav" role="group" aria-label="选择赛道">${[['all','全部',rankedEntries.length],...tracks].map(([id,label,n])=>`<button type="button" aria-pressed="${id===track}" data-track="${id}">${label}<small>${n}</small></button>`).join('')}</div>`:'';
  let branch=branches.some(([id])=>params.get('group')===id)?params.get('group'):'all';
  const roseNav=branches.length?`<div class="board-nav rose-nav" role="group" aria-label="蔷薇宴赛区">${branches.map(([id,label,n])=>`<button type="button" aria-pressed="${id===branch}" data-branch="${id}">${label}<small>${n}</small></button>`).join('')}</div>`:'';
  let board=menu.some(([id])=>params.get('ranking')===id)?params.get('ranking'):'all';
  const aniNav=menu.length?`<div class="board-nav" role="group" aria-label="奖项排名">${[['all','全部作品',rankedEntries.length],...menu].map(([id,label,n])=>`<button type="button" aria-pressed="${id===board}" data-board="${id}">${label}<small>${n}</small></button>`).join('')}</div>`:'';
  const tools=canFilter?`<div class="tools ${mode==='matches'?'match-tools':''}">
    <label class="search">${icon('search',20)}<input type="search" id="q" aria-label="${hint}" placeholder="${hint}" autocomplete="off"><kbd>/</kbd></label>
    <div class="tour-controls">${quick}<label class="select">${icon('sort',16)}<select id="tour-sort" aria-label="排序">${options(sortOptions,isRose?params.get("sort")||"award":"")}</select>${icon('arrow',15)}</label></div></div>`:'';
  if(detail){
    const path=link(active,current,tab);
    if((pathsOn?location.pathname+location.hash:location.hash)!==path)history.replaceState(null,'',path+(pathsOn?location.search:''));
    document.title=title+' · MAD 图鉴';
  }
  main.innerHTML=`<section class="hero ${detail?'detail edition-hero':''}">
    ${detail?`<a class="crumb" href="${linkFor('events')}">${icon('back',16)}MAD 比赛</a>`:''}
    <div class="title"><h1>${esc(title)}</h1></div>${overview}</section>${context}
    <section id="content" class="tournaments" aria-label="${esc(title)}">${toolbar}${aniNav}${roseNav}${trackNav}${tab==='works'?tools:''}<div id="results"></div></section>`;
  const q=$('#q'),sort=$('#tour-sort'),review=$('#tour-review'),results=$('#results'),region=$('#tour-region'),yr=$('#tour-year');
  if(tab!=='works'){
    results.innerHTML=contestMaterials(active,ed,tab);
    return;
  }
  function matchesYear(g,y,term){
    const ed=g.editions.get(y).info;
    if(yr?.value&&yr.value!==y)return false;
    if(region?.value&&region.value!==regionSlug(fallbackRegion(ed)))return false;
    const haystack=compactContest([g.name+y,ed.slug,y,ed.subtitle,ed.cohost,ed.organizer,ed.intro,ed.region,ed.region==='中国大陆'?'中国 国内':''].filter(Boolean).join(' '));
    return term.every(word=>haystack.includes(word));
  }
  function tile(g,term,area){
    const shown=years(g).filter(y=>matchesYear(g,y,term)&&area===fallbackRegion(g.editions.get(y).info));
    if(!shown.length)return '';
    const featured=g.editions.get(shown[0]).info, dest=link(g,shown[0]);
    const posterYear=shown.find(y=>g.editions.get(y).info.logo)||shown[0];
    const summary=featured.intro||introFor(g);
    return `<article class="tour-card"><div class="event-row">
      <div class="mark-link">${editionMark(g.editions.get(posterYear).info,g.name+' '+posterYear)}</div>
      <div class="series-body"><a class="series-title" href="${dest}">${esc(g.name)}</a>
      ${summary?`<p class="series-intro">${esc(summary)}</p>`:''}
      ${featured.organizer?`<div class="hosts"><span>主办</span>${organiserHTML(featured)}</div>`:''}</div>
      <div class="tour-years">${shown.map(y=>yearLink(g,y)).join('')}</div></div></article>`;
  }
  function render(){
    const term=compactContest(q?.value);
    const words=norm(q?.value).split(' ').map(compactContest).filter(Boolean);
    const order=sort?.value||'order';
    let markup='',count=0,matchCount='';
    if(!detail){
      const rows=[...groups.values()].filter(g=>years(g).some(y=>matchesYear(g,y,words)));
      const latest=g=>years(g)[0]+'-'+(infoFor(g).start||'');
      rows.sort((a,b)=>(order==='count'?b.works.size-a.works.size:order==='new'?latest(b).localeCompare(latest(a)):0)||zh.compare(a.name,b.name));
      count=rows.length;
      markup=byLocation.map(area=>{
        const content=rows.map(g=>tile(g,words,area)).filter(Boolean);
        return content.length?`<section class="region-panel"><h2>${esc(area)}<small>${content.length} 项</small></h2><div class="entries event-list">${content.join('')}</div></section>`:'';
      }).join('');
    }else if(mode==='matches'){
      const matches=editionMatches(edition,words,order);
      count=matches.length;
      markup=`<div class="match-list">${matches.join('')}</div>`;
      if(ed.teamTotals?.length&&!words.length){
        const number=n=>n.toLocaleString('zh-CN');
        const totals=ed.teamTotals.map(t=>`<section>
          <h2>${esc(t.label)}</h2><strong>${number(t.total)}</strong>
          <div><span>第一阶段 <b>${number(t.initial)}</b></span><span>作品票数 <b>${number(t.votes)}</b></span></div>
        </section>`).join('');
        markup=`<div class="contest-totals" role="group" aria-label="两队总值">${totals}</div>`+markup;
      }
      if(ed.slug==='hongbai-mad'||ed.teamTotals?.length){
        const paired=new Set(ed.matches.flatMap(m=>matchWorks(edition,m).map(w=>w.id)));
        const extra=[...edition.works.values()].filter(w=>{
          if(paired.has(w.id))return false;
          const people=(creditsByWork.get(w.id)||[]).flatMap(a=>[a.name,...(a.aliases||[])]);
          const text=compactContest([w.title,w.subtitle,...(w.credits||[]),...people,...resultTerms(w),...Object.values(w.linkTitles||{})].join(' '));
          return words.every(word=>text.includes(word));
        });
        const opening=extra.filter(w=>w.results?.[title]?.section==='开场合作');
        const rest=extra.filter(w=>!opening.includes(w));
        const extraSection=(name,items)=>items.length?`<section class="track-section extra-screenings"><h2>${name}<small>${items.length} 部</small></h2><div class="works event-works">${items.map(w=>card(w,title)).join('')}</div></section>`:'';
        const prelude=extraSection('开场合作',opening);
        markup=(order==='reverse'?'':prelude)+markup+(order==='reverse'?prelude:'')+extraSection(ed.teamTotals?.length?'应援作品':'其他参赛作品',rest);
        if(extra.length)matchCount=[count?count+' 组对阵':'',extra.length+(ed.teamTotals?.length?' 部应援作品':' 部其他作品')].filter(Boolean).join('、');
        count+=extra.length;
      }
    }else{
      const pending=(ed.pending||[]).map(r=>({placeholder:true,...r,events:[title],results:{[title]:r.result||{}},authors:[],tags:[],kind:'unknown'}));
      const rows=[...edition.works.values(),...pending].filter(w=>{
        if(isWind&&review?.value&&(w.results?.[title]?.preStatus||'待公布')!==review.value)return false;
        if(isTracks&&track!=='all'&&trackOf(w.results?.[title])!==track)return false;
        if(isRose&&branch!=='all'&&roseBranch(w.results?.[title]||{})!==branch)return false;
        if(isAni&&board!=='all'&&!aniRank(w.results?.[title]||{},board))return false;
        const people=(isWind?windPeople(w):creditsByWork.get(w.id)||[]).flatMap(a=>[a.name,a.sortName,...(a.aliases||[])]);
        if(isWind){const row=ed.preliminary.entries[w.results?.[title]?.number];if(row)people.push(row.title,row.author)}
        if(isWind)people.push(...windGroups(w).flatMap(o=>[o.name,o.abbr,...(o.aliases||[])]));
        const text=compactContest([title,ed.cohost,w.title,w.subtitle,...Object.values(w.linkTitles||{}),...(w.credits||[]),...people,workTypes[kindOf(w)],w.mixed?'混合系 AMV 静止画MAD 静止系':'',...resultTerms(w)].join(' '));
        return words.every(s=>text.includes(s));
      });
      const position=w=>w.results?.[title]||{};
      const rank=w=>isAni&&board!=='all'?aniRank(position(w),board)||Infinity:position(w).rank||Number(position(w).listOrder)||Infinity;
      const stamp=w=>position(w).eventDate||'9999';
      const submission=w=>Number(position(w).number||0);
      const reviewScore=w=>position(w).preScore!=null?Number(position(w).preScore):-1;
      rows.sort((a,b)=>order==='name'?zh.compare(a.title,b.title):
        order==='submit'?(submission(a)||Infinity)-(submission(b)||Infinity):
        order==='last-submit'?submission(b)-submission(a):
        order==='screen-score'?reviewScore(b)-reviewScore(a)||submission(a)-submission(b):
        (order==='award'&&(awardPriority(position(a))-awardPriority(position(b))||stamp(a).localeCompare(stamp(b))))||
        (order==='order'&&((rank(a)-rank(b))||stamp(a).localeCompare(stamp(b))||zh.compare(position(a).day||'',position(b).day||'')||Number(position(a).number||999999)-Number(position(b).number||999999)))||
        Number(!dateOf(a))-Number(!dateOf(b))||zh.compare(dateOf(a),dateOf(b))*(order==='old'?1:-1)||zh.compare(a.title,b.title));
      count=rows.length;
      const cards=items=>`<div class="works event-works">${items.map(w=>w.placeholder?missingCard(w,title,board):card(w,title,board)).join('')}</div>`;
      const sections=items=>order==='day'||dayDefault&&order==='order'?daySections(items,position,cards):cards(items);
      markup=isTracks?tracks.map(([id,name])=>{
        const items=rows.filter(w=>trackOf(position(w))===id);
        return items.length?`<section class="track-section" data-track-list="${id}"><h2>${name}<small>${items.length} 部</small></h2>${sections(items)}</section>`:'';
      }).join(''):sections(rows);
      if(ed.slug==='hongbai-mad'&&rankedEntries.some(r=>r.group==='表演组')){
        markup=['参赛组','表演组'].map(name=>{
          const items=rows.filter(w=>(position(w).group==='表演组')===(name==='表演组'));
          return items.length?`<section class="track-section"><h2>${name}<small>${items.length} 部</small></h2>${cards(items)}</section>`:'';
        }).join('');
      }
    }
    if(!count)markup=term?empty('没有匹配的记录','换个关键词试试。'):ed?.slug==='tos'?empty('本届作品暂未整理','') : empty('暂无收录作品','');
    results.innerHTML=(term?`<div class="matchline"><span role="status">找到 ${matchCount||(count+' '+(!detail?'项赛事':mode==='matches'?'组对阵':'部作品'))}</span><button class="plain" type="button" id="tour-reset">${icon('close',14)}清空搜索</button></div>`:'')+markup;
    if(term)$('#tour-reset').onclick=()=>{q.value='';render();q.focus();};
  }
  if(q)q.oninput=render;
  const setRose=()=>{
    if(pathsOn&&isRose){
      const next=new URL(location.href);
      if(branch==='all')next.searchParams.delete('group');else next.searchParams.set('group',branch);
      if(sort.value==='award')next.searchParams.delete('sort');else next.searchParams.set('sort',sort.value);
      history.replaceState(null,'',next);
    }
    render();
  };
  if(sort)sort.onchange=setRose;
  if(review)review.onchange=()=>{
    if(pathsOn){
      const next=new URL(location.href);
      if(review.value)next.searchParams.set('review',review.value);else next.searchParams.delete('review');
      history.replaceState(null,'',next);
    }
    render();
  };
  for(const b of $$('button[data-track]'))b.onclick=()=>{
    track=b.dataset.track;
    for(const n of $$('button[data-track]'))n.setAttribute('aria-pressed',String(n===b));
    if(pathsOn){
      const next=new URL(location.href);
      if(track==='all')next.searchParams.delete('group');else next.searchParams.set('group',track);
      history.replaceState(null,'',next);
    }
    render();
  };
  for(const b of $$('button[data-branch]'))b.onclick=()=>{
    branch=b.dataset.branch;
    for(const n of $$('button[data-branch]'))n.setAttribute('aria-pressed',String(n===b));
    setRose();
  };
  for(const b of $$('button[data-board]'))b.onclick=()=>{
    board=b.dataset.board;
    if(sort)sort.value='order';
    for(const n of $$('button[data-board]'))n.setAttribute('aria-pressed',String(n===b));
    if(pathsOn){
      const next=new URL(location.href);
      if(board==='all')next.searchParams.delete('ranking');else next.searchParams.set('ranking',board);
      history.replaceState(null,'',next);
    }
    render();
  };
  const setArea=()=>{
    if(pathsOn){
      const next=new URL(location.href);
      for(const [k,s] of [['year',yr],['region',region]])s.value?next.searchParams.set(k,s.value):next.searchParams.delete(k);
      history.replaceState(null,'',next);
    }
    render();
  };
  if(yr)yr.onchange=setArea;
  if(region)region.onchange=setArea;
  render();
}


const yearOf=w=>w.published?.slice(0,4)||w.year||'';
const dateOf=w=>w.published||w.year||'';
function showAnon(visible){
  const old=document.querySelector('.anon-dock');
  if(!visible){
    if(old?.park)old.park();else old?.remove();
    return;
  }
  if(old?.park||location.protocol==='file:')return;
  const dock=window.madexStage(),stage=dock.querySelector('iframe');
  const visibility=enabled=>stage.contentWindow?.postMessage({type:'madex-visibility',enabled},'*');
  const setVisible=()=>{
    visibility(!document.hidden);
    if(document.hidden)target=null;else schedule();
  };
  const listener=new AbortController(),signal=listener.signal;
  let frame=0,target=null,previous='',ready=false;
  function send(){
    frame=0;
    if(!ready||!stage.contentWindow||!stage.isConnected||document.hidden)return;
    const rect=stage.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    // Centre of the eyes in the cropped 1-13 costume. Work in CSS pixels on both axes.
    const dx=target?target.x-(rect.left+rect.width*.445):0;
    const top=innerHeight-rect.height-(parseFloat(getComputedStyle(dock).bottom)||0);
    const dy=target?target.y-(top+rect.height*.382):0;
    const scale=.96/Math.hypot(rect.width*.285,dx,dy);
    const quant=v=>Math.abs(v)<2?0:Math.round(v*scale*80)/80;
    const x=quant(dx),y=quant(dy),key=x+'|'+y;
    if(previous===key)return;
    previous=key;
    stage.contentWindow.postMessage({type:'madex-look',x,y},'*');
  }
  function schedule(){if(ready&&!frame)frame=requestAnimationFrame(send)}
  function reset(){target=null;schedule()}
  function look(e){
    if(e.pointerType==='touch'||document.querySelector('dialog[open]'))return;
    target={x:e.clientX,y:e.clientY};schedule();
  }
  function check(){stage.contentWindow?.postMessage({type:'madex-status'},'*')}
  function detach(){
    listener.abort();cancelAnimationFrame(frame);
    delete dock.park;
  }
  function removeDock(){detach();dock.remove()}
  dock.park=()=>{
    if(!ready){removeDock();return}
    visibility(false);detach();dock.className='anon-parked';
    dock.expiry=setTimeout(()=>dock.remove(),120000);
  };
  window.addEventListener('message',e=>{
    if(e.source!==stage.contentWindow||e.origin!=='null')return;
    if(e.data?.type==='madex-unavailable'){removeDock();return;}
    if(e.data?.type!=='madex-ready')return;
    ready=true;previous='';dock.classList.add('is-present');visibility(!document.hidden);
    schedule();
  },{signal});
  document.addEventListener('pointermove',look,{passive:true,signal});
  document.addEventListener('pointerleave',reset,{passive:true,signal});
  window.addEventListener('blur',reset,{signal});
  window.addEventListener('resize',schedule,{passive:true,signal});
  document.addEventListener('visibilitychange',setVisible,{signal});
  stage.addEventListener('load',check,{signal});check();
}
function route(reset=true) {
  releaseDirectory();
  const [raw,...parts]=routeParts();
  const eventTab=raw==='event'&&parts.length>1&&['announcements','collections'].includes(parts.at(-1))?parts.pop():'works';
  if(raw==='author'&&parts.length>1&&parts.at(-1)==='pv'){
    parts.pop();
    history.replaceState(null,'','#author/'+parts.join('/'));
  }
  try {detail=decodeURIComponent(parts.join('/'));} catch {detail='';}
  if(raw==='event'&&readOnly&&db.editions?.[coHosted[detail]]?.cohost)detail=coHosted[detail];
  page = ({author:'authors',event:'events',org:'orgs'})[raw]||raw;
  if (!Object.hasOwn(titles,page)) page='works';
  if (!['author','event','org'].includes(raw)) detail='';
  subject=page==='authors'&&detail?findAuthor(detail):null;
  const requestedType=raw==='author'&&parts.length>1?parts[parts.length-1]:'';
  if(Object.hasOwn(workTypes,requestedType)){
    try{
      const name=decodeURIComponent(parts.slice(0,-1).join('/'));
      const author=findAuthor(name);
      if(author){subject=author;detail=name;}
    }catch{}
  }
  if (reset) {
    filters={q:'',sort:detail||page==='works'?'recent':page==='authors'?'name':'count'};
    if(subject&&Object.hasOwn(workTypes,requestedType))filters.category=requestedType;
    if(page==='works'&&pathsOn)filters.work=new URLSearchParams(location.search).get('work')||'';
    limit=36;
    window.scrollTo(0,0);
  }
  const initial=(!detail&&['authors','orgs'].includes(page)&&/^[A-Za-z#]$/.test(parts[0]))?parts[0].toUpperCase():'';
  showAnon(page==='authors'&&subject?.id==='90623254');
  canonicalPage(initial,requestedType);
  if(initial)requestAnimationFrame(()=>document.querySelector('.alphabet button[data-id="'+initial+'"]')?.click());
  const heading=subject?.name||detail||titles[page];
  document.title=heading+' · MAD 图鉴';
  $$('nav a').forEach(a=>(a.dataset.page||a.hash.slice(1))===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  
  if(page==='events'){showTournaments(detail,eventTab);return;}
  if(page==='orgs'){
    if(!readOnly)$('#actions').innerHTML=button('data','数据管理','data','subtle data');
    renderOrg(detail);
    return;
  }
  let extras='', counts=statsLine([[db.works.length,'部作品'],[db.authors.length,'位作者'],[new Set([...eventWorks.keys(),...Object.keys(db.editions||{})].map(e=>e.replace(/\s*(?:19|20)\d{2}$/,''))).size,'项赛事']]);
  if (page==='authors'&&!detail) counts=statsLine([[db.authors.length,'位作者'],[db.works.length,'部作品']]);
  if (detail) {
    const totals=workCounts(baseWorks()).filter((_,i)=>i!==(page==='authors'?1:2));
    if(page==='authors'&&subject&&windGaps(subject).length){
      if(!baseWorks().some(w=>w.events.includes(windEdition)))totals[1][0]++;
      totals[0][1]='部已收录';
      totals.push([windGaps(subject).length,'份暂无公开链接']);
    }
    counts=statsLine(totals);
    if (subject) {
      extras=fieldsForAuthor(subject);
    } else if (page==='authors') counts='';
  }
  const banner=profileBanner(subject);
  main.innerHTML=`<section class="hero ${detail?'detail':''}${banner?' with-banner':''}">${banner}${detail?`<a class="crumb" href="${linkFor(page)}">${icon('back',16)}${titles[page]}</a>`:''}
    <div class="title">${subject?avatar(subject):''}<h1>${esc(heading)}</h1>${subject?button('editAuthor','编辑作者','edit','icon',subject.id):''}</div>${extras}${counts}</section>
    <section id="content" aria-label="${esc(heading)}"></section>`;
  const content=$('#content');
  if (page==='authors'&&detail&&!subject) {
    content.innerHTML=empty('这位作者尚未收录',readOnly?'可以浏览其他已收录的作者。':'添加作者后，可以在这里查看其作品与比赛记录。',button('addAuthor','添加作者','plus','primary'));
    return;
  }
  const isWorks=page==='works'||detail;
  const searchHint=isWorks?'搜索作品、作者或比赛':page==='authors'?'搜索作者或别名':'搜索比赛名称';
  const works=baseWorks();
  const years=sorted(works.map(yearOf)).reverse();
  if(subject&&page==='authors'&&windGaps(subject).length&&!years.includes('2026'))years.unshift('2026');
  const places=page==='authors'&&!detail?countries:sorted(works.flatMap(w=>creditsByWork.get(w.id).map(a=>a.country)));
  if (!years.includes(filters.year)) filters.year='';
  if (!places.includes(filters.country)) filters.country='';
  content.innerHTML=`${categoryTabs(works)}<div class="tools"><label class="search">${icon('search',20)}
    <input type="search" id="q" autocomplete="off" aria-label="${searchHint}" placeholder="${searchHint}" value="${esc(filters.q)}"><kbd>/</kbd></label>
    <div class="filters">${isWorks?select('year','全部年份',years):''}
    ${!detail&&page!=='events'&&places.length?select('country','全部地区',places):''}
    ${select('sort','排序',isWorks?[['recent','最新发布'],['old','最早发布'],['name','按标题排序']]:[['name',page==='authors'?'字母顺序':'按名称排序'],['count','作品数优先']])}
    ${isWorks?`<div class="toggle">${button('grid','网格视图','grid','icon')}${button('list','列表视图','list','icon')}</div>`:''}</div></div>
    <div id="results"></div>`;
  $$('[data-category]',content).forEach(el=>el.onclick=()=>{
    filters.category=el.dataset.category;
    if(subject)history.replaceState(null,'',authorPath(subject,filters.category));
    limit=36;
    $$('[data-category]',content).forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
    renderResults();
  });
  $('#q').oninput=e=>{filters.q=e.target.value;limit=36;renderResults();};
  $$('[data-filter]').forEach(el=>el.onchange=()=>{filters[el.dataset.filter]=el.value;limit=36;renderResults();});
  renderResults();
}
function baseWorks() {
  if (!detail) return filters.work?db.works.filter(w=>w.id===filters.work):db.works;
  if (page==='authors') return authorWorks.get(subject?.id)||[];
  return eventWorks.get(detail)||[];
}
function empty(title,desc,actions='') {
  return `<div class="empty"><div class="emptyIcon">${icon('folder',36)}</div><h2>${esc(title)}</h2><p>${esc(desc)}</p><div class="flex">${actions}</div></div>`;
}
function matches(...fields) {
  const words=norm(filters.q).split(/\s+/);
  const string=norm(fields.join(' '));
  const loose=s=>s.replace(/[-_‐‑–—·]/g,'');
  return words.every(word=>string.includes(word)||(loose(word)&&loose(string).includes(loose(word))));
}
const podiumNames=['','冠军','亚军','季军'];
function rankLabel(n){return podiumNames[Number(n)]||(n?'第 '+n+' 名':'');}
function resultTerms(w) {
  return Object.values(w.results||{}).flatMap(r=>[r.status,r.preStatus,r.number,r.day,r.group,r.eventDate,r.opponent,r.rank?'第'+r.rank+'名':'',rankLabel(r.rank),...(r.awards||[]).flatMap(n=>[n,localizedAniAward(n)]),...(r.nominations||[])]);
}
function workMatches(w) {
  if(!inCategory(w,filters.category))return false;
  const people=creditsByWork.get(w.id);
  return (!filters.year || yearOf(w)===filters.year) &&
    (!filters.country || people.some(a=>a.country===filters.country)) &&
    matches(w.title, w.subtitle,...Object.values(w.linkTitles||{}), kindOf(w)==='still'?'静止画MAD 静止系':workTypes[kindOf(w)],w.mixed?'混合系 AMV 静止画MAD 静止系':'',...resultTerms(w),...(groupedWorks.get(w.id)||[]).flatMap(o=>[o.name,o.abbr,...o.aliases]),dateOf(w),...w.events.flatMap(key=>[key,db.editions?.[key]?.cohost||'']),...people.flatMap(a=>[a.name,a.sortName,...a.aliases]));
}
function byline(w,selected) {
  if(w.parts?.length){
    const parts=w.parts.map(p=>{
      const author=findAuthor(p.name);
      const name=author?`<a class="credit" href="${esc(toAuthor(author.name))}">${esc(p.name)}</a>`:esc(p.name);
      return `<span><b>P${esc(p.part)}</b> ${name}${p.lead?' <small>主催</small>':''}</span>`;
    });
    const lines=`<span class="part-credits">${parts.join('')}</span>`;
    if(selected)return lines;
    return `<details class="credits"><summary>${parts[0]} · 共 ${parts.length} 段 ${icon('arrow',14)}</summary>${lines}</details>`;
  }
  const people=creditsByWork.get(w.id);
  const html=people.map(a=>a.id?`<a class="credit" href="${esc(toAuthor(a.name))}">${esc(a.name)}</a>`:`<span class="credit">${esc(a.name)}</span>`);
  if(html.length<=3 && people.map(a=>a.name).join('、').length<=30 || html.length===1) return html.join('、');
  return `<details class="credits"><summary><span>${html[0]||''}</span>
    <span class="more-names">等 ${html.length} 人</span><span class="less-names">收起</span>${icon('arrow',14)}</summary>
    <div>${html.slice(1).join('、')}</div></details>`;
}
function typeLabel(w){
  if(w.mixed)return '混合系';
  if((w.tags||[]).some(t=>/静止[画系]|靜止[畫系]/.test(t)))return '静止画';
  return workTypes[kindOf(w)]||'MAD';
}
function reviewLink(event,r){
  const row=db.editions?.[event]?.preliminary?.entries?.[r.number];
  if(!row?.status)return '';
  const details=Object.values(row.judges||{});
  if(!details.length)return '';
  const n=details.filter(j=>j.comment).length;
  return `<button class="judge-open" type="button" data-pre-event="${esc(event)}" data-pre-number="${esc(r.number)}" aria-haspopup="dialog">初审明细${n?' · '+n+' 条评语':''}${icon('right',13)}</button>`;
}
function showReview(event,no){
  const info=db.editions?.[event]?.preliminary,row=info?.entries?.[no];
  if(!row)return;
  const grades=row.judges||{},items=Object.entries(grades);
  const score=Number.isFinite(row.score)?row.score.toFixed(1):'';
  const body=document.createElement('dialog');
  body.className='judge-dialog';body.setAttribute('aria-labelledby','judge-title');
  const tiles='ABCDEFG'.split('').map(id=>{
    const p=grades[id]?.score;
    return `<div data-points="${p??''}"><span>评委 ${id}</span><b>${Number.isFinite(p)?p.toFixed(1):'—'}</b></div>`;
  }).join('');
  body.innerHTML=`<header><span>${esc(event)} · 初审明细 · No.${esc(no)}</span><button type="button" aria-label="关闭初审明细">${icon('close',20)}</button></header>
    <div class="judge-scroll">
      <h2 id="judge-title">${esc(row.title)}</h2>
      <p class="judge-author">交稿署名　${esc(row.author)}</p>
      <div class="judge-summary">${score?`<strong>${score}</strong><span>/ 10.5</span>`:''}<b>${esc(row.status)}</b>${row.advance?`<span>${esc(row.advance)}</span>`:''}</div>
      ${items.length?`<div class="judge-grid">${tiles}</div>`:''}
      ${items.some(([,j])=>j.comment)?items.filter(([,j])=>j.comment).map(([id,s])=>`<section class="judge-comment"><h3>评委 ${esc(id)} ${Number.isFinite(s.score)?`<small>${s.score.toFixed(1)} 分</small>`:''}</h3><p>${esc(s.comment)}</p></section>`).join(''):'<p class="judge-empty">表中没有公开评语。</p>'}
      <footer><span>分数和评语按主办方公开表展示</span><a href="${esc(safe(info.source))}" rel="noopener noreferrer" target="_blank">查看原表 ${icon('up',14)}</a></footer>
    </div>`;
  document.body.appendChild(body);
  body.querySelector('header button').onclick=()=>body.close();
  body.addEventListener('click',e=>{if(e.target===body)body.close()});
  body.addEventListener('close',()=>body.remove(),{once:true});
  body.showModal();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-pre-number]');
  if(b)showReview(b.dataset.preEvent,b.dataset.preNumber);
});
function resultMeta(w,selected,board){
  if(selected===false)return '';
  const events=typeof selected==='string'&&selected?w.events.filter(n=>n===selected):w.events;
  if(!events.length)return '';
  const sections=events.map(event=>{
    const r=w.results?.[event]||{};
    const name=contestLabel(event).name;
    const isGold=event.startsWith('黄金祭 '),isMax=event.startsWith('MADMAX ');
    const status=r.status||'';
    const anipafe=db.editions?.[event]?.slug==='anipafe';
    const windRank=db.editions?.[event]?.slug==='fhhz'||event.startsWith('风华回战 ');
    const current=anipafe&&board&&board!=='all'?aniRank(r,board):0;
    const rankName=aniLists.find(([key])=>key===board)?.[1]||'综合奖';
    const position=current||r.rank;
    const podium=Boolean(podiumNames[Number(position)]);
    const place=esc(rankLabel(position));
    const ranked=position?(anipafe?esc(current?rankName:'综合奖')+' · ':'')+place:r.rankRange?`第 ${esc(r.rankRange)} 名`:'';
    const label=isGold&&r.group?r.group.trim().replace(/组*$/, '组')+(r.result?' · '+r.result:''):r.preStatus||r.result||status;
    const summary=ranked||esc(label);
    const qualifier=value=>/^(?:未入围|未入圍)$/.test(value)?'did-not-qualify':/^(?:入围|入圍|入选|入選)$/.test(value)?'qualified':'';
    const state=current&&board!=='overall'&&r.rank?`<span>综合奖 · ${esc(rankLabel(r.rank))}</span>`:(ranked||isMax)&&status&&!(anipafe&&status==='参赛')?`<span class="${qualifier(status)}">${esc(status)}</span>`:'';
    const group=uniq([!isGold&&r.group,r.section].filter(Boolean)).map(v=>`<span>${esc(v)}</span>`).join('');
    const score=r.score&&!isMax?`<span class="points">${r.preStatus?'决赛 ':''}${esc(r.score)}${/[分票%％]$/.test(r.score)?'':' 分'}</span>`:'';
    const pre=r.preScore!=null?`<span class="points pre-score">初审 ${esc(r.preScore)} 分</span>`:'';
    const teamRank=r.teamRank?`<span>团队${esc(rankLabel(r.teamRank))}</span>`:'';
    const duel=isMax&&r.opponent?`<span class="rival">VS ${esc(r.opponent)}</span>`:'';
    const day=r.day?`<span>${esc(r.day)}</span>`:'';
    const date=r.eventDate?`<time datetime="${esc(r.eventDate)}" title="展映日期">${contestDate(r.eventDate)}</time>`:'';
    const submitted=r.submittedDate?`<time datetime="${esc(r.submittedDate)}" title="交稿日期">交稿 ${contestDate(r.submittedDate)}</time>`:'';
    const serial=r.number?`<span>No.${esc(r.number)}</span>`:'';
    const info=[state,pre,score,duel,group,teamRank,day,serial,date,submitted].filter(Boolean).join('');
    const awards=(r.awards||[]).filter(n=>!current||!aniRankTerms[board]?.test(n)).map(n=>{
      const caption=anipafe?localizedAniAward(n):n;
      const source=caption===n?'':' title="'+esc(n)+'"';
      return '<span class="award-'+awardTier(n)+' '+qualifier(caption)+'"'+source+'>'+esc(caption)+'</span>';
    }).join('');
    const nominations=(r.nominations||[]).map(esc).join('、');
    const emphasis=podium?'place-title'+(!windRank&&medalEditions.has(event)?'':' place-'+position):isWin(r.result)?'victory':isGold&&['朝','夕'].includes(r.group)?r.group==='朝'?'morning':'evening':'';
    return `<section class="result-record" data-edition="${esc(event)}"${r.preStatus&&!position?` data-review="${esc(r.preStatus||'待公布')}"`:''}>
      <div class="result-heading"><a class="event-chip" href="${esc(toEvent(event))}">${esc(event)}</a>${summary?`<strong class="result-position ${emphasis} ${ranked?'':qualifier(label)}"${r.rankBasis?` title="按主办方公告列序标注"`:'' }>${summary}</strong>`:''}</div>
      ${info?`<div class="result-status">${info}</div>`:''}${reviewLink(event,r)}
      ${awards?`<div class="prize-row"><b>获奖</b><div class="medals">${awards}</div></div>`:''}
      ${nominations?`<div class="prize-row shortlist"><b>提名</b><div>${nominations}</div></div>`:''}</section>`;
  });
  return `<div class="result-stack">${sections.join('')}</div>`;
}

function missingCard(w,title,board){
  const people=w.credits.map(n=>findAuthor(n)?`<a class="credit" href="${esc(toAuthor(n))}">${esc(n)}</a>`:esc(n)).join('、');
  const {tier,badge}=cardTier(w,title,board);
  return `<article class="work no-upload${tier}"><div class="visual"><div class="cover vacant-cover" aria-label="暂无公开链接">${icon('film',23)}<span>暂无公开链接</span></div></div>
    <div class="meta"><span class="worktitle">${esc(w.title||'作品名待核实')}</span>
    <div class="attribution"><div class="byline">${people}${windTags(w,title)}</div></div>
    ${resultMeta(w,title,board)}${w.note&&!/^(链接待补|暂无公开链接|暂未收录)$/.test(w.note)?`<div class="no-source-note">${esc(w.note)}</div>`:''}</div></article>`;
}
function card(w,selected,board) {
  if(typeof board!=='string')board='';
  if(typeof selected!=='string'&&selected!==false)selected='';
  const {tier,badge}=cardTier(w,selected,board);
  const cover=safe(w.cover,true);
  const visual=`<span class="missing">${icon('film',30)}</span>${photo(cover,'cover',w.links,w.linkRoles,w.coverSources)}`;
  const linkGap=!w.links.some(l=>safe(l))?fillBadge('链接待补','目前仅有比赛展映定位，尚缺独立投稿链接'):'';
  const uploads=w.links.filter(l=>safe(l)).sort((a,b)=>sourceRank(a,w.linkRoles?.[a])-sourceRank(b,w.linkRoles?.[b]));
  const first=safe(w.titleSource)||uploads[0]||w.screenings?.[selected]||Object.values(w.screenings||{}).find(l=>safe(l));
  const title=(readOnly||w.kind==='team')?`<a class="worktitle" href="${esc(safe(first))}" rel="noopener noreferrer" target="_blank">${esc(w.title)}</a>`:
    `<button type="button" class="worktitle" data-action="editWork" data-id="${esc(w.id)}" title="${esc(w.title)}">${esc(w.title)}</button>`;
  return `<article class="work${tier}" data-work="${esc(w.id)}" data-type="${kindOf(w)}"><div class="visual">${first?`<a class="cover" href="${esc(safe(first))}" target="_blank" rel="noopener noreferrer" aria-label="打开 ${esc(w.title)}">${visual}</a>`:`<div class="cover">${visual}</div>`}
    ${badge}<span class="work-kind">${typeLabel(w)}${kindOf(w)==='collab'&&typeLabel(w)!=='合作'?' · 合作':''}</span>
    ${w.kind==='team'?'':button('editWork','编辑作品','edit','icon float',w.id)}</div>
    <div class="meta">${title}${secondaryTitles(w).map(t=>`<span class="translated-title">${esc(t)}</span>`).join('')}
    <div class="attribution"><div class="byline">${byline(w,selected)}${windTags(w,selected)}</div><time title="发布日期" ${w.published?`datetime="${esc(w.published)}"`:''}>${contestDate(w.published)||(w.year?esc(w.year)+' 年':'日期待核实')}</time></div>
    ${w.support?.length?`<div class="assists">辅助制作　${w.support.map(esc).join("、")}</div>`:""}
    ${resultMeta(w,selected,board)}<div class="linkrow">${workLinksHTML(w,uploads)}${linkGap}${(groupedWorks.get(w.id)||[]).map(orgTag).join('')}</div></div></article>`;
}
function fillBadge(text,reason){
  return text?`<span class="fill-badge" title="${esc(reason)}" aria-label="${esc(reason)}">${esc(text)}</span>`:'';
}
function authorGap(a,full=false){
  if(!a)return '';
  const mask=db.coverage?.authors?.[a.id]??(a.profiles?.length&&a.avatar?1:3);
  const list=[];
  if(mask&1)list.push(fillBadge('作品待补','作者的完整作品目录尚未核全'));
  if(mask&2)list.push(fillBadge('资料待补','个人资料尚未系统核实'));
  if(!list.length)return '';
  return full?list.join(''):`<span class="gap-column">${list.join('')}</span>`;
}
function editionGap(entry){
  const info=entry.info||{};
  const flags=db.coverage?.events?.[entry.label];
  const issues=db.coverage?.eventReasons?.[entry.label];
  if(issues?.length){
    const specific=issues.length===1&&issues[0]==='投票结果尚未核全';
    return fillBadge(specific?'票数待补':'待补',issues.join(' · '));
  }
  if(flags===0||/取消|停办|中止|未举办/.test(info.description||'')&&!entry.works.size)return '';
  return fillBadge('待补','本届比赛资料尚未核全');
}
function indexCard(row) {
  const a=row.author;
  return `<a class="entry" href="${esc(a?toAuthor(row.name):toEvent(row.name))}">
    ${a?avatar(a):`<span class="avatar">${icon('folder',25)}</span>`}
    <div><strong>${esc(row.name)}</strong><small>${a?orgsFor(a).map(o=>`<span class="member-tile">${esc(orgLabel(o))}</span>`).join(''):''}${esc([a?.country,row.count?row.count+' 部作品':a&&windGaps(a).length?windGaps(a).length+' 份交稿':'暂无作品'].filter(Boolean).join(' · '))}</small></div>${authorGap(a)}${icon('right',19)}</a>`;
}
let authorRows,activeDirectory=null;
function matchingAuthors(){
  // One searchable, sorted index per catalogue. Search never depends on mounted cards.
  if(!authorRows){
    authorRows=db.authors.map(author=>{
      const memberships=orgsFor(author).flatMap(o=>[o.abbr,o.name,...o.aliases]);
      const text=norm([author.name,author.sortName,...author.aliases,...memberships].join(' '));
      return {author,name:author.name,count:authorWorks.get(author.id).length,text,
        compact:text.replace(/[-_‐‑–—·]/g,''),letter:sortKey(author)};
    }).sort((a,b)=>letterOrder.indexOf(a.letter)-letterOrder.indexOf(b.letter)||
      zh.compare(a.author.sortName||a.name,b.author.sortName||b.name)||zh.compare(a.name,b.name));
  }
  const terms=norm(filters.q).split(' ').filter(Boolean).map(s=>[s,s.replace(/[-_‐‑–—·]/g,'')]);
  let rows=terms.length||filters.country?authorRows.filter(r=>
    (!filters.country||r.author.country===filters.country)&&terms.every(([key,alt])=>
      r.text.includes(key)||(alt&&r.compact.includes(alt)))):authorRows;
  return filters.sort==='count'?rows.slice().sort((a,b)=>b.count-a.count):rows;
}
function releaseDirectory(){
  activeDirectory?.stop();
  activeDirectory=null;
}
function authorBlocks(){
  // A block spans complete rows in all three grid layouts.
  const chunks=[],size=24;
  let observer=null;
  function group(arr){
    const html=[];
    for(let i=0;i<arr.length;i+=size){
      const rows=arr.slice(i,i+size),n=rows.length,key=chunks.length;
      chunks.push(rows);
      const heights='--rows3:'+Math.ceil(n/3)+';--rows2:'+Math.ceil(n/2)+';--rows1:'+n;
      html.push('<div class="entries author-block" data-block="'+key+'" style="'+heights+'">'+(key===0?rows.map(indexCard).join(''):'')+'</div>');
    }
    return '<div class="author-blocks">'+html.join('')+'</div>';
  }
  function mount(node){
    if(node&&!node.firstElementChild&&node.isConnected){
      node.innerHTML=chunks[Number(node.dataset.block)].map(indexCard).join('');
    }
  }
  function start(list){
    const blocks=$$('.author-block',list);
    if(!('IntersectionObserver' in window)){blocks.forEach(mount);return}
    observer=new IntersectionObserver(entries=>{
      if(!observer)return;
      for(const {target,isIntersecting,boundingClientRect:rect} of entries){
        if(isIntersecting)mount(target);
        else if(target.firstElementChild&&!target.contains(document.activeElement)){
          if(rect.height)target.style.setProperty('--last-height',rect.height+'px');
          target.replaceChildren();
        }
      }
    },{rootMargin:'760px 0px'});
    blocks.forEach(b=>observer.observe(b));
    // Keep adjacent blocks reachable with Tab even across a section boundary.
    list.onfocusin=e=>{
      const node=e.target.closest('.author-block');
      if(!node)return;
      const i=Number(node.dataset.block);
      mount(blocks[i-1]);mount(blocks[i+1]);
    };
    list.onfocusout=e=>{
      const b=e.target.closest('.author-block');
      if(b&&observer){observer.unobserve(b);observer.observe(b)}
    };
    // Only viewport width changes invalidate previously measured heights.
    let width=list.clientWidth;
    const resetWidth=()=>{
      if(width===list.clientWidth)return;
      width=list.clientWidth;
      blocks.forEach(b=>b.style.removeProperty('--last-height'));
    };
    window.addEventListener('resize',resetWidth,{passive:true});
    cleanup=()=>{list.onfocusin=list.onfocusout=null;window.removeEventListener('resize',resetWidth)};
  }
  let cleanup=()=>{};
  return {group,start,reveal:target=>mount(target.querySelector('.author-block')),stop(){
    observer?.disconnect();observer=null;cleanup();
  }};
}
function directory(rows,{label=row=>row.author,render=indexCard,unit='位',className='',blocks=null}={}) {
  const grouped=new Map();
  for (const row of rows) {
    const letter=row.letter||sortKey(label(row));
    if (!grouped.has(letter)) grouped.set(letter,[]);
    grouped.get(letter).push(row);
  }
  const links=Array.from(letterOrder,letter=>grouped.has(letter)?
    `<button type="button" data-action="letter" data-id="${letter}" aria-controls="letter-${letter}">${letter}</button>`:`<span>${letter}</span>`).join('');
  return `<div class="alphabet" role="group" aria-label="首字母索引">${links}</div>`+
    [...grouped].map(([letter,arr])=>`<section class="letter-group" id="letter-${letter}"><h2>${letter}<small>${arr.length} ${unit}</small></h2>${blocks?blocks.group(arr):`<div class="entries ${className}">${arr.map(render).join('')}</div>`}</section>`).join('');
}
function renderResults() {
  releaseDirectory();
  const list=$('#results');
  const isWorks=page==='works'||detail;
  let rows;
  if (isWorks) {
    rows=baseWorks().filter(workMatches);
    if(subject&&page==='authors'&&!filters.work&&!filters.category&&(!filters.year||filters.year==='2026')){
      for(const r of windGaps(subject)){
        const result=r.result||{};
        if(!matches(r.title,subject.name,...subject.aliases,...(r.credits||[]),windEdition,result.number,result.preStatus))continue;
        rows.push({...r,placeholder:true,events:[windEdition],results:{[windEdition]:result},year:'2026',orderDate:result.submittedDate||result.eventDate||'2026'});
      }
    }
    rows.sort((a,b)=>{
      if (filters.sort==='name') return zh.compare(a.title,b.title);
      const ad=a.orderDate||dateOf(a),bd=b.orderDate||dateOf(b);
      if(!ad||!bd)return Number(!ad)-Number(!bd);
      return zh.compare(ad,bd)*(filters.sort==='old'?1:-1);
    });
    $$('.toggle button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.action===layout));
  } else {
    if(page==='authors')rows=matchingAuthors();
    else{
      rows=[...eventWorks].filter(([name])=>matches(name)).map(([name,works])=>({name,count:works.length}));
      rows.sort((a,b)=>(filters.sort==='count'?b.count-a.count:0)||zh.compare(a.name,b.name));
    }
  }
  const filtering=Boolean(filters.work||filters.q||filters.year||filters.country);
  const count=rows.length+(isWorks?' 部作品':page==='authors'?' 位作者':' 场比赛');
  let markup=filtering?`<div class="matchline"><span role="status">找到 ${count}</span>${button('clear','清空筛选','close','plain')}</div>`:'';
  if(filters.work)markup=`<div class="matchline"><span>单件作品</span><a href="${linkFor('works')}" class="event-chip">返回作品库</a></div>`;
  if (rows.length && page==='authors'&&!detail&&filters.sort==='name') {
    if(rows.length>72)activeDirectory=authorBlocks();
    markup+=directory(rows,{blocks:activeDirectory});
  } else if (rows.length) {
    markup+=`<div class="${isWorks?'works '+layout:'entries'}">${rows.slice(0,limit).map(w=>isWorks?(w.placeholder?missingCard(w,windEdition,''):card(w)):indexCard(w)).join('')}</div>`;
    if(rows.length>limit) markup+=`<div class="more">${button('more',`查看更多（还有 ${rows.length-limit} 项）`,'arrow')}</div>`;
  }
  else if(filtering) markup+=empty('没有匹配的记录','换个关键词或调整筛选条件试试。');
  else if(subject&&!filters.category) markup+=empty('暂未收录作品','这位作者的作品还在整理中。');
  else if(subject) markup+=empty('暂未收录'+(filters.category==='collab'?'合作':workTypes[filters.category])+'作品','可以切换到其他类型查看。');
  else if(readOnly) markup+=empty('暂无记录','可在顶部切换其他栏目。');
  else if(page==='authors'&&!detail) markup+=empty('收录第一位作者','录入主显示名，也可以补充其他平台的别名。',button('addAuthor','添加作者','plus','primary'));
  else if(page==='events'&&!detail) markup+=empty('暂时没有比赛记录','收录作品时填写比赛名称，即可在这里查看。',button('addWork','收录作品','plus','primary'));
  else markup+=empty(detail?'这里还没有作品':'收录第一部作品','为一部作品保存所有发布链接，挑一张喜欢的封面。',button('addWork','收录作品','plus','primary')+button('data','导入数据','upload'));
  list.innerHTML=markup;
  activeDirectory?.start(list);
}
let busy=false;

document.addEventListener('click',e=>{
  const control=e.target.closest('[data-action]');
  if (!control || busy) return;
  const {action,id}=control.dataset;
  if (readOnly && !['more','grid','list','clear','letter','retry'].includes(action)) return;
  switch(action) {
    case 'letter': {
      const target=document.getElementById('letter-'+id);
      if(!target)break;
      for(const item of $$('.alphabet button')) item===control?item.setAttribute('aria-current','true'):item.removeAttribute('aria-current');
      activeDirectory?.reveal(target);
      target.scrollIntoView({block:'start'});
      if(pathsOn&&!detail)history.replaceState(null,'',directoryPath(page,id));
      break;
    }
    case 'clear':route();break;
    case 'more':limit+=36;renderResults();break;
    case 'grid': case 'list':
      layout=action;
      try { localStorage.setItem('mad-layout',layout); } catch { /* Keep the selection for this session. */ }
      renderResults();
      break;
    
    case 'retry':start();break;
  }
});
editor.oncancel=e=>{ if(busy) e.preventDefault(); };
function onNavigate() {if(editor.open) editor.close(); route();}
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.ctrlKey && !e.metaKey && !editor.open && $('#q') && document.activeElement!==$('#q')){
    e.preventDefault();
    $('#q').focus();
  }
});
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement&&e.target.matches('.org-banner,.band-photo')){
    if(e.target.dataset.backup){
      const url=e.target.dataset.backup,rest=JSON.parse(e.target.dataset.moreArt||'[]');
      e.target.dataset.backup=rest.shift()||'';e.target.dataset.moreArt=JSON.stringify(rest);
      e.target.src=url;return;
    }
    (e.target.closest(".org-banner")||e.target).outerHTML=blankBanner();return;
  }
  if(e.target instanceof HTMLImageElement && e.target.closest('.cover,.avatar,.edition-logo')) {
    const button=e.target.closest('.zoom-poster');
    if(button){button.disabled=true;button.removeAttribute('aria-label');button.classList.remove('zoom-poster')}
    nextImage(e.target);
  }
},true);
async function start() {
  try {
    if (staticSite) indexLibrary(window.MAD_LIBRARY);
    
    window.addEventListener('hashchange',onNavigate);
    route();
  } catch(error) {
    main.innerHTML=staticSite?empty('暂时无法读取图鉴','请检查静态图鉴的数据文件。'):empty('暂时无法读取图鉴','请确认本地服务正在运行。'+error.message,button('retry','重新连接','','primary'));
  }
}
start();
