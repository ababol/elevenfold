#!/bin/bash
# Puts the keys of the backup route into the worker, straight from Cloudflare to Cloudflare: nothing is shown and nothing is written to this computer. Once the worker is online:   bash server/relay/keys.sh
# Needs Cloudflare's command line (npm i -g cf) and jq. The right for TURN keys is realtime.write (calls.write is refused).
set -euo pipefail; export CF_SEND_TELEMETRY=false; W=elevenfold-relay; SITE=${SITE:-https://elevenfold-relay.elevenfoldgame.workers.dev/ice}
why() { jq -r '.error.message // empty' 2>/dev/null <<<"$1" | head -c 300 | sed 's/^/  Cloudflare says: /'; echo; } # only for what cf writes as an error, never for an answer
put() { local e; if e=$(tr -d '\r\n ' | cf workers secrets update "$1" --worker "$W" --type secret_text 2>&1 >/dev/null); then echo "  $1 is in place"; else echo "  $1 was refused. Nothing is lost."; why "$e"; exit 1; fi; }
echo "1 of 3: sign in once more, because making the key needs another right (Realtime). Approve it in the browser."
cf auth login --scopes account:read realtime.write workers-scripts.read workers-scripts.write || { echo "  The sign-in didn't work. Run this again."; exit 1; }
if ! E=$(cf realtime turn keys list 2>&1 >/dev/null); then echo "  Cloudflare doesn't let this sign-in work with keys. Nothing was created."; why "$E"; exit 1; fi
echo "2 of 3: a new key for the backup route"
K=$(cf realtime turn keys create --name elevenfold 2>/dev/null) || { echo "  Cloudflare refused to create it."; exit 1; }
jq -er '.uid // .result.uid' <<<"$K" | put TURN_KEY_ID; jq -er '.secret // .result.secret' <<<"$K" | put TURN_KEY_TOKEN; unset K
echo "3 of 3: a key that can only read your usage, for the stop at 900 GB"
echo "  In the page that opens: check that it says Account Analytics, Read, and nothing else. Then Continue to summary, Create Token, Copy."
U='https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_analytics%22%2C%22type%22%3A%22read%22%7D%5D&accountId=%2A&zoneId=all&name=elevenfold-relay-usage'; { command -v open >/dev/null && open "$U"; } || echo "  $U"
read -rsp "  Paste it here (it stays invisible) and press Enter: " T; echo; [ -n "$T" ] || { echo "  Nothing was pasted. Run this again."; exit 1; }
printf %s "$T" | put ANALYTICS_TOKEN; unset T
echo "Checking (up to a minute) ..."; S=; for _ in 1 2 3 4 5 6; do sleep 10; S=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$SITE" || true); [ "$S" = 200 ] && break; done
[ "$S" = 200 ] && echo "Done, the backup route answers." || echo "The keys are in place, but the backup route answers $S instead of 200."
