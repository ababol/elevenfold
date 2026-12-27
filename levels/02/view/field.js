// A moving patch for the road and a fixed annulus for the turning plain.
// loadField() loads the offline paintings. plant() supplies the world's grass hooks.
// Call W.tracks after positioning actors, W.day after setting the hour.
import * as T from 'three';
import {shared, PHONE} from './mat.js';
import {bladeSheet} from './blades.js';
import {rnd} from './kit.js';

export const today = new URLSearchParams(location.search).get('field') === 'today';
export const crossing = [43, 68];
let ears, litter, woods;
export async function loadField() {
  if (today) return;
  const loader = new T.TextureLoader();
  [ears, litter, woods] = await Promise.all(['ears','straw','woods'].map(n => loader.loadAsync('plain/'+n+'.png')));
  litter.wrapS = litter.wrapT = T.RepeatWrapping;
}

const trackWidth=PHONE?40:64;
const vary = 'varying vec3 tip, foot; varying vec2 grain; varying float height_;';
const wind = `
float breeze(vec2 q){
  float t=uTime*${PHONE?'.355':'.435'};
  float a=q.x*.235+q.y*.148-t*1.12+1.6*sin(q.y*.31+t*.27+q.x*.08);
  float surge=smoothstep(.04,1.,sin(a));
  float wake=smoothstep(.3,1.,sin(a+1.9));
  return (surge*(.68+.21*sin(q.x*.1-t*.58))-.21*wake+.09*sin(a*2.4))*uWind*2.2;
}
`;

