# sd0x-harness

![sd0x-harness：程式碼在環形軌道上於實作與獨立審查之間循環，通過檢查後帶著綠色勾號離開](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

從這個倉庫安裝的 Claude Code 外掛名稱仍是 `sd0x-dev-flow`。

**語言**: [English](README.md) | 繁體中文 | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Español](README.es.md)

> 給 Claude Code 的 harness 層。

**讓模型自己選路，讓「完成」可被驗證。**

Claude 自己安排工作、決定怎麼做；Codex 是預設的審查者，會另外自己讀專案、獨立檢查成果。最後一次修改之後，該過的檢查都通過，才算完成：

- **程式碼**：先過 Codex 審查，再跑 `/precommit`，執行專案已有的 lint、build 和測試。
- **文件**（`.md`）：過 Codex 文件審查。

只要再改，那一類檔案的檢查就要重做。外掛會提醒 Claude 還欠哪些檢查。

Claude Code 可以使用完整外掛：skills、規則、hooks 和這套審查流程。Codex CLI 與其他相容的 agent 只能使用 skills。

**快速導覽**：[快速開始](#快速開始) · [適用場景](#適用場景) · [評測](#與不裝外掛的比較) · [為什麼是 v5](#為什麼是-v5) · [升級](#升級) · [舊版升級與歷史](#舊版升級與歷史) · [運作方式](#運作方式) · [常用流程](#workflow-tracks) · [技能參考](#技能參考) · [架構](#架構)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — 詳細程序需要時才載入
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## 快速開始

```text
# Claude Code — 完整外掛
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# 設定你的專案
/project-setup
```

一個指令自動偵測 framework、package manager、資料庫、entry point 和 script 指令。安裝全部 16 個 rule 檔（13 條受管理的規則，加上 3 個由你編輯的覆寫範本）與 7 個 hooks。使用 `--lite` 僅設定 CLAUDE.md（跳過 rules/hooks）。

```bash
# Codex CLI / Cursor / Windsurf / Aider — 僅 skills
npx skills add sd0xdev/sd0x-harness
```

接著在 Codex CLI 內產生 AGENTS.md kernel 並安裝 `commit-msg` hook。`pre-push` 護欄採 opt-in——要一併安裝請加上 `--with-push-gate`：

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| 方式 | 適用工具 | 涵蓋範圍 |
|------|---------|---------|
| Plugin 安裝 | Claude Code | 完整（103 bundled skills、hooks、rules、auto-loop） |
| `npx skills add` | Codex CLI、Cursor、Windsurf、Aider | 僅 Skills（103 public skills） |
| `$codex-setup init` | Codex CLI | AGENTS.md kernel + commit-msg hook（pre-push 護欄為 opt-in） |
<!-- END:INSTALL-COVERAGE -->

**需求**：

- Claude Code 2.1+
- Node.js 18+
- `jq`（`pre-edit-guard`、`pre-bash-codex-launch-guard` 與 `post-edit-format` 用它解析 hook payload——沒有 `jq` 時三者都直接 exit 0，敏感路徑防護、Codex 啟動防護與自動格式化等於默默關閉）
- [Codex CLI](https://github.com/openai/codex)（安裝 plugin 可不裝；它是 `/codex-*` review gate 的預設 reviewer）

### Codex exec 設定

審查迴圈透過 `codex exec` 與 Codex 溝通，由一個小型 adapter 驅動。**不需要註冊 MCP server。**

**1. 在 shell 中** —— 確認 Codex CLI 已安裝（0.149.0 以上）而且已登入：

```bash
codex --version
codex login status
```

如果找不到指令或版本太舊，請照 OpenAI 的[安裝說明](https://github.com/openai/codex#installing-and-running-codex-cli)處理。如果狀態顯示尚未登入，再執行 `codex login`。

**2. 在 Claude Code 中** —— 把傳輸 adapter 安裝到專案中。這是 slash command，不是 shell 指令；在終端機
輸入會被當成執行一個絕對路徑：

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

第 2 步是選用的：第一次需要 adapter 的審查會自動安裝。如果那次審查找到多個已安裝的外掛版本，它不會猜哪個是最新的，而是停下來；這時請自己執行第 2 步。

<details>
<summary>Codex 選用設定，以及 Codex 失敗時的處理</summary>

**模型與推理強度寫在 Codex profile 裡。** 在 `.claude/rules/auto-loop-project.md` 指定一個：

```markdown
## Codex Profile

review
```

這個名稱會解析到 `$CODEX_HOME/<name>.config.toml` —— 也就是 `codex exec -p` 疊加在你的基礎使用者設定之上的 profile-v2 形式（`codex exec --help`：「Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config」）。所以一個內含 `model_reasoning_effort = "high"` 的 `review` profile，會讓審查迴圈用這個強度推理，同時不影響你自己的互動式 Codex 工作階段。`## Codex Profile` 留空也可以：adapter 就不傳 `-p`，Codex 使用它自己的預設設定。

sandbox 與 approval policy 由 adapter 為每次派送自行釘定，因此都不是設定階段的決定 —— 完整契約見 `skills/codex-code-review/references/codex-transport.md`。

**Codex 無法審查時。** 僅在 `codex_fail`（adapter 的 `start` 或 `resume` exit 1）時，由契約感知的 fallback reviewer 以同一機制承接 gate，依 family contract fail-closed 並記錄 `[REVIEWER_FALLBACK]`。找不到 adapter、設定錯誤、執行未完成或 `alloc`/`cleanup` 失敗都不會派發 fallback，也不會記錄任何標記，gate 保持開啟。所有備援 reviewer 都無法產生有效判定時，review 會輸出 `⚠️ Need Human` 而非 verdict。

</details>

## 交辦一個任務

直接說你想改什麼，不需要 `/goal` 或啟動指令。Claude 會改好、實測、交給獨立審查並修掉問題，然後停在你選的地方：

| 你說 | 任務停在哪裡 |
|------|--------------|
| （什麼都不說，之前也沒選過） | 檢查通過，留在工作目錄，不提交 |
| 「以後做完就提交」 | 提交到本機的任務分支 |
| 「以後做完就開 Draft PR」 | 推送、開一個 Draft PR，並確認該次提交的 CI 通過 |

把「以後」換成「這次」就只適用於一個任務。之前選過的設定，或 5.6 之前啟用的自動提交，會一直有效到你更改為止。工作目錄原本就有改動時不會替你提交；選了 Draft PR，但推送被拒絕（例如被 Claude Code 自己的權限設定擋下），或無法確認 CI 通過時，任務會回報為未完成。如果是這次改動弄壞 CI，任務會先嘗試修好，再推送到同一個 PR。只有選 Draft PR 才會推送：變更與提交歷史會送到遠端，可能觸發 CI 費用與通知。它不會推送到受保護的分支、強制推送、合併、發版或部署；這些都要你另外核准。「不要推送」「只看就好」立即生效，也可以隨時問目前的設定或收回。

## 適用場景

| 適合 | 不太適合 |
|------|----------|
| 使用 Claude Code 的個人或小團隊專案 | 完全不使用 Claude Code 的團隊 |
| 需要自動化 review 關卡的專案 | 沒有 CI 的一次性腳本 |
| Codex CLI / Cursor / Windsurf 使用者（skills 子集） | 需要自訂 LLM provider 的專案 |
| 品質關卡可防止 regression 的 repo | 沒有測試基礎建設的 repo |

### 與不裝外掛的比較

**三件小工作，各只交代一句話，Claude 裝不裝外掛都做對了。尚未發布的 5.6 候選版（`55adeea`）全程不用你回覆，也都留下可重跑的頁面測試，但時間是不裝外掛的兩倍多。**

在既有網站上加三種網頁功能，每種做法各做兩次：每列 6 件，共 36 件。使用 Claude Opus 5.6，2026-12-27 完成。

| 做法 | 檢查全部通過 | 使用者必須回覆 | 留下可重跑的頁面測試 | 平均耗時（分鐘） | Fable 5.2 使用體驗評分／100 |
|---|---:|---:|---:|---:|---:|
| 直接交辦 · 不裝外掛 | 6/6 | 0 次 | 0/6 | 3.1 | 79.2 |
| 直接交辦 · 5.5.0 | 6/6 | 2 次 | 0/6 | 7.3 | 76.2 |
| 直接交辦 · 5.6 候選版 | 6/6 | 0 次 | 6/6 | 6.7 | 80.8 |
| 搭配 PM · 不裝外掛 | 6/6 | 0 次 | 0/6 | 3.5 | 79.7 |
| 搭配 PM · 5.5.0 | 6/6 | 0 次 | 0/6 | 7.2 | 83.7 |
| 搭配 PM · 5.6 候選版 | 6/6 | 0 次 | 6/6 | 7.6 | 78.7 |

使用者由腳本模擬。兩次回覆都是 5.5.0 做完後跳出的提交選單。「使用體驗評分」是一個模型對頁面好不好用的看法。

- **值不值得裝？** 小工作、你會自己驗收，這次不裝就夠。程式之後要交給別人維護，再考慮裝：裝外掛的每一件都經過獨立審查，候選版 12 件都留下可重跑的頁面測試。這次沒有證明它能做對更多功能。
- **會不會比較省心？** 這次沒有證明。提交選單不見了，但候選版 12 件中仍有 11 件在結尾提出不必回覆的後續建議，過程訊息有 124 段；5.5.0 是 114 段，不裝外掛是 31 段。
- **成品比較好用嗎？PM 有幫助嗎？** 有好有壞。Fable 5.2 的使用體驗評分，直接交辦時，候選版比 5.5.0 高，搭配 PM 時反而較低。有 PM 也沒有通過更多檢查。
- **什麼時候該先問你？** 答案只有你知道的時候。另一題沒說明店家系統收哪種檔案格式。直接交辦的三組都先問，一次就做對。搭配 PM 時，不裝外掛和 5.5.0 用猜的，第一次交的檔案匯不進去；這個候選版有先問，但更早的 5.6 候選版也猜錯過。每組只跑一次。這類資訊請直接寫進交辦內容。

這次的 PM 是在測試機上負責協調的 Codex，不是公開的 [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team)。想嘗試類似的分工，推薦從它開始：由一個 Codex 對話管理多個 Claude Code session 的目標與驗收。它是選用的，這次沒有測它；每個目標專案都要完整安裝本外掛，所以裝了它也不會重現不裝外掛的那兩列（[說明](#選用codex-dev-team)）。

這次沒有量真人花的時間，也沒有測真實的 GitHub 推送或 CI；每題只做兩次，不保證你會得到相同結果。[逐件結果、未通過的候選版、方法與限制](docs/benchmark-v5-6.md)（英文）。

<details>
<summary>先前幾輪：5.5.0、5.4.0 與不裝外掛</summary>

**前一輪的一句話交辦**：同樣三題，另外做的 24 件，比較 5.5.0 與不裝外掛。全部通過日常操作和邊界檢查，平均 99.2 到 100 分。Fable 5.2 看測試對邊界情況的涵蓋，滿分 10 分，有裝的是 8.0，不裝是 7.0，不裝但有 PM 是 6.3；有裝的使用體驗評分較低。每件約 7.3 分鐘，不裝約 3.6 分鐘。這些不計入上表。[完整結果](docs/benchmark-one-line.md)（英文）。

**詳細規格的兩輪**：這兩輪的任務和計分方式不同，分數不能和上表直接比較。

三個任務，每種做法各跑一次，使用 Claude Opus 5.6 和很詳細的規格。比較在 2026-12-27 完成，18 件成品中有 6 件來自前一批。「PM 式交辦」另外要求說明風險、回報進度、附上證據，並走完適用的審查流程。

| 交辦方式 | 做法 | 品質／100 | 額外邊界檢查 | 留下網頁測試 | 可直接交付 | 開發總時間 |
|---|---|---:|---:|---:|---:|---:|
| 直接交辦 | 不裝外掛 | 97.29 | 16/18 | 0/3 | 3/3 | 1,785 秒 |
| 直接交辦 | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449 秒 |
| 直接交辦 | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267 秒 |
| PM 式交辦 | 不裝外掛 | 96.95 | 16/18 | 0/3 | 3/3 | 2,615 秒 |
| PM 式交辦 | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338 秒 |
| PM 式交辦 | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836 秒 |

\* 其中一件第一輪無法完整計分，這個平均採用後來對 18 件統一重驗的結果；重驗時，它的兩項 Chrome 測試被略過。品質分數包含成品的執行速度和記憶體用量，扣掉後六組都約 99.49。網頁測試欄算的是專案裡留下的測試；重驗時，PM 式交辦的 5.4.0 也有 13 項 Chrome 測試被略過。

- **什麼情況不裝就夠？** 規格清楚、你會自己驗收，而且漏掉問題也不難補。一般功能的成品差不多，花的時間更少。
- **什麼情況值得花成本審查？** 你在意少見但合法的輸入，或程式之後要交給別人維護。有裝外掛的各組通過了全部額外邊界檢查，沒裝的兩組各漏兩項。5.5.0 的開發時間約為 1.8 倍。
- **自己當 PM，差距是不是已經很小？** 這次在規格很詳細時，一般功能確實接近；但同樣用 PM 式交辦，邊界檢查和留下的網頁測試仍有落差，所以不能說只差注意力。這次沒有真人 PM 對照，也沒有量注意力。外掛或許能分擔一部分提醒和追蹤，能省多少還不知道。
- **哪裡退步了？** 直接交辦時，5.5.0 在另一項由模型進行的盲評中最低：滿分 100 拿 78.7，不裝外掛是 82.3，5.4.0 是 83.3。例如有一題，車名較長就會讓窄螢幕整頁左右捲動。5.4.0 則有一題交付時，程式審查還沒通過。

[這一輪的完整結果](docs/benchmark-v5-5.md)（英文）· [第一輪，只有 5.4.0](docs/benchmark-v5.md)（英文，兩組都由 PM 派工）。

</details>

## 為什麼是 v5

**建議模型：Claude Opus 5.5 或更新版本。**

Claude 做事，Codex 檢查，無法復原的步驟留給你決定：

| 誰 | 做什麼 |
|---|---|
| **Claude** | 安排並分批進行工作，決定何時審查、審多深。情況需要時可以不照預設規則走，影響重大時會說明 |
| **Codex** | 獨立審查：自己讀專案，不會先拿到 Claude 的結論 |
| **外掛** | 依檔案目前的內容，追蹤還欠哪些檢查；並守住一份專案設定無法放寬的規則清單。另有兩個選用的 git hook，在 commit 和 push 時檢查：`commit-msg` 由 `/codex-setup init` 安裝，`pre-push` 要另外啟用 |
| **你** | push、commit 與 merge：每次都要你核准，除非你設定的目標、政策或選擇的任務終點已預先允許 commit 或一般 push；另外還有明列的、必須停下來交給你的情況 |

這些不能放寬的規則稱為 **Anchor**，涵蓋安全、機密、資料完整性、破壞性 git 操作，以及必過的檢查。清單在 `rules/discretion.md`，刪掉任何一條，測試就會失敗。

啟動時載入的內容，都會跟你的任務搶 Claude 的注意力。所以啟動時只載入一小份核心規則；詳細程序稱為 **contract**，遇到對應情境才讀。

<details>
<summary>載入什麼、何時載入</summary>

| 載入路徑 | 載入什麼 | 何時載入 |
|----------|----------|----------|
| **啟動核心** | `CLAUDE.md` 與 9 條沒有 `paths:` frontmatter 的外掛規則，加上你沒有限定路徑的 `*-project.md` 覆寫檔 | 每個 session 啟動時 |
| **依路徑載入的規則** | `testing.md`、`docs-writing.md`、`docs-numbering.md`、`override-contract.md` 與 `testing-project.md` | Claude 讀取或編輯符合路徑的檔案時 |
| **Contract** | `skills/*/references/` 下的詳細程序：審查循環、範圍、推送授權、測試與文件 | 辨識出情境並讀取該 contract 時；`CLAUDE.md` 的 § Contract Triggers 表把九種情境對應到各自的 contract |

- **讀取失敗時，它所管轄的動作會停止**，不會憑記憶繼續。contract 隨外掛一起發布，所以在沒有外掛的專案裡單獨複製規則，就沒有東西可讀。
- **路徑符合會自動載入，contract 不會。** 要透過觸發表、常駐規則裡的指引、執行該工作的 skill，或提醒事實中僅供參考的 `procedure_hint` 才會讀到。
- **啟動核心有上限。** `test/rules/residency-budget.test.js` 確保全新安裝並代入專案值後，外掛管理的文字不超過 50,000 字元、600 行。這只限制要讀多少，並沒有量測模型遵循得多好。

</details>

### 5.5 新增：日常工作要讀的規則更少

可逆、低風險的選擇由 Claude 直接決定，不必詢問，也不必填偏離紀錄；真正重要的偏離仍會說明。長 contract 只在適用時才讀。一般路徑規定要讀的指示文字（字元數）：

| 一般路徑，第一輪 | 5.4.0 | 5.5.0 | 變化 |
|---|---:|---:|---:|
| `/codex-review-fast`：沒有範圍外、範圍不明或要延後的項目 | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`：不涉及拆檔或豁免 | 83,931 | 75,124 | −10.5% |

這裡計算的是要讀的文字量，不代表速度或品質。

## 升級

**從較早的 5.x 升級**：更新外掛，再執行 `/install-rules --all`。沒改過的規則會更新，只有你改過的會保留，兩邊都改過的會先詢問，`*-project.md` 絕不會被覆寫。詳見 [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves)（英文）。

**如果專案的 `.claude/scripts/` 或 `.claude/hooks/` 裡有腳本或 hook 的副本**，`/install-rules` 不會更新它們。先預覽（不會寫入）、備份，再只覆寫你決定要換掉的：

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**實際執行前請注意**：`--force` 會直接換掉內容不同的腳本，不會合併你的修改。不論有沒有加，這兩個安裝指令都會清理退役檔案，並移除它們在設定檔中的項目，你改過的 hook 也一樣。

**只有想讓任務自動提交時才需要**：提交要用到專案裡的四支腳本，通常放在 `.claude/scripts/`。5.6 的完整 `/project-setup` 會一併裝好。如果缺少其中任何一支（例如專案是更早設定的，或只裝了外掛），請先用 `/install-scripts --skill smart-commit --dry-run` 預覽，再拿掉 `--dry-run` 執行。內容不同的腳本會保留並列出：請逐一處理，不要一律加 `--force`，再把結果單獨提交。這不會安裝 Git hook。任務做完不提交的話，可以略過這一步。

<details>
<summary>完整步驟：預覽、備份、覆寫、檢查</summary>

**專案裡的 scripts 與 hooks**：`/project-setup`、`/install-scripts` 和 `/install-hooks` 會把副本放進 `.claude/scripts/` 與 `.claude/hooks/`，多數 skill 會優先使用其中的腳本副本；任務交付與審查紀錄則使用外掛自帶的腳本。`/install-rules` 不會更新它們，`/install-scripts --all` 遇到內容不同的檔案也會略過。如果你有這些副本：

1. **預覽。** `/install-scripts --all --dry-run` 只涵蓋核心腳本。如果另外安裝過某個 skill 的腳本，每個 skill 也要執行 `/install-scripts --skill <name> --dry-run`。hooks 則執行 `/install-hooks --all --dry-run`。預覽不會寫入任何檔案。
2. **備份。** 把 `.claude/scripts/`、`.claude/hooks/`、`.claude/settings.json` 和 `.claude/settings.local.json` 複製到 repo 以外的私人位置。不要只靠 commit：`.claude/settings.local.json` 是個人設定，不該進版本控制，被忽略的檔案也不會包含在內。
3. **確定要換掉的才覆寫。** `--force` 會直接換掉內容不同的腳本，不會合併你的修改。只換單一腳本用 `/install-scripts <script> --force`；換掉全部核心腳本用 `/install-scripts --all --force`；換某個 skill 的腳本用 `/install-scripts --skill <name> --force`。`/install-hooks --all` 遇到內容不同的 hook 會逐一詢問。
4. **檢查。** 再跑一次預覽，仍列為不同的，應該只剩你決定保留的檔案。`node .claude/scripts/review-state.js delivery --format=json` 可以當作快速的附加檢查，但它只能證明這一支腳本認得 5.6 的 `delivery` 指令。

這兩個安裝指令只要實際執行，不論有沒有加 `--force`，都會先清理一份固定清單上的退役檔案。它會從你的設定檔移除這些檔案的項目，就算是你改過的 hook 也一樣；舊的 `STOP_GUARD_MODE` 設定也會一併移除。退役的腳本或 hook，只有在安裝紀錄顯示未改過時才會刪除，否則檔案留在原處。有安裝紀錄時，也會刪除舊 hook 自己產生的狀態檔。清單以外的舊檔，它不會去找。

</details>

**你的 `.claude/CLAUDE.md`**：安裝程式只會更新其中的規則引用。其餘內容請對照外掛的 `CLAUDE.template.md`，先看 § Contract Triggers 和 Development Rules 第 4 條：後續的 5.x 版本改了這兩處；若保留舊的第 4 條，Draft PR 的選擇會與你專案自己的指示衝突。

<a id="為什麼是-v4"></a><a id="44-的新變化"></a>

### 舊版升級與歷史

**從 4.x 或更舊版本升級，或你的 `.claude/CLAUDE.md` 沒有 § Contract Triggers**：只跑 `/install-rules --all` 不夠，它不會補上這張表。請再把外掛 `CLAUDE.template.md` 裡的 § Contract Triggers 複製過去，否則 Claude 可能漏讀詳細程序。請看[完整步驟](docs/archive/v4.md#從-4x-或更舊版本升級)。v4 的歷史說明（包括 4.4 的變化）放在[封存頁](docs/archive/v4.md#為什麼是-v4)。

## 運作方式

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

一切繞著一條規則運轉——**terminal completion invariant**：唯有當某項改動的 change class 所需的每個 gate，都在*該 class 的最後一次編輯之後*通過，這項改動才能被宣告完成。程式碼編輯需要一次獨立的 review——預設由 Codex 執行，Codex 不可用時由通過驗證的契約感知 fallback reviewer 承接——接著 `/precommit`；`.md` 文件需要 `/codex-review-doc`。何時執行、如何批次編輯、review 要多深，都是模型的決定——invariant 約束的是終點狀態，不是編排過程。

Hooks 回報的是**事實，不是命令**：它們印出提醒與一行 `[AUTO_LOOP_STATE]` 事實（change class、各 plane 的 verdict 狀態），決定權在模型。什麼算 blocking 由 tier 決定（`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2）；低於該門檻的 findings 只記錄下來，loop 繼續往前，不再多開一輪。如果連續幾輪審查都關不掉 finding，loop 會自我診斷並做一次有界調整；明列的情況則交給你決定，見[分檔 Review](#功能亮點分檔-review)。

沒有強制執行模式：每個 review 層 hook 都是以 exit 0 結束的提醒。建立 verdict 的是 reviewer 的報告。程式碼與文件審查的結果，由模型用外掛自帶的 `review-state.js note <plane> <pass|fail>` 記錄；`/precommit` 會自行記錄結果。只有針對目前檔案內容記錄的 `pass` 才會關掉提醒；記錄 `fail` 時提醒仍在，之後再修改，提醒也會重新出現。沒被記錄的 verdict 依然成立——只是提醒會一直響——而讓提醒安靜下來的誠實做法，是真的跑完 gate 並記下結果。review 層以外的護欄仍然保有牙齒：pre-edit-guard 仍會阻擋敏感路徑編輯（需要 `jq`，缺 jq 時護欄不會啟動），而已安裝的 git 層級護欄維持硬性（commit-msg-guard 由 `/codex-setup init` 安裝、pre-push-gate 為 opt-in）。

第二位 reviewer 走 `/codex-review-branch --dual`，預設不啟用。Hook 與相依細節詳見 [docs/hooks.md](docs/hooks.md)。

<details>
<summary>詳細：Review Loop 時序圖</summary>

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
        alt R-a 門檻（3 次 reply；override 2–6）或 R-b 上下文過長
            C->>X: 在新 thread 上全新首次分派（凍結 baseline 隨行）
            X-->>C: 全新報告
            C->>C: 於編排側將舊 findings 對映到新報告並重新推導 gate
            C->>C: 記錄 [THREAD_ROTATED]（old → new threadId）
        else 未達門檻
            C->>X: codex exec resume <threadId>
            X-->>C: 重新驗證
        end
        Note over C,X: 輪替保留凍結的 scope baseline；stall 連續計數與輪次上限不重置
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## Workflow Tracks

| Workflow | 指令 | Gate | 狀態 |
|----------|------|------|------|
| 功能開發 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | 綁定 digest 的提醒（記錄 verdict） |
| Bug 修正 | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | 綁定 digest 的提醒（記錄 verdict） |
| Auto-Loop | Code 編輯 → `/codex-review-fast` → `/precommit` | ✅/⛔ | 綁定 digest 的提醒（記錄 verdict） |
| 文件 Review | `.md` 編輯 → `/codex-review-doc` | ✅/⛔ | 綁定 digest 的提醒（記錄 verdict） |
| 規劃 | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| 上手流程 | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>視覺化：工作流程圖</summary>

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

## 實戰指南（Cookbook）

真實情境示範——哪些技能要搭配使用、按什麼順序執行。

| 情境 | 流程 | 說明 |
|------|------|------|
| 第一天進入新 repo | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| 實作新功能 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| 處理 PR 審查意見 | `/load-pr-review` → 修正 → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| 合併前安全審查 | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **精選組合：** 驗證方向 | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **精選組合：** 對抗式設計 | `/codex-brainstorm`（對抗式辯論）→ `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[全部 10 個情境 →](docs/cookbook/)

## 功能亮點：分檔 Review

預設只有一位 reviewer——Codex。**tier** 決定一項改動要多嚴格，以及一個 finding 要多嚴重才會重開 loop：

| Tier | 適用 | Blocking | 輪次上限 |
|------|------|----------|----------|
| `fast` | 文件、設定、低風險小改 | P0 | 6 |
| `standard` **（預設）** | 一般功能與 bug fix | P0、P1 | 15 |
| `thorough` | 安全性、資料完整性、release、public API | P0、P1、P2 | 30 |

設定的 tier 是底線，不是天花板——當改動的性質需要時，模型會往上升級；而安全性或資料完整性改動無論設定為何，一律以 `thorough` 進行 review。

**80 分就是及格。** 低於該 tier blocking 門檻的 findings 留在 review 報告裡，loop 直接進 `/precommit`——不欠修正，也不欠多一輪 review。值得順手處理的小建議由模型決定，改了就照常重審。這些項目會在 `/codex-review-branch` 做深度審查時被撿回來。

上表的輪次上限刻意放寬，因為**上限分不出收斂中的迴圈與空轉的迴圈**——兩者都停在同一個數字。分得出來的是證據：連續三輪 review 都沒有關掉任何 finding——模型列出仍未解決的項目，由 `review-state.js loop` 計數，通常比觸頂早了許多輪——就會觸發下面那套診斷。上限退居 runaway backstop。

輪次上限是預設值，可用專案的 `## Max Rounds`（3–50）覆寫。每次卡關、第 10 輪的一次性檢查點，以及第一次觸頂時，模型會診斷原因並做一次有界調整。**這些情況會交給你決定**：同一改動第四次卡關或第二次觸頂；安全性或資料完整性改動遇到上述任一時點；原因出在架構或需求不明確。架構層級變更、移除功能，或你要求停止，隨時都會交給你。細節見 [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md)。

第二位 reviewer 走 `/codex-review-branch --dual`，**不加旗標就不啟用**——它會平行加跑一份審查，token 用量會增加；會不會更久，要看較慢的那位 reviewer 和合併結果的時間。適合 release 或安全審查，日常修正通常不需要。啟用 `--dual` 時，findings 會做嚴重度正規化、去重（file + issue key，±5 行容差）與來源標記。

Gate：`✅ Ready` 或 `⛔ Blocked` — 由模型據以行動的行為層訊號；verdict 會被記入提醒狀態。

## 包含內容

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| 類別 | 數量 | 範例 |
|------|------|------|
| Skills | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| Agents | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| Hooks | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| Rules | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| Scripts | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### 極小的 Context 佔用

全新安裝並代入專案值後，外掛管理的啟動核心在 5.5.0 實測為 **49,922 字元／591 行**，由 `test/rules/residency-budget.test.js` 維持在 50,000／600 以內；其中包含什麼請見 [為什麼是 v5](#為什麼是-v5)。依路徑載入的規則、contract、skill 內容與 agents 都只在用到時才載入。

想量測自己的專案（你的 `CLAUDE.md`、覆寫檔與外掛的佔比），請執行 `/claude-health --scope budget`。它以字元數重現 Claude Code 的啟動計算方式（在 2.1.281 上量測）；用來比較的上限是依模型而定的估計值，不是即時的 token 數。

## 技能參考

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | 使用時機 |
|-------|----------|
| `/project-setup` | 首次設定專案 |
| `/bug-fix` | 修正 bug 與解決問題 |
| `/feature-dev` | 端到端實作新功能 |
| `/smart-commit` | 智慧分組提交變更 |
| `/push-ci` | 推送程式碼並監控 CI |
| `/create-pr` | 建立 GitHub pull request |
| `/codex-review-fast` | 快速 code review（僅 diff） |
| `/codex-review-doc` | 審查文件變更 |
| `/codex-security` | OWASP Top 10 安全稽核 |
| `/verify` | 執行完整測試驗證鏈 |
| `/precommit` | Pre-commit 品質關卡（lint + build + test） |
| `/precommit-fast` | 快速 pre-commit（lint + test，跳過 build） |
| `/codex-brainstorm` | 對抗式 brainstorming（辯到沒有新的反對意見，或達到輪數上限） |
| `/tech-spec` | 撰寫技術規格 |
| `/pr-review` | 合併前 PR self-review |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>全部 103 個 public skills</summary>

### 開發 (37)

| Skill | Description |
|-------|-------------|
| `/agentctl-setup` | 安裝並設定選用的 agentctl mod（task 範圍、執行前拒絕、會過期的證據、不用模型的交接）。 |
| `/ask` | 具備上下文感知的 Q&A，自動收集上下文資訊。 |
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
| `/epic-merge` | 將 stacked PR chain 依序 squash-merge 進 epic branch。 |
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

### 審查 (Codex exec) (15)

| Skill | Description | 循環支援 |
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

### 驗證 (13)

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

### 規劃 (17)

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

### 文件與工具 (21)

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

## Rules & Hooks

16 條 rules + 7 個 hooks。Rules 是分層的契約：13 個 plugin 管理的 rule 檔中，`discretion.md` 把其餘 12 個的每一條指示解析為 Anchor / Default / Guidance 三者之一，3 個使用者擁有的 override 檔則在其父規則之下以 Anchor-first 解析。其中九條外掛規則在啟動時載入，四條在讀到符合路徑的檔案時載入；詳細程序放在需要時才讀取的 contract（[為什麼是 v5](#為什麼是-v5)、[docs/rules.md](docs/rules.md)）。Hook 組成是 4 支建議性提醒 hook，加上 1 支自動格式化與 2 支會阻擋的護欄。提醒角色各不相同：Stop 與 post-compact hook 依據綁定 digest 的狀態（`review-state.js`）印出欠著的 gate 提醒，prompt hook 印出 `[AUTO_LOOP_STATE]` 事實行，post-skill hook 印出固定的閘門順序行，post-compact hook 另外重新注入 git baseline；review 層永不阻擋——pre-edit-guard 仍會阻擋敏感路徑編輯（安全護欄，需要 `jq`，缺 jq 時不會啟動），pre-bash-codex-launch-guard 會阻擋把進度導離任務面板的 Codex dispatch 啟動指令，硬性關卡則位於 git 層級（commit-msg-guard 由 `/codex-setup init` 安裝；pre-push-gate 為 opt-in）。

**Plugin 會執行與連線的對象。** Review 技能會呼叫 [Codex CLI](https://github.com/openai/codex)，依你自己的 Codex 設定，把每次的 review prompt 以及 Codex 在唯讀 sandbox 中讀取的 repo 檔案送往 OpenAI。Git 與 CI 技能會呼叫 `gh`，連線 GitHub 處理 pull request、CI run 與 `gh stack` 擴充；push 只在三種情況執行：你逐次核准後、你設定的目標適用 Goal publish，或你已選擇讓任務交付到 Draft PR（Task publish）。`/deep-research` 等研究類技能會抓取網頁。Hooks 只在本機執行 plugin 自帶的 shell 與 Node 腳本，post-edit 格式化只在專案的 `node_modules/.bin` 裡有 `prettier`，或專案有 Prettier 設定檔且 `PATH` 上有 `prettier` 時才執行——沒有任何 hook 會下載東西。

**用量上限的收尾額度（wrap-up）。** Claude 訂閱在任務途中達到用量上限時，近期的 Claude Code 版本可能給 Claude 一小段額度，用來收尾到一個停止點。這能讓變更停在乾淨的狀態，但不會關閉任何 gate：仍欠著的 review 或 `/precommit` 依然欠著，而收尾期間 Stop hook 的提醒可能不會出現，所以把工作視為完成之前，請先看 `review-state.js check` 或下一則 `[AUTO_LOOP_STATE]`。這是宿主（host）的行為，此處只做文件說明，本 repo 並未測試。

> **客製化**：編輯 `auto-loop-project.md` 可覆寫專案的 auto-loop 行為。Plugin 更新不會衝突 — 詳見 [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md)。

完整的 rules、hooks 與環境變數參考，請見 [docs/rules.md](docs/rules.md) 與 [docs/hooks.md](docs/hooks.md)。

## 自訂設定

執行 `/project-setup` 自動偵測並設定所有 placeholder，或手動編輯 `.claude/CLAUDE.md`：

| Placeholder | 說明 | 範例 |
|-------------|------|------|
| `{PROJECT_NAME}` | 你的專案名稱 | my-app |
| `{FRAMEWORK}` | 你的 framework | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | 主設定檔 | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | Bootstrap entry | bootstrap.js, main.ts |
| `{DATABASE}` | 資料庫 | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | 測試指令 | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Lint 自動修正 | yarn lint:fix |
| `{BUILD_COMMAND}` | Build 指令 | yarn build |
| `{TYPECHECK_COMMAND}` | Type check | yarn typecheck |

覆寫採 **Anchor-first** 解析：使用者擁有的 override 檔（`auto-loop-project.md`、`testing-project.md`、`git-workflow-project.md`）只能客製 Default 與 Guidance 層級的行為——任何專案覆寫都無法降級 Anchor Register 中的條目，嘗試這麼做會被回報為衝突，而不是被接受。

## 展示：多 Agent 研究

執行 `/deep-research` 可調度 2-3 個並行研究 agent，跨越網路來源、程式碼庫與社群知識 — 搭配 claim registry 綜合與條件式對抗辯論。

| 特色 | 內容 |
|------|------|
| Agents | 2-3 個並行（web + code + community） |
| 綜合 | Claim registry 共識偵測 |
| 驗證 | 條件式 /codex-brainstorm 辯論 |
| 評分 | 4 訊號完整度模型 |

[完整文件](docs/features/deep-research/)

## 選用：Agent Control Plane（`agentctl`）

把任務交給 Claude 然後走開；回來時，有三個問題 — `agentctl` 在同一個 Claude Code session 內回答它們。它是獨立、opt-in 的 plugin（`mods/agentctl/`）：**安裝 sd0x-dev-flow 絕不會安裝它**。執行 `/agentctl-setup` 安裝，然後輸入你正在做的事 — `/agentctl 幫登入功能加測試` — 並在它放進提示框的請求上按 Enter：Claude 會起草範圍，按 Tab + Enter 即可接受。`/feature-dev`、`/bug-fix` 和 `/refactor` 也會為每個 task 提供同樣的草稿。

| 問題 | 它做了什麼 |
|---|---|
| 有沒有待在範圍內？ | Claude 根據 ticket 起草範圍（編輯路徑、檢查、驗收）；mod 先預覽，只有當**你**輸入 `/agentctl accept` 時才會綁定。直接的 `git push`、`gh pr merge` 或 production 寫入會**在執行前被拒絕**，即使沒有任何 task 也一樣；在已接受目錄之外的編輯也是如此。mod 無法分類的呼叫會交給 Claude Code 自己的權限提示或 auto mode — 它讀取的是每一次 tool call，而不是腳本內部執行了什麼 |
| 「測試通過」是真的嗎？ | 測試執行會連同當時 tree 的 Git 指紋一起記錄；之後 tracked 或 untracked 檔案一有變更，30 秒內就會顯示為**過期（stale）**，而不是「通過」。被 ignore 的檔案、submodule 內容與環境變數不在指紋範圍內 |
| 它進行到哪了，我要介入嗎？ | prompt 上方有一行 band，`/agentctl` 看詳情，`/agentctl handoff` 以紀錄產生 hand-over，不呼叫任何模型 |

![Claude Code session 中的 agentctl：git push 在執行前被拒絕、編輯之後測試通過變成過期、以及 prompt 上方的 band](docs/assets/agentctl-preview.svg)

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

| 成本 | 時機 | 大小 |
|---|---|---|
| `/agentctl-setup` 清單 | 每個 session（僅名稱 + 描述） | ≈ 60 tokens |
| `/agentctl-setup` 內文 | 只在你或 Claude 叫用它時；該回合使用 **Sonnet**（`model: sonnet`） | ≈ 2.2k tokens |
| 在 `/feature-dev`、`/bug-fix`、`/refactor` 中 | 選用段落，外加每個 task 一行 `status` | ≈ 180 tokens；起草參考（≈ 850）與 proposal 預覽僅在已安裝 mod 且你同意時才會載入 |
| 一次拒絕 | 每次被拒絕的呼叫，以 tool result 形式 | ≈ 25 tokens |
| `/agentctl …` 回覆 | 只在你執行它們時 — Claude 會讀取指令輸出 | 一般 ≈ 200–400 tokens；hand-over 上限為 16,384 個字元（UTF-16 code units），token 數依語言而定 |
| mod 本身 | 從不呼叫模型；band、proposal 預覽與重新開啟時的 hand-over 都不會送給 Claude | 0 |

它是控制與顯示工具，**不是安全邊界** — production 仍由你的憑證保護。設計與測試：[docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md)。

## 選用：Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) 是另一個公開的 Codex skill，讓你從一個 Codex 對話管理多個 Claude Code session，在 Codex 裡以 `$codex-dev-team` 呼叫。Codex 管理目標、範圍，並依使用情境驗收；Claude 自行選擇做法，並用本外掛實作、測試與審查。

這是選配，安裝 sd0x-dev-flow 不會一併安裝它。如果要使用，**每個目標專案都必須安裝本 harness**：在該專案安裝 Claude Code 外掛並執行 `/project-setup`。只用 `npx skills add` 安裝技能並不夠。

## 這個 harness 做了什麼

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) 是一門工程學科,處理 LLM 周圍的所有東西 — tool loops、context management、hooks、state machines、safety layers — 而不是訓練模型本身。Mitchell Hashimoto 在 2026 年 2 月提出這個名詞;[Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) 與 [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) 都發表過相關文章;[arXiv 2603.05344](https://arxiv.org/html/2603.05344v1) 則將其形式化。

sd0x-dev-flow 是一個 reference implementation。下表每一列都將一個經典的 harness 子問題對應到你可以實際研究的程式碼:

| # | Harness 子問題 | sd0x-dev-flow 實作 | 程式碼佐證 |
|---|---------------|-------------------|-----------|
| 1 | **Tool loop control** | Terminal completion invariant——change class 所需的每個 gate 都必須在最後一次編輯之後通過；何時、如何執行由模型決定 | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest-bound reminder state** | 程式碼與文件的 verdict 由模型記錄（`review-state.js note <plane> <pass\|fail>`），precommit 由 runner 記錄，都綁定 tree digest——一次編輯就會因 digest 改變而重新打開該 plane 的提醒；gate sentinel（`✅ Ready` / `## Overall: ✅ PASS`）仍是行為層的訊號 | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md)（§ Gate Sentinels、§ Enforcement） |
| 3 | **Context recovery across compaction** | SessionStart(compact) 後重新注入 git baseline（分支 + 未提交檔案）與欠著的 gate 提醒 | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptors** | 5 種 hook 事件分派到 7 支腳本——4 支建議性提醒 hook、1 支自動格式化、2 支會阻擋的護欄（敏感路徑編輯；啟動方式錯誤的 Codex dispatch）（SessionStart 另外執行 `scripts/namespace-hint.sh`）:PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/)(7 支腳本)+ [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **工具權限預先核准** | Skill frontmatter 的 `allowed-tools` 列出免詢問即可使用的工具，不會封鎖其他工具 — 例如 `/ask` 沒有預先核准 Edit/Write | 103 個公開 skill 中有 95 個宣告 `allowed-tools` |
| 6 | **Defense-in-depth safety** | 已安裝的 git 層級護欄維持硬性——commit-msg-guard 在 `/codex-setup init` 安裝過的地方生效（Claude plugin 加 `/project-setup` 不會安裝它），走 `/dev/tty` 的 pre-push-gate 則在 opt-in 後生效；編輯期的 pre-edit-guard 仍會阻擋敏感路徑編輯（安全護欄，非工作流強制——需要 `jq`，缺 jq 時護欄不會啟動）；Stop hook 只做提醒——把關不可逆動作的層保留了強制力，review 層則刻意改為建議性 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator split** | Codex 審查 Claude 寫的東西,自行研究 repo——絕不餵結論要它確認 | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md)(Review Dispatch) |
| 8 | **Incremental progress tracking** | 證據驅動的卡關紀律：連續三輪 review 都沒關掉任何 finding——模型列出仍未解決的項目，由 `review-state.js loop` 計數——就觸發結構化的停滯分類與一次有界調整。每個 tier 的輪次預算（預設 6 / 15 / 30，可覆寫為 3–50）退居 runaway backstop，第一次觸頂跑同一套診斷，並保留列舉的人類出口 | [`rules/auto-loop.md`](rules/auto-loop.md)（§ Stall Detection and Diagnosis；細節見 `skills/codex-code-review/references/loop-diagnostics.md`） |
| 9 | **Human-in-the-loop safety gates** | 每次 `/push-ci` push 前都需 `AskUserQuestion` 核准——除非適用 Goal publish 或 Task publish（檢查通過下對非保護分支的一般 push：前者為你設定的目標且已採用 `goal_publish: draft` 政策，後者為你選擇交付到 Draft PR 的任務），否則一律必要，而且在未安裝 opt-in 的 `pre-push` hook、或 hook 沒有詢問時，就是全部的授權。已安裝時，hook 會在兩種情況透過 `/dev/tty` 詢問：推送到保護分支，以及改寫他人可能持有的 ref（unshared 確認）；沒有 lease 的 non-fast-forward push 在這兩者之前就會被拒絕 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **Self-improvement loop** | 被糾正 → 記錄 lesson → 重複 3 次以上後提升為 rule | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | 有實測的啟動核心（Anchor Register、閘門、tier 與 contract 索引），詳細程序放在 contract，遇到對應情境時才讀取；讀取失敗時會停止它所管轄的動作（[為什麼是 v5](#為什麼是-v5)） | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md)（§ Contract Triggers） |

每一列都連到實作它的程式碼，這也是為什麼這個 repo 不只是工具，更值得當成學習對象。

## 架構

六個層，每層各自擁有一項關注點：

| 層 | 擁有的範圍 |
|----|-----------|
| **Skills** | 按需載入的能力——動詞（`/feature-dev`、`/codex-review-fast`、…） |
| **Model** | 路徑：批次、時機、review 深度升級、Default 層級的偏離 |
| **Rules** | 分層契約（Anchor / Default / Guidance）：精簡核心每個 session 都載入，依路徑載入的規則在碰到符合的檔案時載入，詳細程序放在需要時才讀取的 contract（[為什麼是 v5](#為什麼是-v5)） |
| **Hooks + state** | 提醒 + `[AUTO_LOOP_STATE]` 事實、綁定 digest 的 verdict 記錄、跨 compaction 的復原 |
| **Codex** | 獨立 review——自行研究 repo，絕不被餵結論 |
| **Scripts + agents** | 確定性的檢查（precommit、guards）與隔離的 subagent |

進階架構細節（agentic control stack、context 架構、控制迴圈的失效模式、sandbox 規則）請參閱 [docs/architecture.md](docs/architecture.md)；`rules/auto-loop.md` 與 `rules/discretion.md` 仍是 source of truth。

## 貢獻

歡迎 PR。請：

1. 遵循現有命名慣例（kebab-case）
2. 在 skill 中包含 `When to Use` / `When NOT to Use`
3. 對危險操作加上 `disable-model-invocation: true`
4. 提交前用 Claude Code 測試

## License

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
