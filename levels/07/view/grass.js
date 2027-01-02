// Canyon of Twins. Wine plumes, silver sage and yucca.
import * as T from 'three';
import {shared, PHONE, letGo, spare, painting} from './mat.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

export const PHONE_GRASS = true;
const look = {
  height:[1,.94,1], density:[.74,.71,.76],
  tint:['#f5fcff','#f5fcff','#f5fcff'], shade:[.41,.4,.42],
  depth:[1.16,1.08,.82,.96], fill:[1.22,1.24,1.01,.71],
  size:[1.02,1.58,1.52,1.56,.95,.8], width:[1.3,1.59,1.55,1.42,1.05,1],
  flowers:.21, heads:.41, accents:.58, weights:[1.4,1.5,1.3,1.1],
  group:.92, drift:4.15, ribbon:1.55, clump:.72, gaps:.62,
  wind:[.31,1.04,14,.94], rim:.135, glow:.26, touch:.24, flight:[.69,.55,.95],
  straw:[.51,1.04,1.16], moon:[.49,.89,1.81], tips:[1.08,.41,.42],
};
const crossing = [[31,54],[64,84],[169,187]];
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

// Canyon ground. Sample the same diagonal even at the sharp drop to the river.
function surface(groundAt,xs,zs){
  return (x,z)=>{
    const i=Math.floor((x-xs[0])/1.6),j=zs.findIndex(v=>v>z)-1;
    const a=xs[i],b=zs[j],c=xs[i+1],d=zs[j+1];
    const u=(x-a)/(c-a),v=(z-b)/(d-b);
    const left=groundAt(a,d),right=groundAt(c,b);
    return u+v<1?groundAt(a,b)*(1-u-v)+left*v+right*u:
      groundAt(c,d)*(u+v-1)+left*(1-u)+right*(1-v);
  };
}

// Reserve the mouth of each hoop and the foot of the sandstone spurs.
function roomAt(x,z){
  const verge=smooth(.7,2.1,Math.abs(z)), rear=Math.max(0,-z-1.6);
  const road=Math.min(Math.abs(x-MERCHANT.x/20)-1.81,Math.abs(x-CAMP/20)-4.95,
    Math.abs(x-CHESTS[0].x/20)-.64,Math.abs(x-83.5)-1.55,Math.abs(x-186.5)-1.67,
    Math.abs(x-34.1)-1.46,Math.abs(x-167.5)-1.54);
  return smooth(-.12-.78*verge,1.49,road+.26*Math.sin(z*3)+rear*1.12);
}
function roots(place,ground,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed,x=lerp(a-pad,b+pad,rnd(n,1)),z=lerp(z0,z1,rnd(n,2));
      const back=zone===0, fringe=zone===3, k=rnd(n,3);
      const far=smooth(7,16,-z);
      const shoulder=smooth(.46,2.1,Math.abs(z));
      const end=Math.min(x-a,b-x)+.61*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const edge=smooth(-.62-pad*shoulder,2.46,end);
      const keep=Math.min(edge,roomAt(x,z))*(1-far*.87);
      // A desert plant grows in companies with a little sand between.
      const mass=fieldNoise(x*.65+.16*Math.sin(z*2),z*.49,66);
      const dry=l.gaps*(1-smooth(.22,.6,mass));
      if(keep<.028||rnd(n,4)>Math.sqrt(keep)*(1-dry))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=z<.35 && rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12+Math.floor(rnd(n,9)*2):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      // Preserve whole drifts behind the road, with gaps at the roots.
      if(z>1.3 && (tile===0 || tile===1 || tile===12) && rnd(n,22)<.38)continue;
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.82+.36*rnd(n,12))*(1+far*.46);
      const h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.74+.29*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.21+.79*keep**.81);
      const size=(1-.63*dry)*(.7+.3*keep);
      add(x,z,h*(1-.59*dry),k,w*size,tile,ground(x,z)-.046);
    }
  }
  strip(-18,-7,1.4,0,5);
  strip(-7,-1.45,2.85,0,3.7);
  strip(-1.45,1.35,3.55,1,.8);
  strip(1.35,1.99,2.85,2,2.25);
  strip(1.69,2.37,4.6,3,2.55);
  // The cut stones collect little fans of new growth along the seam.
  for(let i=0;i<(b-a+4)*13;i++){
    const n=++seed,x=a-2+(i+rnd(n,1))/13,k=rnd(n,2),z=1.36+.99*rnd(n,3);
    const patch=fieldNoise(x*.69,z*1.1,62);
    const keep=smooth(-1.85,2.4,Math.min(x-a,b-x)+.42*Math.sin(x*3+z))*
      roomAt(x,z)*(.34+.82*patch);
    if(rnd(n,4)>keep+.05 || keep<.45 || k<.4)continue;
    add(x,z,(.12+.26*k+.12*patch)*(.55+.45*keep),k,.51+.42*rnd(n,6),k<.58?12:14,ground(x,z)-.057);
  }
  // Isolated outliers lead into each stretch.
  for(const end of [a,b])for(let i=0;i<32;i++){
    const n=seed+2000+i+end*100, k=rnd(n,4), t=rnd(n,2);
    const x=end+(end===a?-1:1)*(3.1*t-1.7), z=(i%2?1:-1)*(.87+1.01*rnd(n,3)+.25*t);
    if(roomAt(x,z)<.68 || LINES.some(v=>Math.abs(x-v/20)<1.9))continue;
    add(x,z,(.26+.32*k)*(1-.32*t)*l.height[place],k,.44,12+(i%2),ground(x,z)-.045);
  }
}