function crop(scene, atlas, common) {
  // Only the open field wraps. The crossing and the annulus have fixed roots.
  const centre = 'spot.w>1.?spot.x+uStageX:abs(spot.y)<2.?spot.x:floor((uCam-spot.x)/span+.5)*span+spot.x';
  const base = `
    uniform float uTime,uWind,uCam,uTownL,uTownR,uStageX;
    ${common}
    float spanAt(float z){return z < -28.?240.:z < -12.?144.:84.;}
    vec2 root(){float span=spanAt(spot.y);return vec2(${centre},spot.y);}
    float floorAt(float z){return z>1.95?-.32:-.045-1.5*smoothstep(30.,90.,-z);}
  `;
  // The actual sun, lamps and cast shadows, paid once for the whole clump.
  const sheet = bladeSheet({scene, uniforms:shared, faces:[0,.9,.42],
    lit:new T.MeshStandardMaterial({roughness:1,envMapIntensity:.35}),
    head:base, body:`vec2 q=root(); hue=vec3(1.);held=1.;at=vec3(q.x,floorAt(q.y)+.72*spot.z,q.y);`});
  const material = new T.MeshBasicMaterial({side:T.DoubleSide,alphaToCoverage:!PHONE,userData:{blades:true}});
  material.customProgramCacheKey = () => 'ears';
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms,shared,sheet.uniforms,atlas);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 spot; attribute vec2 card;
      uniform sampler2D tracks; uniform float trackCentre; uniform vec3 uSunCol,uSunDir; uniform float uNight;
      ${vary} ${sheet.vertex} ${base} ${wind}`)
    .replace('#include <begin_vertex>',`
      vec2 q=root();
      float z=q.y, k=fract(spot.w), y=position.y;
      float far_=smoothstep(5.,33.,-z);
      float cut=mownAt(q.x)*(1.-smoothstep(17.,20.,-z))*step(z,-1.96);
      float town=inTown(q.x)*step(-13.,z)*step(z,-1.96);
      float h=spot.z*(.855+.24*vn(q*.56)+.057*sin(q.x*1.75+z))*mix(1.,.235,cut);
      float tile=card.y;
      // Cut straw has neither heads nor awns. Sample just the lower stem.
      float clipped=mix(1.,.48,cut);
      grain=(vec2(mod(tile,4.),1.-floor(tile*.25))+vec2(.5+position.x*sign(k-.5),y*clipped)*.96+.02)*vec2(.25,.5);
      height_=y;
      float g=breeze(q)*(z>2.?.25:1.)*(1.-.52*far_), wave=max(g,0.);
      float lean=.105+.58*g+(k-.5)*.46;
      vec3 track=vec3(0.);
      if(abs(z)<5.9 && abs(q.x-trackCentre)<${trackWidth/2-.15})
        track=texture2D(tracks,vec2((q.x-trackCentre)/${trackWidth}.,z/12.)+.5).rgb;
      float press=track.r;
      // The near lip parts with the feet while the back wall stays in the light.
      float back=1.-smoothstep(-1.6,.33,z);

      float verge=smoothstep(1.05,1.8,z)*(1.-step(2.,z));
      press*=1.-verge*.245;
      lean=mix(lean,(track.g-.5)*1.75,press);
      h*=1.-.95*smoothstep(.51,.89,press);
      float bow=y*(.45+.55*y);
      vec3 transformed=vec3(q.x,floorAt(z)-town*4.-press*.075,z);
      transformed+=vec3(bow*h*lean,h*y*(1.-.27*lean*lean)*(1.-.79*press),h*bow*(.08*sin(k*77.)+press*(track.b-.5)));
      // Keep the sheaves broadside even at a quarter turn.
      transformed.xz+=position.x*card.x*vec2(modelViewMatrix[0].x,modelViewMatrix[2].x);
      vec3 light=bladeOf().rgb;
      float cloud=pool(q);
      light*=mix(vec3(.63,.72,.87),vec3(1.05,1.,.92),cloud+.35*uNight*(1.-cloud));
      float side=wave*wave*(.75-.32*uSunDir.x);
      float shine=(.025+.32*side)*cloud;
      tip=mix(vec3(.976,.549,.105),vec3(1.,.67,.195),.32*k+.28*far_+.38*side)
         *(light+uSunCol*shine)*(.74+.4*k);
      foot=vec3(.214,.083,.019)*light;
      tip=mix(tip,vec3(.53,.285,.077)*light,cut);
      foot=mix(foot,tip,.88*far_);
      tip=mix(tip,foot,press*.38);
      tip*=mix(1.02,.86,far_);
      foot*=1.34;
      float wall=(1.-smoothstep(5.,14.,-z))*back;
      foot=mix(foot,tip,.53*wall);
      // Reflected sunlight fills in the stems seen behind the figures.
      vec3 bounce=vec3(.48,.389,.15)*uSunCol*(1.-.78*uNight);
      // Let the bases fall into shade between the sunlit tips.
      float hollow=smoothstep(.27,.75,vn(q*.83));
      foot=(foot+bounce*wall*1.22)*mix(.65,1.,hollow);
      // The soft lip of a track exposes the pale backs of the ears.
      float lip=smoothstep(.035,.36,press)*(1.-smoothstep(.59,.87,press));
      foot+=bounce*lip*back*.56;
      tip+=bounce*(lip*.84+cut*.52);
      if(z>-.3)foot*=.7;
      tip+=bounce*(wall*.79+cut*.84);
      tip*=.86+.15*hollow;
      tip=mix(tip,vec3(.94,.54,.124)*light,far_*.38);
      foot=mix(foot,tip,cut*.65);
      tip+=vec3(.15,.128,.045)*far_*uSunCol;
      if(z>-.46&&z<2.)foot*=.66;
      if(z>-.46&&z<2.)tip*=.87;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${vary} uniform sampler2D ears;`)
    .replace('#include <color_fragment>',`
      vec4 texel=texture2D(ears,grain,-.36);
      if(texel.a<${PHONE?'.34':'.18'}) discard;
      float tone=texel.r/texel.a;
      diffuseColor.rgb=mix(foot,tip,smoothstep(.19,.75,height_))*(.34+tone*tone*1.2)*(.84+.23*texel.a);
    `).replace('#include <dithering_fragment>',`
      ${PHONE?'':'gl_FragColor.a=smoothstep(.15,.55,texel.a);'}
    `);
  };
  const group = new T.Group();
  Object.defineProperty(group,'material',{get:()=>material,set:m=>{for(const o of group.children)o.material=m;}});
  function add(rows,span3) {
    // All qualities keep the first pass of overlapping clumps. Spare ears go last.
    rows.sort((a,b)=>a[6]-b[6] || b[1]-a[1]);
    const g=new T.InstancedBufferGeometry(), points=[], indices=[];
    const segments=PHONE?1:2;
    for(let i=0;i<=segments;i++){
      points.push(-.5,i/segments,0,.5,i/segments,0);
      const n=i*2;
      if(i) indices.push(n-2,n-1,n,n,n-1,n+1);
    }
    const spots=rows.flatMap(a=>a.slice(0,4));
    g.setIndex(indices);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(spots),4));
    g.setAttribute('card',new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(a=>a.slice(4,6))),2));
    const o=new T.Mesh(g,material);
    o.userData={all:rows.length,span3,base:rows.filter(a=>!a[6]).length,sprays:rows.filter(a=>a[6]===1).length};
    g.instanceCount=rows.length;
    o.layers.set(1);
    o.frustumCulled=false;
    sheet.part(o,spots);
    group.add(o);
  }
  return {group,add};
}

export function plant(W,scene,common){
  const atlas={ears:{value:ears}};
  W.tracks=tracks(atlas,W);
  Object.assign(soilTracks,{tracks:atlas.tracks,trackCentre:atlas.trackCentre});
  const {group,add}=crop(scene,atlas,common);
  let seed=1;
  for(const [lo,hi] of [[-12,20],[-72,-12]]){
    const rows=[];
    let band=0;
    function row(z,height,width,tile,extra=0) {
      const span=z < -28?240:z < -12?144:84;
      const n=Math.ceil(span/(width*(extra?.85:PHONE?.71:.64)));
      // At lower qualities drop alternate rows, never random holes in a row.
      const fill=!extra&&band++%2;
      if(fill)extra=2;
      if(PHONE&&extra===2&&(z>9||z< -26))return;
      for(let j=0;j<n;j++){
        const i=seed++, x=(j+rnd(i,1)*.52+rnd(seed-j,8))*span/n;
        rows.push([x,z+(rnd(i,2)-.5)*.25,height*(.87+.25*rnd(i,3)),rnd(i,4),width,tile+i%2,extra]);
      }
    }
    if(hi>0){
      for(let z=8.95;z<13;z+=.64)row(z,.55,1.04,2);
      row(9.15,.93,1.03,6,1);
      for(let z=2.28;z<4.2;z+=.55)row(z,.65,.87,2);
      row(3.92,.91,.94,6,1);
      const [west,east]=crossing;
      for(let z=1.77;z>-2;z-=.45){
        for(let x=west+.25;x<east;x+=.46){
          const i=seed++, verge=Math.min(x-west,east-x,1);
          const h=(z>1.3?1.18:1.31)*(.81+.27*rnd(i,3))*verge;
          rows.push([x+rnd(i,1)*.23,z+rnd(i,2)*.16,h,rnd(i,4),.79,2+i%2,0]);
        }
      }
    }
    for(let z=-2.3;z>-72;z-=Math.min(4,.54-z*.058)){
      if(z<lo||z>=hi)continue;
      row(z,1.39,1.21-z*.035,z < -9?4:2);
      if(z>-7)row(z+.19,1.57,1.46,0,1);
    }
    add(rows,[lo,hi]);
  }
  scene.add(W.grass=group);
  W.thick=k=>{
    for(const m of group.children){
      const {all,base,sprays}=m.userData;
      const density=PHONE?k/.667:k;
      m.geometry.instanceCount=Math.min(all,Math.round(base+sprays*Math.min(1,density*1.6)
        +(all-base-sprays)*T.MathUtils.smoothstep(density,.48,1)));
    }
  };
  W.graze=()=>{}; // Clumps wrap in the vertex shader. Both depth ranges fit one order each.
  W.roundField=middle=>{
    const ring=crop(scene,atlas,common), rows=[];
    for(let i=1;i<=4800;i++){
      const a=rnd(i,11)*6.283, r=23+rnd(i,12)*52;
      const x=Math.sin(a)*r,z=middle+Math.cos(a)*r;
      if(z>-2.25&&z<8.9)continue;
      rows.push([x,z,1.2+.38*rnd(i,15),2+rnd(i,14),3.6,4+i%2,0]);
    }
    ring.add(rows);
    // The parent turntable carries the entire annulus in one call.
    ring.group.userData.turn=()=>{};
    return ring.group;
  };
}

// Straw litter is still visible through flattened patches and cut stubble.
const soilTracks={};
export function soil(s,common) {
  s.uniforms.straw={value:litter};
  Object.assign(s.uniforms,soilTracks);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vW;uniform sampler2D straw,tracks;uniform float trackCentre;
    uniform float uTownL,uTownR,uTime,uNight,uWind;
    ${common} ${wind}`)
    .replace('#include <color_fragment>',`
      vec2 q=vW.xz;
      float z=abs(q.y);
      float n=vn(q*vec2(.31,.52));
      float v=texture2D(straw,q*vec2(.17,.24)).r;
      float way=step(z,1.96);
      float cut=mownAt(q.x)*(1.-smoothstep(17.,20.,z))*step(q.y,-1.96);
      float town=inTown(q.x)*step(-13.,q.y)*step(q.y,-1.96);
      float stone=step(${STONES[0][0]/20},q.x)*step(q.x,${STONES[0][1]/20}.)*way;
      vec3 dirt=mix(vec3(.172,.073,.028),vec3(.38,.206,.078),n);
      dirt=mix(dirt,vec3(.18,.168,.135)*(.78+.36*n),stone);
      dirt+=way*vec3(.303,.239,.131);
      if(z<4.2&&abs(q.x-trackCentre)<${trackWidth/2-.5}){
        vec3 mark=texture2D(tracks,vec2((q.x-trackCentre)/${trackWidth}.,q.y/12.)+.5).rgb;
        vec2 dir=mark.gb-.5;
        float scatter=texture2D(straw,q*vec2(.116,.26)+.012*dir,-.55).r;
        dirt*=1.-mark.r*.61;
        dirt+=vec3(.068,.042,.011)*mark.r*way;
        dirt+=vec3(1.,.71,.265)*scatter*scatter*mark.r*3.1;
      }
      vec3 earth=dirt+vec3(.85,.51,.20)*v*v*mix(.68,2.7,way);
      earth=mix(earth,vec3(.745,.51,.212)*(.64+n*.45+v),max(cut,town));
      float g=breeze(q);
      vec3 gold=mix(vec3(.73,.377,.067),vec3(.99,.647,.18),.44*n+.36*g+.18+v*.45);
      vec3 field=mix(earth,gold,smoothstep(12.,34.,z)*(1.-cut));
      field=mix(field,vec3(.24,.325,.075)*(.74+.4*n),smoothstep(67.,90.,z));
      field*=mix(vec3(.67,.72,.84),vec3(1.02,1.,.94),pool(q));
      diffuseColor.rgb=field;`);
}

