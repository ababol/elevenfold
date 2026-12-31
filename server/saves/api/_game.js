// Saved games, the personal link by email, and the leaderboard. query(text, values) gives back rows, mail({to, link}) sends (null: no email here); tests/online.js hands over its own.
// A player is a key, 128 random bits their browser made up. Whoever has the key has the saves, so it is in the personal link, and only its hash is kept here. No names, no accounts.
//   {do: 'load', key, level}                 -> {text, mail}: the saved game, or null; whether links can be emailed
//   {do: 'save', key, level, text}           -> {saved: true}, {newer: text}: another device was later, or {lost: true}: this game has ended in death somewhere
//   {do: 'mail', key, to, path}              -> {sent: true}: the player's link, to one address. The address is used once and never kept, only a name for it that changes every day, to count
//   {do: 'seen', key, journey, from, level, deaths, days, time, run, at, two, test} -> {counts, why}: a journey tells how far it is, every half minute and at every death, so that nobody can take one back (see WATCHING)
//   {do: 'score', key, journey, name, kills, device, version, made} -> {id, counted, why}: device is 'desktop', 'mobile' or 'tablet', version such as '0.1', made its commit; anything else is kept as unknown
//   {do: 'board'}                            -> {rows}: fewest deaths, then fewest days, then the fastest time (Arnaud, 2026-12-26); the best of every version of the game
//   {do: 'report', key, id}                  -> {told: true}: this nickname is rude. After three players have said so it reads "Player"; the score stays, so nobody can report a rival off the board
//   {do: 'forget', key}                      -> {gone: true}: every journey and score of this player is deleted. Saved games stay
import {createHash} from 'node:crypto';
import {rude} from './_names.js';
const TOWER = [1, 2, 13, 3, 5, 7, 6, 8, 11, 10, 9, 12], LEVELS = 13, BIG = 120000, NEW_A_DAY = 60, PLACES_A_DAY = 60, JOURNEYS_A_DAY = 100, SAVES_A_DAY = 20000, SCORES_A_DAY = 5, FULL = 800e6, TOP = 200, REPORTS = 3, FORGET = 180, MAILS = {player: 5, who: 10, address: 3, all: 90}; // emails a day; Resend sends 100 a day for free
// TOWER: the same as in core/rules/data.js (tests/online.js compares them): the levels a journey goes through, in this order. LEVELS: the highest number a level has.
// BIG: letters of one saved game; the largest real ones have 33,000. PLACES_A_DAY: new saved games of one connection. FULL: bytes in the database (the free one holds 1 GB); from there on nobody new is taken in, and everybody who is here goes on saving. FORGET: days after which a journey that nobody finished is deleted.
/* ---------- WATCHING (Arnaud, 2026-12-31: "I want to make sure there is no way to trick the leaderboard")
   The rules run in the player's browser, so the numbers come from there. What this service adds is a clock and a memory:
   - a journey counts only if it began on the ground floor and was told here from its first minutes on;
   - its time can't grow faster than the time that really passes, and every floor of the tower needs FLOOR seconds of it, one after the other;
   - its time never runs backwards: whoever puts an older save back in place, to undo a death, gets that death all the same, and one if there was none;
   - play that nobody saw is fine while the game stays open (a train, a lift). Once it was closed in between, nobody can tell what happened, so more than LOOSE seconds of that in one journey and it no longer counts.
   A program that plays along with all of this for hours can still make up a believable score. `hidden` is for that. */
