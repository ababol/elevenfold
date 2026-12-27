// The Light Sleeper, from the first breath under the hills to the last lift.
import {lift} from './zeus-lift.js';
import {storm} from './zeus-storm.js';
import * as T from 'three';
import {X,Y,lerp,smooth} from './kit.js';
import {makeDangers} from './danger.js';
import {rig,loadRig} from './zeus-rig.js';
import {animate,height} from './zeus-pose.js';
import {banks} from './zeus-cloud.js';

export async function loadZeus(){await loadRig();}
export function createFight(o) {
  const {scene,halo,shared,quality3,seen,still}=o;
  const root=new T.Group(), zeus={root,group:root}, glow=halo('#ffb842',5);
  root.visible=false;
  root.add(glow);
  scene.add(root);
  const platform=lift(root,halo), thunder=storm(root,halo), fields=makeDangers(scene,shared.uTime);
  let rise=0,body,cloud,pose,last;
  loadRig().then(models=>{
    cloud=banks(root);
    body=rig(root,models,cloud.wool);
    pose=animate(body);
  });
  return {
    boss(dt){
      const b=boss;
      root.visible=!!pose && !!b && seen(b.x,56);
      if(!root.visible){last=null;return;}
      root.position.x=X(b.x);
      if(state!=='ending'&&state!=='won')rise=0;
      const s=pose(b,now,dt,o.fresh||last!==b,still||calm,rise);
      last=b;
      const lod=Math.max(quality3.coarse,seen(b.x,29)?0:seen(b.x,41)?1:2);
      const sun=s.sun;
      cloud.draw(body.j.neck,sun,s.time,s,lod);
      glow.position.copy(sun);
      glow.position.z+=.95;
      glow.scale.setScalar(2.4+3*s.open);
      glow.material.opacity=s.jewel*(.14+.7*s.open);
      thunder(b,s,now,cloud,lod,still||calm);
      platform(b,rise,cloud);
      cloud.finish();
      body.finish(lod);
    },
    things(){fields(dangers());},
    glow(add){
      if(awake()){
        const e=sunAt();
        if(boss.ball)add(boss.ball.x,Y(boss.ball.y),.4,'#8fc4ff',1);
        for(let i=0;i<bolts.length;i++){
          const q=bolts[i];
          if(q.on>0)add(q.x,1.6,.5,'#cfe8ff',(still||calm ? .54:1.26)*Math.min(1,q.on*6));
        }
        add(e.x,Y(e.y),-1,'#ffb246',.26+(boss.shut>0?0:boss.open));
      }
    },
    view(frame,eye){
      const b=boss;
      if(!b||eye.close>.01)return frame;
      const h=height(b),k=smooth(39,23,X(b.x-p.x));
      frame.cx=lerp(frame.cx,Math.min(X(b.x)-3.1+h*.83,X(p.x)+10.8+h*1.13),k);
      frame.cy=lerp(frame.cy,4.5+h*1.43,k);
      frame.high=lerp(frame.high,1.4+7.8*smooth(3.2,5.8,b.mode==='fallen'?b.long-b.crumble:0),k);
      frame.dist=lerp(frame.dist,25.35+4.46*h,k);
      return frame;
    },
    floor(x){
      return rise && gate && x>=gate.foot && x<=gate.foot+HAND.run+HAND.wide ? rise : 0;
    },
    leave(camera,t){
      rise=14*smooth(.6,6.85,t);
      const x=X(gate.x), k=smooth(0,6.35,t);
      camera.fov=36;
      camera.position.set(x-8+4*k,10.6+rise,lerp(22,12,k));
      camera.lookAt(x-1.94,3.54+rise,0);
      camera.updateProjectionMatrix();
      o.focus.set(x-1.94,3.54+rise,0);
      o.screen.last.uniforms.white.value=smooth(5.3,7,t);
    },
    get golem(){return zeus;}
  };
}
