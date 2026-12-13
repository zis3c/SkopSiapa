# Contributing to SkopSiapa

Thanks for helping. SkopSiapa is a small, focused app: an AI task router for Persatuan STEM USAS. Keep changes small, tested, and free of personal data.

## Setup

Requirements: Node.js 22+ and npm.

```powershell
npm install
Copy-Item .env.example .env.local
# set LLM_API_KEY in .env.local
npm run dev
```

## Checks before a pull request

```powershell
npm run lint
npm test
npm run typecheck
npm run build
```

All four must pass. Build type checking runs as part of `next build`, so a green `typecheck` is not a substitute for a green build.

## Code style

- TypeScript strict mode. Prefer explicit types at module boundaries.
- Match the existing structure: UI in `src/components`, data and pure logic in `src/lib`, routing and validation in `src/app/api`.
- Keep components accessible: labels, focus states, Escape handling, and keyboard operability.
- No secrets in code. Runtime configuration comes from `LLM_API_KEY`, `LLM_ENDPOINT`, `LLM_MODEL`, and `LLM_SESSION`.
- No em dashes or en dashes in user-facing copy.

## Scope data changes

Role scopes live in `src/lib/scopes.ts`. They are the product, so treat changes carefully:

- Never add member names, phone numbers, matric numbers, or other personal data.
- Use stable lowercase ids such as `exco-operasi-logistik`. Never rename an id without updating tests and checking cached answers.
- Keep duties aligned with the official society charter, and update `src/lib/__tests__/scopes.test.ts` when ids or counts change.
- The cache key includes a hash of the scope data, so scope edits automatically invalidate old cached answers.

## Prompt and guardrail changes

The routing contract lives in `src/lib/prompt.ts`. If you change the JSON shape, update all of:

- `src/lib/answer.ts` validation
- `src/components/AssistantMessage.tsx` rendering
- `docs/API.md`
- The tests under `src/lib/__tests__`

## Commits

Use short conventional commit messages, for example:

```text
feat: route incidents to operations with practical reasoning
fix: reject unknown scope ids from model output
docs: add deployment checklist
```

One logical change per commit.

## Reporting bugs and security issues

- Regular bugs: open an issue with steps to reproduce.
- Security issues: follow [SECURITY.md](SECURITY.md) and report privately. Never include API keys or personal data.
