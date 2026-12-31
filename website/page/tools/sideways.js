// sideways.js URL OUTDIR W H STAGEH INSET BOTTOM : every scene of the page on a phone held sideways. STAGEH: 100lvh (the window with the bars away)
const {chromium}=require('playwright');const fs=require('fs');const [,,u,out,W,H,SH,IN,BO]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:+W,height:+H},isMobile:true,hasTouch:true}),p=await c.newPage(),T=Date.now(),say=(...a)=>console.log(W+'x'+H,((Date.now()-T)/1000).toFixed(0)+'s',...a);
p.on('pageerror',e=>say('ERR',String(e.stack).slice(0,300)));const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:+IN,right:+IN,bottom:+BO,top:0}}).catch(e=>say('no insets',e.message));
await p.addInitScript(SH=>{addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#stage{height:'+SH+'px!important}';document.head.append(s)})},SH);
const shot=async n=>{await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:88,timeout:90000}).catch(e=>say('shot',n,e.message.slice(0,80)));say(n)},go=s=>p.evaluate(s=>scrollTo({top:s*innerHeight,behavior:'instant'}),s);
await p.goto(u);await p.waitForFunction(()=>document.documentElement.classList.contains('live'),null,{timeout:200000});await p.waitForTimeout(1500);await shot('01-top');
await p.waitForFunction(()=>document.documentElement.dataset.ready==='yes',null,{timeout:400000});say('ready');
await go(.9);await p.waitForTimeout(4000);await shot('02-flight');await go(3.4);await p.waitForTimeout(6000);await shot('03-arrive');await go(4.6);await p.waitForTimeout(7000);await shot('04-first-floor');
await go(8.2);await p.waitForTimeout(6000);await shot('05-build');
await p.waitForFunction(()=>document.documentElement.dataset.whole==='yes',null,{timeout:400000}).catch(()=>say('not whole'));say('whole');
// the story walks at its own pace: go on until the tape is where it should be
const film=async(t,n)=>{const max=await p.evaluate(()=>document.documentElement.scrollHeight/innerHeight-1);for(let i=0;i<60;i++){const at=await p.evaluate(()=>window.FILM?.t??-1);if(at>=t)break;const s=await p.evaluate(()=>scrollY/innerHeight);if(s<max)await go(Math.min(max,s+.35));await p.waitForTimeout(700)}say('film',await p.evaluate(()=>window.FILM?.t));await shot(n)};
await film(48,'06-evening');await film(77,'07-night');await film(89.5,'08-close');await film(102.5,'09-boss');
await p.evaluate(()=>scrollTo({top:1e6,behavior:'instant'}));await p.waitForTimeout(34000);await shot('10-end');
await p.evaluate(()=>document.querySelector('#takeit').click());await p.waitForTimeout(5000);await shot('11-fight');
await p.evaluate(()=>{boss.hp=1;transform()});await p.waitForTimeout(9000);await p.evaluate(()=>{for(let i=0;i<1200;i++)TAPE.tick()});await p.waitForTimeout(2500);await shot('12-won');
await p.evaluate(()=>{p.x=mate.x+30;for(let i=0;i<600;i++)TAPE.tick()});await p.waitForTimeout(3000);await shot('13-anselm');
await p.evaluate(()=>{p.x=gate.x;for(let i=0;i<60;i++)TAPE.tick();TAPE.act('+KeyE');for(let i=0;i<240;i++)TAPE.tick();if(state!=='ending'){state='ending';throughPortal()}});await p.waitForTimeout(45000);await shot('14-after');
await go(10);await p.waitForTimeout(9000);await p.evaluate(()=>document.querySelector('#takeit').click());await p.waitForTimeout(4000);await shot('15-play-town');
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
