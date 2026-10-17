<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · **简体中文** · [日本語](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ja.md) · [한국어](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ko.md) · [Español](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_es.md) · [Português (Brasil)](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_pt-BR.md) · [हिन्दी](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_hi.md)

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### 在你睡觉时替你投递求职申请的 AI。

**找到适合你的职位。为每个职位量身定制简历。在你自己的浏览器中填写并提交表单。持续跟进。醒来时，报告已经在等你。**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[试一试](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [为什么](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [工作原理](https://github.com/ajstars1/ai-job-apply#how-it-works) · [速度与成本](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [在 Agent 中使用](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [常见问题](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply 像 ATS 一样读取简历、拒绝夸大的描述，并按匹配度为职位排序" width="860" />

</div>

> [!IMPORTANT]
> **量身定制，绝不编造。** 每份申请都会针对对应职位重写，而每一行依然来自你的真实经历：检查器会拦截你的履历中没有的数字、头衔和范围词（“solo”、“led”）。无论面试还是背景调查，都不会露馅。

## 10 秒内用你的简历试一试

无需账号，无需 API key，无需任何配置：

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

你会看到申请人跟踪系统眼中的简历，以及你缺少该职位的哪些关键词。`--job` 也接受 Greenhouse 或 Lever 链接，或包含职位描述的 `.txt` 文件。

## 为什么还要再做一个求职工具？

投递本身已经成了一份工作。拿到一次面试要投几十份申请，而每一份都需要定制的简历和单独的表单。你的晚上和周末就这样没了。

ai-job-apply 会在夜里替你完成这些工作。和那些把同一份通用简历到处乱投的机器人不同，**每份申请都针对对应职位量身定制，而且每一行依然真实。**

| | 自动投递机器人 | AI 简历写手 | **ai-job-apply** |
|---|---|---|---|
| 挑选你匹配的职位 | ✗ 拼数量 | ✗ | ✓ 按真实关键词匹配度排序，标出硬性门槛 |
| 按职位定制 | 模板 | ✓ | ✓ 最相关的事实排在最前 |
| 可能编造技能或数字 | 经常 | 经常 | **绝不：检查器会拦截** |
| 对实际 PDF 做 ATS 检查 | ✗ | 有时 | ✓ 文本层、联系方式、关键词覆盖率 |
| 替你投递 | ✓ | ✗ | ✓ 在你自己的浏览器中，由你批准 |
| 跟踪回复和跟进 | ✗ | ✗ | ✓ 读取你的收件箱，基于规则 |
| 你的数据 | 他们的服务器 | 他们的服务器 | 你的电脑 |

## 工作原理

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **你的履历是一本事实账本。** 一份 YAML 档案，其中每个要点都是一条带有 `id` 和 `source` 的事实（“repo acme/dispatch”、“Q1 ops report”、“confirmed by me”）。
2. **发现。** 读取你关注的公司招聘板（Ashby、Greenhouse、Lever）的公开职位 API，按职位名称、远程与地点、发布时间和薪资下限筛选，再按你的履历对每个职位的覆盖程度为剩余职位排序。“必须常驻美国”、“每周 3 天到岗”、“需要安全许可”等要求会被标出，而不是悄悄投递。
3. **定制。** 你的 Agent 会拿到一份已按该职位排好序的简历（逐条计算 BM25 相关度），再进行改写。每个要点仍会引用其所依据的事实。
4. **检查。** 声明检查器将数字、单位、范围词（“solo”、“led”、“architected”）和链接与所引用的事实进行比对。如果你的事实写的是 14 个工具，“构建了一个拥有 30 个工具的 Agent”就不会被渲染。永远不会。
5. **渲染并回读。** Typst 排版生成 PDF，然后像 ATS 那样读取 PDF 的文本层：姓名、邮箱、电话、章节标题、阅读顺序，以及分为三类的关键词覆盖情况：已覆盖、**建议添加（你的履历可以支撑）**、**真实差距（绝不声称）**。
6. **投递**：通过 [pilot-browser](https://github.com/ajstars1/pilot-browser) 在你自己的浏览器中进行，采用你设定的审批模式。只有在网站确认后才会记录为“已投递”。
7. **跟踪。** 通过你的 Agent 的邮件工具读取收件箱中的回复，按规则分类（面试、测评、拒信、offer），再提交给你批准。7 天没有动静就该跟进，最多提醒两次。

## 快速，且节省 AI 额度

机械性工作以普通代码运行，因此你的 Agent 只在写作上消耗 token。

| 步骤 | 成本 |
|---|---|
| 对来自 76 个公司招聘板的 6,221 个职位排序 | 20 s，**0 LLM token** |
| 对照职位对 PDF 进行 ATS 检查 | 0.6 s，**0 LLM token** |
| 按职位为简历要点排序（BM25） | 毫秒级，**0 LLM token** |
| 对求职邮件分类 | 规则，**0 LLM token** |
| 读取职位 | `detail: "brief"` 只返回要求条目 |
| 职位数据 | 只抓取一次，在各工具间缓存 30 分钟 |

关键词匹配会把每段文本一次性索引为 n-gram 计数，此后每次查找都只是一次哈希表命中；相关度采用 BM25，也就是大多数搜索引擎背后的评分函数。

## 在你的 Agent 中使用

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

然后提问：*“帮我找我匹配的远程 AI 工程师职位，为前三个定制简历并投递。”*

**Cursor、Windsurf、Claude Desktop** 以及任何使用 JSON 配置的 MCP 客户端：

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

[`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills) 中为 Claude Code 提供了两个 skill：**job-apply**（完整闭环：回复、跟进、发现、投递，并对高匹配职位进行一次全新上下文的复查）和 **interview-coach**（差距分析、引用你的事实的故事库、模拟面试）。

| 工具 | 功能 |
|---|---|
| `profile_get` | 你的事实（含 id 和来源）、技能、偏好、标准答案 |
| `jobs_discover` | 你关注的招聘板上与你匹配的职位，按关键词匹配度排序，并列出差距和硬性门槛 |
| `job_fetch` | 一个职位（完整或摘要）、其表单问题、雇主的 AI 政策，以及你的匹配度 |
| `resume_base` | 基于你的事实生成的简历，按职位排序并裁剪到要点数量上限内 |
| `resume_check` | 声明检查器 |
| `resume_render` | 检查、排版并以 ATS 方式读取 PDF；拒绝无依据的声明 |
| `text_check` | 对照你的事实检查求职信或表单回答 |
| `application_record` / `applications_list` | 投递跟踪：`applied`、`needs_you`、`skipped`、`interview`、`offer`… |
| `followups_due` | 需要跟进的申请，最早的排在前面 |
| `inbox_query` / `inbox_match` | 用于查找回复的邮件搜索，以及基于规则的状态建议 |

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

## 你的档案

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

完整示例见 [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml)。标准表单答案（离职通知期、工作许可、薪资…）放在 `answers` 中，每条都附带来源。档案无法回答的必答问题绝不会被猜测：该职位会被标记为 `needs_you`，并附上这个问题。

## 常见问题

**这是海量自动投递机器人吗？** 不是。它只投递通过你筛选条件的职位，按匹配度排序，并由你选择审批模式。如果雇主禁止 AI 辅助申请，它会跳过该职位。

**支持 LinkedIn 或 Indeed 吗？** 不做自动化：它们的条款禁止这样做。职位发现使用公司招聘板（Ashby、Greenhouse、Lever）的公开 API、Hacker News “Who is hiring?” 以及 freehire.me。

**它会把我的简历写得比实际的我更好吗？** 它只能改写你记录下来的事实，并拒绝这些事实中不包含的数字、头衔和范围词。你确实具备但缺失的关键词会作为建议给出；你不具备的会列为差距。

**费用是多少？** 免费。开源，无需 API key，无需服务器。唯一的成本是你的 Agent 自身的用量，而这些工具会让它保持在很低的水平。

**我的数据在哪里？** 在你的电脑上：你的档案、简历、跟踪记录和收件箱状态都是 `~/.ai-job-apply/` 下的普通文件。

## 库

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

检查器和匹配器也单独发布为 `ai-job-apply-core`，带 ATS 检查的渲染功能则发布为 `ai-job-apply-render`。

## 路线图

- [x] 事实账本和声明检查器
- [x] Typst 渲染、ATS 回读和关键词覆盖率
- [x] MCP server 和 CLI，通过 pilot-browser 在 Ashby 和 Greenhouse 上真实投递
- [x] 覆盖公司招聘板、HN 和 freehire.me 的职位发现，按匹配度排序
- [x] 跟进和收件箱状态同步
- [ ] Workday、SmartRecruiters 和 Workable 适配器
- [ ] 求职信渲染
- [ ] 给招聘经理的外联草稿

**不会做：** 自动化 LinkedIn 或 Indeed，编造或“润色”经历，或无视明确要求不接受 AI 生成申请的职位。

## 参与贡献

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

欢迎提交 issue 和 pull request，尤其是新的 ATS 适配器和你所在领域的词库术语。如果 ai-job-apply 帮你拿到了面试，点一个 ⭐ 能帮助其他求职者找到它。

## 许可证

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
