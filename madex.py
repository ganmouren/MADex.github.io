"""MADex. All editable public data lives in data/. Only _site/ is deployed."""
from __future__ import annotations
import argparse, datetime, io, json, os, re, sys, unicodedata, zipfile
from pathlib import Path
from urllib.parse import urlsplit,parse_qs,urlunsplit
ROOT=Path(__file__).resolve().parent
RULES='rules/收录原则.md'
SECTIONS=('works','authors','organizations')
FIELDS={
 'works':'id title cover year events published credits kind mixed results support tags subtitle authors links',
 'authors':'id name country aliases profiles avatar sortName cover',
 'organizations':'id name abbr summary avatar profiles source aliases cover region members relations works'
}
EXTRA={'works':'screenings coverSources linkRoles linkTitles repostLabels translationSource titleSource parts',
       'authors':'fallbackCover accountLabels coverAlternates','organizations':'fallbackCover'}
ROLES={'作者投稿','社团投稿','主办方发布','合作投稿','转载','作者长版','原稿暂不可用','比赛版'}

def need(x,why):
    if not x:raise ValueError(why)

def raw(p):
    need(p.is_file() and not p.is_symlink(),'文件不存在或为符号链接 '+str(p))
    return p.read_text('utf-8-sig')

def unique(pairs):
    d={}
    for key,val in pairs:
        need(key not in d,'JSON 键重复 '+key)
        d[key]=val
    return d

def parse(path):
    try:
        s=raw(path)
        need(not re.search(r'(?i)BEGIN (?:OPENSSH|RSA) PRIVATE KEY|github_pat_|(?<![a-z0-9_-])gh[pousr]_[\w]{30,}|[A-Z]:\\\\Users\\\\|SESSDATA=|[?&]access_token=',s),'可能含私有信息')
        return json.loads(s,object_pairs_hook=unique)
    except ValueError as e:raise ValueError(str(path)+' '+str(e)) from e

def normalized(t):
    return ' '.join(unicodedata.normalize('NFKC',t).casefold().split())

def array(x):
    return isinstance(x,list) and all(isinstance(t,str) for t in x)

def url(u):
    need(isinstance(u,str) and u and not re.search(r'[\x00-\x1F\\]',u),'网址无效')
    p=urlsplit(u)
    need(p.scheme in ('https','http') and p.hostname and p.username is None and ' ' not in p.netloc,'仅接受公开 HTTP(S) 链接')
    return p

def canonical(u):
    p=url(u)
    domain=(p.hostname or '').lower();q=parse_qs(p.query)
    if domain in ('www.bilibili.com','m.bilibili.com','bilibili.com'):
        m=re.match(r'^/video/((?:BV|av)[a-zA-Z0-9]+)',p.path)
        if m:
            part=q.get('p',['1'])
            need(len(part)==1 and re.fullmatch('[1-9][0-9]*',part[0]),'分 P 参数无效')
            return 'bili/'+m[1]+'/'+part[0]
    if domain in ('www.youtube.com','youtube.com','m.youtube.com','youtu.be'):
        v=q.get('v',[''])[0]
        if domain=='youtu.be' or p.path.startswith(('/shorts/','/embed/','/live/')):
            v=p.path.strip('/').split('/')[-1]
        if v:return 'youtube/'+v
    if domain in ('nicovideo.jp','www.nicovideo.jp','sp.nicovideo.jp','nico.ms'):
        m=re.search(r'(?:^|/)((?:sm|nm|so)\d+)(?:/|$)',p.path)
        if m:return 'nico/'+m[1]
    return urlunsplit((p.scheme,p.netloc.lower(),p.path,p.query,p.fragment))

