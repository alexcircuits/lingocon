# Mobile app API

The native Android app signs in through the website and then talks to `/api/mobile/v1` with a
bearer token. Tokens are ordinary `ExtensionToken`s (90 days), so users see and revoke them under
**Settings → Extension**. Writes go through the same services as the studio's Server Actions:
validation, permission scopes, activity log and cache revalidation behave identically.

## Sign-in (OAuth 2.0 authorization code + PKCE)

1. The app creates a random `code_verifier` and `state`, and opens in a Custom Tab:
   `/mobile/authorize?code_challenge=<S256(verifier)>&code_challenge_method=S256&state=<state>&redirect_uri=lingocon://auth/callback`
2. Signed-out users are sent to `/login?callbackUrl=…` (GitHub, Google or email) and come back.
3. The consent page posts to `POST /api/mobile/authorize`, which answers `303` to
   `lingocon://auth/callback?code=…&state=…` (or `error=access_denied` on Cancel).
4. The app calls `POST /api/mobile/token` with `{ code, code_verifier, device_name? }` and gets
   `{ token, expiresAt }`. Codes are HMAC-signed with `AUTH_SECRET` and live 2 minutes.

Only `lingocon://auth/callback` is accepted as redirect URI. `DELETE /api/mobile/token` (with the
bearer token) signs that one device out.

## Endpoints (`Authorization: Bearer <token>`)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/mobile/v1/me` | Signed-in user |
| GET | `/api/mobile/v1/languages` | Owned + collaborating languages with counts |
| GET | `/api/mobile/v1/languages/:id` | Overview, includes `canEdit` |
| GET, POST | `/api/mobile/v1/languages/:id/dictionary` | `?q=&page=&pageSize=&since=` |
| GET, PATCH, DELETE | `/api/mobile/v1/languages/:id/dictionary/:entryId` | GET includes example sentences |
| GET, POST | `/api/mobile/v1/languages/:id/grammar` | List without content; POST derives a unique slug |
| GET, PATCH, DELETE | `/api/mobile/v1/languages/:id/grammar/:pageId` | Send `expectedUpdatedAt`; 409 `STALE_REVISION` on conflict |
| GET, POST | `/api/mobile/v1/languages/:id/script` | Alphabet in order; POST appends |
| PATCH, DELETE | `/api/mobile/v1/languages/:id/script/:symbolId` | |

Errors are `{ error, code? }` with 400 (validation), 401 (token), 403 (no permission),
404 (not found / private), 409 (conflict).
