// ./look.sh read [phone] [spots] or ./look.sh read rift1@2 winter@2 for two 20-frame fights
// Same states as shoot.js. Redraw a frozen pose with and without actors.
// Keep shadows, reflections and time fixed. Use single-frame MSAA for both
// to avoid comparing different subpixel phases or yesterday's silhouettes.
const {open} = require('../../tests/browser.js');
const fs = require('fs'), path = require('path');
const [build,size,spots]=process.argv.slice(2), scenes=spots.split(','), stats={};
const save = (dir, name, url) => fs.writeFileSync(path.join(dir,name), Buffer.from(url.split(',')[1],'base64'));

async function render(page, dir, motion) {
  await page.evaluate(() => V.quality.set(0));
  for (const scene of scenes) {
    const [id, sec=1,x] = scene.split('@');
    const result = await page.evaluate(async ([id,sec,x]) => {
      window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = freeze = 0;
      const canvas = document.getElementById('c');
      const D = V.debug, screen = D.screen, render = screen.render;
      if (id === 'title') {
        menu.open('title'); V.draw3(.03,true);
        await new Promise(r=>setTimeout(r,300));
      } else {
        menu.close(); state='ready'; reset(); state='play'; devJump(id);
        if(x!==undefined){p.x=+x;cam=p.x-VIEW.w/2;}
        for (let t=0;t<sec;t+=STEP) {if(x!==undefined)p.x=+x;p.hp=Math.max(p.hp,3);step(STEP);CLOCK+=1000/120;}
        views.snap=true;
      }
      const draw = () => {if(id!=='title')CLOCK+=7.5; V.draw3(id==='title'?.002:.0075,id==='title');};
      for(let i=0;i<15;i++)draw();
      // Optional route checks use the ordinary resolved frame.
      let photo;
      const tmp = document.createElement('canvas');
      const w=tmp.width=canvas.width, h=tmp.height=canvas.height;
      const g = tmp.getContext('2d',{willReadFrequently:true});
      const capture = () => {g.drawImage(canvas,0,0);return g.getImageData(0,0,w,h).data;};
      // Measure only pixels covered by a figure, excluding changes to
      // post-process neighbours (bloom, contact shadows, sharpening).
      const mask = new screen.last.constructor({
        vertexShader:screen.last.vertexShader,depthTest:false,depthWrite:false,uniforms:{t:{value:null}}
      });
      mask.fragmentShader = 'uniform sampler2D t; varying vec2 v; void main(){vec3 c=texture2D(t,v).rgb;gl_FragColor=vec4(sqrt(c/(1.+c)),1.);}';
      const footprint=()=>{mask.uniforms.t.value=screen.main.texture; screen.pass(mask,null);return capture();};
      let pair;
      screen.render=function(scene,camera) {
        const {before,keepShadows,temporal,turn}=this;
        render.call(this,scene,camera);

        if(x!==undefined)photo=canvas.toDataURL('image/jpeg',.95);
        this.before=null; this.keepShadows=true; this.temporal=null;
        const hidden=[];
        try {
          render.call(this,scene,camera);
          const a=capture(), ma=footprint();
          scene.traverseVisible(o=>{
            if ('friend' in o.userData || o.userData.trail || o.geometry?.attributes.cut ||
                o.material?.name==='foe' || o.userData.hull && o.geometry?.attributes._sn) hidden.push(o);
          });
          for(const o of hidden)o.visible=false;
          render.call(this,scene,camera);
          const b=capture(), mb=footprint();
          let n=0,light=0,rgb=0;
          for(let i=0;i<a.length;i+=4){
            const r=a[i]-b[i],g=a[i+1]-b[i+1],z=a[i+2]-b[i+2];
            if(!(r||g||z) || (ma[i]===mb[i] && ma[i+1]===mb[i+1] && ma[i+2]===mb[i+2]))continue;
            light+=Math.abs(.2126*r+.7152*g+.0722*z);
            rgb+=(Math.abs(r)+Math.abs(g)+Math.abs(z))/3;
            n++;
          }
          if(!n)throw Error('empty mask on '+id);
          pair={area:100*n/(w*h),light:light/n,colour:rgb/n};
        } finally {
          for(const o of hidden)o.visible=true;
          Object.assign(this,{before,keepShadows,temporal,turn:turn+1});
        }
      };
      try { draw(); } finally {screen.render=render;mask.dispose();}
      return {...pair,photo};
    },[id,+sec,x]);
    if(result.photo){
      fs.mkdirSync(dir,{recursive:true});
      save(dir,path.basename(path.dirname(build))+'-'+scene+'.jpg',result.photo);
      delete result.photo;
    }
    stats[scene]=result;
  }
  if(motion)for(const id of ['rift1','winter']){
    const frames=await page.evaluate(id=>{
      menu.close(); state='ready';reset();state='play';devJump(id);views.snap=true;
      const c=document.getElementById('c'),frames=[];
      for(let i=0;i<240;i++){p.hp=5;step(STEP); CLOCK+=1000/120;}
      held.add('KeyD');press('KeyD');
      for(let i=0;i<54;i++){
        if(i===20||i===40)press('KeyW');
        if(i===30||i===44)press('ArrowRight');
        p.hp=Math.max(p.hp,3);step(STEP);step(STEP);CLOCK+=1000/60;V.draw3(1/60,false);
        if(i>=34)frames.push(c.toDataURL('image/jpeg',.95));
      }
      held.delete('KeyD');return frames;
    },id);
    frames.forEach((url,i)=>save(dir,id+'-'+String(i).padStart(2,'0')+'.jpg',url));
  }
}
(async()=>{
  const motion=spots==='rift1@2,winter@2' && path.basename(path.dirname(build))==='now';
  const dir=path.resolve(build,'../../out',(motion?'fight-':'route-')+size);
  if(motion)fs.mkdirSync(dir,{recursive:true});
  const {page,bad,close}=await open(path.resolve(build),{size});
  try {
    await render(page,dir,motion);
    if(bad.length)console.log('ERRORS',bad.slice(0,3));
    console.log(JSON.stringify(stats));
  } finally {await close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
