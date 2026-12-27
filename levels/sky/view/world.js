// The road through the banks, from the rising gate to the sleeping giant.
import * as T from 'three';
import {createLiquid} from '../water/canal-water.js';
import {X,Y,rnd,clamp01,smooth} from './kit.js';
import {shared,PHONE} from './mat.js';
import {M,many,still} from './models.js';
import {streams} from './land-light.js';
import {meadow,drift} from './land-life.js';
import {clouds} from './land-cloud.js';
import {HILLS,uHills} from './hills.js';

export const LAND={from:-138,to:340,water:-.72,cast:4.9}, NATURE=[];
export const CANAL={from:2.38,to:9.6,water:-.32,bed:-1.7};
export function groundAt(x,z) {
  const bed=smooth(2.27,2.52,z)*smooth(10,9.6,z);
  return -1.7*bed+(1-bed)*(smooth(-3,-10,z)*(.6+.58*Math.sin(x*.43+z))-.19*smooth(1.33,2.3,z));
}
export function ledge(l) {
  const g=still('ledge-'+l.art);
  g.position.y=Y(l.y);
  return g;
}
function road(scene,W) {
  // Rounded stones show through the trodden cloud individually, without a continuous lit edge.
  const mat=new T.ShaderMaterial({name:'Town stones',uniforms:{
    uSpread:shared.uSpread,uStage:shared.uStage,uFrom:shared.uFrom,uTownL:shared.uTownL,uTownR:shared.uTownR,
    night:W.cloud.uniforms.night,red:W.cloud.uniforms.red,uHills},
    vertexShader:`
      ${HILLS}
      varying vec2 lane;
      void main(){
        lane=position.xz;
        vec3 p=position;p.y+=hillY(p.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 lane;
      uniform float uTownL,uTownR,uSpread,uStage,uFrom,night,red;
      void main(){
        float stage=abs(lane.x)<uSpread?uStage:uFrom;
        if(lane.x<=uTownL||lane.x>=uTownR||stage<.5)discard;
        vec2 p=lane*vec2(.88,1.52);
        p.x+=.5*mod(floor(p.y),2.);
        float k=fract(sin(dot(floor(p),vec2(54.7,117.2)))*3128.7);
        vec2 d=abs(fract(p)-.5);
        float edge=length(max(d-vec2(.29,.22),0.));
        if(edge>.12+.07*k||k<.19)discard;
        vec3 c=mix(vec3(.734,.569,.49),mix(vec3(.2,.2,.3),vec3(.271,.155,.207),red),night);
        gl_FragColor=vec4(c*(.93+.19*k-.09*smoothstep(.08,.14,edge)),1.);
      }`});
  const zs=[-.85,.85],pos=[],idx=[],n=zs.length;
  for(let i=0;i<=(LAND.to-LAND.from)*4;i++) {
    const x=LAND.from+i*.25;
    for(let j=0;j<n;j++){
      const z=zs[j],a=i*n+j;
      pos.push(x,groundAt(x,z),z);
      if(i&&j)idx.push(a-n-1,a-n,a,a-n-1,a,a-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const g=W.ground=new T.Mesh(geo,mat);
  g.layers.set(1);g.frustumCulled=false;scene.add(g);
  W.lay=(x,r)=>{r=Math.min(r,66);const a=Math.max(0,Math.floor((x-LAND.from-r)*4));geo.setDrawRange(a*(n-1)*6,Math.ceil(r*8+2)*(n-1)*6);};
}
function landscape(scene,W) {
  const flowers=W.flowers=meadow(scene),{batch}=W.cloud, back=batch(scene,960),front=batch(scene,1200,12),isles=batch(scene,72);
  for(const l of RUINS) {
    const x=X(l.x+l.w/2),y=Y(l.y),w=X(l.w);
    // The stone sets the exact top. A lower belly and overlapping curls turn up to meet it.
    isles.put(x,y-.47,-.06,w*1.29,2.25);
    isles.put(x-.16,y-.77,.28,w*.97,2.39);
    for(let i=-3;i<=3;i++){
      const end=Math.abs(i)/3;
      isles.put(x+i*w*.14,y-.22-.076*end+.048*Math.cos(i*3+l.art),.76+.03*i,w*(.52-.21*end),1.21+.28*rnd(l.x,i));
    }
  }
  isles.done();
  const mills=[],trees=[];
  for(let x=-78;x<235;x+=9+rnd(x)*16){
    const z=-19-rnd(x,2)*30;
    if(Math.abs(x)>5&&x<167) mills.push({x,y:.45+rnd(x,3)*2.1,z,s:.68+rnd(x,5)*.5});
  }
  for(const x of [-21,34,44,70,83,121,170,184,199,213,228])
    mills.push({x,y:1+rnd(x)*1.5,z:-11-rnd(x,2)*4,s:(x>169?1.22:.97)+rnd(x,3)*.44});
  for(const x of [-35,-15,6.6,32,55,78,88,116,124,187,209,221])
    trees.push({x,y:1.26*rnd(x),z:-9-rnd(x,5)*6,s:1.06+.41*rnd(x,7)});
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
    front.mesh.count=back.mesh.count=closeMill.children[0].count=mill.children[0].count=trunks.children[0].count=visible.length=0;
    const r=(close?66:coarse>0?26:30)+more;
    for(let i=Math.floor((at-r-18)/2);i<=(at+r+18)/2;i++){
      const x=i*2,b=rnd(i,1);
      if(!(i%3))back.put(x,.4+Math.cos(i)*.8,-11-b*6,16+6*b,5+5*rnd(i,3));
      back.put(x,-.005+b*.26,-3.9-rnd(i,6)*1.9,6+rnd(i,7)*4,2+1.6*b);
      back.put(x,-1.7,-2.81-.14*b,10,5.2);
      if(i%2)back.put(x,-.54,2.65+.65*b,3.47+b*1.6,.81+b*.53);
      if(!(i%2)){
        back.put(x,-.54,9.55+b*.13,7.8,2+b);
        back.put(x,-.33,11.3+b*.28,9,2.4+1.6*b);
        back.put(x,-.62,13+b*.32,11,3.8+b);
        back.put(x,-1,16+b*.1,12,4.6+b);
      }
    }
    // Broad folds overlap across the lane, with a lower shelf in front of the shop.
    for(let i=Math.floor((at-r-10)/3.2);i<=(at+r+10)/3.2;i++){
      const x=i*3.2,b=rnd(i,1),shop=1-smooth(4,7,Math.abs(x-X(LEVEL.merchant)));
      const town=inside&&inside(x);
      front.put(x+.61,(town?-.45:-.19)+b*.24,-1.3-rnd(i,5),7.6+3*b,2.17+rnd(i,4),1,.71);
      front.put(x,-.32+rnd(i,2)*.13-.25*shop,-.29+.06*b,7.77+b*1.7,1.81+rnd(i,3)*.51,1,1);
      front.put(x+.41,-1.04,.39+.1*b,9.3,2.96,1,.59);
      front.put(x+b,-.184+.05*Math.sin(2*x)-.1*shop,.69+.02*b,6.52+1.83*b,1.03+rnd(i,4)*.26,1,1);
      front.put(x+.4,-.342+.14*b-.1*shop,1.27+.32*b,6.74+1.8*rnd(i,8),1.54+.34*b,1,.34);
      front.put(x,-.318+.168*Math.sin(x*1.52),2.15+.34*b+i*.0001,6.72+rnd(i,3)*1.6,2.29+.79*b,1,.035);
    }
    for(let i=-13;i<=23;i++) {
      const x=i*19;
      if(Math.abs(x-at)>130+more)continue;
      back.put(x,-4,-74+rnd(i)*9,55,27+16*rnd(i,3));
      back.put(x-5,-2,-44+5*rnd(i,8),39,19+14*rnd(i,2));
      back.put(x+3,-1,-24+3*rnd(i,6),33,12+12*rnd(i,5));
    }
    for(const o of mills)if(Math.abs(o.x-at)<r-o.z*.68) {
      const {x,y,z,s}=o;
      back.put(x,y-1.39,z+1.97*s,11*s,5.23);
      back.put(x-1,y-.46,z+2.35*s,7.23*s,3.52);
      back.put(x,y-.23,z+2.43*s,6.12*s,2.24*s);
      back.put(x+1.4*s,y-.48,z+2.12*s,5.31*s,2.77);
      if((coarse===2&&z<-31)||x>86&&x<118)continue;
      o.fine=z>(coarse===2?-12.9:coarse?-14:-19);
      add(o.fine?closeMill:mill,x,y,z,s);visible.push(o);
    }
    for(const o of trees)if(Math.abs(o.x-at)<r&&!behindTower(o.x)){
      add(trunks,o.x,o.y,o.z,o.s);crown(back,o.x,o.y,o.z,o.s,rnd(o.x,7)>.87?.71:.09,0,5);
    }
    flowers.plant(at,Math.min(r,80));W.spin(shared.uTime.value);front.done();back.done();
  };
}
// Leave the gap between each pair of towers open as the town grows.
function behindTower(x) {
  for(let i=0;i<LINES.length;i++)if(x>X(TOWERS[i])-1.9&&x<X(LINES[i])+1.9)return true;
  return false;
}
function crown(batch,x,y,z,s,colour,a,n) {
  for(let i=0;i<n;i++) {
    const side=i?Math.cos(i*2.39)*1.42:0,h=i?3.39+.42*Math.cos(i*4.78+x*.53):4.14;
    batch.put(x+(side*Math.cos(a)-h*Math.sin(a))*s,y+(h*Math.cos(a)+side*Math.sin(a))*s,z+s*(1.78+.48*Math.sin(i*2.39)),s*(3.91+rnd(i+x)*.97),s*(2.86+rnd(i,3)),2,colour,a);
  }
}
function forest(scene,W) {
  const flowers=W.cloud.batch(scene,720),bough=many('bough',[],0,{max:100,wide:true,shadow:true}),stump=many('stump',[],0,{max:100,wide:true});
  scene.add(bough,stump);
  const d=new T.Object3D(),standing=Array.from({length:160},()=>({})),falls=Array.from({length:10},()=>({t:5}));
  let count=0,centre=0,radius=1e4;
  function place(o,i,inn,cut,to) {
    const k=rnd(i,60);
    to.x=X(o.x);to.z=inn?-12.6-k*3:-3.55-k*3.1;to.y=inn?-1.35:groundAt(to.x,to.z)-.07;const wood=to.x>79&&to.x<121, tall=rnd(i,61);
    to.s=inn?.97:wood?.62+tall**1.4*.74:.54+tall**3*.62;
    if(!inn&&!wood&&to.x>125&&to.x<204)to.s*=.86;
    to.colour=o.kind==='tree-teal'&&i%2?.74:.035+.15*k;to.cut=cut;to.turn=k*6.28;
  }
  function draw(o,a=0,drop=0) {
    const {x,y,z,s,colour,cut,turn}=o;
    if(Math.abs(x-centre)>radius)return;
    d.position.set(x,y-drop,z);d.rotation.set(0,turn,a,'ZXY');d.scale.setScalar(s);d.updateMatrix();
    const m=(cut?stump:bough).children[0];m.setMatrixAt(m.count++,d.matrix);m.instanceMatrix.needsUpdate=true;
    if(!cut)crown(flowers,x,y-drop,z,s,colour,a,s<.8?4:PHONE?5:7);
  }
  W.stand=(x=centre,r=radius)=>{
    centre=x;radius=r;
    bough.children[0].count=stump.children[0].count=flowers.mesh.count=0;
    for(let i=0;i<count;i++)draw(standing[i]);
    for(const o of falls)if(o.t<3.8)draw(o,-o.side*1.47*clamp01(o.t/1.1)**3,Math.max(0,o.t-1.65)*1.85);
    flowers.done();
  };
  W.trees=(list,hidden)=>{
    count=0;
    for(let i=0;i<list.length;i++){
      const o=list[i],inn=hidden(o.x);if(inn&&(o.cut||i%3||behindTower(X(o.x))))continue;
      place(o,i,inn,o.cut,standing[count++]);
    }
    W.stand();
  };
  W.clearFalls=()=>{for(const f of falls)f.t=5;W.stand();};
  W.fell=(o,i,side)=>{for(const f of falls)if(f.t>=3.8){place(o,i,false,false,f);f.t=0;f.side=side;break;}};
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
  drift(scene);streams(scene,W.cloud);road(scene,W);landscape(scene,W);forest(scene,W);
  W.thick=W.graze=()=>{};
  W.motes={material:{uniforms:{high:{value:720}}}};
  W.grass={geometry:{}};
  W.water={material:{uniforms:Object.fromEntries(['deep','shallow','glint','fogColor'].map(k=>[k,{value:new T.Color()}]))},getRenderTarget:()=>target};
  const target={setSize(){}};
  W.farMats=[];W.far=new T.Group();W.marks=[];
  W.castle=new T.Group();W.castle.userData={haze:{value:new T.Color()},hazeAmount:{value:0},first:{value:0},relod(){}};
  const canal=W.canal=createLiquid(T,{preset:'silver',x:(LAND.from+LAND.to)/2,length:LAND.to-LAND.from,farZ:CANAL.from,nearZ:CANAL.to,y:CANAL.water,own:false,most:[960,640]});
  canal.uniforms.style.value.set(1.05,.73,.77,0);canal.mesh.renderOrder=1;canal.mesh.layers.set(1);scene.add(canal.mesh);
  let drop=0,index=0;
  W.wet=(dt,x)=>{canal.update(dt);if((drop-=dt)<0){drop=.86+rnd(++index);canal.ripple(x+(rnd(index,5)-.5)*24,3.4+rnd(index,4)*5,.35);}};
  return W;
}
