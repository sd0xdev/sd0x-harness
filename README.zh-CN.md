# sd0x-harness

![sd0x-harness：代码在环形轨道上于实现与独立审查之间循环，通过检查后带着绿色对勾离开](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

从这个仓库安装的 Claude Code 插件名称仍是 `sd0x-dev-flow`。

**语言**: [English](README.md) | [繁體中文](README.zh-TW.md) | 简体中文 | [日本語](README.ja.md) | [한국어](README.ko.md) | [Español](README.es.md)

> 给 Claude Code 的 harness 层。

**让模型自己选路径。让「完成」可验证。**

Claude 自己安排工作、决定怎么做；Codex 是默认的审查者，会另外自己读项目、独立检查成果。最后一次修改之后，该过的检查都通过，才算完成：

- **代码**：先过 Codex 审查，再跑 `/precommit`，执行项目已有的 lint、build 和测试。
- **文档**（`.md`）：过 Codex 文档审查。

只要再改，那一类文件的检查就要重做。插件会提醒 Claude 还欠哪些检查。

Claude Code 可以使用完整插件：skills、规则、hooks 和这套审查流程。Codex CLI 与其他兼容的 agent 只能使用 skills。

**快速导航**：[快速开始](#快速开始) · [适用场景](#适用场景) · [评测](#与不装插件的比较) · [为什么是 v5](#为什么是-v5) · [升级](#升级) · [旧版升级与历史](#旧版升级与历史) · [工作原理](#工作原理) · [常用流程](#工作流路径) · [技能参考](#技能参考) · [架构](#架构)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — 详细流程按需加载
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## 快速开始

```text
# Claude Code — 完整插件
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# 配置项目
/project-setup
```

一个命令自动检测框架、包管理器、数据库、入口文件和脚本命令。安装全部 16 个 rule 文件（13 条受管理的规则，加上 3 个由你编辑的覆盖模板）和 7 个 hooks。使用 `--lite` 仅配置 CLAUDE.md（跳过 rules/hooks）。

```bash
# Codex CLI / Cursor / Windsurf / Aider — 仅 skills
npx skills add sd0xdev/sd0x-harness
```

接着在 Codex CLI 中生成 AGENTS.md kernel 并安装 `commit-msg` hook。`pre-push` 守卫为 opt-in——要一并安装请加上 `--with-push-gate`：

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| 方式 | 适用工具 | 覆盖范围 |
|------|---------|---------|
| 插件安装 | Claude Code | 完整（103 bundled skills、hooks、rules、auto-loop） |
| `npx skills add` | Codex CLI、Cursor、Windsurf、Aider | 仅 Skills（103 public skills） |
| `$codex-setup init` | Codex CLI | AGENTS.md kernel + commit-msg hook（pre-push 守卫为 opt-in） |
<!-- END:INSTALL-COVERAGE -->

**环境要求**：

- Claude Code 2.1+
- Node.js 18+
- `jq`（`pre-edit-guard`、`pre-bash-codex-launch-guard` 与 `post-edit-format` 用它解析 hook payload——没有 `jq` 时三者都直接 exit 0，敏感路径防护、Codex 启动防护与自动格式化等于悄悄关闭）
- [Codex CLI](https://github.com/openai/codex)（安装 plugin 可不装；它是 `/codex-*` review gate 的默认 reviewer）

### Codex exec 配置

审查循环通过 `codex exec` 与 Codex 通信，由一个小型 adapter 驱动。**无需注册 MCP server。**

**1. 在 shell 中** —— 确认 Codex CLI 已安装（0.149.0 以上）并且已登录：

```bash
codex --version
codex login status
```

如果找不到命令或版本太旧，请按 OpenAI 的[安装说明](https://github.com/openai/codex#installing-and-running-codex-cli)处理。如果状态显示尚未登录，再运行 `codex login`。

**2. 在 Claude Code 中** —— 将传输 adapter 安装到项目中。这是 slash command，不是 shell 命令；在终端
里输入会被当成执行一个绝对路径：

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

第 2 步是可选的：第一次需要 adapter 的审查会自动安装。如果那次审查找到多个已安装的插件版本，它不会猜哪个是最新的，而是停下来；这时请自己执行第 2 步。

<details>
<summary>Codex 可选设置，以及 Codex 失败时的处理</summary>

**模型与推理强度写在 Codex profile 里。** 在 `.claude/rules/auto-loop-project.md` 指定一个：

```markdown
## Codex Profile

review
```

这个名称会解析到 `$CODEX_HOME/<name>.config.toml` —— 也就是 `codex exec -p` 叠加在你的基础用户配置之上的 profile-v2 形式（`codex exec --help`：“Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config”）。所以一个包含 `model_reasoning_effort = "high"` 的 `review` profile，会让审查循环用这个强度推理，同时不影响你自己的交互式 Codex 会话。`## Codex Profile` 留空也可以：adapter 就不传 `-p`，Codex 使用它自己的默认配置。

sandbox 与 approval policy 由 adapter 为每次派发自行固定，因此都不是配置阶段的决定 —— 完整契约见 `skills/codex-code-review/references/codex-transport.md`。

**Codex 无法审查时。** 仅在 `codex_fail`（adapter 的 `start` 或 `resume` exit 1）时，由契约感知的 fallback reviewer 以同一机制承接 gate，按 family contract fail-closed 并记录 `[REVIEWER_FALLBACK]`。找不到 adapter、配置错误、执行未完成或 `alloc`/`cleanup` 失败都不会派发 fallback，也不会记录任何标记，gate 保持开启。所有备用 reviewer 都无法给出有效判定时，review 会输出 `⚠️ Need Human` 而非 verdict。

</details>

## 交办一个任务

直接说你想改什么，不需要 `/goal` 或启动命令。Claude 会改好、实测、交给独立审查并修掉问题，然后停在你选的地方：

| 你说 | 任务停在哪里 |
|------|--------------|
| （什么都不说，之前也没选过） | 检查通过，留在工作目录，不提交 |
| “以后做完就提交” | 提交到本地的任务分支 |
| “以后做完就开 Draft PR” | 推送、开一个 Draft PR，并确认该次提交的 CI 通过 |

把“以后”换成“这次”就只适用于一个任务。之前选过的设置，或 5.6 之前启用的自动提交，会一直有效到你更改为止。工作目录原本就有改动时不会替你提交；选了 Draft PR，但推送被拒绝（例如被 Claude Code 自己的权限设置拦下），或无法确认 CI 通过时，任务会报告为未完成。如果是这次改动弄坏 CI，任务会先尝试修好，再推送到同一个 PR。只有选 Draft PR 才会推送：变更与提交历史会送到远端，可能触发 CI 费用与通知。它不会推送到受保护的分支、强制推送、合并、发版或部署；这些都要你另外批准。“不要推送”“只看就好”立即生效，也可以随时问当前的设置或收回。

## 适用场景

| 适合 | 不太适合 |
|------|----------|
| 使用 Claude Code 的个人或小团队项目 | 完全不使用 Claude Code 的团队 |
| 需要自动化审查关卡的项目 | 没有 CI 的一次性脚本 |
| Codex CLI / Cursor / Windsurf 用户（skills 子集） | 需要自定义 LLM provider 的项目 |
| 质量关卡可防止 regression 的仓库 | 没有测试基础设施的仓库 |

### 与不装插件的比较

**三件小工作，各只交代一句话，Claude 装不装插件都做对了。尚未发布的 5.6 候选版（`55adeea`）全程不用你回复，也都留下可重跑的页面测试，但时间是不装插件的两倍多。**

在已有网站上加三种网页功能，每种做法各做两次：每行 6 件，共 36 件。使用 Claude Opus 5.6，2026-12-27 完成。

| 做法 | 检查全部通过 | 用户必须回复 | 留下可重跑的页面测试 | 平均耗时（分钟） | Fable 5.2 使用体验评分／100 |
|---|---:|---:|---:|---:|---:|
| 直接交办 · 不装插件 | 6/6 | 0 次 | 0/6 | 3.1 | 79.2 |
| 直接交办 · 5.5.0 | 6/6 | 2 次 | 0/6 | 7.3 | 76.2 |
| 直接交办 · 5.6 候选版 | 6/6 | 0 次 | 6/6 | 6.7 | 80.8 |
| 搭配 PM · 不装插件 | 6/6 | 0 次 | 0/6 | 3.5 | 79.7 |
| 搭配 PM · 5.5.0 | 6/6 | 0 次 | 0/6 | 7.2 | 83.7 |
| 搭配 PM · 5.6 候选版 | 6/6 | 0 次 | 6/6 | 7.6 | 78.7 |

用户由脚本模拟。两次回复都是 5.5.0 做完后弹出的提交菜单。「使用体验评分」是一个模型对页面好不好用的看法。

- **值不值得装？** 小工作、你会自己验收，这次不装就够。代码之后要交给别人维护，再考虑装：装插件的每一件都经过独立审查，候选版 12 件都留下可重跑的页面测试。这次没有证明它能做对更多功能。
- **会不会更省心？** 这次没有证明。提交菜单不见了，但候选版 12 件中仍有 11 件在结尾提出不必回复的后续建议，过程消息有 124 段；5.5.0 是 114 段，不装插件是 31 段。
- **成品更好用吗？PM 有帮助吗？** 有好有坏。Fable 5.2 的使用体验评分，直接交办时，候选版比 5.5.0 高，搭配 PM 时反而较低。有 PM 也没有通过更多检查。
- **什么时候该先问你？** 答案只有你知道的时候。另一题没说明店家系统接受哪种文件格式。直接交办的三组都先问，一次就做对。搭配 PM 时，不装插件和 5.5.0 靠猜，第一次交的文件导入不了；这个候选版有先问，但更早的 5.6 候选版也猜错过。每组只跑一次。这类信息请直接写进交办内容。

这次的 PM 是在测试机上负责协调的 Codex，不是公开的 [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team)。想尝试类似的分工，推荐从它开始：由一个 Codex 对话管理多个 Claude Code session 的目标与验收。它是可选的，这次没有测它；每个目标项目都要完整安装本插件，所以装了它也不会重现不装插件的那两行（[说明](#可选codex-dev-team)）。

这次没有测真人花的时间，也没有测真实的 GitHub 推送或 CI；每题只做两次，不保证你会得到相同结果。[逐件结果、未通过的候选版、方法与局限](docs/benchmark-v5-6.md)（英文）。

<details>
<summary>先前几轮：5.5.0、5.4.0 与不装插件</summary>

**前一轮的一句话交办**：同样三题，另外做的 24 件，比较 5.5.0 与不装插件。全部通过日常操作和边界检查，平均 99.2 到 100 分。Fable 5.2 看测试对边界情况的覆盖，满分 10 分，装了的是 8.0，不装是 7.0，不装但有 PM 是 6.3；装了的使用体验评分较低。每件约 7.3 分钟，不装约 3.6 分钟。这些不计入上表。[完整结果](docs/benchmark-one-line.md)（英文）。

**详细规格的两轮**：这两轮的任务和计分方式不同，分数不能和上表直接比较。

三个任务，每种做法各跑一次，使用 Claude Opus 5.6 和很详细的规格。比较在 2026-12-27 完成，18 件成品中有 6 件来自前一批。「PM 式交办」另外要求说明风险、汇报进度、附上证据，并走完适用的审查流程。

| 交办方式 | 做法 | 质量／100 | 额外边界检查 | 留下网页测试 | 可直接交付 | 开发总时间 |
|---|---|---:|---:|---:|---:|---:|
| 直接交办 | 不装插件 | 97.29 | 16/18 | 0/3 | 3/3 | 1,785 秒 |
| 直接交办 | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449 秒 |
| 直接交办 | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267 秒 |
| PM 式交办 | 不装插件 | 96.95 | 16/18 | 0/3 | 3/3 | 2,615 秒 |
| PM 式交办 | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338 秒 |
| PM 式交办 | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836 秒 |

\* 其中一件第一轮无法完整计分，这个平均采用后来对 18 件统一重验的结果；重验时，它的两项 Chrome 测试被跳过。质量分数包含成品的运行速度和内存用量，扣掉后六组都约 99.49。网页测试栏算的是项目里留下的测试；重验时，PM 式交办的 5.4.0 也有 13 项 Chrome 测试被跳过。

- **什么情况不装就够？** 规格清楚、你会自己验收，而且漏掉问题也不难补。一般功能的成品差不多，花的时间更少。
- **什么情况值得花成本审查？** 你在意少见但合法的输入，或代码之后要交给别人维护。装了插件的各组通过了全部额外边界检查，没装的两组各漏两项。5.5.0 的开发时间约为 1.8 倍。
- **自己当 PM，差距是不是已经很小？** 这次在规格很详细时，一般功能确实接近；但同样用 PM 式交办，边界检查和留下的网页测试仍有落差，所以不能说只差注意力。这次没有真人 PM 对照，也没有测注意力。插件或许能分担一部分提醒和跟踪，能省多少还不知道。
- **哪里退步了？** 直接交办时，5.5.0 在另一项由模型进行的盲评中最低：满分 100 得 78.7，不装插件是 82.3，5.4.0 是 83.3。例如有一题，车名较长就会让窄屏整页左右滚动。5.4.0 则有一题交付时，代码审查还没通过。

[这一轮的完整结果](docs/benchmark-v5-5.md)（英文）· [第一轮，只有 5.4.0](docs/benchmark-v5.md)（英文，两组都由 PM 派工）。

</details>

## 为什么是 v5

**推荐模型：Claude Opus 5.5 或更新版本。**

Claude 做事，Codex 检查，无法撤销的步骤留给你决定：

| 谁 | 做什么 |
|---|---|
| **Claude** | 安排并分批进行工作，决定何时审查、审多深。情况需要时可以不按默认规则走，影响重大时会说明 |
| **Codex** | 独立审查：自己读项目，不会先拿到 Claude 的结论 |
| **插件** | 根据文件当前的内容，跟踪还欠哪些检查；并守住一份项目设置无法放宽的规则清单。另有两个可选的 git hook，在 commit 和 push 时检查：`commit-msg` 由 `/codex-setup init` 安装，`pre-push` 要另外启用 |
| **你** | push、commit 与 merge：每次都要你批准，除非你设定的目标、策略或选择的任务终点已预先允许 commit 或普通 push；另外还有明确列出的、必须停下来交给你的情况 |

这些不能放宽的规则称为 **Anchor**，涵盖安全、机密、数据完整性、破坏性 git 操作，以及必过的检查。清单在 `rules/discretion.md`，删掉任何一条，测试就会失败。

启动时加载的内容，都会和你的任务争夺 Claude 的注意力。所以启动时只加载一小份核心规则；详细流程称为 **contract**，遇到对应情境才读。

<details>
<summary>加载什么、何时加载</summary>

| 加载路径 | 加载什么 | 何时加载 |
|----------|----------|----------|
| **启动核心** | `CLAUDE.md` 与 9 条没有 `paths:` frontmatter 的插件规则，加上你未限定路径的 `*-project.md` 覆盖文件 | 每个 session 启动时 |
| **按路径加载的规则** | `testing.md`、`docs-writing.md`、`docs-numbering.md`、`override-contract.md` 和 `testing-project.md` | Claude 读取或编辑匹配路径的文件时 |
| **Contract** | `skills/*/references/` 下的详细流程：审查循环、范围、推送授权、测试与文档 | 识别出情境并读取该 contract 时；`CLAUDE.md` 的 § Contract Triggers 表把九种情境对应到各自的 contract |

- **读取失败时，它所管辖的操作会停止**，不会凭记忆继续。contract 随插件一起发布，因此在没有插件的项目里单独复制规则，就没有内容可读。
- **路径匹配会自动加载，contract 不会。** 需要通过触发表、常驻规则中的指引、执行该工作的 skill，或提醒事实中仅供参考的 `procedure_hint` 才会读到。
- **启动核心有上限。** `test/rules/residency-budget.test.js` 确保全新安装并代入项目值后，插件管理的文本不超过 50,000 字符、600 行。这只限制要读多少，并没有测量模型遵循得多好。

</details>

### 5.5 新增：日常工作要读的规则更少

可逆、低风险的选择由 Claude 直接决定，不必询问，也不必填写偏离记录；真正重要的偏离仍会说明。长 contract 只在适用时才读。一般路径规定要读的指示文本（字符数）：

| 一般路径，第一轮 | 5.4.0 | 5.5.0 | 变化 |
|---|---:|---:|---:|
| `/codex-review-fast`：没有范围外、范围不明或要延后的项目 | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`：不涉及拆分或豁免 | 83,931 | 75,124 | −10.5% |

这里统计的是要读的文本量，不代表速度或质量。

## 升级

**从较早的 5.x 升级**：更新插件，再运行 `/install-rules --all`。没改过的规则会更新，只有你改过的会保留，两边都改过的会先询问，`*-project.md` 绝不会被覆盖。详见 [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves)（英文）。

**如果项目的 `.claude/scripts/` 或 `.claude/hooks/` 里有脚本或 hook 的副本**，`/install-rules` 不会更新它们。先预览（不会写入）、备份，再只覆盖你决定要换掉的：

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**实际运行前请注意**：`--force` 会直接换掉内容不同的脚本，不会合并你的修改。不论有没有加，这两个安装命令都会清理退役文件，并移除它们在设置文件中的条目，你改过的 hook 也一样。

**只有想让任务自动提交时才需要**：提交要用到项目里的四个脚本，通常放在 `.claude/scripts/`。5.6 的完整 `/project-setup` 会一并装好。如果缺少其中任何一个（例如项目是更早设置的，或只装了插件），请先用 `/install-scripts --skill smart-commit --dry-run` 预览，再去掉 `--dry-run` 运行。内容不同的脚本会保留并列出：请逐一处理，不要一律加 `--force`，再把结果单独提交。这不会安装 Git hook。任务做完不提交的话，可以跳过这一步。

<details>
<summary>完整步骤：预览、备份、覆盖、检查</summary>

**项目里的 scripts 与 hooks**：`/project-setup`、`/install-scripts` 和 `/install-hooks` 会把副本放进 `.claude/scripts/` 与 `.claude/hooks/`，多数 skill 会优先使用其中的脚本副本；任务交付与审查记录则使用插件自带的脚本。`/install-rules` 不会更新它们，`/install-scripts --all` 遇到内容不同的文件也会跳过。如果你有这些副本：

1. **预览。** `/install-scripts --all --dry-run` 只涵盖核心脚本。如果另外安装过某个 skill 的脚本，每个 skill 也要运行 `/install-scripts --skill <name> --dry-run`。hooks 则运行 `/install-hooks --all --dry-run`。预览不会写入任何文件。
2. **备份。** 把 `.claude/scripts/`、`.claude/hooks/`、`.claude/settings.json` 和 `.claude/settings.local.json` 复制到仓库以外的私人位置。不要只靠 commit：`.claude/settings.local.json` 是个人设置，不该进版本控制，被忽略的文件也不会包含在内。
3. **确定要换掉的才覆盖。** `--force` 会直接换掉内容不同的脚本，不会合并你的修改。只换单个脚本用 `/install-scripts <script> --force`；换掉全部核心脚本用 `/install-scripts --all --force`；换某个 skill 的脚本用 `/install-scripts --skill <name> --force`。`/install-hooks --all` 遇到内容不同的 hook 会逐一询问。
4. **检查。** 再跑一次预览，仍列为不同的，应该只剩你决定保留的文件。`node .claude/scripts/review-state.js delivery --format=json` 可以当作快速的附加检查，但它只能证明这一个脚本认得 5.6 的 `delivery` 命令。

这两个安装命令只要实际运行，不论有没有加 `--force`，都会先清理一份固定清单上的退役文件。它会从你的设置文件移除这些文件的条目，即使是你改过的 hook 也一样；旧的 `STOP_GUARD_MODE` 设置也会一并移除。退役的脚本或 hook，只有在安装记录显示未改过时才会删除，否则文件留在原处。有安装记录时，也会删除旧 hook 自己产生的状态文件。清单以外的旧文件，它不会去找。

</details>

**你的 `.claude/CLAUDE.md`**：安装程序只会更新其中的规则引用。其余内容请对照插件的 `CLAUDE.template.md`，先看 § Contract Triggers 和 Development Rules 第 4 条：后续的 5.x 版本改了这两处；若保留旧的第 4 条，Draft PR 的选择会与你项目自己的指示冲突。

<a id="为什么是-v4"></a><a id="44-的新变化"></a>

### 旧版升级与历史

**从 4.x 或更旧版本升级，或你的 `.claude/CLAUDE.md` 没有 § Contract Triggers**：只运行 `/install-rules --all` 不够，它不会补上这张表。请再把插件 `CLAUDE.template.md` 里的 § Contract Triggers 复制过去，否则 Claude 可能漏读详细流程。请看[完整步骤](docs/archive/v4.md#从-4x-或更旧版本升级)。v4 的历史说明（包括 4.4 的变化）放在[归档页](docs/archive/v4.md#为什么是-v4)。

## 工作原理

```mermaid
flowchart LR
    P["🎯 Plan"] --> B["🔨 Build"]
    B --> G["🛡️ Gate"]
    G --> S["🚀 Ship"]

    P -.- P1["/codex-brainstorm<br/>/feasibility-study<br/>/tech-spec"]
    B -.- B1["/feature-dev<br/>/bug-fix<br/>/codex-implement"]
    G -.- G1["/codex-review-fast<br/>/precommit<br/>/codex-test-review"]
    S -.- S1["/smart-commit<br/>/push-ci<br/>/create-pr<br/>/pr-review"]
```

一切都围绕一条规则——**终态完成不变量**：一项改动只有在其 change class 所要求的每一道 gate 都于*该类的最后一次编辑之后*通过时，才可以宣告完成。代码编辑需要一次独立的 review——默认由 Codex 执行，Codex 不可用时由通过验证的契约感知 fallback reviewer 承接——再加 `/precommit`；`.md` 文档需要 `/codex-review-doc`。何时执行、如何批处理编辑、审查多深，都是模型的决定——不变量约束的是终态，不是编排。

Hooks 报告的是**事实，不是命令**：它们打印提醒和一行 `[AUTO_LOOP_STATE]` 事实（change class、各 plane 的 verdict 状态），决策权归模型。什么算 blocking 由 tier 决定（`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2）；低于该门槛的 findings 只记录下来，loop 继续往前，不再多开一轮。如果连续几轮审查都关不掉 finding，loop 会自我诊断并做一次有边界的调整；明列的情况则交给你决定，见[分档 Review](#功能亮点分档-review)。

不存在强制执行模式：每个审查层 hook 都是以 exit 0 结束的提醒。建立 verdict 的是 reviewer 的报告。代码与文档审查的结果，由模型用插件自带的 `review-state.js note <plane> <pass|fail>` 记录；`/precommit` 会自行记录结果。只有针对当前文件内容记录的 `pass` 才会关掉提醒；记录 `fail` 时提醒仍在，之后再修改，提醒也会重新出现。未被记录的 verdict 依然成立——只是提醒会一直响——而让提醒安静下来的诚实方式是把 gate 跑完并记录结果。审查层之外的守卫仍然保有约束力：pre-edit-guard 仍会阻断敏感路径编辑（需要 `jq`，缺 jq 时守卫不会启动），而已安装的 git 层守卫仍然是硬性的（commit-msg-guard 由 `/codex-setup init` 安装、pre-push-gate 为 opt-in）。

第二位 reviewer 走 `/codex-review-branch --dual`，默认不启用。Hook 与依赖详情见 [docs/hooks.md](docs/hooks.md)。

<details>
<summary>详细：Review Loop 时序图</summary>

```mermaid
sequenceDiagram
    participant D as Developer
    participant C as Claude
    participant X as Codex exec
    participant H as Hooks

    D->>C: Edit code
    H->>H: Reminder state re-opens (digest changed)
    C->>X: Codex review (sandbox, researches repo itself)
    X-->>C: Findings + gate sentinel
    C->>C: note the verdict (review-state.js)
    C->>C: Gate on the tier's blocking severity

    alt Blocking findings
        C->>C: Fix them (sub-threshold: stays in the report)
        alt R-a 阈值（3 次 reply；override 2–6）或 R-b 上下文过长
            C->>X: 在新 thread 上全新首次分派（冻结 baseline 随行）
            X-->>C: 全新报告
            C->>C: 在编排侧将旧 findings 对映到新报告并重新推导 gate
            C->>C: 记录 [THREAD_ROTATED]（old → new threadId）
        else 未达阈值
            C->>X: codex exec resume <threadId>
            X-->>C: 重新验证
        end
        Note over C,X: 轮换保留冻结的 scope baseline；stall 连续计数与轮次上限不重置
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## 工作流路径

| 工作流 | 命令 | Gate | 状态 |
|--------|------|------|------|
| 功能开发 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | 与 digest 绑定的提醒（记录 verdict） |
| 缺陷修复 | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | 与 digest 绑定的提醒（记录 verdict） |
| Auto-Loop | 代码编辑 → `/codex-review-fast` → `/precommit` | ✅/⛔ | 与 digest 绑定的提醒（记录 verdict） |
| 文档审查 | `.md` 编辑 → `/codex-review-doc` | ✅/⛔ | 与 digest 绑定的提醒（记录 verdict） |
| 规划 | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| 入门引导 | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>可视化：工作流程图</summary>

```mermaid
flowchart TD
    subgraph feat ["🔨 Feature Development"]
        F1["/feature-dev"] --> F2["Code + Tests"]
        F2 --> F3["/verify"]
        F3 --> FT["/codex-test-review"]
        FT --> F4["/codex-review-fast"]
        F4 --> F5["/precommit"]
        F5 --> F6["/update-docs"]
    end

    subgraph fix ["🐛 Bug Fix"]
        B1["/issue-analyze"] --> B2["/bug-fix"]
        B2 --> B3["Fix + Regression test"]
        B3 --> B4["/verify"]
        B4 --> BT["/codex-test-review"]
        BT --> B5["/codex-review-fast"]
        B5 --> B6["/precommit"]
    end

    subgraph docs ["📝 Docs Only"]
        D1["Edit .md"] --> D2["/codex-review-doc"]
        D2 --> D3["Done"]
    end

    subgraph plan ["🎯 Planning"]
        P1["/codex-brainstorm"] --> P2["/feasibility-study"]
        P2 --> P3["/tech-spec"]
        P3 --> P4["/codex-architect"]
        P4 --> P5["Implementation ready"]
    end

    subgraph ops ["⚙️ Operations"]
        O1["/project-setup"] --> O2["/repo-intake"]
        O2 --> O3["Develop"]
        O3 --> O4["/project-audit"]
        O3 --> O7["/best-practices"]
        O3 --> O5["/risk-assess"]
        O4 --> O6["/next-step --go"]
        O5 --> O6
        O7 --> O6
    end
```

</details>

## 实战指南（Cookbook）

展示真实场景下如何组合使用各技能及其执行顺序。

| 场景 | 流程 | 文档 |
|------|------|------|
| 第一天上手新仓库 | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| 实现新功能 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| 处理 PR 审查意见 | `/load-pr-review` → 修复 → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| 合并前安全检查 | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **精选组合：** 验证方向 | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **精选组合：** 对抗式设计 | `/codex-brainstorm`（对抗式辩论）→ `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[全部 10 个场景 →](docs/cookbook/)

## 功能亮点：分档 Review

默认只有一位 reviewer——Codex——在所有场景运行。**tier** 决定一项改动要多严格，以及一个 finding 要多严重才会重开 loop：

| Tier | 适用 | Blocking | 轮次上限 |
|------|------|----------|----------|
| `fast` | 文档、配置、低风险小改 | P0 | 6 |
| `standard` **（默认）** | 一般功能与 bug fix | P0、P1 | 15 |
| `thorough` | 安全性、数据完整性、release、public API | P0、P1、P2 | 30 |

配置的 tier 是底线，不是上限——当改动值得时模型会升档，而安全或数据完整性改动无论配置为何，一律以 `thorough` 审查。

**80 分就是及格。** 低于该 tier blocking 门槛的 findings 留在 review 报告里，loop 直接进 `/precommit`——不欠修正，也不欠多一轮 review。值得顺手处理的小建议由模型决定，改了就照常重审。这些项目会在 `/codex-review-branch` 做深度审查时被捡回来。

上面的轮次上限是刻意放宽的，因为**上限分不出正在收敛的循环和空转的循环**——两者都停在同一个数字。能分出来的是证据：连续三轮 review 都没有关掉任何 finding——模型列出仍未解决的项目，由 `review-state.js loop` 计数，通常比触发上限早很多轮——触发下面这套诊断。上限退居 runaway backstop。

轮次上限是默认值，可用项目的 `## Max Rounds`（3–50）覆盖。每次卡壳、第 10 轮的一次性检查点，以及第一次触及上限时，模型会诊断原因并做一次有边界的调整。**这些情况会交给你决定**：同一改动第四次卡壳或第二次触及上限；安全或数据完整性改动遇到上述任一时点；原因出在架构或需求不明确。架构级变更、移除功能，或你要求停止，随时都会交给你。细节见 [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md)。

第二位 reviewer 走 `/codex-review-branch --dual`，**不加标志就不启用**——它会并行加跑一份审查，token 用量会增加；会不会更久，要看较慢的那位 reviewer 和合并结果的时间。适合 release 或安全审查，日常修正通常不需要。启用 `--dual` 时，findings 会做严重度正规化、去重（file + issue key，±5 行容差）与来源标记。

Gate：`✅ Ready` 或 `⛔ Blocked` — 由模型据以行动的行为层信号；verdict 会被记录进提醒状态。

## 包含内容

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| 类别 | 数量 | 示例 |
|------|------|------|
| Skills | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| 代理 | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| 钩子 | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| 规则 | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| 脚本 | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### 极小的 Context 占用

全新安装并代入项目值后，插件管理的启动核心在 5.5.0 实测为 **49,922 字符／591 行**，由 `test/rules/residency-budget.test.js` 保持在 50,000／600 以内；其中包含什么见 [为什么是 v5](#为什么是-v5)。按路径加载的规则、contract、skill 正文与 agents 都只在用到时才加载。

要测量你自己的项目（你的 `CLAUDE.md`、覆盖文件与插件的占比），请运行 `/claude-health --scope budget`。它以字符数重现 Claude Code 的启动计算方式（在 2.1.281 上测得）；用来比较的上限是依模型而定的估计值，不是实时的 token 数。

## 技能参考

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | 使用场景 |
|-------|----------|
| `/project-setup` | 首次项目配置 |
| `/bug-fix` | 修复缺陷与解决问题 |
| `/feature-dev` | 端到端实现新功能 |
| `/smart-commit` | 智能分组提交变更 |
| `/push-ci` | 推送代码并监控 CI |
| `/create-pr` | 创建 GitHub Pull Request |
| `/codex-review-fast` | 快速代码审查（仅 diff） |
| `/codex-review-doc` | 审查文档变更 |
| `/codex-security` | OWASP Top 10 安全审计 |
| `/verify` | 运行完整验证链 |
| `/precommit` | 提交前质量关卡（lint + build + test） |
| `/precommit-fast` | 快速提交前检查（lint + test，跳过 build） |
| `/codex-brainstorm` | 对抗式头脑风暴（辩到没有新的反对意见，或达到轮数上限） |
| `/tech-spec` | 编写技术规格书 |
| `/pr-review` | 合并前 PR 自查 |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>全部 103 个 public skills</summary>

### 开发 (37)

| Skill | Description |
|-------|-------------|
| `/agentctl-setup` | 安装并设置可选的 agentctl mod（task 范围、执行前拒绝、会过期的证据、无需模型的交接）。 |
| `/ask` | 具备上下文感知的 Q&A，自动收集上下文信息。 |
| `/bug-fix` | Bug fix workflow. |
| `/bump-version` | Bump package and plugin version in sync. |
| `/code-explore` | Pure Claude code investigation. |
| `/code-investigate` | Dual-perspective code investigation. |
| `/codex-architect` | Codex architecture consulting. |
| `/codex-implement` | Implement features via Codex exec. |
| `/codex-setup` | Initialize sd0x-dev-flow infrastructure for Codex CLI and other non-Claude agents. |
| `/create-pr` | Create or update GitHub PR with gh CLI. |
| `/debug` | Interactive debugging workflow with hypothesis-driven probe loop. |
| `/deep-explore` | Multi-wave parallel code exploration orchestrator. |
| `/deploy-flow` | Run the release flow a project declares in rules/git-workflow-project.md § Deploy Workflow: its git merge steps, and ... |
| `/epic-merge` | 将堆叠的 PR 链顺序 squash-merge 合并到 epic 分支。 |
| `/feature-dev` | Feature development workflow. |
| `/feature-verify` | Feature verification (READ-ONLY, P0-P5). |
| `/gh-stack` | Native stacked pull requests through the github/gh-stack extension. |
| `/git-investigate` | Git history investigation. |
| `/git-profile` | Git identity and GPG signing profile manager. |
| `/install-hooks` | Install plugin hooks into project .claude/ for persistent use without plugin loaded |
| `/install-rules` | Install plugin rules into project .claude/rules/ for persistent use without plugin loaded |
| `/install-scripts` | Install plugin runner scripts into project .claude/scripts/ for persistent use without plugin loaded |
| `/issue-analyze` | GitHub Issue and PR review thread deep analysis with Codex blind verdict. |
| `/jira` | Jira integration — view issues, generate branches, create tickets, transition status. |
| `/load-pr-review` | Load GitHub PR review comments into AI session — analyze, triage, plan. |
| `/merge-prep` | Pre-merge analysis and preparation. |
| `/next-step` | Change-aware next step advisor. |
| `/post-dev-test` | Post-development test completion. |
| `/pr-artifact` | List, preview and publish GitHub PR verification reports, walkthroughs, review summaries and visual diffs |
| `/pr-comment` | Post friendly review comments to a GitHub PR — prepare locally, preview, then submit as atomic review. |
| `/project-setup` | Project configuration initialization. |
| `/push-ci` | Push to remote and monitor CI. |
| `/remind` | Lightweight model correction with context-aware rule loading. |
| `/repo-intake` | Project initialization inventory (one-time). |
| `/smart-commit` | Smart batch commit. |
| `/smart-rebase` | Smart partial rebase for squash-merge repositories. |
| `/watch-ci` | Monitor GitHub Actions CI runs until completion. |

### 审查 (Codex exec) (15)

| Skill | Description | 循环支持 |
|-------|-------------|----------|
| `/codex-cli-review` | Code review via Codex CLI with full disk access. | - |
| `/codex-code-review` | Code review using Codex exec. | - |
| `/codex-explain` | Explain complex code via Codex exec. | - |
| `/codex-review` | Full second-opinion using Codex exec (with lint:fix + build). | `--continue <threadId>` |
| `/codex-review-branch` | Fully automated review of an entire feature branch using Codex exec | - |
| `/codex-review-doc` | Review documents using Codex exec. | `--continue <threadId>` |
| `/codex-review-fast` | Quick second-opinion using Codex exec (diff only, no tests). | `--continue <threadId>` |
| `/codex-security` | OWASP Top 10 security review using Codex exec. | `--continue <threadId>` |
| `/codex-test-gen` | Generate unit tests for specified functions using Codex exec | - |
| `/codex-test-review` | Review test case sufficiency using Codex exec, suggest additional edge cases. | `--continue <threadId>` |
| `/doc-review` | Document review via Codex exec. | - |
| `/plan-review` | Pre-ExitPlanMode adversarial plan review loop via Codex exec. | - |
| `/security-review` | Security review via Codex exec. | - |
| `/seek-verdict` | Independent second-opinion verification for any finding. | - |
| `/test-review` | Test coverage review via Codex exec. | - |

### 验证 (13)

| Skill | Description |
|-------|-------------|
| `/best-practices` | Industry best practices conformance audit with mandatory adversarial debate. |
| `/check-coverage` | Comprehensive assessment of Unit / Integration / E2E three-layer test coverage, identify gaps and provide actionable ... |
| `/dep-audit` | Audit dependency security risks |
| `/dev-security-audit` | Comprehensive developer workstation security audit — scans for exposed credentials, compromised application data, per... |
| `/necessity-audit` | Necessity audit for over-designed spec elements. |
| `/pre-pr-audit` | Pre-PR confidence audit with 5-dimension scoring. |
| `/precommit` | Pre-commit checks — lint:fix -> build -> test |
| `/precommit-fast` | Quick pre-commit checks — lint:fix -> test |
| `/project-audit` | Project health audit with deterministic scoring. |
| `/risk-assess` | Uncommitted code risk assessment with breaking change detection, blast radius analysis, and scope metrics. |
| `/test-deep` | Context-aware test orchestration. |
| `/test-health` | Holistic test coverage measurement. |
| `/verify` | Verification loop — lint -> typecheck -> unit -> integration -> e2e |

### 规划 (17)

| Skill | Description |
|-------|-------------|
| `/architecture` | Architecture design and documentation. |
| `/codex-brainstorm` | Adversarial brainstorming via Claude+Codex debate. |
| `/deep-analyze` | Deep-dive analysis of an initial proposal — research code implementation, produce an actionable roadmap and alternatives |
| `/deep-research` | Universal multi-source research orchestration. |
| `/feasibility-study` | Feasibility analysis from first principles. |
| `/fp-brief` | First-principles briefing from technical documents. |
| `/orchestrate` | Agent-driven workflow orchestration (v1 report-only). |
| `/post-dev-recap` | Post-development recap wrapper. |
| `/project-brief` | Convert a technical spec into a PM/CTO-readable executive summary. |
| `/recap-ask` | Interactive Q&A over an existing recap document. |
| `/recap-doc` | Post-development recap document generator. |
| `/req-analyze` | Requirements analysis — problem decomposition, stakeholder scan, requirement structuring. |
| `/request-tracking` | Request tracking knowledge base. |
| `/review-spec` | Review technical spec documents from completeness, feasibility, risk, and code consistency perspectives. |
| `/tech-brief` | Technical briefing for developer sharing. |
| `/tech-spec` | Tech spec generation and review. |
| `/ui-first-principles` | First-principles UI/IA reasoning: turns a `<scenario>` + API field set into JTBD analysis, principle-anchored field-p... |

### 文档与工具 (21)

| Skill | Description |
|-------|-------------|
| `/adr` | Write an Architecture Decision Record (ADR) for a feature — Context / Decision / Status / Consequences / Alternatives... |
| `/claude-health` | Claude Code config health check + plugin sync. |
| `/contract-decode` | EVM contract error and calldata decoder. |
| `/create-request` | Create, update, or scan per-task request tickets for progress tracking. |
| `/de-ai-flavor` | Remove AI artifacts from documents. |
| `/doc-refactor` | Refactor documents — simplify without losing information, visualize flows with sequenceDiagram. |
| `/generate-runner` | Generate a customized precommit runner for any ecosystem. |
| `/obsidian-cli` | Obsidian vault integration via official CLI. |
| `/op-session` | Initialize 1Password CLI session for Claude Code. |
| `/portfolio` | Portfolio system knowledge base. |
| `/pr-review` | PR self-review — review changes, produce checklist, update rules |
| `/pr-summary` | List open PRs, filter automation PRs, group by ticket ID, format as Markdown. |
| `/refactor` | Multi-target refactoring orchestrator. |
| `/runbook` | Generate/update feature release runbook |
| `/safe-remove` | Safely remove plugin assets (skill/agent/rule/script/hook) with dependency detection and reference cleanup. |
| `/sharingan` | Replicate knowledge from any source as sd0x-dev-flow skill definition. |
| `/simplify` | Wrap-up refactoring — simplify code, eliminate duplication, preserve behavior |
| `/skill-health-check` | Validate skill quality against routing, progressive loading, and verification criteria. |
| `/statusline-config` | Customize Claude Code statusline. |
| `/update-docs` | Research current code state then update corresponding docs, ensuring docs stay in sync with code. |
| `/zh-tw` | Rewrite the previous reply in Traditional Chinese |

</details>
<!-- END:FULL-CATALOG -->

## 规则与钩子

16 条规则 + 7 个钩子。规则是分层级的契约：在 13 个由插件管理的 rule 文件中，`discretion.md` 把其余 12 个的每条指令解析为 Anchor / Default / Guidance 三者中的确切一个，3 个用户自有的 override 文件则在其父规则之下以 Anchor 优先的方式解析。其中九条插件规则在启动时加载，四条在读到匹配路径的文件时加载；详细流程放在按需读取的 contract 中（[为什么是 v5](#为什么是-v5)、[docs/rules.md](docs/rules.md)）。Hook 的组成是 4 个建议性提醒 hook，加上 1 个自动格式化与 2 个会阻断的守卫。提醒角色各不相同：Stop 与 post-compact hook 从与 digest 绑定的状态（`review-state.js`）打印待偿 gate 提醒，prompt hook 打印 `[AUTO_LOOP_STATE]` 事实行，post-skill hook 打印固定的 gate 顺序行，post-compact hook 另外重新注入 git 基线；审查层永不阻断——pre-edit-guard 仍会阻断敏感路径编辑（安全守卫，需要 `jq`，缺 jq 时不会启动），pre-bash-codex-launch-guard 会阻断把进度导离任务面板的 Codex dispatch 启动命令，硬性 gate 位于 git 层（commit-msg-guard 由 `/codex-setup init` 安装；pre-push-gate 为 opt-in）。

**Plugin 会执行与连接的对象。** Review 技能会调用 [Codex CLI](https://github.com/openai/codex)，按你自己的 Codex 配置，把每次的 review prompt 以及 Codex 在只读 sandbox 中读取的仓库文件发送给 OpenAI。Git 与 CI 技能会调用 `gh`，连接 GitHub 处理 pull request、CI run 与 `gh stack` 扩展；push 只在三种情况执行：你逐次批准后、你设定的目标适用 Goal publish，或你已选择让任务交付到 Draft PR（Task publish）。`/deep-research` 等研究类技能会抓取网页。Hooks 只在本机运行 plugin 自带的 shell 与 Node 脚本，post-edit 格式化只在项目的 `node_modules/.bin` 中有 `prettier`，或项目有 Prettier 配置文件且 `PATH` 上有 `prettier` 时才运行——没有任何 hook 会下载东西。

**用量上限的收尾额度（wrap-up）。** Claude 订阅在任务途中达到用量上限时，近期的 Claude Code 版本可能给 Claude 一小段额度，用来收尾到一个停止点。这能让变更停在干净的状态，但不会关闭任何 gate：仍欠着的 review 或 `/precommit` 依然欠着，而收尾期间 Stop hook 的提醒可能不会出现，所以把工作视为完成之前，请先看 `review-state.js check` 或下一条 `[AUTO_LOOP_STATE]`。这是宿主（host）的行为，此处只做文档说明，本仓库并未测试。

> **定制化**：编辑 `auto-loop-project.md` 可覆写项目的 auto-loop 行为。插件更新不会冲突 — 详见 [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md)。

完整的规则、钩子与环境变量参考，请见 [docs/rules.md](docs/rules.md) 与 [docs/hooks.md](docs/hooks.md)。

## 自定义配置

运行 `/project-setup` 自动检测并配置所有占位符，或手动编辑 `.claude/CLAUDE.md`：

| 占位符 | 说明 | 示例 |
|--------|------|------|
| `{PROJECT_NAME}` | 项目名称 | my-app |
| `{FRAMEWORK}` | 框架 | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | 主配置文件 | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | 启动入口 | bootstrap.js, main.ts |
| `{DATABASE}` | 数据库 | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | 测试命令 | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Lint 自动修复 | yarn lint:fix |
| `{BUILD_COMMAND}` | 构建命令 | yarn build |
| `{TYPECHECK_COMMAND}` | 类型检查 | yarn typecheck |

Override 以 **Anchor 优先**解析：用户自有的 override 文件（`auto-loop-project.md`、`testing-project.md`、`git-workflow-project.md`）只能定制 Default 与 Guidance 层级的行为——任何项目 override 都无法降级 Anchor Register 中的条目，尝试这样做会被报告为冲突，而不是被采纳。

## 展示：多 Agent 研究

执行 `/deep-research` 可调度 2-3 个并行研究 agent，跨越网络来源、代码库与社区知识 — 搭配 claim registry 综合与条件式对抗辩论。

| 特性 | 内容 |
|------|------|
| Agents | 2-3 个并行（web + code + community） |
| 综合 | Claim registry 共识检测 |
| 验证 | 条件式 /codex-brainstorm 辩论 |
| 评分 | 4 信号完整度模型 |

[完整文档](docs/features/deep-research/)

## 可选：Agent Control Plane（`agentctl`）

把任务交给 Claude 然后走开；回来时，有三个问题 — `agentctl` 在同一个 Claude Code session 内回答它们。它是独立、opt-in 的 plugin（`mods/agentctl/`）：**安装 sd0x-dev-flow 绝不会安装它**。运行 `/agentctl-setup` 安装，然后输入你正在做的事 — `/agentctl 给登录功能加测试` — 并在它放进提示框的请求上按 Enter：Claude 会起草范围，按 Tab + Enter 即可接受。`/feature-dev`、`/bug-fix` 和 `/refactor` 也会为每个 task 提供同样的草稿。

| 问题 | 它做了什么 |
|---|---|
| 有没有待在范围内？ | Claude 根据 ticket 起草范围（编辑路径、检查、验收）；mod 先预览，只有当**你**输入 `/agentctl accept` 时才会绑定。直接的 `git push`、`gh pr merge` 或 production 写入会**在执行前被拒绝**，即使没有任何 task 也一样；在已接受目录之外的编辑也是如此。mod 无法分类的调用会交给 Claude Code 自己的权限提示或 auto mode — 它读取的是每一次 tool call，而不是脚本内部运行了什么 |
| “测试通过”是真的吗？ | 测试运行会连同当时 tree 的 Git 指纹一起记录；之后 tracked 或 untracked 文件一有变更，30 秒内就会显示为**过期（stale）**，而不是“通过”。被 ignore 的文件、submodule 内容与环境变量不在指纹范围内 |
| 它进行到哪了，我要介入吗？ | prompt 上方有一行 band，`/agentctl` 查看详情，`/agentctl handoff` 根据记录生成 hand-over，不调用任何模型 |

![Claude Code session 中的 agentctl：git push 在执行前被拒绝、编辑之后测试通过变为过期、以及 prompt 上方的 band](docs/assets/agentctl-preview.svg)

```mermaid
flowchart LR
    C([Claude]) -- "drafts a proposal" --> F["proposal file<br/>outside the worktree"]
    F --> V["preview + digest"]
    U([You]) -- "/agentctl accept" --> V
    V --> S[("$.store<br/>task · binding · session<br/>keyed per worktree")]
    C -- tool call --> P{"tool.call<br/>classify"}
    S --> P
    P -- forbidden --> R["refused, rule named"]
    P -- unclassified --> H
    P -- allowed --> E1["Git fingerprint<br/>before a check"]
    E1 --> H["host permission path<br/>tool.check · never weakens a deny"]
    H -- runs if permitted --> E2["Git fingerprint<br/>after"]
    E2 --> S
    S --> B["band · /agentctl · handoff"]
    G["review-state.js"] -. read only .-> B
    B --> U
```

| 成本 | 时机 | 大小 |
|---|---|---|
| `/agentctl-setup` 列表项 | 每个 session（仅名称 + 描述） | ≈ 60 tokens |
| `/agentctl-setup` 正文 | 只在你或 Claude 调用它时；该轮使用 **Sonnet**（`model: sonnet`） | ≈ 2.2k tokens |
| 在 `/feature-dev`、`/bug-fix`、`/refactor` 中 | 可选段落，外加每个 task 一行 `status` | ≈ 180 tokens；起草参考（≈ 850）与 proposal 预览仅在已安装 mod 且你同意时才会加载 |
| 一次拒绝 | 每次被拒绝的调用，以 tool result 形式 | ≈ 25 tokens |
| `/agentctl …` 回复 | 只在你运行它们时 — Claude 会读取命令输出 | 一般 ≈ 200–400 tokens；hand-over 上限为 16,384 个字符（UTF-16 code units），token 数依语言而定 |
| mod 本身 | 从不调用模型；band、proposal 预览与重新打开时的 hand-over 都不会发送给 Claude | 0 |

它是控制与显示工具，**不是安全边界** — production 仍由你的凭证保护。设计与测试：[docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md)。

## 可选：Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) 是另一个公开的 Codex skill，让你从一个 Codex 对话管理多个 Claude Code session，在 Codex 里以 `$codex-dev-team` 调用。Codex 管理目标、范围，并按使用场景验收；Claude 自行选择做法，并用本插件实现、测试与审查。

这是可选项，安装 sd0x-dev-flow 不会一并安装它。如果要使用，**每个目标项目都必须安装本 harness**：在该项目安装 Claude Code 插件并运行 `/project-setup`。只用 `npx skills add` 安装技能并不够。

## 这个 harness 做了什么

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) 是一门专注于工程化 LLM 周边一切的学科 — tool loops、context management、hooks、state machines、safety layers — 而不是训练模型本身。Mitchell Hashimoto 在 2026 年 2 月首次提出这个词；[Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) 与 [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) 都已发表相关文章；[arXiv 2603.05344](https://arxiv.org/html/2603.05344v1) 则对其做了形式化定义。

sd0x-dev-flow 是一个 reference implementation。下表的每一行都把一个典型的 harness 子问题映射到可供研究的具体代码：

| # | Harness 子问题 | sd0x-dev-flow 实现 | 代码证据 |
|---|----------------|---------------------|----------|
| 1 | **Tool loop control** | 终态完成不变量——change class 所要求的每一道 gate 都必须在最后一次编辑之后通过；何时、如何执行由模型决定 | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest-bound reminder state** | 代码与文档的 verdict 由模型记录（`review-state.js note <plane> <pass\|fail>`），precommit 由 runner 记录，都与 tree digest 绑定——一次编辑会因 digest 变化而重新打开其 plane 的提醒；gate sentinel（`✅ Ready` / `## Overall: ✅ PASS`）保持为行为层信号 | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md) (§ Gate Sentinels, § Enforcement) |
| 3 | **Context recovery across compaction** | SessionStart(compact) 之后重新注入 git 基线（分支 + 未提交文件）与待偿 gate 提醒 | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptors** | 5 类 hook 事件分派到 7 个脚本——4 个建议性提醒 hook、1 个自动格式化、2 个会阻断的守卫（敏感路径编辑；启动方式错误的 Codex dispatch）（SessionStart 另外执行 `scripts/namespace-hint.sh`）：PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/) (7 个脚本) + [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **工具权限预先批准** | Skill frontmatter 的 `allowed-tools` 列出无需询问即可使用的工具，不会禁用其他工具 — 例如 `/ask` 没有预先批准 Edit/Write | 103 个公开 skills 中有 95 个声明了 `allowed-tools` |
| 6 | **Defense-in-depth safety** | 已安装的 git 层守卫保持硬性——commit-msg-guard 在 `/codex-setup init` 安装过的地方生效（Claude 插件加 `/project-setup` 不会安装它），走 `/dev/tty` 的 pre-push-gate 则在 opt-in 后生效；编辑期的 pre-edit-guard 仍会阻断敏感路径编辑（安全守卫，非工作流强制——需要 `jq`，缺 jq 时守卫不会启动）；Stop hook 只做提醒——把守不可逆操作的那几层保留了牙齿，审查层则按设计转为建议性 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator split** | Codex 审查 Claude 写的东西，自行研究 repo——绝不喂结论让它确认 | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md) (Review Dispatch) |
| 8 | **Incremental progress tracking** | 证据驱动的卡壳纪律：连续三轮 review 都没关掉任何 finding——模型列出仍未解决的项目，由 `review-state.js loop` 计数——触发结构化的停滞分类与一次有边界的调整。按 tier 的轮次预算（默认 6 / 15 / 30，可覆写为 3–50）退居 runaway backstop，首次触发上限时跑同一套诊断，并保留列举出的人类出口 | [`rules/auto-loop.md`](rules/auto-loop.md) (§ Stall Detection and Diagnosis；详见 `skills/codex-code-review/references/loop-diagnostics.md`) |
| 9 | **Human-in-the-loop safety gates** | 每次 `/push-ci` push 之前的 `AskUserQuestion` 批准——除非适用 Goal publish 或 Task publish（检查通过下对非保护分支的普通 push：前者为你设定的目标且已采用 `goal_publish: draft` 政策，后者为你选择交付到 Draft PR 的任务），否则始终必要，而且在未安装 opt-in 的 `pre-push` hook、或 hook 没有询问时，就是全部的授权。已安装时，hook 会在两种情况下通过 `/dev/tty` 询问：推送到保护分支，以及改写他人可能持有的 ref（unshared 确认）；没有 lease 的非 fast-forward push 在这两者之前就会被拒绝 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **Self-improvement loop** | 纠正 → 记录 lesson → 累计 3 次以上后晋升为 rule | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | 经过实测的启动核心（Anchor Register、门禁、tier 与 contract 索引），详细流程放在 contract 中，遇到对应情境时才读取；读取失败时会停止它所管辖的操作（[为什么是 v5](#为什么是-v5)） | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md)（§ Contract Triggers） |

每一行都链接到实现它的代码，这让这个仓库不只是工具，更是值得研读的学习素材。

## 架构

六个层，每层只负责一件事：

| 层 | 拥有 |
|----|------|
| **Skills** | 按需加载的能力——那些动词（`/feature-dev`、`/codex-review-fast`……） |
| **模型** | 路径：批处理、时机、审查深度升档、Default 层级的偏离 |
| **Rules** | 分层契约（Anchor / Default / Guidance）：精简核心每个 session 都会加载，按路径加载的规则在遇到匹配文件时加载，详细流程放在按需读取的 contract 中（[为什么是 v5](#为什么是-v5)） |
| **Hooks + 状态** | 提醒 + `[AUTO_LOOP_STATE]` 事实、与 digest 绑定的 verdict 记录、跨 compaction 的恢复 |
| **Codex** | 独立审查——自行研究 repo，绝不被喂结论 |
| **Scripts + 代理** | 确定性检查（precommit、guards）与隔离的子代理 |

高级架构详情（agentic control stack、context 架构、控制回路的失效模式、沙箱规则）参见 [docs/architecture.md](docs/architecture.md)；事实来源仍是 `rules/auto-loop.md` 与 `rules/discretion.md`。

## 贡献

欢迎 PR。请：

1. 遵循现有命名规范（kebab-case）
2. 在技能中包含 `When to Use` / `When NOT to Use`
3. 对危险操作添加 `disable-model-invocation: true`
4. 提交前用 Claude Code 测试

## 许可证

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
