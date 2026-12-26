// The Crown of Eyes. Skin only the continuous spine. The hard scales ride
// its moving frames, so that a lifted scale never bends with the neck.
import * as T from 'three';
import {figure, M} from './models.js';
import {flat} from './flat.js';
import {X, Y, smooth, lerp} from './kit.js';
import {warp} from './warp.js';

export const files = {
  'eclipse-head':'orbit/eclipse-head.glb',
  'eclipse-body':{url:'orbit/eclipse-body.glb', joints:false},
  'eclipse-legs':'orbit/eclipse-legs.glb',
  'eclipse-crown':'orbit/eclipse-crown.glb',
  'eclipse-shed':'orbit/eclipse-shed.glb',
  'eclipse-tail':'orbit/eclipse-tail.glb'
};
const {cos,sin,PI,min,max,exp,abs,hypot} = Math;
const N=51, length=54.05, step=length/(N-1), R=40.5/(2*PI);
const limbs=['FL','FR','BL','BR'];
export function prepare(){
  const m=M['eclipse-body'];
  if(m.ready) return;
  m.ready=true;
  m.joints=Array.from({length:N},(_,i)=>({name:'spine'+i,parent:null,at:[0,0,-step*i],world:[0,0,-step*i]}));
  for (const g of m.solid){
    const {position:p,skinIndex:index,skinWeight:w}=g.attributes;
    for(let i=0;i<p.count;i++){
      const u=max(0,min(N-1.00001,-p.getZ(i)/step)), a=Math.floor(u);
      index.setXY(i,a,a+1);
      const f=Math.round(255*(u-a));
      w.array[4*i]=255-f; w.array[4*i+1]=f;
    }
  }
  // Flat GLB nodes give unambiguous pivots even for multi-material meshes.
  const joints=M['eclipse-legs'].joints;
  for(const tag of limbs){
    let parent=joints.find(j=>j.name==='leg'+tag);
    for(const k of ['elbow','paw','claw']){
      const j=joints.find(j=>j.name===k+tag);
      j.parent=parent.name;
      j.at=j.world.map((x,i)=>x-parent.world[i]);
      parent=j;
    }
  }
}