// PHONE: begin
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

// Remove the old tufts before their geometry is made.
export function clearScrub(list){
  let n=0;
  for(const item of list)if(margin(item.x)<0)list[n++]=item;
  list.length=n;
}

function phoneRoots(place,ground,rows){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  // Stagger both axes. The same dry pockets run through several depths.
  function drift(z0,z1,rate,under=false){
    const step=1/rate;
    for(let at=a-1.6;at<b+1.6;at+=step){
      const n=++seed, k=rnd(n,3), x=at+step*rnd(n,1), z=lerp(z0,z1,rnd(n,2));
      const end=margin(x)+.61*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const keep=Math.min(smooth(-.85,2.46,end),roomAt(x,z));
      const mass=fieldNoise(x*.65+.16*Math.sin(z*2),z*.49,66);
      const dry=l.gaps*(1-smooth(.22,.6,mass));
      if(keep<.07||rnd(n,4)>Math.sqrt(keep)*(1-.8*dry))continue;
      // Leave slanting channels of sand between the fans on the bank.
      const near=smooth(.15,1.81,z);
      const channel=smooth(.34,.69,fieldNoise((x+1.53*z)*.64,z*.41,95));
      if(rnd(n,17)<near*(.06+.9*channel))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=!under && z<-.65 && rnd(n,5)<chance && rnd(n,6)<.47+.53*keep;
      const accent=z< -2.35 && rnd(n,7)<l.accents;
      const bank=z>1.65;
      const tile=under?Math.floor(k*2):bloom?(accent?8:4)+colour(x,z,rnd(n,10)):
        bank?(k<.48?12:k<.87?3:14):
        rnd(n,8)<l.heads?3:Math.floor(rnd(n,11)*3);
      const sage=tile<2||tile===12;
      const high=smooth(-.32,2.25,-z+.61*(mass-.5)), far=smooth(2,7,-z);
      const lush=fieldNoise(x*.51,z*.61,48);
      const growth=(.55+.55*lush+.4*rnd(n,13))*(.33+.67*keep)*(1-.39*dry);
      const tall=sage?1.12:bloom?(accent?2.75:2.22):tile===2?1.48:2.14;
      const low=sage?.68:.84;
      const h=lerp(low,tall,high)*l.height[place]*(1+.17*far)*growth
        *(1-.37*smooth(1.18,2.37,z))*(1-.22*near*channel);
      const w=lerp(sage?.79:.81,sage?1.34:bloom?1.26:1.55,high)
        *(.78+.44*rnd(n,12))*(.56+.44*keep)*(1-.36*dry)*(1+.17*far);
      // A small tuft reads best beside a larger neighbour of another colour.
      if(bank && h<.33)continue;
      rows.push([x,z,h,k,w,tile,ground(x,z)-.053]);
      if(bank && channel<.49 && rnd(n,15)<.44){
        const dx=(k>.5?1:-1)*.39, dz=-.18-.32*rnd(n,18);
        const tx=x+dx,tz=z+dz;
        if(roomAt(tx,tz)>.58)rows.push([tx,tz,h*.83,rnd(n,19),w*.84,sage?3:12,ground(tx,tz)-.055]);
      }
    }
  }
  drift(-7.55,-4.65,3.8);
  drift(-4.65,-2.16,5.3);
  drift(-2.16,-.54,5.8);
  drift(-.54,.81,4.7);
  drift(.81,1.79,4.4);
  drift(1.79,2.37,6.6);
  drift(-1.32,-.16,2.25,true);
}