// A quarter metre per texel. Keep the centre on the world grid as the camera slides.
// R stores crush, GB the direction the stems fell. The fourth byte is padding.
function tracks(uniforms,W){
  const hit=new WeakSet(), next=new WeakMap();
  let airborne=false, dodging=false;
  function impact(a,z){
    if(hit.has(a))return;
    hit.add(a);
    if(a.y>295)W.throwStraw(a.x/20,z,4,0);
  }
  const width=trackWidth*4, height=48, data=new Uint8Array(width*height*4);
  const texture=new T.DataTexture(data,width,height);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const centre=uniforms.trackCentre={value:0};
  uniforms.tracks={value:texture};
  let decay=0, elapsed=0;
  function stamp(x,z,rx,rz,force,dir=0){
    if(Math.abs(x-centre.value)>trackWidth/2+rx||Math.abs(z)>6+rz)return;
    x=(x-centre.value)*4+width/2-.5;
    z=z*4+height/2-.5;
    rx*=4;rz*=4;
    for(let j=Math.max(0,Math.ceil(z-rz));j<=Math.min(height-1,z+rz);j++){
      const dz=(j-z)/rz;
      for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(width-1,x+rx);i++){
        const dx=(i-x)/rx, a=4*(i+j*width);
        const t=Math.min(1,(1-dx*dx-dz*dz)*1.56);
        if(t<=0)continue;
        const v=Math.round(255*force*t*t*(3-2*t));
        if(v>=data[a]){
          data[a]=v;
          data[a+1]=128+Math.max(-125,Math.min(125,dx*190+dir*56));
          data[a+2]=128+Math.max(-125,Math.min(125,dz*220));
        }
      }
    }
  }
  return (dt,actors)=>{
    // A wide stamp overlaps its neighbour even at charging speed.
    elapsed+=dt;
    if(PHONE&&elapsed<1/35&&Math.abs(shared.uCam.value-centre.value)<.6){
      W.airborne();
      return;
    }
    dt=elapsed;
    elapsed=0;
    const dx=Math.round((shared.uCam.value-centre.value)*4);
    if(dx){
      centre.value+=dx/4;
      if(Math.abs(dx)>=width)data.fill(0);
      else for(let j=0;j<height;j++){
        const a=j*width*4,b=a+width*4;
        if(dx>0){data.copyWithin(a,a+dx*4,b);data.fill(0,b-dx*4,b);}
        else {data.copyWithin(a-dx*4,a,b+dx*4);data.fill(0,a,a-dx*4);}
      }
    }
    decay+=dt*47;
    const drop=Math.floor(decay);
    decay-=drop;
    if(drop)for(let i=0;i<data.length;i+=4)if(data[i])data[i]=Math.max(0,data[i]-drop);
    function feet(v,r,weight,dir){
      if(v.y>.56)return;
      const road=v.x>crossing[0]-1&&v.x<crossing[1]+1;
      // Even on planks the leading edge brushes the adjacent rows.
      if(weight<=1&&!road)stamp(v.x,v.z,r,3.55,.39,dir);
      else stamp(v.x,v.z+(weight>1?0:.32),r,weight>1?4.7:2.01,Math.min(1,weight),dir);
    }
    const hero=shared.uPlayer.value;
    if((p.dodge>0&&!dodging&&hero.y<.5)||(airborne&&p.ground&&hero.y<.5))
      W.throwStraw(hero.x,hero.z,8,Math.sign(p.vx));
    airborne=!p.ground;dodging=p.dodge>0;
    feet(shared.uPlayer.value,1.23,.99,p.vx/235);
    for(const [who,a] of actors){
      const heavy=who.kind==='redmane'||who.kind==='drumox';
      if(heavy&&who.mode==='act'&&(next.get(who)||0)<shared.uTime.value){
        const {x,z}=a.root.position;
        W.throwStraw(x-who.face,z,4,who.face);
        next.set(who,shared.uTime.value+.095);
      }
      feet(a.root.position,heavy?2.45:1.26,heavy?1.2:.98,who.face||0);
    }
    if(boss.mode!=='fallen'&&!stage.on)stamp(boss.x/20,0,4.6,6,1,boss.face||0);
    // Clear the canvas and the benches without mowing across the whole road.
    stamp(CAMP/20-.24,-1.5,3.86,3.3,1);
    stamp(CAMP/20+4.02,-.26,4.83,3.65,1);
    for(const c of coins)stamp(c.x/20,.94,1.05,2.6,1);
    for(const c of chests)if(c.y>=300)stamp(c.x/20,0,1.76,3.8,1);
    for(const a of arrows)if(a.mode==='planted'||a.mode==='stuck'&&a.rests){stamp(a.x/20,.9,1.22,2.45,1);impact(a,.9);}
    for(const a of fallen){stamp(a.x/20,0,1,3,1);impact(a,0);}
    texture.needsUpdate=true;
    W.airborne();
  };
}

