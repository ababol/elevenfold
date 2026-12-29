#!/bin/bash
# Puts the keys of the backup route into the worker, straight from Cloudflare to Cloudflare: nothing is shown and nothing is written to this computer. Run it yourself, once the worker is online:   bash server/relay/keys.sh
# Needs Cloudflare's command line, signed in (npm i -g cf; cf auth login), and jq.
set -euo pipefail; export CF_SEND_TELEMETRY=false; W=elevenfold-relay
put() { tr -d '\r\n ' | cf workers secrets update "$1" --worker "$W" --type secret_text >/dev/null 2>&1 && echo "  $1 is in place" || { echo "  $1 was refused. Nothing is lost, tell Claude."; exit 1; }; }
echo "1 of 2: a new key for the backup route"
K=$(cf realtime turn keys create --name elevenfold 2>/dev/null) || { echo "  Cloudflare refused to create it. Tell Claude."; exit 1; }
jq -er '.uid // .result.uid' <<<"$K" | put TURN_KEY_ID; jq -er '.secret // .result.secret' <<<"$K" | put TURN_KEY_TOKEN; unset K
echo "2 of 2: a key that can only read your usage, for the stop at 900 GB"
echo "  In the page that opens: check that it says Account Analytics, Read. Then Continue to summary, Create Token, Copy."
U='https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_analytics%22%2C%22type%22%3A%22read%22%7D%5D&name=elevenfold-relay-usage'; { command -v open >/dev/null && open "$U"; } || echo "  $U"
read -rsp "  Paste it here (it stays invisible) and press Enter: " T; echo; [ -n "$T" ] || { echo "  Nothing was pasted. Run this again."; exit 1; }
printf %s "$T" | put ANALYTICS_TOKEN; unset T; echo "Done. Tell Claude."
