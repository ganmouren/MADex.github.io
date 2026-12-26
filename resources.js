'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const isStatic = window.MAD_STATIC === true;
  if (isStatic) {
    for (const link of document.querySelectorAll('.mast a')) {
      const href = link.getAttribute('href');
      link.href = href.startsWith('/#') ? './index.html' + href.slice(1) : '.' + href + '.html';
    }
  }

  const shortcuts = [
    ['/event', '比赛日历', 'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 14H10M14 14H16M8 17H10'],
    ['/archives/2727', '风华回战 2026', 'M6 3H18V9C18 18 6 18 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17'],
    ['/archives/2303', '黄金祭 2026', 'M2 5H22V19H2ZM6 5V19M18 5V19M2 10H6M2 14H6M18 10H22M18 14H22M10 9L15 12L10 15Z'],
    ['doc.madproducer.top/', 'MAD DOC 资料库', 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20M5 9L9 10M15 10L19 9']
  ];
  const query = byId('query');
  const featured = byId('featured');
  const groups = byId('groups');
  const resources = byId('resources');
  const count = byId('count');
  let all = [], selected = '', categories = [], highlights = [];
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();

  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function icon(d = 'M6 18L18 6M6 6H18V18') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    for (const [key, value] of Object.entries({width:18,height:18,viewBox:'0 0 24 24',fill:'none',
      stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) {
      svg.setAttribute(key, value);
    }
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  }
  function linkFor(item) {
    const link = node('a');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = item.url;
    return link;
  }
  function renderHighlights() {
    for (const [path, title, symbol] of shortcuts) {
      const item = all.find(entry => entry.url === 'https://' + (path.startsWith('/') ? 'madproducer.cn' : '') + path);
      if (!item) continue;
      highlights.push(item);
      const link = linkFor(item);
      const top = node('div', '', 'feature-top');
      top.append(icon(symbol), icon());
      link.append(top, node('strong', title), node('p', item.note));
      featured.append(link);
    }
  }
  function entry(item) {
    const link = linkFor(item);
    link.className = 'resource';
    const title = node('div', '', 'resource-title');
    title.append(node('strong', item.title), icon());
    link.append(title, node('p', item.note));
    if (item.date) {
      const date = node('time', item.date);
      date.dateTime = item.date;
      date.title = '文章发布日期';
      link.append(date);
    }
    return link;
  }
  function render() {
    const words = normalize(query.value).split(/\s+/).filter(Boolean);
    const showHighlights = !selected && !words.length && highlights.length > 0;
    featured.hidden = !showHighlights;
    const results = all.filter(item => (!selected || item.group === selected) &&
      words.every(word => item.search.includes(word)));
    count.textContent = '共 ' + results.length + ' 条';
    byId('empty').hidden = !!results.length;
    for (const button of groups.children) button.setAttribute('aria-pressed', String(button.dataset.group === selected));
    const content = document.createDocumentFragment();
    for (const group of categories) {
      const items = results.filter(item => item.group === group && (!showHighlights || !highlights.includes(item)));
      if (!items.length) continue;
      const section = node('section', '', 'resource-group');
      const grid = node('div', '', 'resource-grid');
      grid.append(...items.map(entry));
      section.append(node('h2', group), grid);
      content.append(section);
    }
    resources.replaceChildren(content);
  }
  function init(data) {
    if (!Array.isArray(data) || !data.length) throw new Error('缺少资源');
    const seen = new Set();
    for (const item of data) {
      if (!item.title || !item.group || seen.has(item.url)) continue;
      const url = new URL(item.url);
      if (url.protocol !== 'https:' || url.username || url.password ||
          !['madproducer.cn','doc.madproducer.top'].includes(url.host)) continue;
      seen.add(item.url);
      all.push({...item, search:normalize([item.title,item.group,item.note,item.date,item.url].join(' '))});
    }
    if (!all.length) throw new Error('资源文件无效');
    categories = [...new Set(all.map(item => item.group))];
    renderHighlights();
    for (const group of ['', ...categories]) {
      const button = node('button', group || '全部');
      button.dataset.group = group;
      button.type = 'button';
      button.addEventListener('click', () => { selected = group; render(); });
      groups.append(button);
    }
    byId('reset').addEventListener('click', () => {
      selected = '';
      query.value = '';
      render();
      query.focus();
    });
    query.addEventListener('input', render);
    document.addEventListener('keydown', event => {
      if (event.key === '/' && !event.ctrlKey && !event.altKey && !event.metaKey && event.target !== query) {
        event.preventDefault();
        query.focus();
      }
    });
    render();
  }
  async function start() {
    try {
      if (isStatic) return init(window.MAD_RESOURCES);
      const response = await fetch('/resources.json');
      if (!response.ok) throw new Error('载入失败');
      init(await response.json());
    } catch {
      count.hidden = true;
      byId('error').hidden = false;
      query.disabled = true;
    }
  }
  start();
})();
