// Saved games, the personal link by email, and the leaderboard. query(text, values) gives back rows, mail({to, link}) sends (null: no email here); tests/online.js hands over its own.
// A player is a key, 128 random bits their browser made up. Whoever has the key has the saves, so it is in the personal link, and only its hash is kept here. No names, no accounts.
//   {do: 'load', key, level}                 -> {text, mail}: the saved game, or null; whether links can be emailed
//   {do: 'save', key, level, text}           -> {saved: true}, {newer: text}: another device was later, or {lost: true}: this game has ended in death somewhere
//   {do: 'mail', key, to, path}              -> {sent: true}: the player's link, to one address. The address is used once and never kept, only a name for it that changes every day, to count
//   {do: 'score', key, journey, from, deaths, days, time, name, kills, two, device, version, made} -> {id, counted, why}: sent once, when a player at the end of a journey types a nickname. from: the level it began in. two: with a friend. device is 'desktop', 'mobile' or 'tablet', version such as '0.1', made its commit; anything else is kept as unknown
//   {do: 'board', key, season, id}           -> {rows, season, seasons, players}: fewest deaths, then fewest days, then the fastest time (Arnaud, 2026-12-26). The first TOP, and this player with the NEAR above and below, "even if I am 1511" (Arnaud, 2026-12-31).
//                                               Every nickname of a player stands there once, with its best score. key: whoever has a score there, others leave it out. season: an older one, else the newest. id: the score just sent, so that its nickname is meant
//   {do: 'report', key, id}                  -> {told: true}: this nickname is rude. After three players on three connections have said so it reads "Player"; the score stays, so nobody can report a rival off the board
//   {do: 'forget', key}                      -> {gone: true}: every score of this player is deleted. Saved games stay
import {createHash} from 'node:crypto';
import {rude} from './_names.js';
const TOWER = [1, 2, 13, 3, 5, 7, 6, 8, 11, 10, 9, 12], LEVELS = 13, BIG = 120000, NEW_A_DAY = 60, PLACES_A_DAY = 60, SAVES_A_DAY = 20000, SCORES_A_DAY = 5, FULL = 800e6, TOP = 10, NEAR = 2, REPORTS = 3, MAILS = {player: 5, who: 10, address: 3, all: 90}; // emails a day; Resend sends 100 a day for free
// TOWER: the same as in core/rules/data.js (tests/online.js compares them): the levels a journey goes through, in this order. LEVELS: the highest number a level has.
// BIG: letters of one saved game; the largest real ones have 33,000. PLACES_A_DAY: new saved games of one connection. FULL: bytes in the database (the free one holds 1 GB); from there on nobody new is taken in, and everybody who is here goes on saving.
// Arnaud, 2026-12-31: the leaderboard shouldn't be easy to trick, but a journey played on a plane counts, players choose at the end whether they join, and "It's ok if we don't cover all the cases cheat". So nothing is sent during play, and a score is only looked at once:
// it began on the ground floor, every floor took at least FLOOR seconds and one day, and no more time was played than has passed since it began, which stands in its name (newId() in core/save.js). Quitting and going back to an older save are closed in the game itself (core/save.js).
// Whoever changes the game's files or talks to this service with a program of their own can still make up a believable score: `hidden` and `blocked` are for them.
const FLOOR = 240, FIRST = Date.UTC(2026, 11, 1), beganAt = id => { const t = /^[0-9a-z]{9,12}$/.test(id) ? parseInt(id.slice(0, 8), 36) : 0; return t >= FIRST && t <= Date.now() + 864e5 ? Math.min(t, Date.now()) : null; }; // FIRST: no journey is older
const TABLES = [
  `create table if not exists players (id bigint generated always as identity primary key, key_hash text not null unique, made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create table if not exists saves (player bigint not null references players on delete cascade, level smallint not null, at bigint not null, over boolean not null, text text not null, primary key (player, level))`,
  `create table if not exists ended (player bigint not null references players on delete cascade, game text not null, at timestamptz not null default now(), primary key (player, game))`,
  `create table if not exists journeys (player bigint not null references players on delete cascade, id text not null, began_in smallint not null, deaths int not null, days int not null, time int not null, levels int not null default 0, began timestamptz not null default now(), name text, kills int, done timestamptz, primary key (player, id))`,
  `alter table journeys add column if not exists device text, add column if not exists version text, add column if not exists made text, add column if not exists seen jsonb, add column if not exists hidden boolean not null default false`, // hidden: set it to true by hand to take a score off the board.levels, seen: from before 2026-12-31, no longer used
  `alter table journeys add column if not exists two boolean not null default false`,
  `alter table journeys add column if not exists via text`, // 'itch': sent from the browser version on itch.io, where everybody has the browser's own tools at hand. Nothing for the apps
  `alter table players add column if not exists blocked boolean not null default false`, // set it to true by hand: none of this player's scores is shown, and no new one is taken
  `create table if not exists reports (player bigint not null references players on delete cascade, id text not null, who text not null, primary key (id, player), unique (id, who))`, // who: the connection, a name that changes every day
  // The leaderboard begins anew only when Arnaud starts a season, never with a new version of the game (Arnaud, 2026-12-31): insert into seasons (number) select max(number) + 1 from seasons. Nothing is deleted: a score belongs to the season it arrived in, so older seasons can still be looked at, and deleting the newest season takes it back.
  `create table if not exists seasons (number int primary key, began timestamptz not null default now())`,
  `insert into seasons (number, began) values (1, '2026-12-01') on conflict do nothing`,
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
  const sweep = () => query(`delete from asked where day < current_date - 2`, []);
  /** the player with this key, a new one if need be; or {status, error} */
  const enter = async (key, who) => { const known = await find(key); if (known) return known; if (await often(who, 'new', NEW_A_DAY)) return no(429, 'too many new players'); if (await full()) return no(507, 'no room for new players'); await sweep(); return (await query(`insert into players (key_hash) values ($1) on conflict (key_hash) do update set seen = now() returning id`, [hash(key)]))[0].id; };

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
    async score({key, journey, from, deaths, days, time, name, kills, two, device, version, made}, who, site, via = null) {
      name = nameOf(name); if (!word(journey) || !name || ![[from, LEVELS], [deaths, 1e5], [days, 1e5], [time, 1e8], [kills, 1e7]].every(([v, m]) => whole(v, m))) return no(400, 'not a score'); if (rude(name)) return {counted: false, why: 'name'};
      const began = beganAt(journey); if (from !== 1) return {counted: false, why: 'start'}; if (began === null || days < TOWER.length || time < TOWER.length * FLOOR || time > (Date.now() - began) / 1000 * 1.1 + 600) return {counted: false, why: 'time'};
      const player = await enter(key, who), id = `${player}-${journey}`; if (player.error) return player; if ((await query(`select blocked from players where id = $1`, [player]))[0].blocked) return {counted: false, why: 'blocked'};
      const old = async () => (await query(`select 1 from journeys where player = $1 and id = $2 and done is not null`, [player, journey])).length; if (await old()) return {id, counted: true}; if (await often(who, 'score', SCORES_A_DAY)) return no(429, 'enough for today');
      await query(`insert into journeys (player, id, began_in, deaths, days, time, began, done, name, kills, two, device, version, made, via) values ($1, $2, 1, $3, $4, $5, to_timestamp($6), now(), $7, $8, $9, $10, $11, $12, $13) on conflict (player, id) do update set deaths = excluded.deaths, days = excluded.days, time = excluded.time, began = excluded.began, done = excluded.done, name = excluded.name, kills = excluded.kills, two = excluded.two, device = excluded.device, version = excluded.version, made = excluded.made, via = excluded.via where journeys.done is null`, [player, journey, deaths, days, time, began / 1000, name, kills, !!two, DEVICES.includes(device) ? device : null, shaped(version, /^[\d.]{1,12}$/), shaped(made, /^[\w +-]{1,24}$/), via]); return {id, counted: true};
    },
    async board({key, season, id}) {
      const seasons = (await query(`select number from seasons where began <= now() order by began desc, number desc`, [])).map(s => s.number), now = seasons.includes(season) ? season : seasons[0], player = /^[\w-]{22}$/.test(key) ? await find(key) ?? null : null, sent = typeof id === 'string' ? id.replace(/^\d*-/, '').slice(0, 40) : null;
      const rows = await query(`with best as (select distinct on (player, lower(name)) * from journeys where done >= (select began from seasons where number = $1) and done < coalesce((select min(began) from seasons where began <= now() and began > (select began from seasons where number = $1)), 'infinity') and not hidden and not exists (select 1 from players where id = journeys.player and blocked) order by player, lower(name), deaths, days, time, done),
        ranked as (select *, (row_number() over (order by deaths, days, time, done, player, id))::int as place, (count(*) over ())::int as players from best),
        me as (select place from ranked where player = $2::bigint order by lower(name) = (select lower(name) from journeys where player = $2::bigint and id = $3::text) desc nulls last, place limit 1)
        select *, (select count(*) from reports where reports.id = ranked.player || '-' || ranked.id) >= ${REPORTS} as rude, coalesce(place = (select place from me), false) as mine from ranked where place <= ${TOP} or abs(place - (select place from me)) <= ${NEAR} order by place`, [now, player, sent]);
      return {season: now, seasons, players: rows[0]?.players ?? 0, rows: rows.map(r => ({id: `${r.player}-${r.id}`, place: r.place, mine: r.mine, name: r.rude ? 'Player' : r.name, deaths: r.deaths, day: r.days, time: r.time, kills: r.kills, device: r.device, version: r.version, made: r.made, two: r.two}))};
    },
    // It changes the name, never the place
    async report({key, id}, who) {
      if (typeof id !== 'string' || !/^\d{1,18}-\w{1,40}$/.test(id)) return no(400, 'no such score'); if (await often(who, 'report', 20)) return no(429, 'enough for today'); if (!(await query(`select 1 from journeys where player || '-' || id = $1 and done is not null`, [id])).length) return no(404, 'no such score');
      const player = await enter(key, who); if (player.error) return player; await query(`insert into reports (player, id, who) values ($1, $2, $3) on conflict do nothing`, [player, id, who]); return {told: true};
    },
    async forget({key}) { const player = await find(key); if (player) { await query(`delete from reports where id in (select player || '-' || id from journeys where player = $1)`, [player]); await query(`delete from journeys where player = $1`, [player]); await query(`delete from players p where id = $1 and not exists (select 1 from saves where player = p.id)`, [player]); } return {gone: true}; },
  };

  return async (ask, who = '', site = '', via = null) => {
    const f = Object.hasOwn(DO, ask?.do) && DO[ask.do]; if (!f) return no(400, 'what?'); if (ask.do !== 'board' && !/^[\w-]{22}$/.test(ask.key)) return no(400, 'no key'); if (/^(load|save)$/.test(ask.do) && !(whole(ask.level, LEVELS) && ask.level)) return no(400, 'no level');
    await tables(); return f(ask, who, site, via);
  };
}
