// Run a scene through the unmodified core, without a renderer.
const vm=require('vm'), fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8');
const dir='repo/levels/09/';
const html=read('repo/core/index.html').replace('{{rules}}',JSON.parse(read(dir+'level.json')).rules.map(f=>'<script src="'+f+'"></script>').join('\n'));
const rules=[...html.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m=>read((fs.existsSync(dir+m[1])?dir:'repo/core/')+m[1])).join('\n');
const g={console, Math, Date, matchMedia:()=>({matches:true}),setTimeout:()=>0,performance,navigator:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:{addEventListener(){}},addEventListener(){},panel(){},won(){},throughPortal(){},keyName:k=>k};
g.window=g.globalThis=g;
vm.createContext(g);
vm.runInContext(rules+'\n'+read('show/scenes.js')+'\nreset();state="play";',g);
if (process.argv[2]==='check') {
  g.check=require('node:assert/strict');
  vm.runInContext(read('src/check.js'),g);
  process.exit();
}
const scene=process.argv[2]||'road';
vm.runInContext(`
const film=SCENES.${scene};
devJump(film.jump);
film.start();
const frameRate=${+process.argv[3]||60}, dt=1/frameRate;
let old;
for(let i=0;i<film.seconds*frameRate;i++){
  const t=i/frameRate;
  film.step(t,dt);
  step(dt);
  const a=magnets.filter(g=>g.part!=='ready').map(g=>g.x+g.part).join();
  const status=a+' '+boss.mode+' '+boss.hits+' '+p.arrows+' '+(p.hurt>0)+' '+mobs.length;
  if(status!==old || i%Math.round(frameRate/2)===0)console.log(t.toFixed(2), Math.round(p.x),Math.round(p.y),status,Math.round(boss.x),mobs.map(m=>m.kind[0]+Math.round(m.x)+'/'+Math.round(m.y)+'#'+m.hp).join(' '),arrows.map(a=>a.mode[0]+Math.round(a.x)+'/'+Math.round(a.y)).join(' '));
  old=status;
}
`,g);