def read_catalog(root):
    base=root/'data'
    data={k:[] for k in SECTIONS};locations={}
    data['editions']={}
    for f in sorted(base.rglob('*')):
        need(not f.is_symlink(),'不能提交符号链接 '+str(f))
        if f.is_dir():continue
        path=f.relative_to(base).as_posix()
        if path in ('coverage.json','authorRedirects.json','orgRedirects.json'):
            data[f.stem]=parse(f);continue
        if re.fullmatch('events/[0-9]{4}/[A-Za-z0-9_.-]+[.]json',path):
            row=parse(f)
            need(isinstance(row,dict) and len(row)==1,path+' 必须只放一届比赛')
            k,ed=next(iter(row.items()))
            need(k not in data['editions'] and k.endswith(' '+f.parent.name) and ed['slug']==f.stem,path+' 届次、slug 或文件名不匹配')
            data['editions'][k]=ed;locations['editions',k]='data/'+path
            continue
        need(re.fullmatch('(works|authors|organizations)/[A-Za-z0-9_-]+[.]json',path),'资料目录出现非约定文件 '+path)
        group=f.parent.name
        items=parse(f)
        need(isinstance(items,list),path+' 最外层需要数组')
        for item in items:
            k=item['id']
            need(isinstance(k,str) and re.fullmatch(r'[\w.-]{1,100}',k),path+' ID 格式错误')
            need((group,k) not in locations,path+' 重复 ID '+k)
            req=set(FIELDS[group].split())
            need(req<=item.keys() and item.keys()<=req|set(EXTRA[group].split()),path+' '+k+' 存在多余字段或缺少字段 '+str((req-item.keys())|(item.keys()-req-set(EXTRA[group].split()))))
            locations[group,k]='data/'+path
            data[group].append(item)
    data['editions']=dict(sorted(data['editions'].items()))
    return {k:data[k] for k in (*SECTIONS,'authorRedirects','orgRedirects','editions','coverage')},locations

def validate(c):
    A={r['id'] for r in c['authors']}; W={r['id'] for r in c['works']}
    O={r['id'] for r in c['organizations']}; E=set(c['editions'])
    need(A and W and O and E,'资料列表不可为空')
    for orig,dest in ((A,c['authorRedirects']),(O,c['orgRedirects'])):
        need(not orig.intersection(dest) and set(dest.values())<=orig,'旧网址跳转指向不存在或重复的 ID')
    for field,refs in [('authors',A),('events',E)]:
        need(set(c['coverage'][field])<=refs,field+' 待补标记引用失效')
    profiles={};seen={}
    for group in ('authors','organizations'):
        for r in c[group]:
            k=r['id']
            need(r['name'].strip() and array(r['profiles']) and array(r['aliases']),k+' 名字、主页或别名无效')
            for u in r['profiles']:
                url(u)
                if group=='authors':
                    need(u not in profiles,k+' 主页重复 '+profiles.get(u,''))
                    profiles[u]=k
            for field in ('cover','avatar'):
                if r[field]:url(r[field])
            if group=='organizations':
                need(set(r['members'])<=A and set(r['works'])<=W,k+' 有无效成员或作品')
    entries=set()
    for w in c['works']:
        k=w['id']
        for field in ('events','authors','tags','links','support','credits'):
            need(array(w[field]),k+' 字段格式错误 '+field)
        need(w['title'].strip() and (w['authors'] or w['credits']),k+' 缺标题或主创')
        need(w['kind'] in ('amv','still','collab','unknown') and type(w['mixed']) is bool,k+' 分类无效')
        need(set(w['authors'])<=A and len(set(w['authors']))==len(w['authors']),k+' 作者不存在或重复')
        need(set(w['events'])<=E and len(set(w['events']))==len(w['events']),k+' 届次不存在或重复')
        need(isinstance(w['results'],dict) and set(w['results'])|set(w.get('screenings',{}))<=set(w['events']),k+' 成绩或展映关系不符')
        for event in w['events']:entries.add((event,k))
        need(w['links'] or w.get('screenings'),k+' 没有单投或展映位置')
        if w['published']:
            need(datetime.date.fromisoformat(w['published']).isoformat()==w['published'],k+' 日期格式无效')
        for key in ('coverSources','linkRoles','linkTitles','repostLabels'):
            need(isinstance(w.get(key,{}),dict) and set(w.get(key,{}))<=set(w['links']),k+' 链接元数据找不到原网址 '+key)
        need(set(w.get('linkRoles',{}).values())<=ROLES,k+' 站点投稿身份不明确')
        for link,label in w.get('repostLabels',{}).items():
            need(w.get('linkRoles',{}).get(link)=='转载' and isinstance(label,str) and label.strip(),
                 k+' 转载说明须为非空文字，且只可标注转载链接')
        for u in w['links']:
            v=canonical(u)
            need(v not in seen,k+' 与 '+seen.get(v,'')+' 视频重复 '+v)
            seen[v]=k
        for image in [w['cover'],*w.get('coverSources',{}).values(),*w.get('screenings',{}).values()]:
            if image:url(image)
    for k,ed in c['editions'].items():
        if ed.get('logo'):url(ed['logo'])
        for field in ('announcements','collections'):
            for link in ed.get(field,[]):url(link['url'])
        for match in ed.get('matches',[]):
            for side in ('left','right'):
                for row in match.get(side,[]):
                    if isinstance(row,dict) and row.get('workId'):
                        need((k,row['workId']) in entries,k+' 对阵引用无效 '+row['workId'])
    return c

