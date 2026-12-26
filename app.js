'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const main = $('#main'), editor = $('#editor'), confirmBox = $('#confirm');
const staticSite=window.MAD_STATIC===true;
const readOnly=staticSite || !/^\/manage\/?$/.test(location.pathname);
if (staticSite) {
  $('nav a[href="/fenghua"]').href='./fenghua.html';
  $('nav a[href="/resources"]').href='./resources.html';
}
if (readOnly) $('#actions').hidden=true;
const titles = {works:'作品库', authors:'作者名录', events:'活动索引', stats:'收录统计'};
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
function avatar(a) {
  const src=safe(a.avatar,true);
  return `<span class="avatar" aria-hidden="true">${esc(Array.from(a.name)[0])}${src?`<img src="${esc(src)}" loading="lazy" referrerpolicy="no-referrer" alt="">`:''}</span>`;
}
const sorted = list => uniq(list).sort(zh.compare);
const toAuthor = name => '#author/'+encodeURIComponent(name);
const toEvent = name => '#event/'+encodeURIComponent(name);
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
  'madproducer.com':'MAD Producer','madproducer.cn':'MAD Producer','mirai-mad.com':'黄金祭','tiktok.com':'TikTok'};
function platform(link) {
  const url=safe(link);
  if (!url) return '';
  const host = new URL(url).hostname.replace(/^www\./,'');
  return domains[Object.keys(domains).find(d=>host===d || host.endsWith('.'+d))] || host;
}
function linksHTML(list) {
  const counts = new Map();
  return uniq(list).filter(link=>safe(link)).map(link=>{
    const name = platform(link);
    const n = (counts.get(name)||0)+1;
    counts.set(name,n);
    return `<a class="out" href="${esc(safe(link))}" rel="noopener noreferrer" target="_blank" title="${esc(link)}">${esc(name)}${n>1?' '+n:''}${icon('up',13)}</a>`;
  }).join('');
}
let db={authors:[],works:[]}, authorById, authorByName, eventWorks, authorWorks, creditsByWork, countries, platforms;
let page='works', detail='', subject=null, timer, layout='grid';
try { if(localStorage.getItem('mad-layout')==='list') layout='list'; } catch { /* Storage can be disabled for local previews. */ }
let filters={}, limit=36;
function indexLibrary(data) {
  if (!Array.isArray(data?.authors) || !Array.isArray(data?.works)) throw new Error('作品库格式有误');
  db=data;
  authorById=new Map(db.authors.map(a=>[a.id,a]));
  authorByName=new Map();
  for (const a of db.authors) for (const name of [a.name,...a.aliases]) authorByName.set(norm(name),a);
  eventWorks=new Map();
  authorWorks=new Map(db.authors.map(a=>[a.id,[]]));
  creditsByWork=new Map();
  for (const w of db.works) {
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
    for (const person of credits) authorWorks.get(person.id)?.push(w);
    for (const event of w.events) {
      if (!eventWorks.has(event)) eventWorks.set(event,[]);
      eventWorks.get(event).push(w);
    }
  }
  countries=sorted(db.authors.map(a=>a.country));
  platforms=sorted(db.works.flatMap(w=>w.links.map(platform)));
}
async function request(route,body) {
  const response=await fetch('/api/'+route,body===undefined ? {cache:'no-store'} :
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if (!response.ok || !data || data.error) throw new Error(data?.error||'本地服务未返回有效数据');
  indexLibrary(data);
}
function notify(text) {
  const n=$('#notice');
  clearTimeout(timer);
  n.textContent=text;
  n.classList.add('show');
  timer=setTimeout(()=>n.classList.remove('show'),3000);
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
  return [[works.length,'部作品'],[uniq(works.flatMap(w=>creditsByWork.get(w.id).map(a=>norm(a.name)))).length,'位作者'],[uniq(works.flatMap(w=>w.events)).length,'场活动'],[uniq(works.flatMap(w=>w.links.map(platform))).length,'个平台']];
}
function findAuthor(name) {
  return authorByName.get(norm(name));
}
const yearOf=w=>w.published?.slice(0,4)||w.year||'';
const dateOf=w=>w.published||w.year||'';
function route(reset=true) {
  const [raw,...parts]=location.hash.slice(1).split('/');
  try {detail=decodeURIComponent(parts.join('/'));} catch {detail='';}
  page = ({author:'authors',event:'events'})[raw]||raw;
  if (!Object.hasOwn(titles,page)) page='works';
  if (!['author','event'].includes(raw)) detail='';
  subject=page==='authors'&&detail?findAuthor(detail):null;
  if (reset) {
    filters={q:'',sort:detail||page==='works'?'recent':page==='authors'?'name':'count'};
    limit=36;
    window.scrollTo(0,0);
  }
  const heading=subject?.name||detail||titles[page];
  document.title=heading+' · MAD 图鉴';
  $$('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const addAuthor=page==='authors'&&(!detail||!subject);
  $('#actions').innerHTML=button('data','数据管理','data','subtle data')+
    button(addAuthor?'addAuthor':'addWork',addAuthor?'添加作者':'收录作品','plus','primary');
  let extras='', counts=statsLine([[db.works.length,'部作品'],[db.authors.length,'位作者'],[eventWorks.size,'场活动'],[platforms.length,'个平台']]);
  if (page==='authors'&&!detail) counts=statsLine([[db.authors.length,'位作者'],[countries.length,'个国家或地区'],[db.works.length,'部作品']]);
  if (page==='events'&&!detail) counts=statsLine([[eventWorks.size,'场活动'],[db.works.filter(w=>w.events.length).length,'部关联作品']]);
  if (page==='events') extras=`<div class="bio"><a class="out" href="https://madproducer.cn/contest" target="_blank" rel="noopener noreferrer">麦德工坊 · 赛事日历${icon('up',14)}</a></div>`;
  if (detail) {
    counts=statsLine(workCounts(baseWorks()).filter((_,i)=>i!==(page==='authors'?1:2)));
    if (subject) {
      const description=[subject.country,...subject.aliases].filter(Boolean).map(s=>`<span class="alias">${esc(s)}</span>`).join('');
      extras=`<div class="bio">${description}${linksHTML(subject.profiles)}</div>`;
    } else if (page==='authors') counts='';
  }
  main.innerHTML=`<section class="hero ${detail?'detail':''}">${detail?`<a class="crumb" href="#${page}">${icon('back',16)}${titles[page]}</a>`:''}
    <div class="title">${subject?avatar(subject):''}<h1>${esc(heading)}</h1>${subject?button('editAuthor','编辑作者','edit','icon',subject.id):''}</div>${extras}${counts}</section>
    <section id="content" aria-label="${esc(heading)}"></section>`;
  const content=$('#content');
  if (page==='stats') { content.innerHTML=statsHTML(); return; }
  if (page==='authors'&&detail&&!subject) {
    content.innerHTML=empty('这位作者尚未收录',readOnly?'可以浏览其他已收录的作者。':'添加作者后，可以在这里查看其作品与活动记录。',button('addAuthor','添加作者','plus','primary'));
    return;
  }
  const isWorks=page==='works'||detail;
  const searchHint=isWorks?'搜索作品、作者或活动':page==='authors'?'搜索作者或别名':'搜索活动名称';
  const works=baseWorks();
  const years=sorted(works.map(yearOf)).reverse();
  const networks=sorted(works.flatMap(w=>w.links.map(platform)));
  const places=page==='authors'&&!detail?countries:sorted(works.flatMap(w=>creditsByWork.get(w.id).map(a=>a.country)));
  if (!years.includes(filters.year)) filters.year='';
  if (!networks.includes(filters.platform)) filters.platform='';
  if (!places.includes(filters.country)) filters.country='';
  content.innerHTML=`<div class="tools"><label class="search">${icon('search',20)}
    <input type="search" id="q" autocomplete="off" aria-label="${searchHint}" placeholder="${searchHint}" value="${esc(filters.q)}"><kbd>/</kbd></label>
    <div class="filters">${isWorks?select('platform','全部平台',networks)+select('year','全部年份',years):''}
    ${!detail&&page!=='events'&&places.length?select('country','全部地区',places):''}
    ${select('sort','排序',isWorks?[['recent','最新发布'],['old','最早发布'],['name','按标题排序']]:[['name',page==='authors'?'字母顺序':'按名称排序'],['count','作品数优先']])}
    ${isWorks?`<div class="toggle">${button('grid','网格视图','grid','icon')}${button('list','列表视图','list','icon')}</div>`:''}</div></div>
    <div id="results"></div>`;
  $('#q').oninput=e=>{filters.q=e.target.value;limit=36;renderResults();};
  $$('[data-filter]').forEach(el=>el.onchange=()=>{filters[el.dataset.filter]=el.value;limit=36;renderResults();});
  renderResults();
}
function baseWorks() {
  if (!detail) return db.works;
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
function workMatches(w) {
  const people=creditsByWork.get(w.id);
  return (!filters.year || yearOf(w)===filters.year) && (!filters.platform || w.links.some(l=>platform(l)===filters.platform)) &&
    (!filters.country || people.some(a=>a.country===filters.country)) &&
    matches(w.title,dateOf(w),...w.events,...people.flatMap(a=>[a.name,a.sortName,...a.aliases]),...w.links.map(platform));
}
function byline(w) {
  const people=creditsByWork.get(w.id);
  const html=people.map(a=>a.id?`<a class="credit" href="${esc(toAuthor(a.name))}">${esc(a.name)}</a>`:`<span class="credit">${esc(a.name)}</span>`);
  if(html.length<=3 && people.map(a=>a.name).join('、').length<=30 || html.length===1) return html.join('、');
  return `<details class="credits"><summary><span>${html[0]||''}</span>
    <span class="more-names">等 ${html.length} 人</span><span class="less-names">收起</span>${icon('arrow',14)}</summary>
    <div>${html.slice(1).join('、')}</div></details>`;
}
function card(w) {
  const cover=safe(w.cover,true);
  const visual=`<span class="missing">${icon('film',30)}</span>${cover?`<img src="${esc(cover)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="">`:''}`;
  const first=w.links.find(l=>safe(l));
  const title=readOnly?`<strong class="worktitle">${esc(w.title)}</strong>`:
    `<button type="button" class="worktitle" data-action="editWork" data-id="${esc(w.id)}" title="${esc(w.title)}">${esc(w.title)}</button>`;
  const chips=w.events.map(event=>`<a class="event-chip" href="${esc(toEvent(event))}">${esc(event)}</a>`).join('');
  return `<article class="work"><div class="visual">${first?`<a class="cover" href="${esc(safe(first))}" target="_blank" rel="noopener noreferrer" aria-label="打开 ${esc(w.title)}">${visual}</a>`:`<div class="cover">${visual}</div>`}
    ${button('editWork','编辑作品','edit','icon float',w.id)}</div>
    <div class="meta">${title}
    <div class="attribution"><time>${esc(w.published||(w.year?w.year+' 年':'日期待核实'))}</time><div class="byline">${byline(w)}</div></div>
    <div class="linkrow">${linksHTML(w.links)}${chips}</div></div></article>`;
}
function indexCard(row) {
  const a=row.author;
  return `<a class="entry" href="${esc(a?toAuthor(row.name):toEvent(row.name))}">
    ${a?avatar(a):`<span class="avatar">${icon('folder',25)}</span>`}
    <div><strong>${esc(row.name)}</strong><small>${esc([a?.country,row.count+' 部作品'].filter(Boolean).join(' · '))}</small></div>${icon('right',19)}</a>`;
}
function directory(rows) {
  const grouped=new Map();
  for (const row of rows) {
    const letter=sortKey(row.author);
    if (!grouped.has(letter)) grouped.set(letter,[]);
    grouped.get(letter).push(row);
  }
  const links=Array.from(letterOrder,letter=>grouped.has(letter)?
    `<button type="button" data-action="letter" data-id="${letter}">${letter}</button>`:`<span>${letter}</span>`).join('');
  return `<div class="alphabet" aria-label="首字母索引">${links}</div>`+
    [...grouped].map(([letter,arr])=>`<section class="letter-group" id="letter-${letter}"><h2>${letter}<small>${arr.length} 位</small></h2><div class="entries">${arr.map(indexCard).join('')}</div></section>`).join('');
}
function renderResults() {
  const list=$('#results');
  const isWorks=page==='works'||detail;
  let rows;
  if (isWorks) {
    rows=baseWorks().filter(workMatches);
    rows.sort((a,b)=>{
      if (filters.sort==='name') return zh.compare(a.title,b.title);
      if (!dateOf(a) || !dateOf(b)) return Number(!dateOf(a))-Number(!dateOf(b));
      return zh.compare(dateOf(a),dateOf(b))*(filters.sort==='old'?1:-1);
    });
    $$('.toggle button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.action===layout));
  } else {
    rows=page==='authors'?db.authors.filter(a=>matches(a.name,a.sortName,...a.aliases)&&(!filters.country||a.country===filters.country))
      .map(a=>({name:a.name,author:a,count:authorWorks.get(a.id).length})):
      [...eventWorks].filter(([name])=>matches(name)).map(([name,works])=>({name,count:works.length}));
    rows.sort((a,b)=>(filters.sort==='count'?b.count-a.count:0)||(a.author?compareAuthors(a.author,b.author):zh.compare(a.name,b.name)));
  }
  const filtering=Boolean(filters.q||filters.year||filters.platform||filters.country);
  const count=rows.length+(isWorks?' 部作品':page==='authors'?' 位作者':' 场活动');
  let markup=filtering?`<div class="matchline"><span role="status">找到 ${count}</span>${button('clear','清空筛选','close','plain')}</div>`:'';
  if (rows.length && page==='authors'&&!detail&&filters.sort==='name') {
    markup+=directory(rows);
  } else if (rows.length) {
    markup+=`<div class="${isWorks?'works '+layout:'entries'}">${rows.slice(0,limit).map(isWorks?card:indexCard).join('')}</div>`;
    if(rows.length>limit) markup+=`<div class="more">${button('more',`查看更多（还有 ${rows.length-limit} 项）`,'arrow')}</div>`;
  } else if(filtering) markup+=empty('没有匹配的记录','换个关键词或调整筛选条件试试。');
  else if(readOnly) markup+=empty('暂无记录','可在顶部切换其他栏目。');
  else if(page==='authors'&&!detail) markup+=empty('收录第一位作者','录入常用署名，也可以补充其他平台的别名。',button('addAuthor','添加作者','plus','primary'));
  else if(page==='events'&&!detail) markup+=empty('暂时没有活动记录','收录作品时填写活动名称，即可在这里查看。',button('addWork','收录作品','plus','primary'));
  else markup+=empty(detail?'这里还没有作品':'收录第一部作品','为一部作品保存所有发布链接，挑一张喜欢的封面。',button('addWork','收录作品','plus','primary')+button('data','导入数据','upload'));
  list.innerHTML=markup;
}
function statsHTML() {
  function panel(title,values,unit) {
    const histogram=new Map();
    for (const key of values) histogram.set(key,(histogram.get(key)||0)+1);
    const bars=[...histogram].sort((a,b)=>b[1]-a[1]||zh.compare(a[0],b[0]));
    return `<section class="panel"><h2>${title}</h2><div class="statsrows">${bars.map(([key,count])=>`<div class="stat"><span>${esc(key)}</span><b>${count} ${unit}</b><progress max="${bars[0][1]}" value="${count}"></progress></div>`).join('')||'<p>尚无记录</p>'}</div></section>`;
  }
  return `<div class="stats">${panel('各平台作品',db.works.flatMap(w=>uniq(w.links.map(platform))),'部')}
    ${panel('作者所在国家或地区',db.authors.map(a=>a.country||'未填写'),'人')}
    ${panel('作品年份',db.works.map(w=>yearOf(w)||'未填写'),'部')}
    ${panel('参与活动',db.works.flatMap(w=>uniq(w.events)),'部')}</div>`;
}

function field(label,name,value='',hint='',required=false,multi=false) {
  const attrs=`name="${name}" placeholder="${esc(hint)}" ${required?'required':''}`;
  return `<label class="field"><span>${label}${required?'<em> *</em>':''}</span>`+
    (multi?`<textarea rows="${name==='links'?3:2}" ${attrs}>${esc(value)}</textarea>`:`<input ${attrs} value="${esc(value)}">`)+'</label>';
}
let busy=false;
function dialog(title,body,buttons) {
  editor.innerHTML=`<form><header><h2 id="dialogTitle">${esc(title)}</h2>${button('cancel','关闭','close','icon')}</header>
    <div class="formbody">${body}<p id="error" role="alert"></p></div><footer>${buttons}</footer></form>`;
  if(!editor.open) editor.showModal();
  $('.formbody',editor).scrollTop=0;
}
function confirmAction(title,message,agree,danger=false) {
  return new Promise(resolve=>{
    confirmBox.innerHTML=`<form method="dialog"><div class="ask"><h2 id="confirmTitle">${esc(title)}</h2><p>${esc(message)}</p></div>
    <footer><button value="cancel" autofocus>取消</button><button class="${danger?'red':'primary'}" value="ok">${esc(agree)}</button></footer></form>`;
    confirmBox.returnValue='';
    confirmBox.onclose=()=>resolve(confirmBox.returnValue==='ok');
    confirmBox.showModal();
  });
}
function showError(message) {
  const target=$('#error');
  if (!target || !editor.open) return notify(message);
  target.textContent=message;
  target.scrollIntoView({block:'nearest'});
}
async function save(routeName,data,success,done) {
  if (readOnly || busy) return;
  busy=true;
  const form=$('form',editor);
  if(form) form.setAttribute('aria-busy','true');
  try {
    await request(routeName,data);
    editor.close();
    const next=done?.();
    if(next && next!==location.hash) location.hash=next;
    else route(false);
    notify(success);
  } catch(e) { showError(e.message); }
  finally { busy=false; form?.removeAttribute('aria-busy'); }
}
function splitLines(str) { return uniq(str.split(/[\r\n]+/).map(s=>s.trim())); }
function splitList(str) { return uniq(str.split(/[\r\n,，、]+/).map(s=>s.trim())); }
function saveButtons(item,type) {
  return `${item?button('delete','删除','','danger',item.id):''}
    ${type==='work'&&item&&db.works.length>1?button('merge','合并','merge','soft',item.id):''}
    <div class="grow"></div>${button('cancel','取消')}<button class="primary" type="submit">保存</button>`;
}
function editAuthor(item,after) {
  const name=item?.name || (page==='authors'&&detail&&!subject?detail:'');
  dialog(item?'编辑作者':'添加作者',
    field('署名','name',name,'作者常用的名字',true)+
    field('排序名','sortName',item?.sortName,'可填写拼音或拉丁字母署名')+
    field('其他署名','aliases',item?.aliases.join('\n'),'每行一个别名',false,true)+
    field('国家或地区','country',item?.country,'未知可留空')+
    field('头像','avatar',item?.avatar,'留空时优先获取哔哩哔哩主页头像')+
    field('个人主页','profiles',item?.profiles.join('\n'),'每行一个主页链接',false,true),
    saveButtons(item,'author'));
  const form=$('form',editor);
  form.dataset.type='author';
  form.onsubmit=async e=>{
    e.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    const data={id:item?.id,name:values.name.trim(),country:values.country.trim(),aliases:splitLines(values.aliases),profiles:splitLines(values.profiles)};
    data.avatar=values.avatar.trim();
    data.sortName=values.sortName.trim();
    if(data.avatar&&!safe(data.avatar)&&data.avatar!==item?.avatar) return showError('请使用完整的头像网址。');
    if(!data.name) return showError('请填写作者署名。');
    if(data.profiles.some(link=>!safe(link))) return showError('个人主页请使用完整的网页链接。');
    await save('author',data,'作者资料已保存',()=>{
      if(after) {
        const author=findAuthor(data.name);
        if(author) queueMicrotask(()=>after(author));
      } else if(page==='authors'&&detail) return toAuthor(data.name);
    });
  };
  $('input[name="name"]',form).focus();
}
function workFormData(form) {
  const fields=new FormData(form);
  const published=fields.get('published').trim();
  return {
    title:fields.get('title').trim(), authors:fields.getAll('authors'),cover:fields.get('cover').trim(),
    credits:splitLines(fields.get('credits')),published,
    links:splitLines(fields.get('links')),events:splitList(fields.get('events')),year:published.slice(0,4)||fields.get('year').trim()
  };
}
function editWork(item,draft) {
  const w=draft||item||{authors:subject?[subject.id]:[],links:[],events:page==='events'&&detail?[detail]:[]};
  const people=[...db.authors].sort((a,b)=>Number(w.authors.includes(b.id))-Number(w.authors.includes(a.id)) || zh.compare(a.name,b.name));
  const picker=`<fieldset><legend>作者 <em>*</em></legend>
    <div class="picker-head">${people.length>5?'<input type="search" aria-label="筛选作者" placeholder="搜索作者或别名" id="authorSearch">':''}
    ${button('quickAuthor','添加作者','plus','plain')}</div>
    <div class="picker">${people.map(a=>`<label><input type="checkbox" name="authors" value="${esc(a.id)}" ${w.authors.includes(a.id)?'checked':''}>${esc(a.name)}</label>`).join('')||'<small>请先添加一位作者</small>'}</div></fieldset>`;
  dialog(item?'编辑作品':'收录作品',field('作品标题','title',w.title,'原站标题',true)+picker+
    field('其他合作署名','credits',(w.credits||[]).join('\n'),'每行一人，仅记录本作署名',false,true)+
    field('原站链接','links',w.links.join('\n'),'每行一个，可同时填写多个平台',true,true)+
    field('封面','cover',w.cover,'图片网址，可留空')+
    '<div class="split">'+field('年份','year',yearOf(w),'如 2026')+
    `<label class="field"><span>发布日期</span><input type="date" name="published" value="${esc(w.published)}"></label></div>`+
    field('参与活动','events',w.events.join('，'),'多个活动用逗号分隔'),
    saveButtons(item,'work'));
  const form=$('form',editor);
  form.dataset.type='work';
  const date=form.elements.published,year=form.elements.year;
  date.oninput=()=>{
    if(date.value) year.value=date.value.slice(0,4);
    year.readOnly=Boolean(date.value);
  };
  date.oninput();
  const search=$('#authorSearch');
  if (search) search.oninput=()=>{
    const word=norm(search.value);
    $$('.picker input',form).forEach(el=>{
      const author=authorById.get(el.value);
      el.parentElement.hidden=!norm([author.name,...author.aliases].join(' ')).includes(word);
    });
  };
  $('[data-action="quickAuthor"]',form).onclick=()=>{
    const partial=workFormData(form);
    editAuthor(undefined,author=>{
      if(!partial.authors.includes(author.id)) partial.authors.push(author.id);
      editWork(item,partial);
    });
    editor.addEventListener('close',()=>{
      if(!busy && !editor.open) editWork(item,partial);
    },{once:true});
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const data=workFormData(form);
    if(item) data.id=item.id;
    if(!data.title || !data.authors.length) return showError('请填写标题并选择至少一位作者。');
    if(!data.links.length || data.links.some(link=>!safe(link))) return showError('请填写完整的原站链接，每行一个。');
    if(data.year && !/^[12]\d{3}$/.test(data.year)) return showError('请填写四位年份。');
    if(data.cover && !safe(data.cover) && data.cover!==item?.cover) return showError('请使用完整的封面网址。');
    await save('work',data,item?'作品已更新':'作品已收录');
  };
  $('input[name="title"]',form).focus();
}
async function removeRecord(id) {
  const type=$('form',editor).dataset.type;
  const item=type==='work'?db.works.find(w=>w.id===id):authorById.get(id);
  if(!item) return;
  const accepted=await confirmAction('确认删除',`确定从图鉴中删除「${item.title||item.name}」？此操作无法撤销。`,'删除',true);
  if(accepted) await save('delete',{type,id},'已删除',()=>type==='author'?'#authors':null);
}
function mergeWork(target) {
  const work=db.works.find(w=>w.id===target);
  const others=db.works.filter(w=>w.id!==target);
  others.sort((a,b)=>Number(norm(b.title)===norm(work.title))-Number(norm(a.title)===norm(work.title)) || zh.compare(a.title,b.title));
  dialog('合并作品',`<p class="hint">保留「${esc(work.title)}」，将另一条记录的链接合入此作品。</p>
    <input type="search" placeholder="搜索标题、作者或链接" aria-label="搜索待合并作品" id="mergeSearch">
    <div class="mergeList"></div>`,button('editWork','返回编辑','back','soft',target)+'<div class="grow"></div><button class="primary">合并作品</button>');
  const form=$('form',editor);
  function list() {
    const q=norm($('#mergeSearch').value);
    const matches=others.filter(w=>norm([w.title,...w.links,...w.authors.map(id=>authorById.get(id)?.name)].join(' ')).includes(q));
    $('.mergeList').innerHTML=matches.map(w=>`<label><input name="source" type="radio" value="${esc(w.id)}" required><span>${esc(w.title)}<small>${esc(w.authors.map(id=>authorById.get(id)?.name).join('、'))} · ${esc(w.links.map(platform).join('、'))}</small></span></label>`).join('')||'<p>没有匹配的作品</p>';
  }
  list();
  $('#mergeSearch').oninput=list;
  form.onsubmit=async e=>{
    e.preventDefault();
    const source=new FormData(form).get('source');
    if(!source) return showError('选择一条需要合并的记录。');
    const other=db.works.find(w=>w.id===source);
    if(await confirmAction('确认合并',`合并后将保留「${work.title}」，移除「${other.title}」的单独记录。`,'确认合并'))
      await save('merge',{source,target},'已合并作品');
  };
}
function manageData() {
  dialog('数据管理',`<p class="hint">当前收录 ${db.authors.length} 位作者，${db.works.length} 部作品。</p>
    <a class="fileaction" href="/api/export" download="MAD图鉴.json">${icon('down',23)}<div><strong>导出 JSON</strong><small>备份作者、封面地址和作品链接</small></div>${icon('right')}</a>
    <a class="fileaction" href="/api/pages.zip" download="mad-atlas-pages.zip">${icon('down',23)}<div><strong>导出静态网站</strong><small>适用于 GitHub Pages，包含图鉴与风华回战进度快照</small></div>${icon('right')}</a>
    <label class="fileaction">${icon('upload',23)}<div><strong>导入 JSON</strong><small>选择从图鉴导出的数据文件</small></div>${icon('right')}<input type="file" accept=".json,application/json" id="file" class="sr"></label>
    <p class="hint">导入会按署名或别名匹配作者，按原站链接匹配作品。新链接会添加到已有记录中。</p>`,
    button('exit','退出本地服务','','danger')+'<div class="grow"></div>'+button('cancel','完成','','primary'));
  $('#file').onchange=async e=>{
    const file=e.target.files[0];
    if(!file) return;
    try {
      const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      if(!Array.isArray(data?.authors)||!Array.isArray(data?.works)) return showError('文件需要包含 authors 和 works 两个数组。');
      if(await confirmAction('确认导入',`即将导入 ${data.authors.length} 位作者和 ${data.works.length} 部作品。`,'导入'))
        await save('import',data,'数据已导入',()=>'#works');
    } catch {showError('读取文件失败，请选择有效的 JSON 文件。');}
    finally { e.target.value=''; }
  };
}
async function exitService() {
  if (readOnly) return;
  if (!await confirmAction('退出本地服务','图鉴和风华回战提醒将同时停止。再次打开本地程序即可恢复。','退出',true)) return;
  busy=true;
  try {
    const res=await fetch('/api/exit',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    const reply=await res.json().catch(()=>({}));
    if (!res.ok || reply?.error) throw new Error(reply?.error||'退出失败，请稍后再试。');
    editor.close();
    $('#actions').replaceChildren();
    main.innerHTML=empty('本地服务已停止','重新启动本地程序后即可继续使用。',button('retry','重新连接','','primary'));
    window.removeEventListener('hashchange',onNavigate);
  } catch (e) {showError(e.message);}
  finally {busy=false;}
}
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-action]');
  if (!control || busy) return;
  const {action,id}=control.dataset;
  if (readOnly && !['more','grid','list','clear','letter','retry'].includes(action)) return;
  switch(action) {
    case 'letter':document.getElementById('letter-'+id)?.scrollIntoView({block:'start'});break;
    case 'clear':route();break;
    case 'more':limit+=36;renderResults();break;
    case 'grid': case 'list':
      layout=action;
      try { localStorage.setItem('mad-layout',layout); } catch { /* Keep the selection for this session. */ }
      renderResults();
      break;
    case 'addWork':editWork();break;
    case 'editWork':editWork(db.works.find(w=>w.id===id));break;
    case 'addAuthor':editAuthor();break;
    case 'editAuthor':editAuthor(authorById.get(id));break;
    case 'cancel':editor.close();break;
    case 'merge':mergeWork(id);break;
    case 'delete':removeRecord(id);break;
    case 'data':manageData();break;
    case 'exit':exitService();break;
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
  if(e.target instanceof HTMLImageElement && e.target.closest('.cover,.avatar')) e.target.remove();
},true);
async function start() {
  try {
    if (staticSite) indexLibrary(window.MAD_LIBRARY);
    else await request('library');
    window.addEventListener('hashchange',onNavigate);
    route();
  } catch(error) {
    main.innerHTML=staticSite?empty('暂时无法读取图鉴','请检查静态图鉴的数据文件。'):empty('暂时无法读取图鉴','请确认本地服务正在运行。'+error.message,button('retry','重新连接','','primary'));
  }
}
start();
