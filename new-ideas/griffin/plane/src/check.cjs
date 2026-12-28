// Run the same player and rules as the film, without a renderer.
const fs=require('fs'),vm=require('vm');
const read=f=>fs.readFileSync(f,'utf8');
const level='repo/levels/10/';
const files=JSON.parse(read(level+'level.json')).rules;
const html=read('repo/core/index.html').replace('{{rules}}',files.map(f=>'<script src="'+f+'"></script>').join(''));
const rules=[...html.matchAll(/<script src="(rules\/[\w-]+\.js)"/g)].map(m=>read((fs.existsSync(level+m[1])?level:'repo/core/')+m[1])).join('\n');
const g={console, Math, Date, matchMedia:()=>({matches:true}),setTimeout:()=>0,performance,navigator:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:{addEventListener(){}},addEventListener(){},panel(){},won(){},throughPortal(){},keyName:k=>k};
g.window=g.globalThis=g;
vm.runInNewContext(rules+'\n'+read('../play.js')+`
 state='ready';reset();state='play';devJump('boss2');SCENES.plane.start();
let lastEvent='';
for(let i=0;i<32/STEP;i++){
 const u=i*STEP,b=boss;
 const event=[b.mode,b.hits,b.taken,p.on?.boss,p.arrows].join(' ');
 if(event!==lastEvent) console.log(u.toFixed(3),event, 'x',Math.round(b.x),'sella',Math.round(p.x),Math.round(p.y),'aim',Math.round(b.aim));
 lastEvent=event;
 SCENES.plane.step(u,STEP);freeze=0;step(STEP);
 if(SCENES.plane.until()) break;
}
`,g);