const FLOOR = 240, LATE = 300, SLACK = 20, AHEAD = 60, LOOSE = 300; // seconds. LATE: the first news of a journey has to come before. SLACK: a game that crashed goes on from a save a few seconds old. AHEAD: news that took its time
const TABLES = [
  `create table if not exists players (id bigint generated always as identity primary key, key_hash text not null unique, made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create table if not exists saves (player bigint not null references players on delete cascade, level smallint not null, at bigint not null, over boolean not null, text text not null, primary key (player, level))`,
  `create table if not exists ended (player bigint not null references players on delete cascade, game text not null, at timestamptz not null default now(), primary key (player, game))`,
  `create table if not exists journeys (player bigint not null references players on delete cascade, id text not null, began_in smallint not null, deaths int not null, days int not null, time int not null, levels int not null default 0, began timestamptz not null default now(), name text, kills int, done timestamptz, primary key (player, id))`,
  `alter table journeys add column if not exists device text, add column if not exists version text, add column if not exists made text, add column if not exists seen jsonb, add column if not exists hidden boolean not null default false`, // hidden: set it to true by hand to take a score off the board. levels, seen: from before 2026-12-31, no longer used
  `alter table journeys add column if not exists place smallint not null default 0, add column if not exists played jsonb not null default '{}', add column if not exists last float8, add column if not exists told bigint not null default 0, add column if not exists run text, add column if not exists undone int not null default 0, add column if not exists lost_days int not null default 0, add column if not exists lost_time int not null default 0, add column if not exists loose int not null default 0, add column if not exists out text, add column if not exists two boolean not null default false`, // place: the floor, from 0. played: {level: seconds}. last: when it was told, told: the player's own count of the news, run: which start of the program told it. undone: older saves put back, lost_days and lost_time: what they would have taken away. loose: seconds nobody saw. out: why it doesn't count. two: with a friend
  `alter table players add column if not exists blocked boolean not null default false`, // set it to true by hand: none of this player's scores is shown, and no new one is taken
  `create table if not exists reports (player bigint not null references players on delete cascade, id text not null, primary key (id, player))`,
  `create index if not exists journeys_board on journeys (deaths, days, time) where done is not null`,
  `create table if not exists asked (who text not null, day date not null default current_date, what text not null, n int not null default 1, primary key (who, day, what))`,
];
const DEVICES = ['desktop', 'mobile', 'tablet'], shaped = (v, shape) => typeof v === 'string' && shape.test(v) ? v : null, whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most, word = v => typeof v === 'string' && /^\w{1,40}$/.test(v), no = (status, error) => ({status, error});
export const nameOf = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
/** the connection an address belongs to. One home has 2^64 addresses of the new kind (IPv6), so only their first half counts */
export const netOf = ip => { ip = String(ip ?? ''); if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^::ffff:/i, ''); const [a, b] = ip.split('::').map(s => s ? s.split(':') : []); return (b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a).slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':'); };

