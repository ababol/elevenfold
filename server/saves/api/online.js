// The game's own little service: saved games, personal links by email and the leaderboard, on the same address as the game. What it does is in _game.js, the tables are made by themselves.
// It needs DATABASE_URL, which Vercel sets when a Neon database is connected to the project. Without it, it answers 503 and the game keeps its saves in the browser alone.
// Emails need RESEND_API_KEY (a key that may only send, for our domain). Without it the game offers the link for copying alone.
import {neon} from '@neondatabase/serverless';
import {createHash} from 'node:crypto';
import {createGame, netOf} from './_game.js';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL, sql = url && neon(url), game = sql && createGame((text, values) => sql.query(text, values), process.env.RESEND_API_KEY ? mail : null);
const FROM = process.env.MAIL_FROM || 'ElevenFold <play@email-elevenfold.babol.io>';
async function mail({to, link}) {
  const lines = ['Open this link on any device to continue your game of ElevenFold:', 'It always leads to your newest saved game. Keep it to yourself: whoever has it can play your game.', 'You get this email because somebody typed your address into the game. If that wasn\'t you, just ignore it. We don\'t keep your address.'];
  const html = `<div style="font:16px/1.5 sans-serif;color:#1d2a4d;max-width:480px"><p>${lines[0]}</p><p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#ffc976;color:#17213f;font-weight:bold;text-decoration:none">Continue my game</a></p><p>${lines[1]}</p><p style="font-size:13px;color:#66708c">${lines[2]}</p></div>`;
  const r = await fetch('https://api.resend.com/emails', {method: 'POST', headers: {authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json'}, body: JSON.stringify({from: FROM, to: [to], subject: 'Continue your game of ElevenFold', html, text: `${lines[0]}\n${link}\n\n${lines[1]}\n\n${lines[2]}`})});
  if (!r.ok) throw Error(`Resend says ${r.status}: ${(await r.text()).slice(0, 200).replace(/\S+@\S+/g, '(address)')}`);
}
// The link in an email leads to an address of this project only, whatever the request says. Vercel sets these names.
const HOSTS = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean), siteOf = host => !HOSTS.length || HOSTS.includes(host) ? host : HOSTS[0];
// The Mac and iPhone apps have the game inside them and ask from there (Arnaud, 2026-12-31: one leaderboard for everybody). They only get the leaderboard: saved games and emails stay with this site's own pages.
// So does the browser version on itch.io (Arnaud, 2027-01-01). Every game there is served from this same address, so another game could ask too, out of its visitors' browsers. It gets nothing that anybody couldn't ask for with a program of their own, and what comes from there is marked (`via` in the table journeys), to take it off the board at once if need be.
const ITCH = 'https://html-classic.itch.zone', APPS = ['game://elevenfold', ITCH], FOR_APPS = ['score', 'board', 'report', 'forget'];
const answer = (status, body, app = null) => new Response(body && JSON.stringify(body), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...app ? {'access-control-allow-origin': app, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400'} : {}}});
const appOf = request => { const from = request.headers.get('origin'); return APPS.includes(from) ? from : null; }, hostOf = from => { try { return new URL(from).host; } catch { return null; } }; // "null" is an origin too

export async function OPTIONS(request) { const app = appOf(request); return app ? answer(204, null, app) : answer(403, {error: 'only from the game itself'}); }

export async function POST(request) {
  const app = appOf(request), say = (status, body) => answer(status, body, app); if (!game) return say(503, {error: 'no database'});
  const from = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') || request.headers.get('host'); if (from && !app && hostOf(from) !== host) return say(403, {error: 'only from the game itself'});
  if (+request.headers.get('content-length') > 400000) return say(413, {error: 'too much'}); let ask; try { ask = JSON.parse(await request.text()); } catch { return say(400, {error: 'not JSON'}); }
  if (app && !FOR_APPS.includes(ask?.do)) return say(403, {error: 'not for apps'});
  const day = new Date().toISOString().slice(0, 10), who = createHash('sha256').update(`${day} ${netOf(request.headers.get('x-real-ip'))} ${url}`).digest('hex').slice(0, 24); // which connection asks, as a name that changes every day and can't be turned back into an address
  try { const {status = 200, ...body} = await game(ask, who, `https://${siteOf(host)}`, app === ITCH ? 'itch' : null); return say(status, body); } catch (e) { console.error(e); return say(500, {error: 'try again'}); }
}