function plantPhone(W,scene,ground){
  const sheet=bladeSheet({scene,uniforms:shared,faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,.68*spot.z,spot.y);'});
  const harvest={value:0};
  const vary='varying vec2 tex; varying vec3 light_,sky;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,garden:{value:atlas},
      tints:{value:look.tint.map(c=>new T.Color(c))}},
    userData:{blades:true},blending:T.NoBlending,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL}
      attribute vec4 spot,card;
      uniform float uTime,uWind,uNight,harvest;
      uniform vec3 uPlayer,uSunCol,uSunDir,tints[3];
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float w=card.x,tile=card.y,y=position.y;
        int place=x<59.?0:x<120.?1:2;
        float wild=smoothstep(-.45,.64,x-harvest-k*.5);
        if(wild<.001){gl_Position=vec4(2.,2.,2.,1.);return;}

        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.28};
        float wave=sin(phase+.78*sin(z*.56+x*.135-uTime*.13));
        wave*=.37+.63*smoothstep(.35,1.35,h);
        wave*=1.-.72*smoothstep(2.,7.,-z);
        float lean=.055+(k-.5)*.27+wave*uWind*${look.wind[0]*1.65};
        // Make room along the sightline even at the edge of the screen.
        vec2 d=spot.xy-uPlayer.xz;
        float reach=1.-smoothstep(.17,1.04,uPlayer.y);
        float ray=d.x+(x-cameraPosition.x)*d.y/max(4.,cameraPosition.z-z);
        float space=reach*(1.-smoothstep(.45,1.64,abs(ray+.19*lean)));
        float fold=space*(1.-smoothstep(1.,3.35,abs(d.y)));
        float bend=lean*(1.-.7*fold)+.61*fold*clamp(d.x*1.6,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        float joint=y*(.35+.65*y);
        float rise=h*(.23+.77*wild)*(1.-.46*fold-.21*bend*bend);
        vec3 p=vec3(x+position.x*w,card.z+y*rise,z);
        p.x+=joint*bend*min(1.35,h);
        // Keep the roots in the soil. Give raised tips the depth of the
        // far shoulder along this same ray so feet and coins show through.
        if(z> -1.8){
          float clear=.025+.011*z+.006*k;
          float push=min((z+1.66-.08*z)/max(4.,cameraPosition.z-z),max(0.,p.y-clear)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
        vec3 sun=bladeOf().rgb;
        float pool=place==1?.84+.16*sin(.96*x+sin(z*1.6)+z*.74):1.;
        light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.09*wave)*pool;
        light_*=mix(card.w*.8,1.15,y);
        light_+=uSunCol*${look.rim*.78}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        float shelter=space*(1.-smoothstep(-.25,.78,z));
        // Shade the heads behind the face and catch reflected light below it.
        float level=card.z+y*rise-z*cameraPosition.y/max(5.,cameraPosition.z);
        float head=smoothstep(.71,1.4,level);
        light_*=1.-(.2+.54*head)*shelter;
        light_+=vec3(.39,.34,.3)*shelter*(1.-head);
        // The blue leaves hold cool light. Only the seed heads turn rose.
        bool sage=tile<2.||tile==12.;
        bool bell=tile>=4.&&tile<12.&&tile!=6.&&tile!=10.;
        float shore=smoothstep(.15,2.3,z);
        float shade=1.-.2*shore-.12*smoothstep(3.,7.,-z);
        vec3 moon=vec3(${look.moon})*vec3(.86,.64,.59);
        if(bell)moon=vec3(1.06,1.,1.43);
        else if(!sage){
          // Keep the plumes wine red in shade, copper where the sun reaches them.
          light_*=mix(vec3(.74,.87,.88),vec3(.88,1.07,.97),y*k);
          moon=mix(vec3(1.04,.49,.59),vec3(1.52,.68,.78),y*y);
        }
        sky=moon*uNight*(.41+.59*y)*(1.-.61*head*shelter)*shade;
        light_*=(1.-.87*uNight)*shade;
        sky+=vec3(.22,.37,.45)*shelter*(1.-head);
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,.04);
        if(ink.a<.34)discard;
        float grey=dot(ink.rgb,vec3(.27,.58,.15));
        vec3 c=mix(ink.rgb,vec3(grey),.08)*light_+sky*(.01+.32*grey);
        gl_FragColor=vec4(c,1.);
      }`
  });

  // One indexed bunch. Fit the shoulders and tips to each painted shape.
  const rows=[],roots=[],spots=[],cards=[],points=[],indices=[],cuts=[];
  for(let i=0;i<crossing.length;i++)phoneRoots(i,ground,rows);
  rows.sort((a,b)=>Math.floor(a[0])-Math.floor(b[0])||b[1]-a[1]);
  for(const [x,z,h,k,w,tile,foot] of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    const i=points.length/3, sage=tile<2||tile===12;
    const bell=tile>=4&&tile<12&&tile!==6&&tile!==10;
    spots.push(x,z,h,k);
    const base=bell?.36:.13, top=sage?.26:bell?.14:tile===3?.34:.17;
    const middle=sage?.47:bell?.34:.42;
    for(const [y,r] of [[0,base],[middle,.5],[1,top]]){
      for(const side of [-1,1]){
        points.push(side*r,y,0);
        roots.push(x,z,h,k);
        cards.push(w,tile,foot,look.shade[x<59?0:x<120?1:2]);
      }
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5);
  }
  cuts.push(indices.length);
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('card',new T.Float32BufferAttribute(cards,4));
  g.setAttribute('spot',new T.Float32BufferAttribute(roots,4));
  g.userData.corners=6;
  g.instanceCount=rows.length;
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false;
  mesh.layers.set(1);
  mesh.renderOrder=2;
  mesh.userData.span3=[-7.55,2.38];
  sheet.part(mesh,spots);
  scene.add(mesh);

  const graze=W.graze;
  const at=x=>cuts[Math.max(0,Math.min(cuts.length-1,Math.floor(x)))];
  W.graze=(x,near=99,far)=>{
    graze(x,near,far);
    const start=at(Math.max(x-near-3,harvest.value-1)),end=at(x+near+4);
    mesh.visible=end>start;
    g.setDrawRange(start,Math.max(0,end-start));
  };
  W.tracks=(dt)=>{
    airflow(dt,margin);
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>w.x===edge*20);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
  };
}
// PHONE: end

// Light once per clump, including moving shadows.
function leaves(scene,u){
  // The shadow of a moving figure must reach adjoining patches in the same frame.
  const sheet=bladeSheet({scene,uniforms:{...shared,uLightTick:shared.uTime},faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'uniform float uLightTick;',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,.68*spot.z,spot.y);'});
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
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon; varying vec3 rimLight; varying vec2 crown;';
  m.customProgramCacheKey=()=>'canyonGrass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst;
      uniform vec2 cutSize;
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      if(cut>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      h=mix(h,cutSize.y*(1.24+.83*k),cut);
      float phase=(x+.46*z)*6.283/breeze.z-uTime*breeze.y*.81+.78*sin(z*.56+x*.135-uTime*.19);
      // Shelter the far slopes. Subpixel leaves there should read as one mass.
      float wave=(sin(phase)+.09*sin(phase*2.+.48))*(1.-.79*smoothstep(1.,11.,-z));
      // Only the tall free tips catch the whole gust.
      wave*=.45+.55*smoothstep(.35,1.22,h);
      float lean=.055+(k-.5)*.27+wave*uWind*2.08*breeze.x;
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
      float reach=gait.w*(1.-smoothstep(.17,1.04,uPlayer.y));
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
      float front=smoothstep(-.67,.99,z);
      float rise=mix(h,min(h,.61+.17*k),front);
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.43+.11*k+.16*smoothstep(.86,1.,k)+.13*max(0.,dz-.5);
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.58*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.115+.106*z+.09*k),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.68*fold;
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      // A fan of leaves grows from one small crown on the sloping bank.
      float bank=smoothstep(1.62,2.35,z);
      crown=vec2(position.x,bank);

      vec3 transformed=vec3(x+position.x*w,card.z+y*rise,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(-.17*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.055+.16*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=uNight;
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*(place==1?pool:1.);
      light_*=mix(shades[place],1.15,y)*mix(1.-.27*shelter,.84,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      // Open the silhouette behind pale hair and keep reflected light on
      // the stems beside dark boots, even in the trees' shadow.
      float level=transformed.y-z*cameraPosition.y/max(5.,cameraPosition.z);
      float head=smoothstep(.73,1.42,level);
      light_*=1.-.55*head*shelter;
      light_+=vec3(.31,.28,.26)*shelter*(1.-head)*(.92-.68*moon);
      light_*=mix(1.,.71+.38*y,bank);
      emission=vec3(0.);
      if(tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=(.045+.53*shine.y)*glade*bud+(.10+.58*shine.z)*touch*(.48+.52*bud);
        emission=vec3(${look.tips})*uNight*light*(1.-.86*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform float uNight;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      // Short blades on the bank are close enough to see their veins.
      float bias=-.43+.51*smoothstep(3.2,10.,footprint);
      vec4 ink=texture2D(garden,tex,mix(bias,-.34,crown.y));
      // Thin the lower corners without stretching the painted veins.
      float base=abs(crown.x)*2.;
      ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
      // Let the real soil and turf show through the lowest leaves.
      float fringe=.092*sin(62.*crown.x+3.1*sin(27.*crown.x));
      ink.a*=smoothstep(.025,.19,stem+fringe);
      if(ink.a<.14)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=vec3(${look.straw})*min(grey,.32);
      pigment=mix(pigment,leaf,shelter*.9);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.42,.31,.16);
      // The top of a green fern is still a leaf. Only warm seeds or
      // coloured petals get the travelling light.
      float bloom=max(ink.r,ink.b);
      float tip=smoothstep(.56,.85,stem)*smoothstep(.043,.28,bloom)*smoothstep(-.018,.06,bloom-ink.g*.84);
      vec3 colour=pigment*light_+bounce;
      if(moon>.001){
        vec3 lit=vec3(${look.moon})*(.009+.30*grey)*(.36+.64*stem);
        // Bells hold a warmer silver light than the blue shrub beneath them.
        float bell=smoothstep(.32,.54,ink.g);
        lit=mix(lit,mix(vec3(1.39,.19,.35),vec3(1.94,.56,.67),tip*tip)*(.018+.38*grey),smoothstep(.024,.135,ink.r-ink.g)*(1.-shelter));
        lit=mix(lit,vec3(.4,.36,.53)*(.42+.75*grey),bell*tip*(1.-shelter));
        lit*=1.-.31*shelter;
        colour=mix(colour,lit,moon*.97);
      }
      diffuseColor.rgb=colour+emission*tip;
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.055,.81,ink.a);');
  };
  return {sheet,m};
}

export function plant(W,scene,groundAt,treeZ,xs,zs){
  const ground=surface(groundAt,xs,zs);
  if(PHONE)return plantPhone(W,scene,ground);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    cutSize:{value:new T.Vector2(.78*look.width[5],.26*look.size[5])}};
  const {sheet,m}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,ground,(x,z,h,k,w,tile,y)=>{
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
  // The cuttable trees are placed by the game. Thin a shallow crescent on the road side of each trunk.
  const stand=W.trees;
  W.trees=(list,hidden)=>{
    stand(list,hidden);
    const feet=list.map((t,i)=>[t.x/20,treeZ(t.x,rnd(i,60))]);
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
  const graze=W.graze;
  W.graze=(x,near,far=99)=>{
    graze(x,near,far);
    for(const {centre,mesh} of patches)mesh.visible=Math.abs(centre-x)<far+9;
  };
  const trace=tracks(u,scatter(scene,u));
  W.tracks=(dt,actors)=>{
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>w.x===edge*20);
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
    if(a.y>295)pieces.toss(a.x/20,z,4,0);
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
    return smooth(0,.74,margin(x)+.75)*roomAt(x,0);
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
    if((p.dodge>0&&!dodging&&hero.y<.5)||(airborne&&p.ground&&hero.y<.5)){
      const dir=p.dodge>0?p.dodgeDir:0;
      if(reach>0)burst.set(hero.x,hero.z,0,dir);
      pieces.toss(hero.x,hero.z,margin(hero.x)>-1?22:8,dir);
    }
    airborne=!p.ground;dodging=p.dodge>0;
    if(nearby&&margin(hero.x)>-2&&hero.y<.52){
      const speed=Math.min(1,Math.abs(gait.y));
      const touch=reach*(1-T.MathUtils.smoothstep(hero.y,0,.52));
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
      if(y>.74||margin(x)<-3||!a.root.visible)continue;
      const heavy=who.kind==='crab'||who.kind==='coil', animal=['hopper','lizard','hare','deer'].includes(who.kind);
      if(who.mode==='act'&&(next.get(who)||0)<shared.uTime.value){
        pieces.toss(x,z,heavy?7:4,who.face||0);
        next.set(who,shared.uTime.value+.22);
      }
      // Light footsteps ripple the tips. Only a charge should flatten
      // the entire lane and snap it back as the last soldier passes.
      const light=who.kind==='kip'||who.kind==='knight';
      const weight=light?.92:1, push=(who.face||0)*(light?.36:1);
      stamp(x,z,heavy?2.45:1.55,2.1,weight,.48*push,true,light?1.32:1.56);
      stamp(x,.74,heavy?2.46:1.5,2.17,weight,.28*push,true,light?1.32:1.56);
      if(animal)stamp(x,-1,1.58,3.2,1,0,true);
    }
    for(const c of coins)stamp(c.x/20,.94,1.25,2.6,1,0,true);
    for(const c of chests)if(c.y>=300)stamp(c.x/20,0,1.76,3.8,1,0,true);
    furrows(stamp,margin);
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
        vec3 p=vec3(startAt.x+speed.x*t+1.3*t*t,.69+t*(speed.y-5.8*t),startAt.y+.65*(k-.5));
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
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.025,.1,.18),uNight),ink.a);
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
      if(x<u.harvest.value||roomAt(x,z)<.25||margin(x)<0||Math.abs(x-shared.uCam.value)>24)return;
      const t=shared.uTime.value;
      for(let j=0;j<Math.round(n*amount*.59);j++){
        const s=++seed,i=s%count,k=rnd(s,3);
        births.setXYZW(i,x+(rnd(s,6)-.5)*1.47,z,t,(rnd(s,1)<petal?0:2)+(k>.5?1:0));
        speeds.setXYZW(i,(rnd(s,4)-.5)*5+dir*1.65,3.4+2.1*rnd(s,5),k,(.091+.081*rnd(s,7))*scale);
      }
      births.needsUpdate=speeds.needsUpdate=true;
      until=t+.94;
    },
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
