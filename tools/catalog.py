"""对公开目录作可预览的增补，遇到没有唯一解的冲突中止整批。"""
import re
from copy import deepcopy

import madex as m
from madex import need
from .rules import finish, cover_sources


def combine(a, b, path):
    if (type(a) is type(b) and a == b) or b is None or b == "":
        return a
    if a is None or a == "":
        return deepcopy(b)
    if isinstance(a, list) and isinstance(b, list):
        return a + [deepcopy(v) for v in b if v not in a]
    if isinstance(a, dict) and isinstance(b, dict):
        for k, v in b.items():
            a[k] = combine(a[k], v, path + "." + k) if k in a else deepcopy(v)
        return a
    raise ValueError(f"{path} 已有不同的值，请人工核对 {a!r} / {b!r}")


def replace_id(values, old, new):
    return list(dict.fromkeys(new if v == old else v for v in values))


def defaults(group):
    fields = {k: "" for k in m.FIELDS[group].split()}
    for k in ("authors", "events", "support", "tags", "credits", "links", "aliases",
              "profiles", "members", "works"):
        if k in fields:
            fields[k] = []
    if group == "works":
        fields.update(results={}, kind="unknown", mixed=False)
    if group == "organizations":
        fields["relations"] = {}
    return fields


class Catalog:
    def __init__(self, data, locations):
        self.data = data
        self.locations = locations
        self.index = {g: {r["id"]: r for r in data[g]} for g in m.SECTIONS}
        self.editions = data["editions"]
        self.redirects = data["authorRedirects"]
        self.coverage = data["coverage"]
        self.deleted = set()

    def merge_author(self, old, new):
        authors = self.index["authors"]
        if old not in authors and self.redirects.get(old) == new and new in authors:
            return
        a, b = authors[new], authors[old]
        for k in ("name", "sortName", "id", "avatar", "cover", "fallbackCover"):
            if not a.get(k) and b.get(k):
                a[k] = b[k]
        combine(a, {k: v for k,v in b.items()
                    if k not in ("id","name","avatar","cover","sortName","fallbackCover")}, new)
        a["aliases"] = [s for s in dict.fromkeys([*a["aliases"], b["name"]]) if s != a["name"]]
        for k in ("cover","fallbackCover"):
            if b.get(k) and b[k] not in [a.get("cover"), a.get("fallbackCover"), *a.get("coverAlternates", [])]:
                a.setdefault("coverAlternates", []).append(b[k])
        for w in self.data["works"]:
            if old in w["authors"]:
                w["authors"] = replace_id(w["authors"], old, new)
        for o in self.data["organizations"]:
            if old in o["members"]:
                o["members"] = replace_id(o["members"], old, new)
            rel = o["relations"]
            if old in rel:
                rel[new] = combine(rel.get(new), rel.pop(old), "组织关系 " + o["id"])
        flags = self.coverage["authors"]
        flags[new] = flags.get(new, 0) | flags.pop(old, 0)
        for alias in list(self.redirects):
            if self.redirects[alias] == old:
                self.redirects[alias] = new
        self.redirects[old] = new
        del authors[old]
        self.deleted.add(("authors", old))

    def merge_work(self, old, new):
        works = self.index["works"]
        a, b = works[new], works[old]
        for ed in self.editions.values():
            for match in ed.get("matches", []):
                ids = [entry.get("workId") for side in ("left","right")
                       for entry in match.get(side, []) if isinstance(entry,dict)]
                need(not (new in ids and old in ids), "同场对阵中两侧或同组均出现，需人工复核")
        for w in (a,b):
            images = cover_sources(w)
            if images:
                w["coverSources"] = images
        if a["kind"] == "unknown":
            a["kind"] = b["kind"]
        if b["kind"] == "unknown":
            b["kind"] = a["kind"]
        if "collab" in (a["kind"], b["kind"]):
            a["kind"] = b["kind"] = "collab"
        a["mixed"] |= b["mixed"]
        if a["mixed"]:
            b["kind"] = a["kind"]
        dates = [w["published"] for w in (a,b) if w["published"]]
        if dates:
            a["published"] = min(dates)
            a["year"] = a["published"][:4]
        else:
            a["year"] = min((w["year"] for w in (a,b) if w["year"]), default="")
        for k in ("cover", "subtitle", "translationSource"):
            if not a.get(k) and b.get(k) and (k != "translationSource" or a["subtitle"] == b["subtitle"]):
                a[k] = b[k]
        # 不猜没有来源的题名属于哪一个站点。
        if b["title"] not in (a["title"], a["subtitle"], *b.get("linkTitles", {}).values()):
            if not a["subtitle"]:
                a["subtitle"] = b["title"]
            else:
                need(b["title"] in a.get("linkTitles", {}).values(), "请先标明旧题名对应链接")
        if b["subtitle"]:
            need(b["subtitle"] in (a["subtitle"], a["title"], *b.get("linkTitles", {}).values()),
                 "译名冲突，请先保留各站原题")
        combine(a, {k:v for k,v in b.items() if k not in
                    ("id","title","titleSource","subtitle","translationSource","cover","mixed","published","year")}, new)
        finish(a)
        for o in self.data["organizations"]:
            if old in o["works"]:
                o["works"] = replace_id(o["works"], old, new)
        for ed in self.editions.values():
            for match in ed.get("matches", []):
                for side in ("left", "right"):
                    for row in match.get(side, []):
                        if isinstance(row, dict) and row.get("workId") == old:
                            row["workId"] = new
        del works[old]
        self.deleted.add(("works", old))

    def upsert(self, group, row, batch):
        key = row["id"]
        need(isinstance(key, str) and key and ("authors" != group or key not in self.redirects),
             f"{key} 是旧编号或无效编号，请检查重定向")
        need((group, key) not in self.deleted, "本批已归并 " + key)
        idx = self.index[group]
        if key not in idx:
            idx[key] = {**defaults(group), **deepcopy(row)}
            self.locations[group,key] = f"data/{group}/batch-{batch}.json"
            if group == "authors":
                self.coverage["authors"][key] = 3
        else:
            current = idx[key]
            if group == "works" and current["kind"] == "unknown" and row.get("kind"):
                current["kind"] = row["kind"]
            combine(current, row, group + "." + key)
        if group == "works":
            w = idx[key]
            for field in ("linkTitles","coverSources","linkRoles","repostLabels"):
                need(set(w.get(field, {})) <= set(w["links"]), "元数据对应链接不在作品里")
            finish(w)

    def promote(self, event, slot, work):
        ed = self.editions[event]
        pending = ed.get("pending", [])
        rows = [r for r in pending if r["slot"] == slot]
        need(len(rows) == 1, f"{event} 待补位置缺失或重复 {slot}")
        row = rows[0]
        w = self.index["works"][work]
        if event not in w["events"]:
            w["events"].append(event)
        combine(w["results"], {event: row.get("result", {})}, work)
        w["credits"] = combine(w["credits"], row.get("credits", []), work)
        pending.remove(row)
        finish(w)

    def update(self, payload):
        allowed = {"batch","sources","review","mergeAuthors","mergeWorks","promote","editions",*m.SECTIONS}
        need(isinstance(payload, dict) and set(payload) <= allowed, "批次字段不正确")
        batch = payload["batch"]
        need(re.fullmatch("[a-z0-9][a-z0-9_-]{0,63}", batch) and batch not in {"con","nul","aux","prn","com1","lpt1"}, "请用小写英文或数字命名批次")
        need(m.array(payload.get("sources")) and payload["sources"], "请列出核对依据 sources")
        for link in payload["sources"]:
            m.url(link)
        for group in (*m.SECTIONS, "mergeAuthors", "mergeWorks", "promote","review"):
            need(isinstance(payload.get(group, []), list), group + " 必须是数组")
        for action, fn in [("mergeAuthors", self.merge_author), ("mergeWorks", self.merge_work)]:
            for pair in payload.get(action, []):
                need(m.array(pair) and len(pair)==2 and pair[0]!=pair[1], "合并应给出两个不同 ID，旧的在前")
                fn(*pair)
        for event, ed in payload.get("editions", {}).items():
            if event in self.editions:
                for f in ("pending","matches","preliminary"):
                    need(f not in ed or self.editions[event].get(f) == ed[f],
                         "已有届次的节目、对阵、初审需逐项核对")
                combine(self.editions[event], ed, event)
            else:
                slug = ed["slug"]
                need(re.fullmatch(r".+ [0-9]{4}", event) and re.fullmatch(r"[a-z0-9][a-z0-9_-]*", slug),
                     "比赛全名需含年份，slug 需为小写英文、数字或连接符")
                need(ed.get("series") and (ed.get("announcements") or ed.get("collections")), "请提供比赛系列名及公告或合集")
                self.editions[event] = dict.fromkeys(
                    "start end periodLabel intro subtitle organizer description logo region format scope".split(), "")
                self.editions[event].update(announcements=[],collections=[])
                self.editions[event].update(deepcopy(ed))
                self.locations["editions",event] = f"data/events/{event[-4:]}/{slug}.json"
                self.coverage["events"][event] = 1
        for group in m.SECTIONS:
            rows = payload.get(group, [])
            need(len({r["id"] for r in rows}) == len(rows), group + " 批内 ID 重复")
            for row in rows:
                self.upsert(group, row, batch)
        for item in payload.get("promote", []):
            self.promote(**item)
        for g in m.SECTIONS:
            self.data[g] = list(self.index[g].values())
        for item in payload.get("review", []):
            group = item["group"]
            key = item["id"]
            flags = item["flags"]
            need(group in ("authors", "events") and type(flags) is int
                 and flags in (range(4) if group=="authors" else range(2)), "核查标记无效")
            need(item.get("reason", "").strip(), "更新核查范围必须写明原因")
            need(key in (self.index["authors"] if group=="authors" else self.editions), "核查对象不存在")
            if group=="events" and not flags:
                need(not self.editions[key].get("pending"), "仍有节目待补，不能标记整届完成")
            self.coverage[group][key] = flags
        return m.validate(self.data)
