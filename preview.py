"""MADex UI 本地预览。只在回环地址提供构建后的公开文件，不暴露仓库或数据库。"""
from __future__ import annotations
import argparse, hashlib, io, mimetypes, re, shutil, subprocess, sys, tempfile, threading, zipfile
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,unquote
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import madex as m
import publish_static as build
PAGES=('index.html','app.js','style.css','about.html','resources.html','route-init.js','mark.svg','reel.svg','anon-viewer.html')
LAYERS=('10-shared','20-works','30-authors','40-orgs','50-events','60-about')
def read_source(repo,name):
    file=repo/'web'/name
    m.need(file.resolve().is_relative_to(repo) and not file.is_symlink() and file.stat().st_size<2_000_000,'界面文件超限或路径异常')
    return m.raw(file)
def compose(repo):
    sources={name:read_source(repo,name) for name in PAGES}
    for slug in LAYERS:
        layer=read_source(repo,'styles/'+slug+'.css').strip()
        if not re.sub(r'/\*.*?\*/','',layer,flags=re.S).strip():continue
        sources['style.css']+='\n/* MADex '+slug+' */\n'+layer+'\n'
    for filename,body in sources.items():
        m.need(not any(tag in body for tag in ('BEGIN OPENSSH','PRIVATE KEY','github_pat_','ghp_','C:\\Users\\','F:\\','127.0.0.1:17426','catalog.sqlite3')),filename+' 可能包含本地信息')
        if not filename.endswith('.svg'):
            sources[filename]=body.replace('\n','\r\n')
    return {k:v.encode('utf8') for k,v in sources.items()}
def assemble(repo):
    c=m.check(repo)
    files=compose(repo)
    with tempfile.TemporaryDirectory(prefix='madex-ui-') as td:
        web=Path(td)/'web';web.mkdir()
        for k,v in files.items():(web/k).write_bytes(v)
        content=build.package(web,c,None)
    return content
def smoke(blob,parse_js=False):
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        paths=set(z.namelist())
        expect={'index.html','catalog.js','app.js','style.css','works/index.html','authors/index.html','events/index.html','orgs/index.html','about/index.html'}
        m.need(expect<=paths,'预览缺入口')
        m.need(len(paths)==len(z.namelist()) and z.testzip() is None,'构建压缩包异常')
        main=z.read('index.html')
        m.need(b'catalog.js' in main and b'app.js' in main and b'style.css' in main,'入口缺资源')
        if parse_js:
            cmd=shutil.which('node')
            if cmd:
                subprocess.run([cmd,'--check','-'],input=z.read('app.js'),check=True)
            else:print('未安装 Node.js，跳过 app.js 语法检查')
        print('预览构建通过，共',len(paths),'个静态文件。',flush=True)
class Preview:
    def __init__(self,root):
        self.root=root;self.lock=threading.Lock()
        self.rebuild()
    def revision(self):
        names=[self.root/'web'/name for name in PAGES]
        names.extend(self.root/'web'/'styles'/(k+'.css') for k in LAYERS)
        names.extend(sorted((self.root/'data').rglob('*.json')))
        names.extend([self.root/'CNAME',self.root/m.RULES])
        return tuple((p,p.stat().st_mtime_ns,p.stat().st_size) for p in names)
    def rebuild(self):
        rev=self.revision()
        if rev==getattr(self,'last',None):return
        blob=assemble(self.root)
        smoke(blob)
        self.zip=zipfile.ZipFile(io.BytesIO(blob))
        self.paths=set(self.zip.namelist())
        self.last=rev
    def get(self,path):
        with self.lock:
            p=path.strip('/') or 'index.html'
            if '/' in p and any(x in ('..','.') for x in p.split('/')):return None
            if p.endswith('.html') or '.' not in p.split('/')[-1]:
                self.rebuild()
            if p not in self.paths:p+='/index.html'
            if p not in self.paths:return None
            data=self.zip.read(p)
            ext=p.split('.')[-1]
            kind={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','js':'text/javascript; charset=utf-8','svg':'image/svg+xml'}.get(ext,'application/octet-stream')
            return data,kind
def serve(preview,port):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get('Host','').lower() not in ('127.0.0.1:'+str(port),'localhost:'+str(port)):
                self.send_error(403);return
            try:res=preview.get(unquote(urlsplit(self.path).path))
            except Exception as e:
                print('重建失败',e,flush=True);self.send_error(500,'Preview build failed. See terminal.');return
            if not res:self.send_error(404);return
            data,kind=res
            self.send_response(200)
            self.send_header('Content-Type',kind);self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Length',str(len(data)));self.end_headers()
            if self.command!='HEAD':self.wfile.write(data)
        do_HEAD=do_GET
        def log_message(self,*args):pass
    with ThreadingHTTPServer(('127.0.0.1',port),Handler) as http:
        print('本机预览 http://127.0.0.1:'+str(port)+'/  保存后刷新网页。按 Ctrl+C 停止。',flush=True)
        try:http.serve_forever()
        except KeyboardInterrupt:pass
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--port',type=int,default=17427)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    if a.check:smoke(assemble(HERE),True);return
    serve(Preview(HERE),a.port)
if __name__=='__main__':main()
