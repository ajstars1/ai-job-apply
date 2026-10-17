<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · [简体中文](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_zh-CN.md) · [日本語](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ja.md) · [한국어](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ko.md) · **Español** · [Português (Brasil)](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_pt-BR.md) · [हिन्दी](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_hi.md)

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### La IA que se postula a empleos por ti mientras duermes.

**Encuentra empleos para los que encajas. Adapta tu currículum para cada uno. Completa y envía los formularios desde tu propio navegador. Hace el seguimiento. Te despiertas con un informe.**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[Pruébalo](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [Por qué](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [Cómo funciona](https://github.com/ajstars1/ai-job-apply#how-it-works) · [Velocidad y costo](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [Úsalo desde tu agente](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [Preguntas frecuentes](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply leyendo un currículum como un ATS, rechazando afirmaciones infladas y ordenando empleos por encaje" width="860" />

</div>

> [!IMPORTANT]
> **Adaptado, nunca inventado.** Cada postulación se reescribe para su anuncio, y cada línea sigue saliendo de tu experiencia real: un verificador bloquea cifras, cargos y palabras de alcance ("solo", "led") que tu historial no contiene. Nada se desmorona en la entrevista ni en la verificación de antecedentes.

## Pruébalo con tu currículum en 10 segundos

Sin cuenta, sin API key, nada que configurar:

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

Ves tu currículum tal como lo lee un sistema de seguimiento de candidatos, y qué palabras clave del anuncio te faltan. `--job` también acepta un enlace de Greenhouse o Lever, o un archivo `.txt` con el anuncio.

## ¿Por qué otra herramienta de empleo?

Postular se ha convertido en un trabajo en sí mismo. Hacen falta decenas de postulaciones para conseguir una entrevista, y cada una pide un currículum adaptado y su propio formulario. Ahí se van tus tardes y tus fines de semana.

ai-job-apply hace ese trabajo por ti, de noche. A diferencia de los bots que reparten el mismo currículum genérico por todas partes, **cada postulación se adapta a su anuncio, y cada línea sigue siendo verdad.**

| | Bots de postulación automática | Redactores de currículum con IA | **ai-job-apply** |
|---|---|---|---|
| Elige empleos para los que encajas | ✗ volumen | ✗ | ✓ ordenados por encaje real de palabras clave, con condiciones excluyentes señaladas |
| Adapta para cada empleo | plantilla | ✓ | ✓ los hechos más relevantes primero |
| Puede inventar una habilidad o una cifra | a menudo | a menudo | **nunca: un verificador lo bloquea** |
| Revisión ATS del PDF real | ✗ | a veces | ✓ capa de texto, datos de contacto, cobertura de palabras clave |
| Postula por ti | ✓ | ✗ | ✓ en tu propio navegador, con tu aprobación |
| Sigue respuestas y recordatorios | ✗ | ✗ | ✓ desde tu bandeja de entrada, basado en reglas |
| Tus datos | sus servidores | sus servidores | tu máquina |

## Cómo funciona

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **Tu historial es un registro de hechos.** Un perfil YAML donde cada viñeta es un hecho con un `id` y un `source` ("repo acme/dispatch", "informe de operaciones del Q1", "confirmado por mí").
2. **Descubrir.** Lee las APIs públicas de empleo de los portales de empresa que sigues (Ashby, Greenhouse, Lever), filtra por cargo, remoto y ubicación, antigüedad del anuncio y salario mínimo, y luego ordena lo que queda según cuánto de cada anuncio cubre tu historial. "Debe residir en EE. UU.", "3 días en oficina" o "se requiere habilitación de seguridad" se señalan; no se postula a ellos en silencio.
3. **Adaptar.** Tu agente recibe un currículum ya ordenado para el anuncio (relevancia BM25 por viñeta) y lo reformula. Cada viñeta sigue citando los hechos en los que se basa.
4. **Verificar.** Un verificador de afirmaciones compara cifras, unidades, palabras de alcance ("solo", "led", "architected") y enlaces con los hechos citados. "Construí un agente de 30 herramientas" cuando tu hecho dice 14 herramientas no se renderiza. Nunca.
5. **Renderizar y releer.** Typst compone el PDF y luego su capa de texto se lee como la lee un ATS: nombre, correo, teléfono, encabezados de sección, orden de lectura y cobertura de palabras clave dividida en tres: cubiertas, **añade estas (tu historial las respalda)** y **brechas reales (nunca afirmadas)**.
6. **Postular** a través de [pilot-browser](https://github.com/ajstars1/pilot-browser) en tu propio navegador, con tu modo de aprobación. "Postulado" se registra solo cuando el sitio lo confirma.
7. **Seguimiento.** Las respuestas se leen de tu bandeja de entrada mediante la herramienta de correo de tu agente, se clasifican con reglas (entrevista, evaluación, rechazo, oferta) y se proponen para tu aprobación. Los recordatorios vencen tras 7 días sin respuesta, con un máximo de dos.

## Rápido y ligero con tus créditos de IA

El trabajo mecánico se ejecuta como código normal, así que tu agente solo gasta tokens en redactar.

| Paso | Costo |
|---|---|
| Ordenar 6,221 anuncios de 76 portales de empresa | 20 s, **0 tokens de LLM** |
| Revisión ATS de un PDF frente a un anuncio | 0.6 s, **0 tokens de LLM** |
| Ordenar las viñetas del currículum para un anuncio (BM25) | milisegundos, **0 tokens de LLM** |
| Clasificar correos de postulaciones | reglas, **0 tokens de LLM** |
| Leer un anuncio | `detail: "brief"` devuelve solo las viñetas de requisitos |
| Anuncios | se descargan una vez y quedan en caché 30 minutos entre herramientas |

La coincidencia de palabras clave indexa cada texto una sola vez en conteos de n-gramas, así que cada consulta posterior es un acceso a un hash map, y la relevancia es BM25, la función de puntuación detrás de la mayoría de los buscadores.

## Úsalo desde tu agente

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

Luego pide: *"Encuentra empleos remotos de AI engineer para los que encaje, adapta mi currículum para los tres mejores y postula."*

**Cursor, Windsurf, Claude Desktop** y cualquier cliente MCP con configuración JSON:

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

Para Claude Code hay dos skills en [`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills): **job-apply** (el ciclo completo: respuestas, recordatorios, descubrimiento y postulación, con una revisión en contexto limpio para empleos de alto encaje) e **interview-coach** (análisis de brechas, un banco de historias que cita tus hechos, entrevistas simuladas).

| Herramienta | Qué hace |
|---|---|
| `profile_get` | Tus hechos con ids y fuentes, habilidades, preferencias, respuestas estándar |
| `jobs_discover` | Anuncios de tus portales seguidos que encajan, ordenados por encaje de palabras clave, con brechas y condiciones excluyentes |
| `job_fetch` | Un anuncio (completo o breve), sus preguntas de formulario, la política de IA del empleador y tu encaje |
| `resume_base` | Un currículum a partir de tus hechos, ordenado para un anuncio y recortado a un límite de viñetas |
| `resume_check` | El verificador de afirmaciones |
| `resume_render` | Verifica, compone y lee el PDF como un ATS; rechaza afirmaciones sin respaldo |
| `text_check` | Verifica una carta de presentación o una respuesta de formulario contra tus hechos |
| `application_record` / `applications_list` | El seguimiento: `applied`, `needs_you`, `skipped`, `interview`, `offer`… |
| `followups_due` | Postulaciones a las que dar un recordatorio, las más antiguas primero |
| `inbox_query` / `inbox_match` | Una búsqueda de correo para encontrar respuestas y luego propuestas de estado basadas en reglas |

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

## Tu perfil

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

El ejemplo completo está en [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml). Las respuestas estándar de formulario (preaviso, permiso de trabajo, compensación…) viven en `answers`, cada una con su fuente. Una pregunta obligatoria que tu perfil no puede responder nunca se adivina: el empleo se marca como `needs_you` junto con la pregunta.

## Preguntas frecuentes

**¿Es un bot de postulación masiva?** No. Solo postula a empleos que pasan tus filtros, los ordena por encaje y tú eliges el modo de aprobación. Omite los anuncios cuyo empleador prohíbe las postulaciones asistidas por IA.

**¿LinkedIn o Indeed?** No se automatizan: sus términos lo prohíben. El descubrimiento usa las APIs públicas de los portales de empleo de empresas (Ashby, Greenhouse, Lever), el "Who is hiring?" de Hacker News y freehire.me.

**¿Hará que mi currículum suene mejor de lo que soy?** Solo puede reformular hechos que tú anotaste, y rechaza cifras, cargos y palabras de alcance que esos hechos no contienen. Las palabras clave que te faltan pero sí tienes se sugieren; las que no, se listan como brechas.

**¿Cuánto cuesta?** Nada. Código abierto, sin API keys, sin servidor. El único costo es el uso de tu propio agente, y las herramientas lo mantienen bajo.

**¿Dónde están mis datos?** En tu máquina: tu perfil, currículums, seguimiento y estado de la bandeja de entrada son archivos simples en `~/.ai-job-apply/`.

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

El verificador y el matcher también se publican por separado como `ai-job-apply-core`, y el renderizado con la revisión ATS como `ai-job-apply-render`.

## Hoja de ruta

- [x] Registro de hechos y verificador de afirmaciones
- [x] Renderizado con Typst, relectura ATS y cobertura de palabras clave
- [x] Servidor MCP y CLI, postulaciones reales en Ashby y Greenhouse mediante pilot-browser
- [x] Descubrimiento en portales de empresa, HN y freehire.me, ordenado por encaje
- [x] Recordatorios y sincronización de estado con la bandeja de entrada
- [ ] Adaptadores para Workday, SmartRecruiters y Workable
- [ ] Renderizado de cartas de presentación
- [ ] Borradores de mensajes para responsables de contratación

**No hará:** automatizar LinkedIn o Indeed, inventar o "mejorar" experiencia, ni ignorar anuncios que piden no recibir postulaciones generadas por IA.

## Contribuir

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

Los issues y pull requests son bienvenidos, sobre todo nuevos adaptadores ATS y términos de léxico para tu área. Si ai-job-apply te ayudó a conseguir entrevistas, una ⭐ ayuda a otras personas que buscan empleo a encontrarlo.

## Licencia

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
