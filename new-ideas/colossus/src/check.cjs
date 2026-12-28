// Local timing check against the actual game rules, without a renderer.
const fs = require('fs'), vm = require('vm'), read = f => fs.readFileSync(f,'utf8');
const core = 'repo/core/', level = 'repo/levels/09/';
const order = [...read(core+'index.html').matchAll(/src="(rules\/.*?\.js)"/g)].map(m=>m[1]);
order.splice(order.indexOf('rules/dev.js'),0,...JSON.parse(read(level+'level.json')).rules);
const rules = order.map(k=>read((fs.existsSync(level+k)?level:core)+k)).join('\n');
const hz = Number(process.argv[2] || 60);
const g = {hz,console, Math, Date, matchMedia:()=>({matches:true}), setTimeout:()=>0, performance, navigator:{}, localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, document:{addEventListener(){}}, addEventListener(){}, panel(){}, won(){}, throughPortal(){}, keyName:k=>k};
g.window=g;
vm.runInNewContext(rules+'\n'+read('show/scenes.js')+`
for (const [name,scene] of Object.entries(SCENES)) {
  if(name==="shape")continue;
  devJump(scene.jump);scene.start();
  let hits = boss.hits, hurt = 0;
  for(let i=0;i<scene.seconds*hz;i++){
    const u=i/hz;
    scene.step(u,1/hz);
    step(1/hz);
    if(p.hurt)hurt++;
    if(p.pose>.2||boss.hits!==hits||i%30===0)console.log(name,u.toFixed(2),Math.round(p.x-boss.x),Math.round(312-p.y),boss.hits,boss.mode,p.pose>.2?'shot':'');
    hits=boss.hits;
  }
  if (boss.hits!==2 || hurt || (name==="three" && boss.mode!=="spent")) throw Error(name);
  console.log(name,hz,'hits',boss.hits,'hurt frames',hurt);
}`,g);
