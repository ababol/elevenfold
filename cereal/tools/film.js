// node film.js BUILD OUTDIR SIZE wade [SECONDS] [RATE]      single pictures OUTDIR/wade/0000.jpg ..., 30 (or RATE) a second. Films start before the moment of the still picture, so that one sees her come in; "calm": nobody moves and the camera stands, to look for flicker.
const {start, SCENES, write, said} = require('./stage.js'), [, , DIR, OUT, size, take, sec = take==='walk'?'18':'6', rate = ['walk','rush','meet','real','far','farmeet','far4','reel'].includes(take)?'60':'30'] = process.argv;
// A six-second contact sheet. Simulate all preceding frames, keeping two
// seconds each of the real run, walk and encounter for close inspection.
const reel = [['real',66],['walk',406],['meet',38]];
const TAKE = {
  walk: {x:1220,keys:[[0,'KeyD',8],[10,'KeyA',8]],wait:0},
  real: {id:'camp',x:580,keys:[[0.2,'KeyD',2.9],[4.1,'KeyA',2.6],[5.2,'KeyW',0],[6.4,'Space',0]],wait:0}, // at the game's own speed, nothing removed: what a player sees
  rush: {wait:0}, meet: {id:'day1',x:792,wait:0,keys:[[1.18,'ArrowRight',.16],[1.92,'ArrowRight',.24],[2.4,'ArrowRight',.22],[3,'Space',0]]},
  wade: {keys: [[0, 'KeyD', 2.6], [2.9, 'KeyW', 0], [3.1, 'KeyD', 1.2], [4.4, 'KeyA', 1.6]], wait: 0}, trail: {wait: 0}, town: {keys: [[0.4, 'KeyD', 3.5], [2.2, 'KeyW', 0]], wait: 0.5}, tents: {keys: [[0.3, 'KeyD', 2.5], [3.2, 'ArrowRight', 0.3], [4, 'KeyA', 1]], wait: 0.5},
  yard: {keys: [[0.4, 'KeyD', 3], [2, 'KeyW', 0]], wait: 0.5}, mown: {keys: [[0.4, 'KeyD', 3]], wait: 0.5}, herd: {keys: [[1, 'ArrowRight', 0.3], [2, 'ArrowRight', 0.3], [3, 'KeyA', 0.8]], wait: 0.8}, calm: {id: 'camp', x: 1240, wait: 1.5},
  boss1: {keys: [[1, 'KeyD', 1], [2.5, 'KeyW', 0], [2.7, 'ArrowRight', 0.3]]}, boss2: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}, boss3: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}};
