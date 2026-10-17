<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · [简体中文](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_zh-CN.md) · [日本語](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ja.md) · **한국어** · [Español](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_es.md) · [Português (Brasil)](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_pt-BR.md) · [हिन्दी](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_hi.md)

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### 당신이 자는 동안 대신 채용 공고에 지원해 주는 AI.

**나에게 맞는 공고를 찾습니다. 공고마다 이력서를 맞춤 작성합니다. 내 브라우저에서 지원서 양식을 채우고 제출합니다. 후속 연락까지 챙깁니다. 아침에 일어나면 리포트가 기다리고 있습니다.**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[사용해 보기](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [왜 만들었나](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [작동 방식](https://github.com/ajstars1/ai-job-apply#how-it-works) · [속도와 비용](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [에이전트에서 사용하기](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [자주 묻는 질문](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply가 ATS처럼 이력서를 읽고, 부풀린 주장을 거부하고, 적합도에 따라 채용 공고를 정렬하는 모습" width="860" />

</div>

> [!IMPORTANT]
> **맞춤은 하되, 지어내지는 않습니다.** 모든 지원서는 공고에 맞게 다시 쓰이지만, 모든 줄은 여전히 실제 경험에서 나옵니다: 검사기는 기록에 없는 숫자, 직함, 범위를 나타내는 단어("solo", "led")를 차단합니다. 면접에서도, 신원 조회에서도 들통날 일이 없습니다.

## 10초 만에 내 이력서로 시험해 보기

계정도, API 키도, 설정도 필요 없습니다:

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

지원자 추적 시스템이 읽는 방식 그대로 이력서를 보고, 공고의 키워드 중 무엇이 빠졌는지 확인할 수 있습니다. `--job`에는 Greenhouse나 Lever 링크, 또는 공고 내용이 담긴 `.txt` 파일도 넣을 수 있습니다.

## 왜 또 다른 구직 도구인가요?

지원하는 일 자체가 직업이 되어 버렸습니다. 면접 한 번을 잡으려면 수십 곳에 지원해야 하고, 지원할 때마다 맞춤 이력서와 별도의 양식을 요구합니다. 그렇게 저녁과 주말이 사라집니다.

ai-job-apply가 그 일을 밤사이 대신 해 줍니다. 똑같은 일반 이력서 한 장을 여기저기 뿌리는 봇과 달리, **모든 지원서는 공고에 맞춰 작성되고, 모든 줄은 여전히 사실입니다.**

| | 자동 지원 봇 | AI 이력서 작성기 | **ai-job-apply** |
|---|---|---|---|
| 맞는 공고 선별 | ✗ 물량 위주 | ✗ | ✓ 실제 키워드 적합도로 순위, 결격 조건 표시 |
| 공고별 맞춤화 | 템플릿 | ✓ | ✓ 가장 관련 있는 사실을 먼저 |
| 기술이나 숫자를 지어낼 수 있음 | 자주 | 자주 | **절대 없음: 검사기가 차단** |
| 실제 PDF의 ATS 검사 | ✗ | 가끔 | ✓ 텍스트 레이어, 연락처, 키워드 커버리지 |
| 대신 지원 | ✓ | ✗ | ✓ 내 브라우저에서, 내가 승인 |
| 답장과 후속 연락 추적 | ✗ | ✗ | ✓ 받은편지함에서, 규칙 기반 |
| 데이터 위치 | 업체 서버 | 업체 서버 | 내 컴퓨터 |

## 작동 방식

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **기록은 사실 원장입니다.** YAML 프로필로, 모든 항목은 `id`와 `source`("repo acme/dispatch", "Q1 ops report", "confirmed by me")를 가진 사실입니다.
2. **탐색.** 관심 등록한 회사 채용 보드(Ashby, Greenhouse, Lever)의 공개 채용 API를 읽고, 직무명, 원격 근무와 위치, 게시 기간, 최저 급여로 거른 뒤, 남은 공고를 내 기록이 각 공고를 얼마나 커버하는지에 따라 순위를 매깁니다. "미국 거주 필수", "주 3일 출근", "보안 인가 필요" 같은 조건은 조용히 지원되지 않고 표시됩니다.
3. **맞춤화.** 에이전트는 공고에 맞게 이미 정렬된 이력서(항목별 BM25 관련도)를 받아 문장을 다듬습니다. 모든 항목은 여전히 근거가 되는 사실을 인용합니다.
4. **검사.** 주장 검사기가 숫자, 단위, 범위를 나타내는 단어("solo", "led", "architected"), 링크를 인용된 사실과 대조합니다. 사실에는 도구 14개라고 되어 있는데 "도구 30개짜리 에이전트 구축"이라고 쓰면 렌더링되지 않습니다. 절대로.
5. **렌더링하고 다시 읽기.** Typst가 PDF를 조판한 다음, ATS가 읽는 방식으로 PDF의 텍스트 레이어를 읽습니다: 이름, 이메일, 전화번호, 섹션 제목, 읽기 순서, 그리고 세 갈래로 나눈 키워드 커버리지: 충족, **추가 가능(기록이 뒷받침함)**, **실제 격차(절대 주장하지 않음)**.
6. **지원**은 [pilot-browser](https://github.com/ajstars1/pilot-browser)를 통해 내 브라우저에서, 내가 정한 승인 모드로 진행됩니다. "지원 완료"는 사이트가 확인했을 때만 기록됩니다.
7. **추적.** 답장은 에이전트의 메일 도구로 받은편지함에서 읽어 규칙에 따라 분류(면접, 과제 평가, 불합격, 오퍼)한 뒤 승인을 요청합니다. 7일간 소식이 없으면 후속 연락 시점이 되며, 재촉은 최대 두 번입니다.

## 빠르고, AI 크레딧도 아껴 줍니다

기계적인 작업은 일반 코드로 실행되므로, 에이전트는 글을 쓸 때만 토큰을 씁니다.

| 단계 | 비용 |
|---|---|
| 76개 회사 채용 보드의 공고 6,221건 순위 매기기 | 20 s, **LLM 토큰 0** |
| 공고 대비 PDF ATS 검사 | 0.6 s, **LLM 토큰 0** |
| 공고에 맞게 이력서 항목 정렬(BM25) | 밀리초, **LLM 토큰 0** |
| 지원 관련 이메일 분류 | 규칙, **LLM 토큰 0** |
| 공고 읽기 | `detail: "brief"`는 요건 항목만 반환 |
| 공고 데이터 | 한 번만 가져와 도구 간에 30분 동안 캐시 |

키워드 매칭은 각 텍스트를 한 번만 n-gram 빈도로 색인하므로, 그 이후의 조회는 모두 해시맵 한 번 조회로 끝납니다. 관련도는 대부분의 검색 엔진이 사용하는 점수 함수인 BM25로 계산합니다.

## 에이전트에서 사용하기

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

그다음 이렇게 요청하세요: *"나에게 맞는 원격 AI 엔지니어 공고를 찾아서, 상위 3개에 맞게 이력서를 다듬고 지원해 줘."*

**Cursor, Windsurf, Claude Desktop** 및 JSON 설정을 쓰는 모든 MCP 클라이언트:

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

Claude Code용으로 [`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills)에 두 가지 스킬이 있습니다: **job-apply**(답장, 후속 연락, 탐색, 지원까지 전체 루프. 적합도가 높은 공고는 새 컨텍스트로 한 번 더 검토)와 **interview-coach**(격차 분석, 내 사실을 인용하는 스토리 뱅크, 모의 면접).

| 도구 | 기능 |
|---|---|
| `profile_get` | id와 출처가 달린 사실, 기술, 선호 조건, 표준 답변 |
| `jobs_discover` | 관심 보드에서 맞는 공고. 키워드 적합도 순이며 격차와 결격 조건 포함 |
| `job_fetch` | 공고(전체 또는 요약), 지원서 질문, 고용주의 AI 정책, 내 적합도 |
| `resume_base` | 사실로 만든 이력서. 공고에 맞게 정렬하고 항목 수 한도에 맞춰 줄임 |
| `resume_check` | 주장 검사기 |
| `resume_render` | PDF를 검사, 조판하고 ATS처럼 읽음. 근거 없는 주장은 거부 |
| `text_check` | 커버레터나 양식 답변을 사실과 대조 |
| `application_record` / `applications_list` | 트래커: `applied`, `needs_you`, `skipped`, `interview`, `offer`… |
| `followups_due` | 재촉할 지원 건. 오래된 순 |
| `inbox_query` / `inbox_match` | 답장을 찾는 메일 검색과 규칙 기반 상태 제안 |

## CLI

```bash
ai-job-apply ats resume.pdf [--job <url|file.txt>]   # ATS read + keyword coverage, no profile needed
ai-job-apply init                                     # start your fact ledger
ai-job-apply check resume.pdf                         # find claims your record doesn't support
ai-job-apply render [out.pdf]                         # a resume from every fact
ai-job-apply boards add ashby:acme https://jobs.lever.co/beta
ai-job-apply boards import-hn --months 2              # boards from HN "Who is hiring?"
ai-job-apply boards import-freehire "ai engineer" --remote   # boards behind freehire.me results
ai-job-apply discover [--queue] [--preferred] [--limit N]
ai-job-apply followups [--days 7]
ai-job-apply report                                   # today: applied, needs you, skipped, follow-ups
```

## 내 프로필

```yaml
basics:
  name: Alex Rivera
  email: alex@example.com
  links: [{ label: GitHub, url: "https://github.com/alex-rivera" }]
work:
  - id: acme
    company: Acme Logistics
    position: Senior Software Engineer
    start: "2023-02"
    facts:
      - id: acme-dispatch-agent
        text: Built a dispatch agent with 14 tools; it handled 2,300 shipments in its first quarter.
        source: "repo acme/dispatch, src/agent/tools.ts; Q1 2025 ops report"
skills:
  - { name: AI, keywords: [tool calling, RAG, evals, MCP] }
preferences:
  remoteOnly: true
  search: { titles: [engineer], exclude: [manager, intern], prefer: [AI, agent], regions: [EMEA] }
answers:
  notice-period: { text: "Four weeks", source: "employment contract" }
```

전체 예시는 [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml)에 있습니다. 표준 양식 답변(퇴사 통보 기간, 취업 자격, 보상…)은 `answers`에 각각 출처와 함께 둡니다. 프로필로 답할 수 없는 필수 질문은 절대 추측하지 않습니다: 해당 공고는 그 질문과 함께 `needs_you`로 표시됩니다.

## 자주 묻는 질문

**대량 자동 지원 봇인가요?** 아니요. 필터를 통과한 공고에만 지원하고, 적합도로 순위를 매기며, 승인 모드는 직접 고릅니다. 고용주가 AI를 활용한 지원을 금지한 공고는 건너뜁니다.

**LinkedIn이나 Indeed는요?** 자동화하지 않습니다: 이용 약관에서 금지하기 때문입니다. 탐색에는 회사 채용 보드(Ashby, Greenhouse, Lever)의 공개 API, Hacker News "Who is hiring?", freehire.me를 사용합니다.

**이력서를 실제의 나보다 더 좋게 포장하나요?** 직접 적어 둔 사실의 표현만 바꿀 수 있고, 그 사실에 없는 숫자, 직함, 범위를 나타내는 단어는 거부합니다. 실제로 갖고 있지만 빠진 키워드는 제안되고, 갖고 있지 않은 키워드는 격차로 표시됩니다.

**비용은 얼마인가요?** 없습니다. 오픈 소스이고, API 키도 서버도 필요 없습니다. 유일한 비용은 에이전트 자체의 사용량이며, 도구들이 이를 작게 유지합니다.

**데이터는 어디에 있나요?** 내 컴퓨터에 있습니다: 프로필, 이력서, 트래커, 받은편지함 상태는 모두 `~/.ai-job-apply/` 안의 일반 파일입니다.

## 라이브러리

```ts
import { checkText, keywordCoverage, loadProfile } from 'ai-job-apply';

const loaded = await loadProfile('profile.yaml');
if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
const { profile } = loaded;
checkText(profile, 'Architected the platform solo; 3,000+ commits.');
// → number: "3,000+ commits" isn't supported · scope: "solo" claims more credit than your profile supports
keywordCoverage(postingText, resumeText, profile);
// → { covered: [...], addable: [...], gaps: [...], score, fit }
```

검사기와 매처는 `ai-job-apply-core`로도 따로 배포되며, ATS 검사를 포함한 렌더링은 `ai-job-apply-render`로 배포됩니다.

## 로드맵

- [x] 사실 원장과 주장 검사기
- [x] Typst 렌더링, ATS 재판독, 키워드 커버리지
- [x] MCP 서버와 CLI, pilot-browser를 통한 Ashby 및 Greenhouse 실제 지원
- [x] 회사 채용 보드, HN, freehire.me 전반의 탐색과 적합도 순위
- [x] 후속 연락과 받은편지함 상태 동기화
- [ ] Workday, SmartRecruiters, Workable 어댑터
- [ ] 커버레터 렌더링
- [ ] 채용 매니저에게 보낼 연락 초안

**하지 않는 것:** LinkedIn이나 Indeed 자동화, 경험 날조나 "부풀리기", AI 생성 지원서를 받지 않는다고 밝힌 공고 무시.

## 기여하기

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

이슈와 풀 리퀘스트를 환영합니다. 특히 새로운 ATS 어댑터와 여러분 분야의 용어집 항목을 기다립니다. ai-job-apply 덕분에 면접 기회를 얻었다면, ⭐ 하나가 다른 구직자들이 이 도구를 찾는 데 도움이 됩니다.

## 라이선스

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
