// Pictures that were destroyed but are still held by something, over four rounds of day, night and boss: ENGINE=webgpu node tests/held.js build/01. stillHeld must stay near 0 (it grew by 13 a round, 90 MB a minute on a Mac)
const {open}=require('./browser.js');(async()=>{const {page,bad}=await open(process.argv[2],{size:'320x180',before:()=>{window.KEEP=true;window.R={made:0,destroyed:0,dead:0,live:0,left:new Map()};let n=0;const fin=new FinalizationRegistry(k=>{R.dead++;R.left.delete(k)});
const D=GPUDevice.prototype,ct=D.createTexture,bg=D.createBindGroup,cv=GPUTexture.prototype.createView;
GPUTexture.prototype.createView=function(o){const v=cv.call(this,o);v.of=this;return v};
D.createBindGroup=function(o){const g=bg.call(this,o);g.of=o.entries.map(e=>e.resource);return g};
D.createTexture=function(o){const r=ct.call(this,o),k=++n;R.made++;const d=r.destroy.bind(r);r.destroy=()=>{if(!R.left.has(k)){R.left.set(k,o.size.join?o.size.join('x')+o.format:JSON.stringify(o.size)+o.format);R.destroyed++;fin.register(r,k)}d()};return r}}});
const cdp=await page.context().newCDPSession(page);setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},560000);
for(let k=0;k<4;k++){for(const id of ['day1','night8','boss3']){await page.evaluate(async id=>{menu.close();state='ready';reset();state='play';devJump(id);views.snap=true;for(let t=0;t<9;t+=STEP){p.hp=Math.max(p.hp,3);step(STEP);if(Math.floor(t/1.5)!==Math.floor((t+STEP)/1.5)){V.draw3(.1,false);await new Promise(r=>setTimeout(r,1550))}}},id)}
for(let i=0;i<4;i++){await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(300)}console.log(k,await page.evaluate(()=>{const c={};for(const v of R.left.values())c[v]=(c[v]||0)+1;let g=0;return JSON.stringify({made:R.made,destroyed:R.destroyed,stillHeld:R.left.size,which:c,groups:GPU.count.groups,err:GPU.errors.length})}))}
console.log([...new Set(bad)].slice(0,5).join('\n'));process.exit()})().catch(e=>{console.log(e.message.slice(0,1500));process.exit(1)})
