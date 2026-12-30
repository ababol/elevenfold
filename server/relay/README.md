# The backup route for a game for two
Two homes usually find a direct way to each other. Where they don't, Cloudflare's TURN service passes the game on, still encrypted. `worker.js` hands out the short-lived keys for it, at `/ice`; the game asks for one in `core/coop/line.js` (`SERVERS.relay`).

Cost: 1,000 GB a month are free, then $0.05 for each GB (https://developers.cloudflare.com/realtime/turn/faq/). Cloudflare has no spending limit for this, so the worker has its own: `STOP_GB` and `ONE_KEY_GB` in `cloudflare.config.ts`.

Set it up, in an account with Cloudflare Realtime activated:
1. `npm i -g cf`, then `cf auth login`.
2. Deploy this folder, with the account's number as `ACCOUNT_ID` (a secret of the worker too, although it isn't secret).
3. `bash server/relay/keys.sh`: makes the key for the backup route and takes one that can only read the usage. Both go straight into the worker's secrets (`TURN_KEY_ID`, `TURN_KEY_TOKEN`, `ANALYTICS_TOKEN`).
4. Put the worker's address with `/ice` into `SERVERS.relay`, and its host into the list of the Mac and Steam apps.

None of these values belongs in the repository, in the game or in a message.

Tests: `node server/relay/test.mjs` (a made-up Cloudflare), `node tests/relay-two.js build/01` (two real pages over a TURN server on this computer; `RELAY=https://...` tries the real one).
