# Hestia Backend

OAuth bridge + helper API for the Hestia app while still using the same PocketBase instance.

## Fixed Port

The backend listens on:

`8787`

You can override with `PORT`, but default is fixed to `8787`.

## Environment Variables

- `POCKETBASE_URL` (required): PocketBase base URL, for example `https://hestia.dev.shivamdevs.com`
- `PORT` (optional): defaults to `8787`
- `PUBLIC_BASE_URL` (optional): public URL for callbacks; defaults to `http://localhost:8787`
- `APP_REDIRECT_URI` (optional): app deep link target; defaults to `hestia://oauth-callback`
- `POCKETBASE_SUPERUSER_EMAIL` (required): PocketBase superuser email for impersonation flow
- `POCKETBASE_SUPERUSER_PASSWORD` (required): PocketBase superuser password for impersonation flow
- `GOOGLE_CLIENT_IDS` (optional): comma-separated allowed Google OAuth client IDs (audience check)
- `ENABLED_NATIVE_PROVIDERS` (optional): comma-separated providers for native auth route, defaults to `google`

## Install

```bash
bun install
```

## Run

```bash
POCKETBASE_URL=https://hestia.dev.shivamdevs.com bun run dev

# Native Google token flow requires:
# POCKETBASE_SUPERUSER_EMAIL=...
# POCKETBASE_SUPERUSER_PASSWORD=...
# GOOGLE_CLIENT_IDS=<web-client-id>,<android-client-id>
# ENABLED_NATIVE_PROVIDERS=google
```

## Endpoints

- Health: `GET /health`
- Native provider auth (provider token -> PocketBase token): `POST /auth/native/:provider`
- Start Google OAuth: `GET /auth/google/start?app_redirect=hestia://oauth-callback`
- Google OAuth callback: `GET /auth/google/callback`
- Session exchange: `GET /auth/session/:id`

### Native provider endpoint

Current implemented provider:

- `google`: expects `{ "idToken": "..." }`

Adding a provider later is now two steps:

1. Add provider name in `ENABLED_NATIVE_PROVIDERS`
2. Implement verifier in `resolveNativeIdentity()`

## Google Cloud Console Callback URL

Register this callback URL for your backend OAuth client:

`{PUBLIC_BASE_URL}/auth/google/callback`

Examples:

- Local: `http://localhost:8787/auth/google/callback`
- Public: `https://api.hestia.dev.shivamdevs.com/auth/google/callback`
