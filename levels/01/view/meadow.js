// Glasshouse gardens. Fixed roots, shared light and the spring grid from the plain.
import * as T from 'three';
import {shared, PHONE, letGo, spare, poolsGLSL, painting} from './mat.js';
import {GLOWS, gateLight} from './areas.js';
import {bladeSheet, furrows, airflow, AIR, airGLSL} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

// Use ?meadow=today for the short lawn.
// false: phones keep the short lawn and don't load the picture.
export const PHONE_MEADOW = true;
const look = {
  height:[1,.81,1], density:[1,.85,1],
  tint:['#e8fcff','#bde3f7','#71ccff'], shade:[.31,.35,.36],
  depth:[1.04,1.04,.99,.96],
  size:[1.26,1.39,1.11,1.05,1.18,.9], width:[1.15,1.3,1.14,1.06,1.04],
  flowers:.205, heads:.127, accents:.31, weights:[1.6,3,3.3,2.1],
  drift:4.65, ribbon:1.75,
  wind:[.29,.83,15], rim:.17, glow:.62, touch:.56, flight:[1,.4,1],
};
const crossing = [[31,54],[64,84],[160,186]];
function margin(x){
  let d=-Infinity;
  for(const [a,b] of crossing)d=Math.max(d,Math.min(x-a,b-x));
  return d;
}
const trackWidth=56, cells=4;
let atlas;
export async function loadMeadow(){
  atlas=await painting('tex/meadow.webp');
  if(!atlas)return false;
  if(PHONE)atlas=phoneAtlas(atlas.image);
  atlas.colorSpace=T.SRGBColorSpace;
  return true;
}

// Flower colour and height follow different drifts.
function fieldNoise(x,z,seed){
  const i=Math.floor(x), j=Math.floor(z);
  const a=smooth(0,1,x-i), b=smooth(0,1,z-j);
  const row=k=>lerp(rnd(i,k+seed),rnd(i+1,k+seed),a);
  return lerp(row(j),row(j+1),b);
}
function colour(x,z){
  const l=look, f=x/l.drift, g=(z+.47*Math.sin(x*.49)+.23*Math.sin(x*.89+z*.5))*l.ribbon/l.drift;
  const i=Math.floor(f+.25*Math.sin(g)), j=Math.floor(g+.21*Math.sin(f*3));
  let u=rnd(i,100+j)*l.weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<3;i++)if((u-=l.weights[i])<0)return i;
  return 3;
}

