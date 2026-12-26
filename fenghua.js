'use strict';
const byId = id => document.getElementById(id);
const readOnly=window.MAD_STATIC===true;
const display = (id, text) => { byId(id).textContent=text; };
const matches = value=>String(value??'').normalize('NFKC').trim().toLowerCase();
const compare = new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'}).compare;
const pageSize=30;
let records=[], page=1, synced='', poll, messageTimer, revision=0, changing=false, snapshot;
const prefs=byId('prefs');
const settings=['enabled','notify','test'];
function message(text,issue=false) {
  if(prefs.open) {
    display('prefMessage',text);
    byId('prefMessage').classList.toggle('bad',issue);
    return;
  }
  const el=byId('notice');
  clearTimeout(messageTimer);
  el.textContent=text;
  el.classList.add('show');
  messageTimer=setTimeout(()=>el.classList.remove('show'),3200);
}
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
  if (!filtered.length) display('empty',records.length?'没有符合条件的稿件。':snapshot?.busy?'正在核对飞书看板，完成后会自动显示。':'暂无交稿数据，可点击「立即检查」。');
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
  const newest=records.reduce((v,r)=>r.date>v?r.date:v,'');
  const authors=new Set(records.map(r=>r.author).filter(Boolean)).size;
  const known=Boolean(snapshot.checked||submitted);
  for(const [id,value] of Object.entries({submitted,reviewed:checked,pending:submitted-checked,passed})) display(id,known?value:'—');
  display('authors',known?authors+' 个投稿署名':'等待读取');
  display('newest',newest?'最新交稿 '+newest.slice(5):'');
  display('remaining',known?`落选 ${missed}　拒稿 ${rejected}`:'');
  display('completion',known?`已公布 ${percent}%`:'');
  byId('bar').value=percent;
}
function updateHistory(list) {
  const latest=list[0];
  display('latest',latest?latest.summary:'暂无记录');
  const container=byId('historyList');
  const entries=list.map(item=>{
    const entry=document.createElement('section');
    const when=document.createElement('time');
    when.textContent=item.time;
    const details=document.createElement('div');
    const summary=document.createElement('strong');
    summary.textContent=item.summary;
    details.append(summary);
    if(item.changes?.length) {
      const ul=document.createElement('ul');
      for(const text of item.changes) {
        const li=document.createElement('li');
        li.textContent=text;
        ul.append(li);
      }
      details.append(ul);
    }
    entry.append(when,details);
    return entry;
  });
  container.replaceChildren(...entries);
  if(!entries.length) container.textContent='完成首次检查后，这里会显示更新记录。';
}
function applyStatus(data) {
  snapshot=data;
  const state=byId('state');
  state.className='state '+(data.busy?'busy':data.error?'error':data.enabled?'on':'off');
  state.textContent=data.busy?'正在检查':data.error?'检查异常':data.enabled?'每小时检查':'已暂停';
  display('last',data.checked?'上次成功 '+data.checked:'尚未完成首次检查');
  display('next',data.enabled && data.next?'下次检查 '+data.next:'');
  display('notifyLabel',data.notify?'桌面提醒已开':'桌面提醒已关');
  byId('enabled').checked=Boolean(data.enabled);
  byId('notify').checked=Boolean(data.notify);
  byId('refresh').disabled=changing||data.busy;
  byId('refresh').classList.toggle('spinning',Boolean(data.busy));
  byId('refresh').querySelector('span').textContent=data.busy?'检查中':'立即检查';
  const link=byId('source');
  link.hidden=true;
  if(/^https:\/\/[a-z0-9-]+\.feishu\.cn\//i.test(data.url||'')) {
    link.href=data.url;
    link.hidden=false;
  }
  showWarning(data.error ? `${data.error}${data.checked?'。当前显示上次成功读取的结果。':''}`:'');
  const key=JSON.stringify([data.items,data.history,data.checked,data.busy]);
  if (synced!==key) {
    synced=key;
    records=Object.entries(data.items||{}).map(([id,r])=>({...r,id,search:matches(`#${id} ${r.title} ${r.author}`)}));
    updateSummary();
    updateHistory(data.history||[]);
    showRecords();
  }
  if (readOnly) {
    state.className='state';
    state.textContent='进度快照';
    display('last',data.checked?'数据截至 '+data.checked:'暂无快照，请前往飞书查看。');
    display('notifyLabel','');
    display('next','');
    if(!records.length) display('empty','请打开飞书看板查看最新交稿。');
    showWarning('');
  }
}
async function sync(action,value=true) {
  if(readOnly) return;
  if(changing) return;
  clearTimeout(poll);
  const version=++revision;
  if(action) {
    changing=true;
    settings.forEach(id=>byId(id).disabled=true);
    byId('refresh').disabled=true;
    if(action==='refresh') display('state','正在请求检查…');
  }
  try {
    const res=await fetch('/api/monitor',action?{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,value})
    }:{cache:'no-store'});
    const data=await res.json();
    if(version!==revision) return;
    if(!res.ok || !data?.items) throw new Error(data.error||'进度接口返回异常');
    const finished=snapshot?.busy&&!data.busy&&!data.error;
    applyStatus(data);
    if(action==='test') message('测试提醒已发送');
    else if(action==='enabled'||action==='notify') message('设置已保存');
    else if(finished) message(data.history?.[0]?.summary || '检查完成');
    else if(action==='refresh'&&!data.busy&&!data.error) message('已请求更新');
  } catch (error) {
    if(version!==revision) return;
    const reason=error instanceof TypeError?'无法连接本地服务，请确认服务已启动。':error.message;
    if (snapshot) applyStatus(snapshot);
    if (action) message(reason,true);
    else {
      display('state','暂时无法连接');
      byId('state').className='state error';
      showWarning(reason);
      if(!records.length) display('empty','连接恢复后将自动更新。');
    }
  } finally {
    if(version===revision) {
      changing=false;
      byId('refresh').disabled=Boolean(snapshot?.busy);
      settings.forEach(id=>byId(id).disabled=!snapshot);
      poll=setTimeout(()=>sync(),snapshot?.busy?2400:20000);
    }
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
byId('settings').onclick=()=>{
  display('prefMessage','');
  settings.forEach(id=>byId(id).disabled=!snapshot||changing);
  prefs.showModal();
};
byId('refresh').onclick=()=>sync('refresh');
byId('test').onclick=()=>sync('test');
for(const id of ['notify','enabled']) byId(id).onchange=e=>sync(id,e.target.checked);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.ctrlKey && !e.metaKey && !prefs.open && document.activeElement!==byId('query')) {
    e.preventDefault();byId('query').focus();
  }
});
if(readOnly) {
  document.querySelector('.actions').hidden=true;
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
  byId('history').hidden=true;
} else sync();
