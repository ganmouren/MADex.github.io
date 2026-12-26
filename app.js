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
function thumbnail(src,format) {
  if(!/^https:\/\/i\d+\.hdslb\.com\/bfs\/(?:face|archive)\/[\w.-]+\.(?:png|jpe?g|webp)(?:@[\w.-]+)?$/i.test(src))return src;
  return src.split('@')[0]+(format==='avatar'?'@128w_128h_1c.webp':'@640w_360h_1c.webp');
}
function photo(src,format){
  const small=thumbnail(src,format);
  return `<img src="${esc(small)}" ${small!==src?`data-full="${esc(src)}"`:''} loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="">`;
}
function avatar(a) {
  const src=safe(a.avatar,true);
  return `<span class="avatar" aria-hidden="true">${esc(Array.from(a.name)[0])}${src?photo(src,'avatar'):''}</span>`;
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
  'madproducer.com':'MAD Producer','madproducer.cn':'MAD Producer','mirai-mad.com':'黄金祭','tiktok.com':'TikTok','note.com':'note','twipla.jp':'TwiPla','hakoniwa-creatorsring.hateblo.jp':'官网'};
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
let db={authors:[],works:[]}, authorById, authorByName, eventWorks, authorWorks, creditsByWork, countries;
let series=[],teams=[],affiliations=new Map(),groupedWorks=new Map();
const orgsFor=a=>affiliations.get(a.id)||[];
let page='works', detail='', subject=null, timer, layout='grid';
try { if(localStorage.getItem('mad-layout')==='list') layout='list'; } catch { /* Storage can be disabled for local previews. */ }
let filters={}, limit=36;
function indexLibrary(data) {
  if (!Array.isArray(data?.authors) || !Array.isArray(data?.works)) throw new Error('作品库格式有误');
  series=data.works.filter(w=>w.kind==='team');
  db={...data,works:data.works.filter(w=>w.kind!=='team')};
  teams=[...(data.organizations||[])].sort((a,b)=>compareAuthors(orgOrder(a),orgOrder(b)));
  affiliations=new Map(db.authors.map(a=>[a.id,teams.filter(o=>o.members.includes(a.id))]));
  groupedWorks=new Map(data.works.map(w=>[w.id,teams.filter(o=>o.works.includes(w.id))]));
  authorById=new Map(db.authors.map(a=>[a.id,a]));
  authorByName=new Map();
  for (const a of db.authors) for (const name of [a.name,...a.aliases]) authorByName.set(norm(name),a);
  eventWorks=new Map();
  authorWorks=new Map(db.authors.map(a=>[a.id,[]]));
  creditsByWork=new Map();
  for (const w of data.works) {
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
  return [[works.length,'部作品'],[uniq(works.flatMap(w=>creditsByWork.get(w.id).map(a=>norm(a.name)))).length,'位作者'],[uniq(works.flatMap(w=>w.events)).length,'场比赛']];
}
function findAuthor(name) {
  return authorByName.get(norm(name));
}
const toOrg=id=>'#org/'+encodeURIComponent(id);
const orgLabel=o=>o.abbr||o.name;
const spelling={emc:'Rishi Zu',savs:'Xidian Shaini Shipin Zu',pldj:'Penglai Dianji',trmad:'Tianran MAD Zu'};
const orgOrder=o=>({name:orgLabel(o),sortName:spelling[o.id]||orgLabel(o)});
const orgTag=o=>`<a class="org-pill" href="${esc(toOrg(o.id))}">${esc(orgLabel(o))}${icon('right',12)}</a>`;
function fieldsForAuthor(a) {
  const badges=orgsFor(a).map(orgTag).join('');
  return `<div class="profile-info">
    ${badges?`<div class="profile-group"><span class="keylabel">组织</span>${badges}</div>`:''}
    ${a.aliases.length?`<div class="profile-alias"><span class="keylabel">别名</span>${a.aliases.map(n=>esc(n)).join('、')}</div>`:''}
    <div class="profile-links">${a.country?`<span>${esc(a.country)}</span>`:''}${linksHTML(a.profiles)}</div>
  </div>`;
}
const workTypes={amv:'AMV',still:'静止画',collab:'合作'};
function kindOf(w){
  if (w.kind==='collab'||w.kind==='team')return 'collab';
  if (w.mixed)return 'still';
  if (Object.hasOwn(workTypes,w.kind))return w.kind;
  return w.authors.length>1 || (w.credits||[]).length>0 || /MEP/i.test(w.title)?'collab':'still';
}
function categoryTabs(works) {
  if(page!=='works'&&!subject)return '';
  const entries=subject?[['amv','AMV'],['still','静止画MAD'],['collab','参与合作']]:[['','全部'],...Object.entries(workTypes)];
  const totals=Object.fromEntries(Object.keys(workTypes).map(k=>[k,works.filter(w=>kindOf(w)===k).length]));
  if(subject&&filters.category===undefined) {
    const preferred=['still','amv','collab'].find(k=>totals[k])||'still';
    filters.category=preferred;
  }
  return `<div class="org-tabs author-types work-types${subject?' personal-tabs':''}" role="group" aria-label="作品类型">${entries.map(([value,label])=>{
     const count=value?totals[value]:works.length;
     return `<button type="button" data-category="${value}" aria-pressed="${(filters.category||'')===value}">${label}<b>${count}</b></button>`;
  }).join('')}</div>`;
}
function orgCard(o) {
  return `<a class="entry org-entry" href="${esc(toOrg(o.id))}">
       ${avatar(o)}<div><strong>${esc(orgLabel(o))}</strong>${o.abbr&&o.abbr!==o.name?`<span class="abbr">${esc(o.name)}</span>`:''}
       <small>${esc(o.summary)}</small>${o.members.length?`<div class="org-note">${o.members.length} 位署名作者　${o.works.length} 部合作</div>`:''}</div>${icon('right',17)}</a>`;
}
function renderOrg(detail) {
  const org=teams.find(o=>norm(o.id)===norm(detail)||norm(o.abbr)===norm(detail));
  const teamLink='https://madproducer.cn/org';
  const anchor=(url,txt)=>safe(url)?`<a class="out" href="${esc(safe(url))}" target="_blank" rel="noopener noreferrer">${esc(txt)}${icon('up',14)}</a>`:'';
  if(!org) {
    document.title='组织 · MAD 图鉴';
    main.innerHTML=`<section class="hero"><div class="title"><h1>组织</h1></div>
      <div class="bio">${anchor(teamLink,'麦德工坊 · MAD 组织')}</div></section>
      <section class="tools"><label class="search">${icon('search',20)}
      <input id="q" type="search" autocomplete="off" placeholder="搜索组织名称或简称" aria-label="搜索组织名称或简称"><kbd>/</kbd></label></section>
      <section id="teams" aria-label="组织名录"></section>`;
    function findTeams(){
      filters.q=$('#q').value;
      const found=teams.filter(o=>matches(o.name,o.id,o.abbr,o.summary,...o.aliases));
      $('#teams').innerHTML=found.length?directory(found,{label:orgOrder,render:orgCard,unit:'个组织',className:'org-list'}):
        '<p class="hint">没有找到符合条件的组织。</p>';
    }
    $('#q').oninput=findTeams;findTeams();return;
  }
  const people=org.members.map(id=>authorById.get(id)).filter(Boolean).sort(compareAuthors);
  const worklist=[...db.works,...series].filter(w=>org.works.includes(w.id)).sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
  const members=new Set(org.members);
  const catalogue=db.works.filter(w=>w.authors.some(id=>members.has(id))&&!org.works.includes(w.id)).sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
  document.title=orgLabel(org)+' · MAD 图鉴';
  const profile=uniq(org.profiles).map((link,i)=>anchor(link,i?'相关主页':org.id==='tbmt'?'荆棘鸟_Official':'组织主页')).join('');
  const ref=org.id!=='tbmt'&&org.source&&org.source!==org.profiles[0]?anchor(org.source,org.id==='hakoniwa'?'活动介绍':'麦德工坊介绍'):'';
  const tabs=[['group','组织作品',worklist],['people','署名作者',people],['edits','作者作品',catalogue]].filter(t=>t[2].length);
  main.innerHTML=`<section class="hero detail group-header"><a class="crumb" href="#orgs">${icon('back',16)}组织</a>
    <div class="title">${avatar(org)}<h1>${esc(orgLabel(org))}</h1></div>
    <p>${esc([(org.name!==orgLabel(org)?org.name:''),org.summary].filter(Boolean).join(' · '))}</p>
    <div class="bio">${profile}${ref}</div></section>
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
function chooseGroup(checked,label) {
  if(!teams.length)return '';
  return `<fieldset class="org-picker"><legend>${esc(label)}</legend><div class="picker">${teams.map(o=>`<label><input name="orgs" type="checkbox" value="${esc(o.id)}" ${checked.includes(o.id)?'checked':''}>${esc(orgLabel(o))}</label>`).join('')}</div></fieldset>`;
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
    const list=[...(ed.announcements||[])].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    return section('比赛公告',list.filter(a=>a.date),'announcements')+section('赛事资料',list.filter(a=>!a.date),'announcements');
  }
  const list=ed.collections||[];
  return section('比赛合集',list.filter(a=>!a.daily),'collection-links')+
    section(group.name==='蔷薇宴'?'分辑':'分日展映',list.filter(a=>a.daily),'daily-links');
}
function matchWorks(edition,round){
  return [...round.left,...round.right].map(p=>edition.works.get(p.workId)).filter(Boolean);
}
function matchSlot(player,edition,m){
  const work=edition.works.get(player.workId);
  if(work)return card(work,false);
  if(!player.title&&m.status?.includes('未交稿'))return `<div class="unlisted-slot"><span>未交稿</span></div>`;
  return `<div class="unlisted-slot" aria-label="暂未收录 ${esc(player.title)} ${esc(player.author)}">
    <div class="slot-mark">${icon('film',19)}<span>暂未收录</span></div>
    <div class="slot-info">${player.title?`<strong>${esc(player.title)}</strong>`:''}${player.author?`<span>${esc(player.author)}</span>`:''}</div>
  </div>`;
}
function matchCard(edition,m){
  const team=!!(m.leftLabel||m.rightLabel);
  const extent=Math.max(m.left.length,m.right.length);
  const date=m.eventDate?`<time datetime="${esc(m.eventDate)}">${contestDate(m.eventDate)}</time>`:'';
  const round=m.round?`<span>第 ${esc(m.round)} 场</span>`:'';
  const group=[m.group,m.status].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join('');
  const side=key=>{
    const players=m[key], player=players[0];
    const work=edition.works.get(player.workId);
    const person=work&&work.authors.length===1?authorById.get(work.authors[0]):null;
    const label=m[key+'Label']||player.author||person?.name;
    const heading=person&&!team?`<a href="${esc(toAuthor(person.name))}">${esc(label)}</a>`:esc(label);
    const votes=Number.isInteger(player.votes)?`<b class="votes">${player.votes}<small>票</small></b>`:'';
    const verdict=m.status?'':m.winner==='draw'?'平':m.winner===key?'胜':m.winner?'负':'';
    const outcome=verdict?`<span class="verdict ${verdict==='胜'?'winner':''}">${verdict}</span>`:'';
    const track=player.group&&player.group!==m.group?`<span class="match-track">${esc(player.group)}</span>`:'';
    return `<div class="match-side ${key}" style="grid-row:1/span ${extent+1}">
      <div class="side-heading"><strong>${heading}</strong>${track}${outcome}${votes}</div>
      ${players.map(x=>matchSlot(x,edition,m)).join('')}</div>`;
  };
  return `<section class="match-round ${team?'team-match':'solo-match'}" aria-label="${esc(edition.label+' '+m.day)}">
    <header class="round-heading"><h2>${esc(m.day)}</h2>${round}${group}${team?'<span>按组计票</span>':''}${date}</header>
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
      fields.push(work.title);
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
    main.innerHTML=empty('未找到这一届比赛','可以从目录选择比赛和年份。','<a class="out" href="#events">全部比赛</a>');
    return;
  }
  const ed=edition?.info||{};
  const mode=ed.matches?.length?'matches':'works';
  const tab=section&&ed[section]?.length?section:'works';
  const link=(g,y,k='works')=>{
    const target=g.editions.get(y);
    return esc(toEvent(target.label)+(k!=='works'&&target.info[k]?.length?'/'+k:''));
  };
  const yearLink=(g,y,selected=false)=>{
    const n=g.editions.get(y).works.size;
    return `<a class="tour-year" href="${link(g,y,tab)}" ${selected?'aria-current="page"':''} aria-label="${esc(g.name)} ${esc(y)}，${n} 部作品">${esc(y||'未标年份')}${detail?'':`<span>${n} 部</span>`}</a>`;
  };
  const calendar=`<a class="out" href="https://madproducer.cn/event" target="_blank" rel="noopener noreferrer">麦德工坊 · 赛事日历${icon('up',14)}</a>`;
  const sum=[...groups.values()].reduce((n,g)=>n+g.editions.size,0);
  const title=edition?.label||'MAD 比赛';
  const linkToMonitor=title==='风华回战 2026'?`<a class="monitor-local" href="${staticSite?'./fenghua.html':'/fenghua'}">交稿与初审${icon('right',13)}</a>`:'';
  const nav=active&&active.editions.size>1?`<div class="tour-years tour-nav" role="navigation" aria-label="选择比赛年份">${years(active).map(y=>yearLink(active,y,y===current)).join('')}</div>`:'';
  const choices=edition?[[mode==='matches'?'对阵':'参赛作品','works'],['公告','announcements'],['合集','collections']].filter(([,k])=>k==='works'||ed[k]?.length):[];
  const sections=choices.map(([txt,k])=>`<a href="${link(active,current,k)}" data-section="${k}" ${tab===k?'aria-current="page"':''}>${txt}${k!=='works'?`<span>${ed[k].length}</span>`:''}</a>`).join('');
  const toolbar=detail?`<div class="contest-bar">${nav}<div class="contest-switch" role="navigation" aria-label="${esc(title)} 内容">${sections}</div></div>`:'';
  const overview=detail?`<div class="edition-summary">${period(ed)}${linkToMonitor}</div>`:
    `<div class="bio">${calendar}</div>${statsLine([[groups.size,'项赛事'],[sum,'届比赛'],[allWorks.size,'部作品']])}`;
  const hint=detail?'搜索作品或作者':'搜索比赛名称或年份';
  const sortOptions=!detail?[['new','最新届次'],['count','作品数优先'],['name','按名称排序']]:
    mode==='matches'?[['order','按展映顺序'],['reverse','按展映倒序']]:
    [['order','按比赛顺序'],['recent','最新发布'],['old','最早发布'],['name','按标题排序']];
  const canFilter=!detail||mode==='matches'||edition.works.size>4;
  const tools=canFilter?`<div class="tools ${mode==='matches'?'match-tools':''}">
    <label class="search">${icon('search',20)}<input type="search" id="q" aria-label="${hint}" placeholder="${hint}" autocomplete="off"><kbd>/</kbd></label>
    <div class="tour-controls"><label class="select">${icon('sort',16)}<select id="tour-sort" aria-label="排序">${options(sortOptions)}</select>${icon('arrow',15)}</label></div></div>`:'';
  if(detail){
    const path=link(active,current,tab);
    if(location.hash!==path)history.replaceState(null,'',path);
    document.title=title+' · MAD 图鉴';
  }
  main.innerHTML=`<section class="hero ${detail?'detail edition-hero':''}">
    ${detail?`<a class="crumb" href="#events">${icon('back',16)}MAD 比赛</a>`:''}
    <div class="title"><h1>${esc(title)}</h1></div>${overview}</section>
    <section id="content" class="tournaments" aria-label="${esc(title)}">${toolbar}${tab==='works'?tools:''}<div id="results"></div></section>`;
  const q=$('#q'),sort=$('#tour-sort'),results=$('#results');
  if(tab!=='works'){
    results.innerHTML=contestMaterials(active,ed,tab);
    return;
  }
  function tile(g,term){
    const shown=years(g).filter(y=>compactContest(g.name+y).includes(term));
    const mark=`<span class="tour-mark" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3H18V8a6 6 0 0 1-12 0V3ZM6 5H2v1a5 5 0 0 0 5 5M18 5h4v1a5 5 0 0 1-5 5M12 14v4M9 18h6l1 3H8l1-3Z"/></svg></span>`;
    return `<article class="tour-card"><div class="event-row">
      <div class="entry">${mark}<div><strong>${esc(g.name)}</strong>${contestIntro.has(g.name)?`<small class="series-intro">${esc(contestIntro.get(g.name))}</small>`:''}</div></div>
      <div class="tour-years">${shown.map(y=>yearLink(g,y)).join('')}</div></div></article>`;
  }
  function render(){
    const term=compactContest(q?.value);
    const words=norm(q?.value).split(' ').map(compactContest).filter(Boolean);
    const order=sort?.value||'order';
    let markup='',count=0;
    if(!detail){
      const rows=[...groups.values()].filter(g=>years(g).some(y=>compactContest(g.name+y).includes(term)));
      const latest=g=>g.editions.get(years(g)[0]).info.start||years(g)[0]||'';
      rows.sort((a,b)=>(order==='count'?b.works.size-a.works.size:order==='new'?latest(b).localeCompare(latest(a)):0)||zh.compare(a.name,b.name));
      count=rows.length;
      markup=`<div class="entries event-list">${rows.map(g=>tile(g,term)).join('')}</div>`;
    }else if(mode==='matches'){
      const matches=editionMatches(edition,words,order);
      count=matches.length;
      markup=`<div class="match-list">${matches.join('')}</div>`;
    }else{
      const rows=[...edition.works.values()].filter(w=>{
        const people=(creditsByWork.get(w.id)||[]).flatMap(a=>[a.name,a.sortName,...(a.aliases||[])]);
        const text=compactContest([title,w.title,...people,workTypes[kindOf(w)],w.mixed?'混合系':'',...resultTerms(w)].join(' '));
        return words.every(s=>text.includes(s));
      });
      const position=w=>w.results?.[title]||{};
      const rank=w=>position(w).rank||Infinity;
      const stamp=w=>position(w).eventDate||'9999';
      rows.sort((a,b)=>order==='name'?zh.compare(a.title,b.title):
        (order==='order'&&((rank(a)-rank(b))||stamp(a).localeCompare(stamp(b))||zh.compare(position(a).day||'',position(b).day||'')))||
        Number(!dateOf(a))-Number(!dateOf(b))||zh.compare(dateOf(a),dateOf(b))*(order==='old'?1:-1)||zh.compare(a.title,b.title));
      count=rows.length;
      markup=`<div class="works event-works">${rows.map(w=>card(w,title)).join('')}</div>`;
    }
    if(!count)markup=term?empty('没有匹配的记录','换个关键词试试。'):empty('暂无收录作品','');
    results.innerHTML=(term?`<div class="matchline"><span role="status">找到 ${count} ${!detail?'项赛事':mode==='matches'?'组对阵':'部作品'}</span><button class="plain" type="button" id="tour-reset">${icon('close',14)}清空搜索</button></div>`:'')+markup;
    if(term)$('#tour-reset').onclick=()=>{q.value='';render();q.focus();};
  }
  if(q)q.oninput=render;
  if(sort)sort.onchange=render;
  render();
}


