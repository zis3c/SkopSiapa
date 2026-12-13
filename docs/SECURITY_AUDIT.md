# Security audit: SkopSiapa on Cloudflare

Date: 2026-12-13
Scope: the Next.js app, the `/api/ask` route, repository and deployment configuration, dependencies, and the Cloudflare zone and Worker that serve `skopsiapa.zis3c.dev`.
Environment: Cloudflare Workers (Free Website plan), OpenNext, Worker `skopsiapa`, secrets managed by Wrangler.

This audit was performed manually. There is no bundled Cloudflare audit skill in this repository or session, so the checks combine source review, live HTTP testing, dependency audit, secret scanning, and the Cloudflare API for zone settings.

## Summary

No critical or high severity issues were found in runtime code or dependencies. The main gaps were deployment gaps rather than logic bugs: security hardening was uncommitted, so the live site was missing CSP and several headers, the API did not mark responses as non-cacheable, and `X-Powered-By` was exposed. Those are patched and verified live.

The API now has three layers of abuse control: a Cloudflare Workers rate limiting binding, an in-memory hourly limit, and Cloudflare Turnstile bot verification. Remaining risk is operational: a leaked provider or Cloudflare token would bypass application controls, and a distributed attack could still consume quota until the provider spending limit stops it.

## Findings

| ID | Severity | Finding | Status |
| :--- | :--- | :--- | :--- |
| F1 | Medium | Security hardening was uncommitted, so the deployed site lacked CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `COOP`. | Fixed, committed, deployed, verified. |
| F2 | Medium | `X-Powered-By: Next.js` revealed the stack. | Fixed with `poweredByHeader: false`, verified. |
| F3 | Medium | `GET /api/ask` had no `Cache-Control`; `POST` used `no-cache`. | Fixed with `no-store`, verified. |
| F4 | Medium | No cross-origin restriction or request-size limit on the public API. | Fixed: origin allowlist, 16 KB body cap, 413 responses. Verified 403 and 413. |
| F5 | Medium | Rate limit was in-memory per Worker isolate only. | Mitigated: Cloudflare Workers rate limiting binding (15 per minute per key) plus the in-memory hourly limit plus Turnstile. Dashboard-level global rules still recommended. |
| F6 | Low | CSP allows `script-src 'unsafe-inline'` because Next.js injects inline hydration and theme scripts. | Accepted and documented. `script-src-attr 'none'` added. |
| F7 | Low | Prompt-injection filtering is pattern based and can be bypassed with novel phrasing. Impact is limited: no tools or actions, output ids are validated, text is escaped. | Accepted, architecture limits impact. |
| F8 | Low | 4 moderate npm advisories in the build toolchain (`terser` sourcemap sourcesContent leak via `@opennextjs/cloudflare`). Runtime dependencies reported 0 advisories. | Fixed with an npm override to `terser` ^5.51.3 (5.51.4 resolved) without downgrading the adapter. `npm audit` now reports 0 vulnerabilities. |
| F9 | Low | Public `GET /api/ask` exposes model, host, and session label for the settings inspector. No secrets. | Accepted, intentional. |
| F10 | Low | Service worker caches an offline fallback for navigations only. It can show a stale offline page during a brief network or deploy gap. No API responses or secrets are cached. | Accepted. |
| F11 | Info | The Cloudflare API token used for this audit lacks DNS and rate-limit rule read permissions, so dashboard WAF and rate limit rules could not be verified. | Manual dashboard check recommended. |
| F12 | Info | The LLM API key and the Cloudflare API token were exposed in chat during setup. | Keys should be rotated and secrets updated. |

## Patches applied

- `next.config.ts`: full security header set, CSP including the Turnstile endpoints (`challenges.cloudflare.com` for script, connect, and frame), `script-src-attr 'none'`, `frame-src` restricted to Turnstile, `upgrade-insecure-requests`, `Cross-Origin-Resource-Policy`, `X-Permitted-Cross-Domain-Policies`, `X-DNS-Prefetch-Control`, and `poweredByHeader: false`.
- `public/_headers`: header set for static assets. Verified applied to `/stem-logo.png`.
- `src/app/api/ask/route.ts`: origin allowlist, 16 KB body cap with both `Content-Length` and post-read checks, rate-limit pruning and entry cap, Cloudflare rate limiting binding, Turnstile verification, prompt-injection checks for history, `Cache-Control: no-store` on both methods, `Retry-After` on 429.
- Turnstile: `TurnstileWidget` on the client (action `ask`, interaction-only), server verification with secret, action, and hostname allowlist. Sitekey is public and embedded at build time through a repository variable. Hostnames are configured in `wrangler.jsonc`.
- `wrangler.jsonc`: `workers_dev` and preview URLs disabled, Turnstile vars, and an `ASK_RATE_LIMITER` binding at 15 requests per 60 seconds.
- `src/lib/answer.ts` and `src/lib/prompt.ts`: NFKC normalization, zero-width stripping, delimiter tag replacement, expanded injection patterns including Malay variants, sanitized history.
- `package.json`: npm override for `terser` ^5.51.3, which clears the build-tool advisory without downgrading the adapter. `npm audit` reports 0 vulnerabilities.
- `public/.well-known/security.txt`: private reporting contact and policy URL.
- `README.md`: fixed the broken `src/app/icon.svg` logo path to `src/app/icon.png`.
- `wrangler.jsonc`: observability traces enabled.

