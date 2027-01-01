// The Sleeping Hills. The roots, palette and cloud profile belong to this floor.
import * as T from 'three';
import {shared,PHONE, letGo, spare,painting} from './mat.js';
import {uHills,HILLS,hillY} from './hills.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

const look = {
  height:[1,.94,1], density:[1,.95,1],
  tint:['#fff9ef','#fff9ef','#fff9ef'], shade:[.54,.56,.54],
  depth:[.97,1,.87,.96], fill:[1,1,1,1],
  size:[1.12,1.12,1.22,1.15,1.31,.9], width:[1.13,1.06,1.61,1.49,1.22,.84],
  flowers:.159, heads:.08, accents:.46, weights:[2,2,1.4,1.5],
  group:.78, drift:4.15, ribbon:1.55, clump:.89,
  wind:[.18,.69,16,.96], rim:.115, glow:1.21, touch:.49, flight:[.52,1,1.13],
  moon:'#b5dce1', hollow:'#8dafae',
};
const crossing = [[31,54],[64,84],[158,187]];
const margin = x => Math.max(...crossing.map(([a,b])=>Math.min(x-a,b-x)));
const trackWidth=56, cells=4;
let atlas;
export async function loadGrass(){
  atlas=await painting('tex/grass.webp');
  if(!atlas)return false;
  if(PHONE)atlas=phoneAtlas(atlas.image);
  atlas.colorSpace=T.SRGBColorSpace;
  return true;
}

// Colour follows a separate drift from height. A bent row can carry one colour for metres.
function fieldNoise(x,z,seed){
  const i=Math.floor(x), j=Math.floor(z);
  const a=smooth(0,1,x-i), b=smooth(0,1,z-j);
  const row=k=>lerp(rnd(i,k+seed),rnd(i+1,k+seed),a);
  return lerp(row(j),row(j+1),b);
}
function colour(x,z,r){
  const l=look, f=x/l.drift, g=(z+.47*Math.sin(x*.49)+.23*Math.sin(x*.89+z*.5))*l.ribbon/l.drift;
  let u=r;
  if(r<l.group){
    const i=Math.floor(f+.25*Math.sin(g)), j=Math.floor(g+.21*Math.sin(f*3));
    u=rnd(i,100+j);
  }else u=(r-l.group)/(1-l.group);
  u*=l.weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<3;i++)if((u-=l.weights[i])<0)return i;
  return 3;
}

// Read the actual fleece vertices. The general groundAt has no ripples and
// misses the long slope behind the windmills. Split each quad on its own diagonal.
function fleece(g){
  const pos=g.attributes.position;
  let n=1;
  while(pos.getX(n)===pos.getX(0))n++;
  const step=pos.getX(n)-pos.getX(0);
  const rate=Math.round(1/step);
  return (x,z)=>{
    const col=(x-pos.getX(0))*rate, i=Math.floor(col);
    let j=0;
    while(j<n-2&&pos.getZ(j+1)<z)j++;
    const u=col-i,v=(z-pos.getZ(j))/(pos.getZ(j+1)-pos.getZ(j));
    const a=i*n+j;
    return pos.getY(a)*(1-Math.max(u,v))+pos.getY(a+n+1)*Math.min(u,v)
      +pos.getY(u>v?a+n:a+1)*Math.abs(u-v);
  };
}
function opening(x){
  return Math.min(Math.abs(x-LEVEL.merchant/20)-1.95,Math.abs(x-CAMP/20)-5,
    Math.abs(x-CHESTS[0].x/20)-.69,Math.abs(x-LINES[1]/20)-1.64);
}
// PHONE: begin
export const PHONE_GRASS = true;

// Average colour with coverage, then bleed one texel for the linear filter.
// Canvas works premultiplied and gives straight colour back on readout.
function phoneAtlas(image){
  const c=document.createElement('canvas');
  c.width=c.height=1024;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(1,0,0,-1,0,1024);
  ctx.drawImage(image,0,0,1024,1024);
  ctx.resetTransform();
  // Give the painted golden hearts room to survive the smallest screen.
  const hearts=[[107,63],[99,72],[125,71],[107,72],[144,66],[126,66],[149,69],[117,70]];
  hearts.forEach(([u,v],i)=>{
    const x=i%4*256+u,y=(i<4?768:512)-v;
    ctx.drawImage(c,x-10,y-10,20,20,x-17,y-17,34,34);
  });
  ctx.globalCompositeOperation='copy';
  const levels=[];
  for(let n=1024;n>=1;n/=2){
    if(n<1024)ctx.drawImage(c,0,0,n*2,n*2,0,0,n,n);
    const data=new Uint8Array(ctx.getImageData(0,0,n,n).data.buffer);
    for(let i=0;i<data.length;i+=4){
      if(data[i+3])continue;
      let j=i;
      if(data[i+7])j+=4;
      else if(data[i-1])j-=4;
      else if(data[i+n*4+3])j+=n*4;
      else if(data[i-n*4+3])j-=n*4;
      else continue;
      data[i]=data[j]; data[i+1]=data[j+1]; data[i+2]=data[j+2];
    }
    levels.push({data,width:n,height:n});
  }
  spare(c,image);
  const t=new T.DataTexture(levels[0].data,1024,1024);
  t.mipmaps=levels;
  t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.needsUpdate=true;
  return letGo(t);
}

// The original batch puts daylight flowers first. Compact both parts when
// the view moves, leaving the floating ledges and the other hills alone.
export function phoneMeadow(scene,night,meadow){
  const group=new T.Group(), hours={value:1};
  const old=meadow(group,hours), [mesh]=group.children;
  scene.add(mesh);
  mesh.material.uniforms.night=night;
  let day=0,total=0;
  const show=()=>{mesh.count=night.value>.02?total:day;};
  return {
    plant(x,r){
      hours.value=1;
      old.plant(x,r);
      const n=mesh.count;
      hours.value=0;
      old.pass();
      const first=mesh.count, a=mesh.instanceMatrix.array;
      total=day=0;
      for(let i=0;i<n;i++){
        const j=16*i;
        if(a[j+13]<2&&margin(a[j+12])>=0)continue;
        if(total<i)a.copyWithin(total*16,j,j+16);
        if(i<first)day++;
        total++;
      }
      show();
    },
    pass(){old.pass();show();}
  };
}

