// Run each filmed input sequence under the actual game rules without a GPU.
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const parts=JSON.parse(read('repo/levels/09/level.json')).rules;
const html=read('repo/core/index.html').replace('{{rules}}',parts.map(f=>'<script src="'+f+'"></script>').join(''));
const rules=Array.from(html.matchAll(/<script src="(rules\/[\w-]+\.js)"/g),m=>read('repo/'+(fs.existsSync('repo/core/'+m[1])?'core/':'levels/09/')+m[1]));
const g={console, Math, Date, matchMedia:()=>({matches:true}), setTimeout:()=>0, performance,navigator:{},localStorage:{getItem(){},setItem(){},removeItem(){}}, document:{addEventListener(){}},addEventListener(){},panel(){},won(){},throughPortal(){},keyName:k=>k};
g.window=g.globalThis=g;
vm.runInNewContext([...rules,read('show/scenes.js'),'('+rehearse+')()'].join('\n'),g);
function rehearse(){
 for(const name of ['one','two','three']){
  held.clear(); reset(); state='play';
  const s=SCENES[name]; devJump(s.jump);s.start();
  let hits=boss.hits;
  for(let i=0;i<120*s.seconds;i++){
    const t=i/120;s.step(t,1/120);step(1/120);
    if(p.hp<K.maxHp)throw Error('dodge failed at '+t);
    if(boss.hits!==hits){hits=boss.hits;console.log(name,t.toFixed(3),'hit',hits);}
  }
  if(hits!==2)throw Error(name+' missed');
 }
}
