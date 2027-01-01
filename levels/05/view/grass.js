// Pearl Lowlands. Meadow springs and per-clump lighting on a tidal shelf.
import * as T from 'three';
import {shared, PHONE, letGo, spare, painting} from './mat.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {X, Y, rnd, smooth, lerp} from './kit.js';

// PHONE: begin
export const PHONE_GRASS = true;
export const replacesKelp = x => margin(x)>=0;

// Average colour with coverage, then bleed one texel for the linear filter.
// Canvas works premultiplied and gives straight colour back on readout.
function phoneAtlas(image){
  const c=document.createElement('canvas');
  c.width=c.height=1024;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(1,0,0,-1,0,1024);
  ctx.drawImage(image,0,0,1024,1024);
  ctx.resetTransform();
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

// Start from the same drifts and clearings. Keep the taller fan of a close pair.
function phoneRoots(place,groundAt,shells){
  const fans=[], bed=[];
  roots(place,groundAt,shells,(x,z,h,k,w,tile,y)=>{
    if(z< -7.5 || h<.33 || z>1.3 && (h<.46 || y<low-.28))return;
    if(tile===14){
      // Start each hanging leaf just before the sand falls away.
      z=2.2;
      for(let d=1;d>.005;d*=.5)if(bankAt(x,z+d,groundAt)>low-.095)z+=d;
      if(bed.some(b=>b.tail && Math.abs(x-b.x)<.84))return;
      const foot=bankAt(x,z,groundAt)-.04;
      const length=.49+.55*fieldNoise(x*1.35,z*.72,51);
      bed.push({x,z,h:h*length,k,w:w*(.43+.28*k),tile,y:foot,tail:true});
      // Bind the bend to the lip with an upright crown.
      bed.push({x:x-.12,z:z-.14,h:.55+.36*k,k,w:w*.76,tile:12+(k>.72),y:foot});
      return;
    }
    const front=smooth(-.52,2.1,z);
    const tuft=fieldNoise(x*.51,z*.61,48);
    h=Math.min(h*(1+.15*front),lerp(2.17,.77+.33*k+.16*tuft,front));
    h*=.81+.25*tuft+.17*(k-.5);
    w*=Math.min(1.09,.61+.56*h);
    // A few pearl heads stand clear of the sweep. Give the painted beads
    // enough width to stay round after filtering.
    if(tile>=3 && tile<=11 && h>1.3 && z<.22 && z> -5.3){
      w*=1.34;
      h*=1.12;
    }else if(z> -5.8 && z<2.38 && h>.58 && k<.77){
      // The long ribbons from the lip also catch the wind on the shore.
      tile=14;
      h*=1.19-.11*front;
    }
    // Short fans need a narrower foot where the bank rolls away.
    w*=1-.26*smooth(1.82,3.05,z);
    fans.push({x,z,h,k,w,tile,y});
  });
  fans.sort((a,b)=>b.h-a.h);
  for(const fan of fans){
    const {x,z,h}=fan;
    const spread=z< -1.6 ? .59 : .34;
    if(bed.some(b=>Math.abs(x-b.x)<spread && Math.abs(z-b.z)<spread*1.35 && b.h-h<.69))continue;
    bed.push(fan);
  }
  return bed;
}

function plantPhone(W,scene,groundAt,shells){
  const sheet=bladeSheet({scene,uniforms:shared,faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,-2.4+.68*spot.z,spot.y);'});
  const harvest={value:0},surface={value:low-.6};
  const vary='varying vec2 tex; varying vec3 light_,sky; varying float stem;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,surface,garden:{value:atlas},
      tints:{value:look.tint.map(c=>new T.Color(c))},shades:{value:new T.Vector3(...look.shade)},
      moon:{value:new T.Vector3(...look.moon)}},
    userData:{blades:true},blending:T.NoBlending,side:T.DoubleSide,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL}
      attribute vec4 spot;
      attribute vec4 card;
      uniform float uTime,uWind,uNight,harvest,surface;
      uniform vec3 uPlayer,uSunCol,uSunDir,tints[3],shades,moon;
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float y=position.y;
        int place=x<59.?0:x<120.?1:2;
        float wild=smoothstep(.15,2.35,x-harvest+.54*k+2.55*smoothstep(1.2,3.7,abs(z)));
        if(wild<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
        h*=wild;
        float lift=smoothstep(-.05,1.95,surface-card.z+.14*sin(x*1.6+z*2.9));
        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.48}+.78*sin(z*.56+x*.135-uTime*.17);
        float wave=sin(phase)*(.45+.55*smoothstep(.35,1.22,h))*(1.-.69*smoothstep(1.,9.,-z));
        float curl=cos(z*2.05+x*.87-uTime*.39);
        float lean=.72+.19*(k-.5)+uWind*(.71*wave+.30*curl);
        lean=mix(lean,.49*sin(x*.79+z*.43+uTime*.87),lift);
        lean*=1.-.45*smoothstep(1.86,3.55,z);

        // Part the stems along the sightline as well as at the feet.
        vec2 d=spot.xy-uPlayer.xz;
        float reach=1.-smoothstep(.17,1.04,uPlayer.y+2.4);
        float ray=d.x+(x-cameraPosition.x)*d.y/max(4.,cameraPosition.z-z);
        float space=reach*(1.-smoothstep(.61,1.83,abs(ray+.52*lean)));
        float fold=space*(1.-smoothstep(.76,3.3,abs(d.y)));
        float bend=lean*(1.-.74*fold)+.52*fold*clamp(d.x*1.6,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        float rise=h*mix(.96+.12*sin(phase+.7),1.42,lift)*(1.-.57*fold-.21*bend*bend);
        float joint=y*(.62+.38*y);
        vec3 p=vec3(x+position.x*(.52+.48*wild),card.z+position.z+rise*y*(1.+.32*(1.-y)),z);
        p.x+=joint*bend*min(h,1.61)*${look.wind[3]};
        if(card.w<0.){
          p.y=card.z+h*y*(1.89-2.51*y+1.84*y*lift);
          p.x=x+position.x+h*y*(.47*lean+.14+.47*sin(x*3.)+.17*curl*y);
          p.z+=h*y*(1.-lift)*1.09;
        }else if(z> -1.84){
          // Give tips the depth of the far shoulder. Leave the feet on the sand.
          float lip=smoothstep(2.36,3.26,z)*(1.-smoothstep(.64,.82,h));
          float above=p.y+2.4-.043-.012*z-.006*k-.18*lip;
          float push=min((z+1.84-.075*z)/max(4.,cameraPosition.z-z),max(0.,above)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        tex=card.xy;
        stem=y;

        vec3 sun=bladeOf().rgb;
        float pool=place==1 ? .84+.16*sin(.96*x+sin(z*1.6)+z*.74) : 1.;
        vec3 light=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool;
        light*=mix(shades[place],1.47,y);
        light+=uSunCol*${look.rim}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        light+=vec3(.09,.15,.082)*(.64+.36*y);
        float glint=max(0.,cos(phase*1.51+.65*z+.29*k));
        light*=vec3(1.13,.99,.89)*(.94+.26*sin(phase*1.7+.26*z));
        light+=vec3(.5,.71,.76)*glint*glint*y*(1.-lift);
        // Let the eye find the figure against a quiet patch of deep leaves.
        float halo=reach*(1.-smoothstep(.68,1.91,abs(ray+.89*lean)));
        float shade=1.-.78*max(space,halo)*(1.-smoothstep(.2,1.93,z));
        shade*=1.-.35*smoothstep(1.47,2.9,z)*(1.-y*y);
        if(card.w>0.)light+=vec3(.28,.29,.43);
        // Low tide is already blue. Lift the silver tips as the sun sets.
        float night=smoothstep(.705,.95,uNight);
        shade*=mix(.67,1.21,y)+.24*night;
        light_=light*vec3(1.04,.93,.97)*shade*(1.-.59*uNight+.075*night);
        sky=mix(moon,vec3(1.),.12+.13*night)*uNight*(.33+.67*y)*(.65+.13*night)*shade;
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,.10);
        if(ink.a<.39)discard;
        vec3 silk=mix(ink.rgb,vec3(.118,.30,.275),.26);
        float grey=dot(silk,vec3(.27,.58,.15));
        vec3 c=mix(silk,vec3(grey),.23)*light_+sky*(.014+.35*grey);
        c+=vec3(.11,.14,.17)*grey*grey*stem;
        gl_FragColor=vec4(c,1.);
      }`
  });

  // One indexed mesh, grouped by metre so the camera and quay can trim it.
  const rows=crossing.flatMap((_,i)=>phoneRoots(i,groundAt,shells));
  rows.sort((a,b)=>Math.floor(a.x)-Math.floor(b.x)||b.z-a.z);
  const spots=[],fans=[],cards=[],points=[],indices=[],cuts=[];
  for(const {x,z,h,k,w,tile,y,tail} of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    spots.push(x,z,h,k);
    const pearl=tile>=3 && tile<=11 && h>1.3 && z<.22 && z> -5.3 && rnd(x,z)<.7;
    const spread=w*(tail ? .74 : pearl ? .46 : .62);
    // Each fan shares one light sample. Follow the painted ribbons down
    // their centres so the outline can taper to a single point.
    function vertex(dx,v,dy,height,u,t,head=false){
      points.push(dx,v,dy);
      fans.push(x,z,height,k);
      const cell=head ? 3 : 14;
      cards.push((cell%4+.5+(u-.5)*.953125)*.25,
        (3-Math.floor(cell/4)+.5+(t-.5)*.953125)*.25,y,head ? 1 : tail ? -1 : 0);
    }
    const count=pearl ? 5 : 6;
    let headX;
    for(let j=0;j<count;j++){
      const i=points.length/3, seed=spots.length+j*73;
      const side=j/(count-1)-.5, centre=pearl && j===2;
      const length=centre ? h*1.025 : h*(.78+.32*rnd(seed,7)-.14*Math.abs(side));
      const radius=centre ? .066 : Math.min(.087,.054+.036*length)*(.90+.20*rnd(seed,5));
      const foot=side*spread*.81;
      const tip=side*spread*1.22+(rnd(seed,11)-.5)*.19;
      if(centre)headX=tip;
      const bow=(rnd(seed,18)-.5)*.13;
      const slope=z>2.3 && !tail ? bankAt(x+foot,z,groundAt)-bankAt(x,z,groundAt) : 0;
      const dark=!centre && rnd(seed,13)<.49;
      for(const s of [-1,1])vertex(foot+s*radius,0,slope,length,(dark ? .82 : .61)+s*.028,.075);
      for(const s of [-1,1])vertex(lerp(foot,tip,.45)+bow+s*radius*.84,.45,slope*.5,length,(dark ? .738 : .54)+s*.026,dark ? .51 : .45);
      indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
      if(centre){
        // Keep one pixel of stem under the pearl.
        for(const s of [-1,1])vertex(tip+s*.051,1,0,length,.518+s*.015,.66);
        indices.push(i+4,i+3,i+5);
      }else vertex(tip,1,0,length,dark ? .837 : .518,dark ? .86 : .66);
    }
    // A round seed on the centre stem, lifted clear of the other points.
    if(pearl){
      const i=points.length/3, radius=.066+.032*k;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])
        vertex(headX+a*radius,1,b*radius,h*1.025,.699+.048*a,.858+.048*b,true);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  cuts.push(indices.length);
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('card',new T.Float32BufferAttribute(cards,4));
  g.setAttribute('spot',new T.Float32BufferAttribute(fans,4));
  g.userData.corners=30;
  g.instanceCount=rows.length;
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false;
  mesh.layers.set(1);
  mesh.renderOrder=3;
  mesh.userData.span3=[-7.5,5.5];
  sheet.part(mesh,spots);
  scene.add(mesh);

  // The title clears the trees without calling graze.
  const stand=W.trees;
  W.trees=(list,hidden)=>{
    stand(list,hidden);
    if(!list.length)mesh.visible=false;
  };
  const at=x=>cuts[Math.max(0,Math.min(cuts.length-1,Math.floor(x)))];
  W.graze=(x,near=99)=>{
    const start=at(Math.max(x-near-3,harvest.value-3)), end=at(x+near+4);
    mesh.visible=state!=='title' && end>start;
    g.setDrawRange(start,Math.max(0,end-start));
  };
  W.tracks=(dt)=>{
    airflow(dt,margin,()=>SEA);
    harvest.value=X(quay.end+SLIP)-.62;
    surface.value=W.canal.mesh.position.y;
  };
}
// PHONE: end

const look = {
  height:[1,.94,1], density:[.73,.69,.76],
  tint:['#e6fff7','#defff9','#edfaff'], shade:[.35,.33,.31],
  depth:[1.04,.98,.79,.92], fill:[1,1,1,.96],
  size:[1.46,1.41,1.32,1.21,1.31], width:[1.43,1.46,1.33,1.26,1.51],
  flowers:.23, heads:.093, accents:.48, weights:[2,2,2,2],
  group:.89, drift:4.7, ribbon:2.55, clump:.89, gaps:.69,
  wind:[.34,.66,11,1.12], rim:.19, glow:.16, touch:.28, flight:[.82,.94,.71],
  moon:[.08,1.03,1.41], leaf:[.32,1.19,.67]
};
const low=Y(SEA), crossing=[[37,51.8],[78,95],[155,189]];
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

// Follow the triangulated sand right down to the wet lip.
function bankAt(x,z,groundAt){
  const a=-120+1.3*Math.floor((x+120)/1.3), b=.5*Math.floor(2*z);
  const u=(x-a)/1.3,v=(z-b)*2;
  const left=groundAt(a,b+.5),right=groundAt(a+1.3,b);
  return u+v<1?groundAt(a,b)*(1-u-v)+left*v+right*u:
    groundAt(a+1.3,b+.5)*(u+v-1)+left*(1-u)+right*(1-v);
}
function roots(place,groundAt,shells,add){
  const [a,b]=crossing[place], l=look;
  const oysters=shells.filter(o=>o.x>a-7&&o.x<b+7);
  const pillars=RUINS.map(r=>X(r.x+r.w/2)).filter(x=>x>a-6&&x<b+6);
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed, x=lerp(a-pad,b+pad,rnd(n,1)), z=lerp(z0,z1,rnd(n,2));
      const y=z>2?bankAt(x,z,groundAt):groundAt(x,z);
      if(y<low-.42||x>X(DECK[0])-.55&&x<X(DECK[1])+.55)continue;
      const back=zone===0, fringe=zone===3, k=rnd(n,3);
      const far=smooth(5,13,-z),shoulder=smooth(.6,3.8,Math.abs(z));
      const end=Math.min(x-a,b-x)+.66*Math.sin(z*1.76+x*.36)+1.2*(k-.5);
      const edge=smooth(-.62-pad*shoulder,2.77,end);
      // A gap in front of each pearl, with lower leaves round the hinge.
      let room=1;
      for(const o of oysters){
        const dz=z-o.z;
        if(dz< -1.1||dz>4.5)continue;
        const d=Math.hypot((o.x-x)/(.69+o.s),dz*(dz<0?1.18:.21));
        room=Math.min(room,smooth(.45,1.26,d));
      }
      for(const tx of pillars){
        const d=Math.hypot((x-tx)*.58,(z+2)*.49);
        room=Math.min(room,.13+.87*smooth(.68,1.58,d));
      }
      // Wreck steps, wall signs and exposed channels across the sand.
      const steps=Math.max(X(DECK[0])-x,x-X(DECK[1]));
      room*=smooth(3.55,5.94,steps+3.1*shoulder);
      const sign=Math.min(Math.abs(x-X(LINES[1])),Math.abs(x-X(LINES[3])));
      room*=.34+.66*smooth(.14,1.94,sign+Math.max(0,-z-1.6));
      const shoal=fieldNoise(x*.39+Math.sin(z*1.13)*.24,z*.67,175);
      const vigor=1-l.gaps*(1-smooth(.16,.54,shoal));
      const keep=edge*room*(1-far*.8)*(.22+.78*vigor);
      if(keep<.055||rnd(n,4)>Math.sqrt(keep)*(1-.63*far))continue;
      // Alpha-tested clumps behind other clumps are expensive at full resolution.
      const rateHere=back ? .68 : .84;
      if(rnd(n,24)>rateHere*(1.-.49*far))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const nearFlowers=zone===2 ? .49 : 1;
      const chance=l.flowers*nearFlowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.36+.64*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      let tile=fringe?12+Math.floor(rnd(n,9)*2):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      let w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      let h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.74+.29*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.21+.79*keep);
      const slope=smooth(2.42,3.72,z);
      if(z>2.65 && rnd(n,22)<smooth(2.65,3.68,z)*(.24+.67*smooth(.28,.65,shoal)))continue;
      // At the lip an occasional long ribbon trails into the water.
      if(fringe && z>2.65 && z<3.19 && keep>.45 && k>.43)
        add(x,z,1.08+.39*k,k,1.01,14,low-.048);
      add(x,z,h*(1-.29*slope),k,w*(.65+.35*keep)*(1-.38*slope),tile,y-.061-.073*slope-.07*far);
    }
  }
  strip(-12.7,-6,1.95,0,4.7);
  strip(-6,-1.34,4.1,0,3.7);
  strip(-1.34,1.33,5.75,1,.7);
  strip(1.33,2.8,4.75,2,2.25);
  strip(1.21,4.25,5.3,3,2.73);
}

// Light once per clump, including the sun, shadows and the quay lanterns.
function leaves(scene,u){
  // The shadow of a moving figure must reach adjoining patches in the same frame.
  const sheet=bladeSheet({scene,uniforms:{...shared,uLightTick:shared.uTime},faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'uniform float uLightTick;',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,-2.4+.68*spot.z,spot.y);'});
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
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon, wet; varying vec3 rimLight; varying vec2 crown;';
  m.customProgramCacheKey=()=>'shoreGrass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      attribute vec2 foot; uniform float surface, surgeX;
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst;
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      float cut=1.-smoothstep(.15,2.35,x-harvest+.54*k+2.55*smoothstep(1.2,3.7,abs(z)));
      if(x<harvest-3.5 || cut>.998){gl_Position=vec4(2.,2.,2.,1.);return;}
      h*=1.-cut;
      w*=1.-.52*cut;
      float flood=smoothstep(-.22,1.38,surface-card.z);
        // At ebb the long leaf rests on its neighbour. Lift off in succession.
        float lift=smoothstep(-.05,1.95,surface-card.z+.14*sin(x*1.6+z*2.9));
        h*=mix(.94,1.48,lift);
      float crest=surgeX-x+.26*sin(z*1.4);
      float surge=1.-smoothstep(.4,2.,abs(crest));
      float phase=(x+.46*z)*6.283/breeze.z-uTime*breeze.y*.62+.78*sin(z*.56+x*.135-uTime*.19);
      // Shelter the far slopes. Subpixel leaves there should read as one mass.
      float wave=(sin(phase)+.09*sin(phase*2.+.48))*(1.-.79*smoothstep(1.,11.,-z));
      // Only the tall free tips catch the whole gust.
      wave*=.45+.55*smoothstep(.35,1.22,h);
      float swell=sin(x*.79+z*.43+uTime*1.03+.47*sin(x*.42-uTime*.36));
      float lean=.045+(k-.5)*.32+mix(wave*2.08*breeze.x,.5*swell,flood)*uWind;
        float curl=cos(z*2.05+x*.87-uTime*.47);
        lean=mix(.59+.34*wave+.22*curl+.165*(k-.5),
          .53*swell+.14*sin(x*1.24+uTime*1.2+z),lift);
        h*=1.+.14*sin(phase+.7)*(1.-lift);
        lean*=smoothstep(.0,.43,h)*(1.-.7*smoothstep(2.,3.4,z));
        lean-=.52*surge;
      lean-=.84*surge;
      lean+=.24*sin(crest*1.25)*smoothstep(1.,2.,-crest)*(1.-smoothstep(2.,7.,-crest));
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
      float reach=gait.w*(1.-smoothstep(.17,1.04,uPlayer.y+2.4));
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
      float bend=lean*(1.-.7*wake)+(spring*.65+push)*(1.-shoulder);
      float front=smoothstep(-.45,1.35,z);
      float rise=mix(h,min(h,.79+.32*k+.075*sin(k*36.)),front);
        rise=mix(rise,h,lift*.84);
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.285+.215*k+.103*sin(k*21.)+.138*max(0.,dz-.5);
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.39*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.38,3.08,z));
      rise=mix(rise,min(rise,.144+.15*z+.07*k),clear);
      // See the sand beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.72*fold;
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      // A fan of leaves grows from one small crown on the sloping bank.
      float bank=smoothstep(2.29,3.53,z);
      crown=vec2(position.x,bank);
      float ground=mix(foot.x,foot.y,position.x+.5);
      vec3 transformed=vec3(x+position.x*w,card.z+y*rise+(1.-y)*ground,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
        joint=y*(.44+.56*y);
        transformed.y+=rise*.37*y*(1.-y)*(1.-lift);
        // Keep the leaning tips off the shoulders of the party.
        float nearTip=x+joint*bend*min(1.35,h)*breeze.w-uPlayer.x;
        transformed.y-=max(0.,rise-.448)*y*smoothstep(.03,.6,z)*reach*
          (1.-smoothstep(.48,1.,abs(nearTip)))*.79;
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.055+.16*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
        if(tile==14.){
          float t=y*y;
          transformed.y=card.z+(1.47*y-2.11*t+1.84*t*lift)*h;
          transformed.x=x+position.x*w+y*h*(.33*lean+.24+.31*sin(x*3.));
          transformed.z=z+(1.-lift)*h*y*1.14;
          bank=0.;
          crown.y=0.;
        }
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=uNight;
      wet=1.-smoothstep(-.12,.15,transformed.y-surface);
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*(place==1?pool:1.);
      light_*=mix(shades[place],1.47,y)*mix(1.-.33*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.84+vec3(.09,.15,.082)*(.64+.36*y);
      light_*=mix(1.,.71+.38*y,bank);
        float glint=pow(max(0.,cos(phase*1.81+1.6*z+.53*k)),7.);
        light_*=vec3(1.13,.99,.89)*(.94+.26*sin(phase*1.7+.26*z))*(1.-.26*shelter);
        light_+=vec3(.38,.47,.55)*glint*y*(1.-shelter)*(1.-flood);
      emission=vec3(0.);
      if(tile<12. && uNight>.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=shine.y*glade*bud+shine.z*touch*(.48+.52*bud);
        vec3 hue=mix(vec3(.045,.86,.82),vec3(.09,.49,1.),smoothstep(.44,.94,drift_));
        hue=mix(hue,vec3(.54,.24,1.),smoothstep(.37,.95,sin(x*.97-z*.75+k)));
        emission=hue*uNight*light*1.28*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform float uBlood; uniform sampler2D garden; uniform vec3 leafTint,moonTint;`).replace('#include <color_fragment>',`
      // Keep high-contrast leaf edges soft against the distant reef.
      float bias=-.42;
      vec4 ink=texture2D(garden,tex,mix(bias,-.36,crown.y));
      // Thin the lower corners without stretching the painted veins.
      float base=abs(crown.x)*2.;
      ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
      // Let the sand show through the lowest leaves.
      float fringe=.092*sin(62.*crown.x+3.1*sin(27.*crown.x));
      ink.a*=mix(1.,smoothstep(.17,.51,stem+fringe),crown.y);
      if(ink.a<.14)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=leafTint*min(grey,.31);
      pigment=mix(pigment,leaf,shelter*.9);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.13,.22,.21);
      // Keep most of the travelling light up on the heads.
      float bloom=max(ink.r,ink.b);
      float tip=smoothstep(.58,.85,stem)*smoothstep(.043,.28,bloom)*smoothstep(-.018,.06,bloom-ink.g*.84);
      float silver=smoothstep(.02,.14,ink.r-ink.g*.84)*smoothstep(.48,.71,stem);
      vec3 colour=pigment*light_+bounce+silver*pigment*vec3(.17,.067,.018)*(1.-shelter);
        colour=mix(colour,vec3(grey)*light_,.046);
        float pearl=smoothstep(.19,.39,ink.r)*smoothstep(.05,.23,ink.b-ink.g*.83);
        colour+=vec3(.17,.24,.28)*pow(max(0.,grey),3.)*stem;
        colour=mix(colour,ink.rgb*vec3(.81,.75,.73),pearl*.79*(1.-shelter));
        tip=smoothstep(.32,.68,grey)*smoothstep(.42,.91,stem);
      if(moon>.001){
        vec3 lit=moonTint*(.014+.35*grey)*(.38+.62*stem);
        lit*=1.-.22*shelter;
        colour=mix(colour,lit,moon*(.65-.11*tip));
      }
      diffuseColor.rgb=mix(colour,colour*vec3(.42,.86,.98)+vec3(.004,.023,.042),wet)+emission*tip;
      // The portal moon colours the whole shore, even the low fronds.
      if(uBlood>0.){
        vec3 glow=emission*tip;
        float value=dot(diffuseColor.rgb-glow,vec3(.28,.55,.17));
        // The coast peaks at .58. Follow the teal corals and rose sand.
        float red=smoothstep(0.,.58,uBlood);
        float sky=smoothstep(.35,.91,stem*.72+grey*.47);
        vec3 dusk=mix(vec3(.32,.84,1.03),vec3(1.36,.63,.94),sky);
        diffuseColor.rgb=mix(diffuseColor.rgb,.79*value*dusk+.46*glow,.87*red);
      }
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.083,.65,ink.a);');
  };
  // The canal is opaque. Show the submerged tips through a separate,
  // faint projection on the surface, outside the mirror and depth buffer.
  const under=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,transparent:true,depthWrite:false});
  under.forceSinglePass=true;
  under.customProgramCacheKey=()=>'submergedGrass';
  under.onBeforeCompile=s=>{
    m.onBeforeCompile(s);
    s.vertexShader='varying float immersion;\n'+s.vertexShader.replace('#include <project_vertex>',`
      immersion=surface-transformed.y;
      float below=max(0.,immersion);
      vec2 eye=cameraPosition.xz-transformed.xz;
      transformed.xz+=normalize(eye)*(.87*below);
      transformed.x+=.052*sin(x*2.7+z*2.4+uTime*2.1)*min(1.,below*3.);
      transformed.y+=below+.006;
      #include <project_vertex>`);
    s.fragmentShader='varying float immersion;\n'+s.fragmentShader.replace('if(ink.a<.14)discard;',
      'if(ink.a<.14||immersion<0.||immersion>1.3)discard;')
      .replace('gl_FragColor.a=smoothstep(.083,.65,ink.a);',`
        float a=(1.-smoothstep(.0,1.3,immersion))*smoothstep(.34,.85,stem);
        gl_FragColor=vec4(diffuseColor.rgb*vec3(.48,.89,1.)+vec3(.0,.034,.054),.29*a*ink.a);`);
  };
  return {sheet,m,under};
}