// Match the bank triangles. Evaluating the continuous slope between the
// two-metre samples can leave roots hanging over the river.
function bankAt(x,z,groundAt){
  const a=2*Math.floor(x/2), b=2.4+.25*Math.floor((z-2.4)*4);
  const u=(x-a)*.5,v=(z-b)*4;
  const left=groundAt(a,b+.25),right=groundAt(a+2,b);
  return u+v<1?groundAt(a,b)*(1-u-v)+left*v+right*u:
    groundAt(a+2,b+.25)*(u+v-1)+left*(1-u)+right*(1-v);
}
function roots(place,groundAt,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]);
    for(let i=0;i<count;i++){
      const n=++seed, x=lerp(a-pad,b+pad,rnd(n,1)), z=lerp(z0,z1,rnd(n,2));
      const y=z>=2.4?bankAt(x,z,groundAt):groundAt(x,z);
      if(z>2.34 && y<-.06)continue;
      const back=zone===0, fringe=zone===3, k=rnd(n,3);
      const far=smooth(9,23,-z);
      const shoulder=smooth(.46,1.95,Math.abs(z));
      const end=Math.min(x-a,b-x)+.76*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const edge=smooth(-.68-pad*shoulder,4.05,end);
      // The road emerges first. Behind the stalls, flowers carry on to the hill.
      const space=Math.min(Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-4.95,
        Math.abs(x-CHESTS[0].x/20)-.62,Math.abs(x-LINES[1]/20)-1.6);
      const gap=smooth(-.35-.98*shoulder,2.35,space+.4*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8);
      // Near the path, break up the last dense group before the verge.
      const distance=Math.min(x-a,b-x,space+.65)+.39*Math.sin(3.2*z+.4*x)+.58*(k-.5);
      const taper=lerp(smooth(-.2,3.35,distance),1,smooth(1.05,3.25,Math.abs(z)));
      const keep=Math.min(edge,gap)*(.55+.45*taper)*(1-far*.86);
      if(keep<.035||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=2*l.flowers*smooth(.28,.72,patch);
      const marginFlower=lerp(smooth(.96,3.54,Math.min(x-a,b-x,space+1.3)),1,smooth(1.75,3.9,Math.abs(z)));
      const bloom=y>-.035 && rnd(n,5)<chance*marginFlower && rnd(n,6)<(.47+.53*smooth(.16,.76,keep))*(.15+.85*taper);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      const kind=fringe?4:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12+Math.floor(rnd(n,9)*2):bloom?
        (accent?8:4)+colour(x,z):kind===1?3:Math.floor(rnd(n,11)*3);
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      const h=[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.74+.29*fieldNoise(x*.51,z*.61,48)+.25*rnd(n,13))*(.12+.88*keep**.96);
      const slope=smooth(2.28,2.93,z);
      const bury=.047+.11*slope;
      add(x,z,h*(1-.32*slope)+.1*slope,k,w*(1-.43*slope),tile,y-bury);
    }
  }
  strip(-22,-7,2.42,0,6);
  strip(-7,-1.45,4.35,0,3.7);
  strip(-1.45,1.44,6,1,.55);
  strip(1.44,3.65,5.7,2,2.25);
  strip(1.15,3.68,4.4,3,2.75);
  // The hill behind the tents joins the two fields below roof height.
  if(place===0){
    for(let i=0;i<630;i++){
      const n=++seed,x=lerp(53.8,64.2,rnd(n,1)),z=lerp(-20,-4.8,rnd(n,2));
      const k=rnd(n,3),edge=smooth(0,3,Math.min(x-53.8,64.2-x));
      const keep=edge*smooth(4.8,9,-z)*smooth(21,15,-z);
      if(rnd(n,4)>.93*keep)continue;
      const bloom=rnd(n,5)<l.flowers;
      const tile=bloom?4+colour(x,z):Math.floor(rnd(n,7)*4);
      add(x,z,(.48+.38*k+.42*keep)*l.height[place],k,1.1*l.width[bloom?2:0],tile,groundAt(x,z)-.06);
    }
  }
  // Keep the camp road open. Follow the lip as it curves away from the path.
  if(place===0){
    const end=crossing[1][0];
    const count=384;
    for(let i=0;i<count;i++){
      const n=300000+i, x=lerp(b,end,(i+rnd(n,1))/count), k=rnd(n,2);
      const lush=fieldNoise(x*1.25,1,71);
      // Scatter fans on both sides of the break in the slope.
      const fan=i%3===1;
      const bed=fan?-.055-.16*rnd(n,3):-(.17+.47*lush)*rnd(n,3)**2;
      let lip=2.24;
      for(let d=.8;d>.004;d*=.5)if(bankAt(x,lip+d,groundAt)>bed)lip+=d;
      const z=i%3===2?lerp(1.54,lip-.12,rnd(n,4)):lip;
      const y=z<2.4?0:bankAt(x,z,groundAt);
      const h=fan?.405+.095*k+.09*lush:.24+.16*k+.16*lush;
      add(x,z,h,k,.45+.32*rnd(n,5),!fan && i%5<2?14:12,y-.055);
    }
    // A single small ox-eye grows on each of these fans.
    for(const x of [55.9,57.4,57.8,60.2,61.65,62.35]){
      const k=rnd(Math.round(x*100),31);
      add(x,2.1+.26*k,.58,k,.76,13,-.045);
    }
  }
  // Scattered singles extend past the last continuous clump on each verge.
  for(const end of [a,b])for(let i=0;i<55;i++){
    const n=seed+2000+i+end*100, k=rnd(n,4), t=rnd(n,2);
    const x=end+(end===a?-1:1)*(3.1*t-1.7), z=(i%2?1:-1)*(.87+1.01*rnd(n,3)+.25*t);
    if(Math.abs(x-CAMP/20)<3.8||Math.abs(x-MERCHANT.x/20)<1.9||
       Math.abs(x-CHESTS[0].x/20)<.82||Math.abs(x-LINES[0]/20)<1.26||Math.abs(x-LINES[1]/20)<1.26)continue;
    const bloom=i%4===0;
    add(x,z,(.26+.32*k)*(1-.32*t)*l.height[place],k,bloom?.31:.44,
      bloom?4+colour(x,z):12+(i%2),groundAt(x,z)-.045);
  }
  // Young plants trail onto the road and through the mown verge.
  const ends=[[a,1],[b,-1]];
  if(place===1)ends.push([MERCHANT.x/20-2,-1],[MERCHANT.x/20+2,1]);
  for(const [end,dir] of ends)for(let i=0;i<148;i++){
    const n=seed+Math.round(end*500)+i,k=rnd(n,42),front=i>=68;
    const z=front?1.32+1.32*rnd(n,41):(rnd(n,41)-.5)*2.9;
    const t=rnd(n,40);
    const x=end+dir*(2.62-(front?6.24:4.15)*t+.42*Math.sin(z*3.4));
    if(rnd(n,43)<t*t*.89 || Math.abs(x-CHESTS[0].x/20)<.73 ||
       (!front && (Math.abs(x-CAMP/20)<4 || Math.abs(x-MERCHANT.x/20)<1.9)))continue;
    const flower=!front && i%8===0 && t<.8;
    const h=(.19+.26*k+.17*flower+.3*(1-t))*(1-.5*t);
    add(x,z,h,k,(.3+.36*k)*(1-.28*t),flower?5+i%3:t>.55?14:12+i%2,groundAt(x,z)-.06);
  }
  // Plant by elevation, so fingers of foliage follow the meandering shoreline.
  const count=Math.ceil((b-a+6)*24*l.density[place]);
  for(let i=0;i<count;i++){
    const n=++seed,k=rnd(n,2),x=lerp(a-3,b+3,(i+k)/count);
    const down=rnd(n,6), bed=-(.71+.14*fieldNoise(.97*x,2,61))*down**1.46;
    const edge=smooth(-2.8,2.1,Math.min(x-a,b-x)+.55*Math.sin(x*2+down*4));
    const patch=fieldNoise(x*.48+down*.25,1.5*down,66);
    const lush=smooth(.19,.75,patch);
    if(rnd(n,5)>edge*(.93-.54*down+lush*.59))continue;
    let z=2.24;
    for(let d=.8;d>.004;d*=.5)if(bankAt(x,z+d,groundAt)>bed)z+=d;
    const bloom=rnd(n,7)<.082+.25*l.flowers+.115*down;
    const kind=bloom?2:rnd(n,9)<.34?0:4;
    const tile=bloom?4+colour(x,z):kind?12+Math.floor(k*2):Math.floor(k*3);
    const lip=1-smooth(.09,.55,down);
    const w=(bloom?.37:.28+.25*lush)*l.width[kind]*(.73+.37*k+.24*lip);
    const h=(.47+.4*lush+.24*rnd(n,10)+.065*bloom-.17*down)*l.size[kind]*l.depth[3]*l.height[place];
    const tall=h*(.46+.54*edge)+.1+.13*lip*edge;
    if(down<.26 || rnd(n,15)<.19+.44*lush || bloom)
      add(x,z,tall,k,w,tile,bed-.095);
    // Each tongue has a low mat of grass shared by its flowers and
    // the waterline. Sink the small rosettes at their own elevation.
    const steps=2+Math.floor(2.5*down+.5*k);
    for(let j=0;j<steps;j++){
      const tx=x+(rnd(n,j+17)-.5)*.49;
      const tz=z+.095*rnd(n,j+35)-(z-2.56)*.75*j/steps;
      const seedling=rnd(n,j+22);
      const ht=.195+.285*seedling+.115*lush;
      add(tx,tz,ht,seedling,.38+.39*rnd(n,29+j),rnd(n,55+j)<.23?12+j%2:14,bankAt(tx,tz,groundAt)-.048);
    }
  }
}

