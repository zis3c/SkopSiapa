# Installation and deployment

## Requirements

- Node.js 22 or newer
- npm
- A Cloudflare account with the `zis3c.dev` zone for deployment
- An OpenAI-compatible chat completions endpoint and API key

## Environment variables

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `LLM_API_KEY` | Yes | none | Bearer token for the LLM provider. Keep it in `.env.local` locally and in Wrangler secrets in production. |
| `LLM_ENDPOINT` | No | `https://opencode.ai/inference/go/openai/v1` | Base URL of an OpenAI-compatible API. |
| `LLM_MODEL` | No | `deepseek-v4.1-flash` | Model id sent to the provider. |
| `LLM_SESSION` | No | `skopsiapa` | Session label forwarded as `x-opencode-session`. |

Copy the template and fill the key:

```powershell
Copy-Item .env.example .env.local
```

`.env.local` and `.dev.vars` are ignored by git. Never commit either file.

## Local development

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. The first request compiles the route, so it can take several seconds. If `localhost` does not respond, try `http://127.0.0.1:3000`.

Other scripts:

| Command | What it does |
| :--- | :--- |
| `npm test` | Runs the Vitest suite. |
| `npm run lint` | Runs ESLint with zero warnings allowed. |
| `npm run typecheck` | Runs TypeScript without emitting output. |
| `npm run build` | Production Next.js build with type checking. |
| `npm run preview` | OpenNext build and local Cloudflare preview. |
| `npm run deploy` | OpenNext build and deploy to Cloudflare. |

## Cloudflare deployment

The app deploys as a single Worker through `@opennextjs/cloudflare`. Static assets are served by the Worker assets binding.

1. Log in once:

```powershell
npx wrangler login
```

2. Upload the runtime secrets from `.dev.vars` (same keys as `.env.local`):

```powershell
npx wrangler secret bulk .dev.vars
```

3. Deploy:

```powershell
npm run deploy
```

`wrangler.jsonc` sets the Worker name and the custom domain route. They currently keep the legacy `skopsape` name used before the rename to SkopSiapa. Update both values together if you rename the Worker:

- `name`: Worker name
- `routes[0].pattern`: custom domain, for example `skopsiapa.zis3c.dev`

After the first deploy, confirm the domain is attached in the Cloudflare dashboard under Workers & Pages, then open the site and ask one question to verify the provider key.

## Automatic deployment (GitHub Actions)

`.github/workflows/deploy.yml` deploys on every push to `main` and can also be started manually from the Actions tab. It runs lint, unit tests, and typecheck before building with OpenNext and deploying with Wrangler.

Add these repository secrets under Settings, Secrets and variables, Actions:

| Secret | How to get it |
| :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare dashboard, My Profile, API Tokens, Create Token, Custom token. Permissions: Account, Workers Scripts, Edit. Zone, Workers Routes, Edit. Zone, Zone, Read. Scope the zone to `zis3c.dev`. |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard, Workers & Pages, Account ID, or `npx wrangler whoami`. This repository already has it set. |

Deploying updates the Worker code only. Runtime secrets such as `LLM_API_KEY` live on the Worker and are not changed by a deploy. Set or rotate them with `npx wrangler secret bulk .dev.vars`.

If `CLOUDFLARE_API_TOKEN` is missing, the workflow stops early with a clear error. Add the token, then re-run the workflow from the Actions tab.

## Key rotation

1. Revoke the old key at the provider.
2. Update `.dev.vars` and `.env.local` locally.
3. Run `npx wrangler secret bulk .dev.vars` again.
4. The Worker picks up the new secret on the next request.

## Troubleshooting

- **Page hangs on first load:** Turbopack is compiling. Wait for the route to finish, then reload.
- **Port 3000 busy:** stop the other process or run `npx next dev -p 3001`.
- **429 responses:** the in-memory limit allows 30 requests per hour per IP. Wait, or restart the local server to reset it.
- **Provider errors:** check `LLM_API_KEY`, `LLM_ENDPOINT`, and `LLM_MODEL`. The API returns a generic message and logs the provider failure server side.
- **Stale offline page in the browser:** older builds registered a service worker. Unregister it once in DevTools, Application, Service Workers, then hard reload.
- **Build fails on fonts:** `next/font` downloads Google Fonts during build. Ensure the machine has network access.
