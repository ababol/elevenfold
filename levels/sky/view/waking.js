// The sleeper and the hills breathe together until the Eye finds his brow.
import * as T from 'three';
import {KING_SCALE} from './zeus-rig.js';
import {X,Y,lerp,smooth,rnd} from './kit.js';
const {sin,cos,min,max}=Math;
const pulse=(t,a,b,c)=>smooth(a,b,t)*smooth(c,b,t);

// During the roar the shared beam camera skips the level's ordinary view hook.
// Keep the tower and both eyes in the shot, then let go during the first idle.
function framing({camera,focus}){
  let wall,held=0,release=0;
  return (b,dt,fresh)=>{
    if(fresh||wall===undefined){held=release=0;wall=orb.x;}
    if(b.phase!==1||state!=='play'||guide||trip)return;
    const up=b.woke??-1, rising=b.mode==='roar'&&up>=0;
    let weight=0;
    if(b.mode==='roam'&&orb.on==='boss'){
      wall=orb.x;
      held=weight=orb.mode==='charge'?smooth(0,1.1,orb.t):1;
      release=0;
    }else if(b.mode==='roam'&&held){
      // A lost wall moves the Eye. Ease out from the old wall instead.
      release+=dt;
      weight=held*smooth(.75,0,release);
    }else if(rising){
      weight=1;
      held=0;
    }else if(b.mode==='idle'&&up>=0&&up<4){
      weight=smooth(0,1,b.t/b.long);
    }
    if(!weight)return;
    const left=X(min(wall,p.x))-2.6, right=max(X(b.x)+6.6*KING_SCALE,X(p.x)+2.5);
    const lens=Math.tan(camera.fov*Math.PI/360);
    const stand=rising?smooth(.14,.66,up/b.long):+(b.mode==='idle');
    const crest=rising?pulse(up/b.long,.24,.68,1):0;
    const dist=max(32+8*stand+6*crest,(right-left)/2/(lens*camera.aspect));
    const cx=(right+left)/2, cy=6.85+2.18*stand+2.59*crest;
    const v=camera.position;
    v.x=lerp(v.x,cx,weight);
    v.y=lerp(v.y,cy+1.4,weight);
    v.z=lerp(v.z,dist,weight);
    focus.set(lerp(focus.x,cx,weight),lerp(focus.y,cy,weight),0);
    camera.lookAt(focus);
  };
}

// A wrist can leave the cloud before either shoulder does.
function arm(body,side){
  const {j,apply}=body, palm=j['palm'+side], fore=j['elbow'+side], upper=j['upper'+side];
  const fingers=Object.values(j).filter(q=>q.parentBone===palm);
  const v=new T.Vector3(),dir=new T.Vector3(),axis=new T.Vector3(0,1,0),q=new T.Quaternion(),m=new T.Matrix4();
  const elbow=new T.Vector3(),shoulder=new T.Vector3(),rest=new T.Object3D();
  function link(b,end,from,to){
    dir.subVectors(end.bind,b.bind);
    const length=dir.length();
    b.matrix.makeRotationFromQuaternion(q.setFromUnitVectors(dir.normalize(),axis));
    dir.subVectors(to,from);
    b.matrix.premultiply(m.makeScale(.96,dir.length()/length,.96));
    b.matrix.premultiply(m.makeRotationFromQuaternion(q.setFromUnitVectors(axis,dir.normalize()))).setPosition(from);
  }
  return (k,x,y,z,rx,rz,lift)=>{
    if(!k&&!lift)return;
    palm.position.lerp(v.set(x,y,z),k);
    rest.rotation.set(rx,0,rz,'ZXY');
    if(side==='R')rest.rotateZ(2.58);
    palm.quaternion.slerp(rest.quaternion,k);
    if(side==='R')palm.position.y-=2.96*sin(Math.PI*k);
    apply(palm);
    for(let i=0;i<fingers.length;i++){
      const d=fingers[i];
      if(side==='R'&&d!==j.wristR&&d!==j.thumbR)d.rotation.x-=.32*k;
      apply(d);
    }
    shoulder.setFromMatrixPosition(j['shoulder'+side].matrix);
    elbow.setFromMatrixPosition(fore.matrix).lerp(side==='L'?v.set(-8,-.65,-4):v.set(7.85,-1.92,-4.21),k);
    elbow.y+=.57*lift;
    link(upper,fore,shoulder,elbow);
    link(fore,palm,elbow,palm.position);
  };
}