// One small pool in place of the old dust pass. Age and spin are evaluated on the GPU.
export function chaff(W,scene){
  const count=48, starts=new Float32Array(count*3), toss=new Float32Array(count*4);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(starts,3));
  g.setAttribute('toss',new T.BufferAttribute(toss,4));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{...shared,high:{value:720}},
    vertexShader:`
      uniform float high,uTime; attribute vec4 toss; varying vec3 spin;
      void main(){
        float t=uTime-toss.w,k=toss.z;
        vec3 p=position+vec3(toss.x,toss.y-6.8*t,k-.5)*t;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float a=k*47.+t*(7.+5.*k);
        spin=vec3(cos(a),sin(a),k);
        gl_PointSize=high*(.072+.21*k)*projectionMatrix[1][1]*.5/max(1.,-v.z);
        if(k==0.||t<0.||t>.84||p.y<.03)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform vec3 uSunCol;uniform float uNight;varying vec3 spin;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float x=dot(p,spin.xy),y=dot(p,vec2(-spin.y,spin.x));
        float w=spin.z>.79?.117+.03*cos(42.*x):.055;
        float a=1.-smoothstep(.72,1.,abs(x)*1.95+y*y/(w*w));
        gl_FragColor=vec4(vec3(.35,.22,.07)+uSunCol*vec3(1.13,.91,.44),a*(.94-uNight*.38));
      }`
  });
  const mesh=W.motes=new T.Points(g,mat);
  mesh.frustumCulled=false;mesh.layers.set(1);scene.add(mesh);
  let seed=0;
  // Until an impact, even the empty particle pass can be skipped.
  mesh.visible=false;
  let last=-Infinity;
  W.airborne=()=>{mesh.visible=shared.uTime.value>=last&&shared.uTime.value-last<.86;};
  W.throwStraw=(x,z,n,dir)=>{
    last=shared.uTime.value;
    for(let i=0;i<n;i++){
      const j=seed++%count;
      starts.set([x+rnd(seed,4)*.52-.26,.22,z+.28],3*j);
      toss.set([4*rnd(seed,1)-2-dir*1.35,2.1+3.1*rnd(seed,2),rnd(seed,3),shared.uTime.value],4*j);
    }
    g.attributes.position.needsUpdate=g.attributes.toss.needsUpdate=true;
  };
}

