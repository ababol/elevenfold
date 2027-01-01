// The Last Hunt. Root placement and colours belong to the park.
// Light, contact grid and springs follow the Glasshouse meadow.
import * as T from 'three';
import {shared, PHONE, letGo, spare, painting} from './mat.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

export const PHONE_GRASS = true;

const look = {
  height:[1,.97,1], density:[.61,.62,.62],
  tint:['#ffe6e3','#ffe8eb','#ffdde5'], shade:[.39,.38,.43],
  depth:[1.29,1.04,.89,.93], fill:[.85,.89,.76,.83],
  size:[.92,1.45,1.45,1.47,1.07,.8], width:[1.16,1.41,2.13,2.18,1.04,.85],
  flowers:.234, heads:.039, accents:.54, weights:[2.1,3.8,1.8,.66],
  group:.65, drift:3.85, ribbon:1.75, clump:.65,
  wind:[.34,.73,19,1.1], rim:.11, glow:.16, touch:.24, flight:[.81,.42,1.08],
  pressed:'#b09a58', moonLeaf:'#9b6178', moonBud:'#ffd2c9',
};
const crossing = [[31,54],[64,84],[154,173]];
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

// Keep the sandy path between the stall and its customers, and at the chest.
function clearance(x){
  return Math.min(Math.abs(x-MERCHANT.x/20)-2.15,Math.abs(x-CAMP/20)-5,
    Math.abs(x-CHESTS[0].x/20)-.54,Math.abs(x-LINES[1]/20)-1.9);
}
function roomAt(x,z){
  let room=1;
  for(const [tx,tz,r] of [[44,-8.6,2.5],[68,-5.6,2.3],[74,-7.4,2.6],[159.8,-13,4.1],[172.3,-5.7,2.5],[150,-5.7,2.4]]){
    room=Math.min(room,.11+.89*smooth(r-1,r+1.3,Math.hypot(x-tx,(z-tz)*.76)));
  }
  return room;
}
function roots(place,groundAt,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed, x=lerp(a-pad,b+pad,rnd(n,1)), z=lerp(z0,z1,rnd(n,2));
      const y=groundAt(x,z);
      const back=zone===0, fringe=zone===3, k=rnd(n,3);
      const far=smooth(7,16,-z);
      const shoulder=smooth(.6,2.,Math.abs(z));
      const end=Math.min(x-a,b-x)+.66*Math.sin(z*1.72+x*.36)+1.08*(k-.5);
      const edge=smooth(-.52-pad*shoulder,2.88,end);
      const gap=smooth(-.28-.75*shoulder,1.88,clearance(x)+.3*Math.sin(z*3)+Math.max(0,-z-1.6)*1.3);
      // Skirt the tents, wagon wheels and fountain basins.
      const room=back?roomAt(x,z):1;
      const keep=Math.min(edge,gap,room)*(1-far*.92);
      if(keep<.045||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe||keep<.32?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=kind===4?(rnd(n,9)<.33*keep?13:12):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      const h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.74+.29*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.17+.83*keep**.96);
      // The stone curb begins at 2.3. Sink a ragged fringe into the last
      // sloping triangle of the ride, leaving the spouts and copper trim bare.
      const lip=smooth(1.48,2.22,z);
      add(x,z,h*(1-.28*lip),k,w*(1-.22*lip),tile,y-.065-.035*lip);
    }
  }
  strip(-15,-6.5,1.88,0,4.75);
  strip(-6.5,-1.45,3.54,0,3.6);
  strip(-1.45,1.36,5.25,1,.64);
  strip(1.36,1.97,6,2,1.9);
  strip(1.42,2.15,6.8,3,2.5);
  for(const end of [a,b])for(let i=0;i<54;i++){
    const n=seed+2000+i+end*100, k=rnd(n,4), t=rnd(n,2);
    const x=end+(end===a?-1:1)*(3.1*t-1.7), z=(i%2?1:-1)*(.87+1.01*rnd(n,3)+.19*t);
    if(clearance(x)<-.74||Math.abs(x-28)<1.36||Math.abs(x-175)<1.5)continue;
    const bloom=i%4===0;
    add(x,z,(.26+.32*k)*(1-.32*t)*l.height[place],k,bloom?.43:.47,
      bloom?4+colour(x,z,rnd(n,6)):12+(i%2),groundAt(x,z)-.06);
  }
}