const yearOf=w=>w.published?.slice(0,4)||w.year||'';
const dateOf=w=>w.published||w.year||'';
function route(reset=true) {
  const [raw,...parts]=location.hash.slice(1).split('/');
  const eventTab=raw==='event'&&parts.length>1&&['announcements','collections'].includes(parts.at(-1))?parts.pop():'works';
  if(raw==='author'&&parts.length>1&&parts.at(-1)==='pv'){
    parts.pop();
    history.replaceState(null,'','#author/'+parts.join('/'));
  }
  try {detail=decodeURIComponent(parts.join('/'));} catch {detail='';}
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
    limit=36;
    window.scrollTo(0,0);
  }
  const initial=(!detail&&['authors','orgs'].includes(page)&&/^[A-Za-z#]$/.test(parts[0]))?parts[0].toUpperCase():'';
  if(initial)requestAnimationFrame(()=>document.querySelector('.alphabet button[data-id="'+initial+'"]')?.click());
  const heading=subject?.name||detail||titles[page];
  document.title=heading+' · MAD 图鉴';
  $$('nav a').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const addAuthor=page==='authors'&&(!detail||!subject);
  $('#actions').innerHTML=button('data','数据管理','data','subtle data')+
    button(addAuthor?'addAuthor':'addWork',addAuthor?'添加作者':'收录作品','plus','primary');
  if(page==='events'){showTournaments(detail,eventTab);return;}
  if(page==='orgs'){
    $('#actions').innerHTML=button('data','数据管理','data','subtle data');
    renderOrg(detail);
    return;
  }
  let extras='', counts=statsLine([[db.works.length,'部作品'],[db.authors.length,'位作者'],[new Set([...eventWorks.keys()].map(e=>e.replace(/\s*(?:19|20)\d{2}$/,''))).size,'项赛事']]);
  if (page==='authors'&&!detail) counts=statsLine([[db.authors.length,'位作者'],[db.works.length,'部作品']]);
  if (detail) {
    counts=statsLine(workCounts(baseWorks()).filter((_,i)=>i!==(page==='authors'?1:2)));
    if (subject) {
      extras=fieldsForAuthor(subject);
    } else if (page==='authors') counts='';
  }
  main.innerHTML=`<section class="hero ${detail?'detail':''}">${detail?`<a class="crumb" href="#${page}">${icon('back',16)}${titles[page]}</a>`:''}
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
    if(subject)history.replaceState(null,'',toAuthor(subject.name)+'/'+filters.category);
    limit=36;
    $$('[data-category]',content).forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
    renderResults();
  });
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
function resultTerms(w) {
  return Object.values(w.results||{}).flatMap(r=>[r.status,r.day,r.group,r.eventDate,r.opponent,r.rank?'第'+r.rank+'名':'',...(r.awards||[]),...(r.nominations||[])]);
}
function workMatches(w) {
  if(filters.category && kindOf(w)!==filters.category)return false;
  const people=creditsByWork.get(w.id);
  return (!filters.year || yearOf(w)===filters.year) &&
    (!filters.country || people.some(a=>a.country===filters.country)) &&
    matches(w.title, kindOf(w)==='still'?'静止画MAD 静止系':workTypes[kindOf(w)],w.mixed?'混合系':'',...resultTerms(w),...(groupedWorks.get(w.id)||[]).flatMap(o=>[o.name,o.abbr,...o.aliases]),dateOf(w),...w.events,...people.flatMap(a=>[a.name,a.sortName,...a.aliases]));
}
function byline(w) {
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
  return workTypes[kindOf(w)];
}
function performance(w,selected){
  if(selected===false)return '';
  const events=typeof selected==='string'&&selected?w.events.filter(n=>n===selected):w.events;
  if(!events.length)return '';
  const sections=events.map(event=>{
    const r=w.results?.[event]||{};
    const name=contestLabel(event).name;
    const isGold=event==='黄金祭 2026',isMax=!!r.opponent;
    const status=r.status||'';
    const ranked=r.rank?`第 ${esc(r.rank)} 名`:'';
    const label=isGold&&r.group?r.group+'组':isMax&&r.result?r.result:status;
    const summary=ranked||esc(label);
    const state=(ranked||isMax)&&status?`<span>${esc(status)}</span>`:'';
    const group=!isGold&&(r.section||r.group)?`<span>${esc(r.section||r.group)}</span>`:'';
    const score=r.score&&(!isMax||!r.opponent)?`<span class="points">${esc(r.score)}${isMax?'':' 分'}</span>`:'';
    const duel=isMax&&r.opponent?`<span class="rival">VS ${esc(r.opponent)}</span>${r.score?`<span class="points">${esc(r.score)}</span>`:''}`:'';
    const day=r.day?`<span>${esc(r.day)}</span>`:'';
    const date=r.eventDate?`<time datetime="${esc(r.eventDate)}" title="展映日期">${contestDate(r.eventDate)}</time>`:'';
    const submitted=r.submittedDate?`<time datetime="${esc(r.submittedDate)}" title="交稿日期">${contestDate(r.submittedDate)}</time>`:'';
    const info=[state,score,duel,group,day,date,submitted].filter(Boolean).join('');
    const awards=(r.awards||[]).map(n=>`<span>${esc(n)}</span>`).join('');
    const nominations=(r.nominations||[]).map(esc).join('、');
    const emphasis=r.rank===1||r.result==='胜'?'champion':isGold&&['朝','夕'].includes(r.group)?r.group==='朝'?'morning':'evening':'';
    return `<section class="result-record" data-edition="${esc(event)}">
      <div class="result-heading"><a class="event-chip" href="${esc(toEvent(event))}">${esc(event)}</a>${summary?`<strong class="result-position ${emphasis}">${summary}</strong>`:''}</div>
      ${info?`<div class="result-status">${info}</div>`:''}
      ${awards?`<div class="prize-row"><b>获奖</b><div class="medals">${awards}</div></div>`:''}
      ${nominations?`<div class="prize-row shortlist"><b>提名</b><div>${nominations}</div></div>`:''}</section>`;
  });
  return `<div class="result-stack">${sections.join('')}</div>`;
}

function card(w,selected) {
  const cover=safe(w.cover,true);
  const visual=`<span class="missing">${icon('film',30)}</span>${cover?photo(cover,'cover'):''}`;
  const first=w.links.find(l=>safe(l));
  const title=(readOnly||w.kind==='team')?`<a class="worktitle" href="${esc(safe(first))}" rel="noopener noreferrer" target="_blank">${esc(w.title)}</a>`:
    `<button type="button" class="worktitle" data-action="editWork" data-id="${esc(w.id)}" title="${esc(w.title)}">${esc(w.title)}</button>`;
  return `<article class="work" data-work="${esc(w.id)}" data-type="${kindOf(w)}"><div class="visual">${first?`<a class="cover" href="${esc(safe(first))}" target="_blank" rel="noopener noreferrer" aria-label="打开 ${esc(w.title)}">${visual}</a>`:`<div class="cover">${visual}</div>`}
    <span class="work-kind">${typeLabel(w)}${kindOf(w)==='collab'&&typeLabel(w)!=='合作'?' · 合作':''}</span>
    ${w.kind==='team'?'':button('editWork','编辑作品','edit','icon float',w.id)}</div>
    <div class="meta">${title}
    <div class="attribution"><div class="byline">${byline(w)}</div><time title="发布日期" ${w.published?`datetime="${esc(w.published)}"`:''}>${contestDate(w.published)||(w.year?esc(w.year)+' 年':'日期待核实')}</time></div>
    ${w.support?.length?`<div class="assists">辅助制作　${w.support.map(esc).join("、")}</div>`:""}
    ${performance(w,selected)}<div class="linkrow">${linksHTML(w.links)}${(groupedWorks.get(w.id)||[]).map(orgTag).join('')}</div></div></article>`;
}
function indexCard(row) {
  const a=row.author;
  return `<a class="entry" href="${esc(a?toAuthor(row.name):toEvent(row.name))}">
    ${a?avatar(a):`<span class="avatar">${icon('folder',25)}</span>`}
    <div><strong>${esc(row.name)}</strong><small>${a?orgsFor(a).map(o=>`<span class="member-tile">${esc(orgLabel(o))}</span>`).join(''):''}${esc([a?.country,row.count?row.count+' 部作品':'暂无作品'].filter(Boolean).join(' · '))}</small></div>${icon('right',19)}</a>`;
}
function directory(rows,{label=row=>row.author,render=indexCard,unit='位',className=''}={}) {
  const grouped=new Map();
  for (const row of rows) {
    const letter=sortKey(label(row));
    if (!grouped.has(letter)) grouped.set(letter,[]);
    grouped.get(letter).push(row);
  }
  const links=Array.from(letterOrder,letter=>grouped.has(letter)?
    `<button type="button" data-action="letter" data-id="${letter}" aria-controls="letter-${letter}">${letter}</button>`:`<span>${letter}</span>`).join('');
  return `<div class="alphabet" role="group" aria-label="首字母索引">${links}</div>`+
    [...grouped].map(([letter,arr])=>`<section class="letter-group" id="letter-${letter}"><h2>${letter}<small>${arr.length} ${unit}</small></h2><div class="entries ${className}">${arr.map(render).join('')}</div></section>`).join('');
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
    rows=page==='authors'?db.authors.filter(a=>matches(a.name,a.sortName,...a.aliases,...orgsFor(a).flatMap(o=>[o.abbr,o.name,...o.aliases]))&&(!filters.country||a.country===filters.country))
      .map(a=>({name:a.name,author:a,count:authorWorks.get(a.id).length})):
      [...eventWorks].filter(([name])=>matches(name)).map(([name,works])=>({name,count:works.length}));
    rows.sort((a,b)=>(filters.sort==='count'?b.count-a.count:0)||(a.author?compareAuthors(a.author,b.author):zh.compare(a.name,b.name)));
  }
  const filtering=Boolean(filters.q||filters.year||filters.country);
  const count=rows.length+(isWorks?' 部作品':page==='authors'?' 位作者':' 场比赛');
  let markup=filtering?`<div class="matchline"><span role="status">找到 ${count}</span>${button('clear','清空筛选','close','plain')}</div>`:'';
  if (rows.length && page==='authors'&&!detail&&filters.sort==='name') {
    markup+=directory(rows);
  } else if (rows.length) {
    markup+=`<div class="${isWorks?'works '+layout:'entries'}">${rows.slice(0,limit).map(isWorks?card:indexCard).join('')}</div>`;
    if(rows.length>limit) markup+=`<div class="more">${button('more',`查看更多（还有 ${rows.length-limit} 项）`,'arrow')}</div>`;
  } else if(filtering) markup+=empty('没有匹配的记录','换个关键词或调整筛选条件试试。');
  else if(subject) markup+=empty('暂未收录'+(filters.category==='collab'?'合作':workTypes[filters.category])+'作品','可以切换到其他类型查看。');
  else if(readOnly) markup+=empty('暂无记录','可在顶部切换其他栏目。');
  else if(page==='authors'&&!detail) markup+=empty('收录第一位作者','录入常用署名，也可以补充其他平台的别名。',button('addAuthor','添加作者','plus','primary'));
  else if(page==='events'&&!detail) markup+=empty('暂时没有比赛记录','收录作品时填写比赛名称，即可在这里查看。',button('addWork','收录作品','plus','primary'));
  else markup+=empty(detail?'这里还没有作品':'收录第一部作品','为一部作品保存所有发布链接，挑一张喜欢的封面。',button('addWork','收录作品','plus','primary')+button('data','导入数据','upload'));
  list.innerHTML=markup;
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
    chooseGroup(item?orgsFor(item).map(o=>o.id):[],'所属组织')+
    field('头像','avatar',item?.avatar,'留空时优先获取哔哩哔哩主页头像')+
    field('个人主页','profiles',item?.profiles.join('\n'),'每行一个主页链接',false,true),
    saveButtons(item,'author'));
  const form=$('form',editor);
  form.dataset.type='author';
  form.onsubmit=async e=>{
    e.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    const data={id:item?.id,name:values.name.trim(),country:values.country.trim(),aliases:splitLines(values.aliases),profiles:splitLines(values.profiles)};
    data.orgs=new FormData(form).getAll('orgs');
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
    title:fields.get('title').trim(),kind:fields.get('kind'),tags:splitLines(fields.get('tags')), authors:fields.getAll('authors'),cover:fields.get('cover').trim(),
    credits:splitLines(fields.get('credits')),support:splitLines(fields.get('support')),published,orgs:fields.getAll('orgs'),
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
  dialog(item?'编辑作品':'收录作品',field('作品标题','title',w.title,'原站标题',true)+
    `<div class="split type-choice"><label class="field"><span>作品类型</span><select name="kind">${options(Object.entries(workTypes),kindOf(w))}</select></label>
    ${field('原投稿标签','tags',(w.tags||[]).join('\n'),'原站标签，每行一个',false,true)}</div>`+picker+
    field('其他共同作者','credits',(w.credits||[]).join('\n'),'每行一位参与视频制作的共同作者',false,true)+
    field('辅助制作','support',(w.support||[]).join('\n'),'每行一项，填写分工与署名，不计入个人作品',false,true)+
    field('原站链接','links',w.links.join('\n'),'每行一个，可同时填写多个平台',true,true)+
    chooseGroup(w.orgs||(item?(groupedWorks.get(item.id)||[]).map(o=>o.id):[]),'发布组织（仅组织作品）')+
    field('封面','cover',w.cover,'图片网址，可留空')+
    '<div class="split">'+field('年份','year',yearOf(w),'如 2026')+
    `<label class="field"><span>发布日期</span><input type="date" name="published" value="${esc(w.published)}"></label></div>`+
    field('参加的 MAD 比赛','events',w.events.join('，'),'仅填写正式赛事，多项用逗号分隔'),
    saveButtons(item,'work'));
  const form=$('form',editor);
  form.dataset.type='work';
  const refreshKind=()=>{
    const type=form.elements.kind;
    if(type.value==='collab')return;
    const names=splitLines(form.elements.tags.value).map(str=>str.replace(/\s/g,''));
    if(names.some(t=>/混合系|静止[画系]|靜止[畫系]/.test(t)))type.value='still';
    else if(names.some(t=>/^(?:A(?:S)?MV|动画系(?:MAD)?)$/i.test(t)))type.value='amv';
  };
  form.elements.tags.onchange=refreshKind;
  form.elements.kind.onchange=refreshKind;
  const date=form.elements.published,year=form.elements.year;
  date.oninput=()=>{
    if(date.value) year.value=date.value.slice(0,4);
    year.readOnly=Boolean(date.value);
  };
  date.oninput();
  const search=$('#authorSearch');
  if (search) search.oninput=()=>{
    const word=norm(search.value);
    $$('.picker input[name="authors"]',form).forEach(el=>{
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
  if (!await confirmAction('退出本地服务','关闭后，本机链接将暂时无法访问。再次打开本地程序即可恢复。','退出',true)) return;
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
    case 'letter': {
      const target=document.getElementById('letter-'+id);
      if(!target)break;
      for(const item of $$('.alphabet button')) item===control?item.setAttribute('aria-current','true'):item.removeAttribute('aria-current');
      target.scrollIntoView({block:'start'});
      break;
    }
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
  if(e.target instanceof HTMLImageElement && e.target.closest('.cover,.avatar')) {
    const src=e.target.dataset.full;
    if(src){delete e.target.dataset.full;e.target.src=src;}
    else e.target.remove();
  }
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