// Light once per clump, including the sun, shadows and the garden lamps.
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
  m.customProgramCacheKey=()=>'meadow';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      attribute vec2 foot; attribute float poolAtRoot;
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 gait,burst;
      uniform vec3 breeze, meadowView;
      uniform float cutHeight,uFine;
      ${poolsGLSL}
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      // Skip out-of-view roots before sampling tracks. Allow room for the tip to swing.
      if(abs(x-meadowView.x)>meadowView.y-z*meadowView.z+3.8){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      int place=x<59.?0:x<120.?1:2;
      // The bank feather mask is always transparent below this point.
      float y=z>2.71?max(position.y,.075):position.y;
      float boundary=x-harvest-.51*k+.31*sin(3.*z);
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      if(z> -3.2)h*=.27+.73*smoothstep(.04,2.85,boundary);
      if(cut>.999 && !(z< -10. && z> -13.6 && tile>=4. && tile<12. && k>.67)){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      h=mix(h,cutHeight*(1.24+.83*k),cut);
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
      float rise=mix(h,min(h,1.01+.13*k),front);
      // Keep a knee-high rank across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.39+.115*k+.18*smoothstep(.86,1.,k)+.096*max(0.,dz-.5);
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.59,1.62,abs(side)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.19+.15*z+.115*k),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.62,.76,z));
      rise=mix(rise,min(rise,max(.21+.125*k,rise*(.45-.17*k))),fold);
      float tread=(1.-smoothstep(.66,1.66,abs(dz)))*back;
      rise*=1.-.51*tread*(1.-smoothstep(-.4,.15,dz))*(1.-fold);
      // Lay folded blades along the track.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse;
      rise*=1.-min(.3,.31*bend*bend);
      // A fan of leaves grows from one small crown on the sloping bank.
      float bank=smoothstep(2.22,2.71,z);
      // Skip the empty sides of the slimmer painted stems, keeping the UVs aligned.
      float across=position.x;
      if(tile==3.)across*=mix(.36,.94,min(1.,y*2.));
      else if(tile>=4. && tile<11.)across*=tile<8.?.88:.94;
      crown=vec2(across,bank);
      float ground=mix(foot.x,foot.y,across+.5);
      vec3 transformed=vec3(x+across*w,card.z+y*rise+(1.-y)*ground,z);
      float joint=mix(y,y*y,.65);
      transformed.x+=joint*bend*min(1.35,h);
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.055+.16*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(across*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=place==2?uNight:0.;
      poolLight=poolAtRoot;
      vec3 sun=bladeOf().rgb;
      float pool=.84+.16*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*(place==1?pool:1.);
      light_*=mix(shades[place],1.15,y)*mix(1.-.17*shelter,1.,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*across*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      light_*=mix(1.,.71+.38*y,bank);
      emission=vec3(0.);
      // The road and the short lawn receive open sky and firelight after sunset.
      if(place<2 && uLocal.x>0. && uFine>0.){
        float evening=sqrt(uLocal.x)*uFine;
        float fire=warmSpill(transformed);
        vec3 sky=mix(vec3(.032,.046,.041),vec3(.026,.046,.055),uLocal.y);
        light_*=mix(vec3(1.),vec3(.78,1.08,1.22),evening);
        // The river opens the bank to more sky. The last warm light stays on the tips.
        float openBank=smoothstep(.6,2.45,z);
        float fill=mix(.96+.44*openBank,.76+.26*openBank,uLocal.y);
        light_+=evening*(1.-uLocal.y)*y*y*vec3(.088,.032,.004);
        emission=evening*sky*fill*(.82+.24*y)*(1.-.12*shelter);
        emission+=uFine*uLocal.x*fire*vec3(.43,.198,.052)*(.6+.4*y);
      }
      if(place==2 && tile<12. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.36,.79,fract(31.7*k));
        float light=(.085+.63*shine.y)*glade*bud+.14*bank*bud+(.15+.65*shine.z)*touch*(.48+.52*bud);
        vec3 hue=mix(vec3(.045,.86,.82),vec3(.09,.49,1.),smoothstep(.44,.94,drift_));
        hue=mix(hue,vec3(.54,.24,1.),smoothstep(.37,.95,sin(x*.97-z*.75+k)));
        emission=hue*uNight*light*1.28*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform float uBlood;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      // Short folded leaves have a steep vertical derivative. Keep the fine horizontal detail.
      float bias=.12+.89*smoothstep(3.2,10.,footprint)-.82*shelter;
      vec4 ink=texture2D(garden,tex,mix(bias,-.16,crown.y));
      if(ink.a<.14)discard;
      // Let soil show through the lower corners of bank tufts.
      if(crown.y>0.){
        float base=abs(crown.x)*2.;
        ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
        float fringe=.092*sin(62.*crown.x+3.1*sin(27.*crown.x));
        ink.a*=mix(1.,smoothstep(.22,.57,stem+fringe),crown.y);
        if(ink.a<.14)discard;
      }
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep veins and value differences when a flower bends away.
      vec3 leaf=vec3(.68,1.24,.275)*min(grey,.325);
      pigment=mix(pigment,leaf,shelter*.9);
      vec3 bounce=rimLight*(1.-ink.a)*vec3(.42,.31,.16);
      vec3 colour=pigment*light_+bounce, glow=vec3(0.);
      if(moon>.001){
        // Only seeds and petals catch the travelling light.
        float bloom=max(ink.r,ink.b);
        float tip=smoothstep(.58,.85,stem)*smoothstep(.043,.28,bloom)*smoothstep(-.018,.06,bloom-ink.g*.84);
        // Skylight still picks out the ribs of leaves below the blooms.
        float value=dot(colour,vec3(.24,.57,.19));
        vec3 teal=vec3(.07,.82,1.24);
        vec3 lit=teal*(.011+.24*grey+.37*value)*(.52+.48*stem);
        lit+=poolLight*vec3(.01,.105,.2)*(.25+grey);
        lit*=1.-.21*shelter;
        // The small leaves by the water catch cool reflected light.
        lit+=crown.y*vec3(.005,.086,.122)*(.08+grey*1.6)*(.36+.64*stem);
        colour=mix(colour,lit,moon*mix(.84-.22*tip,.97,shelter));
        glow=emission*tip;
        colour+=glow;
      }else colour+=emission*(.63+1.9*grey);
      // Under the red moon the field dries to blood and copper with the lawn and the trees. A few flowers keep a faint glow.
      if(uBlood>0.){
        float lit=dot(colour-glow,vec3(.28,.55,.17));
        vec3 dry=lit*mix(vec3(1.35,.35,.30),vec3(1.62,.60,.24),stem*stem)*.86;
        colour=mix(colour,dry+glow*.4,uBlood*.95);
      }
      diffuseColor.rgb=colour;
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

// Skip whole cells before lighting. Only the boundary blades need a test against gx.
export function meadowCell(x,r){
  if(x-r<=shared.uTownR.value)return false;
  for(const [a,b] of crossing)if(x-r>=a && x+r<=b)return true;
  return false;
}
export const skipLawn=PHONE?`if(((${crossing.map(([a,b])=>`gx>=${a}. && gx<=${b}.`).join(')||(')})) && gx>uTownR){
  gl_Position=vec4(2.,2.,2.,1.);return;
}`:'';

function phoneRoots(place,groundAt,add){
  const [a,b]=crossing[place], l=look;
  let seed=place*100000;
  // Stagger the crowns. The spaces between them are smaller than a fan of leaves.
  function row(depth,jitter,step,height,width,flowers=0,offset=0){
    for(let at=a-1.6;at<b+1.6;at+=step){
      const n=++seed,k=rnd(n,3),x=at+(rnd(n,1)-.5)*step*.74;
      const z=depth+(rnd(n,2)-.5)*jitter;
      // Carry the colours from the near shoulder just behind the actors.
      const drift=z+offset;
      const edge=margin(x)+.57*Math.sin(z*2.15+x*.36)+1.2*(k-.5);
      const space=Math.min(Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-4.95,
        Math.abs(x-CHESTS[0].x/20)-.62,Math.abs(x-LINES[1]/20)-1.6);
      const keep=Math.min(smooth(-1.35,2.9,edge),smooth(-.8,2.35,space+.4*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8));
      if(keep<.04||rnd(n,4)>Math.sqrt(keep))continue;
      let tile=Math.floor(rnd(n,5)*3);
      if(flowers){
        const patch=fieldNoise(x/l.drift*1.55,drift*l.ribbon/l.drift*1.55,33);
        const bloom=rnd(n,6)<flowers*(.06+.84*smooth(.28,.72,patch));
        if(!bloom && z< -2 && rnd(n,7)>.53)continue;
        tile=bloom?(z< -2.35&&k<l.accents?8:4)+colour(x,drift):k<.7?3:tile;
      }else if(z>2.42)tile=12+Math.floor(k*2);
      const lush=fieldNoise(x*.43,z*.57,48);
      const growth=(.56+.51*lush+.38*rnd(n,13))*(.15+.85*keep);
      let h=height*l.height[place]*growth;
      if(z>0)h=Math.min(h,.19*z+.44+.37*k);
      const w=width*(.85+.29*rnd(n,12))*(.73+.27*keep);
      if(tile===3||tile===7||tile===11)h*=z>0?1.32:1.07;
      const y=z>2.4?bankAt(x,z,groundAt):groundAt(x,z);
      add(x,z,h,k,w,tile,y-.065,y<-.025);
    }
  }
  row(-6.72,.92,1.19,1.54,1.86);
  row(-6.13,1.2,.83,1.78,1.38,.93);
  row(-4.3,1.4,1.18,1.34,1.5);
  row(-3.23,1.3,.74,1.66,1.25,1.12);
  row(-2.4,.8,.85,1.34,1.19);
  row(-2.04,.66,.64,1.41,1.11,1.32);
  row(-1.72,.41,.68,1.1,.99,1.16,3.26);
  row(-.94,.94,.39,1.42,.97,.56);
  row(-.58,.88,.59,1.22,1.04);
  row(-.31,.54,.42,1.18,.92,.89,1.92);
  row(-.12,.21,.56,.68,.82);
  row(.65,.84,.46,.55,.88);
  row(1.34,.97,.44,.88,.92);
  row(1.49,1.06,.48,1.14,.91,.98);
  row(2.04,.85,.50,.85,.92);
  row(2.31,.74,.55,.9,.81,.94);
  row(2.53,.62,.64,.63,.74);
  // Fill small gaps in the hollow with short, upright fans.
  row(.89,.71,.46,.57,.86);

  // Follow the curved waterline by height instead of planting a straight hedge.
  for(let at=a-1.7;at<b+1.7;at+=.072){
    const n=++seed,k=rnd(n,3),x=at+.072*k;
    const lush=smooth(.19,.75,fieldNoise(x*.56,1,66));
    const down=(.42+.55*lush)*rnd(n,6)**1.72;
    const keep=smooth(-1.6,1.85,margin(x)+.55*Math.sin(x*2+down*4));
    if(rnd(n,5)>keep*(.89-.52*down+.24*lush))continue;
    const bed=-.67*down;
    let z=2.24;
    for(let d=.8;d>.004;d*=.5)if(bankAt(x,z+d,groundAt)>bed)z+=d;
    const bloom=down<.32 && rnd(n,7)<.22;
    const tile=bloom?4+colour(x,z):down>.115?14:12+Math.floor(k*2);
    const toe=smooth(.08,.57,down);
    const h=(.43+.22*lush+.15*bloom-.29*toe+.22*(k-.5))*(.48+.52*keep);
    const w=lerp(.54+.17*k,.25+.22*rnd(n,8),toe);
    add(x,z,h,k,w,tile,bankAt(x,z,groundAt)-.092,true);
  }
}

// Use the lawn's lighting pass and texture. Negative height marks fixed
// roots which don't travel with the camera. The painting supplies the colour.
export const meadowLight=lawn=>`if(spot.z<0.){
  hue=vec3(1.);
  held=1.;
  at=vec3(spot.x,-.68*spot.z,spot.y);
}else{${lawn}}`;

function plantPhone(W,scene,groundAt,sheet){
  const harvest={value:0};
  const vary='varying vec2 tex; varying vec3 light_,glow,sky; varying float edge; uniform vec2 gateLight;';
  const m=new T.ShaderMaterial({
    uniforms:{...shared,...AIR,...sheet.uniforms,harvest,gateLight,garden:{value:atlas},
      tints:{value:look.tint.map(c=>new T.Color(c))}},
    userData:{blades:true},blending:T.NoBlending,
    vertexShader:`
      ${vary} ${sheet.vertex} ${airGLSL}
      attribute vec4 spot,card;
      uniform float uTime,uWind,uNight,harvest;
      uniform vec3 uPlayer,uSunCol,uSunDir,tints[3];
      void main(){
        float x=spot.x,z=spot.y,h=spot.z,k=spot.w;
        float w=abs(card.x),tile=card.y,y=position.y;
        bool bank=card.x<0.;
        int place=x<59.?0:x<120.?1:2;
        float wild=smoothstep(-.45,.64,x-harvest-k*.5);
        if(wild<.001){gl_Position=vec4(2.,2.,2.,1.);return;}

        float phase=(x+.46*z)*${2*Math.PI/look.wind[2]}-uTime*${look.wind[1]*.28};
        float wave=sin(phase+.78*sin(z*.56+x*.135-uTime*.13));
        wave*=.38+.62*smoothstep(.35,1.35,h);
        wave*=1.-.72*smoothstep(2.,7.,-z);
        float lean=.08+(k-.5)*.36+wave*uWind*${look.wind[0]*1.46};
        // Bend the two shoulders outwards. Open a quieter space along her sightline.
        vec2 d=spot.xy-uPlayer.xz;
        float reach=1.-smoothstep(.2,1.14,uPlayer.y);
        float ray=d.x+(x-cameraPosition.x)*d.y/max(4.,cameraPosition.z-z);
        float space=reach*(1.-smoothstep(.56,1.76,abs(ray+.16*lean)));
        float fold=space*(1.-smoothstep(1.,3.55,abs(d.y)));
        float bend=lean*(1.-.7*fold)+.58*fold*clamp(d.x*1.6,-1.,1.);
        // The air of a passing arrow, along the line of sight.
        vec2 air=flown(x+(x-cameraPosition.x)*z/max(4.,cameraPosition.z-z))*(1.-smoothstep(2.4,5.2,-z));
        fold=max(fold,air.x);bend+=air.y;
        float joint=y*(.35+.65*y);
        float rise=h*(.23+.77*wild)*(1.-.49*fold-.20*bend*bend);
        vec3 p=vec3(x+position.x*w,card.z+position.z+y*rise,z);
        p.x+=joint*bend*min(1.35,h);
        // Give the tips near the road the depth of the far shoulder.
        // Coins and feet stay in front while the roots stay in the ground.
        if(z> -1.8 && !bank){
          float clear=.049+.018*z+.008*k;
          float push=min((z+1.66-.08*z)/max(4.,cameraPosition.z-z),max(0.,p.y-clear)/max(.8,cameraPosition.y-p.y));
          p+=(p-cameraPosition)*push;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        // Keep the flowers round even on the short front stems.
        float v=z>0. && tile>=3. && tile<12. ? .18+.82*y : y;
        edge=bank ? 1.-y : 0.;
        tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),v-.5)*.953125)*.25;
        vec3 sun=bladeOf().rgb;
        light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.09*wave);
        light_*=mix(.32,1.22,y);
        light_+=uSunCol*${look.rim}*y*y*(.72+.28*wave)*(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
        // Let sky reach the hollow while the taller stems stay in shade.
        float hollow=space*smoothstep(-.15,.88,z);
        light_*=1.-.37*space+.32*hollow;
        light_*=1.-.18*smoothstep(3.,7.,-z);
        light_*=mix(vec3(1.),vec3(1.46,1.11,1.18),smoothstep(-2.,.5,z));
        if(tile==3.||tile==7.||tile==11.)light_*=vec3(1.12,1.07,.95);
        glow=vec3(0.);
        sky=vec3(0.);
        if(place==2){
          float red=gateLight.y;
          float moon=uNight*(.28+.72*y)*(1.-.9*space+.77*hollow);
          moon*=1.-.33*smoothstep(-1.,2.8,z);
          sky=mix(vec3(.065,.61,1.23),vec3(.4,.69,.89),red)*moon;
          light_*=1.-.77*uNight;
          float pool=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
          vec3 hue=mix(vec3(.045,.86,.92),vec3(.64,.29,1.),smoothstep(.37,.95,sin(x*.97-z*.75+k)));
          glow=hue*moon*y*y*(1.-space)*(.09+.65*pool*pool*k+.24*card.w)*(1.-.91*red);
        }else{
          // The open bank still catches sky after sunset.
          float evening=smoothstep(.02,.73,uNight);
          light_*=1.-.39*evening;
          sky=vec3(.018,.021,.027)*evening*(.5+.5*y)*(1.-.21*space);
          // The farthest plants stand in the same evening haze as the land behind them, never as a black hedge.
          sky+=vec3(.62,.72,.46)*evening*smoothstep(3.4,6.2,-z);
        }
      }`,
    fragmentShader:`
      ${vary}
      uniform sampler2D garden;
      void main(){
        vec4 ink=texture2D(garden,tex,.12);
        if(ink.a<.42+.67*edge*edge)discard;
        float value=dot(ink.rgb,vec3(.27,.58,.15));
        vec3 c=mix(ink.rgb,vec3(value),.08)*light_;
        c+=sky*(.011+.26*value);
        if(glow.g>0.){
          float tip=smoothstep(.02,.23,max(ink.r,ink.b)-ink.g*.84);
          c+=glow*tip;
        }
        gl_FragColor=vec4(c,1.);
      }`
  });

  // One indexed bunch. The outer thirds taper around the painted silhouettes.
  const rows=[],roots=[],spots=[],cards=[],points=[],indices=[],cuts=[];
  for(let i=0;i<crossing.length;i++)phoneRoots(i,groundAt,(...row)=>rows.push(row));
  rows.sort((a,b)=>Math.floor(a[0])-Math.floor(b[0])||b[1]-a[1]);
  for(const [x,z,h,k,w,tile,foot,bank] of rows){
    while(cuts.length<=x)cuts.push(indices.length);
    const pool=x>120?Math.min(1,GLOWS.reduce((s,[gx,,gz,,,r])=>
      s+2**(-20*((x-gx)**2+(z-gz)**2)/(r*r)),0)):0;
    const i=points.length/3, heads=tile>=3&&tile<12;
    spots.push(x,z,-h,k);
    // Leave out hidden stalks deep in the field.
    const bottom=z< -3.8 ? .24 : z< -2 && h>1.1 ? .46 : z<-.6 && h>.85 ? .36 : heads && z<2.5 && h>.74 ? .27 : 0;
    const footWidth=z>=2.4 ? .075 : heads ? .12 : .27;
    const middle=Math.max(bottom+.17,heads ? .65 : z>=2.4 ? .62 : .5);
    const crown=heads ? .42 : .29;
    for(const [y,r] of [[bottom,footWidth],[middle,.5],[1,crown]]){
      for(const side of [-1,1]){
        // Match the bank at each foot so the river never shows below the roots.
        const slope=z>=2.4?bankAt(x+side*r*w,z,groundAt)-bankAt(x,z,groundAt):0;
        points.push(side*r,y,(1-y)*slope);
        roots.push(x,z,h,k);
        // A negative width marks the bank. These roots follow the slope.
        cards.push(bank?-w:w,tile,foot,pool);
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
  mesh.userData.span3=[-7.7,4];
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

export function plant(W,scene,groundAt,treeZ,blades){
  if (PHONE) return plantPhone(W,scene,groundAt,blades);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector3(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    meadowView:{value:new T.Vector3(0,1e4,0)},cutHeight:{value:.26*look.size[5]}};
  // Thin the existing lawn just where the wild verge spills onto the bank.
  const lawn=W.grass.material, compile=lawn.onBeforeCompile;
  lawn.onBeforeCompile=(s,r)=>{
    compile.call(lawn,s,r);
    s.uniforms.harvest=u.harvest;
    s.vertexShader='uniform float harvest;\n'+s.vertexShader.replace('if(keep<.34)',`
      float verge=0.;
      if(gq.y>1.5){
        float wild=${[[crossing[0][0],crossing[1][1]],crossing[2]].map(([a,b])=>'min(gx-'+a+'.,'+b+'.-gx)').reduce((a,b)=>'max('+a+','+b+')')};
        verge=smoothstep(-3.,1.35,wild+.58*sin(gq.y*4.+gx*.83))*smoothstep(.05,1.8,gx-harvest);
        keep*=1.-smoothstep(.03,1.,verge)*(.54+.46*fract(spot.w*9.7));
        if(keep<.34){gl_Position=vec4(2.,2.,2.,1.);return;}
      }
      if(keep<.34)`).replace('#include <project_vertex>',`
      vG*=mix(vec3(1.),vec3(.53,.71,.64),verge);
      #include <project_vertex>`);
  };
  const {sheet,m}=leaves(scene,u), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,groundAt,(x,z,h,k,w,tile,y)=>{
      // Stop at the foot of the cave before the coarse hill triangles
      // diverge from the height function beneath individual plants.
      if(z< -6){
        const slope=Math.hypot(groundAt(x+.8,z)-groundAt(x-.8,z),groundAt(x,z+.9)-groundAt(x,z-.9));
        const room=1-smooth(.11,.45,slope+Math.max(0,y-.16));
        if(room<.08 || k>room) return;
        h*=room;
        w*=.48+.52*room;
        y-=.04+.18*(1-room);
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
      // Bake the pools at the same positions and radii as the ground.
      const pools=rows.map(([x,z])=>place===2?Math.min(1,GLOWS.reduce((s,[gx,,gz,,,r])=>
        s+2**(-20*((x-gx)**2+(z-gz)**2)/(r*r)),0)):0);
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
    // The two supplied half widths are measured at depths 7 and 18.5.
    const slope=near==null?0:(far-near)/11.5;
    u.meadowView.value.set(x,far-18.5*slope,slope);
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
    // Move the wide grid in whole six-cell steps to avoid copying it on every stride.
    const dx=Math.round((shared.uCam.value-centre.value)*cells/6)*6;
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
    // R holds the trail, B the glow and A the immediate clearance.
    const nearby=margin(centre.value)>-trackWidth/2-6;
    const release=Math.ceil(dt*1080);
    if(!empty)for(let i=0;i<data.length;i+=4){
      if(data[i])data[i]=Math.max(0,data[i]-drop);
      if(data[i+2])data[i+2]=Math.max(0,data[i+2]-dim);
      if(data[i+3])data[i+3]=Math.max(0,data[i+3]-release);
    }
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
      const heavy=who.kind==='thornboar', animal=who.kind==='hare'||who.kind==='deer';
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
      uniform float uNight,uBlood;
      void main(){
        vec4 ink=texture2D(garden,tex);
        if(ink.a<.2)discard;
        gl_FragColor=vec4(ink.rgb*(vec3(.39,.55,.69)+uSunCol*1.52)+mix(vec3(.11,.07,.026),vec3(.025,.1,.18),uNight),ink.a);
        if(uBlood>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,dot(gl_FragColor.rgb,vec3(.28,.55,.17))*vec3(1.35,.42,.30),uBlood*.84);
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
