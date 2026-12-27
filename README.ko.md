# sd0x-harness

![sd0x-harness: 코드가 순환 트랙에서 구현과 독립 리뷰 사이를 돌다가 검사를 통과하면 초록색 체크 표시와 함께 나가는 그림](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

이 저장소에서 설치하는 Claude Code 플러그인의 이름은 그대로 `sd0x-dev-flow`입니다.

**언어**: [English](README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | 한국어 | [Español](README.es.md)

> Claude Code를 위한 harness 레이어.

**모델이 경로를 선택하게 하고, "완료"는 검증 가능하게 유지합니다.**

Claude는 작업을 스스로 계획하고 어떻게 할지 정합니다. 기본 리뷰어인 Codex는 이와 별개로 프로젝트를 직접 읽고 결과를 확인합니다. 마지막 수정 이후에 필요한 검사를 모두 통과해야 완료입니다:

- **코드**: Codex 리뷰를 거친 뒤 `/precommit`으로 프로젝트에 있는 lint, 빌드, 테스트를 실행합니다.
- **문서**(`.md`): Codex 문서 리뷰를 거칩니다.

다시 수정하면 그 종류의 파일에 대한 검사도 다시 해야 합니다. 어떤 검사가 남았는지는 플러그인이 Claude에게 알려 줍니다.

Claude Code에서는 스킬, 규칙, hook, 이 리뷰 흐름까지 플러그인 전체를 쓸 수 있습니다. Codex CLI와 기타 호환 에이전트에서는 스킬만 쓸 수 있습니다.

**바로 가기**: [빠른 시작](#빠른-시작) · [사용 시나리오](#사용-시나리오) · [비교 평가](#플러그인이-없을-때와의-비교) · [왜 v5인가](#왜-v5인가) · [업그레이드](#업그레이드) · [이전 버전과 기록](#이전-버전과-기록) · [작동 원리](#작동-원리) · [워크플로](#워크플로-트랙) · [스킬 레퍼런스](#스킬-레퍼런스) · [아키텍처](#아키텍처)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — 세부 절차는 필요할 때 로드
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## 빠른 시작

```text
# Claude Code — 전체 플러그인
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# 프로젝트 설정
/project-setup
```

하나의 명령어로 프레임워크, 패키지 매니저, 데이터베이스, 엔트리포인트, 스크립트를 자동 감지합니다. 16개 rule 파일 전부(관리 대상 규칙 13개와 직접 편집하는 오버라이드 템플릿 3개)와 7개 Hooks를 설치합니다. `--lite`를 사용하면 CLAUDE.md만 설정합니다 (Rules/Hooks 스킵).

```bash
# Codex CLI / Cursor / Windsurf / Aider — skills만
npx skills add sd0xdev/sd0x-harness
```

이어서 Codex CLI 안에서 AGENTS.md 커널을 생성하고 `commit-msg` hook을 설치합니다. `pre-push` 게이트는 opt-in이며, 함께 설치하려면 `--with-push-gate`를 붙이세요:

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| 방법 | 지원 도구 | 커버리지 |
|------|----------|---------|
| 플러그인 설치 | Claude Code | 전체 (103 bundled skills, hooks, rules, auto-loop) |
| `npx skills add` | Codex CLI, Cursor, Windsurf, Aider | Skills만 (103 public skills) |
| `$codex-setup init` | Codex CLI | AGENTS.md 커널 + commit-msg hook (pre-push 게이트는 opt-in) |
<!-- END:INSTALL-COVERAGE -->

**요구 사항**:

- Claude Code 2.1+
- Node.js 18+
- `jq`(`pre-edit-guard`, `pre-bash-codex-launch-guard`, `post-edit-format`이 hook 페이로드를 이것으로 파싱합니다 — `jq`가 없으면 셋 다 exit 0 하므로, 민감 경로 가드, Codex 실행 가드, 자동 포매팅이 조용히 꺼집니다)
- [Codex CLI](https://github.com/openai/codex)(플러그인 설치에는 선택 사항입니다. `/codex-*` 리뷰 게이트의 기본 리뷰어입니다)

### Codex exec 설정

리뷰 루프는 작은 어댑터를 통해 `codex exec` 와 통신합니다. **등록할 MCP 서버는 없습니다.**

**1. 셸에서** — Codex CLI(0.149.0 이상)가 설치되어 있고 로그인되어 있는지 확인합니다:

```bash
codex --version
codex login status
```

명령을 찾을 수 없거나 버전이 낮다면 OpenAI의 [설치 안내](https://github.com/openai/codex#installing-and-running-codex-cli)를 따르세요. 로그인되어 있지 않다고 나오면 `codex login`을 실행하세요.

**2. Claude Code에서** — 트랜스포트 어댑터를 프로젝트에 설치합니다. 셸 명령이 아니라 슬래시 명령이며,
터미널에 입력하면 절대 경로를 실행하려고 합니다:

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

2단계는 선택 사항입니다. 어댑터가 필요한 첫 리뷰가 자동으로 설치합니다. 그 리뷰가 설치된 플러그인 버전을 여러 개 찾으면 어느 것이 최신인지 추측하지 않고 멈춥니다. 그때는 2단계를 직접 실행하세요.

<details>
<summary>Codex 선택 설정과 Codex가 실패했을 때의 동작</summary>

**모델과 추론 강도는 Codex 프로필에서 설정합니다.** `.claude/rules/auto-loop-project.md` 에 이름을 지정합니다:

```markdown
## Codex Profile

review
```

이 이름은 `$CODEX_HOME/<name>.config.toml` 로 해석됩니다 —— `codex exec -p` 가 기본 사용자 설정 위에 얹는 profile-v2 형식입니다(`codex exec --help`: "Layer `$CODEX_HOME/<name>.config.toml` on top of the base user config"). 따라서 `model_reasoning_effort = "high"` 를 담은 `review` 프로필은 리뷰 루프가 그 강도로 추론하게 하면서, 대화형 Codex 세션에는 영향을 주지 않습니다. `## Codex Profile` 을 비워 두어도 됩니다. 그러면 어댑터는 `-p` 를 전달하지 않고 Codex 가 자체 기본 설정을 사용합니다.

sandbox 와 approval policy 는 디스패치마다 어댑터가 직접 고정하므로 설정 단계의 결정이 아닙니다 —— 전체 계약은 `skills/codex-code-review/references/codex-transport.md` 를 보세요.

**Codex가 리뷰할 수 없을 때.** `codex_fail`(어댑터의 `start` 또는 `resume` exit 1)일 때만 컨트랙트를 인지하는 폴백 리뷰어가 같은 메커니즘으로 게이트를 이어받아 패밀리 컨트랙트에 따라 fail-closed로 동작하고 `[REVIEWER_FALLBACK]`을 기록합니다. 어댑터를 찾지 못했거나 설정 오류이거나 실행이 끝나지 않았거나 `alloc`/`cleanup`이 실패한 경우에는 폴백을 보내지 않고, 마커도 기록하지 않으며, 게이트를 열어 둡니다. 모든 대체 리뷰어가 유효한 판정을 내리지 못하면 리뷰는 판정 대신 `⚠️ Need Human`을 냅니다.

</details>

## 작업 맡기기

바꾸고 싶은 것을 그대로 말하세요. `/goal`이나 시작 명령은 필요 없습니다. Claude가 변경하고, 실제로 실행해 확인하고, 독립 리뷰를 받아 지적을 고친 뒤, 사용자가 고른 지점에서 멈춥니다:

| 이렇게 말하면 | 작업이 끝나는 곳 |
|---------------|------------------|
| (아무 말 없고 이전 선택도 없음) | 검사를 통과한 상태로 작업 트리에 남김, 커밋하지 않음 |
| "앞으로 끝나면 커밋해" | 로컬 작업 브랜치에 커밋 |
| "앞으로 끝나면 Draft PR을 열어" | push하고 Draft PR 하나를 열고 그 커밋의 CI 통과를 확인 |

"앞으로" 대신 "이번에는"이라고 하면 한 작업에만 적용됩니다. 이전에 고른 설정이나 5.6 이전에 켠 자동 커밋은 바꿀 때까지 유지됩니다. 작업 트리에 이미 변경이 있었다면 대신 커밋하지 않습니다. Draft PR을 골랐을 때 push가 거부되거나(예: Claude Code 자체 권한 설정이 막은 경우) CI 통과를 확인할 수 없으면 미완료로 보고합니다. 작업의 변경 때문에 CI가 실패했다면 먼저 고쳐 보고 같은 PR에 다시 push합니다. Draft PR을 골랐을 때만 push합니다. 변경 사항과 커밋 기록을 원격으로 보내며 CI 비용과 알림을 일으킬 수 있습니다. 보호 브랜치 push, 강제 push, 머지, 릴리스, 배포는 하지 않으며, 이런 작업에는 별도 승인이 필요합니다. "push하지 마", "보기만 해"는 즉시 적용되고, 현재 설정은 언제든 물어보거나 거둘 수 있습니다.

## 사용 시나리오

| 적합 | 부적합 |
|------|--------|
| Claude Code를 사용하는 개인/소규모 팀 프로젝트 | Claude Code를 전혀 사용하지 않는 팀 |
| 자동화된 리뷰 게이트가 필요한 프로젝트 | CI가 없는 일회성 스크립트 |
| Codex CLI / Cursor / Windsurf 사용자 (skills 서브셋) | 커스텀 LLM 프로바이더가 필요한 프로젝트 |
| 품질 게이트로 리그레션을 방지하는 리포지토리 | 테스트 인프라가 없는 리포지토리 |

### 플러그인이 없을 때와의 비교

**작은 작업 3개를 각각 한 문장으로 맡겼을 때, Claude는 플러그인이 있든 없든 모두 올바르게 해냈습니다. 아직 릴리스되지 않은 5.6 후보 버전(`55adeea`)은 답변이 한 번도 필요 없었고 다시 실행할 수 있는 페이지 테스트를 매번 남겼지만, 시간은 플러그인이 없을 때의 2배를 조금 넘었습니다.**

기존 사이트에 페이지 기능 3가지를 추가하는 작업을 구성마다 두 번씩 실행했습니다. 행마다 6건, 모두 36건입니다. Claude Opus 5.6을 사용했고 2026-12-27에 끝났습니다.

| 구성 | 모든 검사 통과 | 사용자가 해야 했던 답변 | 다시 실행할 수 있는 페이지 테스트 | 건당 시간(분) | Fable 5.2 사용성 평가 /100 |
|---|---:|---:|---:|---:|---:|
| 직접 맡김 · 플러그인 없음 | 6/6 | 0회 | 0/6 | 3.1 | 79.2 |
| 직접 맡김 · 5.5.0 | 6/6 | 2회 | 0/6 | 7.3 | 76.2 |
| 직접 맡김 · 5.6 후보 | 6/6 | 0회 | 6/6 | 6.7 | 80.8 |
| PM과 함께 · 플러그인 없음 | 6/6 | 0회 | 0/6 | 3.5 | 79.7 |
| PM과 함께 · 5.5.0 | 6/6 | 0회 | 0/6 | 7.2 | 83.7 |
| PM과 함께 · 5.6 후보 | 6/6 | 0회 | 6/6 | 7.6 | 78.7 |

사용자 역할은 스크립트가 맡았습니다. 답변 두 번은 모두 작업이 끝난 뒤 5.5.0이 띄운 커밋 메뉴에 대한 것이었습니다. "사용성 평가"는 페이지가 쓰기 좋은지에 대한 한 모델의 의견입니다.

- **설치할 만한가요?** 직접 확인할 작은 작업이라면 이번에는 없어도 충분했습니다. 다른 사람이 코드를 유지보수한다면 고려해 보세요. 플러그인을 쓴 결과물은 모두 독립 리뷰를 거쳤고, 후보 버전은 12건 모두에 다시 실행할 수 있는 페이지 테스트를 남겼습니다. 플러그인을 쓰면 더 많은 기능이 올바르게 구현된다는 근거는 없었습니다.
- **신경 쓸 일이 줄어드나요?** 이번에는 확인되지 않았습니다. 커밋 메뉴는 사라졌지만 후보 버전 12건 중 11건은 여전히 끝에 답하지 않아도 되는 제안을 붙였습니다. 진행 메시지는 124개였고, 5.5.0은 114개, 플러그인이 없을 때는 31개였습니다.
- **더 쓰기 좋았나요? PM이 도움이 됐나요?** 좋은 점도 나쁜 점도 있었습니다. Fable 5.2의 사용성 평가에서 후보 버전은 직접 맡겼을 때 5.5.0보다 높았고, PM과 함께일 때는 더 낮았습니다. PM이 있어도 통과한 검사가 늘지는 않았습니다.
- **먼저 물어봐야 할 때는?** 답을 사용자만 알 때입니다. 별도 작업에서는 매장 시스템이 받는 파일 형식을 알려 주지 않았습니다. 직접 맡긴 세 구성은 모두 먼저 물어보고 한 번에 올바르게 만들었습니다. PM과 함께일 때는 플러그인을 쓰지 않은 경우와 5.5.0을 쓴 경우 모두 형식을 추측했고, 첫 파일을 가져올 수 없었습니다. 이 후보 버전은 먼저 물었지만, 그 전의 5.6 후보도 추측으로 틀린 적이 있습니다. 한 번씩만 실행했습니다. 이런 정보는 요청에 적어 주세요.

이번 PM은 테스트용 컴퓨터에서 조율을 맡은 Codex이며, 공개된 [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team)이 아닙니다. 비슷한 분업을 해 보고 싶다면 이 스킬을 추천합니다. 하나의 Codex 대화에서 여러 Claude Code 세션의 목표와 인수를 관리합니다. 선택 사항이며 이번에 측정하지 않았습니다. 대상 프로젝트마다 이 플러그인을 전체 설치해야 하므로, 플러그인이 없는 두 행을 재현하지는 않습니다([설명](#선택-사항-codex-dev-team)).

실제 사람이 쓴 시간은 측정하지 않았고, 실제 GitHub push나 CI도 시험하지 않았습니다. 작업마다 두 번만 실행했으므로 같은 결과를 보장할 수 없습니다. [전체 건별 결과, 통과하지 못한 후보, 방법, 한계](docs/benchmark-v5-6.md)(영어).

<details>
<summary>이전 비교: 5.5.0, 5.4.0, 플러그인 없음</summary>

**바로 전의 한 문장 요청**: 같은 작업 3개를 따로 24건 실행해 5.5.0과 플러그인 없음을 비교했습니다. 모두 일상 사용과 경계 사례 검사를 통과했고 평균은 99.2~100점이었습니다. 테스트가 경계 사례를 얼마나 다루는지에 대해 Fable 5.2는 10점 만점에 플러그인이 있으면 8.0, 없으면 7.0, 없이 PM만 두면 6.3을 주었습니다. 사용성 평가는 플러그인이 있을 때 더 낮았습니다. 시간은 건당 약 7.3분, 없을 때는 약 3.6분이었습니다. 위 표에는 포함되지 않습니다. [전체 결과](docs/benchmark-one-line.md)(영어).

**상세 명세를 사용한 두 번의 비교**: 이 두 차례는 작업과 채점 방식이 달라 위 표와 점수를 직접 비교할 수 없습니다.

작업 3개를 구성마다 한 번씩, Claude Opus 5.6과 매우 자세한 명세로 실행했습니다. 비교는 2026-12-27에 끝났고, 결과물 18건 중 6건은 이전 실행에서 가져왔습니다. "PM 방식 요청"은 위험, 진행 보고, 증거, 해당하는 리뷰 절차도 함께 요구합니다.

| 요청 방식 | 구성 | 품질 /100 | 추가 경계값 검사 | 남긴 페이지 테스트 | 바로 인도 가능 | 총 개발 시간 |
|---|---|---:|---:|---:|---:|---:|
| 직접 요청 | 플러그인 없음 | 97.29 | 16/18 | 0/3 | 3/3 | 1,785초 |
| 직접 요청 | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449초 |
| 직접 요청 | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267초 |
| PM 방식 요청 | 플러그인 없음 | 96.95 | 16/18 | 0/3 | 3/3 | 2,615초 |
| PM 방식 요청 | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338초 |
| PM 방식 요청 | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836초 |

\* 이 중 1건은 처음에 완전히 채점할 수 없었습니다. 이 평균은 18건 모두에 적용한 더 엄격한 재검증 결과를 사용하며, 재검증에서 이 건의 Chrome 테스트 2개는 건너뛰었습니다. 품질 점수에는 완성품의 실행 속도와 메모리 사용량이 포함됩니다. 이를 빼면 여섯 구성 모두 약 99.49입니다. 페이지 테스트 열은 프로젝트에 남긴 테스트를 셉니다. 재검증에서 PM 방식의 5.4.0도 Chrome 테스트 13개를 건너뛰었습니다.

- **플러그인 없이도 충분한 경우는?** 명세가 분명하고, 결과를 직접 확인하며, 놓친 문제를 쉽게 고칠 수 있을 때입니다. 일반 기능의 완성도는 비슷했고 시간은 덜 걸렸습니다.
- **리뷰에 비용을 들일 만한 경우는?** 드물지만 유효한 입력이 중요하거나 다른 사람이 코드를 유지보수할 때입니다. 플러그인을 쓴 구성은 추가 경계값 검사를 모두 통과했고, 쓰지 않은 두 구성은 각각 2개를 놓쳤습니다. 5.5.0의 개발 시간은 약 1.8배였습니다.
- **내가 직접 PM을 하면 차이가 이미 작은가?** 이번에 자세한 명세로 만든 일반 기능은 비슷했습니다. 하지만 같은 PM 방식 요청에서도 경계값 검사와 남긴 페이지 테스트에는 차이가 있어, 차이가 주의력뿐이라고 할 수는 없습니다. 사람 PM과 비교하지 않았고 주의력도 측정하지 않았습니다. 플러그인이 알림과 추적을 일부 맡을 수는 있겠지만, 얼마나 아끼는지는 알 수 없습니다.
- **나빠진 점은?** 직접 요청에서 5.5.0은 모델이 따로 진행한 블라인드 평가에서 가장 낮았습니다. 100점 만점에 78.7이고, 플러그인 없음은 82.3, 5.4.0은 83.3입니다. 예를 들어 한 작업에서는 긴 차량 이름 때문에 좁은 화면에서 페이지 전체가 가로로 스크롤되었습니다. 5.4.0은 한 작업을 코드 리뷰가 통과하지 않은 상태로 인도했습니다.

[이 회차의 전체 결과](docs/benchmark-v5-5.md)(영어) · [첫 회차, 5.4.0만](docs/benchmark-v5.md)(영어, 두 구성 모두 PM이 작업을 배정).

</details>

## 왜 v5인가

**권장 모델: Claude Opus 5.5 이상.**

작업은 Claude가, 검사는 Codex가 하고, 되돌릴 수 없는 단계는 여러분이 정합니다:

| 누가 | 하는 일 |
|---|---|
| **Claude** | 작업을 계획하고 묶으며, 언제 얼마나 깊이 리뷰할지 정합니다. 상황에 따라 기본 규칙에서 벗어날 수 있고, 중요한 경우에는 설명합니다 |
| **Codex** | 독립적으로 리뷰합니다. 프로젝트를 직접 읽으며 Claude의 결론을 미리 받지 않습니다 |
| **플러그인** | 현재 파일 내용에 대해 남은 검사를 추적하고, 프로젝트 설정으로 완화할 수 없는 짧은 규칙 목록을 지킵니다. 선택해서 쓰는 git hook 두 개가 commit과 push 때 검사합니다. `commit-msg`는 `/codex-setup init`으로 설치하고, `pre-push`는 따로 켭니다 |
| **여러분** | push, commit, merge. 여러분이 설정한 목표나 정책, 또는 고른 작업 종료 지점이 commit이나 일반 push를 미리 허용한 경우를 빼고 매번 승인합니다. 작업을 멈추고 여러분에게 넘기도록 정해진 상황도 포함됩니다 |

완화할 수 없는 이 규칙들을 **Anchor**라고 합니다. 보안, 기밀 정보, 데이터 무결성, 파괴적인 git 작업, 필수 검사를 다룹니다. 목록은 `rules/discretion.md`에 있으며, 항목을 삭제하면 테스트가 실패합니다.

시작 시 로드되는 내용은 모두 여러분의 작업과 Claude의 주의를 다툽니다. 그래서 시작 시에는 작은 핵심 규칙만 로드합니다. 세부 절차는 **contract**라고 하며, 해당 상황이 되었을 때 읽습니다.

<details>
<summary>무엇을 언제 불러오는가</summary>

| 로드 경로 | 로드되는 것 | 시점 |
|-----------|-------------|------|
| **시작 시 핵심** | `CLAUDE.md`와 `paths:` frontmatter가 없는 플러그인 규칙 9개, 그리고 경로가 지정되지 않은 `*-project.md` 오버라이드 | 매 세션 시작 시 |
| **경로 지정 규칙** | `testing.md`, `docs-writing.md`, `docs-numbering.md`, `override-contract.md`, `testing-project.md` | Claude가 일치하는 파일을 읽거나 편집할 때 |
| **Contract** | `skills/*/references/` 아래의 세부 절차: 리뷰 루프, 범위, push 승인, 테스트, 문서 | 상황을 인식하고 해당 contract를 읽을 때. `CLAUDE.md`의 § Contract Triggers 표가 9가지 상황을 각 contract에 대응시킵니다 |

- **읽기에 실패하면 그 contract가 관할하는 작업은 멈춥니다.** 기억에 의존해 진행하지 않습니다. contract는 플러그인과 함께 배포되므로, 플러그인 없이 프로젝트에 규칙만 복사하면 읽을 것이 없습니다.
- **경로 일치는 자동이지만 contract는 그렇지 않습니다.** 트리거 표, 상주 규칙의 안내, 작업을 실행하는 skill, 또는 reminder 사실에 담긴 참고용 `procedure_hint`를 통해 읽힙니다.
- **시작 시 핵심에는 상한이 있습니다.** `test/rules/residency-budget.test.js`는 새 설치를 프로젝트 값으로 렌더링했을 때 플러그인이 관리하는 텍스트를 50,000자, 600줄 이내로 유지합니다. 읽을 양의 상한일 뿐, 모델이 얼마나 잘 따르는지를 측정한 것은 아닙니다.

</details>

### 5.5의 새로운 점: 일반 작업에서 읽는 규칙 감소

되돌릴 수 있는 저위험 선택은 묻거나 이탈 기록을 남기지 않고 Claude가 결정합니다. 중요한 이탈은 계속 설명합니다. 긴 contract는 해당될 때만 읽습니다. 일반 경로에서 읽도록 정해진 지시 텍스트(문자 수):

| 일반 경로, 첫 라운드 | 5.4.0 | 5.5.0 | 변화 |
|---|---:|---:|---:|
| `/codex-review-fast`: 범위 밖, 범위 불명확, 미룰 항목 없음 | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`: 분할이나 예외 판단 없음 | 83,931 | 75,124 | −10.5% |

이것은 읽을 텍스트의 양이며 속도나 품질을 뜻하지 않습니다.

## 업그레이드

**이전 5.x에서 업그레이드**: 플러그인을 업데이트하고 `/install-rules --all`을 실행하세요. 수정하지 않은 규칙은 업데이트되고, 사용자만 수정한 규칙은 유지되며, 양쪽에서 바뀐 규칙은 먼저 묻습니다. `*-project.md`는 절대 덮어쓰지 않습니다. 자세한 내용은 [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves)(영어)에 있습니다.

**프로젝트의 `.claude/scripts/`나 `.claude/hooks/`에 스크립트나 hook 사본이 있다면**, `/install-rules`로는 업데이트되지 않습니다. 먼저 미리 보고(아무것도 쓰지 않습니다) 백업한 다음, 바꾸기로 정한 것만 덮어쓰세요:

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**실제로 실행하기 전에**: `--force`는 내용이 다른 스크립트를 그대로 교체하며, 수정한 내용을 병합하지 않습니다. 이 옵션과 관계없이 두 설치 명령은 폐기된 파일을 정리하고 설정 파일에서 해당 항목을 제거합니다. 직접 수정한 hook도 마찬가지입니다.

**작업이 스스로 커밋하기를 원할 때만**: 커밋하려면 프로젝트에 스크립트 4개가 있어야 하며, 보통 `.claude/scripts/`에 둡니다. 5.6의 전체 `/project-setup`에는 포함되어 있습니다. 그 전에 설정했거나 플러그인만 설치해서 빠진 것이 있다면, 먼저 `/install-scripts --skill smart-commit --dry-run`으로 미리 보고 `--dry-run`을 빼고 실행하세요. 내용이 다른 스크립트는 그대로 두고 목록에 표시합니다. 한꺼번에 `--force`를 쓰지 말고 하나씩 정리한 뒤, 결과를 따로 커밋하세요. Git hook은 설치되지 않습니다. 끝난 작업을 커밋하지 않고 둔다면 건너뛰어도 됩니다.

<details>
<summary>전체 단계: 미리 보기, 백업, 덮어쓰기, 확인</summary>

**프로젝트 안의 스크립트와 hook**: `/project-setup`, `/install-scripts`, `/install-hooks`는 `.claude/scripts/`와 `.claude/hooks/`에 사본을 두며, 대부분의 skill은 이 스크립트 사본을 먼저 사용합니다. 작업 인도와 리뷰 기록에는 플러그인 자체 스크립트를 사용합니다. `/install-rules`는 이 사본을 업데이트하지 않고, `/install-scripts --all`도 내용이 다른 파일은 건너뜁니다. 사본이 있다면:

1. **미리 보기.** `/install-scripts --all --dry-run`은 핵심 스크립트만 대상으로 합니다. skill 스크립트를 따로 설치했다면 skill마다 `/install-scripts --skill <name> --dry-run`도 실행하세요. hook은 `/install-hooks --all --dry-run`으로 확인합니다. 미리 보기는 아무것도 쓰지 않습니다.
2. **백업.** `.claude/scripts/`, `.claude/hooks/`, `.claude/settings.json`, `.claude/settings.local.json`을 저장소 밖의 비공개 위치에 복사하세요. commit에만 의존하지 마세요. `.claude/settings.local.json`은 개인 설정이라 버전 관리에 넣으면 안 되고, 무시된 파일도 commit에 포함되지 않습니다.
3. **바꾸기로 정한 것만 덮어쓰기.** `--force`는 내용이 다른 스크립트를 그대로 교체하며, 수정한 내용을 병합하지 않습니다. 하나만 바꾸려면 `/install-scripts <script> --force`, 핵심 스크립트 전체는 `/install-scripts --all --force`, skill 스크립트는 `/install-scripts --skill <name> --force`를 쓰세요. `/install-hooks --all`은 내용이 다른 hook을 하나씩 물어봅니다.
4. **확인.** 미리 보기를 다시 실행하세요. 여전히 다르다고 나오는 것은 남겨 두기로 한 파일뿐이어야 합니다. `node .claude/scripts/review-state.js delivery --format=json`은 간단한 추가 확인일 뿐, 이 스크립트 하나가 5.6의 `delivery` 명령을 안다는 것만 보여 줍니다.

두 설치 명령은 실제로 실행하면 `--force` 여부와 관계없이 먼저 정해진 목록에 있는 폐기된 파일을 정리합니다. 설정 파일에서 해당 항목을 제거하며, 직접 수정한 hook도 마찬가지입니다. 이전 `STOP_GUARD_MODE` 설정도 제거합니다. 폐기된 스크립트나 hook은 설치 기록에서 수정되지 않은 것으로 확인될 때만 삭제하고, 그렇지 않으면 파일을 그대로 둡니다. 설치 기록이 있으면 이전 hook이 만든 상태 파일도 삭제합니다. 목록에 없는 오래된 파일은 찾지 않습니다.

</details>

**여러분의 `.claude/CLAUDE.md`**: 설치 프로그램은 규칙 참조만 업데이트합니다. 나머지는 플러그인의 `CLAUDE.template.md`와 비교하되 § Contract Triggers와 Development Rules의 규칙 4부터 확인하세요. 이후 5.x 버전에서 둘 다 바뀌었으며, 예전 규칙 4를 그대로 두면 Draft PR 선택이 프로젝트 자체 지침과 충돌합니다.

<a id="왜-v4인가"></a><a id="44의-새로운-변화"></a>

### 이전 버전과 기록

**4.x 이하에서 업그레이드하거나 `.claude/CLAUDE.md`에 § Contract Triggers가 없는 경우**: `/install-rules --all`만으로는 부족합니다. 이 표를 추가해 주지 않기 때문입니다. 플러그인의 `CLAUDE.template.md`에 있는 § Contract Triggers도 복사하세요. 그러지 않으면 Claude가 세부 절차를 놓칠 수 있습니다. [전체 단계](docs/archive/v4.md#4x-이하에서-업그레이드)를 참고하세요. v4 기록(4.4의 변경 사항 포함)은 [아카이브](docs/archive/v4.md#왜-v4인가)에 있습니다.

## 작동 원리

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

모든 것은 하나의 규칙을 중심으로 돌아갑니다 — **종결 완료 불변식(terminal completion invariant)**: 어떤 변경에 대한 작업은, 해당 변경 클래스가 요구하는 모든 gate가 *그 클래스의 마지막 편집 이후* 통과했을 때에만 완료로 선언될 수 있습니다. 코드 편집은 독립적인 리뷰 — 기본은 Codex, Codex를 사용할 수 없으면 검증된 컨트랙트 인지 폴백 리뷰어 — 후 `/precommit`을 요구하고, `.md` 문서는 `/codex-review-doc`을 요구합니다. 언제 실행할지, 편집을 어떻게 배치할지, 얼마나 깊이 리뷰할지는 모델의 판단입니다 — 불변식은 choreography가 아니라 최종 상태를 제약합니다.

Hooks는 **명령이 아니라 사실**을 보고합니다: reminder와 `[AUTO_LOOP_STATE]` 사실 라인(변경 클래스, plane별 verdict 상태)을 출력하고, 결정은 모델이 소유합니다. 무엇이 blocking인지는 tier가 결정합니다(`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2). 그 기준 아래의 findings는 기록만 하고 루프는 새 라운드를 여는 대신 그대로 진행합니다. 리뷰를 거듭해도 finding이 닫히지 않으면 루프가 스스로 진단하고 제한된 조정을 한 번 합니다. 정해진 경우에는 사용자에게 결정을 넘깁니다. [티어별 리뷰](#기능-하이라이트-티어별-리뷰)를 참고하세요.

강제(enforcement) 모드는 없습니다: 모든 리뷰 레이어 hook은 exit 0으로 끝나는 reminder입니다. Verdict를 확립하는 것은 리뷰어의 리포트입니다. 코드와 문서의 verdict는 모델이 플러그인 자체의 `review-state.js note <plane> <pass|fail>`로 기록합니다. `/precommit`은 결과를 스스로 기록합니다. 현재 파일 내용에 대해 `pass`를 기록해야만 reminder가 사라집니다. `fail`을 기록하면 그대로 남고, 이후에 수정하면 다시 나타납니다. 기록되지 않은 verdict도 여전히 유효하며, 단지 reminder가 계속 울릴 뿐입니다. reminder를 정직하게 잠재우는 방법은 gate를 실행하고 결과를 기록하는 것입니다. 리뷰 레이어 밖의 가드는 여전히 유효합니다: pre-edit-guard는 민감 경로 편집을 여전히 차단하고(`jq`가 있을 때 — 없으면 가드가 작동하지 않음), 설치된 git 레벨 가드는 그대로 강제됩니다(commit-msg-guard는 `/codex-setup init`으로 설치, pre-push-gate는 opt-in).

두 번째 리뷰어는 `/codex-review-branch --dual`로 쓸 수 있고 기본값은 비활성입니다. Hook과 의존성에 대한 자세한 내용은 [docs/hooks.md](docs/hooks.md)를 참조하세요.

<details>
<summary>상세: 리뷰 루프 시퀀스 다이어그램</summary>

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
        alt R-a 임계값(리플라이 3회; override 2–6) 또는 R-b 컨텍스트 초과
            C->>X: 새 스레드에서 새 첫 디스패치(동결 baseline 동반)
            X-->>C: 새 리포트
            C->>C: 이전 findings를 새 리포트에 대조하고 gate 재도출
            C->>C: [THREAD_ROTATED] 기록(old → new threadId)
        else 임계값 미만
            C->>X: codex exec resume <threadId>
            X-->>C: 재검증
        end
        Note over C,X: 로테이션은 동결된 scope baseline을 유지; 스톨 연속 카운트와 라운드 상한은 리셋되지 않음
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## 워크플로 트랙

| 워크플로 | 명령어 | Gate | 상태 |
|----------|--------|------|------|
| 기능 개발 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest 기반 reminder (verdict 기록) |
| 버그 수정 | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest 기반 reminder (verdict 기록) |
| Auto-Loop | 코드 편집 → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest 기반 reminder (verdict 기록) |
| 문서 리뷰 | `.md` 편집 → `/codex-review-doc` | ✅/⛔ | Digest 기반 reminder (verdict 기록) |
| 기획 | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| 온보딩 | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>시각화: 워크플로 플로차트</summary>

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

## 쿡북

어떤 스킬을 어떤 순서로 조합하면 좋은지 보여주는 실전 시나리오입니다.

| 시나리오 | 흐름 | 문서 |
|----------|------|------|
| 레포지토리 온보딩 첫날 | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| 새 기능 구현 | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| PR 리뷰 코멘트 반영 | `/load-pr-review` → 수정 → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| 머지 전 보안 점검 | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **주요 콤보:** 방향성 검증 | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **주요 콤보:** 적대적 설계 | `/codex-brainstorm` (적대적 토론) → `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[전체 10개 시나리오 →](docs/cookbook/)

## 기능 하이라이트: 티어별 리뷰

기본 리뷰어는 어디서나 Codex 하나뿐입니다. **tier**가 해당 변경에 얼마만큼의 엄격함을 적용할지, 그리고 finding이 얼마나 심각해야 루프를 다시 여는지를 결정합니다:

| Tier | 대상 | Blocking | 라운드 상한 |
|------|------|----------|------------|
| `fast` | 문서, 설정, 위험이 낮은 소규모 편집 | P0 | 6 |
| `standard` **(기본값)** | 일반적인 기능 개발과 버그 수정 | P0, P1 | 15 |
| `thorough` | 보안, 데이터 무결성, 릴리스, 공개 API | P0, P1, P2 | 30 |

설정된 tier는 상한선이 아니라 기준선(baseline)입니다 — 변경이 그럴 만하면 모델이 상향하고, 보안이나 데이터 무결성 변경은 무엇이 설정되어 있든 항상 `thorough`로 리뷰됩니다.

**80점이면 합격입니다.** tier의 blocking 기준 아래 findings는 리뷰 리포트에 남고 루프는 곧바로 `/precommit`으로 진행합니다. 수정 패스도 추가 리뷰 라운드도 필수가 아닙니다. 처리할 가치가 있는 작은 제안을 고칠지는 모델이 판단하며, 수정하면 평소처럼 다시 리뷰합니다. 이 항목들은 다음에 `/codex-review-branch`로 깊이 리뷰할 때 다시 다뤄집니다.

위의 라운드 상한은 의도적으로 느슨합니다. **상한은 수렴 중인 루프와 헛도는 루프를 구별하지 못하기** 때문입니다 — 둘 다 같은 숫자에서 멈춥니다. 구별해 주는 것은 증거입니다: 아무 finding도 닫지 못한 리뷰 라운드가 3회 연속되면 — 모델이 아직 열린 항목을 적고 `review-state.js loop`가 세며, 보통 상한 도달보다 훨씬 이릅니다 — 아래의 진단이 촉발됩니다. 상한은 폭주 방지용 백스톱으로 남습니다.

라운드 상한은 기본값이며 프로젝트의 `## Max Rounds`(3–50)로 바꿀 수 있습니다. 정체될 때마다, 10라운드의 일회성 체크포인트에서, 그리고 처음 상한에 도달했을 때 모델은 원인을 진단하고 제한된 조정을 한 번 합니다. **다음 경우에는 사용자에게 결정을 넘깁니다**: 같은 변경에서 네 번째로 정체되거나 두 번째로 상한에 도달했을 때, 보안이나 데이터 무결성 변경이 위 시점 중 하나에 이르렀을 때, 원인이 아키텍처나 모호한 요구사항일 때. 아키텍처 수준 변경, 기능 제거, 사용자의 중단 요청은 언제든 사용자에게 넘깁니다. 자세한 내용은 [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md)에 있습니다.

두 번째 리뷰어는 `/codex-review-branch --dual`로 쓸 수 있고 **플래그를 넘기지 않으면 비활성**입니다 — 두 번째 리뷰를 병렬로 실행하므로 토큰을 더 씁니다. 시간이 더 걸릴지는 더 느린 리뷰어와 결과를 합치는 시간에 달려 있습니다. 릴리스나 보안 리뷰에는 쓸 만하지만 일상적인 수정에는 대개 필요하지 않습니다. `--dual`에서는 findings에 심각도 정규화, 중복 제거(파일 + 이슈 키, ±5줄 허용), 소스 귀속이 적용됩니다.

Gate: `✅ Ready` 또는 `⛔ Blocked` — 모델이 따라 행동하는 동작 레이어 신호이며, verdict는 reminder 상태에 기록됩니다.

## 포함 내용

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| 카테고리 | 수량 | 예시 |
|----------|------|------|
| Skills | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| Agents | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| Hooks | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| Rules | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| Scripts | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### 최소한의 Context 사용량

새 설치를 프로젝트 값으로 렌더링했을 때 플러그인이 관리하는 시작 시 핵심은 5.5.0에서 **49,922자 / 591줄**로 측정되며, `test/rules/residency-budget.test.js`가 50,000 / 600 이하로 유지합니다. 무엇이 들어 있는지는 [왜 v5인가](#왜-v5인가)를 참고하세요. 경로 지정 규칙, contract, skill 본문, agent는 사용될 때만 로드됩니다.

자신의 프로젝트(여러분의 `CLAUDE.md`, 오버라이드, 플러그인 몫의 합계)를 측정하려면 `/claude-health --scope budget`을 실행하세요. Claude Code의 시작 시 계산 방식(2.1.281에서 측정)을 문자 수로 재현하며, 비교하는 한도는 모델에 따라 달라지는 추정값이지 실시간 토큰 수가 아닙니다.

## 스킬 레퍼런스

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | 사용 시기 |
|-------|----------|
| `/project-setup` | 프로젝트 최초 설정 시 |
| `/bug-fix` | 버그 수정 및 이슈 해결 시 |
| `/feature-dev` | 기능을 처음부터 끝까지 구현할 때 |
| `/smart-commit` | 스마트 그룹핑으로 커밋할 때 |
| `/push-ci` | 코드 푸시 및 CI 모니터링 시 |
| `/create-pr` | GitHub Pull Request 생성 시 |
| `/codex-review-fast` | 빠른 코드 리뷰 (diff만) |
| `/codex-review-doc` | 문서 변경 리뷰 시 |
| `/codex-security` | OWASP Top 10 보안 감사 시 |
| `/verify` | 전체 테스트 검증 체인 실행 시 |
| `/precommit` | Pre-commit 품질 게이트 (lint + build + test) |
| `/precommit-fast` | 빠른 pre-commit (lint + test, 빌드 제외) |
| `/codex-brainstorm` | 대립형 브레인스토밍 (새로운 반론이 없거나 라운드 한도에 이를 때까지 토론) |
| `/tech-spec` | 기술 스펙 작성 시 |
| `/pr-review` | 머지 전 PR 셀프 리뷰 시 |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>전체 103개 public skills</summary>

### 개발 (37)

| Skill | Description |
|-------|-------------|
| `/agentctl-setup` | 선택형 agentctl mod 설치 및 설정 (task 범위, 실행 전 거부, 만료되는 증거, 모델 없는 인계). |
| `/ask` | 컨텍스트 인식 Q&A. 자동으로 컨텍스트 정보를 수집합니다. |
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
| `/epic-merge` | stacked PR chain을 epic branch로 순차 squash-merge합니다. |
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

### 리뷰 (Codex exec) (15)

| Skill | Description | 루프 지원 |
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

### 검증 (13)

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

### 기획 (17)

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

### 문서 및 도구 (21)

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

## 규칙 & Hook

16개 규칙 + 7개 Hook. 규칙은 tier화된 계약입니다: 플러그인이 관리하는 규칙 파일 13개 중 `discretion.md`가 나머지 12개의 모든 지시를 Anchor / Default / Guidance 중 정확히 하나로 해석하고, 사용자 소유의 오버라이드 파일 3개는 상위 규칙 아래에서 Anchor 우선으로 해석됩니다. 플러그인 규칙 중 9개는 시작 시, 4개는 일치하는 파일을 읽을 때 로드되며, 세부 절차는 필요할 때 읽는 contract에 있습니다([왜 v5인가](#왜-v5인가), [docs/rules.md](docs/rules.md)). Hook 구성은 4개의 권고형 reminder hook에 자동 포매터 1개와 차단형 가드 2개를 더한 것입니다. reminder 역할은 hook마다 다릅니다: Stop과 post-compact hook은 digest 기반 상태(`review-state.js`)로부터 미완료 gate reminder를 렌더링하고, prompt hook은 `[AUTO_LOOP_STATE]` 사실 라인을, post-skill hook은 고정된 gate 순서 라인을 출력하며, post-compact hook은 추가로 git baseline을 재주입합니다. 리뷰 레이어는 아무것도 차단하지 않습니다 — pre-edit-guard는 민감 경로 편집을 여전히 차단하고(보안 가드, `jq` 필요 — 없으면 작동하지 않음), pre-bash-codex-launch-guard는 진행 상황을 작업 패널 밖으로 돌리는 Codex dispatch 실행을 차단하며, 강제 gate는 git 레벨에 있습니다 (commit-msg-guard는 `/codex-setup init`으로 설치, pre-push-gate는 opt-in).

**플러그인이 실행하고 연결하는 대상.** 리뷰 스킬은 [Codex CLI](https://github.com/openai/codex)를 호출하며, 사용자 자신의 Codex 설정에 따라 각 리뷰 프롬프트와 Codex가 읽기 전용 sandbox에서 읽은 저장소 파일을 OpenAI로 전송합니다. Git·CI 스킬은 `gh`를 호출해 pull request, CI run, `gh stack` 확장을 위해 GitHub에 연결합니다. push는 매번 사용자가 승인한 뒤, 사용자가 설정한 goal에 Goal publish가 적용될 때, 또는 작업의 종착점으로 Draft PR을 선택했을 때(Task publish)만 실행됩니다. `/deep-research` 등 리서치 스킬은 웹 페이지를 가져옵니다. Hooks는 플러그인에 포함된 shell·Node 스크립트를 로컬에서 실행할 뿐이며, post-edit 포매터는 프로젝트의 `node_modules/.bin`에 `prettier`가 있거나, 프로젝트에 Prettier 설정 파일이 있고 `PATH`에 `prettier`가 있을 때만 그것을 실행합니다. 무언가를 다운로드하는 hook은 없습니다.

**사용량 한도의 wrap-up.** Claude 구독이 작업 도중 사용량 한도에 도달하면, 최근 Claude Code 버전은 작업을 멈출 지점까지 마무리할 수 있도록 Claude에게 작은 허용량을 줄 수 있습니다. 변경을 깨끗한 상태로 끝내는 데 도움이 되지만 게이트를 닫지는 않습니다. 남아 있는 리뷰나 `/precommit`은 여전히 남아 있으며, 이 허용량 동안에는 Stop hook의 알림이 나타나지 않을 수 있으므로, 작업을 완료로 보기 전에 `review-state.js check` 또는 다음 `[AUTO_LOOP_STATE]` 줄을 확인하세요. 이는 호스트의 동작으로, 여기서는 문서로만 설명하며 이 저장소에서 테스트하지 않습니다.

> **커스터마이징**: `auto-loop-project.md`를 편집하여 프로젝트별 auto-loop 동작을 오버라이드할 수 있습니다. 플러그인 업데이트와 충돌하지 않습니다 — [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md) 참조.

전체 규칙, Hook, 환경 변수 레퍼런스는 [docs/rules.md](docs/rules.md)와 [docs/hooks.md](docs/hooks.md)를 참조하세요.

## 커스터마이즈

`/project-setup`으로 모든 placeholder를 자동 감지/설정하거나, `.claude/CLAUDE.md`를 직접 편집하세요:

| Placeholder | 설명 | 예시 |
|-------------|------|------|
| `{PROJECT_NAME}` | 프로젝트 이름 | my-app |
| `{FRAMEWORK}` | 프레임워크 | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | 메인 설정 파일 | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | 부트스트랩 엔트리 | bootstrap.js, main.ts |
| `{DATABASE}` | 데이터베이스 | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | 테스트 명령어 | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Lint 자동 수정 | yarn lint:fix |
| `{BUILD_COMMAND}` | 빌드 명령어 | yarn build |
| `{TYPECHECK_COMMAND}` | 타입 체크 | yarn typecheck |

오버라이드는 **Anchor 우선**으로 해석됩니다: 사용자 소유의 오버라이드 파일(`auto-loop-project.md`, `testing-project.md`, `git-workflow-project.md`)은 Default·Guidance tier 동작만 커스터마이즈합니다 — 어떤 프로젝트 오버라이드도 Anchor Register의 항목을 다운그레이드할 수 없으며, 시도하면 승인되지 않고 충돌로 보고됩니다.

## 쇼케이스: 멀티 에이전트 리서치

`/deep-research`를 실행하면 2-3개의 병렬 리서치 에이전트가 웹 소스, 코드베이스, 커뮤니티 지식을 횡단 조사합니다 — claim registry 통합과 조건부 적대적 디베이트를 지원합니다.

| 특징 | 내용 |
|------|------|
| 에이전트 | 2-3 병렬 (web + code + community) |
| 통합 | Claim registry 합의 탐지 |
| 검증 | 조건부 /codex-brainstorm 디베이트 |
| 스코어링 | 4-시그널 완전성 모델 |

[전체 문서](docs/features/deep-research/)

## 선택 사항: Agent Control Plane (`agentctl`)

Claude에게 task를 맡기고 자리를 비웠다가 돌아오면 궁금한 세 가지 질문 — `agentctl`은 하나의 Claude Code session 안에서 이에 답합니다. 별도의 opt-in plugin(`mods/agentctl/`)입니다: **sd0x-dev-flow를 설치해도 이것이 설치되지는 않습니다**. `/agentctl-setup`을 실행해 설치한 다음, 지금 하는 일을 입력합니다 — `/agentctl 로그인 테스트 추가` — 프롬프트 입력창에 채워진 요청에서 Enter를 누르면 Claude가 범위 초안을 작성하고, Tab + Enter로 수락합니다. `/feature-dev`, `/bug-fix`, `/refactor`도 각 task마다 같은 초안을 제안합니다.

| 질문 | 하는 일 |
|---|---|
| 범위를 지켰는가? | Claude가 ticket에서 범위(편집 경로, 검사, 인수 조건)의 초안을 작성하고, mod는 이를 미리 보여 준 뒤 **사용자**가 `/agentctl accept`를 입력할 때만 바인딩합니다. 직접적인 `git push`, `gh pr merge`, production 쓰기는 task가 없어도 **실행 전에 거부**되며, 수락된 디렉터리 밖의 편집도 마찬가지입니다. mod가 분류하지 못하는 호출은 Claude Code 자체의 권한 프롬프트나 auto mode로 넘어갑니다 — 이는 각 tool call을 읽을 뿐, 스크립트 내부에서 무엇이 실행되는지는 읽지 않습니다 |
| "테스트 통과"는 사실인가? | 테스트 실행은 실행 당시 tree의 Git fingerprint와 함께 기록됩니다. 이후 tracked 또는 untracked 파일이 바뀌면 30초 안에 "통과"가 아니라 **오래됨(stale)**으로 표시됩니다. ignore된 파일, submodule 내용, 환경 변수는 fingerprint 범위 밖입니다 |
| 지금 어디까지 왔고, 개입해야 하는가? | prompt 위의 한 줄 band, 자세한 내용은 `/agentctl`, `/agentctl handoff`는 모델 호출 없이 기록으로 hand-over를 만듭니다 |

![Claude Code session의 agentctl: 실행 전에 거부된 git push, 편집 후 오래된 테스트 통과, prompt 위의 band](docs/assets/agentctl-preview.svg)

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

| 비용 | 시점 | 크기 |
|---|---|---|
| `/agentctl-setup` 목록 | 매 session (이름 + 설명만) | ≈ 60 tokens |
| `/agentctl-setup` 본문 | 사용자나 Claude가 호출할 때만; 해당 턴은 **Sonnet**(`model: sonnet`)으로 실행됩니다 | ≈ 2.2k tokens |
| `/feature-dev`, `/bug-fix`, `/refactor` 안에서 | 선택 섹션과 task마다 `status` 한 줄 | ≈ 180 tokens; 초안 작성 참고 자료(≈ 850)와 proposal 미리보기는 mod가 설치되어 있고 사용자가 수락할 때만 |
| 거부 | 거부된 호출마다 tool result로 | ≈ 25 tokens |
| `/agentctl …` 응답 | 실행할 때만 — Claude가 명령 출력을 읽습니다 | 보통 ≈ 200–400 tokens; hand-over는 최대 16,384자(UTF-16 code units)이며 token 수는 언어에 따라 다릅니다 |
| mod 자체 | 모델을 호출하지 않으며, band, proposal 미리보기, 다시 열 때의 hand-over는 Claude에게 전송되지 않습니다 | 0 |

제어 및 표시 도구이며 **보안 경계가 아닙니다** — production은 여전히 사용자의 자격 증명으로 보호됩니다. 설계와 테스트: [docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md).

## 선택 사항: Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team)은 하나의 Codex 대화에서 여러 Claude Code session을 관리하는 별도의 공개 Codex skill입니다. Codex에서 `$codex-dev-team`으로 호출합니다. Codex는 목표와 범위를 관리하고 사용 시나리오에 따라 인수 확인을 하며, Claude는 방법을 스스로 선택하고 이 플러그인으로 구현, 테스트, 리뷰를 수행합니다.

선택 사항이며 sd0x-dev-flow를 설치해도 함께 설치되지 않습니다. 사용하려면 **모든 대상 프로젝트에 이 harness가 필요합니다**. 각 프로젝트에 Claude Code 플러그인을 설치하고 `/project-setup`을 실행하세요. `npx skills add`로 skill만 설치하는 것으로는 충분하지 않습니다.

## 이 harness가 하는 일

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html)은 LLM 모델 자체를 학습시키는 것이 아니라, LLM 주변의 모든 것 — tool loop, context 관리, hook, 상태 머신, 안전 레이어 — 을 엔지니어링하는 분야입니다. Mitchell Hashimoto가 2026년 2월에 이 용어를 만들었고, [Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)과 [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html)가 이를 주제로 글을 발표했으며, [arXiv 2603.05344](https://arxiv.org/html/2603.05344v1)가 이를 형식화합니다.

sd0x-dev-flow는 그 reference implementation입니다. 아래 각 행은 harness의 표준 하위 문제를 실제로 연구할 수 있는 코드에 매핑합니다:

| # | Harness 하위 문제 | sd0x-dev-flow 구현 | 코드 근거 |
|---|-------------------|---------------------|-----------|
| 1 | **Tool loop 제어** | 종결 완료 불변식 — 변경 클래스가 요구하는 모든 gate는 마지막 편집 이후 통과해야 하며, 언제 어떻게 실행할지는 모델이 선택 | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest 기반 reminder 상태** | 코드와 문서의 verdict는 모델이(`review-state.js note <plane> <pass\|fail>`), precommit 결과는 runner가 기록하며, 모두 tree digest에 바인딩됩니다 — 편집하면 digest가 바뀌므로 해당 plane의 reminder가 다시 열립니다; gate sentinel(`✅ Ready` / `## Overall: ✅ PASS`)은 동작 레이어 신호로 유지 | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md) (§ Gate Sentinels, § Enforcement) |
| 3 | **Context 압축 후 복구** | SessionStart(compact) 이후 git baseline(브랜치 + 미커밋 파일)과 미완료 gate reminder를 재주입 | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptor** | 5가지 hook event type을 7개 스크립트로 디스패치 — 4개의 권고형 reminder hook, 1개의 자동 포매터, 2개의 차단형 가드(민감 경로 편집, 잘못 실행된 Codex dispatch)(SessionStart는 추가로 `scripts/namespace-hint.sh`를 실행): PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/) (7개 스크립트) + [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **도구 권한 사전 승인** | Skill frontmatter의 `allowed-tools`는 확인 없이 쓸 수 있는 도구를 나열할 뿐 다른 도구를 막지 않음 — 예: `/ask`는 Edit/Write를 사전 승인하지 않음 | 공개된 103개 skill 중 95개가 `allowed-tools`를 선언 |
| 6 | **Defense-in-depth 안전장치** | 설치된 git 레벨 가드는 그대로 강제됩니다 — commit-msg-guard는 `/codex-setup init`으로 설치한 곳에서 작동하고(Claude 플러그인과 `/project-setup`으로는 설치되지 않음), `/dev/tty`를 통한 pre-push-gate는 opt-in한 경우에 작동합니다; 편집 시점의 pre-edit-guard는 민감 경로 편집을 여전히 차단하고(보안 가드이며 워크플로 강제가 아님 — `jq`가 필요하며, jq가 없으면 가드가 작동하지 않음), Stop hook은 reminder를 출력합니다 — 되돌릴 수 없는 동작을 막는 레이어는 강제력을 유지하고, 리뷰 레이어는 의도적으로 권고형이 되었습니다 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator 분리** | Codex가 Claude의 결과물을 리뷰하며 저장소를 직접 조사 — 결론을 건네받아 승인만 하는 일은 없음 | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md) (Review Dispatch) |
| 8 | **점진적 진행 추적** | 증거 기반 정체 규율: finding을 하나도 닫지 못한 리뷰 라운드가 3회 연속되면 — 모델이 아직 열린 항목을 적고 `review-state.js loop`가 셉니다 — 구조화된 정체(stall) 분류와 한 번의 제한된 조정을 트리거합니다. Tier별 라운드 예산 (기본 6 / 15 / 30, 3–50으로 오버라이드 가능) 은 폭주 방지용 백스톱으로 물러나며, 첫 상한 도달 시에도 같은 진단을 수행하고, human exit는 열거되어 있음 | [`rules/auto-loop.md`](rules/auto-loop.md) (§ Stall Detection and Diagnosis; 자세한 내용은 `skills/codex-code-review/references/loop-diagnostics.md`) |
| 9 | **Human-in-the-loop 안전 게이트** | 모든 `/push-ci` push 전 `AskUserQuestion` 승인 — Goal publish 또는 Task publish(둘 다 검사 통과 아래 보호되지 않은 브랜치로 하는 일반 push로, 전자는 채택된 `goal_publish: draft` 정책 아래 사용자가 설정한 goal, 후자는 종착점으로 Draft PR을 선택한 작업)가 적용되는 경우를 제외하면 항상 필요하며, opt-in인 `pre-push` hook이 없거나 hook이 묻지 않는 경우에는 그것이 인가의 전부입니다. hook이 설치되어 있으면 두 경우에 `/dev/tty`로 묻습니다: 보호 브랜치로의 push, 그리고 다른 사람이 가지고 있을 수 있는 ref를 다시 쓰는 push(unshared 확인). lease 없는 non-fast-forward push는 그 둘보다 먼저 거부됩니다 | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **자기 개선 루프** | 지적 → lesson 기록 → 3회 이상 재발 시 rule로 승격 | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | 측정된 시작 시 핵심(Anchor Register, 게이트, tier, contract 색인)과, 해당 상황에서 읽는 contract에 둔 세부 절차. 읽기에 실패하면 관할하는 작업이 멈춥니다([왜 v5인가](#왜-v5인가)) | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md) (§ Contract Triggers) |

각 행은 그것을 구현한 코드로 연결되므로, 이 저장소는 단순한 도구가 아니라 연구 대상으로도 활용할 수 있습니다.

## 아키텍처

각각 하나의 관심사를 소유하는 6개 레이어:

| 레이어 | 소유 범위 |
|--------|-----------|
| **Skills** | 온디맨드로 로드되는 capability — 동사 역할 (`/feature-dev`, `/codex-review-fast`, …) |
| **Model** | 경로: 배치, 타이밍, 리뷰 깊이 상향, Default tier 이탈 |
| **Rules** | tier화된 계약 (Anchor / Default / Guidance): 작은 핵심은 매 세션 로드되고, 경로 지정 규칙은 일치하는 파일에서 로드되며, 세부 절차는 필요할 때 읽는 contract에 있습니다([왜 v5인가](#왜-v5인가)) |
| **Hooks + state** | Reminder + `[AUTO_LOOP_STATE]` 사실, digest 기반 verdict 기록, compaction을 넘어서는 복구 |
| **Codex** | 독립 리뷰 — 저장소를 직접 조사하며, 결론을 건네받지 않음 |
| **Scripts + agents** | 결정론적 검사 (precommit, guard)와 격리된 서브에이전트 |

고급 아키텍처에 대한 자세한 내용(agentic control stack, context 아키텍처, 제어 루프의 실패 모드, 샌드박스 규칙)은 [docs/architecture.md](docs/architecture.md)를 참고하세요. source of truth는 여전히 `rules/auto-loop.md`와 `rules/discretion.md`입니다.

## 기여

PR 환영합니다. 다음 사항을 지켜주세요:

1. 기존 네이밍 컨벤션 준수 (kebab-case)
2. 스킬에 `When to Use` / `When NOT to Use` 포함
3. 위험한 작업에는 `disable-model-invocation: true` 추가
4. 제출 전 Claude Code로 테스트

## 라이선스

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
