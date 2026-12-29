# The backup route for a game for two
Two homes usually find a direct way to each other. Where they don't, Cloudflare's TURN service passes the game on, still encrypted. `worker.js` hands out the short-lived keys for it, at `/ice`; the game asks for one in `core/coop/line.js` (`SERVERS.relay`).

Cost: 1,000 GB a month are free, then $0.05 for each GB (https://developers.cloudflare.com/realtime/turn/faq/). Cloudflare has no spending limit for this, so the worker has its own: `STOP_GB` and `ONE_KEY_GB` in `wrangler.jsonc`.

Set it up, in an account with Cloudflare Realtime activated:
1. `npx wrangler login`
2. A TURN key: dashboard, Realtime, TURN Server. A token with the one right "Account Analytics: Read": dashboard, Manage account, API tokens.
3. In this folder, each asks for its value and keeps it at Cloudflare: `npx wrangler secret put TURN_KEY_ID`, `TURN_KEY_TOKEN`, `ANALYTICS_TOKEN`, `ACCOUNT_ID`.
4. `npx wrangler deploy`, then put its address with `/ice` into `SERVERS.relay`.

None of these values belongs in the repository, in the game or in a message.

Tests: `node server/relay/test.mjs` (a made-up Cloudflare), `node tests/relay-two.js build/01` (two real pages over a TURN server on this computer; `RELAY=https://...` tries the real one).