export function plant(W,scene,groundAt,treeZ,shells){
  if(PHONE)return plantPhone(W,scene,groundAt,shells);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    surface:{value:low-.65},surgeX:{value:-100},
    moonTint:{value:new T.Vector3(...look.moon)},leafTint:{value:new T.Vector3(...look.leaf)}};
  const {sheet,m,under}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,groundAt,shells,(x,z,h,k,w,tile,y)=>{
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
        if(z<2.4)return [0,0];
        const at=t=>bankAt(x+w*(t-.5),z,groundAt)-y-.092;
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
      mesh.renderOrder=3;
      mesh.visible=false;
      sheet.part(mesh,spots);
      scene.add(mesh);
      const veil=new T.Mesh(g,under);
      veil.layers.set(1);
      veil.visible=veil.frustumCulled=false;
      scene.add(veil);
      patches.push({centre,mesh,veil});
    }
  }
  // The cuttable trees are placed by the game. Thin a shallow crescent on the road side of each trunk.
  const pieces=scatter(scene,u);
  const stand=W.trees;
  W.trees=(list,hidden)=>{
    stand(list,hidden);
    // Opening the title after a walk clears the coral list and skips graze.
    if(!list.length){
      for(const {mesh,veil} of patches)mesh.visible=veil.visible=false;
      pieces.hide();
    }
    const feet=list.map((t,i)=>[t.x/20,treeZ(rnd(i,60))]);
    for(const {centre,mesh} of patches){
      const close=feet.filter(([x])=>Math.abs(x-centre)<5);
      const {spot,card}=mesh.geometry.attributes;
      for(let i=0;i<spot.count;i++){
        const x=spot.getX(i),z=spot.getY(i);
        let room=1;
        if(z< -1.32)for(const [tx,tz] of close){
          const d=Math.hypot((tx-x)*1.37,(tz+.64-z)*.72);
          room=Math.min(room,.24+.76*smooth(.28,1.3,d));
        }
        card.setW(i,room);
      }
      card.needsUpdate=true;
    }
  };
  W.graze=(x,near,far=99)=>{
    for(const {centre,mesh} of patches)
      mesh.visible=state!=='title' && Math.abs(centre-x)<far+6 && centre+4>X(quay.end);
  };
  const trace=tracks(u,pieces);
  W.tracks=(dt,actors)=>{
    u.harvest.value=X(quay.end+SLIP)-.62;
    // uSea holds a slowly drying water mark. During ebb follow the surface itself.
    u.surface.value=W.canal.mesh.position.y;
    for(const {mesh,veil} of patches)veil.visible=mesh.visible && u.surface.value>low-.1;
    u.surgeX.value=sea.surge?X(sea.surge.x):-100;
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
    if(a.y>SEA-20)pieces.toss(a.x/20,z,4,0);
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
    return smooth(0,.84,Math.min(margin(x)+.75,x-uniforms.harvest.value));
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
    // The quay covers the entire sliding grid.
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
    const hero=shared.uPlayer.value;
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
    if((p.dodge>0&&!dodging&&(hero.y-low)<.5)||(airborne&&p.ground&&(hero.y-low)<.5)){
      const dir=p.dodge>0?p.dodgeDir:0;
      if(margin(hero.x)>-1)burst.set(hero.x,hero.z,0,dir);
      pieces.toss(hero.x,hero.z,margin(hero.x)>-1?22:8,dir);
    }
    airborne=!p.ground;dodging=p.dodge>0;
    if(nearby&&margin(hero.x)>-2&&(hero.y-low)<.52){
      const speed=Math.min(1,Math.abs(gait.y));
      const touch=reach*(1-T.MathUtils.smoothstep((hero.y-low),0,.52));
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
      if(y>low+1.28||margin(x)<-3||!a.root.visible)continue;
      const heavy=who.kind==='turtle'||who.kind==='hound', animal=who.kind==='hare'||who.kind==='deer';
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
    furrows(stamp,margin,()=>SEA);
    for(const a of arrows)if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.42,2.8,1,0,true);impact(a,.9);}
    for(const a of fallen){stamp(a.x/20,0,1,3,1,0,true);impact(a,0);}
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


