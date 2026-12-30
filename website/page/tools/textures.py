"""Changes loadTextures of view/mat.js (after assemble.py): the opening loads only the two pictures it needs, and night.png gives only its part 'finish'."""
import os
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/";f=P+"view/mat.js";s=open(f).read()
B="    // the opening needs only the first two; the finish of things comes with the game\n    const first = loadTextures.first ||= Promise.all([get('tex/detail.webp').then(im => layers(im, shared.uDetail)),\n        get('tex/leaf.webp').then(im => { const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = PHONE ? 1 : 4; t.needsUpdate = true; leafMap.value = t; for (const m of leafMats)\n            m.map = t, m.needsUpdate = true; })]);\n    return light || !FINE ? first : Promise.all([first, finish()]);\n"
i=s.index("    const extra = FINE ? [finish()] : [];");j=s.index("}\nconst leafMap",i);s=s[:i]+B+s[j:];s=s.replace("export function loadTextures(base = '') {","export function loadTextures(base = '', light) {")
i=s.index("    async function finish() {");j=s.index("    // the opening needs only",i);s=s[:i]+"    const finish = async () => layers(await createImageBitmap(await (await fetch(base + 'tex/finish.png')).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }), shared.uFinish);\n"+s[j:]
open(f,"w").write(s)
