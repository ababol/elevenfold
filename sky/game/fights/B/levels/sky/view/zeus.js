// The Light Sleeper, from the first breath under the hills to the last lift.
import {lift} from './zeus-lift.js';
import {storm} from './zeus-storm.js';
import * as T from 'three';
import {X,Y,S,lerp,smooth} from './kit.js';
import {newPerson} from './people.js';
import {makeDangers} from './danger.js';
import {rig,loadRig} from './zeus-rig.js';
import {animate,height} from './zeus-pose.js';
import {banks} from './zeus-cloud.js';

export async function loadZeus(){await loadRig();}
export function createFight(o) {
  const {scene,halo,quality3,seen,still}=o;
  const root=new T.Group(), zeus={root,group:root};
  root.visible=false;
  scene.add(root);
  const platform=lift(root,halo), thunder=storm(root,halo), fields=makeDangers(scene);
  let rise=0,body,cloud,pose;
  const step={mode:'stand',run:0,speed:0,time:0,face:1};
  loadRig().then(models=>{
    cloud=banks(root);
    body=rig(root,models,cloud.wool);
    pose=animate(body);
  });
  const blue=new T.Color('#193166'),horizon=new T.Color('#667fbb'),night=new T.Color('#0d173c');
  function darkness(b){
    if(!b||b.phase!==3)return 0;
    if(b.mode==='fallen')return 1-smooth(1.3,4.7,b.long-b.crumble);
    return b.mode==='roar'?smooth(.43,.72,1-b.t/b.long):1;
  }
  return {
    ahead(){
      // Prepare the sky reflection copy and the embroidered cloth before the army arrives.
      return [()=>o.sky3.mirror(scene,'thunder',true),()=>{
        const mender=newPerson('mender-wren');
        if(mender){mender.root.visible=false;scene.add(mender.root);}
      }];
    },
    hour(n){
      const dark=darkness(boss);
      if(!dark)return;
      const u=o.sky3.u;
      n.dir.x-=1.4*dark;
      n.dir.normalize();
      u.night.value=n.night=dark;
      u.top.value.lerp(night,dark); u.mid.value.lerp(blue,dark); u.low.value.lerp(horizon,dark);
      u.cloud.value.lerp(blue,dark);
      n.fog.lerp(horizon,dark);
      n.sun.lerp(horizon,dark);
      n.strength*=1-.56*dark;
      n.power*=1-.28*dark;
      if(boss.shock>2.66){
        const flash=(still||calm?.12:.62)*smooth(2.66,3.2,boss.shock);
        u.mid.value.lerp(horizon,flash);
        u.night.value*=1-flash;
        n.strength+=flash*3;
        n.power+=flash;
      }
    },
    sky(){
      const dark=darkness(boss);
      if(!dark)return;
      const c=o.W.canal.uniforms;
      c.deep.value.lerp(night,dark); c.sky.value.lerp(blue,dark); c.tint.value.lerp(horizon,dark);
    },
    boss(){
      const b=boss;
      root.visible=!!pose && !!b && seen(b.x,56);
      if(!root.visible)return;
      root.position.x=X(b.x);
      const s=pose(b,now,still||calm,rise);
      s.dark=body.u.dark.value=darkness(b);
      const lod=Math.max(quality3.coarse,seen(b.x,29)?0:seen(b.x,41)?1:2);
      body.u.charged.value=s.giant*(.68+.17*s.charge)+(still||calm?.48:2.08)*smooth(2.64,3.2,b.shock);
      cloud.draw(body.j.neck,s.time,s,lod);
      thunder(b,s,now,cloud,lod,still||calm);
      platform(b,rise,cloud,body.j);
      cloud.finish();
      body.finish(lod);
    },
    things(){fields();},
    glow(add){
      if(awake()){
        if(boss.mode==='live')for(let i=0;i<bolts.length;i++){
          const q=bolts[i];
          if(q.lift<1)add(q.x,1.8,.5,'#ffcb71',(still||calm?.43:.87)*(1-q.lift));
        }
        if(liveArc(boss))add((bolts[0].x+boss.spot)/2,1,-.38,'#ad9eff',1.13);
        if(boss.phase===3)add(boss.x,9,-1,'#93b8ff',1.4);
      }
    },
    view(frame,eye){
      const b=boss;
      rise=0;
      if(!b||eye.close>.01)return frame;
      const h=height(b),k=smooth(39,23,Math.abs(X(b.x-p.x)));
      frame.cx=lerp(frame.cx,X(b.x)+X(p.x-b.x)*.42,k);
      frame.cy=lerp(frame.cy,5.54+h*1.21,k);
      frame.high=lerp(frame.high,1.4+4.8*smooth(3.2,5.8,b.mode==='fallen'?b.long-b.crumble:0),k);
      frame.dist=lerp(frame.dist,28.55+3.5*h,k);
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