(async () => { const {page, bad, close} = await start(DIR, size);
  let frame=0;
  for(const [name,skip] of take==='reel'?reel:[[take,0]]){
    const run=name==='far'||name==='far4', fight=name==='farmeet';
    const action=run?TAKE.real:fight?TAKE.meet:TAKE[name];
    const sc = {...SCENES[name], ...action, ...(run||fight?SCENES[name]:{}), take:name, measure:take==='reel'};
    if(run||fight){sc.wait=0; sc.keys=action.keys;}
    if(fight)sc.x=2890; // Leave room inside the field for the approaching herd.
    const n = sc.measure ? Math.round(sec * rate / reel.length) : Math.round(sec * rate);
    if (name === 'calm') sc.x = SCENES.wade.x;
    if (sc.wait) sc.keys = (sc.keys || []).map(([a, k, l]) => [a + sc.wait, k, l]);
    await page.evaluate(sc => play(sc), sc);
    if(name==='harvest')await page.evaluate(()=>extendTown(1));
    // Night 6 still has an active first portal. Use the Mown checkpoint
    // and begin at nightfall so that the third crossing is accessible.
    if(name==='farnight') await page.evaluate(()=>{
      clock.part='night'; clock.t=0; clock.light=2; views.snap=true;
    });
    // A slow tracking take for the long crossing. Only this film limits the pace.
    if(name==='walk') await page.evaluate(()=>{S.pace=[K.run,TUNE.sprintAfter]; units.length=0; mobs.length=0; K.run=.275; TUNE.sprintAfter=20;});
    if(name==='meet'||fight) await page.evaluate(offset=>{
      mobs.length=0;
      for(const [kind,x] of [['yearling',938],['yearling',1012],['redmane',1120]])
        spawnMob(kind,x+offset,{raid:true,awake:true});
    },fight?sc.x-792:0);
    if(skip) await page.evaluate(([n,r])=>{
      for(let i=0;i<n;i++){
        if(S.sc.take==='walk')mobs.length=0;
        go(r);
      }
    },[skip,+rate]);
    for (let i = 0; i < n; i++) write(`${OUT}/${take}/${String(frame++).padStart(4, '0')}.jpg`, await page.evaluate(r => {
      if (S.sc.take==='walk') mobs.length=0; // keep the return shot clear of raids
      go(r);
      if (['walk','rush','meet','real','far','farmeet','far4'].includes(S.sc.take)) {
        const {x,y,z}=V.debug.hero.root.position;
        if (S.sc.take==='real' && x>42 && x<48) {
          // Time from the edge of frame to contact at a yearling's full speed.
          const m=MOBS.yearling, centre=views.project(x,m.h/40,0)[0];
          const perMetre=views.project(x+1,m.h/40,0)[0]-centre;
          const seconds=width=>width/perMetre*20/m.speed;
          S.times??=[Infinity,Infinity,0,0];
          const sample=[seconds(centre),seconds(1-centre),seconds(.5),views.project(x,0,z)[1]-views.project(x,1.4,z)[1]];
          for(let i=0;i<4;i++)S.times[i]=(i<2?Math.min:Math.max)(sample[i],S.times[i]);
        }
        const [u,v,visible]=views.project(x,y+1,z);
        if(S.sc.measure){
          // Record the camera translation at both shoulders for fixed-ground comparisons.
          const probe=[x,u,v];
          for(const depth of [-1.25,0,1.45]){
            const a=views.project(x,1,depth);
            probe.push(a[0],a[1],views.project(x+1,1,depth)[0]-a[0]);
          }
          // Sample the same roots in successive frames, even if an ear passes behind a cloak.
          if(S.sc.take==='walk' && x>73 && x<79 && V.debug.W.grass?.material?.userData.blades){
            const grass=V.debug.W.grass;
            if(!S.roots){
              S.roots=[];
              const shader={uniforms:{},vertexShader:'',fragmentShader:''};
              grass.material.onBeforeCompile(shader);
              S.atlas=shader.uniforms;
              for(const o of grass.children){
                const {spot,card}=o.geometry.attributes;
                if(!spot||!card)continue;
                const stride=o.geometry.userData.corners||1;
                for(let i=0;i<spot.count;i+=stride){
                  const X=spot.getX(i), Z=spot.getY(i);
                  if(card.getY(i)>=12 && X>74 && X<77 && Math.abs(Z)<2.5)
                    S.roots.push([X,Z,spot.getW(i)+1]);
                }
              }
            }
            const {tracks,trackCentre}=S.atlas;
            if(tracks){
              const {width:w,height:h,data}=tracks.value.image;
              const g=(i,j)=>data[(j*w+i)*4+1];
              probe.push(S.roots.map(([X,Z,k])=>{
                const u=(X-trackCentre.value)*h/12+w/2-.5, v=Z*h/12+h/2-.5;
                const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
                const raw=(1-b)*((1-a)*g(i,j)+a*g(i+1,j))+b*((1-a)*g(i,j+1)+a*g(i+1,j+1));
                const scale=views.project(X+1,1,Z)[0]-views.project(X,1,Z)[0];
                return [X,Z,k,(raw-128)/110,scale];
              }));
            }
          }
          (S.probes??=[]).push(probe);
        }
        if (!visible || !(u>0 && u<1 && v>0 && v<1 && views.project(x+1,y+1,z)[0]>u && views.project(x,y+2,z)[1]<v))
          throw Error('Player projection off screen at '+S.t);
      }
      return document.getElementById('c').toDataURL('image/jpeg', .95); }, +rate));
    if (sc.measure)
      require('fs').writeFileSync(OUT+'/reel-'+name+'.json',JSON.stringify(await page.evaluate(()=>S.probes)));
    if (name==='real' && +rate===30) console.log(OUT,JSON.stringify(await page.evaluate(()=>S.times)));
    await page.evaluate(() => { if(S.pace)[K.run,TUNE.sprintAfter]=S.pace; over(); });
  }
  said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
