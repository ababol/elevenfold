// The Breathing Wood. Fixed roots, shared light and the spring grid from the plain.
import * as T from 'three';
import {shared, PHONE, letGo, spare, painting} from './mat.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

export const PHONE_GRASS = true;
const look = {
  height:[1,.92,1.04], density:[.46,.46,.44],
  tint:['#eafdfa','#e1f3ff','#e1fbff'], shade:[.39,.4,.43],
  depth:[1.16,1,.84,1.08], fill:[.82,1.1,.95,1.33],
  size:[1.41,1.24,.74,1.15,1.23], width:[2.13,1.49,.95,2.52,1.62],
  flowers:.23, heads:.16, accents:.58, weights:[1,1,1,1],
  group:.6, drift:4.7, ribbon:1.55, clump:.89,
  wind:[.17,.69,13,.83], rim:.11, glow:.26, touch:.32, flight:[.9,.26,1],
  leaf:[.32,1.2,.69], night:[.069,.88,1.08], moon:[.42,.51,1.05]
};
const crossing = [[31,54],[64,84],[214,234]];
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

// Floor 03. Leave the stone visible around grates, ledge feet and the camp.
function roomAt(x,z){
  const verge=smooth(.3,1.9,Math.abs(z));
  let room=Math.min(Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-5,
    Math.abs(x-CHESTS[0].x/20)-.68,Math.abs(x-LINES[1]/20)-1.6);
  for(const r of RUINS)for(const foot of [r.x+12,r.x+r.w-12])
    room=Math.min(room,Math.abs(x-foot/20)-.57);
  const gap=smooth(-.21-.56*verge,2.25,room+.29*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8);
  let vent=9;
  for(const g of LEVEL.grates)vent=Math.min(vent,Math.abs(x-g.x/20));
  // Looking down the road, the near rank would cover the shutters.
  const dist=Math.hypot(vent,Math.max(0,-z)*.95);
  return Math.min(gap,smooth(1.54,2.8,dist+.13*Math.cos(x*7+z)));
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
      const far=smooth(5,13,-z);
      const shoulder=smooth(.46,1.95,Math.abs(z));
      const end=Math.min(x-a,b-x)+.76*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const edge=smooth(-.68-pad*shoulder,3.05,end);
      const keep=Math.min(edge,roomAt(x,z))*(1-far*.89);
      if(keep<.035||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12+Math.floor(rnd(n,9)*2):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46)*(.64+.36*keep);
      const h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.52+.63*fieldNoise(x*.51,z*.61,48)+.31*rnd(n,13))*(.12+.88*keep**.96);
      const bank=smooth(1.85,2.36,z);
      const dell=fieldNoise(x*.29,z*.28,208);
      const dip=1-smooth(1.7,7,-z)*(.51-.56*dell);
      // Isolated shuttlecocks rise above the canopy. Drop their neighbours
      // into shadow without cutting holes into the low growth.
      let crown=1;
      if(z< -1.65 && kind!==2){
        crown=.87+.33*smooth(.71,.96,k);
      }
      add(x,z,h*dip*crown,k,w,tile,y-.045-.048*bank);
    }
  }
  strip(-14,-6,1.28,0,3);
  strip(-6,-1.45,2.96,0,2.7);
  strip(-1.45,1.38,4.35,1,.55);
  strip(1.38,2.26,4.7,2,2);
  strip(1.78,2.35,6.6,3,2.32);
  for(const end of [a,b])for(let i=0;i<46;i++){
    const n=++seed,k=rnd(n,4),t=rnd(n,2);
    const x=end+(end===a?-1:1)*(3.1*t-1.7), z=(i%2?1:-1)*(.87+1.01*rnd(n,3)+.25*t);
    if(roomAt(x,z)<.32)continue;
    add(x,z,(.26+.32*k)*(1-.32*t)*l.height[place],k,.48,
      i%4===0?4+colour(x,z,rnd(n,6)):12+(i%2),groundAt(x,z)-.06);
  }
}

