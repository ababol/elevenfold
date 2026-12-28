// Exercise the recorded controls against the same rules as the films.
const fs = require('fs'), vm = require('vm'), read = f => fs.readFileSync(f,'utf8');
const extra = require('../repo/levels/09/level.json').rules.map(s=>'<script src="'+s+'"></script>').join('');
const files = read('repo/core/index.html').replace('{{rules}}',extra).matchAll(/src="(rules\/.*?\.js)"/g);
const rules = Array.from(files, ([,p])=>read((fs.existsSync('repo/levels/09/'+p)?'repo/levels/09/':'repo/core/')+p)).join('\n');
const env = {console, matchMedia:()=>({matches:true}), setTimeout:()=>0, performance, navigator:{},
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}}, document:{addEventListener(){}},
  addEventListener(){}, panel(){}, won(){}, throughPortal(){}, keyName:k=>k};
env.window = env;
vm.runInNewContext(rules+'\n'+read('show/scenes.js')+`
for (const name of ['one','two','three']) {
  const sc=SCENES[name], events=[];
  held.clear(); state='ready'; reset(); state='play'; devJump(sc.jump); sc.start();
  for(let i=0;i<sc.seconds/STEP;i++){
    const u=i*STEP;
    sc.step(u,STEP); freeze=0;
    const before=boss.hits;
    step(STEP);
    if(p.hp<K.maxHp || p.hurt>0 || state!=='play') throw Error(name+' hit at '+u);
    if(boss.hits!==before) events.push(u.toFixed(2));
  }
  if(events.length!==(name==='three'?1:2) || (name==='three' && boss.mode!=='farewell')) throw Error(name+' missed');
  console.log(name, 'safe, hit times', events.join(', '), 's');
}`,env);
