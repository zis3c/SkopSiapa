# Architecture

## Overview

SkopSiapa is a single-page chat app with one server route. The browser owns all conversation state. The server owns validation, guardrails, rate limiting, and the provider call.

```text
Browser (React)
  ├── threads, answer cache, theme  -> localStorage
  ├── POST /api/ask (NDJSON stream)
  │      ├── sanitize input
  │      ├── rate limit per IP
  │      ├── prompt-injection check
  │      ├── build system prompt (all official scopes)
  │      └── stream LLM tokens
  │             ├── thinking deltas
  │             ├── text deltas
  │             └── final JSON answer
  └── render answer card, save thread and cache
```

## Components

| Area | Files | Responsibility |
| :--- | :--- | :--- |
| App shell | `src/components/SkopSiapaApp.tsx` | Thread state, streaming, theme, layout, cache, persistence. |
| Chat UI | `AssistantMessage.tsx`, `AnswerCard.tsx`, `ThinkingBlock.tsx`, `Composer.tsx` | Streaming display, thinking block, answer card, input. |
| Navigation | `Sidebar.tsx`, `ScopeModal.tsx`, `SettingsModal.tsx` | Threads, role scopes, settings inspector (roles and live API info). |
| Route | `src/app/api/ask/route.ts` | Input validation, guardrails, rate limit, NDJSON streaming, answer validation. |
| LLM client | `src/lib/llm.ts` | OpenAI-compatible streaming client, retry, usage accounting. |
| Prompt | `src/lib/prompt.ts` | Official scope list, routing rules, JSON contract, history trimming. |
| Answer model | `src/lib/answer.ts` | Question and document sanitizing, injection patterns, JSON parsing, role-id validation, cache key. |
| Data | `src/lib/scopes.ts` | 12 official MT and EXCO roles with duties. |
| Chat model | `src/lib/chat.ts` | Message and thread types, NDJSON reader helpers. |

## Request lifecycle

1. The client sends `{ question, document?, history? }` to `POST /api/ask`.
2. The route:
   - resolves the client IP from `cf-connecting-ip` or `x-forwarded-for`,
   - allows 30 requests per hour per IP using an in-memory map,
   - trims the question to 4000 characters,
   - sanitizes an optional document (control characters, delimiter tags, maximum 3500 characters),
   - rejects prompt-injection text with HTTP 422,
   - keeps the last 6 history messages at 1000 characters each.
3. The provider stream is proxied as NDJSON. Thinking deltas and text deltas are forwarded as they arrive. Usage is forwarded when the provider reports it.
4. When the stream ends, the server parses the collected text as JSON, validates role ids and limits, and emits the final `done` event. Invalid output becomes an `error` event.
5. The client renders the answer, records timing and token metadata, appends the thread, and writes the answer to the local cache.

## Prompt contract

The system prompt includes:

- The society context and the full list of 12 roles with duties.
- Rules for primary role selection, candidates with confidence, and practical rerouting for incidents.
- A no-personal-data rule and an instruction-override rule.
- A strict JSON schema: `primary`, `recommendations[{scope, confidence, reason}]`, `steps`, optional `note`.
- Dynamic language: reply in the language of the question.

The model output is never trusted directly. Unknown role ids, missing reasons, and broken JSON are rejected or normalized before reaching the UI.

## Caching and storage

All storage is client side, which keeps the deployment free of a database.

| Key | Contents | Notes |
| :--- | :--- | :--- |
| `skopsiapa_threads_v1` | Recent threads with messages | Trimmed to the last 30 messages per thread. |
| `skopsiapa_cache_v1` | Recent answers keyed by a hash of the normalized question and the scope data version | Presents the same question without a new provider call. |
| `skopsiapa_theme` | `light` or `dark` | Applied before paint by an inline script. |

The cache key includes a hash of the scope data. Any scope edit invalidates old cached answers automatically.

## Rate limiting

The limit is per Worker isolate memory: 30 requests per hour per IP. It resets when an isolate is recycled. This bounds casual abuse without adding a database or Durable Object. Upgrade to a KV or Durable Object counter if stronger enforcement is needed.

## Privacy and data handling

- The repository and prompt contain official roles and duties only. The source charter documents and committee list are not committed, and they include personal data.
- Questions, history, and an optional attached document are sent to the configured provider.
- Threads, cached answers, and theme never leave the browser except as part of a question.
- Clearing site data removes all client side state.

## Deployment model

Next.js is built by OpenNext into a single Cloudflare Worker with an assets binding. `wrangler.jsonc` defines the Worker name, the assets directory, and the custom domain route. Secrets are stored as Worker secrets and injected as environment variables at runtime.
