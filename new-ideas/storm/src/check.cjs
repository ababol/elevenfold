const fs=require('fs'),vm=require('vm'), read=f=>fs.readFileSync(f,'utf8');
const scripts=read('repo/core/index.html').replace('{{rules}}', require('../repo/levels/09/level.json').rules.map(s=>'<script src="'+s+'"></script>').join(''));
const rules=[...scripts.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(([,s])=>read((fs.existsSync('repo/levels/09/'+s)?'repo/levels/09/':'repo/core/')+s)).join('\n');
const g={console, Math, Date, matchMedia: () => ({matches: true}), setTimeout: () => 0, performance, navigator: {}, localStorage: {getItem: () => null, setItem() {}, removeItem() {}}, document: {addEventListener() {}}, addEventListener() {}, panel() {}, won() {}, throughPortal() {}, keyName: k => k}; g.window=g.globalThis=g; vm.createContext(g);
if(process.argv[2]==='test') {
  g.assert=require('node:assert/strict');
  vm.runInContext(rules+'\n'+read('src/spec.js'),g);
} else vm.runInContext(rules+'\n'+read('show/scenes.js')+`
reset(); state='play';
const film=SCENES['${process.argv[2]||"road"}'];
devJump(film.jump);film.start();
const log=(...a)=>console.log(...a),r=Math.round;
log('stats',K.dmg,K.quiver,edge(1),clock.part,units.map(u=>u.kind+'@'+r(u.x)));
for(let i=0;i<film.seconds*60;i++){
 const u=i/60,dt=1/60; film.step(u,dt);step(dt);
 if(i%${+process.argv[3]||15}===0)log(u.toFixed(2),r(p.x),r(312-p.y),p.arrows,boss.mode,r(boss.x),boss.hits,mobs.filter(m=>Math.abs(m.x-p.x)<600).map(m=>m.kind[0]+r(m.x)+':'+m.hp+(m.storm?'*':'')).join(' '),arrows.concat(shots).map(a=>(a.ally?'A':'')+r(a.x)+','+r(312-a.y)+(a.storm?'*':'')).join(' '));
}
`,g);
