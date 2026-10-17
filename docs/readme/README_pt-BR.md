<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · [简体中文](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_zh-CN.md) · [日本語](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ja.md) · [한국어](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ko.md) · [Español](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_es.md) · **Português (Brasil)** · [हिन्दी](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_hi.md)

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### A IA que se candidata a vagas por você enquanto você dorme.

**Encontra vagas que combinam com você. Adapta seu currículo para cada uma. Preenche e envia os formulários no seu próprio navegador. Faz o follow-up. Você acorda com um relatório.**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[Experimente](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [Por quê](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [Como funciona](https://github.com/ajstars1/ai-job-apply#how-it-works) · [Velocidade e custo](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [Use pelo seu agente](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [Perguntas frequentes](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply lendo um currículo como um ATS, recusando afirmações infladas e classificando vagas por compatibilidade" width="860" />

</div>

> [!IMPORTANT]
> **Adaptado, nunca inventado.** Cada candidatura é reescrita para a vaga, e cada linha continua vindo da sua experiência real: um verificador bloqueia números, cargos e palavras de escopo ("solo", "led") que o seu histórico não contém. Nada desmorona na entrevista nem na checagem de antecedentes.

## Teste no seu currículo em 10 segundos

Sem conta, sem API key, nada para configurar:

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

Você vê seu currículo do jeito que um sistema de rastreamento de candidatos o lê, e quais palavras-chave da vaga estão faltando. `--job` também aceita um link do Greenhouse ou do Lever, ou um arquivo `.txt` com a vaga.

## Por que mais uma ferramenta de vagas?

Se candidatar virou um trabalho por si só. São dezenas de candidaturas para conseguir uma entrevista, e cada uma pede um currículo adaptado e um formulário próprio. Lá se vão suas noites e seus fins de semana.

O ai-job-apply faz esse trabalho por você, durante a noite. Diferente dos bots que espalham o mesmo currículo genérico por todo lado, **cada candidatura é adaptada à vaga, e cada linha continua sendo verdade.**

| | Bots de candidatura automática | Redatores de currículo com IA | **ai-job-apply** |
|---|---|---|---|
| Escolhe vagas que combinam com você | ✗ volume | ✗ | ✓ classificadas por compatibilidade real de palavras-chave, com impeditivos sinalizados |
| Adapta para cada vaga | template | ✓ | ✓ os fatos mais relevantes primeiro |
| Pode inventar uma habilidade ou um número | com frequência | com frequência | **nunca: um verificador bloqueia** |
| Checagem ATS do PDF real | ✗ | às vezes | ✓ camada de texto, dados de contato, cobertura de palavras-chave |
| Se candidata por você | ✓ | ✗ | ✓ no seu próprio navegador, com a sua aprovação |
| Acompanha respostas e follow-ups | ✗ | ✗ | ✓ pela sua caixa de entrada, baseado em regras |
| Seus dados | servidores deles | servidores deles | sua máquina |

## Como funciona

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **Seu histórico é um registro de fatos.** Um perfil YAML em que cada bullet é um fato com um `id` e um `source` ("repo acme/dispatch", "relatório de operações do Q1", "confirmado por mim").
2. **Descobrir.** Lê as APIs públicas de vagas dos portais de empresas que você acompanha (Ashby, Greenhouse, Lever), filtra por cargo, remoto e localização, idade da vaga e piso salarial, e então classifica o que sobra pelo quanto de cada vaga o seu histórico cobre. "Precisa morar nos EUA", "3 dias no escritório" e "exige habilitação de segurança" são sinalizados, e não recebem candidatura em silêncio.
3. **Adaptar.** Seu agente recebe um currículo já ordenado para a vaga (relevância BM25 por bullet) e o reescreve. Cada bullet continua citando os fatos em que se baseia.
4. **Verificar.** Um verificador de afirmações compara números, unidades, palavras de escopo ("solo", "led", "architected") e links com os fatos citados. "Construí um agente com 30 ferramentas" quando o seu fato diz 14 ferramentas não é renderizado. Nunca.
5. **Renderizar e ler de volta.** O Typst diagrama o PDF e, em seguida, a camada de texto do PDF é lida do jeito que um ATS lê: nome, e-mail, telefone, títulos de seção, ordem de leitura e cobertura de palavras-chave dividida em três: cobertas, **adicione estas (seu histórico sustenta)** e **lacunas reais (nunca afirmadas)**.
6. **Candidatar-se** via [pilot-browser](https://github.com/ajstars1/pilot-browser) no seu próprio navegador, com o seu modo de aprovação. "Candidatura enviada" só é registrada quando o site confirma.
7. **Acompanhar.** As respostas são lidas da sua caixa de entrada pela ferramenta de e-mail do seu agente, classificadas por regras (entrevista, avaliação, rejeição, oferta) e propostas para a sua aprovação. Os follow-ups vencem após 7 dias sem resposta, no máximo dois lembretes.

## Rápido e leve nos seus créditos de IA

O trabalho mecânico roda como código comum, então seu agente só gasta tokens escrevendo.

| Etapa | Custo |
|---|---|
| Classificar 6,221 vagas de 76 portais de empresas | 20 s, **0 tokens de LLM** |
| Checagem ATS de um PDF em relação a uma vaga | 0.6 s, **0 tokens de LLM** |
| Ordenar os bullets do currículo para uma vaga (BM25) | milissegundos, **0 tokens de LLM** |
| Classificar e-mails de candidatura | regras, **0 tokens de LLM** |
| Ler uma vaga | `detail: "brief"` retorna só os bullets de requisitos |
| Vagas | buscadas uma vez e mantidas em cache por 30 minutos entre ferramentas |

A correspondência de palavras-chave indexa cada texto uma única vez em contagens de n-gramas, então toda consulta depois disso é um acesso a um hash map, e a relevância é o BM25, a função de pontuação por trás da maioria dos mecanismos de busca.

## Use pelo seu agente

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

Depois peça: *"Encontre vagas remotas de AI engineer que combinem comigo, adapte meu currículo para as três melhores e se candidate."*

**Cursor, Windsurf, Claude Desktop** e qualquer cliente MCP com configuração em JSON:

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

Para o Claude Code há duas skills em [`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills): **job-apply** (o ciclo completo: respostas, follow-ups, descoberta e candidatura, com uma revisão em contexto limpo para vagas de alta compatibilidade) e **interview-coach** (análise de lacunas, um banco de histórias que cita seus fatos, entrevistas simuladas).

| Ferramenta | O que faz |
|---|---|
| `profile_get` | Seus fatos com ids e fontes, habilidades, preferências, respostas padrão |
| `jobs_discover` | Vagas compatíveis nos portais que você acompanha, classificadas por compatibilidade de palavras-chave, com lacunas e impeditivos |
| `job_fetch` | Uma vaga (completa ou resumida), as perguntas do formulário, a política de IA do empregador e a sua compatibilidade |
| `resume_base` | Um currículo a partir dos seus fatos, ordenado para uma vaga e cortado para um limite de bullets |
| `resume_check` | O verificador de afirmações |
| `resume_render` | Verifica, diagrama e lê o PDF como um ATS; recusa afirmações sem respaldo |
| `text_check` | Verifica uma carta de apresentação ou resposta de formulário em relação aos seus fatos |
| `application_record` / `applications_list` | O acompanhamento: `applied`, `needs_you`, `skipped`, `interview`, `offer`… |
| `followups_due` | Candidaturas que precisam de um lembrete, das mais antigas para as mais novas |
| `inbox_query` / `inbox_match` | Uma busca de e-mail por respostas e, depois, propostas de status baseadas em regras |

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

## Seu perfil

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

O exemplo completo está em [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml). As respostas padrão de formulário (aviso prévio, autorização de trabalho, remuneração…) ficam em `answers`, cada uma com uma fonte. Uma pergunta obrigatória que o seu perfil não consegue responder nunca é chutada: a vaga é marcada como `needs_you` junto com a pergunta.

## Perguntas frequentes

**Isso é um bot de candidatura em massa?** Não. Ele só se candidata a vagas que passam pelos seus filtros, classifica-as por compatibilidade, e você escolhe o modo de aprovação. Ele pula vagas cujo empregador proíbe candidaturas feitas com ajuda de IA.

**LinkedIn ou Indeed?** Não são automatizados: os termos deles proíbem. A descoberta usa as APIs públicas dos portais de vagas das empresas (Ashby, Greenhouse, Lever), o "Who is hiring?" do Hacker News e o freehire.me.

**Ele vai fazer meu currículo parecer melhor do que eu sou?** Ele só consegue reescrever fatos que você anotou, e recusa números, cargos e palavras de escopo que esses fatos não contêm. Palavras-chave que faltam e que você realmente tem são sugeridas; as que você não tem são listadas como lacunas.

**Quanto custa?** Nada. Código aberto, sem API keys, sem servidor. O único custo é o uso do seu próprio agente, e as ferramentas o mantêm baixo.

**Onde ficam meus dados?** Na sua máquina: seu perfil, currículos, acompanhamento e estado da caixa de entrada são arquivos simples em `~/.ai-job-apply/`.

## Bibliotecas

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

O verificador e o matcher também são publicados separadamente como `ai-job-apply-core`, e a renderização com a checagem ATS como `ai-job-apply-render`.

## Roadmap

- [x] Registro de fatos e verificador de afirmações
- [x] Renderização com Typst, leitura ATS de volta e cobertura de palavras-chave
- [x] Servidor MCP e CLI, candidaturas reais no Ashby e no Greenhouse via pilot-browser
- [x] Descoberta em portais de empresas, HN e freehire.me, classificada por compatibilidade
- [x] Follow-ups e sincronização de status pela caixa de entrada
- [ ] Adaptadores para Workday, SmartRecruiters e Workable
- [ ] Renderização de cartas de apresentação
- [ ] Rascunhos de mensagens para gestores de contratação

**Não vai fazer:** automatizar LinkedIn ou Indeed, inventar ou "melhorar" experiência, nem ignorar vagas que pedem candidaturas sem conteúdo gerado por IA.

## Como contribuir

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

Issues e pull requests são bem-vindos, especialmente novos adaptadores de ATS e termos de léxico da sua área. Se o ai-job-apply ajudou você a conseguir entrevistas, uma ⭐ ajuda outras pessoas em busca de emprego a encontrá-lo.

## Licença

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
