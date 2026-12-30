# MADex 资料工具

在克隆的仓库根目录运行，使用 Python 3.11 或更新版本，无需安装数据库服务或第三方包。**只维护一份 `data/`**。本机生成的备份、草稿和旧库路径留在 `.local/`，不要强制加入 Git。网站只发布构建产物，公开仓库里的源码和数据依然对读者可见。

## 让 AI 做一次补录

> 先读 AGENTS.md 和 rules/收录原则.md，同步 main 后开独立分支。用 python -m tools gaps --year 2025 查待核条目。选一部缺封面的作品，用 madex.py find 查重，核对真实投稿。保存增量到 .local/task.json，运行 python -m tools import .local/task.json --diff。把证据、文件变化及不确定项发给我，先别应用或上传。

看完差异再执行。改动写入本机工作分支，工具不会提交或发布。

```sh
python -m tools import .local/task.json --apply
python -m unittest test_madex tests.test_tools
python madex.py check
git diff
git status --short
python preview.py
```

打开 [本机预览](http://127.0.0.1:17427/)。新建的 JSON 也要审查，普通 git diff 不显示未跟踪文件。确认后再把有关文件和可公开的核对来源提交给站主。

## 查重与待办

- `python madex.py find "作者名或视频号"` 查 ID 和原记录所在文件。先按 BV、Nico、YouTube 原号，再按作者、别名和题名对照。
- `python -m tools gaps --year 2025 --limit 100` 列该届次年份的缺项。不指定年份看全库。一个对象可以有多处缺项，行数不能当作缺失作品数。只有展映、缺头像、缺日期和未核全是不同情况。
- `python -m tools history 作品ID` 查询这台电脑应用过的批次及来源。以批次为单位记录依据，建议一个主题一批。

## 增量格式

在本机创建 `.local/`，用 UTF-8 保存待审 JSON。下列 ID 和地址均为格式示意，替换为真实记录再用。批次名使用小写英文、数字、短横线或下划线。新建条目可以只提供必要字段，工具填入空值。对已有 ID，工具补空字段、合并列表和字典，出现不同的已填值就停止，需人工选择。批次按作者合并、作品合并、届次、普通条目、节目转正、待补标记处理。合并对象必须事先存在。

```json
{
  "batch": "example-01",
  "sources": ["https://example.org/official"],
  "authors": [{"id":"demo-editor","name":"示例作者","profiles":["https://example.org/artist"]}],
  "organizations": [{"id":"demo-team","name":"示例社团","members":["demo-editor"],"relations":{"demo-editor":{"role":"成员署名","source":"https://example.org/members"}}}],
  "editions": {
    "示例赛 2025": {"slug":"demo-event","series":"示例赛","announcements":[{"label":"比赛公告","url":"https://example.org/official"}]}
  },
  "works": [{
    "id":"demo-work","title":"示例作品","authors":["demo-editor"],"tags":["静止系MAD"],
    "links":["https://example.org/video"],
    "linkTitles":{"https://example.org/video":"示例作品"},
    "linkRoles":{"https://example.org/video":"作者投稿"},
    "coverSources":{"https://example.org/video":"https://example.org/cover.jpg"},
    "events":["示例赛 2025"],"results":{"示例赛 2025":{"status":"入围"}}
  }]
}
```

每项只写要补的字段。同一增量里相同 ID 只出现一次。新条目放入 `data/分类/batch-批次名.json`，比赛按年份、slug 单独存放。已有条目原地更新。已存在的对阵、初审、整张节目单不作数组拼接，需逐条核对。该工具处理候选数据，作者身份、完整稿、纯 PV、练习作、奖项来源和标签歧义仍须人工复核。标题按已标明的投稿角色选择，MADMAX 优先正式版。图源无法归属时保留原封面，同档画质由人确认。

### 合并与转正

下面是可以单独放进批次的字段。先用站主确认的记录，在其他人没有同时改本地文件时执行。

| 字段 | 示例与含义 |
| --- | --- |
| `mergeAuthors` | `[["旧作者ID","保留ID"]]`。改主创、组织成员、旧地址和待核标记。保留主账号显示名，旧名加入别名。 |
| `mergeWorks` | `[["旧作品ID","保留ID"]]`。汇集链接、题名来源、赛果、展映、组织和对阵引用。需要先核同一作品、发布版本和不同分 P。 |
| `promote` | `[{"event":"示例赛 2025","slot":"slot-01","work":"demo-work"}]`。将待补节目成绩及名单文字接回作品，移除该届占位。先核对节目题名、作者和视频。 |
| `review` | `[{"group":"authors","id":"demo-editor","flags":2,"reason":"作品目录已核，资料仍待核"}]`。作者 1 表示作品、2 表示资料、3 表示两者待核。比赛用 events 和完整届名，1 表示待核。0 表示已核全。 |

合并或转正只执行一次。遇到缺失 ID 或槽位先查对应 Git 记录。不要把只核过一个视频平台当作全部核完。

### 获取图片外链

仅核验已有链接。可用本机保存的公开接口响应离线提取，或者在允许访问时明确加 `--online`，每次只请求一条 B 站公开数据。遇到限流即停，不提供 Cookie。头像和非默认头图只补空缺。多 P 需手工核对，无法确认时不取整辑图。

```sh
python -m tools media works 作品ID BV号 --offline .local/video.json --save
python -m tools media authors 作者ID 数字UID --online --save
python -m tools media organizations 组织ID 数字UID --offline .local/card.json --save
```

命令会打印增量，带 `--save` 才写入本机草稿。核对后使用前述 import 流程。其他站点的已核实外链用普通批次导入。

## 备份和旧资料

- 缺省只试导。确认后加 `--apply`，在 `.local/history/批次名/` 备份原文件、增量及路径清单。写入异常会尝试还原本次已改文件。断电或进程中断后，先检查 Git 差异及清单。成功批次有 complete 标志。只有确认没有写入进程后再处理残留的 write.lock。切勿一键清空整个工作区。
- 有旧资料的站主可运行 `python -m tools legacy --db "旧工程/data/catalog.sqlite3"` 只读比较公开 ID 和投稿链接。也可把旧库绝对路径单独写在本机 `.local/legacy-path.txt` 后运行 `python -m tools legacy`，末尾追加 ID 可看原来源、横幅和核查记录。历史笔记可能包含非公开信息，不要把输出原样贴进 PR。
- 旧的分年补丁、原始缓存、SQLite 后台和旧发布程序均留在原工程，不需要在队友电脑上安装。只在新版 JSON 中继续维护，不双写，不从旧库反向覆盖已合并的工作。