export function createGame(query, mail = null) {
  let ready = null; const tables = () => ready ||= (async () => { for (const t of TABLES) await query(t, []); })().catch(e => { ready = null; throw e; });
  const often = async (who, what, most) => (await query(`insert into asked (who, what) values ($1, $2) on conflict (who, day, what) do update set n = asked.n + 1 returning n`, [who, what]))[0].n > most;
  const find = async key => (await query(`update players set seen = now() where key_hash = $1 returning id`, [hash(key)]))[0]?.id, hash = key => createHash('sha256').update(key).digest('hex');

  const full = async () => +(await query(`select pg_database_size(current_database()) as size`, []))[0].size > FULL;
  const sweep = async () => { await query(`delete from asked where day < current_date - 2`, []); await query(`delete from journeys where done is null and coalesce(to_timestamp(last), began) < now() - interval '${FORGET} days'`, []); await query(`delete from players p where seen < now() - interval '${FORGET} days' and not exists (select 1 from saves where player = p.id) and not exists (select 1 from journeys where player = p.id)`, []); };
  /** the player with this key, a new one if need be; or {status, error} */
  const enter = async (key, who) => { const known = await find(key); if (known) return known; if (await often(who, 'new', NEW_A_DAY)) return no(429, 'too many new players'); if (await full()) return no(507, 'no room for new players'); if ((Math.random() * 50 | 0) === 0) await sweep(); return (await query(`insert into players (key_hash) values ($1) on conflict (key_hash) do update set seen = now() returning id`, [hash(key)]))[0].id; };

  const DO = {
    async load({key, level}) {
      const player = await find(key); if (!player) return {text: null, mail: !!mail};
      return {text: (await query(`select text from saves where player = $1 and level = $2`, [player, level]))[0]?.text ?? null, mail: !!mail};
    },
    async save({key, level, text}, who) {
      if (typeof text !== 'string' || text.length > BIG) return no(413, 'too much'); let r; try { r = JSON.parse(text); } catch { return no(400, 'not a saved game'); }
      const t = r?.trail; if (!t || !whole(r.at, 1e14) || !word(t.id) || !whole(t.from, LEVELS) || ![[t.deaths, 1e5], [t.days, 1e5], [t.time, 1e8]].every(([v, m]) => whole(v, m))) return no(400, 'not a saved game');
      if (r.at > Date.now() + 864e5) return no(400, 'from the future'); if (!r.over && !word(r.game)) return no(400, 'not a saved game');
      if (await often(who, 'save', SAVES_A_DAY)) return no(429, 'too often');
      const player = await enter(key, who); if (player.error) return player;
      if (r.over) for (const g of [].concat(r.ended || []).filter(word).slice(0, 4)) await query(`insert into ended (player, game) values ($1, $2) on conflict do nothing`, [player, g]);
      if (!(await query(`select 1 from saves where player = $1 and level = $2`, [player, level])).length && await often(who, 'place', PLACES_A_DAY)) return no(429, 'too many new saved games');
      const [kept] = await query(`insert into saves (player, level, at, over, text) select $1::bigint, $2::smallint, $3::bigint, $4::boolean, $5::text where $4::boolean or not exists (select 1 from ended where player = $1::bigint and game = $6::text)
        on conflict (player, level) do update set at = excluded.at, over = excluded.over, text = excluded.text where saves.at <= excluded.at returning at`, [player, level, r.at, !!r.over, text, r.game || '']);
      if (!kept) { if (!r.over && (await query(`select 1 from ended where player = $1 and game = $2`, [player, r.game])).length) return {lost: true}; return {newer: (await query(`select text from saves where player = $1 and level = $2`, [player, level]))[0]?.text ?? null}; }
      return {saved: true};
    },
    // Anybody can write any address in here, so nobody gets more than a few, and the email says nothing a stranger could choose.
    async mail({key, to, path = '/'}, who, site) {
      if (!mail) return no(503, 'no email here'); to = String(to ?? '').trim().toLowerCase(); if (to.length > 200 || !/^[^\s@<>,;:"'()\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(to)) return no(400, 'not an address'); if (!/^\/([\w-]+\/)*([\w-]+\.html)?$/.test(path)) return no(400, 'no such page');
      const player = await find(key); if (!player || !(await query(`select 1 from saves where player = $1 and not over limit 1`, [player])).length) return no(404, 'nothing saved');
      for (const [name, what, most] of [[`player ${player}`, 'mail', MAILS.player], [who, 'mail', MAILS.who], [hash(`${new Date().toISOString().slice(0, 10)} ${to}`).slice(0, 24), 'mailed', MAILS.address], ['all', 'mail', MAILS.all]]) if (await often(name, what, most)) return no(429, 'enough for today');
      await mail({to, link: `${site}${path}#resume-${key}`}); return {sent: true};
    },
    async seen({key, journey, from, level, deaths, days, time, run, at, two, test}, who) {
      const i = TOWER.indexOf(level); if (!word(journey) || !word(run) || i < 0 || ![[from, LEVELS], [deaths, 1e5], [days, 1e5], [time, 1e8], [at, 1e14]].every(([v, m]) => whole(v, m))) return no(400, 'not a journey');
      if (await often(who, 'seen', SAVES_A_DAY)) return no(429, 'too often'); if ((Math.random() * 500 | 0) === 0) await sweep(); const player = await enter(key, who); if (player.error) return player;
      if (from !== 1 || test) { await query(`update journeys set out = coalesce(out, 'test') where player = $1 and id = $2 and done is null`, [player, journey]); return {counts: false, why: 'test'}; }
      for (let again = 0; again < 4; again++) {
        const [j] = await query(`select *, extract(epoch from now())::float8 as now from journeys where player = $1 and id = $2`, [player, journey]);
        if (!j || j.last === null && !j.done) { // the first news of it
          if (await often(who, 'journey', JOURNEYS_A_DAY)) return no(429, 'too many new journeys'); const out = i || time > LATE ? 'start' : null;
          if ((await query(`insert into journeys (player, id, began_in, deaths, days, time, played, last, told, run, two, out, place) values ($1, $2, 1, $3, $4, $5, $6, extract(epoch from now()), $7, $8, $9, $10, $11) on conflict (player, id) do update set deaths = excluded.deaths, days = excluded.days, time = excluded.time, played = excluded.played, last = excluded.last, told = excluded.told, run = excluded.run, place = excluded.place, out = 'start' where journeys.last is null returning id`, [player, journey, deaths, days, time, JSON.stringify({[level]: time}), at, run, !!two, out, i])).length) return out ? {counts: false, why: out} : {counts: true};
          continue;
        }
        if (j.done) return {counts: true, done: true}; if (run === j.run && at <= +j.told) return answer(j); // overtaken by later news
        const grew = time - j.time, passed = j.now - j.last, back = deaths < j.deaths || days < j.days || grew < -SLACK, n = {...j, run, told: at, place: i, two: j.two || !!two, deaths, days, time: back ? time : Math.max(time, j.time), played: {...j.played}};
        if (back) { n.undone += Math.max(1, j.deaths - deaths); n.lost_days += Math.max(0, j.days - days); n.lost_time += Math.max(0, j.time - time); }
        else if (grew > 0) {
          if (grew > passed + AHEAD) n.out ||= 'clock'; if (run !== j.run && (n.loose += grew) > LOOSE) n.out ||= 'gap';
          const floors = i > j.place ? TOWER.slice(j.place, i + 1) : [level]; for (const f of floors) n.played[f] = Math.round(((n.played[f] || 0) + Math.min(grew, passed + AHEAD) / floors.length) * 10) / 10; // floors that went by unseen share what was played meanwhile
        }
        if ((await query(`update journeys set deaths = $3, days = $4, time = $5, played = $6, last = extract(epoch from now()), told = $7, run = $8, two = $9, place = $10, undone = $11, lost_days = $12, lost_time = $13, loose = $14, out = $15 where player = $1 and id = $2 and told = $16 and run = $17 and done is null returning id`, [player, journey, n.deaths, n.days, n.time, JSON.stringify(n.played), at, run, n.two, i, n.undone, n.lost_days, n.lost_time, n.loose, n.out, j.told, j.run])).length) return answer(n); // two at the same moment would both get the time that passed: the second one looks again
      }
      return no(503, 'try again');
    },
    async score({key, journey, name, kills, device, version, made}, who) {
      name = nameOf(name); if (!word(journey) || !name || !whole(kills, 1e7)) return no(400, 'not a score'); if (rude(name)) return {counted: false, why: 'name'}; const player = await find(key); if (!player) return no(404, 'unknown player');
      const [j] = await query(`select *, extract(epoch from now() - began)::float8 as gone from journeys where player = $1 and id = $2`, [player, journey]); if (!j) return no(404, 'unknown journey'); if (j.done) return {id: `${player}-${journey}`, counted: true};
      const deaths = j.deaths + j.undone, days = j.days + j.lost_days, time = j.time + j.lost_time; if ((await query(`select blocked from players where id = $1`, [player]))[0].blocked) return {counted: false, why: 'blocked'}; if (j.began_in !== 1 || j.out || j.last === null) return {counted: false, why: j.out || 'start'};
      if (j.place !== TOWER.length - 1 || TOWER.some(n => !(j.played[n] >= FLOOR))) return {counted: false, why: 'floors'}; if (j.time > j.gone * 1.1 + 600 || days < TOWER.length) return {counted: false, why: 'clock'};
      if (await often(who, 'score', SCORES_A_DAY)) return no(429, 'enough for today');
      await query(`update journeys set done = now(), name = $3, kills = $4, device = $5, version = $6, made = $7, deaths = $8, days = $9, time = $10, undone = 0, lost_days = 0, lost_time = 0 where player = $1 and id = $2 and done is null`, [player, journey, name, kills, DEVICES.includes(device) ? device : null, shaped(version, /^[\d.]{1,12}$/), shaped(made, /^[\w +-]{1,24}$/), deaths, days, time]); return {id: `${player}-${journey}`, counted: true};
    },
    async board() { return {rows: (await query(`select *, (select count(*) from reports where reports.id = j.player || '-' || j.id) >= ${REPORTS} as rude from (select *, row_number() over (partition by version order by deaths, days, time, done) as place_ from journeys where done is not null and not hidden and not exists (select 1 from players where id = journeys.player and blocked)) j where place_ <= ${TOP} order by deaths, days, time, done`, [])).map(r => ({id: `${r.player}-${r.id}`, name: r.rude ? 'Player' : r.name, deaths: r.deaths, day: r.days, time: r.time, kills: r.kills, device: r.device, version: r.version, made: r.made, two: r.two}))}; },
    // Only who has really played may report, and it changes the name, never the place
    async report({key, id}, who) {
      if (typeof id !== 'string' || !/^\d{1,18}-\w{1,40}$/.test(id)) return no(400, 'no such score'); const player = await find(key); if (!player || !(await query(`select 1 from journeys where player = $1 and time >= 600 limit 1`, [player])).length) return {told: false}; if (await often(who, 'report', 20)) return no(429, 'enough for today');
      if (!(await query(`select 1 from journeys where player || '-' || id = $1 and done is not null`, [id])).length) return no(404, 'no such score'); await query(`insert into reports (player, id) values ($1, $2) on conflict do nothing`, [player, id]); return {told: true};
    },
    async forget({key}) { const player = await find(key); if (player) { await query(`delete from reports where id in (select player || '-' || id from journeys where player = $1)`, [player]); await query(`delete from journeys where player = $1`, [player]); await query(`delete from players p where id = $1 and not exists (select 1 from saves where player = p.id)`, [player]); } return {gone: true}; },
  };
  const answer = j => j.out ? {counts: false, why: j.out} : {counts: true};
  return async (ask, who = '', site = '') => {
    const f = Object.hasOwn(DO, ask?.do) && DO[ask.do]; if (!f) return no(400, 'what?'); if (ask.do !== 'board' && !/^[\w-]{22}$/.test(ask.key)) return no(400, 'no key'); if (/^(load|save)$/.test(ask.do) && !(whole(ask.level, LEVELS) && ask.level)) return no(400, 'no level');
    await tables(); return f(ask, who, site);
  };
}
