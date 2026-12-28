// Saved games, the personal link by email, and the leaderboard. query(text, values) gives back rows, mail({to, link}) sends (null: no email here); tests/online.js hands over its own.
// A player is a key, 128 random bits their browser made up. Whoever has the key has the saves, so it is in the personal link, and only its hash is kept here. No names, no accounts.
//   {do: 'load', key, level}                 -> {text, mail}: the saved game, or null; whether links can be emailed
//   {do: 'save', key, level, text}           -> {saved: true}, {newer: text}: another device was later, or {lost: true}: this game has ended in death somewhere
//   {do: 'mail', key, to, path}              -> {sent: true}: the player's link, to one address. The address is used once and never kept, only a name for it that changes every day, to count
//   {do: 'score', key, journey, name, kills, device, version, made} -> {id, counted, why}: device is 'desktop', 'mobile' or 'tablet', version such as '0.1', made its commit; anything else is kept as unknown
//   {do: 'board'}                            -> {rows}: fewest deaths, then fewest days, then the fastest time (Arnaud, 2026-12-26); the best of every version of the game
import {createHash} from 'node:crypto';
const TOWER = [1, 2, 13, 3, 5, 7, 6, 8, 11, 10, 9, 12], LEVELS = 13, BIG = 300000, NEW_A_DAY = 60, SAVES_A_DAY = 20000, TOP = 200, MAILS = {player: 5, who: 10, address: 3, all: 90}; // emails a day; Resend sends 100 a day for free
// TOWER: the same as in core/rules/data.js (tests/online.js compares them): the levels a journey has to go through. LEVELS: the highest number a level has.
// Before 2026-12-28 the levels stood in the order of their numbers, with 4 and without 13. Whoever was on the way when that changed went on in the new order. What such a journey can be without, by where it was: nothing, 4, 7, 11, or 10 and 11.
const OLD = [[], [4], [7], [11], [10, 11]].map(gone => bits(Array.from({length: 12}, (_, i) => i + 1).filter(n => !gone.includes(n)))); function bits(list) { return list.reduce((sum, n) => sum | 1 << n, 0); }
const wentUp = levels => (levels & bits(TOWER)) === bits(TOWER) || !(levels & 1 << 13) && OLD.some(all => (levels & all) === all);
const TABLES = [
  `create table if not exists players (id bigint generated always as identity primary key, key_hash text not null unique, made timestamptz not null default now(), seen timestamptz not null default now())`,
  `create table if not exists saves (player bigint not null references players on delete cascade, level smallint not null, at bigint not null, over boolean not null, text text not null, primary key (player, level))`,
  `create table if not exists ended (player bigint not null references players on delete cascade, game text not null, at timestamptz not null default now(), primary key (player, game))`,
  `create table if not exists journeys (player bigint not null references players on delete cascade, id text not null, began_in smallint not null, deaths int not null, days int not null, time int not null, levels int not null default 0, began timestamptz not null default now(), name text, kills int, done timestamptz, primary key (player, id))`,
  `alter table journeys add column if not exists device text, add column if not exists version text, add column if not exists made text`,
  `create index if not exists journeys_board on journeys (deaths, days, time) where done is not null`,
  `create table if not exists asked (who text not null, day date not null default current_date, what text not null, n int not null default 1, primary key (who, day, what))`,
];
const DEVICES = ['desktop', 'mobile', 'tablet'], shaped = (v, shape) => typeof v === 'string' && shape.test(v) ? v : null, whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most, word = v => typeof v === 'string' && /^\w{1,40}$/.test(v), no = (status, error) => ({status, error});
export const nameOf = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export function createGame(query, mail = null) {
  let ready = null; const tables = () => ready ||= (async () => { for (const t of TABLES) await query(t, []); })().catch(e => { ready = null; throw e; });
  const often = async (who, what, most) => (await query(`insert into asked (who, what) values ($1, $2) on conflict (who, day, what) do update set n = asked.n + 1 returning n`, [who, what]))[0].n > most;
  const find = async key => (await query(`update players set seen = now() where key_hash = $1 returning id`, [hash(key)]))[0]?.id, hash = key => createHash('sha256').update(key).digest('hex');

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
      let player = await find(key); if (!player) { if (await often(who, 'new', NEW_A_DAY)) return no(429, 'too many new players'); player = (await query(`insert into players (key_hash) values ($1) on conflict (key_hash) do update set seen = now() returning id`, [hash(key)]))[0].id; if ((Math.random() * 50 | 0) === 0) await query(`delete from asked where day < current_date - 2`, []); }
      if (r.over) for (const g of [].concat(r.ended || []).filter(word).slice(0, 4)) await query(`insert into ended (player, game) values ($1, $2) on conflict do nothing`, [player, g]);
      const [kept] = await query(`insert into saves (player, level, at, over, text) select $1::bigint, $2::smallint, $3::bigint, $4::boolean, $5::text where $4::boolean or not exists (select 1 from ended where player = $1::bigint and game = $6::text)
        on conflict (player, level) do update set at = excluded.at, over = excluded.over, text = excluded.text where saves.at <= excluded.at returning at`, [player, level, r.at, !!r.over, text, r.game || '']);
      if (!kept) { if (!r.over && (await query(`select 1 from ended where player = $1 and game = $2`, [player, r.game])).length) return {lost: true}; return {newer: (await query(`select text from saves where player = $1 and level = $2`, [player, level]))[0]?.text ?? null}; }
      const s = r.spent || {}, days = t.days + (whole(s.days, 1e5) ? s.days : 0), time = t.time + (whole(s.time, 1e8) ? s.time : 0); // a journey only ever gets longer
      if (t.from) await query(`insert into journeys (player, id, began_in, deaths, days, time, levels) values ($1, $2, $3, $4, $5, $6, $7) on conflict (player, id) do update set deaths = greatest(journeys.deaths, excluded.deaths), days = greatest(journeys.days, excluded.days), time = greatest(journeys.time, excluded.time), levels = journeys.levels | excluded.levels where journeys.done is null`, [player, t.id, t.from, t.deaths, days, time, 1 << level]);
      return {saved: true};
    },
    // Anybody can write any address in here, so nobody gets more than a few, and the email says nothing a stranger could choose.
    async mail({key, to, path = '/'}, who, site) {
      if (!mail) return no(503, 'no email here'); to = String(to ?? '').trim().toLowerCase(); if (to.length > 200 || !/^[^\s@<>,;:"'()\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(to)) return no(400, 'not an address'); if (!/^\/([\w-]+\/)*([\w-]+\.html)?$/.test(path)) return no(400, 'no such page');
      const player = await find(key); if (!player || !(await query(`select 1 from saves where player = $1 and not over limit 1`, [player])).length) return no(404, 'nothing saved');
      for (const [name, what, most] of [[`player ${player}`, 'mail', MAILS.player], [who, 'mail', MAILS.who], [hash(`${new Date().toISOString().slice(0, 10)} ${to}`).slice(0, 24), 'mailed', MAILS.address], ['all', 'mail', MAILS.all]]) if (await often(name, what, most)) return no(429, 'enough for today');
      await mail({to, link: `${site}${path}#resume-${key}`}); return {sent: true};
    },
    // A made up score doesn't get far: the numbers are the ones this service has seen grow while the game was saved, in every level, and nobody can have played longer than the time that has gone by.
    async score({key, journey, name, kills, device, version, made}) {
      name = nameOf(name); if (!word(journey) || !name || !whole(kills, 1e7)) return no(400, 'not a score'); const player = await find(key); if (!player) return no(404, 'unknown player');
      const [j] = await query(`select *, extract(epoch from now() - began)::float8 as gone from journeys where player = $1 and id = $2`, [player, journey]); if (!j) return no(404, 'unknown journey'); if (j.done) return {id: `${player}-${journey}`, counted: true};
      if (j.began_in !== 1 || !wentUp(j.levels)) return {counted: false, why: 'levels'}; if (j.time > j.gone * 1.1 + 600 || j.time < TOWER.length * 60) return {counted: false, why: 'time'};
      await query(`update journeys set done = now(), name = $3, kills = $4, device = $5, version = $6, made = $7 where player = $1 and id = $2`, [player, journey, name, kills, DEVICES.includes(device) ? device : null, shaped(version, /^[\d.]{1,12}$/), shaped(made, /^[\w +-]{1,24}$/)]); return {id: `${player}-${journey}`, counted: true};
    },
    async board() { return {rows: (await query(`select * from (select *, row_number() over (partition by version order by deaths, days, time, done) as place from journeys where done is not null) j where place <= ${TOP} order by deaths, days, time, done`, [])).map(r => ({id: `${r.player}-${r.id}`, name: r.name, deaths: r.deaths, day: r.days, time: r.time, kills: r.kills, device: r.device, version: r.version, made: r.made}))}; },
  };
  return async (ask, who = '', site = '') => {
    const f = Object.hasOwn(DO, ask?.do) && DO[ask.do]; if (!f) return no(400, 'what?'); if (ask.do !== 'board' && !/^[\w-]{22}$/.test(ask.key)) return no(400, 'no key'); if (/^(load|save)$/.test(ask.do) && !(whole(ask.level, LEVELS) && ask.level)) return no(400, 'no level');
    await tables(); return f(ask, who, site);
  };
}
