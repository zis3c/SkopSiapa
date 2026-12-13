# Changelog

All notable changes to SkopSiapa are recorded here. The format follows Keep a Changelog, and versions use semantic versioning.

## [0.1.0] - 2026-12-13

### Added

- AI task routing across 12 official MT and EXCO roles, with reasons, confidence scores, and practical next steps.
- Streaming NDJSON answers with a thinking block, token usage, and speed metadata.
- Guardrails: role-id validation, prompt-injection detection, input limits, and a no-personal-data rule.
- In-memory rate limit of 30 requests per hour per IP.
- Client side threads, answer cache, and theme stored in localStorage. No database and no login.
- Light and dark themes, mobile layout, keyboard support, and a settings inspector for roles and API details.
- Cloudflare Workers deployment through OpenNext and Wrangler.
- Unit tests for scope data, answer validation, caching, prompt assembly, and the LLM client.
- ESLint with Next.js Core Web Vitals and TypeScript rules, failing on any warning.
- CI workflow that runs lint, unit tests, typecheck, and build on every push and pull request.
- Automatic Cloudflare deployment from `main` through GitHub Actions, with lint, tests, and typecheck as gates.
- Security workflow with a weekly dependency audit, Dependabot updates, and issue and pull request templates.
- Repository documentation, Code of Conduct, and MIT license.
- README product screenshot and a Remotion tutorial with a GIF preview.
- Security hardening: CSP and full header set, origin allowlist, 16 KB body cap, `no-store` API responses, a Workers rate limiting binding, prompt-injection normalization, `security.txt`, and a dated security audit.
- GitHub hardening: secret scanning with push protection, Dependabot alerts and security updates, CodeQL default setup, dependency review for pull requests, private vulnerability reporting, repository topics and homepage, and a branded console signature.
- Cleared the build-tool advisory by overriding `terser` to ^5.51.3, so `npm audit` reports 0 vulnerabilities.

### Fixed

- iOS standalone PWA content no longer touches the notch or home indicator: headers, mobile drawer, and footer respect safe-area insets.
- Scrollable modal sheets show a bottom fade while more content remains below.
- Larger mobile tap targets and a compact empty state on small screens.
