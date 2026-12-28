const fs=require('fs'),vm=require('vm');
const read=f=>fs.readFileSync(f,'utf8'), level='repo/levels/09/';
const files=read('repo/core/index.html').replace('{{rules}}',JSON.parse(read(level+'level.json')).rules.map(f=>'<script src="'+f+'"></script>').join(''));
const rules=[...files.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(([,f])=>read(fs.existsSync(level+f)?level+f:'repo/core/'+f)).join('\n');
const g={console,matchMedia:()=>({matches:true}),setTimeout:()=>0,performance,navigator:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:{addEventListener(){}},addEventListener(){},panel(){},won(){},throughPortal(){},keyName:k=>k};
g.window=g.globalThis=g;
vm.createContext(g);
const scene=process.argv[2]||'road';
vm.runInContext(rules+'\n'+read('show/scenes.js')+'\n'+(scene==='test'?read('src/check.js'):`
const scene=SCENES.${scene}; devJump(scene.jump);scene.start();
console.log(p.x,K.cooldown,K.dmg,units.filter(u=>u.kind==='kip').map(u=>[u.x,u.lift]));
let prev='';
for(let i=0;i<scene.seconds*120;i++){
 const u=i/120;
 scene.step(u,1/120);step(1/120);
 const mode=arrows.map(a=>(a.ally?'*':'')+a.mode).join(),line=mode+boss.mode;
 if(i%60===0||line!==prev)console.log(u.toFixed(2),Math.round(p.x),Math.round(p.y),p.arrows,boss.mode,boss.hits,mode,arrows.map(a=>[a.x|0,a.y|0].join('/')).join(),mobs.filter(m=>Math.abs(p.x-m.x)<700).map(m=>m.kind+(m.x|0)+'('+m.hp+')').join());
 prev=line;
}`),g);
