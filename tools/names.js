// Lists what the rules of a built level hold, by name: `lets` (they change while you play), `consts` (lists and objects that may change inside) and `tables` (NAMES IN CAPITALS: they never change).
// The build writes it into coop/names.js; two players need it to save the world and to put it back (core/coop/state.js).
'use strict';
const SKIP = new Set(['audio', 'soundOn', 'bits', 'shake', 'team', 'asks', 'sfx', 'fps']);
/** sources: the text of every rules/*.js, in order */
module.exports = sources => {
  const out = {lets: [], consts: [], tables: []};
  for (const text of sources) for (const m of text.matchAll(/^(let|const) /gm)) {
    let i = m.index + m[0].length, depth = 0, part = '', quote = ''; const parts = []; // to the ; that ends the line, past brackets, strings and comments
    for (; i < text.length; i++) {
      const c = text[i], two = text.slice(i, i + 2);
      if (quote) { part += c; if (c === '\\') part += text[++i]; else if (c === quote) quote = ''; continue; }
      if (two === '//') { i = text.indexOf('\n', i); continue; } if (two === '/*') { i = text.indexOf('*/', i) + 1; continue; }
      if (c === '/' && /[(,=:[!&|?{;]\s*$/.test(part)) { const r = /^\/(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\])+\/\w*/.exec(text.slice(i)); part += r[0]; i += r[0].length - 1; continue; }
      if (`'"\``.includes(c)) quote = c; if ('([{'.includes(c)) depth++; if (')]}'.includes(c)) depth--;
      if (!depth && (c === ',' || c === ';')) { parts.push(part); part = ''; if (c === ';') break; } else part += c;
    }
    for (const q of parts) {
      const [, name, value = ''] = /^\s*([\w$]+)\s*(?:=\s*([^]*))?$/.exec(q) || []; if (!name || SKIP.has(name)) continue;
      if (m[1] === 'let') out.lets.push(name); else if (/^[A-Z][A-Z\d_]*$/.test(name)) out.tables.push(name); else if (/^(\{|\[|new (Set|Map|Array))/.test(value)) out.consts.push(name);
    }
  }
  return out;
};