## Verified controls

Checked against the live site after deployment:

- HTTPS with HSTS `max-age=31536000; includeSubDomains; preload`.
- TLS 1.2 minimum, TLS 1.3 enabled, SSL mode strict, Always Use HTTPS on.
- `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Permitted-Cross-Domain-Policies`, `X-DNS-Prefetch-Control`.
- No `X-Powered-By` header.
- `GET /api/ask` returns `Cache-Control: no-store`.
- Cross-origin `POST` returns 403.
- Oversized body returns 413.
- Empty question returns 400.
- `/.well-known/security.txt` returns 200.
- Worker secrets are stored as secret text: `LLM_API_KEY`, `LLM_ENDPOINT`, `LLM_MODEL`, `TURNSTILE_SECRET`. Public vars: `NEXT_PUBLIC_TURNSTILE_SITEKEY`, `TURNSTILE_HOSTNAMES`.
- Repository history contains no real API keys. Only the dummy `oc_sk_test` string appears in tests.
- No member names, phone numbers, or matric numbers are present in the app data, prompt, or repository.
- `npm audit` reports 0 vulnerabilities, runtime and dev dependencies.
- Unit tests, lint, typecheck, and production build pass.

Turnstile checks after deployment:

- A request without a Turnstile token is rejected with 403 and code `turnstile`.
- The widget script and challenge frame are allowed by CSP and load on the page.
- In the real Chrome browser used for this audit, the widget issued a token (`1.` token prefix in the hidden `cf-turnstile-response` input) and a real question streamed a valid answer. Playwright and other automated browsers are challenged by Turnstile by design, so automated checks can show no token while a real browser works.

Cloudflare Web Analytics note:

- Cloudflare injects a Web Analytics beacon into proxied HTML. The CSP previously blocked it and produced a console error. The beacon hosts are now allowlisted (`static.cloudflareinsights.com` for script, `cloudflareinsights.com` for connect) so the zone's analytics work without console noise. Remove the allowlist if the zone owner disables Web Analytics and prefers to block the beacon.

## Cloudflare configuration observed

- Zone `zis3c.dev`, Free Website plan.
- SSL strict, Always Use HTTPS on, automatic HTTPS rewrites on.
- Minimum TLS 1.2, TLS 1.3 enabled.
- HSTS enabled with 1 year, includeSubDomains, preload.
- Browser Integrity Check on, security level medium, challenge TTL 1800.
- Hotlink protection off, email obfuscation on.
- Worker `skopsiapa` has `workers_dev` and preview URLs disabled, so the only public entry point is the custom domain.
- Worker rate limiting binding: 15 requests per 60 seconds, keyed by client IP.

## GitHub repository controls

- Repository is public, with a description, homepage (`https://skopsiapa.zis3c.dev`), and topics.
- Secret scanning and secret scanning push protection are enabled. Validity checks are not available for this repository.
- Dependabot alerts, Dependabot security updates, and weekly version updates are enabled.
- CodeQL default setup is configured for actions, JavaScript, and TypeScript, with a weekly schedule and runs on pushes and pull requests.
- Dependency review runs on every pull request and fails on high severity findings.
- Private vulnerability reporting is enabled and linked from `SECURITY.md`.

## Residual risks and recommendations

1. Set a spending limit on the LLM provider account so a distributed abuse attempt cannot produce an unbounded bill.
2. Confirm there is a dashboard-level Cloudflare Rate Limiting rule in front of `/api/ask`. The Worker binding is a strong second layer, but it is not a replacement for an account-level rule.
3. Rotate the LLM key and the Cloudflare API token that appeared in chat, then update the Worker secret and the GitHub `CLOUDFLARE_API_TOKEN` secret.
4. Consider disabling 0-RTT TLS if replay of non-idempotent requests matters. The API is read-only in effect, so this is low priority.
5. Keep the CSP as is unless the inline Next.js scripts are moved behind nonces. `unsafe-inline` for scripts is a known limitation.
6. Review the Turnstile sitekey and hostname allowlist whenever the custom domain changes. A mismatched hostname or missing secret fails closed, which blocks the chat.
7. Re-check WAF and rate limiting rules in the Cloudflare dashboard. The audit token could not read them.

## Re-verification commands

```powershell
curl.exe -sI https://skopsiapa.zis3c.dev/
curl.exe -sI https://skopsiapa.zis3c.dev/api/ask
curl.exe -s -o NUL -w "%{http_code}`n" https://skopsiapa.zis3c.dev/.well-known/security.txt
```

```powershell
try {
  Invoke-WebRequest -Uri "https://skopsiapa.zis3c.dev/api/ask" -Method Post `
    -Headers @{ Origin = "https://evil.example" } -ContentType "application/json" `
    -Body '{"question":"test"}' -UseBasicParsing
} catch { [int]$_.Exception.Response.StatusCode }
```

Expect 403 for the cross-origin request, 413 for a body over 16 KB, 400 for an empty question, and 403 for a request without a Turnstile token.

