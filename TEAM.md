# MADex 协作指南

**受邀队友只需克隆一次。** 每次做新任务，在同一个文件夹里同步最新版，开一个任务分支。站主自己改东西也走同一套流程。

[首次加入](#g-member) · [更新数据](#g-data) · [修改 UI](#g-ui) · [提交 PR](#g-submit) · [处理冲突](#g-faq) · [站主操作](#g-owner) · [协作原理](#g-how)

| 你遇到的情况 | 走哪条流程 | 交给站主看什么 |
| --- | --- | --- |
| 作品缺原稿、作者少一个别名、比赛名次有误 | [更新数据](#g-data) | 原始出处和改动的记录 |
| 作品封面显示太小、作者名被截断、搜索卡顿 | [修改 UI](#g-ui) | 相同页面在电脑和手机上的前后对比 |
| 要改收录范围、字段结构、检查或发布程序 | [先讨论方案](#g-rule) | 影响范围、兼容办法和测试结果 |

<a name="g-member"></a>

## 第一次加入

1. **接受邀请。** 用自己的 GitHub 账号打开邀请邮件或站内通知，点 **Accept invitation**。如果只想提供一条线索，可以直接[提 Issue](https://github.com/ganmouren/MADex.github.io/issues/new)，附上公开链接。
2. **准备工具。** 安装 [Git](https://git-scm.com/downloads) 和 [Python 3.11 或更高版本](https://www.python.org/downloads/)，准备好 Codex。喜欢用图形界面的队友可以选装 [GitHub Desktop](https://desktop.github.com/)。
3. **克隆一次。** 在准备用来存放项目的目录打开终端，运行 `git clone https://github.com/ganmouren/MADex.github.io.git`。如果用 Desktop，点 **File → Clone repository → URL**，填同一个网址，点 **Clone**。两种方式选一种即可。
4. **打开项目。** 在 Codex 打开新生成的 `MADex.github.io` 文件夹。确认顶层同时有 `AGENTS.md`、`madex.py`、`data/` 和 `web/`。只打开其中一个子文件夹会漏掉项目说明。

受邀成员无需 Fork。第一次推送时，按登录提示使用受邀账号。已经克隆过的队友直接[从原文件夹开始](#g-start)。

**第一次可以先试试这句话。**

> 请只读检查当前文件夹是不是 ganmouren/MADex.github.io 的工作副本，告诉我当前分支、是否有未提交的修改、Git 和 Python 能否运行。请运行 python madex.py check，解释结果，先别改文件或上传。

没有加入仓库但想贡献代码或数据？在 GitHub 点 **Fork**，克隆你自己账号下的副本。提醒 AI 从原仓库的 `main` 同步，推送到自己副本的任务分支，向原仓库提交 PR。

<a name="g-start"></a>

## 每次开工前

打开原来的文件夹，先看 [Issues](https://github.com/ganmouren/MADex.github.io/issues) 和 [正在审核的 PR](https://github.com/ganmouren/MADex.github.io/pulls)。分工尽量具体，例如“我补黄金祭 2025 第一天的作者投稿，其他天留给大家”。

- **有上次没交的改动**，先让 AI 列出来，确认归属后再切分支。不要点 Discard changes。
- **原 PR 还在审核，想继续修改它**，回到原任务分支。再次推送就会更新原 PR。
- **准备开始新任务**，从最新的 `main` 开新分支。下面两段指令已经包含同步和建分支，选一段即可。
- **用命令行开工**，先运行 `git status`。工作区干净且上个任务已结束时，依次运行 `git switch main`、`git pull --ff-only origin main`、`git switch -c data/2025-mmgc-day1`。最后一条里的分支名换成本次任务名，例如 `ui/author-name`。同步报错就先停下，保留本地修改。
- **想自己点按钮**，在 Desktop 用 **Current Branch → main → Fetch origin**，出现 **Pull origin** 就点它。再选 **Current Branch → New Branch**，从 `main` 创建分支。告诉 AI 分支已建好，避免重复创建。

<a name="g-data"></a>

## 路线 A · 更新数据

**以补黄金祭作品的 B 站作者原稿为例。** 如果作品已经有 Nico 投稿，目标是让同一部作品多一个可播放的入口，同时保留原有成绩与链接。

### 先把这段发给 AI

> 按 AGENTS.md 操作。检查工作区，保留已有改动，同步原仓库最新 main，读收录原则和变更记录。新建 data/2025-mmgc-day1 分支。只检查黄金祭 2025 第一天，给已收作品补 B 站作者原稿。先用视频号、作者及别名、题名查重，再核实投稿人、片长、简介和分 P。保留现有链接、比赛记录和奖项。批量导入先看差异，有冲突就停下列给我。把确认无误的修改写入本地，跑完整检查并启动预览。列出改动前后、公开出处、没确认的项目和预览地址。不要推送或发 PR。

换任务时，改掉分支名、年份、比赛和目标即可。比如把范围换成“给作者补公开主页”，分支名换成 `data/author-profiles`。

### 看 AI 改了哪里

| 需要更新 | 仓库位置 |
| --- | --- |
| 作品、投稿链接、作品封面、参赛成绩 | [data/works/](data/works/) |
| 作者主显示名、别名、头像、主页 | [data/authors/](data/authors/) |
| 组织资料、成员关系 | [data/organizations/](data/organizations/) |
| 当届公告、赛程、对阵、待补节目 | [data/events/](data/events/)，按年份和比赛分文件 |
| 待补标记 | [data/coverage.json](data/coverage.json)，核全后由站主确认 |

一条旧记录沿用原 ID。新资料可以单独建一个批次文件。批量补录用[资料工具](tools/README.md)，先看 `--diff`，确认后用 `--apply` 写入本地。`.local/` 里的草稿和备份留在本机。

### 提交前自己看一遍

- 点开作品页和比赛页，检查新链接能否打开正确作品或分 P，原有链接、名次和评语是否还在。
- 核对原作者和上传者。转载、代投、合作的主创可能不同。同名、同素材都不足以证明是同一个人或同一部作品。
- 没有证据的项目写进 PR 的待核项。删记录、合并账号或作品、把待补节目挂回作品、撤下待补标记前，先让站主确认。

检查完就去[提交 PR](#g-submit)。

<a name="g-ui"></a>

## 路线 B · 修改 UI

**以手机上作者名字显示不全为例。** 先记下出问题的页面地址、屏幕宽度和复现步骤。用同一个作者比较改前和改后，避免换了短名字就看不出问题。

### 先把这段发给 AI

> 按 AGENTS.md 操作。检查工作区，保留已有改动，同步原仓库最新 main，新建 ui/author-name 分支。先在本地复现作者名片在手机上截断长名字的问题，记录页面和改前截图。优先调整 web/styles/30-authors.css，保留原显示名和数据。找有头图、无头图和长名字的作者，在手机宽度 390px 和桌面宽度 1440px 下对比。检查头像、组织、待补标签和主页按钮是否被挡住，跑完整检查。给我预览地址、改动文件和前后截图，无法实测的地方请注明。不要推送或发 PR。

改成其他页面时，换掉分支名、复现步骤、目标和对应文件。想尝试两套设计，可以各开一个分支，各自交对比图，选定后再合并。

### 从哪个文件改

| 页面或行为 | 优先查看 |
| --- | --- |
| 共用样式、作品列表 | [10-shared.css](web/styles/10-shared.css)、[20-works.css](web/styles/20-works.css) |
| 作者名片、组织页面 | [30-authors.css](web/styles/30-authors.css)、[40-orgs.css](web/styles/40-orgs.css) |
| 比赛、关于 | [50-events.css](web/styles/50-events.css)、[60-about.css](web/styles/60-about.css) |
| 页面结构、搜索、筛选和点击行为 | [web/app.js](web/app.js)、[web/index.html](web/index.html) |

### 提交前自己看一遍

- 打开本地预览，对照改前、改后截图。手机上检查横向溢出、文字截断和按钮点击，电脑上检查悬停、点击和返回。
- 改共用样式时，顺便打开另一个使用相同组件的页面。改搜索或筛选时，试一次有结果和一次无结果。
- 纯 UI 任务通常只改 `web/`。如果为了显示效果还得改数据库字段，先和站主讨论。截图去掉个人信息后附在 PR 中。

检查完就去[提交 PR](#g-submit)。

<a name="g-submit"></a>

## 两条路线都这样交 PR

### 1. 先在自己电脑上看

让 AI 在仓库根目录运行下面的命令。前两条通过后，第三条会启动[本地预览](http://127.0.0.1:17427/)。预览期间保持终端运行，结束时按 Ctrl+C。

```sh
python -m unittest test_madex tests.test_tools
python madex.py check
python preview.py
```

预览地址只能在启动它的电脑上打开。提交给别人时附公开出处或截图。想查重复项或缺项，可以让 AI 运行 `python madex.py find "作者名或视频号"` 和 `python -m tools gaps --year 2025 --limit 20`。

### 2. 确认后把这段发给 AI

网页和 AI 都按[同一份 PR 模板](.github/pull_request_template.md)写正文。后续有新提交时，把变化补到原说明里，方便审核者一次看全。

- **改了什么**　按资料、界面、文档等实际改动分条列全，顺手修复的问题也写上。
- **如何验证**　写明检查结果，附公开出处或前后对比。只勾选已经完成的检查。
- **待确认事项**　说明缺什么、为什么没确认、需要谁判断。没有就写「无」。

> 我已看过本地效果。请再同步原仓库最新 main 到当前任务分支，保留双方修改，有歧义先问我。检查本次改动和新增文件，重新运行单元测试与 python madex.py check。通过后只提交本任务文件，推送到我的任务分支，向 ganmouren/MADex.github.io 的 main 发起 PR。标题写清范围。按 .github/pull_request_template.md 的三个标题和顺序填写正文，列全本次改动、核查依据和待确认事项。给我 PR 地址。若无法代开，请给我可点击的创建地址、标题和正文。不要合并。

**仓库公开。** 推送分支后别人就能看到文件。排除 `.local/`、`_site/`、数据库备份、缓存、登录凭据和私人消息。

### 3. 如果 AI 没有完成上传

先运行 `git status -sb`，确认当前是自己的任务分支。下面两种方式任选其一，已经提交或推送的步骤可以跳过。

**用命令行。** 以只改作者页样式为例。把文件路径和提交说明换成自己的，检查暂存区只包含这次任务后再提交。

```sh
git add -- web/styles/30-authors.css
git diff --cached
git commit -m "修正手机端作者名被截断的问题"
git push -u origin HEAD
```

推送成功后按下方第 3 步开 PR。已经有 PR 时，推送到原分支即可。

**用 GitHub Desktop。**

1. **只改了本地文件。** 在 GitHub Desktop 确认 **Current Branch** 是本次任务分支。在 **Changes** 只勾这次改的文件，填 **Summary**，点 **Commit to 分支名**。
2. **已提交到本机。** 点击 **Publish branch**。这个分支之前传过就点 **Push origin**。
3. **分支已上传。** 打开[新建 PR](https://github.com/ganmouren/MADex.github.io/compare)，左边 **base** 选 `main`，右边 **compare** 选任务分支。确认差异，点 **Create pull request**，填写标题、正文再提交。
4. **已经有 PR。** 把 PR 链接发给站主。需要修改时，继续在原分支提交并推送，原 PR 会自动更新。合并后切回 `main` 拉取新版，下一个任务再开分支。

<a name="g-faq"></a>

## 卡住时怎么处理

| 看到的情况 | 下一步 |
| --- | --- |
| 推送被拒绝 | 核对受邀账号、邀请是否已接受、当前分支是否误选 `main`。Fork 用户推到自己的副本。 |
| 提示分支落后或 Update branch | 有人先合并了别的 PR。把最新 `main` 同步到当前任务分支，再跑检查。 |
| 提示冲突或 Conflicts | 用下方指令逐项核对。无法确定的内容交站主判断。 |
| `check` 变红 | 点开失败任务，找到第一条报错。把错误文字和文件名交给 AI，在原分支修正后重新推送。 |
| PR 显示 `publish` 跳过 | 正常。PR 只做检查，合并进 `main` 才会发布。 |
| `Merging is blocked` | 先读下一行原因。检查未通过、分支落后或有冲突，先修复。若只剩 `Cannot update this protected ref`，交给站主按[合并说明](#g-owner)处理。 |
| 合并后网站没变 | 到 [Actions](https://github.com/ganmouren/MADex.github.io/actions) 查看对应 `main` 提交的 `publish`。成功后刷新具体页面，仍有问题就记录网址和提交号。 |

**出现冲突时复制这段。**

> 请比较我的任务分支和最新 main，保留未提交工作。数据按 ID 和字段核对，UI 按组件及行为核对。先列出双方要解决的问题，再保留兼容的修改。遇到两个不同的作者身份、成绩或互斥的设计先问我。不要整文件覆盖或强推。解决后重新测试，给我差异和预览，等我确认再推送原分支。

例如，两个人给同一部作品补了不同平台的投稿，就保留一个作品 ID 和两条有效链接。若两人各建了一个作品 ID，Git 可能不会报冲突。需要对照题名、作者、时长和来源再判断是否同作。

<a name="g-owner"></a>

## 站主怎么审核和上线

**自己改也提 PR。** 走上面的数据或 UI 流程，检查通过后可以自己合并。队友提交的 PR 也由站主决定是否合并。

1. 打开 [Pull requests](https://github.com/ganmouren/MADex.github.io/pulls)，点进申请，查看 **Files changed**。资料核对来源、作者、链接和赛果。UI 核对电脑与手机截图，必要时让 AI 检出该分支预览。
2. 核对文件范围。补一张图却改了检查程序，先让对方解释并拆分。需要返工时，选择 **Review changes → Request changes**，说明哪一条需要改。
3. 等最新提交的 `check` 通过，确认分支已同步、没有冲突。若唯一提示是 `Cannot update this protected ref`，先核对[两条保护规则](#g-protect)。确认仅 `main-owner` 允许管理员通过 PR 更新后，站主可勾选 **Merge without waiting for requirements to be met (bypass rules)**。其他拦截原因先查清再处理。点 **Merge pull request** 或 **Squash and merge** 并确认。后者把这份 PR 的多次提交合成一条，便于日后按任务回看。
4. 在 [Actions](https://github.com/ganmouren/MADex.github.io/actions) 查看刚合并的 `main` 记录，确认 `publish` 成功，再到[正式站](https://madex.ganmouren.com)打开改动过的页面核对。
5. 上线后发现错误，可以在已合并的 PR 点 **Revert**，检查并合并回退 PR。若只错了一条记录或没有按钮，从最新 `main` 新开修正分支，保留其他人的更新。

合并后可以在 [Settings → General](https://github.com/ganmouren/MADex.github.io/settings) 的 **Pull Requests** 下勾选 **Automatically delete head branches**，让 GitHub 在以后合并时清理任务分支。已合并的旧分支可在原 PR 点击 **Delete branch**。本地分支和合并记录仍会保留。

<a name="g-invite"></a>

### 第一次邀请队友

到[成员设置](https://github.com/ganmouren/MADex.github.io/settings/access)点 **Add people**，输入 GitHub 用户名，核对账号后邀请。只邀请信任的长期成员。对方接受后，把这段发给他。

> 欢迎一起维护 MADex。请用自己的 GitHub 账号接受邀请，打开 https://github.com/ganmouren/MADex.github.io/blob/main/TEAM.md 看「第一次加入」。只要克隆一次。以后按任务选「更新数据」或「修改 UI」，复制对应指令给 Codex。先预览再提交 PR，把链接发我审核。

<a name="g-rule"></a>

### 哪些改动要提前商量

| 想做的事 | 协作方式 |
| --- | --- |
| 补公开资料、修错链、修局部显示问题 | 先看有无重复任务，说明范围后开分支。 |
| 两个人改同一个页面、共用样式或搜索逻辑 | 先约定各改哪部分。比较两套方案时分开提 PR。 |
| 改收录范围、合号、批量删除或撤掉待补 | 先开 [Issue](https://github.com/ganmouren/MADex.github.io/issues/new)，列例子和影响范围，等站主确认。 |
| 改字段、检查工具或发布流程 | 单独提方案，说明旧资料兼容、测试和回退办法。和普通资料补录分开审核。 |

改收录范围时，同步更新[收录原则](rules/收录原则.md)和[变更记录](rules/变更记录.md)，注明版本、生效时间和是否回查旧作品。规则合并后，提醒队友同步 `main`，按新版复查尚未合并的 PR。

<a name="g-protect"></a>

### 维护权限时再看

日常更新无需重新配置仓库。站主排查权限或发布异常时，按下表核对目标设置。

| 位置 | 要核对的设置 |
| --- | --- |
| [Rulesets](https://github.com/ganmouren/MADex.github.io/settings/rules) → `main-checks` | Active，目标 `main`，例外名单为空。强制走 PR，审批数 0，要求分支同步最新版本并通过 GitHub Actions 的 `check`。禁止删除和强推。 |
| `main-owner` | Active，目标 `main`，勾选 Restrict updates。例外仅选 Repository admin，并设为 For pull requests only。先确认例外再启用。 |
| [Pages](https://github.com/ganmouren/MADex.github.io/settings/pages) 与 [Environments](https://github.com/ganmouren/MADex.github.io/settings/environments) | 来源选 GitHub Actions。`github-pages` 环境只允许 `main` 分支部署。 |

两条规则共同生效。管理员能通过 PR 更新主分支，也要通过检查。审批数设为 0，站主自己提交的 PR 就无需额外找人批准。只把 `check` 设为必需检查，`publish` 留到合并后运行。

<a name="g-how"></a>

## 原理和常用词

```text
队友甲的分支   补投稿链接 ── 提 PR ── 检查 ─┐
队友乙的分支   改作者名片 ── 提 PR ── 检查 ─┼─ 站主逐份审核，选好后合并到 main
站主的分支     修比赛日期 ── 提 PR ── 检查 ─┘
                                      ↓
                        Actions 检查并生成网站
                                      ↓
                         Pages 发布到正式域名
```

- **数据怎么同步？** `main` 里的 `data/` 是大家共用的正式资料。拉取时，资料、网页源码、工具和规则一起更新。旧 SQLite 和本机草稿无需发给队友。其他人尚未合并的修改仍在各自分支。
- **程序检查什么？** [madex.py](madex.py) 检查格式、重复 ID、部分重复视频、作者和比赛引用等。[自动工作流](.github/workflows/pages.yml) 还会跑测试并尝试构建。检查通过也要核实主创身份、跨站同作和奖项来源，页面排版仍需实际预览。
- **谁更新网站？** 人和 AI 负责找资料、改代码。[GitHub Actions](https://github.com/ganmouren/MADex.github.io/actions) 把 `data/` 和 `web/` 打包成 `_site/`，GitHub Pages 提供网站访问。访客看到最近一次成功发布的版本。

| GitHub 上的词 | 在这里做什么 |
| --- | --- |
| Issue | 提问题、领任务或讨论方案。和 PR 共用编号，所以第一个 PR 也可能是 #3。 |
| Clone / Fork | Clone 把仓库下载到电脑。Fork 在自己的 GitHub 账号下创建一份副本。 |
| Fetch / Pull | Fetch 查看远端更新，Pull 把更新合入当前本地分支。 |
| Branch / Commit / Push | 创建独立工作分支、在本机记录改动、上传提交到远端分支。 |
| Pull Request（PR） / Merge | 发起合并申请、把审核通过的修改并入目标分支。 |

[回到指南开头](#g-member) · [资料工具详解](tools/README.md) · [给 AI 的项目说明](AGENTS.md)
