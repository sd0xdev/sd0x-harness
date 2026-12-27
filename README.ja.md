# sd0x-harness

![sd0x-harness：コードが環状の軌道で実装と独立レビューの間を循環し、チェックに通ると緑のチェックマーク付きで出ていく図](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

このリポジトリからインストールする Claude Code プラグインの名前は、引き続き `sd0x-dev-flow` です。

**言語**: [English](README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | 日本語 | [한국어](README.ko.md) | [Español](README.es.md)

> Claude Code のための harness レイヤー。

**モデルに経路を選ばせる。「完了」は検証可能なままに。**

Claude は作業を自分で計画し、進め方を決めます。既定のレビューアーである Codex は、それとは別に自分でプロジェクトを読んで成果を確認します。最後の編集のあとに必要なチェックがすべて通って、はじめて完了です：

- **コード**：Codex のレビュー、続いて `/precommit`。プロジェクトにある lint、ビルド、テストを実行します。
- **ドキュメント**（`.md`）：Codex のドキュメントレビュー。

もう一度編集すると、その種類のファイルのチェックはやり直しになります。残っているチェックは、プラグインが Claude に知らせます。

Claude Code では、スキル、ルール、フック、このレビューの流れを含むプラグイン全体を使えます。Codex CLI やその他の互換エージェントで使えるのはスキルだけです。

**目次**：[クイックスタート](#クイックスタート) · [使用に適したケース](#使用に適したケース) · [比較評価](#プラグインなしとの比較) · [なぜ v5 なのか](#なぜ-v5-なのか) · [アップグレード](#アップグレード) · [旧バージョンと履歴](#旧バージョンと履歴) · [仕組み](#仕組み) · [ワークフロー](#ワークフロートラック) · [スキルリファレンス](#スキルリファレンス) · [アーキテクチャ](#アーキテクチャ)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — 詳細な手順は必要なときに読み込み
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## クイックスタート

```text
# Claude Code — プラグイン全体
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# プロジェクトを設定
/project-setup
```

1つのコマンドでフレームワーク、パッケージマネージャー、データベース、エントリポイント、スクリプトを自動検出します。16 のルールファイルすべて（管理対象のルール 13 と、自分で編集するオーバーライドテンプレート 3）と 7 つのフックをインストールします。`--lite` で CLAUDE.md のみ設定（ルール/フックをスキップ）。

```bash
# Codex CLI / Cursor / Windsurf / Aider — スキルのみ
npx skills add sd0xdev/sd0x-harness
```

続いて Codex CLI 内で AGENTS.md カーネルを生成し、`commit-msg` フックをインストールします。`pre-push` ゲートはオプトインです — 併せて入れる場合は `--with-push-gate` を付けてください：

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| 方法 | 対応ツール | カバー範囲 |
|------|-----------|-----------|
| プラグインインストール | Claude Code | フル（103 bundled skills、フック、ルール、auto-loop） |
| `npx skills add` | Codex CLI、Cursor、Windsurf、Aider | スキルのみ（103 public skills） |
| `$codex-setup init` | Codex CLI | AGENTS.md カーネル + commit-msg フック（pre-push ゲートはオプトイン） |
<!-- END:INSTALL-COVERAGE -->

**必要環境**:

- Claude Code 2.1+
- Node.js 18+
- `jq`（`pre-edit-guard`、`pre-bash-codex-launch-guard`、`post-edit-format` が hook のペイロードをこれで解析します — `jq` が無いと 3 つとも exit 0 するため、センシティブパスのガード、Codex 起動ガード、自動フォーマットが黙って無効になります）
- [Codex CLI](https://github.com/openai/codex)（プラグインのインストールには不要です。`/codex-*` レビューゲートの既定のレビューアーです）

### Codex exec のセットアップ

レビューループは小さなアダプタ経由で `codex exec` と通信します。**MCP サーバーの登録は不要です。**

**1. シェルで** — Codex CLI（0.149.0 以降）がインストール済みで、サインインしているかを確認します:

```bash
codex --version
codex login status
```

コマンドが見つからない、またはバージョンが古い場合は、OpenAI の[インストール手順](https://github.com/openai/codex#installing-and-running-codex-cli)に従ってください。未ログインと表示された場合は `codex login` を実行します。

**2. Claude Code で** — トランスポートアダプタをプロジェクトに導入します。これはスラッシュコマンドで
あり、シェルコマンドではありません。ターミナルに入力すると絶対パスの実行として扱われます:

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

手順 2 は任意です。アダプタを必要とする最初のレビューが自動でインストールします。そのレビューでプラグインのバージョンが複数見つかった場合は、どれが最新かを推測せずに停止します。そのときは手順 2 を自分で実行してください。

<details>
<summary>Codex の任意設定と、Codex が失敗したときの動作</summary>

**モデルと推論の深さは Codex プロファイルで指定します。** `.claude/rules/auto-loop-project.md` に名前を書きます:

```markdown
## Codex Profile

review
```

この名前は `$CODEX_HOME/<name>.config.toml` に解決されます —— `codex exec -p` がベースのユーザー設定に重ねる profile-v2 形式です（`codex exec --help`:「Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config」）。したがって `model_reasoning_effort = "high"` を持つ `review` プロファイルは、レビューループをその深さで推論させ、対話的な Codex セッションには影響しません。`## Codex Profile` は空のままでも構いません。その場合アダプタは `-p` を渡さず、Codex は自身の既定設定を使います。

sandbox と approval policy はディスパッチごとにアダプタ自身が固定するため、どちらもセットアップ時の判断ではありません —— 契約の全文は `skills/codex-code-review/references/codex-transport.md` にあります。

**Codex がレビューできない場合。** `codex_fail`（アダプタの `start` または `resume` の exit 1）のときだけ、コントラクトを理解するフォールバックレビューアーが同じ仕組みでゲートを引き継ぎ、ファミリーコントラクトに従ってフェイルクローズドで動作し `[REVIEWER_FALLBACK]` を記録します。アダプタが見つからない場合・設定エラー・実行が完了しない場合・`alloc` / `cleanup` の失敗では、フォールバックを起動せず、マーカーも記録せず、ゲートは開いたままです。すべての担い手が尽きると、レビューは判定の代わりに `⚠️ Need Human` を出します。

</details>

## タスクを任せる

変えたいことをそのまま伝えてください。`/goal` や開始コマンドは不要です。Claude が変更し、実際に動かして確かめ、独立したレビューを受けて指摘を直し、あなたが選んだところで止まります：

| 伝え方 | タスクの終点 |
|--------|--------------|
| （何も言わず、以前の選択もない） | チェック済みのまま作業ツリーに残す（コミットしない） |
| 「今後は終わったらコミットして」 | ローカルのタスクブランチにコミット |
| 「今後は終わったら Draft PR を開いて」 | push し、Draft PR を 1 つ開き、そのコミットの CI 合格を確認 |

「今後は」を「今回は」に変えると 1 つのタスクだけに適用されます。以前の選択や、5.6 より前に有効にした自動コミットは、変更するまで続きます。作業ツリーに元から変更がある場合は自動でコミットしません。Draft PR を選んだ場合、push が拒否されたとき（Claude Code 自身の権限設定で止められた場合など）や、CI の合格を確認できないときは、未完了として報告します。自分の変更が CI を失敗させた場合は、まず修正を試み、同じ PR に push し直します。push するのは Draft PR を選んだときだけです。変更とコミット履歴をリモートに送り、CI の費用や通知を発生させることがあります。保護ブランチへの push、強制 push、マージ、リリース、デプロイは行いません。これらには別途あなたの承認が必要です。「push しないで」「見るだけ」はすぐに効き、現在の設定の確認や取り消しもいつでもできます。

## 使用に適したケース

| 適している | 不向き |
|-----------|--------|
| Claude Code を使う個人・小規模チームのプロジェクト | Claude Code を全く使わないチーム |
| 自動レビューゲートが必要なプロジェクト | CI のないワンオフスクリプト |
| Codex CLI / Cursor / Windsurf ユーザー（skills サブセット） | カスタム LLM プロバイダーが必要なプロジェクト |
| 品質ゲートでリグレッションを防ぐリポジトリ | テストインフラがないリポジトリ |

### プラグインなしとの比較

**3 つの小さな作業をそれぞれ 1 文で頼んだところ、Claude はプラグインの有無にかかわらずすべて正しく仕上げました。未リリースの 5.6 候補版（`55adeea`）は返信を一度も必要とせず、再実行できるページテストを毎回残しましたが、時間はプラグインなしの 2 倍を少し超えました。**

既存サイトに 3 種類のページ機能を追加する作業を、各構成で 2 回ずつ実行しました。1 行につき 6 件、合計 36 件です。Claude Opus 5.6 を使用し、2026-12-27 に完了しました。

| 構成 | すべてのチェックに合格 | ユーザーに必要だった返信 | 再実行できるページテスト | 1 件あたりの所要時間（分） | Fable 5.2 による使いやすさの評価／100 |
|---|---:|---:|---:|---:|---:|
| 直接依頼 · プラグインなし | 6/6 | 0 回 | 0/6 | 3.1 | 79.2 |
| 直接依頼 · 5.5.0 | 6/6 | 2 回 | 0/6 | 7.3 | 76.2 |
| 直接依頼 · 5.6 候補版 | 6/6 | 0 回 | 6/6 | 6.7 | 80.8 |
| PM あり · プラグインなし | 6/6 | 0 回 | 0/6 | 3.5 | 79.7 |
| PM あり · 5.5.0 | 6/6 | 0 回 | 0/6 | 7.2 | 83.7 |
| PM あり · 5.6 候補版 | 6/6 | 0 回 | 6/6 | 7.6 | 78.7 |

ユーザー役はスクリプトです。2 回の返信はどちらも、作業の完了後に 5.5.0 が表示したコミットメニューへの回答でした。「使いやすさの評価」は、ページについての 1 つのモデルの意見です。

- **インストールする価値は？** 自分で確認する小さな作業なら、今回はなしで十分でした。ほかの人がコードを保守するなら検討してください。プラグインありの全件が独立レビューを受け、候補版は 12 件すべてに再実行できるページテストを残しました。正しく作れる機能が増えるとは示されていません。
- **手間は減る？** 今回は示されていません。コミットメニューはなくなりましたが、候補版の 12 件中 11 件は最後に任意の提案を添えていました。途中のメッセージは 124 件で、5.5.0 は 114 件、プラグインなしは 31 件です。
- **使いやすくなった？PM は役立った？** 良い面と悪い面がありました。Fable 5.2 による使いやすさの評価では、直接依頼なら候補版が 5.5.0 より高く、PM ありでは低くなりました。PM がいても、合格したチェックは増えていません。
- **先に質問すべきなのは？** 答えをユーザーしか知らないときです。別の作業では、店のシステムが受け付けるファイル形式を伝えていませんでした。直接依頼の 3 構成はどれも先に質問し、一度で正しく仕上げました。PM ありでは、プラグインなしと 5.5.0 が推測で作り、最初のファイルを取り込めませんでした。この候補版は質問しましたが、以前の 5.6 候補版は推測で失敗しています。各 1 回の実行です。こうした情報は依頼文に書いてください。

今回の PM は、テスト用マシンで調整役を務めた Codex で、公開されている [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) ではありません。似た分担を試すなら、このスキルをおすすめします。1 つの Codex 会話で、複数の Claude Code セッションの目標と受け入れを管理します。任意のツールで、今回は測定していません。対象プロジェクトごとに本プラグインの完全なインストールが必要なため、プラグインなしの 2 行を再現するものではありません（[説明](#オプションcodex-dev-team)）。

実際の人の所要時間は測定しておらず、本物の GitHub への push や CI も試していません。各作業 2 回の実行なので、同じ結果も保証できません。[全件の結果、不合格の候補版、方法、制約](docs/benchmark-v5-6.md)（英語）。

<details>
<summary>以前の比較：5.5.0、5.4.0、プラグインなし</summary>

**1 つ前の、1 文での依頼**：同じ 3 つの作業を別に 24 件実行し、5.5.0 とプラグインなしを比べました。全件が日常操作と境界ケースのチェックに合格し、平均は 99.2～100 点でした。テストが境界ケースをどれだけ扱っているかについて、Fable 5.2 の評価は 10 点満点でプラグインありが 8.0、なしが 7.0、なし + PM が 6.3 です。使いやすさの評価はプラグインありの方が低くなりました。時間は 1 件あたり約 7.3 分、なしは約 3.6 分です。上の表には含みません。[詳しい結果](docs/benchmark-one-line.md)（英語）。

**詳しい仕様での 2 回**：これらは作業も採点方法も異なるため、上の表と点数を直接比べることはできません。

3 つのタスクを各構成 1 回ずつ、Claude Opus 5.6 と非常に詳しい仕様で実行しました。比較は 2026-12-27 に完了し、18 件の成果物のうち 6 件は前回のものです。「PM 形式の依頼」では、リスク、進捗報告、証拠、該当するレビュー手順も求めました。

| 依頼方法 | 構成 | 品質／100 | 追加の境界値チェック | 残したページテスト | そのまま納品可能 | 開発時間の合計 |
|---|---|---:|---:|---:|---:|---:|
| 直接依頼 | プラグインなし | 97.29 | 16/18 | 0/3 | 3/3 | 1,785 秒 |
| 直接依頼 | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449 秒 |
| 直接依頼 | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267 秒 |
| PM 形式の依頼 | プラグインなし | 96.95 | 16/18 | 0/3 | 3/3 | 2,615 秒 |
| PM 形式の依頼 | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338 秒 |
| PM 形式の依頼 | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836 秒 |

\* うち 1 件は最初の受け入れで完全には採点できませんでした。この平均には、18 件すべてに行ったより厳しい再検証の結果を使っています。再検証では、この 1 件の Chrome テスト 2 件がスキップされました。品質スコアは完成品の実行速度とメモリ使用量を含みます。それらを除くと、6 構成とも約 99.49 です。ページテストの列は、プロジェクトに残したテストを数えています。再検証では、PM 形式の 5.4.0 でも Chrome テスト 13 件がスキップされました。

- **プラグインなしで十分なのは？** 仕様が明確で、結果を自分で確認し、見落としがあっても簡単に直せる場合です。通常の機能の仕上がりはほぼ同じで、時間は短く済みました。
- **レビューに費用をかける価値があるのは？** 珍しいが正しい入力が重要な場合や、ほかの人がコードを保守する場合です。プラグインありの構成は追加の境界値チェックをすべて通過し、なしの 2 構成はそれぞれ 2 件を落としました。5.5.0 の開発時間は約 1.8 倍でした。
- **自分で PM をすれば、差はもう小さい？** 今回、詳しい仕様から作った通常の機能は近い仕上がりでした。しかし同じ PM 形式の依頼でも、境界値チェックと残したページテストには差があり、差は注意力だけだとは言えません。人間の PM との比較も、注意力の測定も行っていません。プラグインがリマインドや追跡の一部を引き受ける可能性はありますが、どれだけ節約できるかは分かりません。
- **悪くなった点は？** 直接依頼の 5.5.0 は、モデルによる別のブラインド評価で最下位でした。100 点満点で 78.7、プラグインなしは 82.3、5.4.0 は 83.3 です。たとえばあるタスクでは、長い車名があると狭い画面でページ全体が横にスクロールしました。5.4.0 は 1 つのタスクを、コードレビューが通らないまま納品しました。

[この回の詳しい結果](docs/benchmark-v5-5.md)（英語）· [最初の回、5.4.0 のみ](docs/benchmark-v5.md)（英語。両構成とも PM が作業を割り当て）。

</details>

## なぜ v5 なのか

**推奨モデル：Claude Opus 5.5 以降。**

作業は Claude、チェックは Codex、元に戻せない操作はあなたが決めます：

| 担当 | 役割 |
|---|---|
| **Claude** | 作業を計画してまとめ、レビューの時期と深さを決めます。状況に応じて既定のルールから外れることもあり、重要な場合は説明します |
| **Codex** | 独立してレビューします。自分でプロジェクトを読み、Claude の結論は渡されません |
| **プラグイン** | 今のファイルの内容に対して残っているチェックを追跡し、プロジェクト設定では緩められない短いルール一覧を守ります。任意で使える git フックが 2 つあり、commit と push のときに確認します。`commit-msg` は `/codex-setup init` でインストールし、`pre-push` は別途有効にします |
| **あなた** | push、commit、merge。あなたが設定した目標やポリシー、選んだタスクの終点で commit や通常の push を事前に許可している場合を除き、毎回承認します。作業を止めてあなたに委ねると定められた場面も含みます |

緩められないこれらのルールを **Anchor** と呼びます。対象はセキュリティ、機密情報、データ整合性、破壊的な git 操作、必須のチェックです。一覧は `rules/discretion.md` にあり、項目を削除するとテストが失敗します。

起動時に読み込む内容は、すべてあなたのタスクと Claude の注意を奪い合います。そのため起動時に読み込むのは小さな中核ルールだけです。詳細な手順は **contract** と呼び、該当する状況になったときに読みます。

<details>
<summary>何を、いつ読み込むか</summary>

| 読み込み経路 | 読み込まれるもの | タイミング |
|--------------|------------------|------------|
| **起動時の中核** | `CLAUDE.md` と、`paths:` frontmatter を持たない 9 つのプラグインルール、さらにパス指定のない `*-project.md` オーバーライド | 毎セッションの起動時 |
| **パス指定ルール** | `testing.md`、`docs-writing.md`、`docs-numbering.md`、`override-contract.md`、`testing-project.md` | Claude が一致するファイルを読む・編集するとき |
| **Contract** | `skills/*/references/` 配下の詳細な手順：レビューループ、スコープ、push の承認、テスト、ドキュメント | 状況が認識され、その contract が読み込まれたとき。`CLAUDE.md` の § Contract Triggers 表が 9 つの状況をそれぞれの contract に対応づけます |

- **読み込みに失敗すると、その contract が管轄する操作は停止します。** 記憶に頼って続行することはありません。contract はプラグインと一緒に配布されるため、プラグインのないプロジェクトにルールだけをコピーしても読むものがありません。
- **パスの一致は自動ですが、contract はそうではありません。** トリガー表、常駐ルール内の参照、作業を実行する skill、あるいはリマインダーの事実に含まれる参考情報の `procedure_hint` を経由して読み込まれます。
- **起動時の中核には上限があります。** `test/rules/residency-budget.test.js` は、新規インストールをプロジェクト値で描画したときのプラグイン管理テキストを 50,000 文字・600 行以内に保ちます。これは読む量の上限であり、モデルがどれだけ従うかを測定したものではありません。

</details>

### 5.5 の新機能：通常の作業で読むルールを削減

元に戻せる低リスクの選択は、確認も逸脱記録もなしに Claude が決めます。重要な逸脱は引き続き説明します。長い contract は該当するときだけ読みます。通常の経路で読むと定められた指示テキスト（文字数）：

| 通常の経路、初回ラウンド | 5.4.0 | 5.5.0 | 変化 |
|---|---:|---:|---:|
| `/codex-review-fast`：スコープ外・スコープ不明・延期の項目なし | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`：分割や例外の判断なし | 83,931 | 75,124 | −10.5% |

これは読むテキストの量であり、速度や品質を示すものではありません。

## アップグレード

**以前の 5.x からのアップグレード**：プラグインを更新し、`/install-rules --all` を実行します。編集していないルールは更新され、自分だけが編集したルールは保持され、両方で変更されたルールは確認を求められます。`*-project.md` が書き換えられることはありません。詳細は [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves)（英語）にあります。

**プロジェクトの `.claude/scripts/` や `.claude/hooks/` にスクリプトやフックのコピーがある場合**、`/install-rules` では更新されません。まずプレビューし（何も書き込みません）、バックアップしてから、置き換えると決めたものだけを上書きします：

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**実際に実行する前に**：`--force` は内容が異なるスクリプトをそのまま置き換え、あなたの変更は統合しません。付けても付けなくても、どちらのインストーラも廃止済みファイルを整理し、設定ファイルからその登録を外します。編集したフックでも同じです。

**タスクに自動でコミットさせたい場合だけ**：コミットには、プロジェクト内に 4 つのスクリプトが必要です。通常の置き場所は `.claude/scripts/` です。5.6 の完全な `/project-setup` なら一緒に入ります。以前にセットアップした場合やプラグインだけを入れた場合など、足りないものがあれば、まず `/install-scripts --skill smart-commit --dry-run` でプレビューし、次に `--dry-run` を外して実行します。内容が異なるスクリプトは残され、一覧に表示されます。まとめて `--force` を付けず 1 つずつ対処し、結果を単独でコミットしてください。Git hook はインストールされません。終わった作業をコミットせずに残すなら、この手順は不要です。

<details>
<summary>手順の全体：プレビュー、バックアップ、上書き、確認</summary>

**プロジェクト内のスクリプトと hook**：`/project-setup`、`/install-scripts`、`/install-hooks` は `.claude/scripts/` と `.claude/hooks/` にコピーを置き、多くの skill はこのスクリプトのコピーを優先して使います。タスクの引き渡しとレビューの記録には、プラグイン本体のスクリプトを使います。`/install-rules` はこれらを更新せず、`/install-scripts --all` も内容が異なるファイルをスキップします。コピーがある場合：

1. **プレビューする。** `/install-scripts --all --dry-run` の対象はコアスクリプトだけです。skill のスクリプトを個別に入れていた場合は、skill ごとに `/install-scripts --skill <name> --dry-run` も実行します。フックは `/install-hooks --all --dry-run` です。プレビューでは何も書き込まれません。
2. **バックアップする。** `.claude/scripts/`、`.claude/hooks/`、`.claude/settings.json`、`.claude/settings.local.json` を、リポジトリの外の非公開の場所にコピーします。コミットだけに頼らないでください。`.claude/settings.local.json` は個人設定でバージョン管理に入れるものではなく、無視対象のファイルもコミットには含まれません。
3. **置き換えると決めたものだけ上書きする。** `--force` は内容が異なるスクリプトをそのまま置き換え、あなたの変更は統合しません。1 つだけなら `/install-scripts <script> --force`、コアスクリプトすべてなら `/install-scripts --all --force`、skill のスクリプトなら `/install-scripts --skill <name> --force` を使います。`/install-hooks --all` は、内容が異なるフックを 1 つずつ確認します。
4. **確認する。** もう一度プレビューします。異なると表示されるのは、残すと決めたファイルだけのはずです。`node .claude/scripts/review-state.js delivery --format=json` は手早い追加確認になりますが、分かるのはこのスクリプト 1 つが 5.6 の `delivery` コマンドに対応していることだけです。

どちらのインストーラも、実際に実行すると、`--force` の有無にかかわらず、最初に決まった一覧にある廃止済みファイルを整理します。設定ファイルからそれらの登録を外し、これは編集したフックでも同じです。古い `STOP_GUARD_MODE` 設定も削除します。廃止済みのスクリプトやフックを削除するのは、インストール記録で未変更と確認できた場合だけで、それ以外のファイルは残します。インストール記録がある場合は、古いフックが作った状態ファイルも削除します。一覧にない古いファイルは探しません。

</details>

**あなたの `.claude/CLAUDE.md`**：インストーラが更新するのはルールの参照だけです。残りはプラグインの `CLAUDE.template.md` と見比べてください。まず § Contract Triggers と Development Rules のルール 4 を確認します。どちらも以降の 5.x で変わっており、古いルール 4 のままでは、Draft PR の選択がプロジェクト自身の指示と矛盾します。

<a id="なぜ-v4-なのか"></a><a id="44-の新機能"></a>

### 旧バージョンと履歴

**4.x 以前からのアップグレード、または `.claude/CLAUDE.md` に § Contract Triggers がない場合**：`/install-rules --all` だけでは不十分です。この表は追加されません。プラグインの `CLAUDE.template.md` にある § Contract Triggers もコピーしてください。ないままだと、Claude が詳細な手順を読み落とすことがあります。[手順の全体](docs/archive/v4.md#4x-以前からのアップグレード)を参照してください。v4 の履歴（4.4 の変更点を含む）は[アーカイブ](docs/archive/v4.md#なぜ-v4-なのか)にあります。

## 仕組み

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

すべては 1 つのルール — **terminal completion invariant** — を中心に回ります：ある変更の作業は、その変更クラスが要求するすべてのゲートが*そのクラスの最後の編集の後に*パスして初めて完了と宣言できます。コード編集には独立したレビュー——既定では Codex、Codex が利用できないときは検証済みのコントラクト対応フォールバックレビュアー——とその後の `/precommit` が、`.md` ドキュメントには `/codex-review-doc` が必要です。いつ実行するか、編集をどうバッチするか、どれだけ深くレビューするかはモデルの判断です — invariant が制約するのは最終状態であって、手順の振り付けではありません。

フックは**命令ではなくファクト**を報告します：リマインダーと `[AUTO_LOOP_STATE]` のファクト行（変更クラス、プレーンごとの verdict 状態）を出力し、判断はモデルが持ちます。何が blocking かは tier が決めます（`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2）。その閾値を下回る findings は記録され、追加のラウンドを開かずにループは先へ進みます。レビューを重ねても finding が閉じなくなると、ループは自己診断と 1 回の限定的な調整を行います。定められた場合はあなたに判断を委ねます。[ティア別レビュー](#機能スポットライトティア別レビュー)を参照してください。

強制モードは存在しません：レビュー層のフックはすべて exit 0 で終了するリマインダーです。verdict を確立するのはレビュアーのレポートです。コードと文書の verdict は、モデルがプラグイン本体の `review-state.js note <plane> <pass|fail>` で記録します。`/precommit` の結果は `/precommit` 自身が記録します。リマインダーが消えるのは、現在のファイル内容に対して `pass` を記録したときだけです。`fail` を記録しても残り、その後に編集すると再び表示されます。note されなかった verdict も有効なままで、リマインダーが鳴り続けるだけです。リマインダーを黙らせる正直な方法は、ゲートを実行して結果を note することです。レビュー層の外のガードは効力を保ちます：pre-edit-guard は機密パスへの編集を引き続きブロックし（`jq` がある場合。無いとガードは作動しない）、インストール済みの git レベルのガードはハードなままです（commit-msg-guard は `/codex-setup init` でインストール、pre-push-gate はオプトイン）。

2 人目のレビューアーは `/codex-review-branch --dual` から利用でき、デフォルトでは無効です。フックと依存関係の詳細は [docs/hooks.md](docs/hooks.md) を参照してください。

<details>
<summary>詳細：レビューループ シーケンス図</summary>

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
        alt R-a しきい値（リプライ 3 回；override 2–6）または R-b コンテキスト超過
            C->>X: 新しいスレッドで新規の初回ディスパッチ（凍結ベースラインを同送）
            X-->>C: 新規レポート
            C->>C: 旧 findings を新レポートに突き合わせゲートを再導出
            C->>C: [THREAD_ROTATED] を記録（old → new threadId）
        else しきい値未満
            C->>X: codex exec resume <threadId>
            X-->>C: 再検証
        end
        Note over C,X: ローテーションは凍結スコープベースラインを保持；ストール連続数とラウンド上限はリセットされない
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## ワークフロートラック

| ワークフロー | コマンド | ゲート | 状態 |
|-------------|----------|------|-------------|
| 機能開発 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | digest 束縛のリマインダー（note された verdict） |
| バグ修正 | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | digest 束縛のリマインダー（note された verdict） |
| Auto-Loop | コード編集 → `/codex-review-fast` → `/precommit` | ✅/⛔ | digest 束縛のリマインダー（note された verdict） |
| ドキュメントレビュー | `.md` 編集 → `/codex-review-doc` | ✅/⛔ | digest 束縛のリマインダー（note された verdict） |
| プランニング | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| オンボーディング | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>ビジュアル：ワークフロー フローチャート</summary>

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

## クックブック

どのスキルをどの順番で組み合わせるかを示す、実践的なシナリオ集です。

| シナリオ | フロー | ドキュメント |
|----------|--------|------------|
| リポジトリ初日 | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| 新機能の実装 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| PR レビューコメントの対応 | `/load-pr-review` → 修正 → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| マージ前のセキュリティチェック | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **注目コンボ：** 方向性の検証 | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **注目コンボ：** 敵対的設計 | `/codex-brainstorm`（敵対的ディベート）→ `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[全 10 シナリオを見る →](docs/cookbook/)

## 機能スポットライト：ティア別レビュー

レビューアーはデフォルトで Codex 1 人だけです。**tier** が、その変更にどれだけの厳格さを与えるか、そして findings がどれだけ重ければループを再開するかを決めます：

| Tier | 対象 | Blocking | ラウンド上限 |
|------|------|----------|-------------|
| `fast` | ドキュメント、設定、低リスクな小変更 | P0 | 6 |
| `standard` **（デフォルト）** | 通常の機能開発とバグ修正 | P0、P1 | 15 |
| `thorough` | セキュリティ、データ整合性、リリース、公開 API | P0、P1、P2 | 30 |

設定された tier は天井ではなくベースラインです — 変更がそれを正当化するなら、モデルはエスカレーションします。セキュリティまたはデータ整合性の変更は、何が設定されていようと常に `thorough` でレビューされます。

**80 点で合格です。** tier の blocking 閾値を下回る findings はレビューレポートに残り、ループはそのまま `/precommit` へ進みます — 修正パスも追加のレビューラウンドも必須ではありません。対応する価値のある小さな指摘を直すかどうかはモデルが判断し、編集すれば通常どおり再レビューします。これらは次に `/codex-review-branch` で深くレビューする際に拾われます。

上のラウンド上限は意図的に緩く設定されています。**上限は収束しているループと空転しているループを区別できない**からです — どちらも同じ数字で止まります。区別できるのは証拠です：finding を 1 つも閉じられないレビューラウンドが 3 回続くこと — 未解決のものをモデルが示し、`review-state.js loop` が数え、通常は上限到達よりはるかに早く現れます — が下記の診断を起動します。上限は暴走用のバックストップとして残されています。

ラウンド上限は既定値で、プロジェクトの `## Max Rounds`（3〜50）で変更できます。ストールのたび、ラウンド 10 の一度きりのチェックポイント、最初の上限到達のときに、モデルは原因を診断して限定的な調整を 1 回行います。**次の場合はあなたに判断を委ねます**：同じ変更で 4 回目のストールまたは 2 回目の上限到達、セキュリティやデータ整合性の変更が上記のいずれかに達したとき、原因がアーキテクチャまたは曖昧な要件にあるとき。アーキテクチャレベルの変更、機能の削除、あなたからの停止要求は、いつでもあなたに委ねます。詳細は [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md) にあります。

2 人目のレビューアーは `/codex-review-branch --dual` から利用でき、**フラグを渡さない限り無効**です — 2 つ目のレビューを並列で実行するため、トークンの使用量は増えます。時間が延びるかどうかは、遅い方のレビューアーと結果の統合にかかる時間しだいです。リリースやセキュリティレビューには見合いますが、通常の修正にはたいてい不要です。`--dual` 使用時、findings は重要度正規化、重複排除（ファイル + issue キー、±5 行許容）、ソース帰属が行われます。

ゲート：`✅ Ready` または `⛔ Blocked` — モデルが行動の根拠にする動作レイヤーのシグナルであり、verdict はリマインダー状態へ note されます。

## 同梱内容

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| カテゴリ | 数 | 例 |
|----------|-----|-----|
| スキル | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| エージェント | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| フック | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| ルール | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| スクリプト | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### 極小の Context 使用量

新規インストールをプロジェクト値で描画した場合、プラグイン管理の起動時の中核は 5.5.0 で **49,922 文字／591 行** と計測され、`test/rules/residency-budget.test.js` が 50,000／600 以下に保ちます。何が含まれるかは [なぜ v5 なのか](#なぜ-v5-なのか) を参照してください。パス指定ルール、contract、スキル本体、エージェントは使われたときにだけ読み込まれます。

自分のプロジェクト（あなたの `CLAUDE.md`、オーバーライド、プラグインの占める分の合計）を計測するには `/claude-health --scope budget` を実行してください。Claude Code の起動時の計上方法（2.1.281 で計測）を文字数で再現します。比較する上限はモデルに依存する推定値であり、実際のトークン数ではありません。

## スキルリファレンス

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | 使用場面 |
|-------|----------|
| `/project-setup` | プロジェクトの初回設定 |
| `/bug-fix` | バグ修正・Issue 解決 |
| `/feature-dev` | 機能のエンドツーエンド実装 |
| `/smart-commit` | スマートグループ化でコミット |
| `/push-ci` | プッシュ + CI モニタリング |
| `/create-pr` | GitHub PR を作成 |
| `/codex-review-fast` | クイックコードレビュー（diff のみ） |
| `/codex-review-doc` | ドキュメント変更のレビュー |
| `/codex-security` | OWASP Top 10 セキュリティ監査 |
| `/verify` | フル検証チェーンの実行 |
| `/precommit` | precommit 品質ゲート（lint + build + test） |
| `/precommit-fast` | 高速 precommit（lint + test、build なし） |
| `/codex-brainstorm` | 対立型ブレスト（新たな反論が出なくなるか、ラウンド上限に達するまで討論） |
| `/tech-spec` | 技術仕様書の作成 |
| `/pr-review` | マージ前の PR セルフレビュー |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>全 103 public skills</summary>

### 開発 (37)

| Skill | Description |
|-------|-------------|
| `/agentctl-setup` | オプションの agentctl mod をインストール・設定（タスク範囲、実行前の拒否、古くなる証拠、モデル不要の引き継ぎ）。 |
| `/ask` | コンテキスト認識型 Q&A。自動的にコンテキスト情報を収集します。 |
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
| `/epic-merge` | スタックされた PR チェーンをエピックブランチへ順次スカッシュマージします。 |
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

### レビュー (Codex exec) (15)

| Skill | Description | ループサポート |
|-------|-------------|--------------|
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

### 検証 (13)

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

### 計画 (17)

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

### ドキュメント＆ツール (21)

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

## ルール & フック

16 ルール + 7 フック。ルールは tier 付きの契約です：プラグイン管理の 13 のルールファイルのうち、`discretion.md` が残り 12 のすべての指示を Anchor / Default / Guidance のいずれかちょうど 1 つに解決し、ユーザー所有の 3 つのオーバーライドファイルは親ルールの下で Anchor-first に解決されます。プラグインルールのうち 9 つは起動時に、4 つは一致するファイルを読んだときに読み込まれます。詳細な手順は必要なときに読む contract にあります（[なぜ v5 なのか](#なぜ-v5-なのか)、[docs/rules.md](docs/rules.md)）。フック構成は 4 本の advisory リマインダーフックに、自動フォーマッタ 1 本とブロックするガード 2 本を加えたものです。リマインダーの役割はフックごとに異なります：Stop と post-compact フックは digest 束縛の状態（`review-state.js`）から未完了ゲートのリマインダーを描画し、prompt フックは `[AUTO_LOOP_STATE]` の事実行を、post-skill フックは固定のゲート順序行を出力し、post-compact フックはさらに git ベースラインを再注入します。レビュー層は何もブロックしません — pre-edit-guard は機密パスへの編集を引き続きブロックし（セキュリティガード、`jq` 必須 — 無いと作動しない）、pre-bash-codex-launch-guard は進捗をタスクパネルから逸らす Codex dispatch の起動をブロックし、ハードなゲートは git レベルにあります（commit-msg-guard は `/codex-setup init` でインストール、pre-push-gate はオプトイン）。

**プラグインが実行するもの・接続する先。** レビュー系スキルは [Codex CLI](https://github.com/openai/codex) を呼び出し、あなた自身の Codex 設定のもとで、各レビュープロンプトと、Codex が読み取り専用 sandbox で読んだリポジトリのファイルを OpenAI に送信します。Git・CI 系スキルは `gh` を呼び出し、pull request、CI run、`gh stack` 拡張のために GitHub に接続します。push が実行されるのは、あなたが毎回承認した後、あなたが設定した goal に Goal publish が適用される場合、またはタスクの終点として Draft PR を選んだ場合（Task publish）だけです。`/deep-research` などのリサーチ系スキルは Web ページを取得します。Hooks はプラグイン同梱の shell / Node スクリプトをローカルで実行するだけで、post-edit フォーマッタが `prettier` を実行するのは、プロジェクトの `node_modules/.bin` にある場合か、プロジェクトに Prettier の設定ファイルがあり `PATH` 上に `prettier` がある場合だけです。ダウンロードを行う hook はありません。

**利用上限時の wrap-up。** Claude のサブスクリプションがタスク途中で利用上限に達すると、最近の Claude Code は区切りのよいところまで作業を終えるための小さな枠を Claude に与えることがあります。変更をきれいな状態で止める助けにはなりますが、ゲートを閉じるものではありません。未完了のレビューや `/precommit` は残ったままで、この枠の間は Stop hook のリマインダーが表示されないことがあります。作業完了とみなす前に `review-state.js check` か次の `[AUTO_LOOP_STATE]` 行を確認してください。これはホスト側の挙動で、ここでは文書化のみ行い、このリポジトリではテストしていません。

> **カスタマイズ**：`auto-loop-project.md` を編集してプロジェクトの auto-loop 動作をオーバーライドできます。プラグイン更新と競合しません — [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md) 参照。

ルール、フック、環境変数の完全なリファレンスは [docs/rules.md](docs/rules.md) と [docs/hooks.md](docs/hooks.md) をご覧ください。

## カスタマイズ

`/project-setup` ですべてのプレースホルダーを自動検出・設定するか、`.claude/CLAUDE.md` を直接編集してください：

| プレースホルダー | 説明 | 例 |
|------------------|------|----|
| `{PROJECT_NAME}` | プロジェクト名 | my-app |
| `{FRAMEWORK}` | フレームワーク | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | メイン設定ファイル | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | ブートストラップエントリ | bootstrap.js, main.ts |
| `{DATABASE}` | データベース | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | テストコマンド | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Lint 自動修正 | yarn lint:fix |
| `{BUILD_COMMAND}` | ビルドコマンド | yarn build |
| `{TYPECHECK_COMMAND}` | 型チェック | yarn typecheck |

オーバーライドは **Anchor-first** で解決されます：ユーザー所有のオーバーライドファイル（`auto-loop-project.md`、`testing-project.md`、`git-workflow-project.md`）がカスタマイズできるのは Default tier と Guidance tier の動作のみです — どのプロジェクトオーバーライドも Anchor Register のエントリをダウングレードできず、その試みは黙って受け入れられるのではなく競合として報告されます。

## ショーケース：マルチエージェントリサーチ

`/deep-research` を実行すると、2-3 の並列リサーチエージェントが Web ソース、コードベース、コミュニティ知識を横断して調査します — claim registry による統合と条件付き敵対的ディベートを備えています。

| 特徴 | 内容 |
|------|------|
| エージェント | 2-3 並列（web + code + community） |
| 統合 | Claim registry による合意検出 |
| 検証 | 条件付き /codex-brainstorm ディベート |
| スコアリング | 4 シグナル完全性モデル |

[詳細ドキュメント](docs/features/deep-research/)

## オプション：Agent Control Plane（`agentctl`）

タスクを Claude に任せて席を外し、戻ってきたときに知りたい 3 つの問い — `agentctl` は、それらに 1 つの Claude Code session の中で答えます。これは独立したオプトインの plugin（`mods/agentctl/`）です：**sd0x-dev-flow をインストールしても、これがインストールされることはありません**。`/agentctl-setup` を実行してインストールし、次にやりたいことを入力します — `/agentctl ログインのテストを追加` — プロンプト欄に入ったリクエストで Enter を押すと、Claude がスコープの下書きを作成し、Tab + Enter で承認できます。`/feature-dev`、`/bug-fix`、`/refactor` も各 task について同じ下書きを提案します。

| 問い | 何をするか |
|---|---|
| スコープ内に収まったか？ | Claude が ticket からスコープ（編集パス、チェック、受け入れ条件）の下書きを作り、mod がそれをプレビューして、**あなた**が `/agentctl accept` と入力したときだけ束縛します。直接の `git push`、`gh pr merge`、production への書き込みは、task がなくても**実行前に拒否**されます。承認済みディレクトリ外の編集も同様です。mod が分類できないものは Claude Code 自身の権限プロンプトまたは auto mode に回されます — それが読むのは各 tool call であり、スクリプトの内部で何が実行されるかではありません |
| 「テスト通過」は本当か？ | テスト実行は、実行時の tree の Git フィンガープリントとともに記録されます。その後 tracked または untracked のファイルが変わると、30 秒以内に「通過」ではなく**古い（stale）**と表示されます。ignore されたファイル、submodule の内容、環境変数はフィンガープリントの対象外です |
| 今どこまで進んだか、介入すべきか？ | prompt の上に 1 行の band、詳細は `/agentctl`、`/agentctl handoff` はモデル呼び出しなしで記録から hand-over を作成します |

![Claude Code session 内の agentctl：実行前に拒否された git push、編集後に古くなったテスト通過、prompt の上の band](docs/assets/agentctl-preview.svg)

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

| コスト | いつ | サイズ |
|---|---|---|
| `/agentctl-setup` の一覧表示 | 毎 session（名前 + 説明のみ） | ≈ 60 tokens |
| `/agentctl-setup` の本文 | あなたか Claude が呼び出したときだけ。そのターンは **Sonnet**（`model: sonnet`）で動作します | ≈ 2.2k tokens |
| `/feature-dev`、`/bug-fix`、`/refactor` 内 | オプションのセクションと、task ごとに 1 行の `status` | ≈ 180 tokens。起草用リファレンス（≈ 850）と proposal のプレビューは、mod がインストール済みで、あなたが承諾したときだけ |
| 拒否 | 拒否された呼び出しごとに、tool result として | ≈ 25 tokens |
| `/agentctl …` の応答 | 実行したときだけ — Claude がコマンドの出力を読みます | 通常 ≈ 200–400 tokens。hand-over の上限は 16,384 文字（UTF-16 code units）で、token 数は言語によって変わります |
| mod 自体 | モデルを呼び出しません。band、proposal のプレビュー、再オープン時の hand-over は Claude に送られません | 0 |

これは制御と表示のための仕組みであり、**セキュリティ境界ではありません** — production は引き続きあなたの認証情報で守られます。設計とテスト：[docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md)。

## オプション：Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) は、1 つの Codex の会話から複数の Claude Code セッションを管理するための、別の公開 Codex skill です。Codex では `$codex-dev-team` で呼び出します。Codex は目標とスコープを管理し、利用シナリオに基づいて受け入れを確認します。Claude は進め方を自分で選び、このプラグインで実装・テスト・レビューを行います。

これはオプションで、sd0x-dev-flow をインストールしても一緒には入りません。使う場合は、**対象プロジェクトごとにこの harness が必要です**。各プロジェクトに Claude Code プラグインをインストールし、`/project-setup` を実行してください。`npx skills add` による skill だけのインストールでは不十分です。

## この harness は何をするのか

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) とは、モデル自体を学習させるのではなく、LLM の周辺にあるすべて（tool loop、context management、hooks、state machine、safety layer）を工学的に構築する分野です。Mitchell Hashimoto が 2026 年 2 月にこの用語を提唱し、[Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) と [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) が論考を発表、[arXiv 2603.05344](https://arxiv.org/html/2603.05344v1) が形式化しています。

sd0x-dev-flow は reference implementation です。以下の各行は、harness の典型的なサブ問題を実際に読める具体的なコードに対応づけています:

| # | Harness のサブ問題 | sd0x-dev-flow の実装 | コード証拠 |
|---|---------------------|------------------------------|---------------|
| 1 | **Tool loop control** | Terminal completion invariant — 変更クラスが要求するすべてのゲートが最後の編集の後にパスしていなければならない。いつ・どのように実行するかはモデルが選ぶ | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest-bound reminder state** | コードと文書の verdict はモデルが（`review-state.js note <plane> <pass\|fail>`）、precommit の結果は runner が note し、いずれもツリーの digest に束縛される — 編集すると digest が変わるため、そのプレーンのリマインダーが再オープンする。ゲート sentinel（`✅ Ready` / `## Overall: ✅ PASS`）は動作レイヤーのシグナルのまま | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md) (§ Gate Sentinels, § Enforcement) |
| 3 | **Context recovery across compaction** | SessionStart(compact) 後に git ベースライン（ブランチ + 未コミットファイル）と未完了ゲートのリマインダーを再注入 | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptors** | 5 種類の hook event を 7 本のスクリプトへディスパッチ — 4 本の advisory リマインダーフック、1 本の自動フォーマッタ、2 本のブロックするガード（機密パスの編集、起動方法を誤った Codex dispatch）（SessionStart は追加で `scripts/namespace-hint.sh` を実行）: PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/) (7 scripts) + [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **ツール権限の事前承認** | Skill frontmatter の `allowed-tools` は確認なしで使えるツールを列挙するもので、他のツールを禁止しません — 例: `/ask` は Edit/Write を事前承認していない | 103 個の公開 skill のうち 95 個が `allowed-tools` を宣言 |
| 6 | **Defense-in-depth safety** | インストール済みの git レベルのガードはハードなまま — commit-msg-guard は `/codex-setup init` でインストールした環境で有効になり（Claude プラグインと `/project-setup` ではインストールされません）、`/dev/tty` 経由の pre-push-gate はオプトインした場合に有効です。編集時の pre-edit-guard は機密パスへの編集を引き続きブロックし（セキュリティガードであり、ワークフロー強制ではない — `jq` が必要で、jq が無いとガードは作動しない）、Stop hook はリマインドする — 不可逆な操作をゲートする層は牙を残し、レビュー層は設計として advisory になった | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator split** | Codex が Claude の書いたコードをレビュー。リポジトリを自力で調査し、結論を渡されて追認することはない | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md) (Review Dispatch) |
| 8 | **Incremental progress tracking** | 証拠にもとづくストール規律：finding を 1 つも閉じないレビューラウンドが 3 回続くと — 未解決のものをモデルが示し、`review-state.js loop` が数えます — 構造化されたストール分類と 1 回の限定的な調整を起動します。Tier ごとのラウンド予算（デフォルト 6 / 15 / 30、3〜50 でオーバーライド可）は暴走用のバックストップに退き、初回の上限到達でも同じ診断を行い、列挙された human exit を備える | [`rules/auto-loop.md`](rules/auto-loop.md) (§ Stall Detection and Diagnosis; 詳細は `skills/codex-code-review/references/loop-diagnostics.md`) |
| 9 | **Human-in-the-loop safety gates** | すべての `/push-ci` push の前に `AskUserQuestion` で承認 — Goal publish または Task publish（いずれもチェック合格のもとでの、保護されていないブランチへの通常の push。前者は採用済みの `goal_publish: draft` ポリシーのもとであなたが設定した goal のため、後者は終点として Draft PR を選んだタスクのため）に該当する場合を除いて常に必要で、オプトインの `pre-push` フックが無い場合やフックが確認しない場合は、それが承認のすべてです。フックがある場合は 2 つのケースで `/dev/tty` から確認します：保護ブランチへの push と、他の人が持っている可能性のある ref を書き換える push（unshared の確認）。lease のない non-fast-forward push はそのどちらより前に拒否されます | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **Self-improvement loop** | 是正 → lesson として記録 → 3 回以上の再発で rule に昇格 | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | 実測された起動時の中核（Anchor Register、ゲート、tier、contract の索引）と、該当する状況で読み込む contract に置かれた詳細な手順。読み込みに失敗すると管轄する操作は停止します（[なぜ v5 なのか](#なぜ-v5-なのか)） | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md)（§ Contract Triggers） |

各行はそれを実装するコードにリンクしており、このリポジトリは単なるツールではなく学習対象として読めるものになっています。

## アーキテクチャ

6 つの層があり、それぞれが 1 つの関心事を所有します：

| 層 | 所有するもの |
|-------|------|
| **スキル** | オンデマンドで読み込まれる能力 — 動詞（`/feature-dev`、`/codex-review-fast`、…） |
| **モデル** | 経路：バッチ処理、タイミング、レビュー深度のエスカレーション、Default tier の逸脱 |
| **ルール** | tier 付きの契約（Anchor / Default / Guidance）：小さな中核は毎セッション読み込まれ、パス指定ルールは一致するファイルで読み込まれ、詳細な手順は必要なときに読む contract にあります（[なぜ v5 なのか](#なぜ-v5-なのか)） |
| **フック + 状態** | リマインダー + `[AUTO_LOOP_STATE]` のファクト、digest に束縛された verdict の note、compaction をまたぐ復帰 |
| **Codex** | 独立レビュー — リポジトリを自力で調査し、結論を渡されることはない |
| **スクリプト + エージェント** | 決定論的チェック（precommit、ガード）と隔離されたサブエージェント |

高度なアーキテクチャの詳細（agentic control stack、context アーキテクチャ、制御ループの失敗モード、サンドボックスルール）は [docs/architecture.md](docs/architecture.md) を参照してください。source of truth は引き続き `rules/auto-loop.md` と `rules/discretion.md` です。

## コントリビュート

PR を歓迎します。お願い事項：

1. 既存の命名規約に従う（kebab-case）
2. スキルに `When to Use` / `When NOT to Use` を含める
3. 危険な操作には `disable-model-invocation: true` を付与
4. 提出前に Claude Code でテスト

## ライセンス

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
