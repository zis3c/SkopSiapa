# SkopSiapa

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
[![CI](https://github.com/zis3c/SkopSiapa/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zis3c/SkopSiapa/actions/workflows/ci.yml)
[![Security](https://github.com/zis3c/SkopSiapa/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/zis3c/SkopSiapa/actions/workflows/security.yml)
[![Deploy](https://github.com/zis3c/SkopSiapa/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/zis3c/SkopSiapa/actions/workflows/deploy.yml)

<p align="center">
  <img src="src/app/icon.svg" alt="SkopSiapa" width="96" />
</p>

SkopSiapa is an AI task-routing assistant for **Persatuan Sains Teknologi dan Multimedia (STEM), Universiti Sultan Azlan Shah (USAS)**. Ask who should handle a task or an on-the-ground situation, and it names the MT or EXCO role that owns it, explains the match using the official 2026/2027 role scopes, and lists practical next steps. Open source under the MIT License.

> [!IMPORTANT]
> SkopSiapa is a reference tool for the society, not an official decision maker. Answers are guidance, and the Supreme Council (MT) makes the final call. It stores official role scopes only, never member personal data.

![SkopSiapa answering who handles VIP protocol](docs/assets/screenshot.png)

## Features

### Role routing

- **Direct answer:** one primary MT or EXCO role, with a reason quoted or paraphrased from the official scope.
- **Multiple candidates:** up to 3 roles with confidence scores when more than one applies. Close ties are flagged for MT confirmation.
- **Practical rerouting:** situations not worded in the charter, like a sick participant, a power trip, lost items, transport problems, or last-minute conflicts, are routed to the most logical roles with the practical reasoning shown.
- **Off-topic handling:** meta questions, trolling, and unrelated requests get a short explanation of what SkopSiapa does instead of an invented answer.

### Guardrails

- **Valid role ids only:** model output is validated against the known role list, and unknown ids are rejected.
- **Prompt-injection checks:** instruction-override text in the question or attached document is blocked before the model is called.
- **No personal data:** the system prompt forbids names, phone numbers, and matric numbers, and the repository never includes them.
- **Input limits:** questions are capped at 500 characters, history at the last 6 messages, and rate is capped at 30 requests per hour per IP.

### Chat experience

- **Streaming answers:** a live thinking block, typed output, and token and speed metadata.
- **Dynamic language:** replies follow the user, Bahasa Melayu or English.
- **Threads and cache:** conversations, answers, and theme live in browser localStorage. No database and no login.
- **Themes:** light and dark, mobile first, keyboard accessible.
- **Settings inspector:** review every role scope and the live API details (model, host, session).

## How it works

1. The browser posts the question, an optional document, and the last 6 messages to `POST /api/ask`.
2. The route validates the input, applies the in-memory rate limit, and blocks prompt-injection attempts.
3. The system prompt carries every official role scope and a strict JSON contract.
4. The LLM streams reasoning and text through an OpenAI-compatible endpoint (OpenCode Go, `deepseek-v4.1-flash` by default).
5. The server validates the final JSON against known role ids, then the UI renders the answer and stores it in localStorage. Repeated questions are served from the local cache.

## Tutorial

[![SkopSiapa tutorial preview](public/videos/tutorial/preview.gif)](public/videos/tutorial/skopsiapa-tutorial.mp4)

Ask in plain language, see the owning MT or EXCO role with reasons, then open the full official scope. The 22 second walkthrough links to the full MP4.

## Promo

[![SkopSiapa promo](public/videos/promo/thumbnail.jpg)](public/videos/promo/skopsiapa-promo.mp4)

A 30 second promo that starts with the problem every student committee knows: it is late, the event is tomorrow, and nobody knows who is in charge.

## Tech stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4
- Cloudflare Workers through `@opennextjs/cloudflare`
- Vitest for unit tests, ESLint with Next.js Core Web Vitals and TypeScript rules
- OpenAI-compatible chat completions, configured by environment variables
- No database, no accounts. Browsers keep threads, cache, and theme locally

## Quick start

Requirements: Node.js 22 or newer and npm.

```powershell
npm install
Copy-Item .env.example .env.local
# edit .env.local and set LLM_API_KEY
npm run dev
```

Open `http://localhost:3000`.

```powershell
npm test          # unit tests
npm run lint      # ESLint, zero warnings allowed
npm run typecheck # TypeScript only
npm run build     # production build
```

Full guide: [Installation](docs/INSTALLATION.md).

## Deploy to Cloudflare

Every push to `main` runs the Deploy workflow: lint, tests, typecheck, OpenNext build, then `wrangler deploy`. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Set them once as described in [Installation](docs/INSTALLATION.md).

Manual deploy still works:

```powershell
npx wrangler login
npx wrangler secret bulk .dev.vars
npm run deploy
```

The custom domain and Worker name are configured in `wrangler.jsonc`. See [Installation](docs/INSTALLATION.md) for the full checklist.

## Project structure

```text
SkopSape/
├── src/
│   ├── app/                  # App Router pages, icon, API route (/api/ask)
│   ├── components/           # Chat UI, composer, sidebar, modals
│   └── lib/                  # Scopes, prompt, answer validation, LLM client, cache
├── public/                   # Brand assets served by the app
├── docs/                     # Installation, architecture, API
├── .github/                  # CI, security workflow, templates, Dependabot
├── open-next.config.ts       # OpenNext Cloudflare adapter
├── wrangler.jsonc            # Worker, assets, custom domain
└── package.json
```

## Documentation

| Document | Contents |
| :--- | :--- |
| [Installation](docs/INSTALLATION.md) | Local setup, environment variables, scripts, Cloudflare deployment, troubleshooting. |
| [Architecture](docs/ARCHITECTURE.md) | Components, request flow, streaming protocol, guardrails, caching, limits, privacy. |
| [API reference](docs/API.md) | `GET` and `POST /api/ask`, NDJSON events, errors, and limits. |
| [Contributing](CONTRIBUTING.md) | Setup, checks, commit style, and scope data rules. |
| [Security policy](SECURITY.md) | Private vulnerability reporting. |
| [Code of Conduct](CODE_OF_CONDUCT.md) | Community expectations. |
| [Changelog](CHANGELOG.md) | Release history. |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Before opening a pull request:

```powershell
npm run lint
npm test
npm run typecheck
npm run build
```

## Reporting security issues

Do not open a public issue for a vulnerability. Report it privately as described in [SECURITY.md](SECURITY.md). Never include API keys, chat data, or personal information in a report.

## Privacy

- Role scopes are the only organisation data in the repository. Source charter documents and committee lists are not committed.
- Member names, phone numbers, and matric numbers are never part of the app or the prompt.
- Threads, cached answers, and the theme stay in the visitor's browser. Clearing site data removes them.
- A question, the official scope text, and any document you attach are sent to the configured LLM provider for processing.

## License

MIT. See [LICENSE](LICENSE).

## Acknowledgements

- Persatuan STEM USAS 2026/2027 official role scopes, adapted for the routing prompt with personal data removed.
- OpenCode Go for OpenAI-compatible inference.
- The STEM USAS team for the visual identity used by the society.
