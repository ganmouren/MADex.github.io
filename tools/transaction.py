"""在临时目录试导，用同一套站点校验器回读，确认后仅替换有变化的文件。"""
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory, NamedTemporaryFile
import difflib
import hashlib
import json
import os
import shutil

import madex as m
from madex import need
from .catalog import Catalog


def serialize(value):
    if isinstance(value, list):
        lines = [json.dumps(row, ensure_ascii=False, separators=(",", ":"), allow_nan=False) for row in value]
        return "[\n" + ",\n".join(lines) + "\n]\n"
    return json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n"


def files(data, locations):
    result = defaultdict(list)
    for group in m.SECTIONS:
        for row in data[group]:
            result[locations[group,row["id"]]].append(row)
    for name, ed in data["editions"].items():
        path = locations["editions",name]
        need(path not in result, "届次路径冲突 " + path)
        result[path] = {name:ed}
    for key in ("authorRedirects","orgRedirects","coverage"):
        result["data/" + key + ".json"] = data[key]
    return result


def snapshot(root):
    return {f.relative_to(root):hashlib.sha256(f.read_bytes()).digest()
            for f in (root/"data").rglob("*.json")}


def replace(target, content, scratch):
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=scratch, delete=False) as temp:
        temp.write(content)
    os.replace(temp.name, target)


def execute(root, payload, apply=False, detail=False):
    root = Path(root).resolve()
    need(not (root/"data").is_symlink() and (root/"data").resolve().parent == root, "数据目录不能链接到外部")
    need(not (root/".local").is_symlink() and (root/".local").resolve().parent == root, "本机目录必须在工程内")
    # 先在独立副本中读写，出错不会留下半批 JSON。
    original = snapshot(root)
    with TemporaryDirectory() as tmp:
        staging = Path(tmp)
        shutil.copytree(root/"data", staging/"data", symlinks=True)
        data, loc = m.read_catalog(staging)
        m.validate(data)
        original_paths = set(files(data, loc))
        updated = Catalog(data, loc).update(payload)
        out = files(updated, loc)
        changes = {}
        for path in sorted(original_paths | set(out)):
            target = staging / path
            need(target.resolve().is_relative_to(staging/"data"), "文件超出数据目录")
            rows = out.get(path, [])
            if path in original_paths:
                if m.parse(target) == rows:
                    continue
            else:
                need(not target.exists(), "已有同名数据文件 " + path)
            before = m.raw(target) if target.exists() else ""
            after = serialize(rows)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(after, "utf8", newline="\n")
            changes[path] = after.encode("utf8")
            print(path)
            if detail:
                print("\n".join(difflib.unified_diff(before.splitlines(),after.splitlines(),n=0,lineterm="")))
        checked, stored = m.read_catalog(staging)
        m.validate(checked)
        for path, rows in files(checked, stored).items():
            need(path in out and rows == out[path], "试导回读差异 " + path)
        for group in m.SECTIONS:
            need(len(checked[group]) == len(updated[group]), "试导条数异常 " + group)
        if not apply or not changes:
            print("预检通过，未写入" if not apply else "无变化", len(changes), "个文件")
            return list(changes)
        folder = root/".local"
        folder.mkdir(exist_ok=True)
        key = payload["batch"]
        backup = folder/"history"/key
        need(not backup.exists(), "批次已使用，请核对上次结果或换新批次")
        with (folder/"write.lock").open("x") as lock:
            try:
                need(original == snapshot(root), "数据在预检期间已改变，请重新运行")
                backup.mkdir(parents=True)
                (backup/"batch.json").write_text(serialize(payload),"utf8")
                (backup/"files.json").write_text(serialize({"paths":list(changes)}),"utf8")
                for name in changes:
                    if (root/name).exists():
                        path = backup/name
                        path.parent.mkdir(parents=True,exist_ok=True)
                        shutil.copyfile(root/name, path)
                written = []
                try:
                    for name, content in changes.items():
                        path = root/name
                        prior = (backup/name)
                        need((not prior.exists() and not path.exists()) or
                             (prior.exists() and prior.read_bytes()==path.read_bytes()), "文件已被修改 " + name)
                        replace(path,content,folder)
                        written.append(name)
                    m.check(root)
                    (backup/"complete").touch()
                except BaseException:
                    for name in reversed(written):
                        path = root/name
                        prior = backup/name
                        if path.read_bytes() == changes[name]:
                            if prior.exists():
                                replace(path,prior.read_bytes(),folder)
                            else:
                                path.unlink()
                    raise
            finally:
                lock.close()
                (folder/"write.lock").unlink()
        print("已更新",len(changes),"个文件。原文件和本批依据位于",backup)
        return list(changes)
