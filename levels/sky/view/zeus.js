// The Light Sleeper, from the first breath under the hills to the last lift.
import {waking} from './waking.js';
import {newPerson} from './people.js';
import {dressed} from './gear.js';
import {makeCrown} from './zeus-crown.js';
import {makeHead} from './zeus-head.js';
import {makeSun} from './zeus-sun.js';
import {treasure as makeBeard} from './zeus-climb.js';
import {ladderView} from './zeus-ladder.js';
import {lift} from './zeus-lift.js';
import {storm} from './zeus-storm.js';
import * as T from 'three';
import {X,Y,S,lerp,smooth} from './kit.js';
import {makeDangers} from './danger.js';
import {rig,loadRig,KING_SCALE} from './zeus-rig.js';
import {animate,extension,impact,summit,ready,roadTime} from './zeus-pose.js';
import {banks} from './zeus-cloud.js';
import {CANAL,LAND} from './world.js';

// A narrowing lid also limits how far the iris can travel from the eye centre.
function focusEye(body,eye,iris){
  const open=smooth(0,1.15,eye.scale.y);
  if(!eye.scale.x)return;
  iris.position.x=lerp(eye.position.x,iris.position.x,eye.scale.x);
  iris.position.y=lerp(eye.position.y,iris.position.y,open);
  iris.position.z+=.065*(1-open)+.052*(1-smooth(.04,.18,Math.abs(iris.position.y-eye.position.y)));
  body.apply(iris);
}

