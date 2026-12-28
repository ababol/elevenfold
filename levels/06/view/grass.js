// Cormorant Night. Boat and quay planting, with the meadow's light sheet and springs.
import * as T from 'three';
import {shared} from './mat.js';
import {bladeSheet} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

const LOOKS = {
  // Susuki. Paint all the heads facing downwind.
  a: {
    height:[1,.97,1.04], density:[1,1,1],
    tint:['#fff4eb','#eaf7ff','#f2f2ff'], shade:[.37,.37,.38],
    depth:[1.15,.88,.76,.82], fill:[1,1,1,1],
    size:[1.24,1.21,1.22,1.18,1.08], width:[1.14,1.3,1.38,1.3,1],
    flowers:.255, heads:.055, accents:.38, weights:[3,2,2,2],
    group:.8, drift:4.15, ribbon:1.55, clump:.77, sweep:1,
    wind:[.24,.74,16,1], rim:.19, glow:.115, touch:.13, flight:[.84,.5,1.1],
    hollow:'#769958', leaf:'#5eafc9', moon:'#a9cbff',
  },
  // Iris water. Folded swords rise straight up in interrupted groups.
  b: {
    height:[1,.96,1.04], density:[1,1,1],
    tint:['#f3faff','#e9efff','#f3fbff'], shade:[.38,.36,.4],
    depth:[1.09,.92,.78,.62], fill:[.42,.58,.52,.39],
    size:[1.05,1.15,1,1,.91], width:[1.13,1.12,1,1,.89],
    flowers:0, heads:.088, accents:.42, weights:[3.7,3.45,1.44,2.4],
    group:.81, drift:3.85, ribbon:1.55, clump:.89, sweep:0,
    wind:[.17,.71,12,.69], rim:.17, glow:.047, touch:.081, flight:[.89,.86,1.04],
    hollow:'#408874', leaf:'#54b6ca', moon:'#9384ff',
  },
  // Autumn flowers. Wide, low boughs and little blue stars between them.
  c: {
    height:[1,.99,1.04], density:[1,1,1],
    tint:['#fff4ed','#edf8ff','#f9f2ff'], shade:[.35,.37,.38],
    depth:[1.24,.94,.85,.91], fill:[.57,.79,.8,.78],
    size:[1.08,1.23,1.47,1.25,1.14], width:[1.18,1.17,2.38,2.33,1.07],
    flowers:.195, heads:.31, accents:.37, weights:[2.2,0,2.45,1.97],
    group:.69, drift:3.55, ribbon:1.55, clump:.75, sweep:0,
    wind:[.2,.69,15,.8], rim:.135, glow:.093, touch:.09, flight:[.91,.78,1],
    hollow:'#53985e', leaf:'#50bbd6', moon:'#b090f4',
  },
};
const which=new URLSearchParams(location.search).get('grass'), look=LOOKS[which];
const crossing = [[31,54],[64,84],[217,235]];
const margin = x => Math.max(...crossing.map(([a,b])=>Math.min(x-a,b-x)));
const trackWidth=56, cells=4;
let atlas;
export async function loadGrass(){
  atlas=await new T.TextureLoader().loadAsync('tex/grass-'+which+'.png');
  atlas.colorSpace=T.SRGBColorSpace;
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

// The canal bed is below the water, but the road and gangways sit at zero.
// Let reeds rise through the gaps between bows, behind the floating arrows.
function roots(place,groundAt,land,fires,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed, x=lerp(a-pad,b+pad,rnd(n,1)), z=lerp(z0,z1,rnd(n,2));
      const back=zone===0, fringe=zone===3, wet=z>2.13, k=rnd(n,3);
      if(z< -2 && groundAt(x,z)<0) continue;
      const far=smooth(4,10,-z);
      const shoulder=smooth(.3,1.9,Math.abs(z));
      const end=Math.min(x-a,b-x)+.65*Math.sin(z*1.82+x*.56)+1.2*(k-.5);
      const edge=smooth(-.52-pad*shoulder,2.77,end);
      const space=Math.min(Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-4.95,
        Math.abs(x-CHESTS[0].x/20)-.62,Math.abs(x-LINES[1]/20)-1.6);
      const gap=smooth(-.3-.52*shoulder,1.93,space+.31*Math.sin(z*3)+Math.max(0,-z-1.6)*2.1);
      const keep=Math.min(edge,gap)*(1-far*.82);
      if(keep<.035||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12:bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      let w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      let h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.64+.46*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.13+.87*keep);
      // Leave the flames and the perches against lower stems.
      if(z<.8)for(const [fire] of fires)
        h*=.36+.64*smooth(.37,1.68,Math.abs(x-fire+.21)+Math.max(0,-z-2.8)*.22);
      if(z<0)for(const post of LEVEL.perches)
        h*=.66+.34*smooth(.13,1.04,Math.abs(x-post/20)+Math.max(0,-z-2.65)*.32);
      if(which==='b'){
        const lush=smooth(.2,.72,fieldNoise(x*.62,z*.24,74));
        if(rnd(n,17)>.32+.68*lush)continue;
        h*=.67+.36*lush;
      }
      if(wet){
        const gap=smooth(3.21,4.7,Math.abs((x+1.5)%10-5));
        const pool=smooth(.33,.74,fieldNoise(x*.49,z,77));
        const tongue=which==='b'?smooth(.46,.93,Math.max(pool,gap*.72)):Math.max(pool,gap);
        if(rnd(n,16)>tongue || (kind>0 && rnd(n,15)>(which==='b'?.99:.56)*tongue))continue;
        h*=.39+.48*tongue+.19*gap;
        w*=.61+.28*tongue;
      }
      if(fringe) h*=.55+.64*shoulder;
      if(h<.12)continue;
      if(which==='c'){
        if(bloom && z<0) h*=1.08;
        if(bloom && z>0 && !wet) w*=.68;
        if(wet){
          if(rnd(n,17)<.29) continue;
          if(bloom){w*=.81; h*=1.09;}
          else {w*=.72; h*=.97;}
        }
      }
      if(wet && which==='c' && tile<3){
        // Taper the fans and leave stems of straw between the clover sprays.
        add(x,z,h*(.78+.49*k),k,w,k<.43?3:0,land.water-.084);
        continue;
      }
      if(which==='b' && wet && kind===0)h*=.54+.53*k;
      if(wet && kind>0)add(x,z+.04,h*.58,k,w*.8,12,land.water-.071);
      add(x,z,h,k,w,tile,wet?land.water-.084:-.052);
    }
  }
  strip(-10,-5,2.6,0,3.8);
  strip(-5,-2.08,4.3,0,3.3);
  strip(-1.78,-.62,6,0,1.6);
  strip(-.62,1.12,6,1,.7);
  strip(1.12,1.8,6,2,1.55);
  strip(-1.52,1.82,5,3,1.7);
  strip(2.15,2.86,13,2,2.35);
  // Iris fans share a colour and a root bed. Separate groups with open water.
  // Kikyo grows at the foot of the clover arches, closer to the path.
  if(which!=='a'){
    const iris=which==='b';
    function groups(z0,spacing,count,row){
      for(let j=0;j<(b-a)/spacing;j++){
        const id=place*1000+row*100+j;
        const cx=a+spacing*(.36+j+.32*rnd(id,1));
        const water=z0>2;
        const tint=iris?[0,1,3,1,0,2,3,1][(j+place+row*3)%8]:1;
        const each=count+Math.floor(rnd(id,8)*4);
        // A second flush between the tall irises leaves the water gaps intact.
        for(let i=iris?-1:0;i<each;i++){
          const n=i<0?300000+id:++seed,k=rnd(n,3);
          const fraction=i<0?.2+.6*rnd(n,11):i/(each-1);
          const x=cx+(fraction-.5)*(water?1.31:1.75)+.32*(k-.5);
          const z=z0+(rnd(n,4)-.5)*(water?.48:.93);
          const edge=Math.min(x-a,b-x,Math.abs(x-CAMP/20)-4.96,
            Math.abs(x-MERCHANT.x/20)-2,Math.abs(x-CHESTS[0].x/20)-.86);
          if(edge<.28||z< -2 && groundAt(x,z)<0)continue;
          if(!water && fires.some(([fire])=>Math.abs(x-fire+.2)<(iris?.82:1.07)))continue;
          const size=(.78+.27*rnd(n,6)+.12*Math.sin(i*3.14/each))*(.2+.8*smooth(-.32,2.2,edge));
          const h=(iris?(water?1.64:z< -2?2.35:z<0?1.83:1.34):1.47)*size;
          const w=(iris?1.28:1.32)*(.88+.21*k);
          add(x,z,h,k,w,(z< -2?8:4)+tint,water?land.water-.078:-.046);
          if(water)add(x,z+.04,h*(.43+.19*k),k,.64,Math.floor(k*3),land.water-.069);
        }
      }
    }
    if(iris){
      groups(-3.67,2.77,6,0);
      groups(-1.37,3.52,6,1);
      groups(2.47,4.12,5,2);
      groups(.54,4.37,4,3);
    }else{
      groups(-.68,4.52,2,0);
      groups(.95,5.8,2,1);
    }
  }
  // Long leaves fold over the near gunwale in small trailing fans.
  for(let i=0;i<Math.ceil((b-a+4)*5);i++){
    const n=++seed,x=lerp(a-2,b+2,rnd(n,1)),k=rnd(n,2);
    const keep=smooth(-1.6,2.3,Math.min(x-a,b-x))*smooth(.21,.7,fieldNoise(x*.69,1,71));
    if(rnd(n,3)>keep*(which==='b'?.29:.71) || Math.abs(x-MERCHANT.x/20)<2 || Math.abs(x-CAMP/20)<4.8)continue;
    add(x,1.83,.42+.51*k,k,.55+.23*k,13,-.03);
  }
  // Low moss along the planks and a scattering of leaves beyond each verge.
  for(let i=0;i<Math.ceil((b-a+5)*27);i++){
    const n=++seed, x=lerp(a-2.5,b+2.5,rnd(n,1)), z=lerp(-1.78,1.79,rnd(n,2)), k=rnd(n,3);
    const keep=smooth(-2.6,1.6,Math.min(x-a,b-x)+Math.abs(z)*.4);
    if(k>keep || Math.abs(x-MERCHANT.x/20)<2 || Math.abs(x-CAMP/20)<4.8 || Math.abs(x-CHESTS[0].x/20)<.73)continue;
    add(x,z,.14+.14*k+.045*Math.abs(z),rnd(n,4),.79+.24*k,14,-.043);
  }
}