def check(root=ROOT):
    return validate(read_catalog(root)[0])

def summary(ref,now):
    """Compare against the merge base stored in the checkout, without executing old code."""
    import subprocess
    need(re.fullmatch('[0-9a-f]{40}',ref),'需要基准提交的完整 SHA')
    if not subprocess.check_output(['git','ls-tree',ref,'data'],cwd=ROOT).strip():
        print('初次迁移，请核对生成内容与原站一致。');return
    out=subprocess.check_output(['git','archive','--format=zip',ref,'data/'],cwd=ROOT)
    old={k:{} for k in (*SECTIONS,'events')}
    with zipfile.ZipFile(io.BytesIO(out)) as z:
        for p in z.namelist():
            if not p.endswith('.json') or p.count('/')<2:continue
            group=p.split('/')[1]
            d=json.loads(z.read(p))
            if group=='events':old[group].update(d)
            elif group in SECTIONS:old[group].update((r['id'],r) for r in d)
    print('### 资料变化\n\n| 分类 | 新增 | 修改 | 移除 |\n|---|---:|---:|---:|')
    for group,title in zip([*SECTIONS,'events'],['作品','作者','组织','比赛']):
        prev=old[group]
        latest=now['editions'] if group=='events' else {x['id']:x for x in now[group]}
        changed=sum(1 for k in prev.keys()&latest.keys() if prev[k]!=latest[k])
        print(f'| {title} | {len(latest.keys()-prev.keys())} | {changed} | {len(prev.keys()-latest.keys())} |')
    print('\n链接、封面等按所属条目计算。另查 Files changed 中的待补标记、规则、页面和脚本差异。')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='cmd',required=True)
    sub.add_parser('check');sub.add_parser('build')
    sub.add_parser('diff').add_argument('ref')
    sub.add_parser('find').add_argument('query')
    opt=p.parse_args()
    c,locations=read_catalog(ROOT)
    if opt.cmd=='find':
        q=normalized(opt.query);matches=0
        for group in (*SECTIONS,'editions'):
            rows=c[group]
            for k,v in (rows.items() if isinstance(rows,dict) else ((r['id'],r) for r in rows)):
                if q in normalized(k+' '+json.dumps(v,ensure_ascii=False)):
                    matches+=1
                    if matches<=40:print(locations[group,k],k,v.get('title',v.get('name','')))
        print(matches,'项，最多显示 40 条')
        return
    validate(c)
    if opt.cmd=='diff':
        summary(opt.ref,c);return
    print('作品',len(c['works']),'作者',len(c['authors']),'组织',len(c['organizations']),'届次',len(c['editions']),'单投链接',sum(len(w['links']) for w in c['works']))
    sys.path.insert(0,str(ROOT))
    import preview
    blob=preview.assemble(ROOT)
    preview.smoke(blob,True)
    if opt.cmd=='build':
        folder=ROOT/'_site'
        need(not folder.exists(),'_site 已存在，请改用新的工作目录构建，日常预览用 python preview.py')
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            need(z.read('CNAME').decode().strip()=='madex.ganmouren.com','域名配置变化，请单独核实')
            for path in z.namelist():
                need(not path.startswith(('/', '.', 'data/', 'web/', 'rules/', 'docs/')) and '..' not in path.split('/') or path=='.nojekyll','非发布文件 '+path)
            z.extractall(folder)
        print('公开站已生成到 _site/')
if __name__=='__main__':
    try:main()
    except (ValueError,OSError,KeyError,TypeError) as e:sys.exit('检查失败，'+str(e))