// Light once per clump, including the sun, shadows and the wood lamps.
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
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon, poolLight; varying vec3 rimLight; varying vec2 crown;';
  m.customProgramCacheKey=()=>'wood-grass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst;
      uniform vec2 vents[4];
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      // Skip the empty corners of the painted fans. Trim UV and position
      // together so a lighter mesh still draws the original silhouette.
      float across=position.x;
      if(tile<4. || tile>=8.){
        float top=tile==3.?.86:.73;
        across*=y==0.?.89:y==1.?top:.965;
      }
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      if(cut>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      h*=1.-cut;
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
      float press=smoothstep(.68,.995,track.r);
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
      float back=reach*(1.-smoothstep(.53,1.47,abs(ray+.35*lean)))*(1.-smoothstep(5.2,8.35,-dz));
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
      // Open an annulus around the breathing shutters. The little flutter
      // is strongest on the inner edge and dies with the actual gust.
      vec2 gust=vec2(0.);
      for(int i=0;i<4;i++){
        vec2 d=vec2(x-vents[i].x,z);
        float r=length(d);
        float jet=vents[i].y*(1.-smoothstep(1.86,3.94,r));
        if(z>.01){
          float sight=d.x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z);
          h*=smoothstep(1.38,2.19,abs(sight));
        }
        gust+=d/max(1.,r)*jet*(.87+.13*sin(21.*uTime+8.*r+6.*k));
      }
      bend+=gust.x;
      float front=smoothstep(-.45,1.35,z);
      float rise=mix(h,min(h,1.01+.13*k),front);
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      // Show moving shins through the low rank, especially at moonrise.
      float knee=.335+.12*k+.12*smoothstep(.86,1.,k)+.104*max(0.,dz-.5)-.055*uNight;
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.15+.159*z+.115*k-.039*uNight),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.78*fold;
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      float crossing=max(lane,reach*(1.-smoothstep(.42,1.08,abs(ray))));
      rise*=1.-.19*crossing*smoothstep(.37,1.35,z);
      // The wide outside fronds can cross a boot even with the root far away.
      float pathEdge=reach*(1.-smoothstep(.72,1.52,abs(ray)));
      rise*=1.-.24*pathEdge*smoothstep(-.24,.61,z);

      rise=min(h,rise+.062*pulse);
      rise*=1.-.52*length(gust);
      rise*=1.-min(.3,.31*bend*bend);
      // A fan of leaves grows from one small crown on the sloping bank.
      float bank=smoothstep(1.49,2.34,z);
      crown=vec2(across,bank);
      vec3 transformed=vec3(x+across*w,card.z+y*rise,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=joint*gust.y*.66;
      transformed.z+=bank*joint*(.08+.17*k);
      transformed.y-=bank*joint*rise*(.04+.13*k);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(across*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=uNight;
      poolLight=.5+.5*sin(x*.93+z*.67+sin(z*1.6));
      vec3 sun=bladeOf().rgb;
      float pool=.82+.24*sin(.96*x+sin(z*1.6)+z*.74);
      float depth=smoothstep(2.,11.,-z);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool;
      light_*=mix(vec3(.78,.93,1.04),vec3(1.14,1.04,.91),poolLight);
      light_*=mix(vec3(1.),vec3(.62,.81,1.08),depth);
      light_*=mix(shades[place],1.15,y)*mix(1.-.21*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*across*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      light_*=mix(1.,.71+.38*y,bank);
      // Deeper under the canopy behind a face, reflected light at the feet.
      float mantle=smoothstep(.5,1.39,transformed.y-.19*z);
      light_*=1.-shelter*(.46*mantle-.12)*(1.-moon*.66);
      emission=vec3(0.);
      if(tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=(.085+.63*shine.y)*glade*bud+(.15+.65*shine.z)*touch*(.48+.52*bud);
        vec3 hue=mix(vec3(.045,.86,.82),vec3(.09,.49,1.),smoothstep(.44,.94,drift_));
        hue=mix(hue,vec3(.46,.29,1.),smoothstep(.37,.95,sin(x*.97-z*.75+k)));
        emission=hue*uNight*light*1.28*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform vec3 leafTone,nightTone,moonTone; uniform float uBlood;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      // Short blades on the bank are close enough to see their veins.
      float bias=-.48+.38*smoothstep(9.,19.,footprint);
      vec4 ink=texture2D(garden,tex,mix(bias,-.56,crown.y));
      if(crown.y>0.){
        // Thin the lower corners without stretching the painted veins.
        float base=abs(crown.x)*2.;
        ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
        // Let the real soil and turf show through the lowest leaves.
        float fringe=.092*sin(62.*crown.x+3.1*sin(27.*crown.x));
        ink.a*=mix(1.,smoothstep(.16,.42,stem+fringe),crown.y);
      }
      if(ink.a<.18)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=leafTone*min(grey,.225);
      pigment=mix(pigment,leaf,shelter*.85);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.42,.31,.16);
      float tip=smoothstep(.57,.9,stem)*smoothstep(.18,.51,max(ink.b,grey));
      vec3 colour=pigment*light_+bounce;
      if(moon>.001){
        float value=dot(colour,vec3(.24,.57,.19));
        vec3 hue=mix(nightTone,moonTone,smoothstep(.07,.31,ink.b-ink.g*.69));
        vec3 lit=hue*(.009+.29*grey+.38*value)*(.51+.49*stem)*(.81+.37*poolLight);
        colour=mix(colour,lit*(1.-.19*shelter),moon*.89);
      }
      float low=1.-smoothstep(.35,.76,stem);
      colour*=1.-shelter*(1.-low)*.22;
      colour+=vec3(.014,.047,.034)*shelter*low*(1.-.48*moon);
      float rib=smoothstep(.22,.54,grey)*smoothstep(.2,.8,stem)*(1.-shelter);
      colour+=moon*rib*vec3(.017,.115,.15);

      vec3 glow=emission*tip;
      // The wood's red moon peaks at .74. Keep the shadowed feet plum,
      // with copper only on the tips that catch the rays.
      if(uBlood>0.){
        float red=smoothstep(0.,.74,uBlood);
        float lit=dot(colour,vec3(.28,.55,.17));
        float edge=stem*stem*smoothstep(.04,.26,lit);
        vec3 dry=lit*mix(vec3(.54,.29,.57),vec3(.99,.44,.28),edge);
        dry+=vec3(.21,.084,.056)*dot(glow,vec3(.28,.55,.17));
        colour=mix(colour,dry,red);
        glow*=1.-red;
      }

      diffuseColor.rgb=colour+glow;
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
      if((i+4)%(4*n)&&data[i+7])j+=4;
      else if(i%(4*n)&&data[i-1])j-=4;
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

// Drop the old undergrowth before the world builds its crowds.
export function replaced(name,x){
  return (name.startsWith('fern-')||name==='flower'||name==='moss') && margin(x)>=0;
}

function phoneRoots(place,groundAt,rows){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  // Overlap the depths. Clumps crest at different places along the slope.
  function scatter(depth,span,step,height,width,flowers=false){
    for(let at=a-1.6;at<b+1.6;at+=step){
      const n=++seed,k=rnd(n,3),x=at+step*(rnd(n,1)-.5)*.84;
      const z=depth+span*(rnd(n,2)-.5);
      const edge=margin(x)+.76*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const keep=Math.min(smooth(-1.28,2.77,edge),roomAt(x,z));
      if(keep<.1||rnd(n,4)>Math.sqrt(keep))continue;
      let tile;
      if(flowers){
        const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
        if(rnd(n,5)>l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump))continue;
        tile=4+colour(x,z,rnd(n,10));
      }else if(z>1.8)tile=12+Math.floor(rnd(n,9)*2);
      else if(z<-.25&&rnd(n,8)<l.heads)tile=3;
      else if(z< -2.35&&rnd(n,7)<l.accents)tile=8+colour(x,z,rnd(n,10));
      else tile=Math.floor(rnd(n,11)*3);
      const lush=fieldNoise(x*.51,z*.61,48);
      const dip=1-smooth(1.7,7,-z)*(.51-.56*fieldNoise(x*.29,z*.28,208));
      const growth=(.54+.63*lush+.32*rnd(n,13))*(.29+.71*keep);
      const h=height*l.height[place]*growth*dip*(tile===3?1.22:1);
      const w=width*(.85+.29*rnd(n,12))*(.62+.38*keep)*(tile===3?.79:1);
      rows.push([x,z,h,k,w,tile,groundAt(x,z)-.05]);
    }
  }
  scatter(-6.48,2.16,1.05,1.74,2.76);
  scatter(-4.52,2.47,.86,1.72,2.58);
  scatter(-2.87,1.85,.86,1.51,2.39);
  scatter(-1.62,1.39,.76,1.48,2.24);
  scatter(-.56,1.22,.69,1.39,2.14);
  scatter(.43,1.12,.73,1.11,1.94);
  scatter(1.32,1.19,.67,1.09,1.89);
  scatter(1.99,.73,.53,.89,1.63);
  scatter(-2.16,5.6,.24,1.53,1.19,true);
  scatter(.93,1.66,.47,1.17,1.06,true);
}

function plantPhone(W,scene,groundAt){
  const harvest={value:0};
  const blood=W.goldLight ? (W.fernBlood={value:0}) : shared.uBlood;
  const sheet=bladeSheet({scene,uniforms:shared,faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:'',body:'hue=vec3(1.);held=1.;at=vec3(spot.x,.68*spot.z,spot.y);'});
  const vary='varying vec2 tex; varying vec3 light_,sky;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,blood,garden:{value:atlas},
      tints:{value:look.tint.map(c=>new T.Color(c))},shades:{value:new T.Vector3(...look.shade)}},
    userData:{blades:true},blending:T.NoBlending,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL}
      attribute vec4 spot,card;
      uniform float uTime,uWind,uNight,harvest,blood;
      uniform vec3 uPlayer,uSunCol,uSunDir,tints[3],shades;
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float w=card.x,tile=card.y,y=position.y;
        int place=x<59.?0:x<120.?1:2;
        float wild=smoothstep(-.45,.64,x-harvest-k*.5);
        if(wild<.001){gl_Position=vec4(2.,2.,2.,1.);return;}

        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.45};
        float wave=sin(phase+.78*sin(z*.56+x*.135-uTime*.16));
        wave*=(.45+.55*smoothstep(.35,1.22,h))*(1.-.72*smoothstep(1.,8.,-z));
        float lean=.08+(k-.5)*.39+wave*uWind*${look.wind[0]*1.66};
        vec2 d=spot.xy-uPlayer.xz;
        float reach=1.-smoothstep(.2,1.14,uPlayer.y);
        float ray=d.x+(x-cameraPosition.x)*d.y/max(4.,cameraPosition.z-z);
        float space=reach*(1.-smoothstep(.54,1.88,abs(ray+.24*lean)));
        float fold=space*(1.-smoothstep(.84,3.54,abs(d.y)));
        float bend=lean*(1.-.7*fold)+.63*fold*clamp(d.x*1.6,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        float joint=y*(.46+.54*y);
        float rise=h*wild*(1.-.52*fold-.21*bend*bend);
        vec3 p=vec3(x+position.x*w+joint*bend*min(1.35,h),card.z+y*rise,z);
        // Keep the roots in the stone. Give tips the depth of the far
        // shoulder along the viewing ray so feet and coins stay clear.
        if(z> -1.6){
          float clear=.012+.004*z+.003*k;
          float push=min((z+1.86-.08*z)/max(4.,cameraPosition.z-z),max(0.,p.y-clear)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
        vec3 sun=bladeOf().rgb;
        float pool=card.w;
        light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.09*wave)*(.58+.48*pool);
        light_*=mix(vec3(.78,.93,1.04),vec3(1.14,1.04,.91),pool);
        light_*=mix(vec3(1.),vec3(.62,.81,1.08),smoothstep(2.,11.,-z));
        // Cool the body of the fan. Only the curls take the full sun.
        light_*=mix(vec3(.86,.87,1.08),vec3(.97,.98,1.17),y);
        light_*=mix(.79*shades[place],1.28,y*(.48+.52*y));
        light_+=uSunCol*${look.rim*.78}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        float shade=space*(1.-smoothstep(.1,1.15,z));
        float low=1.-smoothstep(.32,1.18,p.y-.2*p.z);
        light_*=(1.-.71*shade)*(1.-.89*uNight);
        // Bounce from the stone catches the foliage behind dark boots.
        float bounce=space*low*(1.-smoothstep(.54,1.69,z));
        light_+=vec3(.36,.58,.67)*bounce*(1.-.86*uNight);
        // At red moonrise the road goes violet but the trees stay teal.
        vec3 moon=mix(vec3(.19,.83,1.02),vec3(.39,.55,1.04),k*.52);
        vec3 plum=mix(vec3(.43,.34,.92),vec3(.42,.76,1.33),pool);
        float tip=.32+.94*y*y;
        if(tile>=4. && tile<8.)tip*=.68;
        sky=mix(moon,plum,blood)*tip*(.81+.37*pool)*uNight*(1.-.39*shade);
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,-.47);
        if(ink.a<.42)discard;
        float grey=dot(ink.rgb,vec3(.27,.58,.15));
        gl_FragColor=vec4(mix(ink.rgb,vec3(grey),.08)*light_+sky*(.009+grey*(.12+.92*grey)),1.);
      }`
  });

  // One indexed bunch. Taper around the fans and skip buried stalks.
  const rows=[],roots=[],spots=[],cards=[],points=[],indices=[],cuts=[];
  // Two sprays lean left across their tiles. Follow the flowers on either face.
  const blooms=[
    [[.4,-.17,.14],[.76,-.15,.42],[1,-.07,.38]],
    [[.4,-.14,.11],[.78,-.44,.27],[1,-.5,.11]],
    [[.4,-.19,.08],[.79,-.43,.14],[1,-.5,.14]],
    [[.4,-.14,.03],[.77,-.32,.02],[1,-.36,0]]
  ];
  for(let i=0;i<crossing.length;i++)phoneRoots(i,groundAt,rows);
  rows.sort((a,b)=>Math.floor(a[0])-Math.floor(b[0])||b[1]-a[1]);
  for(const [x,z,h,k,w,tile,foot] of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    const pool=.5+.5*Math.sin(x*.93+z*.67+Math.sin(z*1.6));
    const i=points.length/3, flower=tile>=4&&tile<8;
    spots.push(x,z,h,k);
    const buried=z< -1.84&&h>1.15;
    const fan=buried?[[.21,-.38,.38],[.43,-.47,.47],[1,-.32,.32]]:
      [[0,-.16,.16],[.43,-.47,.47],[1,-.32,.32]];
    for(const [y,left,right] of flower?blooms[tile-4]:fan){
      for(const u of k<.5?[-right,-left]:[left,right]){
        points.push(u,y,0);
        roots.push(x,z,h,k);
        cards.push(w,tile,foot,pool);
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
  mesh.userData.span3=[-7.6,2.38];
  sheet.part(mesh,spots);
  scene.add(mesh);

  const at=x=>cuts[Math.max(0,Math.min(cuts.length-1,Math.floor(x)))];
  W.graze=(x,near=99)=>{
    // The title restores the whole ground. Keep distant glades asleep.
    near=Math.min(near,36);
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

export function plant(W,scene,groundAt,treeZ){
  if(PHONE)return plantPhone(W,scene,groundAt);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    leafTone:{value:new T.Vector3(...look.leaf)},nightTone:{value:new T.Vector3(...look.night)},
    moonTone:{value:new T.Vector3(...look.moon)},vents:{value:Array.from({length:4},()=>new T.Vector2())}};
  const {sheet,m}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    // A single front-to-back batch per glade keeps the canal and lighting
    // passes to one draw each. The two nearest glades never overlap.
    const rows=[];
    roots(place,groundAt,(x,z,h,k,w,tile,y)=>{
      if(z< -5)y-=.095;
      rows.push([x,z,h,k,w,tile,y]);
    });
    const [west,east]=crossing[place];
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
    patches.push({west,east,mesh});
  }
  // The cuttable trees are placed by the game. Thin a shallow crescent on the road side of each trunk.
  const stand=W.trees;
  W.trees=(list,hidden)=>{
    stand(list,hidden);
    const feet=list.map((t,i)=>[t.x/20,treeZ(t.x,rnd(i,60))]);
    for(const {west,east,mesh} of patches){
      const close=feet.filter(([x])=>x>west-5&&x<east+5);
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
    far=Math.min(far,36);
    for(const {west,east,mesh} of patches)
      mesh.visible=x+far+5>west&&x-far-5<east&&east+4>u.harvest.value;
  };
  const trace=tracks(u,scatter(scene,u));
  W.tracks=(dt,actors)=>{
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>w.x===edge*20);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    u.harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
    let i=0;
    for(const g of drafts)if(!g.shut&&margin(g.x/20)>-2&&Math.abs(shared.uCam.value-g.x/20)<28){
      u.vents.value[i++].set(g.x/20,g.wind);
      if(i===4)break;
    }
    while(i<4)u.vents.value[i++].set(0,0);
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
    return T.MathUtils.smoothstep(Math.min(margin(x)+.75,
      Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-5.1,
      Math.abs(x-CHESTS[0].x/20)-.54),0,.74);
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
    for(const v of uniforms.vents.value)if(v.y>.5&&(next.get(v)||0)<shared.uTime.value){
      pieces.toss(v.x,0,4,0,true);
      next.set(v,shared.uTime.value+.18);
    }
    if(nearby)for(const [who,a] of actors){
      const {x,y,z}=a.root.position;
      if(y>1.45||margin(x)<-3||!a.root.visible)continue;
      const heavy=who.kind==='hen', animal=who.kind==='hare'||who.kind==='deer';
      if((who.mode==='act'||Math.abs(who.vx)>150&&y<.31)&&(next.get(who)||0)<shared.uTime.value){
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
    for(const q of bags)if(q.y>274)stamp(q.x/20,.6,1.27,2.4,1,0,true);
    for(const c of coins)stamp(c.x/20,.94,1.25,2.6,1,0,true);
    for(const c of chests)if(c.y>=300)stamp(c.x/20,0,1.76,3.8,1,0,true);
    furrows(stamp,margin);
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
        vec3 p=vec3(startAt.x+speed.x*t+1.3*t*t,.69+t*(speed.y-5.8*t),startAt.y+.65*(k-.5));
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
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.025,.1,.18),uNight),ink.a);
        if(uBlood>0.){
          float lit=dot(gl_FragColor.rgb,vec3(.28,.55,.17));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,lit*vec3(1.,.51,.39),smoothstep(0.,.74,uBlood));
        }
      }`
  });
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=false;
  mesh.layers.set(1);
  scene.add(mesh);
  let seed=0, until=-1;
  const [amount,petal,scale]=look.flight;
  return {
    toss(x,z,n,dir,lift=false){
      if(!lift&&roomAt(x,z)<.14)return;
      if(x<u.harvest.value||margin(x)<0||Math.abs(x-shared.uCam.value)>24)return;
      const t=shared.uTime.value;
      for(let j=0;j<Math.round(n*amount*.59);j++){
        const s=++seed,i=s%count,k=rnd(s,3);
        births.setXYZW(i,x+(rnd(s,6)-.5)*1.47,z,t,(rnd(s,1)<petal?0:2)+(k>.5?1:0));
        speeds.setXYZW(i,(rnd(s,4)-.5)*(lift?1.4:5)+dir*1.65,(lift?8:3.4)+2.1*rnd(s,5),k,(.091+.081*rnd(s,7))*scale);
      }
      births.needsUpdate=speeds.needsUpdate=true;
      until=t+.94;
    },
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