function phoneRoots(place,groundAt,add){
  const [a,b]=crossing[place],l=look;
  let seed=place*100000;
  // Scatter across the slope. The same curved gaps cut through every depth.
  function scatter(z0,z1,rate){
    const count=Math.ceil((b-a)*(z1-z0)*rate*l.density[place]);
    for(let i=0;i<count;i++){
      const n=++seed,k=rnd(n,3),x=a+(i+rnd(n,1))*(b-a)/count;
      const z=lerp(z0,z1,rnd(n,2)), shoulder=smooth(.46,1.95,Math.abs(z));
      const edge=margin(x)+.65*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const gap=opening(x)+.27*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8;
      const drift=fieldNoise(x*.34,z*.53,12);
      const bend=x+.49*z+.34*Math.sin(2.07*z+x*.76)+.42*Math.sin(x*1.1);
      const tuft=smooth(-.86,.22,Math.sin(1.68*bend)+.17*drift+.28*shoulder);
      const keep=Math.min(smooth(-.52,2.77,edge),smooth(-.25-.38*shoulder,1.87,gap))*tuft;
      if(keep<.1||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const far=smooth(4.5,7.6,-z), bank=smooth(1.35,2.22,z);
      const cluster=(chance+.049)*(2.14-.97*smooth(-1.3,.5,z)-.57*far);
      // Leave single stars on the lip, clear of the folds in the mist.
      const bloom=rnd(n,5)<Math.min(.52,cluster+.12*bank)*smooth(.16,.77,keep);
      if(!bloom&&rnd(n,14)<smooth(1.23,2.04,z))continue;
      const accent=bloom&&z< -2.35&&rnd(n,7)<l.accents;
      const kind=bloom?(accent?3:2):bank>rnd(n,8)?4:rnd(n,9)<l.heads?1:0;
      const tile=bloom?(accent?8:4)+colour(x,z,rnd(n,10)):
        kind===4?12+Math.floor(k*2):kind===1?3:Math.floor(rnd(n,11)*3);
      const thick=fieldNoise(x*.51,z*.61,48);
      const growth=(.57+.45*thick+.39*rnd(n,13))*(.36+.64*keep)*(.79+.21*drift);
      const road=smooth(-1.12,.52,z);
      const height=[.96,1.02,1.38,1.59,.61][kind]*l.size[kind]*l.height[place];
      const low=(.58+.3*k+.14*Math.max(0,z))*(bloom?1.15:1)*(1-.32*bank);
      const h=lerp(height,low,road)*growth*(1-.28*far);
      const width=[1.05,1.04,.94,1.07,.77][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+.27*far);
      if(h<.27+.12*bank)continue;
      const w=Math.min(width,h*(bloom?1.03:1.15));
      add(x,z,h,k,w,tile,groundAt(x,z)-.055);
    }
  }
  scatter(-7.35,-4,1.36);
  scatter(-4,-1.34,2.48);
  scatter(-1.34,1.28,3.8);
  scatter(1.28,2.23,5.3);
}

// Keep the tree clearings in the light sheet so saved woods need no new geometry.
function phoneLight(W,scene){
  const trunks=Array.from({length:20},()=>new T.Vector2(-99,0));
  const trees=W.trees;
  W.trees=(list,hidden)=>{
    trees(list,hidden);
    let count=0;
    list.forEach((o,i)=>{
      const x=o.x/20;
      if(margin(x)>-3&&!hidden(o.x)&&!farTree(o))
        trunks[count++]?.set(x,W.treeZ(o.x,rnd(i,60)));
    });
    for(let i=count;i<trunks.length;i++)trunks[i].set(-99,0);
  };
  return bladeSheet({scene,uniforms:{...shared,uHills,trunks:{value:trunks}},faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:HILLS+'uniform vec2 trunks[20];',body:`
      hue=vec3(1.);
      at=vec3(spot.x,.68*spot.z+hillY(spot.x)*(1.-smoothstep(.22,2.38,abs(spot.y))),spot.y);
      held=1.;
      for(int i=0;i<20;i++){
        vec2 t=trunks[i];
        if(t.x<0.)break;
        float dx=abs(t.x-spot.x);
        if(dx>2.2)continue;
        float d=length(vec2(dx*.91,(t.y+.77-spot.y)*.46));
        float road=.4+.6*smoothstep(.47,1.51,dx);
        held=min(held,min(smoothstep(.98,1.95,d),mix(1.,road,smoothstep(t.y-.25,t.y+1.,spot.y)*(1.-smoothstep(-.4,1.1,spot.y)))));
      }`});
}

function plantPhone(W,scene,groundAt){
  const sheet=phoneLight(W,scene), harvest={value:0};
  const company=Array.from({length:8},()=>new T.Vector2(-99,0));
  const vary='varying vec2 tex; varying vec3 light_,sky,bounce,glow; varying float edge;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,uHills,company:{value:company},garden:{value:atlas},
      red:W.cloud.uniforms.red,moonTint:{value:new T.Color(look.moon)},
      tints:{value:look.tint.map(c=>new T.Color(c))},shades:{value:new T.Vector3(...look.shade)}},
    userData:{blades:true},blending:T.NoBlending,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL} ${HILLS}
      attribute vec4 spot;
      attribute vec3 card;
      uniform vec2 company[8];
      uniform float uTime,uWind,uNight,harvest,red;
      uniform vec3 uPlayer,uSunCol,uSunDir,tints[3],shades,moonTint;
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float w=card.x,tile=card.y,y=position.y;
        vec4 sun=bladeOf();
        float wild=smoothstep(-.45,.64,x-harvest-k*.5)*sun.a;
        if(wild<.085){gl_Position=vec4(2.,2.,2.,1.);return;}
        float across=position.x*w*(.26+.74*wild);
        float lift=abs(z)<2.38?hillY(x+across*(1.-y))*(1.-smoothstep(.22,2.38,abs(z))):0.;
        h*=wild*(1.-.44*smoothstep(.04,1.34,lift));
        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.44};
        float wave=sin(phase+.78*sin(z*.56+x*.135-uTime*.19));
        wave*=(.45+.55*smoothstep(.35,1.22,h))*(1.-.79*smoothstep(1.,9.,-z));
        float lean=.08+(k-.5)*.39+wave*uWind*${look.wind[0]*1.52};
        vec2 d=spot.xy-uPlayer.xz;
        float angle=(x-cameraPosition.x)/max(4.,cameraPosition.z-z);
        float ray=x+angle*z+.19*lean;
        float space=(1.-smoothstep(.25,1.13,uPlayer.y-lift))*(1.-smoothstep(.58,1.72,abs(ray-uPlayer.x-angle*uPlayer.z)));
        // A few sightlines keep passing figures readable without a trail map.
        float nearest=9.;
        for(int i=0;i<8;i++){
          vec2 at=company[i];
          if(at.x<0.)break;
          nearest=min(nearest,abs(ray-at.x-angle*at.y));
        }
        float room=max(space,.92*(1.-smoothstep(.52,1.48,nearest)));
        // Keep an upright fringe in front of the opening, below the boots.
        float lip=smoothstep(.72,1.8,z);
        float fold=room*(1.-smoothstep(2.4,8.8,-z))*(1.-.43*lip);
        float bend=lean*(1.-.7*fold)+.48*space*clamp(1.7*d.x,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        float rise=h*(1.-.72*fold-.16*bend*bend);
        across*=1.-.61*fold;
        vec3 p=vec3(x+across+mix(.55,1.,wild)*y*(.35+.65*y)*bend*min(1.35,h),
          card.z+position.z+lift+y*rise,z);
        // Give the tips the depth of the far shoulder along the same ray.
        // Leave the roots in the fleece, in front of passing feet.
        if(z> -1.8){
          float clear=lift+.069+.034*z+.018*k;
          float push=min((z+1.81)/max(4.,cameraPosition.z-z),max(0.,p.y-clear)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        bool star=tile>=4.&&tile<12.;
        float v=star?mix(y,.19+.81*y,smoothstep(-1.,1.,z)):y;
        // Taper the bases where low fans meet the near cloud.
        edge=(1.-y)*smoothstep(-.4,1.69,z)*(1.-.43*lip);
        tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),v-.5)*.953125)*.25;
        int place=x<59.?0:x<120.?1:2;
        float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
        light_=mix(sun.rgb,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool*mix(shades[place],1.15,y);
        light_+=uSunCol*${look.rim*.78}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        light_*=1.-.68*uNight;
        sky=moonTint*(.64+.55*y)*uNight;
        bounce=vec3(.055,.078,.099)*uNight+vec3(.09,.112,.166)*smoothstep(3.1,8.5,-z)*(1.-.76*uNight);
        vec3 rose=mix(vec3(1.),vec3(1.39,.7,.64),red*uNight);
        sky*=rose;
        bounce*=rose;
        // The open cloud returns cool light to the lower leaves.
        float day=(1.-uNight)*(star?1.-smoothstep(.35,.76,y):1.);
        light_*=1.+vec3(0.,.13,.19)*day;
        bounce+=vec3(.054,.092,.116)*day*(.68+.54*smoothstep(-2.,1.7,z));
        bounce+=vec3(.25,.28,.33)*room*(1.-.71*uNight)*(1.-.57*lip);
        bounce+=vec3(.057,.061,.092)*lip*(1.-y);
        glow=vec3(0.);
        if(star){
          float drift=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
          float lamp=(.69+.31*smoothstep(.24,.83,drift))*${look.glow};
          glow=mix(vec3(.28,.22,.13),vec3(1.,.68,.34)*lamp,uNight)*smoothstep(.35,.68,y)*(1.-.92*room);
        }
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,.12);
        if(ink.a<.38+.96*edge*edge)discard;
        float grey=dot(ink.rgb,vec3(.27,.58,.15));
        vec3 c=mix(ink.rgb,vec3(grey),.08)*light_+sky*(.074+.72*grey)+bounce;
        gl_FragColor=vec4(c+glow*ink.rgb*smoothstep(.48,.81,ink.r),1.);
      }`
  });

  // One indexed mesh, tapered to each painting. Fit the foot to the cloud.
  const rows=[],spots=[],roots=[],cards=[],points=[],indices=[],cuts=[];
  for(let i=0;i<crossing.length;i++)phoneRoots(i,groundAt,(...row)=>rows.push(row));
  rows.sort((a,b)=>Math.floor(a[0])-Math.floor(b[0])||b[1]-a[1]);
  for(const [x,z,h,k,w,tile,foot] of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    const i=points.length/3, star=tile>=4&&tile<12;
    spots.push(x,z,h,k);
    const shape=star?[[0,.44],[.49,.29],[1,.36]]:[[0,.18],[.39,.5],[1,.24]];
    for(const [y,r] of shape)for(const side of [-1,1]){
      const slope=groundAt(x+side*r*w,z)-foot-.055;
      points.push(side*r,y,(1-y)*slope);
      roots.push(x,z,h,k);
      cards.push(w,tile,foot);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5);
  }
  cuts.push(indices.length);
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('card',new T.Float32BufferAttribute(cards,3));
  g.setAttribute('spot',new T.Float32BufferAttribute(roots,4));
  g.userData.corners=6;
  g.instanceCount=rows.length;
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false;
  mesh.layers.set(1);
  mesh.renderOrder=2;
  mesh.userData.span3=[-7.35,2.28];
  sheet.part(mesh,spots);
  scene.add(mesh);

  const at=x=>cuts[Math.max(0,Math.min(cuts.length-1,Math.floor(x)))];
  W.graze=(x,near=99)=>{
    const start=at(Math.max(x-near-3,harvest.value-1)),end=at(x+near+4);
    mesh.visible=end>start;
    g.setDrawRange(start,Math.max(0,end-start));
  };
  W.tracks=(dt,actors)=>{
    airflow(dt,margin,x=>GROUND_Y-hillY(x/20)*20);
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>Math.abs(w.x-edge*20)<.01);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
    if(!mesh.visible)return;
    let n=0;
    for(const a of actors.values()){
      const {x,y,z}=a.root.position;
      if(x<harvest.value-1||margin(x)<-2||y>hillY(x)+.82||!a.root.visible)continue;
      company[n++].set(x,z);
      if(n===company.length)break;
    }
    if(n<company.length)company[n].set(-99,0);
  };
}
// PHONE: end

function roots(place,groundAt,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed, x=lerp(a-pad,b+pad,rnd(n,1)), z=lerp(z0,z1,rnd(n,2));
      const y=groundAt(x,z);
      const back=zone===0, fringe=zone===3, k=rnd(n,3);
      const far=smooth(4.5,9.3,-z);
      const shoulder=smooth(.46,1.95,Math.abs(z));
      const end=Math.min(x-a,b-x)+.65*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const edge=smooth(-.62-pad*shoulder,3.2,end);
      const gap=smooth(-.25-.38*shoulder,1.87,opening(x)+.27*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8);
      const drift=fieldNoise(x*.34,z*.53,12);
      // White fleece channels wind between groups, crossing the road at an angle.
      const bend=x+.49*z+.34*Math.sin(2.07*z+x*.76)+.42*Math.sin(x*1.1);
      const tuft=smooth(-.86,.22,Math.sin(1.68*bend)+.17*drift+.28*shoulder);
      const keep=Math.min(edge,gap)*(1-far*.74)*(.72+.28*smooth(.12,.6,drift))*tuft;
      if(keep<.09||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12+Math.floor(rnd(n,9)*2):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      const h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.74+.29*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.12+.88*keep**.96);
      // A few stars lean out of the near fold. Keep their shape when they face the camera.
      if(zone===2&&keep>.62&&rnd(n,31)<.128)
        add(x,z,1.03*keep,k,1.23,4+colour(x,z,rnd(n,10)),y-.067);
      else add(x,z,h,k,w*(.48+.52*keep),tile,y-.061);
    }
  }
  strip(-9.2,-4,2.4,0,4);
  strip(-4,-1.34,4.35,0,3.7);
  strip(-1.34,1.28,5.75,1,.55);
  strip(1.28,1.88,4.7,2,1.85);
  strip(1.56,2.27,5.6,3,2.45);
  for(const end of [a,b])for(let i=0;i<38;i++){
    const n=++seed,k=rnd(n,4),t=rnd(n,2);
    const x=end+(end===a?-1:1)*(3.1*t-1.7), z=(i%2?1:-1)*(.87+1.01*rnd(n,3)+.25*t);
    if(opening(x)<.1||x<30||x>188)continue;
    const bloom=i%4===0;
    add(x,z,(.26+.32*k)*(1-.32*t)*l.height[place],k,bloom?.31:.44,
      bloom?4+colour(x,z,rnd(n,6)):12+(i%2),groundAt(x,z)-.045);
  }
}

// Light once per clump, including the sun, shadows and lamps.
function leaves(scene,u){
  // The shadow of a moving figure must reach adjoining patches in the same frame.
  const sheet=bladeSheet({scene,uniforms:{...shared,uHills,uLightTick:shared.uTime},faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:HILLS+'uniform float uLightTick;',body:
      'hue=vec3(1.);held=1.;at=vec3(spot.x,.68*spot.z+hillY(spot.x)*(1.-smoothstep(.22,2.38,abs(spot.y))),spot.y);'});
  // A second pass at the same instant should see the same shadows. The
  // portal is a different view, even when it borrows the main camera.
  const paint=sheet.paint;
  let previous=null, time=-1, at=Infinity;
  sheet.paint=(renderer,camera)=>{
    if(previous===camera && time===shared.uTime.value && at===shared.uCam.value && shared.uWind.value)return;
    previous=camera; time=shared.uTime.value; at=shared.uCam.value;
    paint(renderer,camera);
  };
  const m=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,alphaToCoverage:true,userData:{blades:true}});
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon, poolLight, petals; varying vec3 rimLight; varying vec2 crown;';
  m.customProgramCacheKey=()=>'skyGrass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      ${HILLS}
      attribute vec2 foot;
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst;
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      if(cut>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(card.w<.085){gl_Position=vec4(2.,2.,2.,1.);return;}
      h*=1.-cut;
      float swell=hillY(x)*(1.-smoothstep(.22,2.38,abs(z)));
      float crest=smoothstep(.04,1.34,swell);
      float slope=crest>0.?hillY(x-.21)-hillY(x+.21):0.;
      h*=1.-.44*crest;
      float phase=(x+.46*z)*6.283/breeze.z-uTime*breeze.y*.62+.78*sin(z*.56+x*.135-uTime*.19);
      // Shelter the far slopes. Subpixel leaves there should read as one mass.
      float wave=(sin(phase)+.09*sin(phase*2.+.48))*(1.-.79*smoothstep(1.,11.,-z));
      // Only the tall free tips catch the whole gust.
      wave*=.45+.55*smoothstep(.35,1.22,h);
      float lean=.08+(k-.5)*.39+wave*uWind*2.08*breeze.x;
      vec4 track=vec4(0.,.502,0.,0.);
      if(abs(z)<5.9 && abs(x-trackCentre)<${trackWidth/2-.15})
        track=texture2D(tracks,vec2((x-trackCentre)/${trackWidth}.,z/12.)+.5);
      // The trailing groove outlives the pressure of the feet. Its sides spring independently.
      float press=smoothstep(.73,.995,track.r);
      // Read clearance along the camera ray, including at the sides of
      // the picture where near and far stems line up at different x.
      float lane=0.;
      if(z> -6. && abs(x-trackCentre)<${trackWidth/2-2}. && cameraPosition.z>4.){
        float roadX=x+(x-cameraPosition.x)*z/(cameraPosition.z-z);
        lane=texture2D(tracks,vec2((roadX-trackCentre)/${trackWidth}.+.5,.55)).a;
      }
      float party=max(track.a,lane*(1.-smoothstep(2.5,5.75,-z)));
      float spring=track.g*2.-1.004;
      float dx=x-uPlayer.x, dz=z-uPlayer.z;
      float reach=gait.w*(1.-smoothstep(.17,1.04,uPlayer.y-hillY(uPlayer.x)));
      float side=dx-.11*gait.x;
      // Look down the camera ray so the flowers at head height
      // fall behind the same opening, including at the sides of the road.
      float ray=dx+(x-cameraPosition.x)*dz/max(4.,cameraPosition.z-z);
      float back=reach*(1.-smoothstep(.41,1.23,abs(ray+.19*lean)))*(1.-smoothstep(4.05,7.15,-dz));
      float bowl=(1.-smoothstep(.27,1.39,length(vec2(side,dz*.73))))*reach;
      float lip=(1.-smoothstep(.33,1.11,abs(side)))*smoothstep(-.25,.63,dz)*reach;
      float live=max(track.a,max(bowl,lip));
      // Leave a low, unbroken rim on the bank, even when a party passes.
      float shoulder=smoothstep(.66,1.85,z);
      float wake=max(live,press*.86)*(1.-.93*shoulder);
      wake*=mix(.94,1.,k);
      float ring=length(vec2(x-burst.x-.35*burst.w,z-burst.y)*vec2(.79,.6))-burst.z*4.;
      float pulse=(1.-smoothstep(0.,.69,abs(ring)))*(1.-smoothstep(0.,.93,burst.z));
      float push=(.65*bowl+.27*lip)*clamp(side*2.,-1.,1.)+.38*pulse*sign(x-burst.x);
      float bend=.84*slope*crest+lean*(1.-.7*wake)+(spring*.65+push)*(1.-shoulder);
      float front=smoothstep(-.45,1.35,z);
      float rise=mix(h,min(h,1.01+.13*k),front);
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.31+.12*k+.085*smoothstep(.86,1.,k)+.105*max(0.,dz-.5);
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.21+.17*z+.12*k),clear);
      // The near lip leaves gaps around the feet, especially in the evening.
      float path=smoothstep(-.74,.22,z)*(1.-smoothstep(1.64,2.13,z));
      float edgeStar=step(3.5,tile)*step(tile,11.5)*smoothstep(.85,1.26,z);
      rise=mix(rise,min(rise,.37+.31*k+.12*z+.3*edgeStar),path);
      rise*=1.-path*max(clear,nearby)*(.32+.19*uNight);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.78*fold;
      // A low fan on either side keeps the pale cloud visible through the lane.
      float opening_=max(back,party)*(1.-smoothstep(-.2,.88,z));
      rise*=1.-.56*opening_;
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      float bank=smoothstep(1.42,2.21,z);
      crown=vec2(position.x,bank);
      float ground=mix(foot.x,foot.y,position.x+.5);
      // The roots ride the same profile as the cloud. The stems fan away from the crest.
      float lift=hillY(x+position.x*w)*(1.-smoothstep(.22,2.38,abs(z)));
      vec3 transformed=vec3(x+position.x*w,card.z+y*rise+(1.-y)*ground+mix(lift,swell,y),z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.055+.16*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      float mirror=sign(k-.5);
      petals=step(3.5,tile)*step(tile,11.5);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*mirror,y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.15,.96,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=uNight;
      poolLight=smoothstep(.45,1.5,swell)+smoothstep(3.1,8.5,-z);
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool;
      light_*=mix(shades[place],1.15,y)*mix(1.-.09*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      light_*=mix(1.,.71+.38*y,bank);
      emission=vec3(0.);
      if(tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,length(vec2(dx,dz)))));
        float light=(.69+.31*glade)*shine.y+shine.z*touch;
        emission=vec3(1.,.72,.39)*uNight*light*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform vec3 moonTint,hollow; uniform sampler2D garden; uniform float uBlood;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      // Short blades on the bank are close enough to see their veins.
      float bias=-.24+.44*smoothstep(7.,20.,footprint);
      vec4 ink=texture2D(garden,tex,mix(bias,-.42,crown.y));
      // Thin the lower corners without stretching the painted veins.
      float base=abs(crown.x)*2.;
      ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
      // Let fleece show through the lowest leaves.
      ink.a*=1.-.78*smoothstep(.55,1.,shelter);
      float fringe=.083*sin(62.*crown.x+3.1*sin(27.*crown.x));
      ink.a*=smoothstep(.04,.31,stem+fringe)*mix(1.,smoothstep(.22,.57,stem+fringe),crown.y);
      if(ink.a<.14)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=hollow*(.72+1.22*min(.32,grey));
      pigment=mix(pigment,leaf,shelter*.93);
      float tip=petals*smoothstep(.51,.76,stem)*smoothstep(.48,.81,ink.r);
      vec3 colour=pigment*light_+rimLight*(1.-ink.a)*.24;
      vec3 lit=moonTint*(.074+.72*grey)*(.64+.55*stem);
      // The white cloud bounces light into the lower leaves after sunset.
      lit+=vec3(.055,.078,.099)*(1.-tip);
      lit+=.32*colour+poolLight*vec3(.025,.022,.035);
      colour=mix(colour,lit*(1.-.09*shelter),moon);
      colour+=hollow*.18*shelter;
      colour+=vec3(.09,.112,.166)*poolLight*(1.-.76*moon);
      diffuseColor.rgb=colour+emission*tip+tip*(1.-moon)*vec3(.33,.21,.08)*(1.-shelter);
      // The Sleeping Hills' red moon peaks at .8. Let the stars keep a warm core.
      if(uBlood>0.){
        float red=smoothstep(0.,.8,uBlood);
        vec3 glow=diffuseColor.rgb-colour;
        float value=dot(colour,vec3(.28,.55,.17));
        // Warm the transition too, where the silver and copper would cancel to grey.
        vec3 copper=value*mix(vec3(1.48,.33,.41),vec3(1.83,.68,.34),stem*stem)*.86;
        copper.r+=value*.46*(1.-red);
        diffuseColor.rgb=mix(diffuseColor.rgb,copper+.45*glow,.95*red);
      }
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.055,.81,ink.a);');
  };
  return {sheet,m};
}

// A soft footprint in the fleece, baked from this field's roots. The second
// channel catches warm light under the flowers, including on a rising fold.
function cloudPrint(ground,patches,harvest){
  const w=1408,h=112,pixels=new Uint8Array(w*h*2);
  const stamp=new T.DataTexture(pixels,w,h,T.RGFormat);
  stamp.magFilter=stamp.minFilter=T.LinearFilter;
  stamp.needsUpdate=true;
  const mat=ground.material;
  mat.onBeforeCompile=s=>{
    s.uniforms.prints={value:stamp};
    s.uniforms.harvest=harvest;
    s.uniforms.uBlood=shared.uBlood;
    s.fragmentShader='uniform sampler2D prints; uniform float harvest,uBlood;\n'+s.fragmentShader.replace(
      'gl_FragColor=vec4(cloudColour(light),1.);',`
      vec2 printAt=texture2D(prints,(v.xz-vec2(20.,-10.))/vec2(176.,14.)).rg;
      printAt*=smoothstep(-.4,.8,v.x-harvest);
      vec3 patchColour=cloudColour(light)*(1.-vec3(.36,.3,.2)*printAt.r);
      patchColour+=vec3(.46,.272,.128)*night*printAt.g;
      if(uBlood>0.){
        float blood=smoothstep(0.,.8,uBlood);
        patchColour+=blood*(cloudColour(light)*vec3(.16,-.05,-.09)*printAt.r
          -vec3(.15,.168,.075)*night*printAt.g);
      }
      gl_FragColor=vec4(patchColour,1.);`);
  };
  return ()=>{
    pixels.fill(0);
    for(const {mesh} of patches){
      const {spot,card}=mesh.geometry.attributes;
      for(let i=0;i<spot.count;i++){
        const x=(spot.getX(i)-20)*8-.5,z=(spot.getY(i)+10)*8-.5;
        const tile=card.getY(i),glows=tile>=4&&tile<12;
        const size=Math.min(1,spot.getZ(i))*card.getW(i), radius=2+size*(glows?7:5);
        for(let j=Math.ceil(z-radius);j<=z+radius;j++)for(let k=Math.ceil(x-radius);k<=x+radius;k++){
          const d=Math.max(0,1-((x-k)**2+(z-j)**2)/(radius*radius));
          const at=2*(j*w+k),weight=d*d*size;
          pixels[at]=Math.min(255,pixels[at]+weight*79);
          if(glows)pixels[at+1]=Math.min(255,pixels[at+1]+weight*141);
        }
      }
    }
    stamp.needsUpdate=true;
  };
}

export function plant(W,scene){
  const groundAt=fleece(W.ground.geometry);
  if(PHONE)return plantPhone(W,scene,groundAt);
  const u={uHills,moonTint:{value:new T.Color(look.moon)},hollow:{value:new T.Color(look.hollow)},garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)}};
  const {sheet,m}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,groundAt,(x,z,h,k,w,tile,y)=>{
      const centre=Math.floor(x/8)*8+4;
      if(!chunks.has(centre))chunks.set(centre,[]);
      chunks.get(centre).push([x,z,h,k,w,tile,y]);
    });
    for(const [centre,rows] of chunks){
      rows.sort((a,b)=>b[1]-a[1]);
      const g=new T.InstancedBufferGeometry();
      const spots=rows.flatMap(row=>row.slice(0,4));
      g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(spots),4));
      g.setAttribute('card',new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(row=>[...row.slice(4),1])),4));
      // Fit both corners of each foot to the ground mesh, then sink the
      // whole lower edge past the worst dip between those two points.
      const feet=rows.flatMap(([x,z,h,k,w,tile,y])=>{
        const at=t=>groundAt(x+w*(t-.5),z)-y-.069;
        const left=at(0),right=at(1);
        let sink=0;
        for(const t of [.2,.4,.6,.8])sink=Math.max(sink,lerp(left,right,t)-at(t));
        return [left-sink,right-sink];
      });
      g.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(feet),2));
      g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,.5,0,.5,.5,0,-.5,1,0,.5,1,0],3));
      g.setIndex([0,1,2,2,1,3,2,3,4,4,3,5]);
      g.instanceCount=rows.length;
      const mesh=new T.Mesh(g,m);
      mesh.frustumCulled=false;
      mesh.renderOrder=2;
      mesh.visible=false;
      sheet.part(mesh,spots);
      scene.add(mesh);
      patches.push({centre,mesh});
    }
  }
  const repaint=cloudPrint(W.ground,patches,u.harvest);
  W.graze=(x,near,far=near)=>{
    for(const {centre,mesh} of patches)mesh.visible=centre+5>u.harvest.value&&Math.abs(centre-x)<far+6;
  };
  // Let trunks emerge through the flowers at the same depths as forest().
  const trees=W.trees;
  W.trees=(list,hidden)=>{
    trees(list,hidden);
    const trunks=[];
    list.forEach((o,i)=>{
      if(!hidden(o.x)&&!farTree(o))trunks.push([o.x/20,W.treeZ(o.x,rnd(i,60))]);
    });
    for(const {centre,mesh} of patches){
      const close=trunks.filter(([x])=>Math.abs(x-centre)<6);
      const {spot,card}=mesh.geometry.attributes;
      for(let i=0;i<spot.count;i++){
        const x=spot.getX(i),z=spot.getY(i);
        let room=1;
        for(const [tx,tz] of close){
          const d=Math.hypot((tx-x)*.91,(tz+.77-z)*.46);
          const clearing=smooth(.98,1.95,d);
          const road=.4+.6*smooth(.47,1.51,Math.abs(tx-x));
          room=Math.min(room,clearing,lerp(1,road,smooth(tz-.25,tz+1,z)*(1-smooth(-.4,1.1,z))));
        }
        card.setW(i,room);
      }
      card.needsUpdate=true;
    }
    repaint();
  };
  const trace=tracks(u,scatter(scene,u));
  W.tracks=(dt,actors)=>{
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>Math.abs(w.x-edge*20)<.01);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    u.harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
    trace(dt,actors);
  };
}

function tracks(uniforms,pieces){
  const hit=new WeakSet(), next=new WeakMap();
  let airborne=false, dodging=false;
  const gait=new T.Vector4(1,0,0,0),burst=new T.Vector4(0,0,9,0);
  uniforms.gait={value:gait};
  uniforms.burst={value:burst};
  const recovery=uniforms.recovery={value:1};
  function impact(a,z){
    if(hit.has(a))return;
    hit.add(a);
    if(a.y>295-hillY(a.x/20)*20)pieces.toss(a.x/20,z,4,0);
  }
  const width=trackWidth*cells, height=12*cells, data=new Uint8Array(width*height*4);
  const texture=new T.DataTexture(data,width,height);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const centre=uniforms.trackCentre={value:0};
  uniforms.tracks={value:texture};
  // Avoid a texture transfer when all the prints are stationary and the trails have closed.
  const pixels=new Uint32Array(data.buffer), last=new Uint32Array(pixels.length);
  // Integrate in world cells. RGBA8 carries only the deflection needed by
  // the shader. Full precision speed stays here.
  const neutral=new Uint32Array(new Uint8Array([0,128,0,0]).buffer)[0];
  pixels.fill(neutral);
  const angle=new Float32Array(pixels.length), velocity=new Float32Array(pixels.length);
  // Remember which way each foot laid the stems, including after a turn.
  const lay=new Float32Array(pixels.length);
  const drive=new Float32Array(pixels.length), prior=new Float32Array(pixels.length);
  // Group close neighbours loosely so their second swings don't cancel
  // under bilinear filtering. The period is tied to a place, not a frame.
  const modes=Array.from({length:23},(_,i)=>({w:11.7/(1+.15*Math.cos(i*2*Math.PI/23))}));
  // The held crease is narrow. Beyond it only the springs swing back.
  const lo=(height/2-2*cells)*width, hi=(height/2+2*cells)*width;
  function reachAt(x){
    if(x<=uniforms.harvest.value)return 0;
    return T.MathUtils.smoothstep(Math.min(margin(x)+.75,opening(x)),0,.74);
  }
  let stride=0;
  let decay=0, fade=0, empty=true, swinging=false;
  function stamp(x,z,rx,rz,force,dir=0,live=false,falloff=1.56){
    // A chest or a crowd well inside the cut cannot move any standing plants.
    if(!force||x+rx<=uniforms.harvest.value&&x-rx>=shared.uTownL.value)return;
    if(Math.abs(x-centre.value)>trackWidth/2+rx||Math.abs(z)>6+rz)return;
    x=(x-centre.value)*cells+width/2-.5;
    z=z*cells+height/2-.5;
    rx*=cells;rz*=cells;
    for(let j=Math.max(0,Math.ceil(z-rz));j<=Math.min(height-1,z+rz);j++){
      const dz=(j-z)/rz, edge=rx*Math.sqrt(Math.max(0,1-dz*dz));
      const end=Math.min(width-1,x+edge);
      for(let i=Math.max(0,Math.ceil(x-edge));i<=end;i++){
        const dx=(i-x)/rx, a=4*(i+j*width);
        const t=Math.min(1,(1-dx*dx-dz*dz)*falloff);
        if(t<=0)continue;
        let v=Math.round(255*force*t*t*(3-2*t));
        const cell=a>>2;
        const bend=dir*v/255;
        if(Math.abs(bend)>Math.abs(drive[cell])){
          drive[cell]=bend;
          swinging=true;
        }
        if(live)data[a+3]=Math.max(data[a+3],v);
        // An arrow opens the plants and is gone. It leaves no trodden path.
        if(live==='air')v=Math.min(v,150);
        if(v>0&&v>=data[a]){
          empty=false;
          data[a]=v;
          if(cell>=lo&&cell<hi&&v>165&&dir)lay[cell]=Math.sign(dir);
          if(dir)data[a+2]=Math.max(data[a+2],Math.min(255,v*3));
        }
      }
    }
  }
  return (dt,actors)=>{
    // The city has no standing plants within the entire sliding grid.
    // Avoid visiting every actor and upload a neutral map only on entry.
    const left=shared.uCam.value-trackWidth/2-1;
    const sheltered=left>=shared.uTownL.value&&left+trackWidth+2<=uniforms.harvest.value;
    if(margin(shared.uCam.value)<-34||sheltered){
      if(centre.value!==-1024){
        centre.value=-1024;
        pixels.fill(neutral);angle.fill(0);velocity.fill(0);prior.fill(0);lay.fill(0);
        last.fill(0); drive.fill(0); swinging=false; gait.w=0;
        burst.z=9;
        empty=true;
        texture.needsUpdate=true;
      }
      pieces.update();
      return;
    }
    const dx=Math.round((shared.uCam.value-centre.value)*cells);
    centre.value+=dx/cells;
    if(dx&&!empty){
      for(const row of [pixels,angle,velocity,prior,lay]){
        const blank=row===pixels?neutral:0;
        if(Math.abs(dx)>=width)row.fill(blank);
        else for(let j=0;j<height;j++){
          const a=j*width,b=a+width;
          if(dx>0){row.copyWithin(a,a+dx,b);row.fill(blank,b-dx,b);}
          else {row.copyWithin(a-dx,a,b+dx);row.fill(blank,a,a-dx);}
        }
      }
      if(Math.abs(dx)>=width)empty=true;
    }
    if(swinging)drive.fill(0);
    // Release the first third in four metres and the last of the crease
    // by ten. A stopped traveller still sees the grass rise behind her.
    decay+=dt*Math.max(21,Math.abs(p.vx)*.34);
    fade+=dt*127.5;
    const dim=Math.floor(fade);
    fade-=dim;
    const drop=Math.floor(decay);
    decay-=drop;
    if(!empty&&drop)for(let i=0;i<data.length;i+=4){
      if(data[i])data[i]=Math.max(0,data[i]-drop);
    }
    // A is instantaneous clearance. R persists independently under it.
    const nearby=margin(centre.value)>-trackWidth/2-6;
    if(!empty)for(let i=3;i<data.length;i+=4)data[i]=Math.max(0,data[i]-Math.ceil(dt*1080));
    if(!empty)for(let i=2;i<data.length;i+=4)data[i]=Math.max(0,data[i]-dim);
    const hero=shared.uPlayer.value, above=hero.y-hillY(hero.x);
    const ease=1-Math.exp(-dt*8);
    gait.x+=(p.face-gait.x)*ease;
    gait.y+=(p.vx/235-gait.y)*ease;
    gait.z=Math.sin(p.run*.164)*gait.y;
    // Begin parting the crop only once a hand reaches the first stems.
    const reach=reachAt(hero.x);
    // Her hit animation blinks. Fade the shadow once over the entire
    // recovery period so that the field never blinks along with her.
    recovery.value+=((p.hurt>0 ? .09 : 1)-recovery.value)*ease;
    gait.w=reach*(.94+.06*Math.min(1,Math.abs(gait.y)*3));
    burst.z+=dt;
    if((p.dodge>0&&!dodging&&above<.5)||(airborne&&p.ground&&above<.5)){
      const dir=p.dodge>0?p.dodgeDir:0;
      if(margin(hero.x)>-1)burst.set(hero.x,hero.z,0,dir);
      pieces.toss(hero.x,hero.z,margin(hero.x)>-1?22:8,dir);
    }
    airborne=!p.ground;dodging=p.dodge>0;
    if(nearby&&margin(hero.x)>-2&&above<.52){
      const speed=Math.min(1,Math.abs(gait.y));
      const touch=reach*(1-T.MathUtils.smoothstep(above,0,.52));
      const push=gait.x*(.74+.22*speed)*Math.min(1,speed*6)+.07*gait.z;
      stamp(hero.x+.17*gait.x,hero.z-.07,.94,.86,touch,.23*push);
      // A broad light brush excites both rims, leaving the centre pressed.
      const shoulder=gait.x*Math.min(1,speed*6)*(.74+.22*speed);
      stamp(hero.x+.06*gait.x,hero.z,.65,4.24,.16*touch,shoulder*6.25, false,1.32);
      if(p.ground){
        stride+=dt*Math.abs(p.vx)/20;
        if(stride>=3.55){
          stride-=3.55;
          pieces.toss(hero.x,hero.z,speed>.82?6:3,-gait.x*.57);
        }
      }
    }
    if(nearby)for(const [who,a] of actors){
      const {x,y,z}=a.root.position;
      if(y-hillY(x)>.74||margin(x)<-3||!a.root.visible)continue;
      const heavy=who.kind==='brass'||who.kind==='ram', animal=who.kind==='lamb'||who.kind==='ram';
      if(who.mode==='act'&&(next.get(who)||0)<shared.uTime.value){
        pieces.toss(x,z,heavy?7:4,who.face||0);
        next.set(who,shared.uTime.value+.22);
      }
      // Light footsteps ripple the tips. Only a charge should flatten
      // the entire lane and snap it back as the last soldier passes.
      const light=who.kind==='kip'||who.kind==='knight';
      const weight=light?.77:1, push=(who.face||0)*(light?.36:1);
      stamp(x,z,heavy?2.45:1.55,2.1,weight,.48*push,true,light?1.32:1.56);
      stamp(x,.74,heavy?2.46:1.5,2.17,weight,.28*push,true,light?1.32:1.56);
      if(animal)stamp(x,-1,1.58,3.2,1,0,true);
    }
    for(const c of coins)stamp(c.x/20,.94,1.25,2.6,1,0,true);
    for(const c of chests)if(c.y>=300)stamp(c.x/20,0,1.76,3.8,1,0,true);
    furrows(stamp,margin,x=>GROUND_Y-hillY(x/20)*20);
    for(const a of arrows)if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.42,2.8,1,0,true);impact(a,.9);}
    for(const a of fallen){stamp(a.x/20,0,1,3,1);impact(a,0);}
    // A passing foot loads a stem quickly. Free response is analytic, so
    // overshoot and damping stay the same at different frame rates.
    // A coin or chest can keep the pressure map alive for minutes
    // without driving a single spring. Sleep once the last stem settles.
    if(swinging){
      swinging=false;
      const load=1-Math.exp(-dt*44), loss=1.20, e=Math.exp(-loss*dt);
      for(const mode of modes){
        mode.cs=e*Math.cos(mode.w*dt);
        mode.sn=e*Math.sin(mode.w*dt)/mode.w;
      }
      for(let j=0;j<angle.length;j++){
        const a=angle[j], v=velocity[j], d=drive[j], prev=prior[j];
        prior[j]=d;
        if(!(a||v||d||lay[j]))continue;
        // A falling load releases the stem once. Don't catch it again
        // halfway through its return just because the foot is still near.
        if(d && (d*prev<=0 || Math.abs(d)>=Math.abs(prev))){
          angle[j]=a+(d-a)*load;
          velocity[j]=0;
        }else{
          const seed=(j%width+Math.round(centre.value*cells))*2+Math.floor(j/width)*3;
          const {w,cs,sn}=modes[Math.abs(seed)%modes.length];
          angle[j]=a*cs+(v+loss*a)*sn;
          velocity[j]=v*cs-((w*w+loss*loss)*a+loss*v)*sn;
          if(Math.abs(a)+Math.abs(v)*.1<.003 && !d)angle[j]=velocity[j]=0;
        }
        if(angle[j]||velocity[j]||d)swinging=true;
        const held=T.MathUtils.smoothstep(data[j*4],176,251);
        if(!held)lay[j]=0;
        if(lay[j])swinging=true;
        const shift=held*lay[j]*(37-33*Math.abs(angle[j]));
        data[j*4+1]=Math.max(1,Math.min(255,Math.round(128+110*angle[j]+shift)));
      }
    }
    // Skip the scan and upload until the first contact. Always upload a cleared map.
    if(empty&&Math.abs(dx)<width){pieces.update();return;}
    for(let i=0;i<pixels.length;i++){
      if(pixels[i]===last[i])continue;
      last.set(pixels);
      texture.needsUpdate=true;
      break;
    }
    pieces.update();
  };
}


// Warm petals float up from the height of the fold at release.
function scatter(scene,u){
  const count=80, g=new T.InstancedBufferGeometry();
  const births=new T.InstancedBufferAttribute(new Float32Array(count*4).fill(-10),4);
  const speeds=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const lifts=new T.InstancedBufferAttribute(new Float32Array(count),1);
  g.setAttribute('liftAtBirth',lifts);
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
  g.setIndex([0,1,2,2,1,3]);
  g.setAttribute('startAt',births);
  g.setAttribute('speed',speeds);
  g.instanceCount=count;
  const m=new T.ShaderMaterial({
    uniforms:{...shared,garden:u.garden}, side:T.DoubleSide, alphaToCoverage:true,
    vertexShader:`
      attribute vec4 startAt,speed;attribute float liftAtBirth;
      varying vec2 tex;
      uniform float uTime;
      void main(){
        float t=uTime-startAt.z, k=speed.z;
        if(t<0.||t>.94){gl_Position=vec4(2.);return;}
        vec2 q=position.xy-vec2(0.,.5);
        tex=(vec2(6.+mod(startAt.w,2.),1.-floor(startAt.w*.5))+.5+.9*q)*.125;
        float a=t*(3.+k*5.)+k*24.;
        q*=speed.w*(1.-smoothstep(.59,.94,t));
        q.x*=.8*cos(a*1.41)+.2;
        q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
        vec3 p=vec3(startAt.x+speed.x*t+.34*t*t,liftAtBirth+.68+t*(speed.y-.58*t),startAt.y+.65*(k-.5));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(q,0.),1.);
      }`,
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D garden;
      uniform vec3 uSunCol;
      uniform float uNight,uBlood;
      void main(){
        vec4 ink=texture2D(garden,tex);
        if(ink.a<.2)discard;
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.68,.49,.32),uNight),ink.a);
        if(uBlood>0.)gl_FragColor.rgb*=mix(vec3(1.),vec3(1.,.68,.54),smoothstep(0.,.8,uBlood));
      }`
  });
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=false;
  mesh.layers.set(1);
  scene.add(mesh);
  let seed=0, until=-1;
  const [amount,petal,scale]=look.flight;
  return {
    toss(x,z,n,dir){
      if(x<u.harvest.value||opening(x)<0||margin(x)<0||Math.abs(x-shared.uCam.value)>24)return;
      const t=shared.uTime.value;
      for(let j=0;j<Math.round(n*amount*.59);j++){
        const s=++seed,i=s%count,k=rnd(s,3);
        lifts.setX(i,hillY(x));
        births.setXYZW(i,x+(rnd(s,6)-.5)*1.47,z,t,(rnd(s,1)<petal?0:2)+(k>.5?1:0));
        speeds.setXYZW(i,(rnd(s,4)-.5)*2.1+dir*.82,1.26+1.22*rnd(s,5),k,(.091+.081*rnd(s,7))*scale);
      }
      lifts.needsUpdate=births.needsUpdate=speeds.needsUpdate=true;
      until=t+.94;
    },
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
