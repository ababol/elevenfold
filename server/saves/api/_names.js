// Which nicknames the leaderboard refuses. A short list of the worst words in a few languages, seen through the usual tricks (1 for i, dots between the letters). It can't know everything: players can report a name, and `hidden` or a new `name` in the table journeys does the rest.
const ANYWHERE = ['nigger', 'nigga', 'faggot', 'hitler', 'heilh', 'nazi', 'fuck', 'cunt', 'whore', 'rapist', 'porn', 'pedoph', 'paedoph', 'bitch', 'putain', 'salope', 'encule', 'connard', 'negre', 'bougnoul', 'fotze', 'hurensohn', 'schlampe', 'maricon', 'puta', 'mierda', 'kkk'], ALONE = ['fag', 'rape', 'shit', 'slut', 'dick', 'cock', 'penis', 'vagina', 'pussy', 'retard', 'kike', 'spic', 'chink', 'coon', 'pute', 'pd', 'bite', 'isis', 'sex', 'anal', 'cum', 'tits'];
const LOOKS = {0: 'o', 1: 'i', '!': 'i', '|': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', 8: 'b'}, FINE = ['reputa', 'computa', 'imputa', 'amputa', 'disputa', 'deputa', 'nazir', 'ignazi']; // FINE: ordinary words with a bad one inside
const plain = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[013457 8!|@$]/g, c => LOOKS[c] ?? c);
export function rude(name) {
  const words = plain(name).split(/[^\p{L}]+/u).filter(Boolean); let all = words.join(''); for (const f of FINE) all = all.replaceAll(f, ''); const once = all.replace(/(.)\1+/g, '$1');
  return ANYWHERE.some(w => all.includes(w) || w.length > 3 && once.includes(w.replace(/(.)\1+/g, '$1'))) || words.some(w => ALONE.includes(w)) || words.every(w => w.length === 1) && ALONE.includes(all);
}
