# MADex 协作指南

站主首次使用时，先启用发布流程，再保护主分支，最后邀请队友。已经接受邀请的队友可以直接看[加入仓库与提交修改](#g-member)。

**站主**　[首次启用](#g-start) · [保护主分支](#g-protect) · [邀请队友](#g-invite) · [审核与上线](#g-owner) · [修改收录规则](#g-rule)

**队友**　[加入仓库与提交修改](#g-member)

**原理与排错**　[协作原理](#g-how) · [常见问题](#g-faq)

<a name="g-start"></a>

## 首次启用 · 把当前网站切到新的发布流程

这份方案沿用 [ganmouren/MADex.github.io](https://github.com/ganmouren/MADex.github.io)。原站仍能使用，**本地写好教程不会自动切换线上设置**。

1. 让 Codex 核对本地 `github-team` 与远端 `main`，先发一份迁移 PR。把下面的话交给它。
2. 先记下 [Settings → Pages](https://github.com/ganmouren/MADex.github.io/settings/pages) 里的当前发布来源、分支、目录和自定义域名。准备合并时把 **Build and deployment → Source** 改为 **GitHub Actions**。保留 `madex.ganmouren.com`。
3. 确认本地整站构建通过、迁移内容正确，再合并 PR。到 [Actions](https://github.com/ganmouren/MADex.github.io/actions) 确认同一提交的 **check** 和 **publish** 成功。打开[正式站](https://madex.ganmouren.com) 核对。接着设置主分支保护，再邀请队友。

### 复制给站主的 Codex

> 先检查当前项目的 github-team 分支、远端地址和 origin/main。原迁移基线是 ca991bc。若远端已更新，比较是否有新资料和网页改动，先报告差异，禁止直接覆盖。检查通过后，允许推送本次 github-team 分支到 ganmouren/MADex.github.io 并向 main 创建 PR。只提交申请，不合并、不发布、不改 Pages 设置和 gh-pages。

### 为什么第一次要换发布来源

老网站直接保存打包完的几千个页面。新仓库存的是资料和页面源码。合并后，GitHub 的电脑会运行构建程序，只把生成的 `_site` 交给 Pages。若先移除旧页面，却仍然让 Pages 从原来的分支目录读成品，网站可能找不到入口。

第一次迁移涉及很多生成文件。先检查迁移分支能完整构建，检查主域名、作者页和比赛深链接。若原库还没有新工作流，第一次 PR 可能看不到 check，先本地跑通，待第一次 main 构建后再把该检查设为必须通过。

[GitHub 发布来源设置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [自定义发布工作流](https://docs.github.com/zh/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### 如何判断已经启用

原库 **main** 顶层能看到 `madex.py`、`data` 和 `web`，Actions 里有成功的 MADex 发布记录，Pages 的来源显示 GitHub Actions。仅本地看到这些文件，或只在 github-team 分支看到它们，都不足以说明线上已经切换。

<a name="g-protect"></a>

## 保护主分支 · 让队友提交，让你决定合并

先让首次站点构建成功。再到 [Settings → Rules → Rulesets](https://github.com/ganmouren/MADex.github.io/settings/rules)，分两次选择 **New ruleset → New branch ruleset**。两条规则都只选 `main`，状态都设 **Active**，各自点 **Create**。

1. **谁能合并**。第一条只允许仓库管理员通过 PR 更新 main。展开下方第一项照着选。
2. **合并前检查什么**。第二条对所有人要求 PR 和自动检查，连站主也要通过。展开第二项照着选。
3. **谁能发布**。检查 github-pages 发布环境只允许 main。最后让一个队友用小改动试跑一遍。

### 第一条规则 · 哪些人能把改动写进 main

| 设置 | 选择 |
| --- | --- |
| Ruleset name | `main-owner` |
| Enforcement status | Active |
| Target branches → Add target | Include by pattern，精确填 `main` |
| Bypass list → Add bypass | 仅选 Repository admin 或 Repository administrators，点 Add selected |
| 管理员右边的下拉选项 | 把 Always allow 改成 **For pull requests only** |
| Branch rules | 只勾 **Restrict updates** |

这条限制只有列为例外的管理员能更新 main，例外仅允许通过 PR 使用。个人仓库由你管理时，普通协作者可以推任务分支和提交 PR。**不要把 Write 角色加进例外。**

如果当前界面无法选到管理员例外，先别启用 Restrict updates，避免把自己也锁住。保留 Fork 模式，等确认权限后再邀请。

[GitHub 规则集设置](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) · [Restrict updates 说明](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

### 第二条规则 · 你自己也要过检查

| 设置 | 选择 |
| --- | --- |
| Ruleset name | `main-checks` |
| Enforcement status / Target branches | Active，只选 `main` |
| Bypass list | 留空，管理员也不豁免 |
| Require a pull request before merging | 勾选。Required approvals 先设 **0** |
| Require status checks to pass | 勾选，添加实际运行过的 **check**，来源选 GitHub Actions |
| Require branches to be up to date before merging | 建议勾选，合并前用最新 main 再检查 |
| Restrict deletions 和 Block force pushes | 勾选 |

**为什么审批数可以是 0？** 第一条已经把 main 的更新权限制给管理员。你审核队友的 PR 后亲自合并即可。如果设为 1，你自己发的 PR 也需要另一位有权限的人批准，不能自己批准自己。想要双人复核时可以改为 1。

**为什么拆成两条？** 管理员例外只放在第一条，不能顺手绕过第二条的检查。GitHub 会叠加所有命中的规则，已有保护措施也要一起核对。必选检查只加 check。publish 只在发布时运行，设为必选会卡住 PR。

[多条规则如何共同生效](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [GitHub 审核说明](https://docs.github.com/zh/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews)

### 发布环境和一次小测试

打开 [Settings → Environments](https://github.com/ganmouren/MADex.github.io/settings/environments)，进入 **github-pages**。在 Deployment branches and tags 中选 **Selected branches and tags**，选择 **Add deployment branch or tag rule → Branch**，填写 `main`。核对没有额外放行其他开发分支或标签的规则。若有别的发布工作流，先查用途。

默认希望合并后直接更新，就不额外开 Required reviewers。若你希望上线前再点一次确认，可把自己设为发布审核人。只有你审核时，别同时启用 Prevent self-review，否则你触发的部署可能需要其他审核人。

第一次让队友在个人分支改一句说明并发 PR。确认队友能推分支，不能把 PR 合到 main，你这边能在 check 通过后合并。核对 Actions 里 PR 只有检查，合并后才发布。不要在 main 上强推测试。若权限与预期不符，先停下核对规则是否 Active、是否选对仓库和分支。

[GitHub 发布环境设置](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) · [部署保护规则](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)

<a name="g-invite"></a>

## 邀请队友 · 把常驻队友加进同一个仓库

**建议先保护 main，再邀请熟悉的队友。** 他们能直接推自己的工作分支，最后由你决定哪些改动进入正式版。

1. 先按「首次启用」完成迁移，再按「保护主分支」设置权限。已经完成可跳过。
2. 打开 [仓库成员设置](https://github.com/ganmouren/MADex.github.io/settings/access)，点 **Add people**。搜索对方的 GitHub 用户名，核对头像，点 **Add 用户名 to MADex.github.io**。
3. 对方用被邀请的账号接受邮件或 GitHub 通知。回到成员列表，确认邀请已经接受。把下面这段转给他。

### 复制邀请说明

> 我邀请你一起维护 MAD 图鉴了。请用自己的 GitHub 账号接受邀请，然后打开 https://github.com/ganmouren/MADex.github.io 。直接克隆原仓库就行。先看 README，再用自己的 Codex 打开项目。每次从最新 main 新开一个分支，做完发 PR 给我，别直接改 main。

### 从仓库首页怎么点进去

用 ganmouren 账号打开[原仓库](https://github.com/ganmouren/MADex.github.io)，选择 **Settings → Access → Collaborators → Add people**。窗口窄时，Settings 可能收在菜单里。没有 Settings 时先确认账号和仓库所有者。邀请还显示 Pending 时，成员还没接受，通常暂时不能推送。

有人退出时，在同一页找到账号，选择移除并确认。移除权限不会删除对方已经克隆的副本。

### 什么时候用直接加入，什么时候用 Fork

| 参与方式 | 能做什么 | 建议人选 |
| --- | --- | --- |
| 直接加入 Collaborators | 可以向这个仓库写入，受主分支规则限制 | 长期、可信的队友 |
| Fork 后发 PR | 写自己的副本，向你提修改申请 | 偶尔补录的作者和陌生贡献者 |
| 只提 Issue | 给你报错、提建议或提供公开来源 | 不想装开发工具的人 |

个人仓库没有可随意细分的成员权限。公开仓库的工作分支、提交和 PR 也会公开。只邀请你信任的人，人人使用自己的账号。不要传密码、SSH 私钥、登录 Cookie、私信截图或本地 SQLite。

[GitHub 邀请协作者说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository) · [个人仓库权限](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository)

<a name="g-owner"></a>

## 审核与上线 · 如何审核修改、发布和回退？

1. **分工**。在 [Issues](https://github.com/ganmouren/MADex.github.io/issues) 写清谁做哪一届、哪几位作者或哪个页面。两人做同一页时先说好是比较两版还是分模块合作。
2. **审核**。在 [Pull requests](https://github.com/ganmouren/MADex.github.io/pulls) 打开申请，点 **Files changed** 看差异。核对来源和预览，等 **check** 通过。确认无误再点 **Squash and merge → Confirm squash and merge**。
3. **核对结果**。到 [Actions](https://github.com/ganmouren/MADex.github.io/actions) 找刚合并的提交，确认 **publish** 成功，再看对应[线上页面](https://madex.ganmouren.com)。

### 复制给审查用的 AI

> 请只读检查这份 PR。对照当前 main 和收录原则，列出新增、修改、删除的资料，以及是否改了脚本、工作流或权限。逐项检查原作者与上传者、分 P、跨站同作、比赛成绩和历史链接。界面修改还要看手机与桌面布局。列出可以合并、需修改、待核三组结论，标明来源。不要执行不熟悉的脚本，不要发评论或合并。

### 绿色检查到底保证什么

check 会校验数据格式、引用、常见重复视频和页面构建。可以在对应工作流的 Summary 查看作者、作品、组织和比赛的变动量。纯界面 PR 可能显示资料零变化。

“绿色”无法证明主创署名、分组和分数全都正确。资料要看原始链接，界面要看实际效果。若只补资料却改动了 `.github/workflows`、其他脚本或加入陌生外链脚本，先让对方拆开说明。首次贡献者可能需要你批准运行检查，批准前要审查工作流变化。

### 怎么退回

未合并时在原 PR 里点 Review changes → Request changes，指出具体哪一条要改。接受新提交后再复核。

合并后发现问题，可打开那份已合并的 PR，点 **Revert**，核对回退变更，再合并回退 PR。若冲突或缺少按钮，让 AI 基于最新 main 另开修正分支，只改错的条目。切勿把整份旧数据库重新覆盖到网站。

首次迁移需要整体回退时，另核对原 Pages 发布来源和分支，恢复已知正常的静态版本。若涉及密钥泄露，先撤销或轮换凭据，普通 Revert 无法抹去提交历史。

[GitHub 如何还原 PR](https://docs.github.com/zh/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/reverting-a-pull-request)

<a name="g-rule"></a>

## 修改收录规则 · 修改收录规则后，怎样让大家用上新版？

1. 先开一个 [Issue](https://github.com/ganmouren/MADex.github.io/issues/new)，说清想变更的规则、例外和旧作品是否要重查。
2. 请 AI 先列影响。你确认后再让它开规则分支，更新 `rules/收录原则.md` 和 `rules/变更记录.md`。涉及新分类时还要调整校验、展示和测试。
3. 合并后提醒队友同步最新 main，再让 AI 读一遍规则，复核正在提交的内容。

### 复制给 AI

> 我想修改图鉴收录规则【写具体变化】。先列现行规则、新规则、应该收与不该收的例子、可能受影响的作品和需改的程序。把从未入库的作品另列为待查，先不要批量改数据。等我确定是否回查旧稿，再单独提规则 PR。

### 合并新规则后，旧稿会自动变吗

不会。当前单仓库方案把规则当作团队共同遵守的说明，只有写进程序的检查才会自动执行。AI 的旧对话也不会自动知道规则变化。通知大家拉取新版本，重读规则和正在处理的 PR。若要重查历年作品，按年份单独认领，保留原始来源。

<a name="g-member"></a>

## 加入仓库与提交修改 · 第一次加入后，跟着 AI 做一件小事

1. **接受邀请**。登录受邀账号，打开邮件或 GitHub 通知，点 **Accept invitation**。之后在[原仓库](https://github.com/ganmouren/MADex.github.io)直接工作。
2. **把仓库放到电脑上**。安装 [GitHub Desktop](https://desktop.github.com/)、[Git](https://git-scm.com/downloads) 和 [Python 3.11 或更新版](https://www.python.org/downloads/)。在 Desktop 登录，点 **File → Clone repository**，选 `ganmouren/MADex.github.io` 和空目录，点 Clone。
3. **用 Codex 打开刚克隆的文件夹**。看得到 `AGENTS.md`、`madex.py` 和 `web` 就对了。先试下面一段，确认结果后再发第二段。

### 第一段 · 查资料，先给我看

> 我是原仓库的协作者。请先读 AGENTS.md、收录原则和变更记录，检查远端与未提交的改动。同步最新 origin/main，再建独立分支。先查库去重，再补风华回战 2023 中仍缺封面的五部作品。只用可核实的公开原稿链接。运行检查并打开本机预览，给我看文件清单、改动和来源。先别上传。

### 第二段 · 确认后提交给站主

> 我已核对内容。请同步最新 main，再查规则和冲突。检查通过后，允许只把本任务文件提交并推送到原仓库的个人任务分支，向 ganmouren/MADex.github.io 的 main 提交 PR。写清修改内容、公开证据、检查结果和未确认项。不要合并或直接推 main。若不能代开 PR，给我网页入口、标题和正文。

### 第二天继续，怎么拿到别人的修改

先去 Pull requests 看上一个任务。还在审核就回原分支补改。已合并就切回 main，按 Fetch origin → Pull origin 更新，再从这个版本建立新分支。切换前若看到未提交的文件，先停下来确认归属。

> 请先检查本机改动和上个 PR 的状态。已合并就同步原仓库最新 main，告诉我收录规则有没有变化，读完后再为新任务开分支。若仍在审核，先告诉我卡在哪里，别重复提 PR。

### 想改界面，换成这段

> 同步最新 main，新建 ui/41-author-card。先给我看作者名片现状，再优化小屏幕下的长名字排版。优先只改 web/styles/30-authors.css。用同一个有头图作者和一个无图作者，分别看桌面和手机改前、改后效果。确认其他页面没有错位。先给我预览，不发布。

界面源文件在 `web/`。作品、作者、组织、比赛分别用 `20-works.css`、`30-authors.css`、`40-orgs.css`、`50-events.css`。改渲染逻辑时先约定谁碰 `web/app.js` 里的哪个函数。两人想尝试同一张名片，可以各开一条分支并分别给截图，选好方案再合并。

### AI 不能推送时，在哪些地方点按钮

在 GitHub Desktop 检查 **Current Branch** 显示你的任务分支。如果还没开始，先切回 main，点 Fetch origin，有更新就点 Pull origin，再用 Current Branch → New Branch 创建自己的分支。已由 AI 创建的分支不需要再建。

1. **Changes** 页只勾本次要交的文件，填写 Summary，点 **Commit to 你的分支名**。
2. 点 **Publish branch**。如果分支已经上传过，点 **Push origin**。
3. 到原仓库点 **Compare & pull request**。也可以打开 [New pull request](https://github.com/ganmouren/MADex.github.io/compare)，左边 base 选 main，右边 compare 选你的分支。写上改动和出处，点 **Create pull request**。
4. 站主要求修改时，留在同一个分支改，再提交、再推送，原 PR 会更新。合并后回 main，Fetch origin → Pull origin。下次从最新 main 再开分支。

[克隆仓库](https://docs.github.com/zh/desktop/adding-and-cloning-repositories/cloning-and-forking-repositories-from-github-desktop) · [管理分支](https://docs.github.com/zh/desktop/making-changes-in-a-branch/managing-branches-in-github-desktop) · [新建 PR](https://docs.github.com/zh/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request)

### 已经 Fork 了，或者没有收到邀请

继续用已有 Fork 也可以。先在自己的副本点 **Sync fork → Update branch**，再同步电脑上的 main。告诉 AI 这是 Fork，origin 指向你的副本，原仓库作为 upstream。提交时从自己副本的任务分支向原库 main 发 PR。不要随便替换已有 remote，也不要把未提交的工作覆盖掉。

如果想直接加入，联系站主核对邀请的 GitHub 用户名。对方发出邀请后还需要本人接受。直接加入后可以另外克隆一份原库，等旧分支交接完再切换。

[GitHub Fork 说明](https://docs.github.com/zh/pull-requests/how-tos/work-with-forks/fork-a-repo)

<a name="g-how"></a>

## 协作原理 · 多人如何同时维护一个网站？

把一次更新拆成三段就很好理解。

1. **各做各的**。大家从同一版 `main` 开始，各自在独立分支上补资料、改界面。
2. **合在一起检查**。PR 把分支和正式版的差异交给站主。GitHub 先试着合并和构建，站主再判断证据和页面效果。
3. **发到网站**。站主合并后，GitHub Actions 重新生成网站，Pages 把结果放到 [madex.ganmouren.com](https://madex.ganmouren.com)。网页访客看到最近一次部署成功的版本。

### 一次修改经过哪些地方

```text
同一个 GitHub 仓库的 main
  ├─ 小林的分支 → 补视频链接 → PR 甲
  ├─ 小叶的分支 → 换作者封面 → PR 乙
  └─ 站主的分支 → 改搜索样式 → PR 丙
              ↓ 各自检查，分别决定是否合并
          main 有新提交
              ↓ Actions 读取 data、web 和构建脚本
          生成 _site
              ↓ Pages 发布成功
          访客看到新内容
```

如果只通过了甲和丙，站主可以先合这两份。乙留在自己的分支里继续改。每次合并都会触发构建，发布前还会核对提交号，旧任务会跳过已被新版本取代的部署。

### 举个例子 · 两个人一起补同一部作品

小林补了原作者的 B 站投稿，小叶补了同一作品的 YouTube 发布页。两人都从最新版出发，查到同一个作品 ID。

小林的 PR 先合并。小叶提交前同步 main。若两人都修改了同一行，Git 可能无法判断应该保留哪一版。让 AI 对照两份差异，保留同一作品 ID、两个有效链接和各自的标题、封面、发布身份，然后重新检查。切勿整行覆盖他人的成果。

若小叶找到的只是同一个 BV 加了 `?p=1`，校验会把首 P 与未指定 P 的地址识别为重复。不同站点的改题稿、不同身份的同名作者仍需人核对。

### 常见按钮分别做什么

| 名称 | 发生了什么 | 公众网页会变吗 |
| --- | --- | --- |
| Clone | 把仓库克隆到自己的电脑 | 不会 |
| Branch | 从某个版本开一条独立修改线 | 不会 |
| Commit | 在本机记下这次改动 | 不会 |
| Push | 把这次提交推到任务分支，公开库里别人已可看到 | 不会 |
| Pull Request / PR | 请求把这批改动放进 main | 不会 |
| Merge | 合入 main，自动开始构建 | 等待发布 |
| Deploy | Pages 发布新生成的网站 | 成功后更新 |
| Pull | 将远端改动同步到本地当前分支 | 不会 |

**协作者是账号权限，分支是工作方式。** 即使都加入同一个仓库，仍建议每个任务有自己的分支。Fork 是在另一个账号下保留一份独立仓库，适合偶尔贡献资料的人。

### 数据到底在哪，大家怎么同步

启用后，原仓库的 main 是全队认可的公开资料版本。作品、作者和组织分批保存在 `data/works`、`data/authors`、`data/organizations`。每届比赛有自己的 `data/events/年份/比赛标识.json`。作者和作品通过固定编号互相引用。图片使用外部网址。

每个队友在开工前拉取 main，拿到同一份数据、规则和源代码。AI 在自己的电脑上查资料、写改动。未合并的 PR 不会自动进入别人的 main。GitHub Actions 负责检查和打包，不会主动去 B 站搜视频。

构建程序把 JSON 组合成浏览器使用的 `catalog.js`，并生成作者页、赛事页等公开文件。站点前端仍能搜索和筛选。没有在线多人直写的数据库。旧 SQLite 只作历史备份，不能再用旧发布脚本覆盖新版。

### 一套资料，开发和网站怎样分开

同一个仓库里的 `data/` 是大家一起维护的资料。每次合并后，GitHub Actions 按 `web/` 和 `data/` 重新生成网页，只将 `_site/` 发布到 Pages。源码和公开资料对仓库读者可见。下载仓库的队友可以直接使用[资料工具](tools/README.md)，不需要从站主手里再拷一份数据库。

工具把导入前备份、草稿和来源记录放在每台电脑的 `.local/`，Git 不会自动同步这些本机文件。需要队友复核的公开出处放进 PR，个人笔记不要发到公开仓库。

<a name="g-faq"></a>

## 常见问题 · 卡在哪一步，就看哪一条

遇到失败先保留本机改动，再看 GitHub 或终端的第一条错误。要别人帮忙时，发送错误文字前先遮住凭据和个人路径。

### 已加入，但显示没有权限

确认邀请已接受，GitHub Desktop 登录的是受邀账号，路径是 `ganmouren/MADex.github.io`。若推的是 main，保护规则拦住属于预期。请改为推任务分支。若你克隆的是自己的 Fork，推到自己的副本再提 PR 也可以。

### 本地预览怎么开

把仓库文件夹交给 Codex，运行下面三条。最后一条会持续运行，终端别关。打开 [本机预览](http://127.0.0.1:17427/)，保存文件后刷新。端口占用就用 `python preview.py --port 17428` 并打开相应端口。按 Ctrl+C 停止。

```text
python -m unittest test_madex
python madex.py check
python preview.py
```

`127.0.0.1` 只能在启动预览的那台电脑上使用。给队友看效果时发脱敏截图或让对方检出你的分支。

### 同一文件冲突，不知道选哪边

> 保留我的本地修改，先比较当前任务分支和最新 main。按记录 ID 和字段逐项整合，保留双方有效链接、成绩和署名。不确定的列出来交我决定。不要整文件覆盖，不要强推。合并后运行检查并给我差异摘要。

### 看不见 check，或网站没变化

看工作流是否启用、分支和仓库是否正确。check 是 PR 里的检查任务，publish 仅在原库 main 的发布流程运行。首次启用前检查名可能还没出现。若 PR 显示需要更新分支，先同步 main 再测。

部署卡在 Waiting 时，查看 github-pages 环境有没有额外审批。若提示被限制，核对放行的分支是否为 main。若最新一次部署成功但页面看起来是旧版，先确认提交号、对应作品路径和域名，再试强制刷新。
