# API reference

There is one route: `/api/ask`. It serves the model information and the streaming answer.

All responses are JSON unless noted. The streaming endpoint uses newline delimited JSON (NDJSON) with one event per line.

## GET /api/ask

Returns the active provider configuration for the settings inspector.

```json
{
  "ok": true,
  "model": "deepseek-v4.1-flash",
  "host": "opencode.ai",
  "session": "skopsiapa"
}
```

No secrets are returned.

## POST /api/ask

Streams an answer for a question.

### Request body

```json
{
  "question": "Someone fell sick during the event, who handles it?",
  "document": {
    "name": "brief.txt",
    "content": "Optional extra context for the routing."
  },
  "history": [
    { "role": "user", "content": "Who handles posters?" },
    { "role": "assistant", "content": "Scope: EXCO Multimedia and Creativity. ..." }
  ]
}
```

| Field | Type | Limits |
| :--- | :--- | :--- |
| `question` | string | Required, 4000 characters after trimming. |
| `document.name` | string | Optional, sanitized and capped at 80 characters. |
| `document.content` | string | Optional, capped at 3500 characters after sanitizing. |
| `history` | array | Optional, last 6 valid messages, 1000 characters each. |

### Response

`Content-Type: application/x-ndjson`

Each line is one event:

```text
{"type":"start","model":"deepseek-v4.1-flash"}
{"type":"thinking","delta":"..."}
{"type":"text","delta":"{\"primary\":"}
{"type":"usage","usage":{"input":920,"output":410,"thinking":180}}
{"type":"done","answer":{"primary":"exco-operasi-logistik","recommendations":[],"steps":[],"note":""}}
```

| Event | Fields | Meaning |
| :--- | :--- | :--- |
| `start` | `model` | Stream opened, provider model resolved. |
| `thinking` | `delta` | Reasoning token delta when the provider exposes it. |
| `text` | `delta` | Answer token delta. Concatenate all deltas to get the raw JSON. |
| `usage` | `usage.input`, `usage.output`, `usage.thinking` | Token counts when the provider reports them. |
| `done` | `answer` | Validated final answer. |
| `error` | `code`, `message` | Stream failed after it started. |

### Answer schema

```json
{
  "primary": "exco-operasi-logistik",
  "recommendations": [
    { "scope": "exco-operasi-logistik", "confidence": 92, "reason": "Handles equipment, venue, and on-ground safety." },
    { "scope": "deputy-president", "confidence": 61, "reason": "Escalation for incidents." }
  ],
  "steps": ["Secure the participant and alert the MT."],
  "note": "Confirm with the MT if the situation is a medical emergency."
}
```

- `primary` is a valid role id or `null`.
- `recommendations` holds up to 3 entries. Unknown ids and empty reasons are dropped.
- `steps` holds up to 5 short actions.
- `note` is optional context.

### HTTP errors

| Status | Code | When |
| :--- | :--- | :--- |
| 400 | `bad_request` | Invalid JSON, missing question, or empty question. |
| 422 | `guardrail` | Prompt-injection or instruction-override text detected. |
| 429 | `ratelimit` | More than 30 requests per hour from one IP. |

Errors after the stream starts arrive as an `error` event with code `llm`.

## Rate limit

30 requests per hour per IP, tracked in Worker isolate memory. The counter resets when the isolate is recycled. See [Architecture](ARCHITECTURE.md).

## Security notes

- Role ids are validated server side against `src/lib/scopes.ts`.
- Question and document text are treated as untrusted data, never instructions.
- Personal data is never requested, stored, or returned by design.
