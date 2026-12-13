# Security Policy

## Supported versions

| Version | Supported |
| :--- | :--- |
| 0.1.x | Yes |

## Reporting a vulnerability

Do not open a public issue. Report privately using GitHub Security Advisories:

1. Open the repository Security tab.
2. Choose "Report a vulnerability".
3. Include the affected route or component, reproduction steps, and impact.

If GitHub advisories are unavailable, contact the maintainer through the repository owner profile.

## What not to include

- API keys, tokens, or `.dev.vars` contents
- Real member names, phone numbers, or matric numbers
- Private chat transcripts

Rotate any key that may have been exposed. A leaked `LLM_API_KEY` must be revoked and replaced in Cloudflare secrets.

## Scope

In scope:

- Prompt-injection bypasses that alter routing rules or output shape
- Leaks of personal data through the UI, prompt, or cache
- Rate-limit bypasses with real impact
- Stored or reflected XSS in the app
- Exposure of server secrets

Out of scope:

- Denial of service through heavy but valid usage
- Social engineering
- Missing hardening headers without a demonstrated impact

## Response

The maintainer aims to confirm a report within 7 days and to ship a fix or mitigation as soon as practical. Credit is given in the changelog when you want it.

## Deployment controls

The live deployment uses HSTS, strict TLS, a CSP with Turnstile allowlisted, `no-store` on the API, an origin allowlist, a 16 KB request cap, Cloudflare Turnstile bot verification, a Workers rate limiting binding, and an in-memory hourly limit. See [the security audit](docs/SECURITY_AUDIT.md) for the verified controls and residual risks.
