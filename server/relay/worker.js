// Hands out short-lived keys for the backup route of a game for two: Cloudflare's TURN service passes the game on where two homes find no direct way. The long-lived key never leaves Cloudflare.
// It also watches the cost, because Cloudflare has no spending limit for TURN: no new keys above STOP_GB in a month, and every five minutes the keys in use are taken back then, or one that carried far more than a game ever does.
// Secrets (npx wrangler secret put NAME): TURN_KEY_ID, TURN_KEY_TOKEN, ANALYTICS_TOKEN (right: Account Analytics, read). Settings: wrangler.jsonc. Set it up: README.md. Test: node server/relay/test.mjs
const LASTS = 4 * 3600; // seconds a key works; the game asks for a new one before that (core/coop/line.js)
const GB = 1e9, FRESH = 10 * 60e3; // how long the month's number is good for
let known = {at: -Infinity, bytes: 0}; // what this copy of the program last heard about the month

async function ask(env, query, variables) {
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {method: 'POST', headers: {authorization: `Bearer ${env.ANALYTICS_TOKEN}`, 'content-type': 'application/json'}, body: JSON.stringify({query, variables: {account: env.ACCOUNT_ID, ...variables}})});
  const o = await r.json(); if (!r.ok || o.errors?.length || !o.data) throw new Error('usage unknown: ' + JSON.stringify(o.errors || r.status)); return o.data.viewer.accounts[0].callsTurnUsageAdaptiveGroups;
}
async function month(env, now = Date.now()) { // bytes sent since the first of the month
  if (now - known.at < FRESH) return known.bytes; const from = new Date(now).toISOString().slice(0, 8) + '01';
  const l = await ask(env, 'query($account: string, $from: Date) { viewer { accounts(filter: {accountTag: $account}) { callsTurnUsageAdaptiveGroups(limit: 1, filter: {date_geq: $from}) { sum { egressBytes } } } } }', {from});
  known = {at: now, bytes: l[0]?.sum.egressBytes || 0}; return known.bytes;
}
const service = (env, path, body) => fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/${path}`, {method: 'POST', headers: {authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'content-type': 'application/json'}, body: body && JSON.stringify(body)});
const answer = (status, o) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*'}});

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/ice') return answer(404, {error: 'nothing here'}); if (request.method !== 'GET') return answer(405, {error: 'GET only'});
    const {success} = await env.PER_HOME.limit({key: request.headers.get('cf-connecting-ip') || 'unknown'}); if (!success) return answer(429, {error: 'too often'});
    try {
      if (await month(env) > env.STOP_GB * GB) return answer(503, {error: 'the backup route is used up for this month'});
      const r = await service(env, 'generate-ice-servers', {ttl: LASTS}); if (!r.ok) throw new Error('no key: ' + r.status); const {iceServers} = await r.json();
      return answer(200, {iceServers: [iceServers].flat().map(s => ({...s, urls: [s.urls].flat().filter(u => !/:53(\?|$)/.test(u))})), lasts: LASTS}); // browsers never get through on port 53 and only wait for it
    } catch (e) { console.error(e.message); return answer(503, {error: 'not now'}); } // when the usage can't be read, nobody gets a key: a game that connects directly doesn't need one
  },
  async scheduled(event, env) {
    known.at = -Infinity; const all = await month(env) > env.STOP_GB * GB, from = new Date(Date.now() - (LASTS + 1800) * 1000).toISOString();
    const users = await ask(env, 'query($account: string, $from: Time) { viewer { accounts(filter: {accountTag: $account}) { callsTurnUsageAdaptiveGroups(limit: 1000, orderBy: [sum_egressBytes_DESC], filter: {datetime_geq: $from}) { dimensions { username } sum { egressBytes } } } } }', {from});
    for (const u of users) if (u.dimensions.username && (all || u.sum.egressBytes > env.ONE_KEY_GB * GB)) { const r = await service(env, `${encodeURIComponent(u.dimensions.username)}/revoke`); console.log('taken back', Math.round(u.sum.egressBytes / 1e6), 'MB', r.status); }
  }
};
export const forget = () => { known = {at: -Infinity, bytes: 0}; }; // for the test