// A single order for three distances. The far edge of the gold meets the green
// bank below the first line of pines, well in front of the castle.
export function distance(scene,sky,vault){
  const vertices=[], uv=[], indices=[];
  for(const [i,z] of [68,104,181].entries()){
    const n=vertices.length/3, h=[21,28,30][i], y=-2.7;
    for(const dy of [0,1])for(const x of [-520,780]){
      vertices.push(x,y+h*dy,-z);
      uv.push(x/256+.19*i,(2-i+.015+dy*.97)/3);
    }
    indices.unshift(n,n+1,n+2,n+2,n+1,n+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  woods.wrapS=T.RepeatWrapping;
  woods.colorSpace=T.SRGBColorSpace;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...shared,trees:{value:woods},air:vault.haze},
    vertexShader:`varying vec2 v;varying float mist;
      void main(){
        v=uv;mist=smoothstep(42.,213.,-position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D trees;uniform vec3 air,uSunCol;
      uniform float uNight;varying float mist;varying vec2 v;
      void main(){
        vec4 tree=texture2D(trees,v);
        if(tree.a<.02) discard;
        vec3 c=tree.rgb*(mix(vec3(.32,.44,.55),vec3(.08,.14,.21),uNight)+.55*uSunCol);
        gl_FragColor=vec4(mix(c,air,.065+.67*mist),tree.a);
      }`
  });
  const m=new T.Mesh(geo,mat);
  m.userData.rear3=true;
  m.layers.set(1);
  scene.add(m);
  vault.amount.value.set(.78,.97);
  vault.group.scale.y=.48;
  slimRoof(vault.group);
  // Only the visible sky changes. The lighting environment keeps the shared sky.
  const day={value:1};
  const skyMat=sky.mesh.material=sky.mesh.material.clone();
  skyMat.uniforms=sky.u;
  skyMat.uniforms.plainDay=day;
  skyMat.fragmentShader='uniform float plainDay;\n'+skyMat.fragmentShader.replace('if(q.y>0.){',`
    if(plainDay>.001){
      vec2 uv=q.xz/(y+.32)*2.34+vec2(.002*t,1.);
      float n=fb(uv+fb(uv*1.6)*.51);
      float bank=smoothstep(.51,.589,n)*smoothstep(.035,.13,y);
      vec3 blue=mix(vec3(.40,.647,.87),vec3(.098,.347,.76),smoothstep(.02,.4,y));
      vec3 billow=mix(vec3(.51,.647,.825),vec3(1.,.98,.91),smoothstep(.53,.73,n+.04));
      c=mix(c,mix(blue,billow,.97*bank),plainDay);
    }
    if(q.y>0. && plainDay<1.){`).replace('c=mix(c,cc,k*','c=mix(c,cc,(1.-plainDay)*k*');
  const blue=new T.Color('#83b7e5');
  return L=>{
    day.value=1-T.MathUtils.smoothstep(L,0,1);
    vault.top.value.lerp(blue,day.value*.8);
    vault.haze.value.lerp(blue,day.value*.58);
  };
}

// The vault has a separate iron mesh, with ribs every ten degrees. Keep the
// centre lines of the hoops and arches, reducing only their cross sections.
function slimRoof(group) {
  group.traverse(o=>{
    if(!o.isMesh)return;
    const pos=o.geometry.attributes.position;
    if(pos.getY(0)*784<130)return;
    for(let i=1;i<pos.count;i++)if(pos.getY(i)*784<130)return;
    const step=Math.PI/18;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)-.5,z=pos.getZ(i)-.5,y=pos.getY(i)*784;
      const a=Math.atan2(x,z), r=Math.hypot(x,z)*784;
      const mid=(Math.floor(a/step)+.5)*step;
      // Hoop vertices lie on the axes or halfway between them.
      const hoop=Math.abs(Math.sin(36*a))<.01;
      const u=hoop?a:mid+.53*(a-mid);
      const [radius,h]=r>345?[373,134]:r>270?[320,172]:r>190?[230,200]:[150,208];
      const width=(radius+(r-radius)*.61)/784;
      pos.setXYZ(i,.5+Math.sin(u)*width,(h+(y-h)*.61)/784,.5+Math.cos(u)*width);
    }
    pos.needsUpdate=true;
  });
}
