// The real game in the page: its rules (rules/), its picture (view/), without its menu. Loaded while the visitor looks at the opening.
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => no(Error(src)); document.head.append(s); });
const breath = () => new Promise(r => setTimeout(r, 0));
export async function loadRules() {
  Object.assign(window, {panel() {}, won() {}, throughPortal() {}, keyName: c => c === 'KeyE' && matchMedia('(pointer: coarse)').matches ? '●' : c.replace(/^Key/, ''), PLAYING: false});
  await Promise.all(['rules/all-1.js', 'coop/names.js', 'coop/two.js', 'coop/state.js', 'tape/run.js'].map(script));
  soundOn = false; TAPE.run(() => reset()); state = 'ready';
}
export async function loadTape() { const {default: text} = await import('./tape/tape.js'), bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0)); return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); }
export async function loadView() { const V = await import('./view/view.js'), H = await import('./view/hud.js'); await V.rest; await breath(); return {V, H}; }
