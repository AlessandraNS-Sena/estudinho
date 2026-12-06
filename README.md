# Estudinho (Simulados Módulo 8): exam practice platform

[![Live on Vercel](https://img.shields.io/badge/live-estudinho.vercel.app-E4C1F9?logo=vercel&logoColor=black)](https://estudinho.vercel.app)

A study platform I built for my university's Module 8 exam (Information Systems, Inteli). It plans the week before the test, runs practice exams that diagnose *why* an answer was wrong, and keeps progress in sync between my laptop and my phone.

**Live:** https://estudinho.vercel.app (the interface is in Portuguese). Repository: https://github.com/AlessandraNS-Sena/estudinho

**Full documentation (in Portuguese):** [docs/DOCUMENTACAO.md](docs/DOCUMENTACAO.md): site elements, business rules, UML class, activity and entity-relationship diagrams, API reference, and the study-method research behind each design choice.

## The problem

The exam is multiple choice across five areas (Math, UX, Computing, Business and Leadership), and the wrong options are written to look almost right. My mistakes were not random: I kept picking a *neighbouring concept*, a *half-truth* or an *over-generalisation*. Rereading notes did not fix that. I needed to:

1. practise in small daily doses, mixing topics (interleaving);
2. see which kind of trap caught me, not only that I was wrong;
3. bring wrong answers back on later days (spaced repetition);
4. fit study blocks around classes and appointments I already had.

## Requirements

### Functional

| ID | Requirement | How it is met |
|---|---|---|
| FR-01 | Show a day-by-day plan until the exam, with study blocks between fixed commitments | **Cronograma** tab; each block can start a practice set for its topics |
| FR-02 | Run practice sets of different sizes | Daily mini set, 30-question mixed set weighted toward weak areas, and a 45-question set that is only corrected at the end, like the real exam (confirmation before starting, and a configurable time limit under Ajustes, 90 min by default, 0 = no limit; a module can set `duracaoCompleto` to override it) |
| FR-03 | Classify every wrong option by trap type | Each option is tagged `viz` (neighbouring concept), `par` (half-truth), `inv` (inversion), `abs` (generalisation) or `ctx` (out of context), and the feedback names the trap |
| FR-04 | Capture confidence before correction | Before confirming, the student marks "sure", "torn between two" or "guessed"; wrong answers given with confidence are reviewed first |
| FR-05 | Encourage active recall | Optional "cover the options" mode: answer in your head before the options appear |
| FR-06 | Review mistakes | **Meus erros** shows the trap profile, accuracy per topic and a "redo mistakes" set |
| FR-07 | Interactive summaries per topic | **Resumos**: key idea, flip cards, formulas, "don't confuse X with Y", quick self-test and a status (confused / almost / mastered) that feeds the question picker |
| FR-08 | Pomodoro timer | Configurable focus and break lengths, optional chime, sessions counted per day, and an optional animation in the panel (a bear studying, a melting candle or a melting ice cube that is fully melted when the time ends, or none) chosen under Ajustes |
| FR-09 | Sync progress across devices | Answers, summary status and pomodoros are stored in a cloud database once the device is connected with a sync code |
| FR-10 | Reuse for other modules | All exam content lives in one data file per module (`src/modulos/m8.js`); the app itself is generic. A module can also be imported as JSON under Ajustes → Módulo (validated, stored in that browser only); see [docs/COMO-CRIAR-MODULO.md](docs/COMO-CRIAR-MODULO.md) |

### Non-functional

| ID | Requirement | Decision |
|---|---|---|
| NFR-01 | Works offline-first and never loses an answer | Every answer is written to `localStorage` first; the cloud is a copy, not the source of truth |
| NFR-02 | Only I can read or change my progress | The API rejects any request without the secret sync code (constant-time comparison), validates collection and document names, and caps body size at 16 KB |
| NFR-03 | Public repository and site without personal data | Personal appointments in the schedule are published as "Compromisso pessoal" |
| NFR-04 | Usable on a phone | Layout tested at 375 px wide; no horizontal overflow except the intended scrolling day picker |
| NFR-05 | Accessible | Labelled buttons and inputs, an `aria-live` region for the timer, keyboard support, light and dark themes, reduced-motion support |
| NFR-06 | Zero cost and no compile step (the Vercel build only copies `src/` and `assets/` into `dist/`) | Static files plus one serverless function on Vercel's free tier and Upstash Redis's free tier |

## Navigation

The tabs are grouped by what the student is doing, with the same URLs as before (`#hoje`, `#cronograma`, `#simulado`, `#erros`, `#resumos`, `#tecnica`, `#ajustes`): **Hoje** (where to start), **Planejar** (Cronograma), **Praticar** (Simulados, Meus erros), **Aprender** (Resumos, Técnica) and **Ajustes**. Técnica links to the Pomodoro, which stays in one place (the floating button).

## Architecture

```
Browser (src/index.html, src/js/app.js)                       Vercel
┌───────────────────────────┐      ┌──────────────────────────┐      ┌──────────────┐
│ UI + logic (vanilla JS)   │      │ /api/progress (Node)     │      │ Upstash      │
│ src/modulos/m8.js (content)   │ ───► │ - checks x-sync-code     │ ───► │ Redis        │
│ localStorage (always)     │ ◄─── │ - validates input        │ ◄─── │ hash per     │
│ sync code (per device)    │      │ - GET list / PUT one doc │      │ collection   │
└───────────────────────────┘      └──────────────────────────┘      └──────────────┘
```

- **Front end:** `src/index.html` (markup and the Tailwind component layer), `src/js/tailwind.config.js` (theme), `src/css/styles.css` (colour variables, pomodoro scenes (official mascot images), keyframes), `src/js/app.js` and `src/js/pomo-cena.js` (the pomodoro scenes), with no framework and no build step. Styling uses Tailwind CSS 3.4.17 in its Play CDN build, self-hosted in `src/vendor/tailwindcss-3.4.17.js` (preflight off), so no third-party script runs on the page. The JavaScript still builds its markup with the same class names (`.btn`, `.card`, `[data-act]`…); `src/index.html` maps them to Tailwind utilities with `@apply`, so no selector the JS relies on changed. There are no inline scripts, so the Content-Security-Policy in `vercel.json` allows scripts only from this site and Google sign-in (inline styles are still allowed, which the Tailwind Play build needs). That build is meant for prototyping: it generates CSS in the browser on every visit (about 400 KB of script) and prints a console warning. Compiling the CSS with the Tailwind CLI would remove both without touching the markup. The module file registers itself on `window.MODULOS`, so adding a module means adding one data file and one `<script>` tag.
- **Sync layer:** the app talks to storage through a tiny interface (`collection(name).get()` and `collection(name).doc(id).set(data)`). The same code runs against a different backend when the page is opened inside Claude, which is where the first version lived.
- **API:** `api/progress.js` keeps one Redis hash per collection (`sm:respostas`, `sm:resumos`, `sm:pomodoros`).
- **Merge rule:** on load, the device merges cloud and local data. Answers are a union by id, summary status keeps the newest timestamp, and pomodoro counts keep the higher number for each day. Then the device uploads whatever the cloud is missing or has older (a newer local summary status or a higher pomodoro count is sent too). The app shows when answers are not yet confirmed in the cloud or the device is offline.

## How I validated it

- **Exploratory QA:** every tab, plus full flows (start a set, answer, confirm, see the result, redo mistakes, jump from a mistake to its summary), with the browser console checked for errors.
- **Mobile:** every view checked at 375 px for horizontal overflow and small tap targets. This found and fixed one bug, where the title overlapped the header illustration.
- **API probes:** missing or wrong code returns 401, an invalid collection 400, a non-object body 400, an unsupported method 405, and a valid write followed by a read returns the document.
- **Two-device test:** answered questions on one browser, opened a clean browser with only the sync code, and saw the same answers and summary status appear.

Automated tests (`node --test src/tests/*.test.js`, no dependencies) cover the API (auth, validation, size cap, write/read) and the module data format (exactly one `ok` option per question, valid topics, axis weights). The merge rules (`src/lib/merge.js`, pure functions loaded by the page and by the tests) have 16 unit tests: answers by id, newest summary status, highest pomodoro count, what gets uploaded, and idempotence. `src/tests/e2e.test.js` drives a real headless Chrome (through the DevTools protocol, no dependencies; set `CHROME_PATH` if it is not in a default location, and it is skipped when no browser is found) through the whole flow: every tab renders, a 30-question mixed set is answered with feedback and saved, answers survive a reload and feed Meus erros and the redo-mistakes set, quitting asks for confirmation, the full exam asks for confirmation, shows the remaining time and ends when time runs out, and a summary status persists.

## Trade-offs and next steps

- **Shared secret instead of accounts.** It is enough for a single user and keeps the stack tiny. For more users, I would add real authentication and a key per user.
- **CI runs the tests** on every push and pull request (`.github/workflows/test.yml`, Node 22 and the Chrome on the GitHub runner). Cloud sync is not covered end to end, only its merge rules.
- **Last write wins** for summary status. That is fine for one person on two devices, but not for collaboration.
- **Content is hand-written.** The question bank (82 questions) and the 20 summaries were written by hand for this module, so a new module needs its own data file.

## Run it

```bash
npx serve .            # static site only (progress stays in the browser)
vercel dev             # site + API, needs KV_REST_API_URL, KV_REST_API_TOKEN and SYNC_CODE
```

To enable sync in production, connect an Upstash Redis database to the Vercel project (Storage → Create Database → Upstash Redis, all environments), then **redeploy** so the new `KV_REST_API_*` variables apply; `SYNC_CODE` is optional (owner access only, `vercel env add SYNC_CODE production`). Step by step: section 4.2 of [docs/DOCUMENTACAO.md](docs/DOCUMENTACAO.md). Anyone can register under **Ajustes → Banco de dados**: they pick a name, get a personal code (shown once, only its hash is stored) and see only their own data. The site owner keeps using `SYNC_CODE` and the original collections. A module can set `cronogramaDe: "dono"` so the file's schedule is the default only for the owner (a display choice, not a privacy control: the module file is public); everyone else gets a plan generated from today to the exam date. The full mock exam has 22 questions (20 multiple-choice and 2 open-ended with a reference answer).

## Folder structure

```text
src/                          all the site code
  index.html, identidade.html   pages (the site and the living brand page)
  css/styles.css                variáveis de cor, cenas do pomodoro, animações
  js/                           app.js (lógica), estudinho.js, pomo-cena.js, icones.js, mascotes.js,
                                tailwind.config.js, theme-init.js, identidade.js, modulos-importados.js
  lib/                          merge.js (mescla do progresso), dias.js (dias até a prova)
  modulos/                      conteúdo de cada módulo (m8.js)
  vendor/                       Tailwind 3.4.17 (Play CDN hospedado no próprio site)
  tools/                        geradores de imagens e de estilos (rodam na máquina, não no site)
  tests/                        testes (node --test src/tests/*.test.js)
api/progress.js               função serverless (a Vercel exige a pasta api/ na raiz): cadastro e progresso
assets/                       imagens: mascotes (Estudinho, Cubinho, Lumi; originais/ guarda as fontes), logo, icones
docs/                         toda a documentação
vercel.json                   build (junta src/ + assets/ em dist/) e cabeçalhos de segurança (CSP)
```

## Calendar

Inside Claude, the schedule reads and writes Google Calendar through Claude's connector. Outside Claude (the Vercel site) it talks to the Google Calendar API directly from the browser with Google Identity Services: read-only first, and the create-event permission is requested only when you tap "Pôr na agenda". The access token lives only in page memory (about one hour, never stored or sent to this site's server). It needs your own OAuth client ID; see [docs/CONECTAR-GOOGLE-AGENDA.md](docs/CONECTAR-GOOGLE-AGENDA.md) (in Portuguese).

## Adding a module

A module without a schedule (`dias: []`) is supported: Cronograma shows an empty state. Copy `src/modulos/m8.js` to `src/modulos/m9.js`, change the id, name, exam date, topics, schedule, questions and summaries, and add `<script src="src/modulos/m9.js"></script>` to `src/index.html`. The module shows up under **Ajustes → Módulo**, with separate progress.

Question format: `{id, t, q, o: [[text, type, explanation], ...]}`, with exactly one option of type `"ok"`. The other types are the trap tags listed in FR-03.

---

**Em português:** plataforma de estudo para a prova do Módulo 8, com cronograma, simulados com correção por tipo de armadilha, resumos interativos, pomodoro e progresso sincronizado na nuvem (Vercel + Upstash Redis). No ar em https://estudinho.vercel.app
