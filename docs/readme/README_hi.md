<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · [简体中文](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_zh-CN.md) · [日本語](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ja.md) · [한국어](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ko.md) · [Español](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_es.md) · [Português (Brasil)](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_pt-BR.md) · **हिन्दी**

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### वो AI जो आपके सोते वक्त आपके लिए jobs पर apply करता है।

**आपके fit वाली jobs ढूंढता है। हर job के लिए आपका resume tailor करता है। आपके अपने browser में forms भरता और submit करता है। Follow up करता है। सुबह उठते ही आपके सामने एक report होती है।**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[आज़माएं](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [क्यों](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [कैसे काम करता है](https://github.com/ajstars1/ai-job-apply#how-it-works) · [Speed और cost](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [अपने agent से इस्तेमाल करें](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [FAQ](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply किसी ATS की तरह resume पढ़ते हुए, बढ़ा-चढ़ाकर किए गए दावों को रोकते हुए और jobs को fit के हिसाब से rank करते हुए" width="860" />

</div>

> [!IMPORTANT]
> **Tailored, पर कभी मनगढ़ंत नहीं।** हर application उसकी posting के हिसाब से दोबारा लिखी जाती है, और हर line फिर भी आपके असली experience से आती है: एक checker उन numbers, titles और scope words ("solo", "led") को रोक देता है जो आपके record में नहीं हैं। Interview हो या background check, कहीं पोल नहीं खुलती।

## 10 सेकंड में अपने resume पर आज़माएं

न account, न API key, कुछ भी configure नहीं करना:

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

आप अपना resume वैसे ही देखते हैं जैसे एक applicant tracking system उसे पढ़ता है, और यह भी कि posting के कौन-से keywords आपके resume में missing हैं। `--job` में Greenhouse या Lever का link, या posting वाली `.txt` file भी दे सकते हैं।

## एक और job tool क्यों?

Apply करना ही अपने आप में एक job बन गया है। एक interview पाने के लिए दर्जनों applications भेजनी पड़ती हैं, और हर एक को tailored resume और अपना अलग form चाहिए। आपकी शामें और weekends, सब इसी में चले जाते हैं।

ai-job-apply यह काम रात भर में आपके लिए कर देता है। उन bots की तरह नहीं जो एक ही generic resume हर जगह भेज देते हैं, **हर application उसकी posting के हिसाब से tailor होती है, और हर line फिर भी सच होती है।**

| | Auto-apply bots | AI resume writers | **ai-job-apply** |
|---|---|---|---|
| आपके fit की jobs चुनता है | ✗ बस volume | ✗ | ✓ असली keyword fit से ranked, deal-breakers flagged |
| हर job के लिए tailor करता है | template | ✓ | ✓ सबसे relevant facts पहले |
| कोई skill या number गढ़ सकता है | अक्सर | अक्सर | **कभी नहीं: checker रोक देता है** |
| असली PDF का ATS check | ✗ | कभी-कभी | ✓ text layer, contact details, keyword coverage |
| आपकी तरफ से apply करता है | ✓ | ✗ | ✓ आपके अपने browser में, आपकी approval से |
| Replies और follow-ups track करता है | ✗ | ✗ | ✓ आपके inbox से, rule-based |
| आपका data | उनके servers | उनके servers | आपकी machine |

## कैसे काम करता है

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **आपका record एक fact ledger है।** एक YAML profile जिसमें हर bullet एक fact है, जिसका एक `id` और एक `source` होता है ("repo acme/dispatch", "Q1 ops report", "मैंने confirm किया")।
2. **Discover.** आप जिन company boards को watch करते हैं (Ashby, Greenhouse, Lever), उनकी public job APIs पढ़ता है, title, remote और location, posting कितनी पुरानी है और minimum pay के हिसाब से filter करता है, फिर बची हुई postings को इस हिसाब से rank करता है कि हर posting का कितना हिस्सा आपका record cover करता है। "US में रहना ज़रूरी", "हफ्ते में 3 दिन office", "clearance ज़रूरी" जैसी शर्तें flag होती हैं, चुपचाप apply नहीं होता।
3. **Tailor.** आपके agent को posting के हिसाब से पहले से ordered resume मिलता है (हर bullet की BM25 relevance) और वो उसे नए शब्दों में लिखता है। हर bullet अब भी उन facts को cite करता है जिन पर वो टिका है।
4. **Check.** एक claim checker numbers, units, scope words ("solo", "led", "architected") और links को cite किए गए facts से मिलाता है। आपका fact 14 tools कहता है और line में "30 tools वाला agent बनाया" लिखा है, तो वो render नहीं होगी। कभी नहीं।
5. **Render करें और वापस पढ़ें।** Typst PDF typeset करता है, फिर PDF की text layer को वैसे ही पढ़ा जाता है जैसे ATS पढ़ता है: नाम, email, phone, section headings, reading order, और keyword coverage तीन हिस्सों में: covered, **इन्हें जोड़ें (आपका record इन्हें support करता है)**, और **असली gaps (कभी claim नहीं किए जाते)**।
6. **Apply** [pilot-browser](https://github.com/ajstars1/pilot-browser) के ज़रिए आपके अपने browser में, आपके approval mode के साथ। "Applied" तभी record होता है जब site उसे confirm करती है।
7. **Track.** Replies आपके agent के mail tool के ज़रिए आपके inbox से पढ़े जाते हैं, rules से classify होते हैं (interview, assessment, rejection, offer), और फिर आपकी approval के लिए propose किए जाते हैं। 7 दिन तक कोई जवाब न आए तो follow-up due होता है, ज़्यादा से ज़्यादा दो बार।

## तेज़, और आपके AI credits पर हल्का

Mechanical काम सीधे code से चलता है, इसलिए आपका agent tokens सिर्फ लिखने पर खर्च करता है।

| Step | Cost |
|---|---|
| 76 company boards की 6,221 postings rank करना | 20 s, **0 LLM tokens** |
| किसी posting के सामने PDF का ATS check | 0.6 s, **0 LLM tokens** |
| किसी posting के लिए resume bullets को order करना (BM25) | milliseconds, **0 LLM tokens** |
| Application emails classify करना | rules, **0 LLM tokens** |
| Posting पढ़ना | `detail: "brief"` सिर्फ requirement bullets लौटाता है |
| Postings | एक बार fetch होती हैं, सभी tools के लिए 30 मिनट तक cached |

Keyword matching हर text को एक बार n-gram counts में index करता है, इसलिए उसके बाद हर lookup बस एक hash-map hit है, और relevance BM25 से तय होती है, वही scoring function जो ज़्यादातर search engines के पीछे है।

## अपने agent से इस्तेमाल करें

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

फिर पूछें: *"मेरे fit की remote AI engineer jobs ढूंढो, top तीन के लिए मेरा resume tailor करो और apply कर दो।"*

**Cursor, Windsurf, Claude Desktop** और JSON config वाला कोई भी MCP client:

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

Claude Code के लिए [`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills) में दो skills हैं: **job-apply** (पूरा loop: replies, follow-ups, discovery, apply करना, और high-fit jobs के लिए fresh context में एक review pass) और **interview-coach** (gap analysis, आपके facts को cite करने वाला story bank, mock interviews)।

| Tool | क्या करता है |
|---|---|
| `profile_get` | आपके facts उनके ids और sources के साथ, skills, preferences, standard answers |
| `jobs_discover` | आपके watched boards की fit होने वाली postings, keyword fit से ranked, gaps और deal-breakers के साथ |
| `job_fetch` | एक posting (full या brief), उसके form questions, employer की AI policy, और आपका fit |
| `resume_base` | आपके facts से बना resume, posting के हिसाब से ordered और bullet budget तक trimmed |
| `resume_check` | Claim checker |
| `resume_render` | PDF को check, typeset और ATS की तरह read करता है; unsupported claims को मना कर देता है |
| `text_check` | Cover letter या form answer को आपके facts से check करता है |
| `application_record` / `applications_list` | Tracker: `applied`, `needs_you`, `skipped`, `interview`, `offer`… |
| `followups_due` | जिन applications पर nudge करना है, सबसे पुरानी पहले |
| `inbox_query` / `inbox_match` | Replies के लिए mail search, फिर rule-based status proposals |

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

## आपकी profile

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

पूरा example [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml) में है। Standard form answers (notice period, work authorization, compensation…) `answers` में रहते हैं, हर एक अपने source के साथ। जिस required question का जवाब आपकी profile में नहीं है, उसका जवाब कभी अंदाज़े से नहीं दिया जाता: उस job को question के साथ `needs_you` mark कर दिया जाता है।

## FAQ

**क्या यह mass auto-apply bot है?** नहीं। यह सिर्फ उन्हीं jobs पर apply करता है जो आपके filters पास करती हैं, उन्हें fit के हिसाब से rank करता है, और approval mode आप चुनते हैं। जिन postings में employer AI की मदद से भेजी गई applications मना करता है, उन्हें यह skip कर देता है।

**LinkedIn या Indeed?** Automate नहीं होते: उनकी terms इसकी इजाज़त नहीं देतीं। Discovery company job boards (Ashby, Greenhouse, Lever) की public APIs, Hacker News के "Who is hiring?" और freehire.me का इस्तेमाल करती है।

**क्या यह मेरे resume में मुझे असलियत से बेहतर दिखाएगा?** यह सिर्फ उन्हीं facts को नए शब्दों में लिख सकता है जो आपने खुद लिखे हैं, और ऐसे numbers, titles और scope words मना कर देता है जो उन facts में नहीं हैं। जो keywords missing हैं पर सच में आपके पास हैं, वो suggest होते हैं; जो नहीं हैं, वो gaps में list होते हैं।

**इसकी cost क्या है?** कुछ नहीं। Open source, कोई API key नहीं, कोई server नहीं। Cost सिर्फ आपके अपने agent के usage की है, और tools उसे कम रखते हैं।

**मेरा data कहां है?** आपकी machine पर: आपकी profile, resumes, tracker और inbox state सब `~/.ai-job-apply/` में plain files हैं।

## Libraries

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

Checker और matcher अलग से `ai-job-apply-core` के नाम से भी publish होते हैं, और ATS check वाला rendering `ai-job-apply-render` के नाम से।

## Roadmap

- [x] Fact ledger और claim checker
- [x] Typst rendering, ATS read-back और keyword coverage
- [x] MCP server और CLI, pilot-browser के ज़रिए Ashby और Greenhouse पर live applies
- [x] Company boards, HN और freehire.me पर discovery, fit के हिसाब से ranked
- [x] Follow-ups और inbox status sync
- [ ] Workday, SmartRecruiters और Workable adapters
- [ ] Cover letter rendering
- [ ] Hiring managers के लिए outreach drafts

**ये नहीं करेगा:** LinkedIn या Indeed को automate करना, experience गढ़ना या "बेहतर" बनाना, या उन postings को नज़रअंदाज़ करना जो AI से बनी applications न भेजने को कहती हैं।

## Contribute करें

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

Issues और pull requests का स्वागत है, खासकर नए ATS adapters और आपके field के lexicon terms। अगर ai-job-apply से आपको interviews मिले हैं, तो एक ⭐ दूसरे job seekers को इसे ढूंढने में मदद करता है।

## License

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