// Light once per clump, including the sun, shadows and the fire baskets.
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
  const vary='varying vec2 tex; varying vec3 light_, emission; varying float stem, shelter, moon, poolLight; varying vec3 rimLight; varying float head; varying vec2 crown;';
  m.customProgramCacheKey=()=>'canalGrass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      attribute float poolAtRoot;
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst;
      uniform float sweep;
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      // Clip clear texels below each flower before rasterising the overlapping fans.
      float sideX=position.x;
      if(tile>=3. && tile<12.){
        ${which==='a' ? 'if(sideX>0.)sideX=min(.45,.09+.58*y);':
          which==='b' ? 'sideX*=min(.93,.51+.78*y);':''}
      }
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      // Looking up from the mirror, the hull hides the undergrowth on deck.
      if(cut>.999 || (cameraPosition.y< -1. && z<1.6 && (tile==14. || h<.47))){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      h*=1.-cut;
      float phase=(x+.46*z)*6.283/breeze.z-uTime*breeze.y*.62+.78*sin(z*.56+x*.135-uTime*.19);
      // Shelter the far slopes. Subpixel leaves there should read as one mass.
      float wave=(sin(phase)+.09*sin(phase*2.+.48))*(1.-.79*smoothstep(1.,11.,-z));
      // Only the tall free tips catch the whole gust.
      wave*=.45+.55*smoothstep(.35,1.22,h);
      float lean=.075+(k-.5)*.34+wave*uWind*2.08*breeze.x;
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
      float front=smoothstep(-.45,1.35,z);
      float rise=mix(h,min(h,.91+.18*k),front*(1.-step(2.,z)));
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.4+.13*k+.12*smoothstep(.86,1.,k)+.14*max(0.,dz-.5)-.08*uNight;
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.14+.14*z+.09*k-.05*uNight),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.4,.74,z));
      rise*=1.-.78*fold;
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      float bank=step(2.,z);
      crown=vec2(sideX,bank);
      head=tile>=3. && tile<12. ? 1. : 0.;
      vec3 transformed=vec3(x+sideX*w,card.z+y*rise,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.055+.16*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      if(tile==13.){
        transformed.z=1.68+.54*y;
        transformed.y=-.03+.49*min(1.,y*2.)*h-.77*h*max(0.,2.*y-1.);
        transformed.y-=abs(sideX)*h*.19;
        transformed.x=x+sideX*w+joint*lean*.23;
      }
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(sideX*(tile>=3. && tile<12. && sweep>.5 ? 1. : sign(k-.5)),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      ${which==='a'?`
      // A silver crest can be as light as Sella's hair. Leave cool leaves
      // behind her outline, even where a distant plume leans into the gap.
      float screenX=transformed.x-uPlayer.x+(transformed.x-cameraPosition.x)*dz/max(4.,cameraPosition.z-z);
      float behind=(1.-smoothstep(-.8,.12,dz))*reach;
      float mask=(1.-smoothstep(.42,1.08,abs(screenX)))*behind;
      shelter=max(shelter,mask*recovery);`:''}
      moon=uNight;
      poolLight=poolAtRoot;
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*pool;
      light_*=mix(shades[place],1.15,y)*mix(1.-.21*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*sideX*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      light_*=mix(1.,.71+.38*y,bank);
      if(tile==13.)light_*=.74;
      emission=vec3(0.);
      if(tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=(.085+.63*shine.y)*glade*bud+(.15+.65*shine.z)*touch*(.48+.52*bud);
        emission=vec3(.48,.78,1.)*uNight*light*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform float uTownDay,uBlood; uniform vec3 hollow, cool, silver;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      float bias=-.14+.26*smoothstep(5.,14.,footprint);
      vec4 ink=texture2D(garden,tex,bias);
      // A tongue of reeds narrows into the water. Break up the shadow at its foot.
      if(crown.y>.5){
        float spread=.057+stem*.87+.04*sin(crown.x*68.);
        ink.a*=1.-smoothstep(spread,spread+.13,abs(crown.x));
      }
      if(ink.a<.105)discard;
      ink.a=min(1.,ink.a*(1.12+.78*head*(1.-smoothstep(.45,.7,stem))));
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=hollow*min(.92,grey*3.1);
      pigment=mix(pigment,leaf,shelter*.9);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.42,.31,.16);
      float bloom=max(ink.r,ink.b);
      float tip=head*smoothstep(.45,.72,stem)*smoothstep(.043,.31,bloom)*smoothstep(-.018,.06,bloom-ink.g*.84);
      vec3 colour=pigment*light_*(1.37-.47*tip)+bounce;
      colour+=vec3(.039,.108,.075)*grey*(1.-tip);
      ${which==='a'?'colour=mix(colour,vec3(1.08,1.04,1.)*dot(colour,vec3(.4,.49,.11)),tip*uTownDay*.9);colour+=vec3(.11,.12,.15)*tip*light_.g;':''}
      if(moon>0.){
        vec3 blue=mix(cool*(.02+1.25*grey),silver*(.04+.88*grey),tip);
        ${which==='a'?'':'blue=mix(blue,pigment*vec3(.54,.74,1.)+vec3(.016,.052,.13)*pigment.b,.93*tip);'}
        blue*=(.45+.53*stem)*(.72+.53*min(1.,light_.g));
        blue*=1.-.4*shelter;
        colour=mix(colour,blue,moon*.8);
      }
      ${which==='c'?'colour+=vec3(.17,.11,.17)*pigment*tip*(1.-shelter);':''}
      colour+=poolLight*vec3(1.,.31,.064)*(.048+1.53*grey)*(.38+.62*moon);
      ${which==='a'?`
      colour*=1.-shelter*(.28+.28*tip)*smoothstep(.2,.8,stem);`:''}
      vec3 glow=emission*tip;
      colour+=glow;
      // Here the red moon peaks at .74. The bamboo stays green under it.
      if(uBlood>0.){
        float red=smoothstep(0.,.74,uBlood);
        float lit=dot(colour-glow,vec3(.28,.55,.17));
        vec3 olive=mix(vec3(.4,.61,.22),vec3(.94,1.05,.34),stem*stem);
        vec3 petal=${which==='a'?
          'mix(vec3(1.33,.46,.39),vec3(1.76,.72,.44),stem*stem)':
          which==='b'?'mix(vec3(1.29,.21,.56),vec3(.85,.31,1.09),smoothstep(.05,.4,ink.b-ink.r))':
          'mix(vec3(1.62,.35,.47),vec3(.89,.38,.96),smoothstep(.03,.31,ink.b-ink.r))'};
        vec3 dry=lit*mix(olive,petal,tip)*.86;
        colour=mix(colour,dry+glow*.4,red*.95);
      }
      diffuseColor.rgb=colour;
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.055,.81,ink.a);');
  };
  return {sheet,m};
}