// Sella can reach the arena in luminous gear. Prepare that cloth variant as well.
let armour;
export async function loadZeus(){
  await Promise.all([loadRig(),dressed([3,3,3,3,3]).then(file=>{armour=file;}).catch(()=>{})]);
}
export function createFight(o) {
  const {scene,halo,quality3,seen,still}=o;
  const root=new T.Group(), zeus={root,group:root};
  // The climb sees well past the last wall. Cull whole guards before the
  // mirror and shadow passes, which otherwise draw even their hidden joints.
  const clip=new T.Matrix4(), view=new T.Frustum(), guard=new T.Sphere(new T.Vector3(),1.55);
  const canal=new T.Box3(new T.Vector3(LAND.from,CANAL.water,CANAL.from),new T.Vector3(LAND.to,CANAL.water,CANAL.to));
  const hidden=[],detail=[],casters=[];
  // Only the armour reads in these small reflections and shadows. Keep the
  // face, hair, hands and fine lines on the main camera's second layer.
  function armourOnly(mesh){
    if(!mesh.isSkinnedMesh||mesh.layers.mask!==1||mesh.material.name==='cloth')return;
    detail.push(mesh);
    mesh.layers.set(1);
    if(mesh.castShadow){
      casters.push(mesh);
      mesh.castShadow=false;
    }
  }
  root.visible=false;
  scene.add(root);
  let head,crown;
  root.scale.setScalar(KING_SCALE);
  // Platforms, lightning and the sun use world metres.
  const cupX=kingSun({phase:1,face:1}).x*S;
  const stage=new T.Group(), seat=new T.Group(),sun=makeSun(seat);
  stage.scale.setScalar(1/KING_SCALE);
  root.add(stage);
  stage.add(seat);
  const platform=lift(stage,halo), thunder=storm(stage,halo), fields=makeDangers(scene);
  let rise=0,beard,body,cloud,pose,last;
  const fringe=new T.Object3D();
  const step={mode:'stand',run:0,speed:0,time:0,face:1};
  loadRig().then(models=>{
    cloud=banks(root);
    head=makeHead(root,cloud.wool);
    crown=makeCrown(root,cloud.wool);
    beard=makeBeard(stage);
    body=rig(root,models,cloud.wool);
    zeus.j=body.j;
    pose=waking(animate(body),body,cloud,root,o);
  });
  return {
    staged(dt,time,actors){
      if(!root.visible||boss.phase>2||state!=='play'||boss.mode==='roam')return;
      const {camera,W}=o;
      view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(const a of actors){
        if(!a.root.visible||a.card)continue;
        const siege=a.key.startsWith('cata-');
        if(!siege&&!a.key.startsWith('knight-')&&!a.key.startsWith('archer-'))continue;
        guard.radius=siege?4.5:1.55;
        guard.center.copy(a.root.position);
        guard.center.y+=1;
        if(!view.intersectsSphere(guard)){
          hidden.push(a.root);
          a.root.visible=false;
        }else if(!siege&&camera.position.z>28)a.root.traverseVisible(armourOnly);
      }
      // When the canal itself is below the picture its mirror has no consumer.
      if(W.canal.mesh.visible&&!view.intersectsBox(canal)){
        hidden.push(W.canal.mesh);
        W.canal.mesh.visible=false;
      }
    },
    unstage(){
      while(hidden.length)hidden.pop().visible=true;
      while(detail.length)detail.pop().layers.set(0);
      while(casters.length)casters.pop().castShadow=true;
    },
    ahead(){
      o.renderer.compile(root,o.camera,scene);
      if(!armour)return;
      const model=newPerson(armour);
      o.renderer.compile(model.root,o.camera,scene);
      armour.free();
      armour=null;
    },
    boss(dt){
      const b=boss;
      root.visible=!!pose && !!b && seen(b.x,56);
      if(!root.visible){last=null;return;}
      root.position.x=X(b.x);
      const s=pose(b,now,dt,o.fresh||last!==b,still||calm,rise/KING_SCALE); last=b;
      const j=body.j;
      focusEye(body,j.eyeL,j.irisL);
      focusEye(body,j.eyeR,j.irisR);
      const leaving=b.phase===2&&b.mode==='roar';
      const clench=b.mode==='stuck'?1:leaving||b.phase===1&&b.mode==='shake'?smooth(.47,0,kingAge(b)):0;
      if(clench)body.u.brow.value.set((.42+.23*s.tug)*clench,0,.7*clench);
      if(b.phase===3&&b.mode!=='roar'){
        const lift=s.crown;
        body.u.brow.value.set(-.42*lift,.29*lift,0);
      }
      body.u.crown.value=b.phase===3&&b.mode==='roar'?s.crown||0:summit(b);
      s.wreath=body.u.wreath.value;
      const fit=leaving?smooth(1.78,1.04,kingAge(b)):ready(b);
      const wrist=(b.face<0?j.palmL:j.palmR).position;
      const slope=(ARM.top*S-(wrist.y+.78)*KING_SCALE)/Math.max(.5,b.face*wrist.x*KING_SCALE-ARM.end*S);
      body.u.ramp.value.set(b.face,extension(b)*impact(b),slope,fit);
      body.u.climb.value=Math.max(ready(b),extension(b));
      const lod=Math.max(quality3.coarse,seen(b.x,29)?0:seen(b.x,41)?1:2);
      const neck=body.j.neck;
      fringe.matrix.copy(neck.matrix);
      fringe.scale.copy(neck.scale);
      fringe.rotation.copy(neck.rotation);
      fringe.matrix.elements[5]*=1-.39*body.u.crown.value;
      fringe.matrix.elements[14]-=2.14*body.u.crown.value;
      fringe.matrix.elements[5]*=1-.13*(leaving?extension(b):ready(b));
      cloud.draw(fringe,s.time,s,lod);
      head(b,s,now,cloud,lod);
      crown(b,s,now,cloud,lod);
      const broken=b.mode==='shake'&&b.last===b.face&&kingAge(b)<1;
      const side=b.hits&&!broken?-b.last:b.face;
      if(b.phase===1&&ready(b)||leaving&&kingAge(b)<1){
        const plate=(side<0?s.left:s.right).elements;
        seat.position.set(plate[12]*KING_SCALE-side*cupX,(plate[13]+.78)*KING_SCALE-ARM.top*S,(plate[14]+1.68)*KING_SCALE);
      }else seat.position.set(0,0,0);
      sun(b,s,now,lod);
      beard(b,s,now,cloud,lod);
      thunder(b,s,now,cloud,lod,still||calm);
      platform(b,rise,cloud,body.j);
      cloud.finish();
      // The face fills the frame above the steps, even on a small screen.
      const close=b.phase===3&&s.crown>.35||b.phase===1&&ready(b)>.5;
      body.finish(close?Math.max(0,lod-1):lod);
    },
    things:fields,
    glow(add){
      if(boss.mode==='laugh'||boss.mode==='gulp'){
        const f=boss.mode==='gulp'?1-boss.t/boss.long:smooth(1.7,.45,kingAge(boss));
        add(boss.x,9,-.35,'#9bceff',f*(still||calm?.4:1.04));
      }
    },
    near:()=>null, // on a phone too: this fight has its own place for the eye at every moment
    view(frame,eye,dt,snap){
      const b=boss;
      rise=0;
      if(!b||eye.close>.01)return frame;
      const dx=X(p.x-b.x),k=smooth(39,23,Math.abs(dx));
      if(b.phase===2||b.mode==='roar'&&b.phase>1)ladderView(frame,b,k);
      else {
        const arm=extension(b),strike=arm*impact(b),hair=b.mode==='fallen'?1:summit(b);
        const fall=b.mode==='fallen'?smooth(2,5,kingAge(b)):0;
        const road=roadTime(b),sweep=smooth(-1,-.28,road)*smooth(1.37,.64,road);
        const across=ARM.end*S+1.15;
        const center=lerp(lerp(lerp(dx*.35,b.face*across,arm),0,hair)-3.85*fall,b.face*WIPE.far*S*.36,sweep);
        const low=two.on?Math.min(Y(two.kits[0].p.y),Y(two.kits[1].p.y)):Y(p.y);
        const climbing=smooth(0,HAIR.high*S,low);
        const highest=two.on?Math.max(Y(two.kits[0].p.y),Y(two.kits[1].p.y)):low;
        const jump=Math.max(0,highest-HAIR.high*S);
        // Widen at the limits of the arena so the cup stays in view on the run back.
        const margin=b.mode==='windup'?1:b.mode==='stuck'?smooth(.93,.36,kingAge(b)):0;
        const field=margin?(Math.abs(X(b.spot-b.x))+ZEUS.fist*S+.39-across)/.49:0;
        const framing=Math.max(31.3,(highest+4.6)/.56,(Math.abs(dx-b.face*across)+2.3)/.48,lerp(31.3,field,margin));
        const approach=b.mode==='windup'?smooth(.54,1.13,kingAge(b)/b.long):b.mode==='shake'?smooth(1.32,.08,kingAge(b)):b.mode==='stuck'?smooth(-.46,.13,kingAge(b)/TUNE.boss.windup[b.hits]):strike;
        const distance=lerp(lerp(lerp(39.6,framing,approach),27.8-1.6*climbing+1.68*jump,hair)-5.6*sweep,32.4,fall);
        const safe=distance*.47-1.6;
        frame.cx=lerp(frame.cx,X(b.x)+Math.max(dx-safe,Math.min(dx+safe,center)),k);
        frame.cy=lerp(frame.cy,lerp(lerp(Math.max(9.03-1.79*approach,highest+3.73-distance*.29),6.21+1.15*climbing+.52*jump,hair)-1.57*sweep,4.92,fall),k);
        frame.high=lerp(frame.high,1.3+4.8*fall,k);
        frame.dist=lerp(frame.dist,distance,k);
      }
      if(two.on){
        const a=X(two.kits[0].p.x),c=X(two.kits[1].p.x);
        frame.dist=Math.max(frame.dist,(Math.abs(a-c)*.5+2.4)/.46);
        const margin=frame.dist*.46-1.8;
        frame.cx=Math.max(Math.max(a,c)-margin,Math.min(Math.min(a,c)+margin,frame.cx));
      }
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
      const k=smooth(1.2,6.35,t), x=X((gate || boss).x)+lerp(2.95,2.2,k), y=rise+lerp(4.5,4.06,k);
      camera.fov=34;
      camera.position.set(x-4*k,y+6.2-k,lerp(25.35,16.9,k));
      camera.lookAt(x,y,0);
      camera.updateProjectionMatrix();
      o.focus.set(x,y,0);
      o.screen.last.uniforms.white.value=0; // no light at the end of it: the words and buttons of the finished floor stand on this picture
    },
    get golem(){return zeus;}
  };
}
