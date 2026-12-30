"""Build a public, read-only Pages folder. Do not include local logs, Python or SQLite."""
import io
import json
import zipfile
import re
import hashlib
from pathlib import Path

def route_segment(value):
    # These keys also become directory names on Windows.
    if (not re.fullmatch(r'[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}',value)
            or value.endswith('.') or re.fullmatch(r'(?i:con|prn|aux|nul|com\d|lpt\d)',value.split('.')[0])):
        raise ValueError('无效的公开路径标识 '+repr(value))
    return value

def routes(library):
    entries={'','authors','orgs','events','works','about','resources'}
    entries.update('authors/'+route_segment(a) for a in library.get('authorRedirects',{}))
    entries.update('orgs/'+route_segment(o) for o in library.get('orgRedirects',{}))
    for section,records in (('authors',library['authors']),('orgs',library['organizations'])):
        for row in records:entries.add(section+'/'+route_segment(row['id']))
    for name,ed in library['editions'].items():
        if not ed.get('slug') or not re.search(r' \d{4}$',name):continue
        series='events/'+route_segment(ed['slug'])
        path=series+'/'+name[-4:]
        entries.update((series,path))
        for tab in ('announcements','collections'):
            if ed.get(tab):entries.add(path+'/'+tab)
    if len(set(r.casefold() for r in entries))!=len(entries):
        raise ValueError('目录名仅大小写不同，请先核对作品库编号')
    return sorted(entries)

def html_entry(web,kind,depth,version):
    page=(web/(kind+'.html')).read_text(encoding='utf8')
    prefix='../'*depth or './'
    init=(web/'route-init.js').read_text(encoding='utf8')
    page=page.replace('  <script src="/route-init.js"></script>\n','')
    page=page.replace('<meta charset="utf-8">',f'<meta charset="utf-8">\n  <base href="{prefix}">\n  <script>{init}</script>')
    if kind=='index':
        page=page.replace('<script src="app.js"', '<script src="catalog.js" defer></script>\n  <script src="app.js"')
    for file in ('app.js','style.css','catalog.js','mark.svg'):
        cache='' if file=='mark.svg' else '?v='+version
        page=page.replace('"'+file+'"','"./'+file+cache+'"')
    page=page.replace('href="/','href="./')
    if kind!='index':
        page=page.replace('</head>','''  <script>
    if (location.protocol==='file:') {
      document.addEventListener('DOMContentLoaded',()=>{
        for(const a of document.querySelectorAll('header a')){
          const section=a.getAttribute('href').slice(2);
          a.href='./'+(['about','resources'].includes(section)?section+'.html':'index.html#'+(section||'works'));
        }
      });
    }
  </script>
</head>''')
    return '\n'.join(s.rstrip() for s in page.splitlines())+'\n'

def public_data(library):
    works=[]
    for w in library['works']:
        work={k:v for k,v in w.items() if k not in ('song','material','creditSource','linkStatus')}
        work['results']={e:{k:v for k,v in r.items() if k!='source'} for e,r in w.get('results',{}).items()}
        works.append(work)
    editions={}
    for key,e in library['editions'].items():
        item={k:v for k,v in e.items() if k!='evidence'}
        if e.get('pending'):
            item['pending']=[{**p,'result':{k:v for k,v in p.get('result',{}).items() if k!='source'}} for p in e['pending']]
        editions[key]=item
    return dict(works=works,authors=library['authors'],organizations=library['organizations'],
                authorRedirects=library.get('authorRedirects',{}),
                orgRedirects=library.get('orgRedirects',{}),
                editions=editions,coverage={k:v for k,v in library.get('coverage',{}).items() if k in ('authors','events')})

def package(web,library,monitor):
    output=io.BytesIO()
    data=json.dumps(public_data(library),ensure_ascii=False,separators=(',',':'),allow_nan=False)
    data=data.replace('\u2028','\\u2028').replace('\u2029','\\u2029')
    script='window.MAD_STATIC=true;\nwindow.MAD_LIBRARY='+data+';\n'
    js=(web/'app.js').read_text(encoding='utf8')
    public_js=re.sub(r'/\* local-only \*/.*?/\* end-local \*/','',js,flags=re.S)
    public_js=re.sub(r'^const readOnly=.*?;$','const readOnly=true;',public_js,flags=re.M)
    if any(k in public_js for k in ('/api/', '/manage/todo', '/changes', 'local-only', 'end-local')):
        raise ValueError('静态脚本仍含本地管理功能，请检查导出范围')
    version=hashlib.sha256((script+public_js).encode('utf8')+(web/'style.css').read_bytes()+(web/'anon-viewer.html').read_bytes()+(web/'about.html').read_bytes()).hexdigest()[:12]
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('.nojekyll','')
        cname=Path(__file__).resolve().parent/'CNAME'
        if cname.is_file():z.write(cname,'CNAME')
        z.writestr('catalog.js',script)
        z.writestr('app.js',public_js)
        for name in ('style.css','mark.svg','reel.svg','anon-viewer.html'):
            z.write(web/name,name)
        target='./events/fhhz/2026'
        z.writestr('fenghua.html',f'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>风华回战 2026 · MAD 图鉴</title><meta http-equiv="refresh" content="0;url={target}"><a href="{target}">查看风华回战 2026</a></html>\n')
        for kind in ('resources','about'):
            z.writestr(kind+'.html',html_entry(web,kind,0,version))
        # All directories of a given depth share one small shell and one Git blob.
        templates={}
        for path in routes(library):
            kind=path if path in ('about','resources') else 'index'
            key=(kind,len(Path(path).parts))
            if key not in templates:templates[key]=html_entry(web,*key,version)
            z.writestr((path+'/' if path else '')+'index.html',templates[key])
        # Stale pre-migration paths: a shared byline now split into two creators,
        # and a withdrawn collections tab. Keep bookmarks pointed to the edition.
        aliases={
            'authors/nanjing-26-27':'events/nanjing-mad/2026',
            'events/anime-festival-kassel/2024/collections':'events/anime-festival-kassel/2024'
        }
        current=set(routes(library))
        for old,destination in aliases.items():
            if old in current or destination not in current:continue
            href='../'*len(old.split('/'))+destination
            z.writestr(old+'/index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>MAD 图鉴</title><meta http-equiv="refresh" content="0;url='+href+'"><a href="'+href+'">前往比赛页</a></html>')
    return output.getvalue()
