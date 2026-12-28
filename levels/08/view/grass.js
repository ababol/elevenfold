// Bubble Trench. Fixed roots, shared light and the track grid from the meadow.
import * as T from 'three';
import {shared} from './mat.js';
import {bladeSheet} from './blades.js';
import {rnd, smooth, lerp} from './kit.js';

const LOOKS = {
  c:{
    height:[1,.94,1], density:[1,.98,1],
    tint:['#fff0f8','#fbebff','#f2e7fa'], shade:[.47,.47,.46],
    depth:[1.18,1,.72,.89], fill:[.82,.88,.86,.95],
    size:[.85,.86,1.08,1.2,.89], width:[1.12,1.26,1.68,1.78,1.03],
    flowers:.39, heads:.069, accents:.6, weights:[3.4,1.6,1.4,2.2],
    group:.87, drift:4.08, ribbon:1.75, clump:.81,
    wind:[.26,1.11,17,.92], rim:.102, glow:.37, touch:.45,
    night:[.15,.88,1.37], hollow:[.35,1.04,1.17]
  },
  b:{
    height:[1,.94,1.02], density:[1,1,1],
    tint:['#fff3cd','#ffe3cc','#ffefcc'], shade:[.47,.45,.44],
    depth:[2.02,1.3,.85,.99], fill:[.24,.58,.38,.28],
    size:[.94,1.33,1.28,1.53,.85], width:[1.21,1.82,2.28,2.72,1.09],
    flowers:.69, heads:.15, accents:.78, weights:[3,3,2,2],
    group:.6, drift:4, ribbon:1.55, clump:.55,
    wind:[.42,1.05,21,1.08], rim:.145, glow:.21, touch:.26,
    night:[1.28,.57,.37], hollow:[1.31,1.03,.39]
  },
  a:{
    height:[1,.97,1], density:[1,.96,1],
    tint:['#e6fff6','#dffbff','#caffff'], shade:[.41,.4,.42],
    depth:[4.23,1.76,.86,.92], fill:[.205,.55,.42,.18],
    size:[1.2,1.29,1.16,1.19,.99], width:[1.61,1.63,1.96,1.88,1.14],
    flowers:.34, heads:.14, accents:.58, weights:[3,2,1.5,2],
    group:.89, drift:4.65, ribbon:1.75, clump:.8,
    wind:[.38,1.17,25,1], rim:.095, glow:.44, touch:.43,
    night:[.08,.87,1.26], hollow:[.16,1.26,1.04]
  },
};
const choice=new URLSearchParams(location.search).get('grass'), look=LOOKS[choice];
const crossing = [[31,54],[64,85],[160,188]];
const margin = x => Math.max(...crossing.map(([a,b])=>Math.min(x-a,b-x)));
const trackWidth=56, cells=4;
let atlas;
export async function loadGrass(){
  atlas=await new T.TextureLoader().loadAsync('tex/grass-'+choice+'.png');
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

// Interpolate the actual sand triangles. The shore has extra, unevenly spaced rows.
function sand(groundAt,xs,zs){
  function below(arr,q){
    let a=0,b=arr.length-1;
    while(b-a>1){
      const i=(a+b)>>1;
      if(arr[i]<=q)a=i;else b=i;
    }
    return a;
  }
  return (x,z)=>{
    const i=below(xs,x), j=below(zs,z);
    const a=xs[i],b=zs[j],c=xs[i+1],d=zs[j+1];
    const u=(x-a)/(c-a), v=(z-b)/(d-b);
    const left=groundAt(a,d),right=groundAt(c,b);
    return u+v<1?groundAt(a,b)*(1-u-v)+left*v+right*u:
      groundAt(c,d)*(u+v-1)+left*(1-u)+right*(1-v);
  };
}

function roots(place,groundAt,add){
  const [a,b]=crossing[place],l=look;
  const vents=LEVEL.springs.map(g=>g.x/20).filter(x=>x>a-6&&x<b+6);
  let seed=place*100000;
  function strip(z0,z1,rate,zone,pad){
    const count=Math.ceil((b-a+2*pad)*(z1-z0)*rate*l.density[place]*l.fill[zone]);
    for(let i=0;i<count;i++){
      const n=++seed,x=lerp(a-pad,b+pad,rnd(n,1)),z=lerp(z0,z1,rnd(n,2));
      const y=groundAt(x,z);
      if(y<-.22)continue;
      const back=zone===0, fringe=zone===3,k=rnd(n,3);
      const far=smooth(6,14,-z);
      const shoulder=smooth(.46,2.1,Math.abs(z));
      const end=Math.min(x-a,b-x)+.72*Math.sin(z*1.65+x*.36)+1.2*(k-.5);
      const edge=smooth(-.62-pad*shoulder,3.2,end);
      const space=Math.min(Math.abs(x-MERCHANT.x/20)-1.96,Math.abs(x-CAMP/20)-4.95,
        Math.abs(x-CHESTS[0].x/20)-.62,Math.abs(x-LINES[1]/20)-1.6,Math.abs(x-LINES[3]/20)-1.8);
      const gap=smooth(-.12-.72*shoulder,2.37,space+.38*Math.sin(z*3)+Math.max(0,-z-1.6)*1.8);
      // Leave a sand bowl for the hinge, with a low fringe along the near rim.
      const vent=Math.min(...vents.map(s=>Math.abs(x-s)));
      const bowl=smooth(1.20,2.22,vent+.69*Math.max(0,-z-.43)+.13*Math.sin(5*z+x));
      const room=lerp(bowl,.62+.38*bowl,smooth(1.06,2.28,z));
      const keep=Math.min(edge,gap,room)*(1-.89*far);
      if(keep<.032||rnd(n,4)>Math.sqrt(keep))continue;
      const patch=fieldNoise(x/l.drift*1.55,z*l.ribbon/l.drift*1.55,33);
      const chance=l.flowers*lerp(1,2*smooth(.28,.72,patch),l.clump);
      const bloom=rnd(n,5)<chance && rnd(n,6)<.47+.53*smooth(.16,.76,keep);
      const accent=back && z< -2.35 && rnd(n,7)<l.accents;
      // Keep short rosettes at our feet instead of squashing the taller kelp.
      const rosette=choice==='b' && z>-.5 && rnd(n,28)<.72;
      const kind=fringe?4:rosette?0:bloom?(accent?3:2):rnd(n,8)<l.heads?1:0;
      const tile=fringe?12+Math.floor(rnd(n,9)*2):rosette?Math.floor(rnd(n,11)*3):bloom?
        (accent?8:4)+colour(x,z,rnd(n,10)):kind===1?3:Math.floor(rnd(n,11)*3);
      const w=[1.1,1,.82,1.05,.92][kind]*l.width[kind]*(.88+.24*rnd(n,12))*(1+far*.46);
      // Grow in drifts, with sand channels showing between distant fans.
      const bed=fieldNoise(x*.35+.24*Math.cos(z),z*.49,79);
      const dune=lerp(1,.36+.76*smooth(.28,.8,bed),smooth(1.38,4,-z));
      const h=dune*[1,1.23,1.3,1.58,.62][kind]*l.size[kind]*l.depth[zone]*l.height[place]
        *(.6+.46*fieldNoise(x*.51,z*.61,48)+.32*rnd(n,13))*(.15+.85*keep);
      // Individual kelp stipes rise in small groups from the lower blades.
      const tall=choice==='b' && back && kind!==0 && z< -2.35;
      if(tall && rnd(n,22)>.23+.68*smooth(.28,.62,bed))continue;
      // Sandy gaps between the short runners where feet cross the road.
      const lane=smooth(-1.04,-.2,z)*(1-smooth(.62,1.53,z));
      if(rnd(n,27)<lane*.42)continue;
      // Keep the long ribbons below the crowns of the cuttable kelp.
      const blade=choice==='a' && back?Math.min(4.5+1.19*k,h):
        choice==='b' && back?Math.min(4.04+.95*k,h):h;
      const short=lerp(blade,Math.min(blade,.34+.21*k),lane);
      const near=choice==='c'?0:smooth(-.86,.02,z);
      const width=w*(.58+.42*keep)*(1-.26*lane);
      if(choice!=='c' && z>-.5){
        // A few runners from the main bed, never chips scattered on the sand.
        if(z>.64 || keep<.56 || short<.36 || rnd(n,32)>.45)continue;
        add(x,z,short,k,.71*width,12+(n%2),y-.07);
      }else{
        add(x,z,short,k,width*(1-.44*near),tile,y-.052-.046*near);
        if(choice==='c' || short<1.17 || z< -3.25)continue;
        // A lower fan at the foot of the stipe hides the line where it enters the sand.
        const tx=x+(k-.5)*.49,tz=z+.21;
        add(tx,tz,.49+.53*k,rnd(n,34),.75+.46*k,12+(n%2),groundAt(tx,tz)-.08);
        if(z< -1.6 || rnd(n,36)>.61 || keep<.76)continue;
        // Occasional lobes narrow down to the bank with the same sweep.
        const reach=1.42+.68*rnd(n,37);
        for(let r=0;r<5;r++){
          const u=r/4,px=x+u*.44+.38*(rnd(n,r+38)-.5),pz=lerp(z+.53,reach,u);
          const f=1-.46*u;
          add(px,pz,f*(.73+.25*k),rnd(n,r+48),f*1.17,12+(r%2),groundAt(px,pz)-.062);
        }
      }
    }
  }
  strip(-14,-6,1.32,0,5);
  strip(-6,-1.45,2.85,0,3.6);
  strip(-1.45,1.33,4.55,1,.55);

  // A low creeping mat binds the tufts to the lip of the canal.
  if(choice!=='c')return;
  strip(1.33,2.12,4.65,2,2.25);
  strip(1.73,2.84,8.35,3,2.9);
  const length=b-a+3;
  for(let i=0;i<length*8;i++){
    const n=++seed,x=a-1.5+(i+rnd(n,1))/8;
    const edge=smooth(-1.5,2.2,Math.min(x-a,b-x));
    if(rnd(n,3)>edge)continue;
    const z=2.04+.44*rnd(n,2),k=rnd(n,4);
    const h=(.17+.115*k+.21*fieldNoise(x*.61,z,53))*(.55+.45*edge);
    add(x,z,h,k,.71,14,groundAt(x,z)-.06);
  }
}

// Light once per clump, including the sun, shadows and the trench caustics.
function leaves(scene,u,sea){
  // The shadow of a moving figure must reach adjoining patches in the same frame.
  const sheet=bladeSheet({scene,uniforms:{...shared,uLightTick:shared.uTime},faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:`uniform float uLightTick,uNight,uFine; ${sea}`,
    body:'held=1.;at=vec3(spot.x,.68*spot.z,spot.y);hue=seaLight(at,uLightTick,uNight);'});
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
  m.customProgramCacheKey=()=>'trenchGrass';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,sheet.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      ${vary} ${sheet.vertex}
      attribute vec4 spot;
      attribute vec4 card;
      attribute vec2 foot,vent; uniform float jets[${u.jets.value.length}];
      uniform float recovery,harvest,uTime,uWind,uNight,trackCentre;
      uniform vec3 uSunCol,uPlayer,uSunDir;
      uniform vec4 breeze,gait,burst,uShaft;
      uniform sampler2D tracks;
      uniform vec3 tints[3],shades,shine;
    `).replace('#include <begin_vertex>',`
      float x=spot.x,z=spot.y,h=spot.z*card.w,k=spot.w,tile=card.y,w=card.x;
      int place=x<59.?0:x<120.?1:2;
      float y=position.y;
      float cut=1.-smoothstep(-.45,.64,x-harvest-k*.5);
      if(cut>.999){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      h*=1.-cut;
      // The tip trails the lower joint as the current reverses.
      float phase=(x+.46*z)*6.283/breeze.z-uTime*breeze.y*.62+.78*sin(z*.56+x*.135-uTime*.19)+.82*y;
      // Shelter the far slopes. Subpixel leaves there should read as one mass.
      float wave=(sin(phase)+.09*sin(phase*2.+.48))*(1.-.79*smoothstep(1.,11.,-z));
      // Only the tall free tips catch the whole gust.
      wave*=.45+.55*smoothstep(.35,1.22,h);
      float lean=(k-.5)*.26+wave*uWind*2.08*breeze.x;
      float jet=jets[int(vent.x)]*vent.y;
      lean+=.54*jet;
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
      float party=max(track.a,lane*(1.-smoothstep(4.05,5.98,-z)));
      float spring=track.g*2.-1.004;
      float dx=x-uPlayer.x, dz=z-uPlayer.z;
      float reach=gait.w*(1.-smoothstep(.17,1.04,uPlayer.y));
      float side=dx-.11*gait.x;
      // Look down the camera ray so the flowers at head height
      // fall behind the same opening, including at the sides of the road.
      float ray=dx+(x-cameraPosition.x)*dz/max(4.,cameraPosition.z-z);
      float back=reach*(1.-smoothstep(.55,1.45,abs(ray+.19*lean)))*(1.-smoothstep(4.05,7.15,-dz));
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
      float rise=mix(h,min(h,.70+.15*k),front);
      // Keep short blades across the near side of the hollow.
      float apron=smoothstep(.05,.73,dz)*reach*(1.-smoothstep(.5,1.27,abs(side)));
      rise*=1.-(.33+.49*front)*wake;
      float knee=.245+.075*k+.067*smoothstep(.86,1.,k)+.134*max(0.,dz-.5);
      rise=mix(rise,min(h,knee),apron*(1.-track.a*.86));
      float nearby=reach*(1.-smoothstep(.67,1.65,abs(ray)))*smoothstep(-.26,.12,dz);
      rise=mix(rise,min(rise,knee),nearby);
      // Part the front rank for passing feet and the coins on the path.
      float clear=min(1.,1.23*max(track.a,lane))*smoothstep(-.45,.38,z)*(1.-smoothstep(2.12,2.95,z));
      rise=mix(rise,min(rise,.12+.17*z+.07*k),clear);
      // See the ground beyond a dark silhouette where the stems fold.
      float fold=party*(1.-smoothstep(-.18,1.,z));
      rise*=1.-.78*fold;
      // Press the nearest blades under the sand line beside low creatures.
      rise*=1.-smoothstep(.4,.91,party)*(1.-smoothstep(-.92,1.99,z));
      // Let lilac sand show through below the coat. Keep a deeper blue above it.
      rise*=1.-.92*back*(1.-smoothstep(.87,2.94,abs(dz)))*(1.-smoothstep(-.32,.08,dz))*(1.-fold);
      // A folded blade lies beside the track instead of vanishing
      // straight down into it.
      bend+=.29*fold*(1.-shoulder)*clamp(spring*2.+k-.5,-1.,1.);
      rise+=.062*pulse+.23*abs(jet)*smoothstep(.2,.8,h);
      rise*=1.-min(.3,.31*bend*bend);
      // A fan of leaves grows from one small crown on the sloping bank.
      float bank=smoothstep(1.88,2.46,z);
      crown=vec2(position.x,bank);
      float ground=mix(foot.x,foot.y,position.x+.5);
      vec3 transformed=vec3(x+position.x*w,card.z+y*rise+(1.-y)*ground,z);
      float joint=mix(y,y*y,clamp(.65*breeze.w,0.,1.));
      transformed.x+=joint*bend*min(1.35,h)*breeze.w;
      ${choice==='a'?`
      // Travelling S bend, with the turn of the tide reaching the tip last.
      float roll=.42+.85*sin(phase-.82*y)+.56*(k-.5)+.19*sin(x*.93+z);
      float curl=sin(6.6*y+roll)-sin(roll);
      transformed.x+=(.117*curl*min(h,4.7)*(.58+.52*y)*(.89+.22*k)
        +joint*(lean*max(0.,h-1.35)*.89+.13*h*sin(phase-1.75*y)))*(1.-.83*wake)*(1.-fold);
      `:''}
      ${choice==='b'?`
      transformed.x+=.119*h*sin(5.5*y+.61*sin(phase))*(.44+.56*y)*smoothstep(0.,.26,y)*(1.-fold);
      `:''}
      transformed.z+=(1.-bank)*joint*(.14*wave+.63*wake*clamp(dz*2.,-1.,1.))*(1.-cut);
      // Leaves arch down over the lip and hide the straight line of turf.
      transformed.z+=bank*joint*(.035+.074*k);
      transformed.y-=bank*joint*rise*(.02+.14*k);
      tex=(vec2(mod(tile,4.),3.-floor(tile*.25))+.5+vec2(position.x*sign(k-.5),y-.5)*.953125)*.25;
      stem=y;
      // A stem in the way turns its head aside. Keep a jagged edge
      // across the opening rather than painting a disc behind the actor.
      float shade=max(back*recovery,party)*(1.-smoothstep(.0,.84,z));
      shelter=smoothstep(.06,.84,shade+.38*(k-.5))*min(1.,shade*3.);
      moon=uNight;
      vec3 sun=bladeOf().rgb;
      float pool=.5+.5*sin(.96*x+sin(z*1.6)+z*.74);
      light_=mix(sun,sun.ggg,.26)*tints[place]*(.91+.18*k+.10*wave)*mix(vec3(.82,.72,1.02),vec3(.95,1.18,.69),pool);
      ${choice==='c'?`
      // Preserve rose and coral in the forest's turquoise pools.
      if(tile>=3. && tile<12.)light_*=vec3(1.3,.81,.94);
      `:''}
      ${choice==='a'?`
      float shaft=uShaft.w*(1.-smoothstep(.8,6.2,abs(x-uShaft.y-y*h*uShaft.x)));
      light_*=mix(vec3(.84,.86,1.07),vec3(1.55,1.24,.99),shaft);
      `:''}
      light_*=mix(1.,.61,smoothstep(3.8,10.,-z));
      ${choice==='b'?`
      // Backlit floats and olive blades seen through the trench's blue light.
      float shaft=uShaft.w*(1.-smoothstep(.9,7.1,abs(x-uShaft.y-y*h*uShaft.x)));
      light_*=mix(vec3(1.12,1.05,1.),vec3(1.56,1.21,.86),smoothstep(.2,.82,y));
      light_*=mix(vec3(1.),vec3(1.,1.06,.87),shaft);
      light_*=1.-.15*smoothstep(1.3,2.4,h)*(1.-uNight);
      `:''}
      light_*=mix(shades[place],1.15,y)*mix(1.-.34*shelter,1.078,fold*(1.-back)*(1.-moon))*(1.-.035*wake);
      rimLight=uSunCol*shine.x*y*y*(.72+.28*wave)*(1.-.65*shelter)
        *(.78+.36*position.x*uSunDir.x-.22*uSunDir.z);
      light_+=rimLight*.78;
      // The wreck catches copper daylight. Keep a cool pocket behind white hair.
      if(place==2)light_*=1.-.49*back*(1.-moon)*smoothstep(1.05,1.48,card.z+y*rise-.21*z);
      light_*=mix(1.,.71+.38*y,bank);
      emission=vec3(0.);
      if(tile<14. && uNight>.01 && cut<.01){
        float drift_=.5+.3*sin(.82*x+.46*z-.54*uTime)+.2*sin(1.63*z-.35*x+.31*uTime);
        float glade=smoothstep(.24,.83,drift_);
        float distanceToHand=length(vec2(dx,dz));
        float touch=max(track.b,reach*(1.-smoothstep(.25,2.25,distanceToHand)));
        float bud=smoothstep(.22,.73,fract(31.7*k));
        float light=(.085+.63*shine.y)*glade*bud+(.15+.65*shine.z)*touch*(.48+.52*bud);
        vec3 hue=mix(vec3(.045,.86,.82),vec3(.09,.49,1.),smoothstep(.44,.94,drift_));
        hue=mix(hue,vec3(.54,.24,1.),smoothstep(.37,.95,sin(x*.97-z*.75+k)));
        ${choice==='b'?'hue=mix(vec3(.87,.64,.41),vec3(.44,.67,.95),bud*touch);':''}
        emission=hue*uNight*light*.92*(1.-.93*shelter);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D garden; uniform vec3 nocturne,hollow; uniform float uBlood;`).replace('#include <color_fragment>',`
      // Blend the edges over more coverage samples when a painted blade
      // is less than a pixel across. Leave close flowers sharp.
      float footprint=max(length(dFdx(tex)),length(dFdy(tex)))*2048.;
      // Short blades on the bank are close enough to see their veins.
      float bias=-.32+.36*smoothstep(5.,16.,footprint);
      vec4 ink=texture2D(garden,tex,mix(bias,-.16,crown.y));
      // Thin the lower corners without stretching the painted veins.
      float base=abs(crown.x)*2.;
      ink.a*=1.-crown.y*smoothstep(.08,.51,base-.04-stem*1.12);
      // Let the real soil and turf show through the lowest leaves.
      float fringe=.092*sin(62.*crown.x+3.1*sin(27.*crown.x));
      ink.a*=mix(1.,smoothstep(.14,.46,stem+fringe),crown.y);
      if(ink.a<.14)discard;
      vec3 pigment=ink.rgb;
      float grey=dot(pigment,vec3(.27,.58,.15));
      pigment=mix(pigment,vec3(grey),.08);
      // Keep the folded leaves in the local palette under violet light.
      vec3 leaf=hollow*min(grey,.36);
      pigment=mix(pigment,leaf,shelter*.67);
      float tip=smoothstep(.44,.9,stem)*smoothstep(.028,.24,grey);
      vec3 colour=pigment*light_;
      colour+=vec3(.008,.015,.037)*(.47+.53*stem);
      if(moon>.001){
        float value=dot(colour,vec3(.24,.57,.19));
        vec3 lit=nocturne*(.017+.24*grey+.34*value)*(.52+.48*stem);
        ${choice==='c'?`
        float fan=smoothstep(.04,.2,ink.r-ink.g*.7)*(1.-shelter);
        lit=mix(lit,vec3(.62,.44,1.34)*(.033+.48*grey+.26*value)*(.51+.49*stem),fan);
        `:''}
        ${choice==='a'?`
        float edge=smoothstep(.039,.145,ink.r)*smoothstep(.17,.48,ink.g);
        lit*=mix(vec3(.82,.56,.81),vec3(.67,1.,1.02),stem);
        lit+=vec3(.052,.43,.58)*edge*(.22+.78*stem);
        `:''}
        lit*=1.-.21*shelter;
        ${choice==='b'?`
        float olive=smoothstep(.70,1.04,ink.g/max(.035,ink.r));
        lit*=mix(vec3(.54,.44,.77),vec3(.98,.92,.72),stem);
        lit*=mix(vec3(1.),vec3(.72,1.36,.71),olive);
        lit+=vec3(.021,.012,.02)+vec3(.19,.109,.024)*smoothstep(.085,.35,grey)*(.45+.55*stem);
        colour=mix(colour,lit,min(1.,moon*1.14));`:`
        colour=mix(colour,lit,moon*.64);`}
      }
      vec3 glow=emission*tip;
      colour+=glow;
      // Use the trees' red moon, retaining just a little of the cold light on the tips.
      if(uBlood>0.){
        float red=smoothstep(0.,.62,uBlood);
        float lit=dot(colour-glow,vec3(.28,.55,.17));
        vec3 dry=lit*mix(vec3(1.49,.28,.31),vec3(1.81,.61,.26),stem*stem)*.91;
        colour=mix(colour,dry+glow*.34,red*.95);
      }
      diffuseColor.rgb=colour;
    `).replace('#include <dithering_fragment>','gl_FragColor.a=smoothstep(.055,.81,ink.a);');
  };
  return {sheet,m};
}

// Bake just the soft contact of the holdfasts in the sand. The moving shadows
// and caustics still come from the trench. Clear the marks with the same cut.
function holdfasts(material,harvest,moon){
  const w=2048,h=192,data=new Uint8Array(w*h);
  const texture=new T.DataTexture(data,w,h,T.RedFormat);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const compile=material.onBeforeCompile;
  material.onBeforeCompile=(s,r)=>{
    compile.call(material,s,r);
    s.uniforms.holdfasts={value:texture};
    s.uniforms.uRootMoon=moon;
    s.uniforms.harvest=harvest;
    s.fragmentShader='uniform sampler2D holdfasts;uniform float harvest,uRootMoon;\n'+s.fragmentShader.replace('vec3 gc=sand(q,g1);',`
      vec3 gc=sand(q,g1);
      if(q.x>harvest && q.x<200. && q.y> -12. && q.y<4.){
        float root=texture2D(holdfasts,(q-vec2(20.,-12.))/vec2(180.,16.)).r;
        vec3 shade=vec3(.69,.57,.45);
        if(uRootMoon>0.)shade=mix(shade,vec3(.46,.69,.74),smoothstep(0.,.62,uRootMoon));
        gc*=1.-shade*root*smoothstep(0.,1.,q.x-harvest);
      }`);
  };
  return (x,z,tall,width)=>{
    const u=(x-20)*w/180-.5,v=(z+12)*h/16-.5;
    const rx=width*(choice==='a'?.47:.36)*w/180;
    const rz=(.24+Math.min(.5,tall*.24))*h/16;
    for(let j=Math.max(0,Math.ceil(v-rz));j<h&&j<=v+rz;j++){
      for(let i=Math.ceil(u-rx);i<=u+rx;i++){
        const d=Math.max(0,1-((u-i)/rx)**2-((v-j)/rz)**2);
        data[j*w+i]=Math.max(data[j*w+i],Math.round(245*d*d*smooth(0,.44,tall)));
      }
    }
  };
}

export function plant(W,scene,height,treeZ,xs,zs,sea){
  const groundAt=sand(height,xs,zs);
  const vents=LEVEL.springs.filter(g=>margin(g.x/20)>-4);
  const u={garden:{value:atlas},harvest:{value:0},tints:{value:look.tint.map(c=>new T.Color(c))},
    shades:{value:new T.Vector3(...look.shade)},breeze:{value:new T.Vector4(...look.wind)},
    shine:{value:new T.Vector3(look.rim,look.glow,look.touch)},
    nocturne:{value:new T.Vector3(...look.night)},hollow:{value:new T.Vector3(...look.hollow)},
    jets:{value:new Float32Array(vents.length)}};
  // Away from the fine light pass, the water still carries the moon's full signal.
  u.uBlood={value:0};
  const anchor=choice==='c'?null:holdfasts(W.ground.material,u.harvest,u.uBlood);
  const {sheet,m}=leaves(scene,u,sea), patches=[];
  for(let place=0;place<3;place++){
    const chunks=new Map();
    roots(place,groundAt,(x,z,h,k,w,tile,y)=>{
      anchor?.(x,z,h,w);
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
        if(z<=1.99&&z>=-3)return [0,0];
        const at=t=>groundAt(x+w*(t-.5),z)-y-.064;
        const left=at(0),right=at(1);
        let sink=0;
        for(const t of [.2,.4,.6,.8])sink=Math.max(sink,lerp(left,right,t)-at(t));
        return [left-sink,right-sink];
      });
      g.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(feet),2));
      // Each plant lies in range of at most one blowing spring.
      const plume=rows.flatMap(([x,z])=>{
        const i=vents.findIndex(g=>Math.abs(g.x/20-x)<3.7);
        if(i<0)return [0,0];
        const d=x-vents[i].x/20;
        return [i,Math.sign(d)*smooth(3.7,1.58,Math.hypot(d,z))];
      });
      g.setAttribute('vent',new T.InstancedBufferAttribute(new Float32Array(plume),2));
      const strips=choice==='a'?16:choice==='b'?10:2,vertices=[],index=[];
      for(let j=0;j<=strips;j++){
        vertices.push(-.5,j/strips,0,.5,j/strips,0);
        const t=j*2;
        if(j<strips)index.push(t,t+1,t+2,t+2,t+1,t+3);
      }
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setIndex(index);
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
          const d=Math.hypot((tx-x)*(choice==='a'?1.14:1.37),(tz+.64-z)*.72);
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
    for(const {centre,mesh} of patches)mesh.visible=state!=='title' && centre+5>u.harvest.value && Math.abs(centre-x)<far+9;
  };
  const trace=tracks(u,scatter(scene,u));
  W.tracks=(dt,actors)=>{
    // Jumping directly to the red night can skip the five-second sky turn.
    u.uBlood.value=clock.bloody && clock.turn==null ? .62 : Math.max(shared.uBlood.value,.62*shared.uTrenchMood.value.y);
    const edge=shared.uTownR.value;
    const wall=town.walls.find(w=>w.x===edge*20);
    const start=wall?.line?LINES[wall.line-1]/20:edge;
    u.harvest.value=start+(edge-start)*Math.min(1,(wall?.age??99)/1.55);
    for(let i=0;i<vents.length;i++){
      const g=springs.find(g=>g.x===vents[i].x);
      u.jets.value[i]=g&&!g.shut?g.open:0;
    }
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
  const modes=Array.from({length:23},(_,i)=>({w:1.14/(1+.15*Math.cos(i*2*Math.PI/23))}));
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
      const heavy=who.kind==='slug'||who.kind==='skate'||who.kind==='crab';
      if(who.mode==='act'&&(next.get(who)||0)<shared.uTime.value){
        pieces.toss(x,z,heavy?7:4,who.face||0);
        next.set(who,shared.uTime.value+.22);
      }
      // Light footsteps ripple the tips. Only a charge should flatten
      // the entire lane and snap it back as the last soldier passes.
      const light=who.kind==='kip'||who.kind==='knight';
      const weight=light?.77:1, push=(who.face||0)*(light?.36:1);
      stamp(x,z,heavy?3.15:light?1.67:2.1,2.1,weight,.48*push,true,light?1.32:1.56);
      stamp(x,.74,heavy?3.15:light?1.67:2.1,2.17,weight,.28*push,true,light?1.32:1.56);
      if(heavy)stamp(x,-1,3.07,4.54,1,0,true);
    }
    for(const c of coins)stamp(c.x/20,.94,1.25,2.6,1,0,true);
    for(const c of chests)if(c.y>=300)stamp(c.x/20,0,1.76,3.8,1,0,true);
    for(const a of arrows)if(a.mode==='fly'&&a.y>265&&margin(a.x/20)>0)
      stamp(a.x/20,0,.92,.46,.51,Math.sign(a.vx));
    else if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.42,2.8,1,0,true);impact(a,.9);}
    for(const a of fallen){stamp(a.x/20,0,1,3,1);impact(a,0);}
    // A passing foot loads a stem quickly. Free response is analytic, so
    // overshoot and damping stay the same at different frame rates.
    // A coin or chest can keep the pressure map alive for minutes
    // without driving a single spring. Sleep once the last stem settles.
    if(swinging){
      swinging=false;
      const load=1-Math.exp(-dt*18), loss=3.35, e=Math.exp(-loss*dt);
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


// Small air bubbles slip off the leaves and rise with a sideways drift.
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
        float a=t*5.+k*24.;
        q*=speed.w*(1.-smoothstep(.59,.94,t));
        vec3 p=vec3(startAt.x+speed.x*t+.092*sin(a),.58+t*speed.y,startAt.y+.65*(k-.5));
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
  const amount=.63;
  return {
    toss(x,z,n,dir){
      if(x<u.harvest.value||margin(x)<0||Math.abs(x-shared.uCam.value)>24)return;
      const t=shared.uTime.value;
      for(let j=0;j<Math.round(n*amount*.59);j++){
        const s=++seed,i=s%count,k=rnd(s,3);
        births.setXYZW(i,x+(rnd(s,6)-.5)*1.47,z,t,Math.floor(4*rnd(s,1)));
        speeds.setXYZW(i,(rnd(s,4)-.5)*1.5+dir*.72,1.06+1.23*rnd(s,5),k,.095+.104*rnd(s,7));
      }
      births.needsUpdate=speeds.needsUpdate=true;
      until=t+.94;
    },
    update(){mesh.visible=until>shared.uTime.value;}
  };
}
