// Heart of the Sun. One sheet of cut colour, ordered back to front.
// All lengths in metres. Paint.w selects solid colour, bolt or scorched wood.
import * as T from 'three';
import {morning} from './areas.js';
import {ownLamp} from './own-lamps.js';
import {S,X,Y} from './kit.js';
const {sin,cos,min,max,PI}=Math;
const clamp=t=>min(1,max(0,t)), ease=t=>(t=clamp(t),t*t*(3-2*t));
const wine=[.105,.002,.014], coral=[1.16,.06,.021], amber=[1.97,.65,.028],
      white=[4.4,3.8,1.94];

export function makeSunbeam({scene,camera}){
  const lamp=ownLamp('#ff872d',15);
  scene.add(lamp);
  const g=new T.BufferGeometry(),clock={value:new T.Vector3()},fade={value:1};
  const pos=new T.BufferAttribute(new Float32Array(1600*3),3).setUsage(T.DynamicDrawUsage);
  const ink=new T.BufferAttribute(new Float32Array(1600*4),4).setUsage(T.DynamicDrawUsage);
  const indices=new T.BufferAttribute(new Uint16Array(1400*3),1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('paint',ink);g.setIndex(indices);
  g.setDrawRange(0,3);
  const mesh=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{clock,fade},
    vertexShader:`
      attribute vec4 paint; varying vec4 c;
      void main(){
        c=paint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        // Keep the lane in the road plane but let the fighters cover it.
        if(c.a<0.)gl_Position.z+=.00045*gl_Position.w;
      }`,
    fragmentShader:`
      uniform vec3 clock; uniform float fade; varying vec4 c;
      void main(){
        if(c.a>1.5){
          // One continuous cut along z=0. The flanks cool first, leaving
          // a narrower wine mark wherever the last embers have gone out.
          // Char the joints from the outside in, never across the core.
          float side=abs(c.y)/c.x;
          float joint=abs(fract(c.w)-.5);
          float grain=(1.-smoothstep(.015,.115,joint))*smoothstep(.18,.92,side);
          float heat=c.z-side-.31*grain;
          vec3 wood=mix(vec3(.063,.002,.013),vec3(.99,.035,.008),smoothstep(.18,.36,heat));
          wood=mix(wood,vec3(1.86,.59,.012),smoothstep(.48,.64,heat));
          wood=mix(wood,vec3(3.45,3.14,1.56),smoothstep(.74,.84,heat));
          gl_FragColor=vec4(wood,fade*smoothstep(0.,.042,heat));
          return;
        }
        if(c.a>=0.) {gl_FragColor=vec4(c.rgb,c.a*fade);return;}
        float x=c.x, t=clock.x, end=clock.y;
        // On contact, show the whole stroke for 60 ms. Its colour and
        // thickness then run out at the breast first, the far end last.
        float cut=clock.z, tip=smoothstep(0.,24.,x);
        float age=clamp((end-.06)/(.112+.048*tip),0.,1.);
        float drain=mix(smoothstep(.0,.087,end-.0028*x),age,cut);
        float root=1.-smoothstep(.15,2.2,x);
        // Pinch through the last thread at staggered points. The pieces
        // keep their ink and travel out with the stroke.
        float tear=cut*smoothstep(.126,.185,end);
        float seam=abs(fract((x-8.*end)*.157+.12*sin(x*.68)+.17)-.5);
        float strand=(1.-drain)*smoothstep(.15*tear-.035,.19*tear,seam);
        float y=c.y/max(.001,strand*(1.+.51*root));
        float p=x-33.*t, wave=sin(p*3.1+y*1.9+.9*sin(p*2.3));
        float r=abs(y);
        float arc=fract(.121*(p+.92*r*r+.71*sin(p*.87)));
        float rim=smoothstep(.923,.994,arc);
        // A steep leading lip and a torn trailing point on each edge.
        float curl=sin(p*1.63+sign(y)*2.1)+.55*sin(p*3.71);
        float lick=fract(.37*p+.16*curl+.27*sign(y));
        float barb=smoothstep(.05,.81,lick)*(1.-smoothstep(.81,1.,lick));
        float width=1.014+.028*rim+.17*barb*(.63+.23*curl);
        float a=(1.-smoothstep(width-.034,width+.015,r))*mix(1.-drain,step(.001,strand),cut);
        vec3 col=mix(vec3(.052,.0,.011),vec3(.94,.014,.002),1.-smoothstep(.76,.83,r/width));
        float tongue=.59+.109*wave+.06*sin(p*1.35+y*3.)+.11*rim+.13*barb;
        col=mix(col,vec3(1.25,.48,.002),1.-smoothstep(tongue-.04,tongue+.02,r));
        float core=.24+.115*sin(p*1.8-y*4.)+.21*rim+.2*exp(-x);
        col=mix(col,vec3(2.62,2.38,1.28),1.-smoothstep(core,core+.08,r));
        col=mix(col,vec3(3.2,1.94,.39),rim*step(arc,.981)*.82);
        if(cut>0. && age>0.){
          // Cool only the interior. Leave a heavier keyline as it narrows.
          float edge=r/width+.21*age;
          vec3 ember=mix(vec3(1.94,.61,.009),vec3(1.19,.047,.012),smoothstep(.38,.76,age));
          float streak=.39+.12*wave+.15*rim+.09*barb;
          ember=mix(ember,vec3(.72,.018,.004),smoothstep(streak,streak+.13,edge));
          ember+=vec3(.84,.5,.043)*rim*(1.-smoothstep(.23,.71,age));
          ember=mix(ember,vec3(.035,.001,.012),smoothstep(.69,.77,edge));
          col=mix(col,ember,smoothstep(0.,.38,age));
        }
        gl_FragColor=vec4(col,a);
      }`
  }));
  mesh.layers.set(1);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
  const source=new T.Vector3(),wrist=new T.Vector3(),heart=new T.Vector3();
  let n,count,first;
  function begin(){first=n}
  function pair(x,y,z,dx,dy,color,a){
    pos.setXYZ(n,x-dx,y-dy,z);pos.setXYZ(n+1,x+dx,y+dy,z);
    for(let i=n;i<n+2;i++)ink.setXYZW(i,color[0],color[1],color[2],a);
    if(n>first){
      indices.setXYZ(count,n-2,n-1,n);
      indices.setXYZ(count+3,n,n-1,n+1);
      count+=6;
    }
    n+=2;
  }
  // Project the same joint onto both paint planes. The fan reaches
  // towards the camera, so simply copying x and y leaves a visible gap.
  function project(p,z){
    const c=camera.position,k=(z-c.z)/(p.z-c.z);
    p.set(c.x+k*(p.x-c.x),c.y+k*(p.y-c.y),z);
  }
  // The rolls of sunlight never drift past the wrist. The trailing edge
  // is pulled off the disc just before the held drawing.
  function gather(D,sun,t,d){
    const arm=D.shoulders[d>0?0:1];
    arm.tip.getWorldPosition(wrist);arm.heart.getWorldPosition(heart);
    project(wrist,-4);
    sun(-4,source);
    const start=ease((t-1.01)/.24),dx=wrist.x-source.x,dy=wrist.y-source.y;
    const len=max(.01,Math.hypot(dx,dy));
    // On the sky's tangent plane positive x points left.
    morning.pullX=-dx/len; morning.pullY=dy/len;
    // Peel the roots off the retreating white. On the short side the
    // wrist can be only two solar radii away.
    const radius=.085*camera.position.distanceTo(source)*(1-.17*morning.drain);
    const peel=min(.49,radius/len)*ease((morning.drain-.18)/.77);
    for(let j=-1;j<=1;j++){
      const end=ease((t-.04-.07*Math.abs(j))/.46);
      if(end<=start)continue;
      for(let layer=0;layer<3;layer++){
        begin();
        for(let i=0;i<=36;i++){
          const u=i/36, v=start+(end-start)*u, f=peel+(1-peel)*v, arch=sin(v*PI);
          const phase=f*11-t*15+j*2;
          const bend=clamp(len/13)*arch*(j*(1.6+.83*sin(phase*.5))+.54*sin(phase))+.52*j*(1-f);
          const twist=sin(v*PI*1.6)*arch*(1-morning.drain*(1-clamp(len/12)));
          const x=source.x+dx*f-dy/len*bend+d*.96*twist;
          const y=source.y+dy*f+dx/len*bend+.44*arch-.92*twist;
          const r=(j?.43:.97)*(1-.59*f)*(.86+.32*sin(phase))*ease(u*5+min(.31,peel)*(1-start)*1.5)*ease((1-u)*5)*ease(end*2.7);
          const w=r*(layer===0?1:layer===1?.81:.37+.23*cos(phase));
          pair(x,y,-4,-dy/len*w,dx/len*w,layer===0?wine:layer===1?amber:white,ease((t-.09)*6)*ease((end-start)*5));
        }
      }
    }
    const end=ease((t-.42)/.43);
    if(!end||start===1)return;
    project(wrist,-.55);project(heart,-.55);
    for(let j=-1;j<=1;j+=2){
      for(let layer=0;layer<2;layer++){
        begin();
        for(let i=0;i<=22;i++){
          const u=i/22, f=start+(end-start)*u, arch=sin(PI*f);
          const x=wrist.x+(heart.x-wrist.x)*f-d*arch*(1.23+j*.5);
          const y=wrist.y+(heart.y-wrist.y)*f-.61*arch;
          const w=arch*(.16+.06*cos(f*13-t*20))*(layer?.58:1);
          pair(x,y,-.55,w,0,layer?white:amber,1);
        }
      }
    }
  }
  // Share each cross-section with the next. Vary only the reach of the
  // singed edges, keeping the line of hottest wood unbroken.
  function road(x,d,length,t,shot,rest){
    const warm=ease((t-.63)/.6),cool=1-rest/.55;
    if(!warm||cool<=0)return;
    const span=shot<0?5.2*warm:length;
    begin();
    for(let i=0;i<=144;i++){
      const s=min(span,i*length/144),px=x+d*s,py=Y(LEVEL.floor(px/S))+.05;
      const heat=shot<0?.72*warm*ease((span-s)/1.54):cool;
      const far=1.52+.22*sin(s*3.1)+.16*sin(s*9.7);
      const near=1.53+.24*sin(s*4.2)+.15*cos(s*8.6);
      pair(px,py,0,0,0,wine,1);
      pos.setZ(n-2,-1.94);pos.setZ(n-1,1.94);
      const board=2+66*s/length;
      ink.setXYZW(n-2,far,-1.94,heat,board);ink.setXYZW(n-1,near,1.94,heat,board);
      if(s>=span)break;
    }
  }
  // Three flaring points lead the eye along the lane before ignition.
  function crown(x,y,d,t,shot,rest){
    const focus=ease((t-.75)/.49),burst=ease(shot/.045)*(1-ease((shot-.055)/.17));
    const a=focus*(1-ease(shot/.38))*(1-ease(rest/.09));
    if(!a)return;
    for(let j=-1;j<=1;j++){
      const reach=(j===0?3.7:2.27)*focus+burst*1.35;
      for(let layer=0;layer<3;layer++){
        begin();
        for(let i=0;i<=15;i++){
          const u=i/15, taper=(1-u)*(1-u), h=sin(u*PI);
          const py=y+j*(.39+.42*h+.11*u);
          const r=(j===0?.64:.29)*taper*(layer===0?1:layer===1?.79:.46);
          pair(x+d*reach*u,py,-.49,0,r,layer===0?wine:layer===1?amber:white,a);
        }
      }
    }
  }
  function smoke(x,y,d,rest){
    if(!rest)return;
    for(let j=0;j<2;j++){
      const f=clamp((rest-.062*j)/.43),a=sin(PI*f);
      if(f===0||f===1)continue;
      begin();
      for(let i=0;i<=18;i++){
        const u=i/18,phi=u*5.85+1.37*j+f*2.7;
        const px=x+d*(.5+ease(f*2)*(2.94+.9*j)+.61*cos(phi)+.64*u);
        const py=y+.3*j-.35+f*.9+u*(1.46+f*1.6)+.36*sin(phi);
        const r=a*sin(PI*u)*(.39+.15*cos(phi));
        pair(px,py,-.58,r,.08*a*sin(phi),wine,.83*a);
      }
    }
  }
  function scrape(D,d,shot,rest){
    const a=ease(shot/.065)*(1-ease((rest-.06)/.32));
    if(!a)return;
    for(const h of D.hips){
      h.claws.getWorldPosition(wrist);
      const x=wrist.x,z=h.a*d<0?.93:-.96;
      for(let j=0;j<3;j++){
        begin();
        for(let i=0;i<=4;i++){
          const u=i*.25,px=x+d*(u-.42)*1.58;
          const py=Y(LEVEL.floor(px/S))+.07;
          pair(px,py,z+j*.22,0,0,i===0?amber:wine,a);
          pos.setZ(n-1,z+j*.22+.17*sin(u*PI));
        }
      }
    }
  }
  function bolt(x,y,d,B,shot,rest,cut){
    const length=(B.long-B.from)*S;
    clock.value.set(shot,rest,cut?1:0);
    begin();
    for(let i=0;i<4;i++){
      const s=i===3?length:i*1.1,h=i>=2?1.23:1.85;
      pair(x+d*s,y,0,0,B.half*S*h,white,1);
      ink.setXYZW(n-2,s,-h,0,-1);ink.setXYZW(n-1,s,h,0,-1);
    }
  }
  let spill=0, trails=0;
  return (dt,now,D,sun)=>{
    // The rules have already discarded the beam. Keep the last painted
    // ribbons and road briefly, stopping before the damaging bolt.
    if(cutTime>=0){
      lamp.intensity=spill*(1-ease(cutTime/RECOVER));
      fade.value=1-ease(cutTime/.19);
      mesh.visible=trails>0 && fade.value>0;
      if(mesh.visible)g.setDrawRange(0,trails);
      return;
    }
    mesh.visible=false;lamp.intensity=spill=trails=0;
    fade.value=1;
    const b=boss,q=b.beam;
    if(!D||!D.root.visible||q?.kind!=='heart'||q.t<0||(b.mode!=='beamWarn'&&b.mode!=='beam'))return;
    const B=BEAM.heart,t=q.t,d=q.dir,x=X(b.x+d*B.from),y=B.up*S;
    const shot=t-B.load,stop=B.load+B.fire,rest=q.out||max(0,t-stop);
    // Light spilling down the lane from the chest drops to bolt height.
    const flare=morning.flare;
    lamp.position.set(x+d*7.2,y+1.25-2.1*flare,2.7);
    lamp.intensity=spill=morning.drain*(31*ease((t-.52)/.67)*(1-ease(rest/.22))+42*flare);
    n=count=0;
    road(x,d,(B.long-B.from)*S,t,shot,rest);
    if(t<B.load-.25)gather(D,sun,t,d);
    scrape(D,d,shot,rest);
    crown(x,y,d,t,shot,rest);
    smoke(x,y,d,rest);
    trails=count;
    const fading=q.out?q.out<.22:t>=stop&&t<stop+.192;
    if(firing(b)||fading)bolt(x,y,d,B,shot,rest,q.out);
    if(!count)return;
    g.setDrawRange(0,count);
    pos.needsUpdate=ink.needsUpdate=indices.needsUpdate=true;
    mesh.visible=true;
  };
}
// Eclipse starts .185 * 4.8 s into the change. Finish before its first tint.
// Only an interrupted attack shortens the usual 1.15 s sunrise.
const RECOVER = .85;
let returned = 0, from = 0, cutTime = -1, lastFlare = 0;
export function sunDrain(dt) {
  morning.flare = morning.heal = 0;
  const changing = boss?.phase === 3 && boss.mode === 'change';
  if (dt >= 9 || (boss?.phase !== 2 && !changing)) {
    cutTime = -1;
    return from = returned = 0;
  }
  const q = boss.beam, B = BEAM.heart;
  if (q?.kind === 'heart' && q.t >= 0 && (boss.mode === 'beamWarn' || boss.mode === 'beam')) {
    cutTime = -1;
    const shot = q.t - B.load;
    returned = q.out || max(0, shot - B.fire);
    const k = clamp((q.t - returned - .15) / (B.load - .25 - .15));
    from = .55*k + .45*ease(k);
    morning.flareDir = q.dir;
    morning.flare = lastFlare = ease(shot/.105)*(1-ease(returned/.18))*(calm ? .5 : 1);
  } else if (from && (changing || returned < .22)) {
    // At .22 s the last lamp spill is gone. Normal recoil holds the
    // beam for .55 s, so clearing it then keeps the original sunrise.
    // Preserve the last visible charge, including a partial disc. The
    // change clock starts at zero on the tick that clears boss.beam.
    const elapsed = boss.change * boss.long;
    cutTime = changing && elapsed >= cutTime ? elapsed : max(0, cutTime) + dt;
    morning.flare = lastFlare * (1-ease(cutTime/.32));
  } else if (from) returned += dt;
  const rise = clamp(returned/1.15 + max(0, cutTime)/RECOVER);
  if (!from || rise === 1) {
    cutTime = -1;
    return from = 0;
  }
  if (from === 1) morning.heal = rise;
  return from * (1-ease(rise));
}
