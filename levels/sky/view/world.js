// The road through the banks, from the rising gate to the sleeping giant.
import * as T from 'three';
import {createLiquid} from '../water/canal-water.js';
import {X,Y,rnd,clamp01,smooth} from './kit.js';
import {shared,PHONE} from './mat.js';
import {M,many} from './models.js';
import {streams} from './land-light.js';
import {meadow} from './land-life.js';
import {olympus,hills,MILLS} from './olympus.js';
import {clouds} from './land-cloud.js';
import {banks} from './land-bank.js';

// ?grass=today keeps the original flowers and skips the painting.
let grass=new URLSearchParams(location.search).get('grass')==='today'?null:await import('./grass.js');
if(PHONE&&!grass?.PHONE_GRASS)grass=null;
if(grass&&!await grass.loadGrass())grass=null; // the painting is lost: the hills without their tall flowers

// The painted stream of stars in the water.
let starlight=null;
export async function loadStars() {
  starlight=await new T.TextureLoader().loadAsync('water/stars.webp').catch(()=>null);
  if(!starlight)return;
  starlight.colorSpace=T.SRGBColorSpace;
  starlight.wrapS=T.MirroredRepeatWrapping;
  starlight.anisotropy=PHONE?2:8;
}
export const LAND={from:-138,to:340,water:-.72,cast:4.9}, NATURE=[];
export const CANAL={from:2.38,to:22,water:-.32,bed:-1.7};
export function groundAt(x,z) {
  const bed=smooth(2.27,2.52,z)*smooth(10,9.6,z);
  return -1.7*bed+(1-bed)*(smooth(-3,-10,z)*(.6+.58*Math.sin(x*.43+z))-.19*smooth(1.33,2.3,z));
}
// The shared scene keeps a visibility marker. All ledges are drawn together by banks().
export function ledge(l){
  const marker=new T.Group();
  marker.position.y=Y(l.y);
  return marker;
}
function landscape(scene,W) {
  const night=W.cloud.uniforms.night;
  const flowers=W.flowers=PHONE&&grass?grass.phoneMeadow(scene,night,meadow):meadow(scene,night);
  const back=W.cloud.batch(scene,160),hill=hills(scene,W,30);
  const mills=MILLS,trees=[];
  for(const x of [-15,6.6,78])
    trees.push({x,y:.38,z:-9-rnd(x,5)*4,s:1.16+.17*rnd(x,7)});
  const trunks=many('far-bough',[],0,{max:60,wide:true}),mill=many('far-mill',[],0,{max:60,wide:true}),fan=many('far-sail',[],0,{max:60,wide:true});
  const closeMill=many('mill',[],0,{max:30,wide:true}),closeFan=many('sail',[],0,{max:30,wide:true});
  scene.add(trunks,mill,fan,closeMill,closeFan);
  const d=new T.Object3D();
  function add(group,x,y,z,s,a=0){
    const m=group.children[0];
    d.position.set(x,y,z);d.rotation.set(0,0,a);d.scale.setScalar(s);d.updateMatrix();m.setMatrixAt(m.count++,d.matrix);m.instanceMatrix.needsUpdate=true;
  }
  const visible=[];
  W.spin=t=>{
    fan.children[0].count=closeFan.children[0].count=0;
    for(const o of visible)add(o.fine?closeFan:fan,o.x,o.y+3.45*o.s,o.z+2.03*o.s,o.s,o.x-t*.52);
  };
  W.update=(at,inside,near,coarse,close,more=0)=>{
    back.mesh.count=hill.mesh.count=closeMill.children[0].count=mill.children[0].count=trunks.children[0].count=visible.length=0;
    const r=(close?66:coarse>0?26:30)+more;
    for(const o of mills)if(Math.abs(o.x-at)<r-o.z*.68) {
      const {x,y,z,s}=o;
      // The mill stands on the crest of a hill of cloud, with a long slope towards it and a lower range in front.
      const turn=rnd(x,6)<.5?-1:1;
      hill.put(x-turn*4.6*s,y+1.05,z+1.9*s,15*s,0,turn);
      hill.put(x+turn*1.1*s,y+.42,z+2.15*s,14.5*s,1,turn);
      hill.put(x+turn*3.4*s,y-1.05,z+2.4*s,17*s,3,-turn);
      o.fine=z>(coarse===2?-12.9:coarse?-14:-19);
      add(o.fine?closeMill:mill,x,y,z,s);visible.push(o);
    }
    for(const o of trees)if(Math.abs(o.x-at)<r&&!behindTower(o.x)){
      add(trunks,o.x,o.y,o.z,o.s);crown(back,o.x,o.y,o.z,o.s,.065,0,5);
    }
    flowers.plant(at,Math.min(r,80));W.spin(shared.uTime.value);back.done();hill.done();
  };
}
// Leave the gap between each pair of towers open as the town grows.
function behindTower(x) {
  for(let i=0;i<LINES.length;i++)if(x>X(TOWERS[i])-1.9&&x<X(LINES[i])+1.9)return true;
  return false;
}
function crown(batch,x,y,z,s,colour,a,n) {
  for(let i=0;i<n;i++) {
    const side=i?Math.cos(i*2.39)*1.45:0,h=i?3.48+.38*Math.cos(i*4.78+x*.53):4.38;
    batch.put(x+(side*Math.cos(a)-h*Math.sin(a))*s,y+(h*Math.cos(a)+side*Math.sin(a))*s,z+s*(1.78+.48*Math.sin(i*2.39)),s*(3.91+rnd(i+x)*.97),s*(3.08+rnd(i,3)),colour<0?6:2,Math.max(0,colour),a);
  }
}
function forest(scene,W) {
  const flowers=W.cloud.batch(scene,720),bough=many('bough',[],0,{max:100,wide:true,shadow:true}),stump=many('stump',[],0,{max:100,wide:true});
  // The far trees: small, pale in the haze, and nobody can cut them (farTree in the shared rules).
  const mist=new T.ShaderMaterial({name:'Young boughs',uniforms:W.cloud.uniforms,
    vertexShader:`
      varying float h;
      void main(){
        vec4 v=instanceMatrix*vec4(position,1.);
        h=v.y;gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 air;
      uniform float night,red;
      varying float h;
      void main(){
        vec3 mist=air*mix(1.,mix(.4,.68,red),night);
        gl_FragColor=vec4(mix(mix(vec3(.3,.15,.24),vec3(.11,.06,.14),night),mist,.9-.28*smoothstep(0.,1.4,h)),1.); // fades into the cloud at its foot
      }
    `});
  const young=many('far-bough',[],0,{max:100,wide:true,solid:mist});
  scene.add(bough,stump,young);
  const d=new T.Object3D(),standing=Array.from({length:160},()=>({})),falls=Array.from({length:10},()=>({t:5}));
  let count=0,centre=0,radius=1e4;
  const treeZ=k=>-4.1-k*.7;W.treeZ=(x,k)=>treeZ(k);
  function place(o,i,main,to) {
    const k=rnd(i,60);
    to.x=X(o.x);to.z=main?treeZ(k):-6.8-k*.66;to.y=main?-.17:-.27;
    to.s=main?.91+.15*rnd(i,61):.422+.171*rnd(i,61);
    to.colour=main?.045+.12*k:-1;to.cut=main&&o.cut;to.turn=k*6.28;
  }
  function draw(o,a=0,drop=0) {
    const {x,y,z,s,colour,cut,turn}=o;
    if(Math.abs(x-centre)>radius)return;
    const width=s*(cut?1:.82);
    d.position.set(x,y-drop,z);d.rotation.set(0,turn,a,'ZXY');d.scale.set(width,s,width);d.updateMatrix();
    const m=(cut?stump:colour<0?young:bough).children[0];m.setMatrixAt(m.count++,d.matrix);m.instanceMatrix.needsUpdate=true;
    if(!cut)crown(flowers,x,y-drop,z,s,colour,a,s<.8?4:PHONE?5:7);
  }
  W.stand=(x=centre,r=radius)=>{
    centre=x;radius=r;
    young.children[0].count=bough.children[0].count=stump.children[0].count=flowers.mesh.count=0;
    for(let i=0;i<count;i++)draw(standing[i]);
    for(const o of falls)if(o.t<3.8)draw(o,-o.side*1.47*clamp01(o.t/1.1)**3,Math.max(0,o.t-1.65)*1.85);
    flowers.done();
  };
  W.trees=(list,hidden)=>{
    count=0;
    for(let i=0;i<list.length;i++){
      const o=list[i];if(hidden(o.x))continue;
      place(o,i,!farTree(o),standing[count++]);
    }
    W.stand();
  };
  W.clearFalls=()=>{for(const f of falls)f.t=5;W.stand();};
  W.fell=(o,i,side)=>{
    for(let j=0;j<count;j++)if(standing[j].x===X(o.x)){
      for(const f of falls)if(f.t>=3.8){
        Object.assign(f,standing[j]);
        f.cut=false;f.t=0;f.side=side;
        return;
      }
    }
  };
  W.falls=dt=>{let dirty=false;for(const f of falls)if(f.t<3.8){f.t+=dt;dirty=true;}if(dirty)W.stand();};
}
export function makeWorld(scene,sky) {
  for(const n of ['farm','crop','camp','well','fence','bench','signpost','rubble','planter-a','planter-b','cart','crate','barrel'])for(const g of M[n].solid){
    const c=g.attributes.color;
    for(let i=0;i<c.count;i++){
      const a=c.getX(i),b=c.getY(i),d=c.getZ(i),l=.3*a+.6*b+.1*d;
      c.setXYZ(i,.74*a+.32*l,.71*b+.25*l,.71*d+.32*l);
    }
  }
  const W={cloud:clouds(sky)};scene.add(sky.mesh);
  streams(scene,W);banks(scene,W,LAND);landscape(scene,W);forest(scene,W);
  W.thick=W.graze=()=>{};
  W.motes={material:{uniforms:{high:{value:720}}}};
  W.grass={geometry:{}};
  grass?.plant(W,scene);
  W.water={material:{uniforms:Object.fromEntries(['deep','shallow','glint','fogColor'].map(k=>[k,{value:new T.Color()}]))},getRenderTarget:()=>target};
  const target={setSize(){}};
  W.farMats=[];W.far=new T.Group();W.marks=[];
  olympus(scene,W);
  W.castle=new T.Group();W.castle.userData={haze:{value:new T.Color()},hazeAmount:{value:0},first:{value:0},relod(){}};
  const canal=W.canal=createLiquid(T,{preset:'stars',x:(LAND.from+LAND.to)/2,length:LAND.to-LAND.from,farZ:CANAL.from,nearZ:CANAL.to,y:CANAL.water,own:false,most:[960,640]});
  canal.uniforms.starlight.value=starlight;canal.uniforms.style.value.set(.62,.42,.5,-1);canal.mesh.renderOrder=1;canal.mesh.layers.set(1);scene.add(canal.mesh);
  W.wet=dt=>canal.update(dt);
  return W;
}
