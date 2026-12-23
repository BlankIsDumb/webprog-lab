# Task Manager

Express app with Google sign-in (OAuth 2.0 Authorization Code + PKCE) and server-side sessions.

## Run it

Needs Node 22+ and Docker.

1. `npm install`
2. `cp .env.example .env && chmod 600 .env`, then fill in the blanks
3. `docker compose up -d --wait` (MySQL on port 3307)
4. `npm run dev`, then open <http://localhost:3100>

Use `localhost`, not `127.0.0.1`: the session cookie and the redirect URI are tied to the host name.

## Google Cloud setup (once per team)

1. Create a project at <https://console.cloud.google.com>.
2. OAuth consent screen: External, scopes `openid email profile`, add every teammate as a test user.
3. Credentials → Create credentials → OAuth client ID → Web application.
   - JavaScript origin: `http://localhost:3100`
   - Redirect URI: `http://localhost:3100/auth/google/callback`
4. Put the client ID and secret in `.env`. Never commit them or paste them in chat.

## Routes

| Route | What it does |
|---|---|
| `GET /login` | Page with the Google button |
| `GET /auth/google` | Creates state + PKCE, redirects to Google |
| `GET /auth/google/callback` | Checks state, verifies the ID token and domain, starts the session |
| `POST /auth/logout` | Ends the session and clears the cookie |
| `GET /api/me` | The signed-in user, or 401 |