// Light once per clump, including cast shadows and the park lanterns.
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
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon, petals, low, mist; varying vec3 rimLight;';
  m.customProgramCacheKey=()=>'huntGrass';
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
      float cut=1.-smoothstep(-.7,1.85,x-harvest-k*.61);
      if(cut>.999){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      h=mix(h,cutSize.y*(1.24+.83*k),cut);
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
      float party=max(track.a,lane*(1.-smoothstep(3.2,6.,-z)));
      float spring=track.g*2.-1.004;
      float dx=x-uPlayer.x, dz=z-uPlayer.z;
      float reach=gait.w*(1.-smoothstep(.17,1.04,uPlayer.y));
      float side=dx-.11*gait.x;
      // Look down the camera ray so the flowers at head height
      // fall behind the same opening, including at the sides of the road.
      float ray=dx+(x-cameraPosition.x)*dz/max(4.,cameraPosition.z-z);
      float back=reach*(1.-smoothstep(.56,1.36,abs(ray+.19*lean)))*(1.-smoothstep(5.1,9.7,-dz));
      float bowl=(1.-smoothstep(.27,1.39,length(vec2(side,dz*.73))))*reach;
      float lip=(1.-smoothstep(.33,1.11,abs(side)))*smoothstep(-.25,.63,dz)*reach;
      float live=max(track.a,max(bowl,lip));
      // Leave a low, unbroken rim on the bank, even when a party passes.
      float shoulder=smoothstep(.66,1.85,z);
      float wake=max(live,press*.86)*(1.-.93*shoulder);
      wake*=mix(.94,1.,k);
      float ring=length(vec2(x-burst.x-.35*burst.w,z-burst.y)*vec2(.79,.6))-burst.z*4.;
      float pulse=(1.-smoothstep(0.,.69,abs(ring)))*(1.-smoothstep(0.,.93,burst.z));
      float push=(.64*bowl+.27*lip)*clamp(side*2.,-1.,1.)+.38*pulse*sign(x-burst.x);
      float bend=lean*(1.-.7*wake)+(spring*.65+push)*(1.-shoulder);
      float front=smoothstep(-.45,1.35,z);
      float rise=mix(h,min(h,.91+.14*k),front);
      // The well-trodden centre of the ride is lower than the two verges.
      rise*=.86+.14*smoothstep(.22,1.24,abs(z));
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.445+.10*k+.15*smoothstep(.86,1.,k)+.14*max(0.,dz-.5);
      knee*=1.-.19*uNight;
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.13+.14*z+.1*k),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.85*fold;
      float tread=(1.-smoothstep(1.05,2.65,abs(dz)))*back;
      rise*=1.-.78*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      float bank=smoothstep(1.5,2.15,z);
      vec3 transformed=vec3(x+position.x*w,card.z+y*rise,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.04+.095*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      // Light reflected from the sandy ride under dark boots. Leave
      // the higher stems in shade behind faces and arrow shafts.
      float level=transformed.y-z*cameraPosition.y/max(5.,cameraPosition.z);
      low=1.-smoothstep(.48,1.07,level);
      moon=uNight;
      // Thin veils at the foot of the stems. Keep the path and the
      // foreground clear, even if a figure stands still in the mist.
      float fog=.5+.3*sin(.68*x+z*.86-uTime*.25)+.2*sin(x*1.07+z*.48-uTime*.31);
      mist=(.10+.35*fog)*smoothstep(.23,3.8,-z)*(1.-shelter)
        *(1.-smoothstep(.21,.89,transformed.y))*(1.-cut);
      petals=step(3.5,tile)*step(tile,11.5)+step(12.5,tile)*step(tile,13.5);
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool;
      light_*=mix(shades[place],1.15,y)*mix(1.-.21*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      light_*=mix(1.,.86+.15*y,bank);
      emission=vec3(0.);
      if(tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=(.085+.63*shine.y)*glade*bud+(.15+.65*shine.z)*touch*(.48+.52*bud);
        vec3 hue=mix(vec3(.26,.55,.72),vec3(.51,.32,.82),petals);
        emission=hue*uNight*light*.53*(1.-.95*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform float uNight; uniform vec3 pressed,moonLeaf,moonBud;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      float bias=-.62+.81*smoothstep(6.,21.,footprint);
      vec4 ink=texture2D(garden,tex,bias);
      if(ink.a<.14)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=pressed*(.115+min(.45,grey*1.5));
      pigment=mix(pigment,leaf,shelter*.94);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.42,.31,.16);
      // The top of a green fern is still a leaf. Only warm seeds or
      // coloured petals get the travelling light.
      float bloom=max(ink.r,ink.b);
      float tip=smoothstep(.58,.85,stem)*smoothstep(.043,.28,bloom)*smoothstep(-.018,.06,bloom-ink.g*.84);
      float flower=petals*tip;
      vec3 colour=pigment*light_+bounce;
      colour+=vec3(.28,.26,.16)*flower*pigment*(1.-shelter)*(1.-moon);
      if(moon>.001){
        // Skylight still picks out the ribs of leaves below the blooms.
        float value=dot(colour,vec3(.24,.57,.19));
        vec3 cool=mix(moonLeaf,moonBud,flower*(1.-shelter));
        cool=mix(cool,vec3(.57,.36,.4),tip*(1.-petals)*.67*(1.-shelter));
        vec3 lit=cool*(.052+.97*grey+.49*value+.083*flower*(1.-shelter))*(.5+.5*stem);
        lit*=1.-.18*shelter;
        colour=mix(colour,lit,moon*.92);
      }
      vec3 straw=mix(pressed,moonLeaf*.14,moon);
      colour=mix(colour,colour*(.15+.41*low+.24*moon)+low*straw*(.36+1.03*grey),shelter);
      colour=mix(colour,mix(vec3(.67,.54,.39),vec3(.2,.103,.155),moon),mist);
      diffuseColor.rgb=colour+emission*tip;
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.055,.81,ink.a);');
  };
  return {sheet,m};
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

// The title looks straight into the second field. Save its old plants
// separately, so none of their triangles enter a game picture.
export function clearRide(W,scene,many,solid,centre,back,stars){
  const [a,b]=crossing[1];
  W.titleVerge ||= [];
  for(const patch of [back,stars])for(const name in patch){
    const old=patch[name].filter(o=>o.x>=a && o.x<=b);
    patch[name]=patch[name].filter(o=>margin(o.x)<0);
    if(!old.length)continue;
    const g=many(name,old,0,{solid});
    if(patch===stars)g.traverse(m=>m.layers.set(1));
    g.visible=false;
    scene.add(g);
    W.titleVerge.push({g,centre,r:patch===back?36:30});
  }
}

function phoneRoots(place,groundAt,add){
  const [a,b]=crossing[place],l=look;
  let seed=place*100000;
  // Scatter roots through overlapping depths. The rise follows the hill,
  // with hollows shared by neighbouring stems.
  function drift(lo,hi,step,flowers,scale){
    for(let at=a-1.6;at<b+1.6;at+=step){
      const n=++seed,k=rnd(n,3),x=at+step*rnd(n,1),z=lerp(lo,hi,rnd(n,2));
      const shoulder=smooth(.6,2,Math.abs(z));
      const dist=margin(x),edge=dist+.66*Math.sin(z*1.72+x*.36)+1.08*(k-.5);
      const gap=clearance(x)+.3*Math.sin(z*3)+Math.max(0,-z-1.6)*1.3;
      // No tall heads above the awning or against the chest.
      const stall=smooth(1.7,3.55,Math.abs(x-MERCHANT.x/20));
      const chest=smooth(.52,1.94,Math.abs(x-CHESTS[0].x/20));
      const keep=Math.min(stall,.27+.73*chest,smooth(-.52-shoulder,2.88,edge),
        smooth(-.28-.75*shoulder,1.88,gap),z< -1.45?roomAt(x,z):1);
      if(dist< -1||keep<.055||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=keep>.46 && z<1.78 && rnd(n,5)<chance;
      const accent=z< -2.35 && rnd(n,7)<l.accents;
      const kind=bloom?(accent?3:2):z>1.59||keep<.32?4:rnd(n,8)<l.heads?1:0;
      const tile=bloom?(accent?8:4)+colour(x,z,rnd(n,10)):
        kind===4?12+Math.floor(k*3):kind===1?3:Math.floor(rnd(n,11)*3);
      const lush=fieldNoise(x*.51,z*.61,48);
      // Break up the near edge into little islands of upright grass.
      const verge=smooth(.38,2.08,z);
      const tuft=smooth(.24,.74,fieldNoise(x*.76,z*.65,27));
      if(rnd(n,15)>1-verge*(.93-.88*tuft))continue;
      const growth=(.57+.52*lush+.38*rnd(n,13))*(.2+.8*keep);
      const depth=smooth(.7,5.6,-z),lip=smooth(1.38,2.22,z);
      const tall=bloom?lerp(1.36,2.72,smooth(.25,5.4,-z))+.29*accent:lerp(1.09,1.7,depth);
      const h=tall*scale*growth*l.height[place]*(kind===1?1.38:1)*(1-.21*lip);
      if(h<.38+.23*verge)continue;
      // Preserve the shape of the crown even on a short stalk.
      const width=l.width[kind]*(bloom?.86:1.05)*(.86+.29*rnd(n,12));
      const w=Math.min(width*(.64+.36*keep)*(1+.14*depth-.18*lip),h*(bloom?1.09:1.24));
      add(x,z,h,k,w,tile,groundAt(x,z)-.06-.035*lip);
    }
  }
  drift(-7.55,-4.1,.39,.43,1);
  drift(-5.4,-1.62,.29,.39,1.04);
  drift(-2.5,-.14,.21,.2,1.1);
  drift(-1.06,1.26,.22,.1,.91);
  drift(.47,1.96,.19,.13,1.02);
  drift(1.1,2.08,.27,0,1.02);
}

function plantPhone(W,scene,groundAt){
  const sheet=bladeSheet({scene,uniforms:shared,faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,.68*spot.z,spot.y);'});
  const harvest={value:0},party=new Float32Array(8);
  const vary='varying vec2 tex; varying vec3 light_,sky;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,party:{value:party},garden:{value:atlas},
      tints:{value:look.tint.map(c=>new T.Color(c))},shades:{value:new T.Vector3(...look.shade)},
      moonLeaf:{value:new T.Color(look.moonLeaf)},moonBud:{value:new T.Color(look.moonBud)}},
    userData:{blades:true},blending:T.NoBlending,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL}
      attribute vec4 spot;
      attribute vec3 card;
      uniform float harvest,uTime,uWind,uNight;
      uniform vec4 party[2];
      uniform vec3 uSunCol,uSunDir,uPlayer,tints[3],shades,moonLeaf,moonBud,uHuntTone;
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float w=card.x,tile=card.y,y=position.y;
        int place=x<59.?0:x<120.?1:2;
        float wild=smoothstep(-.7,1.85,x-harvest-k*.61);
        if(wild<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.31};
        float wave=sin(phase+.78*sin(z*.56+x*.135-uTime*.14));
        wave*=(.45+.55*smoothstep(.35,1.22,h))*(1.-.75*smoothstep(1.,8.,-z));
        float lean=.08+(k-.5)*.39+wave*uWind*${look.wind[0]*1.24};
        // Open the field along the line of sight as well as at the feet.
        vec2 d=spot.xy-uPlayer.xz;
        float ray=d.x+(x-cameraPosition.x)*d.y/max(4.,cameraPosition.z-z);
        float space=(1.-smoothstep(.2,1.12,uPlayer.y))*(1.-smoothstep(.54,1.75,abs(ray+.19*lean)));
        float road=x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z);
        vec4 dist=min(abs(road-party[0]),abs(road-party[1]));
        float gap=min(min(dist.x,dist.y),min(dist.z,dist.w));
        float pass=(1.-smoothstep(.52,1.94,gap))*(1.-smoothstep(2.4,5.6,-z));
        float fold=space*(1.-smoothstep(.85,3.55,abs(d.y)));
        float bend=lean*(1.-.7*fold)+.63*fold*clamp(d.x*1.6,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        // A passing group shades distant flowers but only bends nearby grass.
        float tread=max(fold*.89,pass*(1.-smoothstep(.96,2.1,z)));
        float press=max(fold*.89,.64*tread*(1.-smoothstep(.52,1.96,-z)));
        float rise=h*(.22+.78*wild)*(1.-.66*press-.18*bend*bend);
        w*=1.-.41*press;
        vec3 p=vec3(x+position.x*w,card.z+y*rise,z);
        p.x+=y*(.35+.65*y)*bend*min(1.35,h);
        // Keep the projection but put the tips behind feet, arrows and coins.
        if(z> -2.35){
          float push=min((z+2.35-.08*z)/max(4.,cameraPosition.z-z),
            max(0.,p.y-.038-.016*z)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
        vec3 sun=bladeOf().rgb;
        float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
        float tip=step(3.5,tile)*step(tile,11.5)*smoothstep(.46,.86,y);
        light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.1*wave)*pool;
        light_*=mix(shades[place],1.15,y);
        light_+=uSunCol*${look.rim*.78}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        light_+=vec3(.28,.26,.16)*tip*(1.-uNight);
        // Straw gives way to sage and dusty rose in the shadow of each head.
        float leaf=(1.-tip)*(1.-uNight)*(.47+.46*y);
        vec3 tint=mix(vec3(.63,.98,.85),vec3(.96,.85,1.06),smoothstep(.72,1.,pool));
        light_*=mix(vec3(1.),tint,leaf);
        // The blue night and the bronze moon share the hedge's clock.
        vec3 cool=mix(moonLeaf,moonBud,tip)*(.46+.54*y);
        cool*=mix(vec3(1.),vec3(.72,1.06,1.27),uHuntTone.y);
        cool*=mix(vec3(1.),vec3(1.09,.68,.44),uHuntTone.z);
        sky=cool*uNight*(.53+.39*pool)+vec3(.052,.073,.086)*leaf;
        light_*=1.-.67*uNight;
        float low=1.-smoothstep(.27,1.15,p.y-z*cameraPosition.y/max(5.,cameraPosition.z));
        float shade=1.-.84*max(space,pass)*(1.-smoothstep(-.4,1.32,z));
        light_*=shade;
        sky*=shade*vec3(.86,1.,1.16);
        // Sand reflects a little light below dark boots.
        sky+=mix(vec3(.76,.44,.13),vec3(.14,.07,.07),uNight)*tread*low;
        // Haze catches on the lower leaves behind the road.
        float mist=smoothstep(.35,3.8,-z)*(1.-y)*(.22+.12*pool)*shade;
        sky+=mix(vec3(.58,.51,.44),vec3(.16,.095,.17),uNight)*mist;
        light_*=mix(vec3(1.),vec3(.81,.92,1.09),uHuntTone.x);
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,.12);
        if(ink.a<.36)discard;
        float grey=dot(ink.rgb,vec3(.27,.58,.15));
        gl_FragColor=vec4(mix(ink.rgb,vec3(grey),.08)*light_+sky*(.052+.99*grey),1.);
      }`
  });

  // One indexed mesh. Trim the corners and the bare sky above each fan.
  const rows=[],spots=[],points=[],cards=[],roots=[],indices=[],cuts=[];
  for(let i=0;i<crossing.length;i++)phoneRoots(i,groundAt,(...row)=>rows.push(row));
  rows.sort((a,b)=>Math.floor(a[0])-Math.floor(b[0])||b[1]-a[1]);
  for(const [x,z,h,k,w,tile,foot] of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    spots.push(x,z,h,k);
    const i=points.length/3,heads=tile>=3&&tile<12;
    const top=[.9,.8,.78,1,1,1,1,1,1,1,1,.81,.81,1,.82][tile];
    const bottom=z< -2 && h>1.25?.21:0;
    const footWidth=z>.1?.15:heads?.24:.31;
    const middle=heads?.62:.35;
    for(const [y,r] of [[bottom,footWidth],[middle,.5],[top,heads?.42:.27]]){
      for(const side of [-1,1]){
        points.push(side*r,y,0);
        roots.push(x,z,h,k);
        cards.push(w,tile,foot);
      }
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
  mesh.userData.span3=[-7.55,2.2];
  sheet.part(mesh,spots);
  scene.add(mesh);

  const update=W.update;
  W.update=(x,hidden,near,...rest)=>{
    update(x,hidden,near,...rest);
    const title=shared.uTownR.value===-1e3;
    if(title)mesh.visible=false;
    for(const {g,centre,r} of W.titleVerge)g.visible=title && Math.abs(centre-x)<r*near*1.5;
  };
  const at=x=>cuts[Math.max(0,Math.min(cuts.length-1,Math.floor(x)))];
  W.graze=(x,near=99)=>{
    const start=at(Math.max(x-near-3,harvest.value-1)),end=at(x+near+4);
    mesh.visible=end>start;
    g.setDrawRange(start,Math.max(0,end-start));
  };
  W.tracks=(dt,actors)=>{
    airflow(dt,margin);
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>w.x===edge*20);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
    if(!mesh.visible)return;
    // Two vectors hold passing feet on the ride. No trail texture.
    let count=0;
    for(const a of actors.values()){
      const {x,z}=a.root.position;
      if(!a.root.visible||z< -2.6||x<harvest.value||Math.abs(x-shared.uCam.value)>24)continue;
      if(!crossing.some(([lo,hi])=>x>=lo-2 && x<=hi+2))continue;
      party[count++]=x;
      if(count===party.length)break;
    }
    party.fill(-1000,count);
  };
}
// PHONE: end

export function plant(W,scene,groundAt,treeZ){
  if(PHONE)return plantPhone(W,scene,groundAt);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    cutSize:{value:new T.Vector2(.78*look.width[5],.26*look.size[5])}};
  for(const key of ['pressed','moonLeaf','moonBud'])u[key]={value:new T.Color(look[key])};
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
  W.graze=(x,near,far=99)=>{
    for(const {centre,mesh} of patches)
      mesh.visible=near!==undefined && Math.abs(centre-x)<far+7 && centre+5>u.harvest.value;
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
    return T.MathUtils.smoothstep(Math.min(margin(x)+.75,clearance(x)),0,.74);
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
      if(margin(hero.x)>-1)burst.set(hero.x,hero.z,0,dir);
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
      const heavy=who.kind==='boar'||who.kind==='elite', animal=who.kind==='hare'||who.kind==='deer'||who.kind==='page'||who.kind==='setter';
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
    furrows(stamp,margin);
    for(const a of arrows)if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.42,2.8,1,0,true);impact(a,.9);}
    for(const a of spent){
      stamp(a.x/20,.63,1.5,2.55,1,0,true);
      if(a.mode==='stuck')impact(a,.1);
    }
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
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