// Short ballistic arcs. Retire a piece before it reaches the standing leaves again.
function scatter(scene,u){
  const count=80, g=new T.InstancedBufferGeometry();
  const births=new T.InstancedBufferAttribute(new Float32Array(count*4).fill(-10),4);
  const speeds=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
  g.setIndex([0,1,2,2,1,3]);
  g.setAttribute('startAt',births);
  g.setAttribute('speed',speeds);
  g.instanceCount=count;
  const m=new T.ShaderMaterial({
    uniforms:{...shared,garden:u.garden}, side:T.DoubleSide, alphaToCoverage:true,
    vertexShader:`
      attribute vec4 startAt,speed;
      varying vec2 tex;
      uniform float uTime;
      void main(){
        float t=uTime-startAt.z, k=speed.z;
        if(t<0.||t>.94){gl_Position=vec4(2.);return;}
        vec2 q=position.xy-vec2(0.,.5);
        tex=(vec2(6.+mod(startAt.w,2.),1.-floor(startAt.w*.5))+.5+.9*q)*.125;
        float a=t*(6.+k*8.)+k*24.;
        q*=speed.w*(1.-smoothstep(.59,.94,t));
        q.x*=.8*cos(a*1.41)+.2;
        q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
        vec3 p=vec3(startAt.x+speed.x*t+1.3*t*t,-1.71+t*(speed.y-5.8*t),startAt.y+.65*(k-.5));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(q,0.),1.);
      }`,
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D garden;
      uniform vec3 uSunCol;
      uniform float uNight;
      void main(){
        vec4 ink=texture2D(garden,tex);
        if(ink.a<.2)discard;
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.036,.32,.49),uNight),ink.a);
      }`
  });
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=false;
  mesh.layers.set(1);
  mesh.visible=false;
  scene.add(mesh);
  let seed=0, until=-1;
  const [amount,petal,scale]=look.flight;
  return {
    toss(x,z,n,dir){
      if(x<u.harvest.value||margin(x)<0||Math.abs(x-shared.uCam.value)>24)return;
      const t=shared.uTime.value;
      for(let j=0;j<Math.round(n*amount*.59);j++){
        const s=++seed,i=s%count,k=rnd(s,3);
        births.setXYZW(i,x+(rnd(s,6)-.5)*1.47,z,t,(rnd(s,1)<petal?0:2)+(k>.5?1:0));
        speeds.setXYZW(i,(rnd(s,4)-.5)*5+dir*1.65,3.4+2.1*rnd(s,5),k,(.091+.081*rnd(s,7))*scale);
      }
      births.needsUpdate=speeds.needsUpdate=true;
      until=t+.94;
    },
    hide(){until=-1;mesh.visible=false;},
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
