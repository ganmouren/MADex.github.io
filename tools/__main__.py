"""在仓库根目录运行 python -m tools --help。"""
import argparse
import json
from pathlib import Path
import sqlite3
import sys

import madex as m
from . import audit, media, transaction


def main():
    parser=argparse.ArgumentParser(description="MADex 资料维护。默认不改资料，不推送。")
    sub=parser.add_subparsers(dest="cmd",required=True)
    edit=sub.add_parser("import",help="预检增量 JSON，确认后加 --apply")
    edit.add_argument("path",type=Path)
    edit.add_argument("--apply",action="store_true")
    edit.add_argument("--diff",action="store_true")
    report=sub.add_parser("gaps",help="按比赛年列出缺项")
    report.add_argument("--year",choices=[str(y) for y in range(1990,2101)],metavar="YYYY")
    report.add_argument("--limit",type=int,default=20)
    old=sub.add_parser("legacy",help="只读核对旧数据库，可附上作者、作品 ID 或届次全名查看来源和核查记录")
    old.add_argument("--db",type=Path)
    old.add_argument("ref",nargs="?")
    logs=sub.add_parser("history",help="本机已应用批次的来源")
    logs.add_argument("ref")
    meta=sub.add_parser("media",help="提取已登记 B 站投稿图、头像或头图，输出增量草稿")
    meta.add_argument("group",choices=m.SECTIONS)
    meta.add_argument("id")
    meta.add_argument("value",help="BV 号或 UID")
    how=meta.add_mutually_exclusive_group(required=True)
    how.add_argument("--offline",type=Path,help="本机保存的公开响应 JSON")
    how.add_argument("--online",action="store_true",help="手动发起一次公开请求")
    meta.add_argument("--save",action="store_true",help="在 .local 保存草稿")
    opt=parser.parse_args()
    if opt.cmd=="import":
        transaction.execute(m.ROOT,m.parse(opt.path),opt.apply,opt.diff)
        return
    if opt.cmd=="history":
        audit.history(m.ROOT,opt.ref)
        return
    c=m.check()
    if opt.cmd=="gaps":
        m.need(opt.limit>=0,"limit 不能为负数")
        audit.report(c,opt.year,opt.limit)
    elif opt.cmd=="legacy":
        db=opt.db
        if db is None:
            cfg=m.ROOT/".local/legacy-path.txt"
            m.need(cfg.is_file(),"请通过 --db 指定旧库，或在 .local/legacy-path.txt 写入文件路径")
            db=Path(m.raw(cfg).strip())
        audit.legacy(c, db, opt.ref)
    elif opt.cmd=="media":
        def read(path):
            if opt.online:
                return media.fetch(path)
            body=json.loads(m.raw(opt.offline),object_pairs_hook=m.unique)
            m.need(body.get("code",0)==0,"平台响应异常")
            return body.get("data",body)
        batch=media.suggest(c,opt.group,opt.id,opt.value,read)
        print(transaction.serialize(batch))
        if opt.save:
            local=m.ROOT/".local"
            m.need(local.resolve().parent==m.ROOT and not local.is_symlink(),"本机目录异常")
            local.mkdir(exist_ok=True)
            file=local/(batch["batch"]+".json")
            with file.open("x",encoding="utf8") as out:
                out.write(transaction.serialize(batch))
            print("已保存草稿",file)


if __name__=="__main__":
    try:
        main()
    except (ValueError,KeyError,TypeError,AttributeError,OSError,sqlite3.Error) as exc:
        sys.exit("操作停止，"+str(exc))