export function waking(pose,body,cloud,root,o){
  const {j,apply}=body, head=j.neck, face=Object.values(j).filter(q=>q.parentBone===head);
  const left=arm(body,'L'),right=arm(body,'R'), target=new T.Vector3();
  const light=lightning(root,o.camera), frame=framing(o);
  // Both eyebrows are carved into the head. Press the inner ends down
  // and lift one brow on the held breath, before the rig is warmed.
  const brow=body.u.brow={value:new T.Vector3()};
  const skin=root.children.find(m=>m.material?.uniforms===body.u)?.material;
  if(skin)skin.vertexShader='uniform vec3 brow;\n'+skin.vertexShader.replace('float cheek=',`
        float arch=front*smoothstep(.35,.52,point.y)*(1.-smoothstep(.95,1.22,point.y));
        point.y+=arch*(brow.x*(.45*smoothstep(.24,1.52,x)-.34)
                         +brow.y*smoothstep(.04,.44,point.x)*.26);
        float whisker=front*smoothstep(1.86,2.1,point.z)*(1.-smoothstep(.15,.55,abs(point.y+.85)));
        point.y+=whisker*brow.z*(.21-.25*x);
        float cheek=`).replace('float depth=point.y',`
        point.y-=brow.z*.37*point.x*point.x;
        float depth=point.y`).replace('vC+=laugh*tongue',`
        vC*=1.-.78*brow.z;
        vC+=laugh*tongue`);
  const chest=Object.values(j).filter(q=>q.parentBone===j.torso);
  let peak=0, last, u=-1, exhale=0, s;
  const finish=cloud.finish;
  let swell=0,snore=0,scatter=0,at=0;
  cloud.finish=()=>{
    if(swell){
      for(let i=-5;i<=4;i++){
        const w=6.9+.9*cos(31*i);
        cloud.put(i*2.7,.21+.52*snore+.32*sin(6.7*i),-1.6+.14*sin(i*3.79),w,4.9*swell,.21*cos(i*4.8));
      }
      cloud.put(6.44,.35,-.67,6.6,3.98*swell,-.12);
      cloud.put(1.34,.04,-.52,4.27,2.94*swell,.14);
      cloud.put(-2.87,.67+.26*snore,-.74,4.8,3.54*swell,-.13);
      cloud.put(.99,1.38+.34*snore,-.53,2.33*swell,1.95*swell,.39);
      cloud.put(4.26,.51+.16*snore,-.44,2.72*swell,2.47*swell,-.21);
    }
    if(exhale){
      for(let i=0;i<4;i++){
        const w=(2.84-.35*i)*exhale;
        cloud.put(s.lip.x-(2.1+i)*exhale,s.lip.y-.94+.36*sin(i*3.8),-.34,w,w*.64,-.29);
      }
    }
    if(scatter){
      for(let i=0;i<9;i++){
        const a=i*2.4,r=1+at*(4+i*.52),w=scatter*(1.9+.65*cos(i));
        cloud.put(s.lip.x+r*cos(a),s.lip.y-.65+r*sin(a)+at,-.25,w,w*.67,a+at);
      }
    }
    if(u>.3&&u<1){
      for(let i=-1;i<=1;i+=2){
        for(let n=0;n<9;n++){
          const f=(u-.3-n*.027)/.46;
          if(f<=0||f>=1)continue;
          const w=(4.84+.81*sin(n*14))*sin(Math.PI*f);
          cloud.put(i*(4.56+4.4*f+.98*sin(n*3.4)),.43+(4.5+2.6*pulse(u,.34,.69,.97))*(1-f*f)+.6*cos(n*4),-2.23+.14*n,w,w*(.93+.9*f),-i*f);
        }
        for(let n=0;n<6;n++){
          const f=(u-.6-n*.022)/.24;
          if(f<=0||f>=1)continue;
          const w=sin(Math.PI*f);
          cloud.put(i*(4+n*1.93+2*f),.46+(1.76+.74*sin(n*2))*w,-.86,w*5.6,3.8*w,i*.34);
        }
      }
    }
    finish();
  };
  return (b,t,dt,fresh,quiet,rise)=>{
    frame(b,dt,fresh);
    s=pose(b,t,dt,fresh,quiet,rise);
    brow.value.set(0,0,0);
    swell=scatter=exhale=0;
    u=-1;
    if(b.mode!=='roam'&&!(b.mode==='roar'&&b.phase===1)){
      light.hide();
      return s;
    }
    const lit=b.lit||0, up=b.woke??-1;
    u=up/(b.long||1);
    const k=1-smooth(.31,.78,u), snap=pulse(up,0,.074,.21);
    const heave=pulse(u,.34,.69,.97), turn=smooth(.19,.62,up);
    // Hold the last impact on a broken beam. Rewinding lit would replay every knock.
    if(fresh||last!==b||orb.on==='boss'||!lit||up>=0)peak=lit;
    last=b;
    // Scale around the contact supplied by the Eye, keeping both knocks
    // on the chin and the last two on the bridge of the nose.
    const contact=LEVEL.wakeAt(), anchor=(1-1/KING_SCALE)*k;
    const fade=max(0,peak-lit)*4, h=LEVEL.sleeper(t,max(lit,peak),fade);
    s.time-=k*h.hush*((lit-EYE.knocks[2])*EYE.wake+max(0,up));
    swell=k*(1-h.hush*.34);
    snore=h.breath;
    exhale=smooth(.82,-.82,h.breath)*(1-h.hush)*k;
    const wind=exhale*.43;
    j.beardL.rotation.z-=wind;
    j.beardR.rotation.z-=wind*.51;
    at=(peak-EYE.knocks[0])*EYE.wake;
    scatter=smooth(0,.072,at)*smooth(.75,.16,at)*smooth(.28,0,fade);
    const sw=(peak-EYE.knocks[1])*EYE.wake;
    const wave=h.swat, sweep=smooth(.15,.43,sw)*smooth(.94,.48,sw);
    const lift=2.27*heave;
    if(lift){
      j.torso.position.y+=lift;
      apply(j.torso);
      for(let i=0;i<chest.length;i++)apply(chest[i]);
    }
    const hover=h.hush*smooth(.28,.11,u);
    left(max(1-(1-wave)**1.41,.79*hover),-6.8+2.42*sweep,3.8+1.42*sweep,-2.16,-1.69,-.38+1.29*sweep,lift);
    j.laugh.position.x-=.33*wave;
    j.laugh.scale.x+=.7*wave;
    j.laugh.scale.y+=.94*wave;
    j.laugh.scale.x+=.41*k*max(0,h.breath-h.twitch);
    j.laugh.scale.y+=.59*k*max(0,h.breath-h.twitch);
    const scowl=smooth(.57,.98,up)*smooth(.98,.75,u);
    brow.value.set(.82*wave+1.23*scowl,h.hush*smooth(.28,.11,up),heave);
    body.u.laugh.value+=.68*max(0,h.twitch)+.55*wave;
    head.position.lerp(target.set(h.x-.55*turn,h.y-.52*snap+.39*turn,-5.51+.65*turn),k);
    head.position.x-=anchor*X(contact.x-b.x);
    head.position.y+=3.77*heave-anchor*Y(contact.y);
    head.position.z-=anchor*(contact.z-.48);
    head.position.x-=.62*heave;
    head.rotation.set(lerp(head.rotation.x,h.pitch+.16*snap-.13*turn,k)+.09*heave,lerp(head.rotation.y,h.yaw-.25*turn,k)-.16*heave,lerp(head.rotation.z,h.roll+.2*turn,k)+.27*heave,'YXZ');
    head.scale.setScalar(lerp(head.scale.x,h.size,k));
    apply(head);
    if(up>=0){
      const look=smooth(.98,.73,u);
      for(let i=0;i<2;i++){
        const eye=i?j.eyeR:j.eyeL, iris=i?j.irisR:j.irisL,lid=i?j.lidR:j.lidL;
        const start=i ? .17:.54;
        const open=smooth(start,start+.078,up), wide=open*(1.38-.71*scowl+.51*pulse(up,start,start+.11,start+.53));
        eye.scale.set(lerp(eye.scale.x,1.22*open,look),lerp(eye.scale.y,max(.001,wide),look),lerp(eye.scale.z,open,look));
        iris.scale.copy(eye.scale);
        iris.position.x=lerp(iris.position.x,(i ? .84:-.84)-.19*smooth(.25,.49,up),look);
        iris.position.y=lerp(iris.position.y,.13-.064*scowl,look);
        lid.scale.setScalar(lerp(lid.scale.x,1-open,look));
      }
      j.beardL.rotation.z-=.64*heave;
      j.beardR.rotation.z+=.64*heave;
      j.laugh.position.z+=.115*heave;
      j.laugh.position.y-=.22*heave;
      j.laugh.scale.x+=.99*heave;
      // The bind mesh is only 0.2 m tall. Reach from the moustache to the dropped jaw.
      j.laugh.scale.y+=7.16*heave;
      j.jaw.position.y-=1.07*heave;
      j.jaw.rotation.x+=.31*heave;
    }
    for(let i=0;i<face.length;i++)apply(face[i]);
    s.lip.set(0,-1.23,2.3).applyMatrix4(head.matrix);
    right(1-smooth(.17,.61,u),2.41+.41*wave,1.14+.32*h.breath+.41*wave,-1.87,-1.81,1.66,lift);
    light(max(peak,lit),up,u,fade,head.matrix,quiet);
    return s;
  };
}
// One batch for the ember in the beard, the blue glance and the branching discharge.
function lightning(root,camera){
  const stamp=new T.Object3D(), tint=new T.Color(), v=new T.Vector3();
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,premultipliedAlpha:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      varying vec3 light;
      void main(){
        p=uv*2.-1.;
        light=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec3 light;
      void main(){
        float d=dot(p,p)*light.z+p.y*p.y*(1.-light.z);
        vec3 hue=mix(vec3(.07,.52,1.),vec3(1.,.34,.04),light.y);
        float line=1.-light.z;
        float ink=line*min(light.x,1.)*.84*exp(-9.*d);
        vec3 c=hue*exp(-5.*d)*(1.-.81*line)+vec3(2.4)*exp(-56.*d)*line;
        gl_FragColor=vec4(c*light.x+ink*vec3(.02,.14,.53),ink);
      }`
  }),112);
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  mesh.setColorAt(0,tint);
  root.add(mesh);
  function put(x,y,z,w,h,angle,power,warm,soft=1){
    if(power<.005)return;
    stamp.position.set(x,y,z);
    stamp.scale.set(w,h,1);
    stamp.rotation.z=angle;
    stamp.updateMatrix();
    mesh.setMatrixAt(mesh.count,stamp.matrix);
    mesh.setColorAt(mesh.count++,tint.setRGB(power,warm,soft));
  }
  // Offset each discharge so the face never strobes as a whole. A path
  // lasts 78 ms, then the next one starts in a different fold or skips a beat.
  function fork(x,y,z,dx,dy,power,warm,seed,clock,behind=false){
    if(power<.01)return;
    const time=clock/.078+rnd(seed)*.91, path=Math.floor(time), age=time-path;
    if(rnd(path,seed)<.24)return;
    const id=path*23+seed;
    const reach=.65+.5*rnd(id,4), skew=.46*(rnd(id,1)-.5);
    const vx=(dx+skew*dy)*reach, vy=(dy-skew*dx)*reach;
    power*=1-.66*smooth(.42,1,age);
    let a=x,b=y;
    for(let i=1;i<=8;i++){
      const bend=i<8 ? .23*(rnd(id,i+10)-.5):0;
      const f=i<8?(i+.64*(rnd(id,i+20)-.5))/8:1;
      const u=x+f*vx+vy*bend,r=y+f*vy-vx*bend;
      const depth=behind?z-2.56*sin(f*Math.PI):z;
      put((a+u)*.5,(b+r)*.5,depth,Math.hypot(u-a,r-b)+.033,.93-.084*i,
        Math.atan2(r-b,u-a),power*(1-.072*i),warm,0);
      a=u;b=r;
    }
  }
  function show(lit,up,u,fade,face,quiet){
    mesh.count=0;
    const gain=quiet ? .38:1, age=(lit-EYE.knocks[1])*EYE.wake;
    const glow=smooth(0,.15,age)*smooth(1.24,.6,age)*smooth(.44,0,fade);
    if(glow){
      v.set(-.31,-1.48,2.95).applyMatrix4(face);
      put(v.x,v.y,v.z,8,6,0,glow*.92*gain,1);
      for(let i=-1;i<=1;i+=2){
        const f=smooth(.03,.61,age);
        fork(v.x+i*f*2,v.y+f,.05,i*3.4*f,4.4*f,glow*gain,1,i+5,age);
      }
    }

    if(up>=0){
      const surge=pulse(u,.5,.72,.95), current=gain*pulse(u,.25,.5,.98);
      for(let i=-1;i<=1;i+=2){
        const open=i>0 ? .17:.54;
        const spark=pulse(up,open,open+.09,open+.63)*gain;
        v.set(i*.84-.23,.16,2.04).applyMatrix4(face);
        // Lift the spark in front of the curls along the camera ray.
        const fz=(.64-v.z)/(camera.position.z/KING_SCALE-v.z);
        v.x+=((camera.position.x-root.position.x)/KING_SCALE-v.x)*fz;
        v.y+=(camera.position.y/KING_SCALE-v.y)*fz;
        v.z=.64;
        put(v.x,v.y,v.z,3.6,2.52,0,spark*.81+current*.34,0);
        fork(v.x+i*1.3,v.y+.1,v.z,i*2.85,1.81+.52*sin(12*u),current*1.72,0,i+18,up,i<0);
        fork(v.x+i*1.37,v.y-1.35,v.z,i*2.4,-3.26,current*1.37,.19,i+27,up,i>0);
        put(v.x,v.y,v.z,4.8,.24,-.15,2.1*spark+.55*current,0);
        put(v.x,v.y,v.z,.26,2.91,-.15,spark+.39*current,0);
        const f=smooth(open,open+.16,up);
        fork(v.x,v.y,v.z,i*5.7*f,2.4*f,2.31*spark,0,7+i,up);
        fork(v.x+i*2.85*f,v.y+1.2*f,v.z,i*.51*f,2.44*f,1.8*spark,0,12+i,up);
        const x=i*(6+5*smooth(.58,.93,u));
        put(x,1,.21,10,3.2,0,.64*surge*gain,.29);
        fork(x,1,.21,i*2.2,4.8,surge*gain,0,i+33,up);
      }
    }
    mesh.visible=mesh.count>0;
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  show.hide=()=>{mesh.visible=false;};
  return show;
}