export function plant(W,scene,groundAt,treeZ,land){
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    sweep:{value:look.sweep},hollow:{value:new T.Color(look.hollow)},
    cool:{value:new T.Color(look.leaf)},silver:{value:new T.Color(look.moon)}};
  const {sheet,m}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,groundAt,land,W.fires,(x,z,h,k,w,tile,y)=>{
      // Traffic keeps the centres of the two-metre gangways bare.
      // Worn planks widen into the tufts on either side of the walking line.
      if(which==='b' && tile===14 && rnd(k,x)<.62)return;
      if(z> -1.78 && z<2){
        const gang=5-Math.abs((x+1.5)%10-5);
        const wear=smooth(.39,1.86,gang+.45*Math.sin(3*z+x)+.39*(k-.5));
        const lane=smooth(.07,.87,Math.abs(z+.08+.14*Math.sin(x*1.41)));
        const growth=wear*(.33+.67*lane);
        if(growth<.08 || rnd(x,z)>(tile===14?.74:1)*Math.sqrt(growth))return;
        h*=.26+.74*growth;
        w*=.68+.32*growth;
      }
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
      // Warm spill from the actual braziers along the sterns.
      const pools=rows.map(([x,z])=>W.fires.reduce((s,[gx,gz])=>
        s+2**(-.72*((x-gx)**2+(z-gz)**2)),0));
      g.setAttribute('poolAtRoot',new T.InstancedBufferAttribute(new Float32Array(pools),1));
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
    for(const {centre,mesh} of patches)
      mesh.visible=state!=='ready' && centre+6>u.harvest.value && Math.abs(centre-x)<(near+far)*.5+6;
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
        const v=Math.round(255*force*t*t*(3-2*t));
        const cell=a>>2;
        const bend=dir*v/255;
        if(Math.abs(bend)>Math.abs(drive[cell])){
          drive[cell]=bend;
          swinging=true;
        }
        if(live)data[a+3]=Math.max(data[a+3],v);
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
      const heavy=who.kind==='toad'||who.kind==='mink', animal=who.kind==='hare'||who.kind==='deer';
      if((who.mode==='act'||who.mode==='charge')&&(next.get(who)||0)<shared.uTime.value){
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
    for(const a of arrows)if(a.mode==='fly'&&a.y>265&&margin(a.x/20)>0)
      stamp(a.x/20,0,.92,.46,.51,Math.sign(a.vx));
    else if(a.mode==='float'){stamp(a.x/20,2.42,1.48,1.64,1,.42,true);impact(a,2.42);}
    else if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.42,2.8,1,0,true);impact(a,.9);}
    for(const bird of flock)if(bird.mode==='fly'||bird.mode==='dive')
      stamp(bird.x/20,.6,1.48,1.58,.73,bird.face*.42,true);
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
      varying float glint;
      uniform float uTime;
      void main(){
        float t=uTime-startAt.z, k=speed.z;
        bool fly=startAt.w<0.;
        glint=0.;
        if(t<0.||t>(fly?2.45:.94)){gl_Position=vec4(2.);return;}
        vec2 q=position.xy-vec2(0.,.5);
        if(fly){
          glint=sin(t*1.28);
          tex=q;
          q*=.106*glint;
          vec3 at=vec3(startAt.x+.37*sin(t*3.+k*15.)+.38*t,.77+.47*t+.1*sin(t*6.+k*13.),startAt.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(at+vec3(q,0.),1.);
          return;
        }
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
      varying float glint;
      uniform sampler2D garden;
      uniform vec3 uSunCol;
      uniform float uNight;
      void main(){
        if(glint>0.){
          gl_FragColor=vec4(vec3(.54,.95,.76)*glint,1.-smoothstep(.16,.5,length(tex)));
          return;
        }
        vec4 ink=texture2D(garden,tex);
        if(ink.a<.2)discard;
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.025,.1,.18),uNight),ink.a);
      }`
  });
  const mesh=new T.Mesh(g,m);
  mesh.frustumCulled=false;
  mesh.layers.set(1);
  scene.add(mesh);
  let seed=0, until=-1, lastFly=-1;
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
      // A firefly leaves the reeds after the falling seeds, every few steps.
      if(shared.uNight.value>.65 && t>lastFly+.39 && z<2){
        const s=++seed,i=s%count;
        births.setXYZW(i,x+(rnd(s,6)-.5)*2,-.54-rnd(s,7),t,-1);
        speeds.setXYZW(i,0,0,rnd(s,3),0);
        until=t+2.45;
        lastFly=t;
      }
      births.needsUpdate=speeds.needsUpdate=true;
      until=Math.max(until,t+.94);
    },
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
