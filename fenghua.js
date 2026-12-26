'use strict';
const byId = id => document.getElementById(id);
const readOnly=window.MAD_STATIC===true;
const display = (id, text) => { byId(id).textContent=text; };
const matches = value=>String(value??'').normalize('NFKC').trim().toLowerCase();
const compare = new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'}).compare;
const pageSize=30;
let records=[], page=1, snapshot;
function showWarning(text) {
  byId('warning').hidden=!text;
  display('warning',text||'');
}
function cell(row,text) {
  const td=row.insertCell();
  td.textContent=String(text??'');
  return td;
}
function createRow(r) {
  const row=document.createElement('tr');
  cell(row,'#'+r.id);
  cell(row,r.title);
  const author=cell(row,'');
  const link=document.createElement('a');
  link.href=(readOnly?'./index.html':'/')+'#author/'+encodeURIComponent(r.author);
  link.textContent=r.author || '未署名';
  link.title='在 MAD 图鉴中查看作者';
  author.append(link);
  cell(row,r.date);
  const state=document.createElement('span');
  state.textContent=r.status || '待公布';
  state.className='tag '+({'通过初审':'pass','初审落选':'miss','拒稿':'reject'}[r.status]||'wait');
  cell(row,'').append(state);
  const score=cell(row, r.score === '' || r.score==null ? '—' : r.score);
  if(!r.status) score.className='faint';
  return row;
}
function showRecords() {
  const words=matches(byId('query').value).split(/\s+/);
  const state=byId('status').value;
  const sort=byId('sort').value;
  const filtered=records.filter(r=>{
    if(state==='已出结果') { if(!r.status) return false; }
    else if(state && (r.status||'待公布')!==state) return false;
    return words.every(w=>r.search.includes(w));
  });
  const hasScore=r=>r.score!=null&&r.score!==''&&Number.isFinite(Number(r.score));
  filtered.sort((a,b)=>{
    switch(sort) {
      case 'id': return compare(a.id,b.id);
      case 'desc': return compare(b.id,a.id);
      case 'name': return compare(a.author,b.author)||compare(b.date,a.date);
      case 'top': case 'low':
        if(!hasScore(a)||!hasScore(b)) return Number(hasScore(b))-Number(hasScore(a))||compare(b.date,a.date);
        return (Number(a.score)-Number(b.score))*(sort==='top'?-1:1)||compare(b.date,a.date);
      case 'old':return compare(a.date,b.date)||compare(a.id,b.id);
      default:return compare(b.date,a.date)||compare(b.id,a.id);
    }
  });
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
  page=Math.min(pages,Math.max(1,page));
  const start=(page-1)*pageSize;
  byId('rows').replaceChildren(...filtered.slice(start,start+pageSize).map(createRow));
  byId('pager').hidden=!filtered.length;
  byId('empty').hidden=Boolean(filtered.length);
  if (!filtered.length) display('empty',records.length?'没有符合条件的稿件。':'暂无交稿数据。');
  display('count','共 '+filtered.length+' 份稿件');
  display('number',`${page} / ${pages}`);
  byId('prev').disabled=page<=1;
  byId('nextPage').disabled=page>=pages;
}
function updateSummary() {
  const submitted=records.length;
  const checked=records.filter(r=>r.status).length;
  const passed=records.filter(r=>r.status==='通过初审').length;
  const missed=records.filter(r=>r.status==='初审落选').length;
  const rejected=records.filter(r=>r.status==='拒稿').length;
  const percent=submitted?Math.round(checked*1000/submitted)/10:0;
  const authors=new Set(records.map(r=>r.author).filter(Boolean)).size;
  const known=Boolean(snapshot.checked||submitted);
  for(const [id,value] of Object.entries({submitted,reviewed:checked,pending:submitted-checked,passed})) display(id,known?value:'—');
  display('authors',known?authors+' 个投稿署名':'等待读取');
  display('remaining',known?`落选 ${missed}　拒稿 ${rejected}`:'');
  display('completion',known?`已公布 ${percent}%`:'');
  byId('bar').value=percent;
}
function applyStatus(data) {
  snapshot=data;
  const link=byId('source');
  link.hidden=true;
  if(/^https:\/\/[a-z0-9-]+\.feishu\.cn\//i.test(data.url||'')) {
    link.href=data.url;
    link.hidden=false;
  }
  showWarning(!readOnly && data.error ? '暂时无法读取看板，请查看飞书原表。' : '');
  records=Object.entries(data.items||{}).map(([id,r])=>({...r,id,search:matches('#'+id+' '+r.title+' '+r.author)}));
  updateSummary();
  showRecords();
}
async function loadSnapshot() {
  try {
    const res=await fetch('/api/monitor',{cache:'no-store'});
    const data=await res.json();
    if(!res.ok || !data?.items) throw new Error('invalid');
    applyStatus(data);
  } catch {
    showWarning('暂时无法读取本机保存的交稿名单。');
    display('empty','无法读取交稿记录。');
  }
}
function pageBy(offset) {
  page+=offset;
  showRecords();
  document.querySelector('.tools').scrollIntoView({block:'start'});
}
byId('prev').onclick=()=>pageBy(-1);
byId('nextPage').onclick=()=>pageBy(1);
['status','sort','query'].forEach(id=>byId(id).oninput=()=>{page=1;showRecords();});
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.ctrlKey && !e.metaKey && document.activeElement!==byId('query')) {
    e.preventDefault();byId('query').focus();
  }
});
if(readOnly) {
  for(const a of document.querySelectorAll('.top a')) {
    const target=a.getAttribute('href');
    if(target?.startsWith('/#')) a.href='./index.html'+target.slice(1);
    if(target==='/resources') a.href='./resources.html';
    if(target==='/fenghua') a.href='./fenghua.html';
  }
  const data=window.MAD_MONITOR||{};
  applyStatus({
    items:data.items||{},checked:data.checked||'',history:[],
    url:data.url||'https://madproducer.feishu.cn/share/base/dashboard/shrcneYIwp37VlO8OMNSAOzngIp'
  });
} else {
  loadSnapshot();
}