const vec=()=>new T.Vector3(), side=vec(), up=vec(), nose=vec(), mat=new T.Matrix4(), inverse=new T.Quaternion(), pos=vec();
const bell=x=>exp(-x*x);
function part(root,name){
  const f=flat(figure('eclipse-'+name));
  f.root.traverse(o=>{
    if(!o.isMesh)return;
    o.material.defines={...o.material.defines,STRAIGHT:1};
    o.castShadow=o.receiveShadow=o.frustumCulled=false;
  });
  f.look.U.uInk.value.set('#120720');
  for(const [ink] of f.look.hulls) ink.material.color.set('#120720');
  const m=f.mesh.material,before=m.onBeforeCompile;
  const reveal=f.reveal={value:0};
  m.roughness=.44;
  m.onBeforeCompile=(s,r)=>{
    before(s,r);
    s.uniforms.uReveal=reveal;
    s.fragmentShader='uniform float uReveal;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader
      .replace('if (uHurt > 0.)', 'if (uHurt > 0. && ki != 13)')
      .replace('if (crack > 0.)',`
      if(ki==13) {
        float heat=pow(max(0.,dot(normal,normalize(vViewPosition))),3.);
        vec3 c=diffuseColor.rgb;
        if(c.r>.5 && c.g<.033){
          float depth=smoothstep(.86,1.115,abs(vP.x));
          gl_FragColor.rgb=mix(vec3(.51,.006,.001),vec3(3.9,.61,.006),smoothstep(.12,.59,depth))
            +vec3(4.,5.,2.05)*smoothstep(.54,.94,depth)*uReveal;
        }else if(c.r>.5 && c.g>.2 && c.g<.42){
          gl_FragColor.rgb = vec3(1.35,.17,.002)+vec3(2.2,.89,.075)*heat;
          gl_FragColor.rgb*=mix(vec3(1.),vec3(.5,.275,.08),max(0.,-uReveal));
        }else if(c.r>.5) gl_FragColor.rgb=c*vec3(3.2,2.38,1.68);
        else {
          // A moving occultation. vP is the original model position,
          // so the light breaks out through the rim as the disc turns.
          float dawn=smoothstep(.03,.93,-uHot);
          float lunar=length(vP.yz-vec2(1.712,-.535)+vec2(.52,1.44)*dawn);
          gl_FragColor.rgb=mix(vec3(.002,.0004,.006),vec3(3.2,1.4,.15),
            smoothstep(.615,.646,lunar));
          // Daylight fills the very same sphere until the jaws close.
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(4.,.68,.005)
            +vec3(4.,5.2,1.75)*sqrt(heat),smoothstep(.97,1.03,uHot));
        }
      }else{
        vec3 n=normalize(normal), e=normalize(vViewPosition);
        crack*=.68;
        float rim=pow(max(0.,1.-abs(dot(n,e))),2.2);
        vec3 ray=reflect(-e,n);
        float sky=smoothstep(.35,.91,ray.y);
        gl_FragColor.rgb = gl_FragColor.rgb*.48 + vec3(.085,.034,.222)*sky
         + vec3(.107,.008,.01)*smoothstep(.40,.98,-ray.y)
         + rim*mix(vec3(1.16,.19,.035),vec3(.48,.14,.95),smoothstep(-.4,.4,n.y));
        if(uHot>0.){
          float cool=smoothstep(0.,.17,uHot-.83+.014*max(0.,-vP.z));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.31,.021,.005)
            +vec3(1.7,.47,.026)*(sky+rim),cool);
        }
      }
      if (crack > 0.)`);
  };
  m.customProgramCacheKey=()=> 'eclipse';
  root.add(f.root);
  return f;
}
export function make(){
  const root=new T.Group(), head=part(root,'head'), body=part(root,'body'), legs=part(root,'legs'),
    crown=part(root,'crown'), tail=part(root,'tail'), shed=part(root,'shed'), parts=[head,body,crown,legs,tail,shed];
  const D={
    root,head,shed,J:head.J,body,crown,legs,tail,parts,old:false,
    flash:{w:0},hurt:{value:0},behind:{value:new T.Vector2(1,0)},
    sun:vec(),eye:vec(),lastPoint:vec(),
    shards:Array.from({length:30},(_,i)=>{
      const o=shed.J['shard'+i];
      o.userData.start=vec();
      return o;
    }),
    line:Array.from({length:N},(_,i)=>({bone:body.J['spine'+i],p:vec(),q:new T.Quaternion(),wide:1,size:1})),
    bands:Array.from({length:15},(_,i)=>({s:-crown.J['ray'+i].position.z,ray:crown.J['ray'+i],eye:crown.J['lens'+i],door:crown.J['door'+i],lift:0})),
    feet:limbs.map(k=>({s:-legs.J['leg'+k].position.z,leg:legs.J['leg'+k],elbow:legs.J['elbow'+k],paw:legs.J['paw'+k],claw:legs.J['claw'+k]}))};
  D.lit=(camera,renderer,at,light)=>{
    D.cameraX=camera.position.x;
    for(let i=0;i<parts.length;i++){
      const f=parts[i];
      f.lit(camera,renderer,pos.setFromMatrixPosition(f===head?head.root.matrixWorld:D.line[12].bone.matrixWorld),light,6);
    }
  };
  return D;
}
function basis(q,d,dx,dy,dz){
  nose.set(dx,dy,dz).normalize();
  up.set(d*nose.y,-d*nose.x,0).normalize();
  side.crossVectors(up,nose);
  q.setFromRotationMatrix(mat.makeBasis(side,up,nose));
}
export function mount(D,o,s){
  const u=min(N-1.00001,s/step),i=Math.floor(u),a=D.line[i],b=D.line[i+1],f=u-i;
  o.position.lerpVectors(a.p,b.p,f);
  o.quaternion.slerpQuaternions(a.q,b.q,f);
  const k=lerp(a.size,b.size,f),w=k*lerp(a.wide,b.wide,f);
  o.scale.set(w,w,k);
  return k;
}
const follow=(v,target,dt,rate)=>v+(target-v)*(1-exp(-dt*rate));
function timing(D,b,dt){
  if(D.owner!==b){
    D.owner=b; D.d=b.wind||-b.face||1; // the side its body lies on, chosen by the rules
    D.cameraX=D.frame=undefined; D.sunReady=false; D.narrow=0;
    D.stare=D.low=D.draw=D.star=D.open=D.age=D.volley=D.time=D.hurtKick=D.thrown=0;
    D.gather=0; D.run=0; D.gaze=0; D.pull=0; D.reverse=0; D.turn=0; D.fold=0; D.armed=false; D.lastSun=1; D.shot=9; D.mode=''; D.jaw=0;
    for(let i=0;i<15;i++) D.bands[i].lift=0;
  }
  const m=b.mode;
  D.time+=dt;
  D.shot+=dt;
  if(m!==D.mode){
    D.firstDive=m==='idle'&&D.mode==='change';
    D.retreat=m==='idle'&&D.mode==='inhale';
    if(m==='starWarn') D.thrown=D.volley=0;
    D.age=0; D.mode=m;
  }
  D.age+=dt;
  if(m==='starWarn'||D.star>.3){
    D.volley+=dt;
    if(b.thrown>D.thrown){ D.shot=0; D.thrown=b.thrown; }
  }
  // The player can cross the antipode while the head is below the horizon.
  // Turn the skull through depth, never mirror an already posed body.
  if(m==='idle'&&warp.k&&b.t<.89&&abs(X(b.x)-warp.at.x)<18) D.turn=+((X(b.x)-warp.at.x)*D.d<0);
  if(m==='stare') D.turn=+(b.side*D.d<0);
  if(m==='low'||m==='lowWarn') D.turn=+(b.dirX*D.d>0);
  D.reverse=follow(D.reverse,D.turn,dt,4);
  D.stare=follow(D.stare,+(m==='stare'),dt,8);
  D.low=follow(D.low,m==='low'?1:m==='lowWarn'&&b.t<FORM.duck?.8:0,dt,7);
  const setup=m==='stare'?smooth(1.33,.81,b.t):0;
  D.gather=follow(D.gather,b.turn%3===2?setup:0,dt,7);
  D.run=follow(D.run,m==='lowWarn'?+(b.t<FORM.duck):b.turn%3===0?setup:0,dt,7);
  D.fold=follow(D.fold,max(D.low,.55*D.run),dt,10);
  D.draw=follow(D.draw,+(m==='inhale'),dt,6);
  D.star=follow(D.star,+(m==='starWarn'||D.shot<.20),dt,6);
  D.hurtKick=follow(D.hurtKick,+(b.flash>.29),dt,17);
  const open=(m==='stare'||m==='inhale')&&!(b.shut>0);
  D.gaze=open?D.gaze+dt:0;
  D.open=follow(D.open,+open,dt,27);
  D.pull=follow(D.pull,D.draw,dt,9);
}
export function pose(D,b,now,dt,shake=0){
  dt=min(.08,dt);
  timing(D,b,dt);
  const m=b.mode,d=D.d,t=D.time,change=m==='change',fall=m==='fallen';
  const k=change?b.change:1, live=fall?max(0,b.crumble/b.fell):1;
  // Match the hot profile on the climb, then dip into the frame for
  // the bite. At .34 the jaws meet and the new skin breaks through.
  D.old=change&&!b.ate; // in the game the lion itself flies up to the sun and bites (view.js), the serpent breaks out of it
  D.root.visible=!D.old&&live>0;
  const x=X(b.x),y=Y(b.y);
  // Stay in a local frame across the 810 px seam. Before the turn the
  // road has no published centre, so start the loop under the climbing jaw.
  const centre=warp.k?warp.at.x:fall&&D.armed?D.cx:x-d*7.5;
  const lap=D.armed?40.5*Math.round((centre-D.cx)/40.5):0;
  D.cx=centre;
  D.eye.x+=lap; D.sun.x+=lap;
  D.anchor=D.armed?follow(D.anchor+lap,centre,dt,warp.k*R>.8?55:6):centre;
  const cx=D.anchor;
  const a=(x-centre)*warp.k;
  warp.to(x,y,0,centre,0,pos);
  const stage=0; // the rules fly the head to the sun
  const bite=smooth(.302,.345,k);
  if(stage){
    const frame=warp.k?centre:D.cameraX??centre;
    D.frame=follow((D.frame??frame)+lap,frame,dt,7);
    pos.x=lerp(pos.x,D.frame+d*(4.6-2.95*smooth(.13,.31,k)-.88*bite+3.4*smooth(.44,.57,k)),stage);
    pos.y=lerp(pos.y,8.12-.93*bell((k-.196)/.064)-2.68*smooth(.43,.55,k),stage);
  }
  const stare=D.stare,low=D.low,draw=D.draw,star=D.star,hit=D.hurtKick;
  const aspect=warp.k?warp.at.see[0]/warp.at.see[1]:1.78;
  D.narrow=follow(D.narrow,smooth(1.48,1.19,aspect),dt,10);
  const turn=smooth(0,1,D.reverse),facing=d*(1-2*turn);
  const tuckCrown=D.narrow*star;
  const snap=smooth(0,.16,D.shot)*smooth(.42,.16,D.shot);
  const birth=smooth(.32,.54,k),rise=1-smooth(.40,.70,k),end=1-live;
  const pulse=sin(t*3.1), breath=sin(t*1.63);
  const pitch=.047*breath*(1-stare)-.64*stare+.1*low+.21*draw-.31*star-.99*snap+.24*hit
    +rise*(.83+.58*smooth(.17,.30,k)-.46*bite)+.9*end;
  const lift=.64*low+.51*draw+.22*hit+.096*breath*(1-stare)*(1-low);
  const reach=star*(1.34+.16*snap)+tuckCrown*.16*(1-snap);
  // Smooth the drive into and out of a dive. The last constraint is the
  // gameplay contact point, including when a new movement interrupts it.
  // Lead the steep rise out of the antipode, easing to a dead stop at
  // eye level. Damping acts on the entire skull around the eye pivot.
  const approach=stare*1.03*bell((D.age-.205)/.155)*smooth(1.11,1.82,abs(a));
  const surge=fall?1.31*bell((end-.209)/.074)/max(.001,dt*34):0;
  // Lead the fast arc out of suction while the head is still rising.
  // Spend that lead on the outside of the turn, where the horns travel
  // farther than the eye. Both offsets are confined to the idle interval.
  const retreat=D.retreat?smooth(.01,.195,D.age)*(1-smooth(.6,.91,D.age)):0;
  const ahead=1.38*retreat;
  D.lastPoint.x+=lap;
  const targetX=pos.x+(1-tuckCrown)*lift*sin(a)-lerp(sin(a),facing,tuckCrown)*reach+shake*.022+surge*(pos.x-D.lastPoint.x)+ahead*facing*cos(a);
  const targetY=pos.y+lift*cos(a)+star*(.65-.91*snap)-tuckCrown*(.32-.28*snap)+approach+surge*(pos.y-D.lastPoint.y)-ahead*facing*sin(a);
  D.lastPoint.copy(pos);
  const maxOff=D.retreat?.76+.78*retreat:(m==='starWarn'||star>.35||fall)?1.54:change?1.3:.76;
  const eye=D.eye;
  if(!D.armed)eye.set(targetX,targetY,0);
  const dx=targetX-eye.x,dy=targetY-eye.y;
  const ease=min(1,dt*(32-3.45*stare+3*smooth(.0,.13,end)-1.9*retreat)/max(.001,hypot(dx,dy)));
  eye.x+=dx*ease; eye.y+=dy*ease;
  const error=hypot(eye.x-pos.x,eye.y-pos.y);
  if(error>maxOff)eye.lerp(pos,1-maxOff/error);
  const hx=eye.x,hy=eye.y;
  const size=max(.0001,(1.13-.13*birth)*smooth(0,.19,live));
  const h=D.head.root,J=D.J;
  const aim=a+facing*(pitch+.12*retreat-.34*tuckCrown*(1-.65*snap));
  if(!D.armed) D.aim=aim;
  const delta=Math.atan2(sin(aim-D.aim),cos(aim-D.aim));
  const limit=dt*(9-6.7*stare);
  D.aim+=max(-limit,min(limit,delta*(1-exp(-dt*(13+24*star+15*low)))));
  basis(h.quaternion,d,-d*cos(D.aim),d*sin(D.aim),0);
  if(turn>0){
    h.rotateY(PI*turn);
    nose.set(0,0,1).applyQuaternion(h.quaternion);
    side.set(1,0,0).applyQuaternion(h.quaternion);
  }
  h.scale.setScalar(size);
  h.position.set(hx,hy,-.73).addScaledVector(nose,-J.eyeL.position.z*size).addScaledVector(up,-.02*size);
  h.position.x-=side.x*size*J.eyeL.position.x; h.position.y-=side.y*size*J.eyeL.position.x;
  const nx=h.position.x,ny=h.position.y;
  const radius=10.14-.54*draw;
  const path=D.line;
  const grow=.27*smooth(0,.135,k)+.73*smooth(.33,.91,k);
  const climb=smooth(.02,.13,k)*(1-smooth(.435,.63,k));
  // Write the line in polar coordinates. The socket follows the head, the
  // shoulder yields, and the far side carries on flowing under its own weight.
  const bearing=Math.atan2(nx-cx,ny+R),dist=hypot(nx-cx,ny+R);
  if(!D.armed) D.arc=bearing;
  const diff=bearing-D.arc;
  const lead=Math.atan2(sin(diff),cos(diff));
  D.arc+=max(-dt*2.85,min(dt*2.85,lead*(1-exp(-dt*(12+low*19)))));
  const drift=Math.atan2(sin(D.arc-bearing),cos(D.arc-bearing));
  D.armed=true;
  const loosen=smooth(.01,.78,end);
  const poised=star+.77*D.gather;
  const dive=smooth(12,26,dist);
  // Only the leading part follows the actual trail. Sample height by
  // distance flown, which remains continuous when an x coordinate wraps.
  const trail=b.track;
  let knot=0,from=0,to=0,bent=0;
  if(trail?.length){
    to=.05*hypot(trail[0].x-b.x,trail[0].y-b.y);
  }
  for(let i=0;i<N;i++){
    const q=path[i],s=i*step,f=s/length;
    const free=smooth(0,12,s),neck=1-smooth(0,14,s);
    let flown=0;
    if(low>.001&&trail?.length){
      while(knot+1<trail.length&&to<s){
        from=to;
        const p=trail[knot++],n=trail[knot];
        to+=.05*hypot(n.x-p.x,n.y-p.y);
      }
      const h0=knot?trail[knot-1].y:b.y;
      const h1=lerp(h0,trail[knot].y,min(1,(s-from)/max(.001,to-from)));
      flown=.39*low*Math.tanh((b.y-h1)/30)*smooth(0,4,s)*(1-free);
    }
    const wave=sin(.325*s-1.78*t);
    const waveAt=s+78*(D.volley-.80);
    const sw=star*(bell(waveAt/5.5)+bell((waveAt-58.5)/5.5)+bell((waveAt-117)/5.5));
    // Behind the shoulder the coil is packed closer: it ends below the horizon and leaves the sky over Sella free.
    const pack=1-.45*smooth(5,13,s)*(1-climb); bent+=i?step*pack:0;
    const arc=.1033*bent+free*(.096*breath*(1-low)+.022*wave+.66*loosen)
      -.43*dive*smooth(0,13,s)*(1-smooth(15,48,s))-.19*turn*bell((s-5)/4)-.09*draw*smooth(38,53,s);
    const u=bearing+d*arc+drift*free;
    const r=radius+.27*wave*free+.18*sin(t*1.4-s*.64)*free
      +(dist-radius)*lerp(neck,1-smooth(0,20,s),dive)+flown+(2.25-1.08*turn)*stare*bell((s-3.85)/2.69)
      +draw*1.82*bell((s-6)/2.8)-low*.17*bell((s-3.2)/2.8)
      +star*2.22*bell((s-4)/3.1)+sw*.48+1.12*D.gather*bell((s-8.5)/4.3)+loosen*free*2.85
      +turn*1.55*bell((s-4.1)/3.6)+.54*smooth(44,53,s);
    const w=smooth(-1,4,s);
    q.p.set(cx+r*sin(u),-R+r*cos(u),-.73-3.54*smooth(0,6.6,s)+.26*wave*free);
    q.p.x=lerp(nx+d*cos(bearing)*s,q.p.x,w);
    q.p.y=lerp(ny-d*sin(bearing)*s,q.p.y,w);
    if(climb){
      q.p.x=lerp(q.p.x,nx+d*(s-2.3*Math.tanh(s*.22)),climb);
      q.p.y=lerp(q.p.y,ny-4.7*Math.tanh(s*.195)+.81*sin(s*.57)*smooth(2,7,s),climb);
    }
    if(!i)q.p.copy(h.position);
    q.size=max(.0001,smooth(-.04,.09,grow-f*.9)*smooth(0,.21,live-f*.79));
    q.pack=lerp(1,pack,.8);
    q.wide=1+.035*sin(s*.98-t*4.2)+.44*sw;
  }
  for(let i=0;i<N;i++){
    const q=path[i],p=path[max(i-1,0)].p,v=path[min(i+1,N-1)].p;
    basis(q.q,d,p.x-v.x,p.y-v.y,p.z-v.z);
    q.bone.position.copy(q.size<.001&&i?path[i-1].bone.position:q.p);
    q.bone.quaternion.copy(q.q);
    q.bone.scale.set(q.size*q.wide,q.size*q.wide,q.size*q.pack);
  }

  // Measure the spacing after bending. The two neighbouring doors must
  // have room for their tips even where the coil is tightest.
  for(let i=0;i<15;i++){
    const band=D.bands[i];
    band.size=mount(D,band.eye,band.s);
  }
  for(let i=0;i<15;i++){
    const band=D.bands[i],s=band.s,eye=band.eye,door=band.door,ray=band.ray;
    const z=band.size;
    const space=min(i?eye.position.distanceTo(D.bands[i-1].eye.position):4,
                    i<14?eye.position.distanceTo(D.bands[i+1].eye.position):4);
    const watch=change?smooth(.76,.85,k+i*.006)*smooth(.997,.937,k):
      fall?smooth(0,.16,end)*smooth(.35,.17,end-(14-i)*.038):
      (m==='stare'||m==='inhale')&&!(b.shut>0)?smooth(0,.22,D.gaze-(14-i)*(m==='inhale'?.027:.052)):0;
    band.lift=follow(band.lift,watch,dt,watch>band.lift?14:21);
    const show=band.lift, flutter=sin(t*2.95-i*.89);
    door.position.copy(eye.position); door.quaternion.copy(eye.quaternion);
    door.scale.copy(eye.scale);
    ray.position.copy(eye.position); ray.quaternion.copy(eye.quaternion);
    ray.scale.copy(eye.scale);
    door.translateY(z*(.79*show+.055*flutter));
    door.rotateX(.21*show+.035*flutter+.28*D.pull*cos(PI*i/14));
    door.scale.y*=1-.47*show;
    door.scale.z*=min(1.1,max(.62,space/3.15));
    eye.scale.y*=max(.003,show);
    const incline=cos(PI*i/14);
    ray.rotateX(.10*flutter-.40*low-.30*D.run+.45*poised+D.pull*(.33+1.11*incline));
    ray.scale.y*=.66+.34*birth+.32*poised-.20*low-.12*D.run;
    if(change){
      const crack=smooth(.32,.43,k-i*.021);
      ray.scale.y*=.22+.78*crack+.25*bell((k-i*.021-.44)/.04);
      const burst=bell((k-i*.021-.383)/.031);
      door.scale.x*=.70+.30*crack+.32*burst;
      door.translateY(.48*z*burst);
      door.rotateX(.64*burst);
    }
    if(fall){
      const split=smooth(0,.34,end-.7*(1-s/length));
      door.translateY(3*split); door.rotateX(5*split);
      ray.rotateX(1.6*split);
    }
  }
  D.shed.root.visible=change||fall;
  if(change||fall) shed(D,k,live,lap);
  for(let i=0;i<4;i++){
    const f=D.feet[i],ph=t*2.55+i*2.04;
    mount(D,f.leg,f.s);
    const fold=i<2?1:-1;
    const tuck=D.fold;
    f.leg.rotateX(.21*sin(ph)*(1-.67*tuck)+fold*(.19+1.36*tuck+.31*draw)-.45*star);
    f.leg.rotateZ((i%2?-1:1)*(.23+.24*tuck));
    f.leg.scale.multiplyScalar(i>1?1.06:.89);
    f.elbow.rotation.x=.22*sin(ph-.75)-.23*draw+fold*(i%2?-.37:.52)*tuck;
    f.paw.rotation.x=.27*sin(ph-1.5)-.65*star+.46*tuck*fold;
    f.claw.rotation.x=.22*sin(ph-1.95)+.56*draw;
  }
  mount(D,D.tail.root,length);
  D.tail.J.sting.rotation.x=.22*sin(t*2.42)+.13*draw+.12;
  const maw=-.16-.085*stare-.036*low+1.05*draw+.31*star+.46*snap
    +1.39*smooth(.13,.21,k)*(1-smooth(.301,.335,k))+.25*hit+.04*pulse;
  D.jaw=follow(D.jaw,maw,dt,16);
  J.jaw.rotation.x=D.jaw;
  J.arc0.rotation.x=.36*draw+.63*star+.23*D.gather+.19*stare+.36*loosen;
  J.arc1.rotation.x=-.12*draw+.29*star-.46*loosen;
  J.sun.position.set(0,1.76+draw*.81+star*.42+.235*D.gather+.21*stare+.05*breath,-.63-.1*draw+.91*star+.21*D.gather);
  // In a narrow frame raise both forks as one about their common root.
  // The disc stays between them through the forward strike.
  if(tuckCrown>.0001){
    const tilt=(1.27-.20*snap)*tuckCrown;
    J.arc0.rotation.x+=tilt; J.arc1.rotation.x+=tilt;
    const y=J.sun.position.y-J.arc0.position.y,z=J.sun.position.z-J.arc0.position.z;
    J.sun.position.set(0,J.arc0.position.y+y*cos(tilt)-z*sin(tilt),J.arc0.position.z+y*sin(tilt)+z*cos(tilt));
  }
  const fire=smooth(.138,.193,k)*(1-smooth(.305,.343,k));
  if(k<.405){
    const swallow=smooth(.296,.348,k);
    pos.set(0,-2.02+1.42*swallow,2.12+1.26*(1-smooth(.16,.27,k))-1.42*swallow);
    J.sun.position.lerp(pos,1-smooth(.345,.405,k));
  }
  J.sun.scale.setScalar(max(.001,fire*1.93/size+smooth(.369,.438,k)*(1+1.06*draw+.14*star+.052*pulse)));
  if(!fall){
    // Limit the captured sun in world space, including the angular speed
    // of the skull. Express that point back in the moving horn socket.
    pos.copy(J.sun.position).multiplyScalar(size).applyQuaternion(h.quaternion).add(h.position);
    // At the end of the climb the head runs around the far side faster
    // than the sun can follow. Take the chord outside the camera so the
    // disc meets the horns again before they clear the lower horizon.
    if(D.firstDive){
      const chord=smooth(.02,.21,D.age)*(1-smooth(.34,.54,D.age))*smooth(1,1.22,abs(a));
      pos.x=lerp(pos.x,cx+Math.sign(a)*13.2,chord);
      pos.y=lerp(pos.y,-18.4,chord);
    }
    if(!D.sunReady){D.sun.copy(pos); D.sunReady=true;}
    D.sun.lerp(pos,min(1,34.8*dt/max(.001,D.sun.distanceTo(pos))));
    J.sun.position.copy(D.sun).sub(h.position).applyQuaternion(inverse.copy(h.quaternion).invert()).divideScalar(size);
    D.lastSun=J.sun.scale.x*size;
  }else{
    const release=smooth(0,.55,end);
    pos.set(cx+d*4.2*cos(end*4.2),5.1+.63*sin(end*8)+7*smooth(.67,1,end)+4.8*bell((end-.29)/.14),-1.23);
    J.sun.position.lerpVectors(D.sun,pos,release).sub(h.position);
    J.sun.position.applyQuaternion(inverse.copy(h.quaternion).invert()).divideScalar(size);
    J.sun.scale.setScalar(max(.0001,lerp(D.lastSun,1.83,release)*smooth(.04,.31,live)/size));
  }
  J.silkL.rotation.x=.14*sin(4*t)+.93*draw+.92*low-.43*star+.31*D.run;
  J.silkR.rotation.x=.13*sin(4*t+.9)+.77*draw+.83*low-.32*star+.29*D.run;
  const bare=stare*D.open;
  J.ruffAnvil.rotation.x=-bare*.68;
  J.ruffCrown.rotation.x=bare*.86;
  J.ruffCrown.position.z=.24745-.76*bare;
  J.ruffAnvil.scale.z=J.ruffCrown.scale.z=1+.5*bare;
  J.wound.scale.setScalar(max(.001,bare*(1+.035*pulse)));
  J.gullet.scale.setScalar(max(.001,draw*D.open));
  J.eyeL.scale.y=J.eyeR.scale.y=max(.015,D.open);
  for(let i=0;i<D.parts.length;i++){
    const f=D.parts[i];
    f.flash.w=D.flash.w;
    f.reveal.value=f===D.crown?-bare:f===D.head?bare*(1+.32*pulse):0;
    f.hurt.value=D.hurt.value;
    f.behind.value.copy(D.behind.value);
    f.hot.value=fall?-smooth(.31,.74,end):change&&f!==D.shed?max(0,(.72-k)*2.65):0;
  }
}

// A finite number of flakes leave at the moving boundary. After release
// they carry their own momentum, independent of the head and the road curl.
function shed(D,k,live,lap){
  for(let i=0;i<30;i++){
    const o=D.shards[i],s=1+i*1.76,u=s/length;
    const age=live===1?(k-.343-.33*u)*5.2:(1-live-.73*(1-u))*3.4;
    if(age<=0||age>1.12){
      mount(D,o,s); o.userData.start.copy(o.position); o.scale.setScalar(.0001);
      continue;
    }
    const ph=i*2.4, r=(4+2*sin(7*i))*age*(live===1?1.52:1);
    o.userData.start.x+=lap; o.position.copy(o.userData.start);
    o.position.x+=r*cos(ph); o.position.y+=r*sin(ph)+age*(4.8-3.4*age);
    o.rotation.set(4*age,ph+age*4.3,ph+age*3.4);
    o.scale.setScalar(max(.0001,((live===1?.92:.58)+.28*sin(i))*smooth(0,.14,age)*smooth(1.12,.52,age)*smooth(0,.16,live)));
  }
}
