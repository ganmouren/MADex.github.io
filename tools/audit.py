"""当前缺项和旧库核对。旧库只读，不参与发布。"""
import json
import sqlite3
from collections import Counter
from contextlib import closing
from pathlib import Path

from madex import need


def gaps(c, year=None):
    events = {k for k in c["editions"] if not year or k.endswith(" "+year)}
    works = [w for w in c["works"] if not year or events.intersection(w["events"])]
    authors = {a for w in works for a in w["authors"]}
    for k in sorted(events):
        ed = c["editions"][k]
        if c["coverage"]["events"].get(k):
            yield "比赛",k,"名单待核"
        if not ed["logo"]:
            yield "比赛",k,"缺当届封面"
        for entry in ed.get("pending", []):
            yield "比赛",k,"待补节目", entry.get("slot",""),entry.get("title","")
    for w in works:
        issues = []
        if not w["links"]:
            issues.append("仅展映")
        if not w["cover"] and not any(w.get("coverSources",{}).values()):
            issues.append("缺封面")
        if not w["published"]:
            issues.append("缺日期")
        if w["kind"]=="unknown":
            issues.append("分类待核")
        if issues:
            yield "作品",w["id"],"、".join(issues),w["title"]
    for a in c["authors"]:
        if year and a["id"] not in authors:
            continue
        flags = c["coverage"]["authors"].get(a["id"],0)
        issues = [name for bit,name in [(1,"作品待核"),(2,"资料待核")] if flags & bit]
        if not a["profiles"]:
            issues.append("缺主页")
        if not a["avatar"]:
            issues.append("缺头像")
        if issues:
            yield "作者",a["id"],"、".join(issues),a["name"]
    for o in c["organizations"]:
        if year and not (authors.intersection(o["members"]) or any(
                w["id"] in o["works"] for w in works)):
            continue
        issues = [label for key,label in (("profiles","缺主页"),("avatar","缺头像"),
                  ("cover","缺头图"),("members","无成员资料")) if not o.get(key)]
        if issues:
            yield "组织",o["id"],"、".join(issues),o["name"]


def report(c, year, limit):
    rows = list(gaps(c,year))
    print("按缺项行统计", dict(Counter(row[0] for row in rows)))
    for row in rows[:limit]:
        print(*row,sep="\t")
    print("显示",min(limit,len(rows)),"/",len(rows))


def legacy(c, path, ref=None):
    # 不运行旧工程中的 Python 脚本或导入旧库内容。
    need(path.is_file(), "找不到原数据库，请用 --db 指定 catalog.sqlite3")
    with closing(sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True)) as db:
        db.execute("PRAGMA query_only=ON")
        db.execute("PRAGMA trusted_schema=OFF")
        db.execute("BEGIN")
        old = {r[0] for r in db.execute("SELECT id FROM works WHERE kind NOT GLOB 'archived_*'")}
        links = {(w,u) for w,u in db.execute("SELECT work,url FROM links") if w in old}
        for label,left,right in [
            ("作品",old,{w["id"] for w in c["works"]}),
            ("投稿关联",links,{(w["id"],u) for w in c["works"] for u in w["links"]}),
            ("作者",{r[0] for r in db.execute("SELECT id FROM authors")},{a["id"] for a in c["authors"]}),
            ("组织",{r[0] for r in db.execute("SELECT id FROM organizations")},{o["id"] for o in c["organizations"]}),
            ("届次",{r[0] for r in db.execute("SELECT name FROM editions")},set(c["editions"]))]:
            print(f"{label}  旧版 {len(left)}  当前 {len(right)}  仅旧版 {len(left-right)}  仅当前 {len(right-left)}")
        for table in ("source_log","local_review","library_changes","banner_sources"):
            print(table,db.execute("SELECT count(*) FROM "+table).fetchone()[0])
        if ref:
            db.row_factory=sqlite3.Row
            for table in ("source_log","local_review","banner_sources"):
                for row in db.execute("SELECT * FROM "+table+" WHERE ref=?", (ref,)):
                    print(table,json.dumps(dict(row),ensure_ascii=False))


def history(root, ref):
    for path in sorted((root/".local/history").glob("*/batch.json")):
        if not (path.parent/"complete").is_file():
            continue
        batch=json.loads(path.read_text("utf8"))
        ids={row["id"] for group in ("authors","works","organizations") for row in batch.get(group,[])}
        ids.update(batch.get("editions",{}))
        ids.update(row["id"] for row in batch.get("review",[]))
        for field in ("mergeAuthors","mergeWorks"):
            ids.update(v for pair in batch.get(field,[]) for v in pair)
        for row in batch.get("promote",[]):
            ids.update(row.values())
        if ref in ids:
            print(batch["batch"],*batch["sources"])
