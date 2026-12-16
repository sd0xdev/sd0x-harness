# `/pr-artifact`：把驗證、導覽與審查報告發佈到 GitHub PR Artifacts

> **Doc class**: Request ticket (date-prefixed non-lifecycle — per `@rules/docs-numbering.md`).
> **Created**: 2026-12-16
> **Status**: In Progress
> **Priority**: P2
> **Tech Spec**: [2-tech-spec.md](../2-tech-spec.md)

## Background

GitHub 於 2026-12-15 公開預覽 Pull Request Artifacts。先前的研究建議小規模試點；使用者其後決定兩批功能一次實作：
第一批為 `/pr-artifact`（list / preview / publish）與 `sd0x-verification`，第二批為 walkthrough、
review 摘要、調查證據傳遞、`/load-pr-review` 的唯讀背景，以及經逐項核准的媒體與 visual diff。

## Scope

| In | Out（本單不做） |
|----|-----------------|
| `skills/pr-artifact/`（script、references、examples）與目錄登錄 | 實際對 GitHub 的寫入驗證（待 PM 確認測試 PR） |
| `/watch-ci`、`/create-pr`、`/verify`、`/recap-doc`、`/post-dev-recap`、`/pr-review`、`/load-pr-review`、`/bug-fix`、`/code-investigate`、`/feature-verify` 的選用接點 | 變更 Goal 條件、CI checks、`ci-readback.js`、`/push-ci` |
| fake `gh`／fixture 的行為與安全負例測試 | 刪除、任意編輯、comment fallback、workflow 權限 |

## Acceptance Criteria

Evidence legend: **lib** = `test/scripts/pr-artifact-lib.test.js`; **CLI** = `test/scripts/pr-artifact.test.js`;
**skills** = `test/skills/pr-artifact.test.js`.

| # | AC | Evidence |
|---|----|----------|
| AC1 | `list` 以 PR 編號或可信 URL 顯示名稱、類型、作者、編號、連結與 current/stale/unbound，含空與截斷狀態，不顯示正文 | CLI list / endless pagination；lib list / empty |
| AC2 | `preview` 顯示最終內容、目的 repo、PR、發佈者、完整 head/base、可見對象、是否寫入，零外部寫入 | CLI preview；lib preview (plan)、audience |
| AC3 | `publish` 需憑證；回傳 created/updated/unchanged 與連結；預覽已產生後的失敗保留安全預覽、原因與下一步（掃描擋下的內容一律不回傳）；渲染前的憑證拒絕尚無預覽，回傳原因，文字輸出另附下一步（先 preview，再以 `--approve` 發佈） | CLI no credential / 403 / 429；lib first publish → unchanged → updated、failed readback → unconfirmed |
| AC4 | 只更新同發佈者同名且未被手改的報告；他人同名不動 | lib another publisher / hand-edited / unknown editor / media never updated in place；CLI attachments through the fake extension |
| AC5 | head/base 漂移（證據→PR、渲染→計畫、計畫→寫入三段）、證據非該 head 或 base、PR 非 open、發佈者或可見對象不明、清單不完整 → 拒絕且不寫 | lib refused cases / head moves / PR moved between rendering and planning（含 evidence base）/ audience；CLI evidence-head-mismatch / publisher-unknown |
| AC6 | 回覆遺失先讀回不重試；讀回不符（含編號、編輯者、附件網址）不宣告成功 | lib lost response / mismatch / readback number and editor / media substituted URL；CLI lost response / connection failure |
| AC7 | 憑證（含任何 scheme 的 Authorization、Basic/Bearer/Cookie）、本機路徑（兩段以上絕對路徑，含非 ASCII 名稱與黏在選項後者）、私有／相對／協定相對連結（含 reference-style 定義）、他 repo 或他 PR 連結、原始日誌與 stack frame（含表格儲存格內）、主動 HTML 不外傳；掃描器為樣式比對，涵蓋範圍與殘餘限制見 publish contract § 7 | lib outbound scan（雙向，含渲染位置案例）；CLI secret in evidence |
| AC8 | verification 區分本機/驗證/審查/CI，標示 merge/head/本機範圍，失敗不漂白（缺少的計數為未知、CI 判定涵蓋全部 run） | lib render verification、partial counts、CI verdict over every run |
| AC9 | CI 先於 PR 與 PR 先於 CI 都可用；政策（須已提交、限本 checkout 的 repo）與任務憑證各自獨立於 Draft PR/Goal/push | CLI pending evidence / policy；skills credentials |
| AC10 | walkthrough/review 限 PR diff，拒絕 Q&A/handoff，Mermaid 附文字退路 | lib walkthrough / mermaid / review；CLI walkthrough and review |
| AC11 | 媒體逐檔核准、魔數驗證、無 extension 時降級、visual diff 自包含且不執行外部內容 | lib media；CLI visual diff / attachments without and through the (fake) extension |
| AC12 | `/load-pr-review` 讀取為有出處的不可信背景，不算 thread/verdict/指令 | lib read；CLI read wrapper；skills load-pr-review |
| AC13 | 各整合技能文件含選用接點；目錄、README 與技能探索一致 | skills；`test/scripts/generate-readme-catalog.test.js` |

## Outcome

2026-12-16 實作完成，以 Draft PR 送往 `main`；未合併、未發版。

| 項目 | 結果 |
|------|------|
| 獨立 code review（Codex，tier `thorough`） | ✅ Ready；所有 P0–P2 均已修正並附回歸測試 |
| Doc review（四批） | 全部 ✅ Mergeable |
| AC trace（`/codex-test-review --ac-trace`） | Adequate，13 項 AC 均有對應證據 |
| `/precommit`、`/verify` | 均 PASS（隔離快照） |
| 真實 GitHub | 僅唯讀：本 repo #34 與 `github/pr-artifacts-getting-started#1` 的 list / preview / read |

尚待驗證：真實 artifact 寫入（create / update / readback）與官方 `gh pr-artifact` 擴充的附件上傳，皆待維護者確認外送範圍後，以真實帳號在測試 PR 上驗證；在此之前只以 fake provider 與 fixture 驗證。延後的非阻擋項：`skills/pr-review/SKILL.md` 中「redacts」的措辭，以及 evidence `ref` 對時間戳的最佳努力判斷。
