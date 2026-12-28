// The Light Sleeper, from the first breath under the hills to the last lift.
import {newPerson} from './people.js';
import {dressed} from './gear.js';
import {locks} from './zeus-locks.js';
import {lift} from './zeus-lift.js';
import {storm} from './zeus-storm.js';
import * as T from 'three';
import {X,Y,S,lerp,smooth} from './kit.js';
import {makeDangers} from './danger.js';
import {rig,loadRig} from './zeus-rig.js';
import {animate,height} from './zeus-pose.js';
import {banks} from './zeus-cloud.js';

// Sella can reach the arena in luminous gear. Prepare that cloth variant as well.
let armour;
export async function loadZeus(){
  await Promise.all([loadRig(),dressed([3,3,3,3,3]).then(file=>{armour=file;}).catch(()=>{})]);
}
export function createFight(o) {
  const {scene,halo,shared,quality3,seen,still}=o;
  const root=new T.Group(), zeus={root,group:root};
  root.visible=false;
  scene.add(root);
  const platform=lift(root,halo), thunder=storm(root,halo), fields=makeDangers(scene,shared.uTime);
  let rise=0,beard,body,cloud,pose;
  const step={mode:'stand',run:0,speed:0,time:0,face:1};
  loadRig().then(models=>{
    cloud=banks(root);
    beard=locks(root,cloud.wool);
    body=rig(root,models,cloud.wool);
    pose=animate(body);
  });
  return {
    ahead(){
      if(!armour)return;
      const model=newPerson(armour);
      o.renderer.compile(model.root,o.camera,scene);
      armour.free();
      armour=null;
    },
    sky(){
      const b=boss;
      if(!b||b.phase===1)return;
      const dim=b.mode==='comb'?(still||calm ? .12:.35)*smooth(1.65,1.12,b.t)*smooth(0,.27,b.t):
        .54*Math.max(0,height(b)-1)*(b.mode==='fallen'?smooth(2.4,0,b.long-b.crumble):1);
      o.sky3.u.top.value.multiplyScalar(1-dim);
      o.sky3.u.mid.value.multiplyScalar(1-dim);
    },
    boss(){
      const b=boss;
      root.visible=!!pose && !!b && seen(b.x,56);
      if(!root.visible)return;
      root.position.x=X(b.x);
      const s=pose(b,now,still||calm,rise);
      const lod=Math.max(quality3.coarse,seen(b.x,29)?0:seen(b.x,41)?1:2);
      cloud.draw(body.j.neck,s.time,s,lod);
      beard(b,s,now,cloud,lod);
      thunder(b,s,now,cloud,lod,still||calm);
      platform(b,rise,cloud,body.j);
      cloud.finish();
      body.finish(lod);
    },
    things:fields,
    glow(add){
      if(!awake())return;
      if(boss.strike>0)add(boss.spot,1.3,-.25,'#cfe8ff',(still||calm ? .5:1.2)*boss.strike/.44);
      for(let i=0;i<waves.length;i++)add(waves[i].x,.7,0,'#b9daff',.61);
      if(boss.mode==='shower'){
        const amp=(still||calm ? .31:.87)*Math.sin(Math.PI*boss.t/boss.long);
        for(let i=0;i<bolts.length;i++)if(Math.abs(bolts[i]-p.x)<300)add(bolts[i],1.3,-.17,'#c7deff',amp);
      }
      if(boss.loose>0)add(boss.cutX,Y(boss.cutY),-.46,'#ffb246',boss.loose*.72);
    },
    view(frame,eye){
      const b=boss;
      rise=0;
      if(!b||eye.close>.01)return frame;
      const h=height(b),k=smooth(39,23,Math.abs(X(b.x-p.x)));
      frame.cx=lerp(frame.cx,X(p.x)+Math.max(-11,Math.min(11,X(b.x-p.x)*.64)),k);
      frame.cy=lerp(frame.cy,5.24+h*1.13,k);
      frame.high=lerp(frame.high,1.4+4.8*smooth(3.2,5.8,b.mode==='fallen'?b.long-b.crumble:0),k);
      frame.dist=lerp(frame.dist,26.15+4.13*h,k);
      return frame;
    },
    // Once the player commits to leaving, take the last steps onto the light.
    film(){return !!gate && (state==='ending'||state==='won');},
    look(){return false;},
    sella(hero,dt,time){
      const k=smooth(0,1.1,ending), x=lerp(p.x,gate.x,k), distance=Math.abs(gate.x-p.x);
      step.mode=k<1 && distance>3?'run':'stand';
      step.face=step.mode==='run' && p.x>gate.x?-1:1;
      step.time=time;
      step.speed=distance*1.35;
      step.run=p.run+k*distance;
      hero.root.position.set(X(x),handAt(x)*S+rise,0);
      hero.update(dt,step);
    },
    floor(x){
      return rise && gate && x>=gate.foot && x<=gate.foot+HAND.run+HAND.wide ? rise : 0;
    },
    leave(camera,t){
      rise=14*smooth(1.2,6.85,t);
      const k=smooth(1.2,6.35,t), x=X(gate.x)+lerp(2.95,2.2,k), y=rise+lerp(4.5,4.06,k);
      camera.fov=34;
      camera.position.set(x-4*k,y+6.2-k,lerp(25.35,16.9,k));
      camera.lookAt(x,y,0);
      camera.updateProjectionMatrix();
      o.focus.set(x,y,0);
      o.screen.last.uniforms.white.value=smooth(5.3,7,t);
    },
    get golem(){return zeus;}
  };
}
