// The Kiln Lion. Aft is -Z in the bind pose. All distances in metres.
import * as T from 'three';
import {M, figure} from './models.js';
import {flat} from './flat.js';
import {S,X,Y} from './kit.js';
const {PI,sin,cos,min,max,abs,exp,sqrt,atan2}=Math;
const N=24, length=8.35*.82, gap=length/(N-1);
const names=['body','head','mane','legs','wings','chest','tail'];
const V=()=>new T.Vector3(), Q=()=>new T.Quaternion(), euler=new T.Euler();
const v=V(), u=V(), q=Q(), rot=Q(), yAxis=V().set(0,1,0);
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const pulse=(t,a,b)=>ease(t/a)*ease((b-t)/(b-a));
// Glass shell bind points from pitches/noon/mounts.js.
const mounts=[
  {x:-0.002767,y:0.780854,z:-1.596171},
  {x:-0.010000,y:1.289752,z:-2.703277},
  {x:-0.009931,y:1.363223,z:-3.803046},
  {x:0.003382,y:1.130584,z:-4.896977},
  {x:-0.010427,y:0.819801,z:-6.412169},
  {x:0.666418,y:0.007468,z:-1.314639},
  {x:1.136971,y:0.006861,z:-4.716065},
  {x:0.680751,y:-0.007006,z:-6.977309},
  {x:0.613847,y:0.001465,z:-9.477734},
  {x:0.046138,y:-1.236800,z:-3.677122},
  {x:0.034269,y:-0.813094,z:-5.823808},
  {x:0.886209,y:0.843242,z:-2.519947},
  {x:0.919107,y:0.013848,z:0.583060},
  {x:0.897053,y:1.326707,z:-0.597566}
];
export const files={};
for(const name of names)files['wyrm-'+name]={url:'orbit/wyrm-'+name+'.glb',kinds:{kiln:'warn'}};
for(let i=0;i<14;i++)files['wyrm-glass'+i]={url:'orbit/glass-shards.glb',nth:i,joints:false};

export function prepare(){
  const m=M['wyrm-body'];
  if(m.wyrmReady)return;
  m.wyrmReady=true;
  m.joints=Array.from({length:N},(_,i)=>({name:'b'+i,parent:null,at:[0,0,-gap*i],world:[0,0,-gap*i]}));
  for(const g of m.solid){
    const {position:p,skinIndex:si,skinWeight:sw,_kj:k}=g.attributes;
    for(let i=0;i<p.count;i++){
      const s=clamp(-p.getZ(i)/gap,0,N-1.00001), j=Math.floor(s);
      si.setXYZW(i,j,j+1,0,0);
      sw.setXYZW(i,1-(s-j),s-j,0,0);
      k.setY(i,0);
    }
  }
  // Fold Blender's geometry-only children into the named pivot above them.
  for(const name of names.slice(1)){
    const part=M['wyrm-'+name], joints=part.joints.filter(j=>!j.name.endsWith('Skin'));
    const map=part.joints.map(j=>joints.findIndex(k=>k.name===(j.name.endsWith('Skin')?j.parent:j.name)));
    for(const g of part.solid){
      const {skinIndex:si,_kj:k}=g.attributes;
      for(let i=0;i<si.count;i++){
        const j=map[si.getX(i)];
        k.setY(i,j); si.setX(i,j);
        if(joints[j].name.startsWith('heart'))k.setX(i,15);
      }
    }
    part.joints=joints;
  }
}

// The loader takes a single emissive colour for glowing ore. The fire itself
// uses painted vertex gradients, with a second light response as it cools.
function furnace(f,D){
  f.sunHeat={value:V()};
  for(const mesh of f.meshes){
    const m=mesh.material, before=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{
      before(s,r);
      s.uniforms.kiln=D.heat;
      s.uniforms.sunHeat=f.sunHeat;
      s.fragmentShader='uniform vec3 kiln, sunHeat;\n'+s.fragmentShader.replace('if (crack > 0.)',`
        if(ki==14){
          vec3 flame=diffuseColor.rgb;
          float wave=.9+.1*sin(vP.y*3.+vP.z*2.+kiln.z*6.);
          gl_FragColor.rgb=mix(vec3(.042,.006,.012)+flame*.064,vec3(flame.r*1.65,flame.g*2.35+.072*pow(flame.r,4.),flame.b*.45)*wave,kiln.x);
          crack=0.;
        }else if(ki==15){
          gl_FragColor.rgb=vec3(3.9,1.62,.24)*kiln.y;
          crack=0.;
        }else if(ki==13){gl_FragColor.rgb*=.09+kiln.x;
          if(diffuseColor.g>.155)gl_FragColor.rgb=vec3(2.35,1.27,.064)*(.35+kiln.x);}

        else gl_FragColor.rgb*=vec3(.76,.67,.73);
        if(sunHeat.x>0.){
          float ore=ki==14||ki==15?.13+.86*smoothstep(.014,.19,diffuseColor.g):.014;
          float throat=max(0.,1.-abs(vP.z+sunHeat.z)*.84);
          gl_FragColor.rgb+=sunHeat.x*(ore*vec3(1.7,1.05,.17)+throat*throat*vec3(4.,1.62,.12));
        }
        gl_FragColor.rgb*=1.-sunHeat.y*vec3(.88,.94,.85);
        if (crack > 0.)`);
    };
    m.customProgramCacheKey=()=> 'kilnLion';
  }
  f.look.U.uInk.value.set('#260c1d');
}
// The same fourteen facets that break free of the glass become rock
// fragments when the furnace dies. Only one set is ever resident.
function basalt(f,D){
  for(const mesh of f.meshes){
    const m=mesh.material,before=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{
      before(s,r);
      s.uniforms.rock=D.breakup;
      s.fragmentShader='uniform float rock;\n'+s.fragmentShader.replace('if (crack > 0.)',`
        if(rock>.01){
          float hot=clamp(dot(gl_FragColor.rgb,vec3(.18,.62,.20)),0.,1.);
          gl_FragColor.rgb=mix(vec3(.032,.009,.023),vec3(.74,.095,.013),hot);
          if(ki==13)gl_FragColor.rgb=vec3(2.,.51,.03);
        }
        if (crack > 0.)`);
    };
    m.customProgramCacheKey=()=> 'kilnStone';
  }
}
export function make(){
  const root=new T.Group(), D={root,flash:{w:0},hurt:{value:0},behind:{value:new T.Vector2(1,0)},
    heat:{value:V()},breakup:{value:0},heartPoint:{x:0,y:0},lookAhead:{x:0},parts:[],shards:[],old:false,time:0,eye:V()};
  // Preserve the full wingspan within the depth reserved by behindRoad.
  root.scale.z=.42; root.position.z=-.94;
  D.bends=new Float32Array(N);
  D.recoil=new Float32Array(5);
  function part(name){
    const key='wyrm-'+name,f=flat(figure(key),M[key].solid);
    root.add(f.root);
    if(!name.startsWith('glass'))furnace(f,D);
    else basalt(f,D);
    D.parts.push(f);
    return f;
  }
  for(const name of names)D[name]=part(name);
  D.J=D.head.J;
  D.line=Array.from({length:N},(_,i)=>D.body.J['b'+i]);
  D.curls=Object.values(D.mane.J).filter(j=>j.name.startsWith('wave'));
  D.hips=[]; D.shoulders=[];
  for(const a of [-1,1]){
    const id=String(-a), w=D.wings.J,c=D.chest.J;
    D.shoulders.push({a,wing:w['wing'+id],elbow:w['elbow'+id],tip:w['tip'+id],
      rays:Array.from({length:4},(_,i)=>w['ray'+i+id]),webs:Array.from({length:4},(_,i)=>w['web'+i+id]),
      chest:c['chest'+id],heart:c['heart'+id],vault:c['vault'+id],keel:c['keel'+id]});
    for(const front of [true,false]){
      const key=(front?'F':'H')+(a>0?'L':'R'),l=D.legs.J;
      D.hips.push({a,front,angle:0,leg:l['leg'+key],shin:l['shin'+key],paw:l['paw'+key],claws:l['claws'+key]});
    }
  }
  D.links=Array.from({length:5},(_,i)=>D.tail.J['tail'+i]);
  for(let i=0;i<14;i++)D.shards.push({o:part('glass'+i).root,at:V(),start:Q(),shed:false});
  D.lit=(camera,renderer,pos,now)=>{
    for(const f of D.parts)if(f.root.visible)f.lit(camera,renderer,D.eye,now,6);
  };
  return D;
}
const channels=['star','fall','cat','flat','dart','cold','roar','dead','birth'];
function blend(D,key,target,k){return D[key]+=k*(target-D[key])}
// Sun Breath. Keep the flight springs running under the pose. Even a hit on
// the first frame releases from that exact point of the stroke.
function breath(D,b){
  const q=b.beam;
  D.breath=0;
  for(let i=0;i<names.length;i++)D.parts[i].sunHeat.value.set(0,0,20);
  if(state==='dead'||q?.kind!=='sweep'||q.t<0||(b.mode!=='beamWarn'&&b.mode!=='beam'))return;
  const B=BEAM.sweep,t=q.t,spent=max(q.out,t-B.load-B.fire),f=t-B.load-spent;
  // Keep the hinge and neck pinned until the last light has left the jaw.
  // The cough still finishes inside the original rest, even on an early hit.
  D.drainTime=q.out ? .16 : 0;
  const hold=D.drainTime||.08;
  D.recovery=max(0,spent-D.drainTime)*B.rest/(B.rest-D.drainTime);
  D.breath=ease(t/.84)*(1-ease((spent-hold)/(B.rest-hold)));
  D.draw=ease(t/(B.load-.25));
  D.exhale=t>=B.load;
  D.stroke=max(0,f);
  D.spent=spent;
  D.kick=pulse(f,.075,.34);
  D.brace=pulse(f,.18,.56);
  D.cough=pulse(D.recovery,.135,.26);
  D.gape=mix(D.exhale?.76:.16+.81*ease((t-.1)/1.1),.47,ease(D.recovery/.22))+.21*D.cough;
  D.swallow=ease((t-.42)/.76)*(1-ease(f/.13));
  D.throat=ease((t-.35)/.48)*(1-ease(f/.13));
  D.beatBack=ease(f/.28);
  const dark=ease(spent/.085)*D.breath,light=(1-ease(spent/.1))*(1-.65*ease(f/B.fire));
  for(let i=0;i<names.length;i++)D.parts[i].sunHeat.value.y=dark;
  D.wings.sunHeat.value.x=ease((t-.14)/.47)*light*(1-.45*ease(f/.2));
  D.chest.sunHeat.value.x=ease((t-.36)/.39)*light;
  D.mane.sunHeat.value.x=ease((t-.69)/.43)*light;
  D.head.sunHeat.value.x=ease((t-.82)/.38)*light*.65;
  D.body.sunHeat.value.set(D.throat*light,dark,2.28-1.98*D.swallow);
  D.heat.value.y=mix(D.heat.value.y,1+2*D.swallow,D.breath);
  D.heat.value.z=mix(D.time,min(t,B.load-.25)+D.stroke,D.breath);
}

export function motion(D,b,dt){
  const m=b.mode,fresh=D.of!==b;
  if(fresh){
    D.of=b;D.time=0; D.shot=D.beat=9;D.jaw=D.lid=0;D.thrown=0;
    for(const key of channels)D[key]=0;
    for(const hip of D.hips)hip.angle=0;
    for(const shard of D.shards){shard.shed=false;shard.at.setScalar(0)}
    D.fold=D.impact=D.gather=D.lead=D.snap=0;
    D.lastPath=D.plan=null;D.resting=false;
    D.yaw=(window.AIM?.(b)||b.face||1)*PI/2;
    D.bends.fill(0);D.recoil.fill(0);D.slope=D.gate=0;D.last='';D.turn=D.yaw;D.entry=0;
  }
  D.time+=dt;D.entry+=dt;D.shot+=dt;D.beat+=dt;
  if(D.last!==m){
    D.entry=0;
    D.resting=D.last==='change';
    if(m==='fallen')D.lastHeight=fresh?Y(b.y):D.eye.y;
    if(m==='starWarn')D.thrown=0;
    if(D.last==='fallWarn'&&m==='idle')D.beat=0;
    if(m!=='idle'&&m!=='fallen'){
      const guided=m==='cold'||m==='come'||m==='cross'||m==='lowWarn'||m==='low';
      D.turn=((guided?b.dirX:window.AIM?.(b))||b.face||1)*PI/2;
    }
  }
  if((m==='starWarn'||D.last==='starWarn')&&b.thrown>D.thrown){D.shot=0;D.thrown=b.thrown}
  const previous=D.last;
  D.last=m;
  const k=1-exp(-dt*9),r=1-exp(-dt*6);
  blend(D,'star',+(m==='starWarn'||D.shot<.28),k);
  blend(D,'fall',+(m==='fallWarn'||D.beat<.12),k);
  blend(D,'gate',+(m==='fallWarn'||D.beat<.43),1-exp(-dt*(m==='fallWarn'?6:3.9)));
  blend(D,'cat',+(m==='lowWarn'),k);
  blend(D,'flat',+(m==='low'),k);
  blend(D,'dart',+(m==='come'||m==='cross'),k);
  blend(D,'cold',+(m==='cold'),r);
  blend(D,'roar',+(m==='roar'||m==='change'&&b.change>.64),k);
  blend(D,'dead',+(m==='fallen'),r);
  blend(D,'birth',+(m==='change'&&(b.change??0)<=.45),fresh?1:r);
  // Start turning on the approach. Long arcs keep the back in motion
  // while the head settles to face the direction of the next stroke.
  if(m==='idle'&&D.beat>.48&&(!D.resting||D.entry>.88)&&(previous!==m||b.way!==D.lastPath)){
    D.lastPath=b.way;
    const goal=b.way?.[b.way.length-1];
    D.turn=(window.AIM?.(goal||b)||b.face)*PI/2;
  }
  if(m==='change'&&b.change>.46&&D.plan!==b){
    D.plan=b;
    const goal=b.way?.[b.way.length-1]||b;
    D.lookAhead.x=goal.x+Math.sign(D.turn)*75;
    D.turn=(window.AIM?.(D.lookAhead)||b.face)*PI/2;
  }
  if(b.beam?.kind==='sweep'&&b.beam.t>=0&&(m==='beamWarn'||m==='beam'))D.turn=b.beam.dir*PI/2;
  const target=(m==='fallWarn'||D.beat<.4)?0:D.turn;
  blend(D,'fold',+(m==='lowWarn'||m==='come'||m==='cross'||m==='low'||m==='change'&&(b.change??0)<.45),fresh?1:1-exp(-dt*5.5));
  blend(D,'gather',+(m==='come'||m==='cross'||m==='low'),1-exp(-dt*5.2));
  // The head leads the turn through front view by 37 degrees.
  blend(D,'lead',m==='idle'&&D.beat>.65?Math.sign(target):0,k);
  const turnRate=target===0?2.08:2.35+.91*abs(D.lead)*ease((1-abs(D.yaw))/.84);
  D.yaw+=clamp((target-D.yaw)*(1-exp(-dt*6)),-dt*turnRate,dt*turnRate);
  // The timer can expire before the end of the approach. Count down
  // the last short length of the path too, then key recovery to thrown.
  let until=9;
  if(m==='starWarn'&&b.t<.15){
    // flyOn coasts into the slow last segment. Estimate its actual
    // arrival to within one simulation step without mutating the path.
    const path=b.way,n=path?.length||0;
    let remaining=0,x=b.x,y=b.y,speed=b.v||60,travel=0,i=0;
    while(i<n&&remaining<.15){
      speed+=clamp(path[i].v-speed,-7.5,7.5);
      travel+=speed/120;remaining+=1/120;
      while(i<n){
        const p=path[i],dist=Math.hypot(p.x-x,p.y-y);
        if(dist>travel)break;
        travel-=dist;x=p.x;y=p.y;i++;
      }
    }
    until=max(remaining,b.t);
  }
  D.snap=max(ease((.15-until)/.15)*D.star,ease((.35-D.shot)/.27)*D.star,D.snap-6*dt);
  D.blow=pulse(D.beat,.31,.89);
  D.live=m==='fallen'?clamp(b.crumble/b.fell):1;
  D.old=m==='change'&&(b.change??0)<.45;
  D.fire=(1-D.cold)*(1-D.birth)*ease((D.live-.52)*2.6);
  D.ignite=ease((D.fire-.42)*1.8);
  blend(D,'impact',+(b.flash>.20),1-exp(-dt*13));
  D.heat.value.set(D.fire,(1+.16*sin(D.time*6)+D.cold*.86)*ease(D.live*4),D.time);
  D.breakup.value=D.dead;
  breath(D,b);
}
function mount(D,o,s,x,y){
  const z=clamp(s/gap,0,N-1.0001),i=z|0,a=D.line[i],b=D.line[i+1];
  o.position.lerpVectors(a.position,b.position,z-i).add(v.set(x,y,0).applyAxisAngle(yAxis,D.yaw));
  o.rotation.set(0,D.yaw,0,'YXZ');
}
export function line(D,b,dt,shake){
  const {star,fall,cat,flat,dart,cold,roar,snap,blow,dead,yaw,time:t}=D;
  const wave=sin(3.2*t),fly=1-clamp(star+fall+cat+flat+cold+roar+dead);
  const track=b.track;
  const sample=track[min(17,track.length-1)];
  const slope=sample?atan2((b.y-sample.y)*S,max(1.5,abs(b.x-sample.x)*S)):0;
  blend(D,'slope',clamp(slope,-.42,.42),1-exp(-dt*5));
  const dip=fly*D.slope, ground=ease((b.y-207)/65);
  const gasp=pulse(1-D.live,.51,.85);
  const tilt=.13+.05*wave+dip*.66-.66*star+.99*snap+.49*fall-.38*blow+(.04-.23*ground)*cat-.31*flat+.04*dart+.32*cold-.57*roar+(.55-1.04*gasp)*dead-.22*D.impact;
  const head=D.head.root;
  const look=yaw+.65*D.lead*ease((PI/2-abs(yaw))/1.19);
  head.rotation.set(tilt,look,0,'YXZ');
  head.scale.setScalar(max(.001,ease(D.live*6)));
  D.eye.set(X(b.x+shake)+sin(yaw)*(1.36*snap-.89*star),Y(b.y)+min(.60,.32*cold+.24*ground+.31*flat+.21*roar)-.34*fall+1.15*star-1.6*snap,-1);
  D.eye.x-=(.51+.30*star)*cos(look);
  D.eye.y-=.53*cat*(1-ground);
  if(b.mode==='fallen'){
    // The rules keep climbing to release the stars. Let the empty
    // carapace heave once as the crest gutters, then drop in frame.
    const height=6.05+1.86*gasp-1.57*ease((.4-D.live)/.4);
    D.eye.y=mix(D.lastHeight,height,ease(D.entry/.285));
    D.eye.x+=sin(yaw)*2.65*pulse(1-D.live,.29,.69);
  }
  if(D.breath){
    const w=D.breath,d=b.beam.dir,fire=D.exhale;
    const foot=sweepAt(b,b.beam.t-D.spent);
    const angle=atan2(standAt(foot)-b.y-12,(foot-b.x)*d-20);
    // Bisect the teeth and plant the hinge on the rule's upper endpoint.
    D.breathAngle=angle;
    const pitch=fire?angle-.17-.5*D.gape:-.39-.68*D.draw;
    head.rotation.set(mix(tilt,pitch+.31*D.cough,w),mix(look,d*PI/2,w),0,'YXZ');
    v.copy(D.J.jaw.position);v.z-=.544;v.applyQuaternion(head.quaternion);
    const forward=fire?1-d*v.x:-.35-1.06*D.draw;
    const up=fire?-.6-v.y:1.26+1.79*D.draw;
    D.eye.x=mix(D.eye.x,X(b.x)+d*(forward-.28*D.cough),w);
    D.eye.y=mix(D.eye.y,Y(b.y)+up-.56*D.cough,w);
  }
  head.position.copy(D.eye).sub(v.set(0,0,.544).applyQuaternion(head.quaternion));
  D.mane.root.position.copy(head.position);
  D.mane.root.rotation.set(0,look,0,'YXZ');
  D.mane.root.scale.copy(head.scale);
  D.mane.root.scale.y*=1-.69*star+.2*snap;
  D.mane.root.scale.z*=1+.34*star;
  if(D.breath){
    D.mane.root.rotation.set(D.breath*(D.exhale?.14-.18*D.kick:-.29*D.draw),mix(look,D.yaw,D.breath),0,'YXZ');
    D.mane.root.scale.y*=1-.19*D.breath;
  }
  // Integrate pitch along the spine. Weight flows back into the direction
  // sampled from the flown line as the performance releases.
  u.copy(head.position);
  const lift=ground*(1-cold);
  // Walk the polyline by arc length. Project each tangent on the current
  // heading, discarding reversed samples on a hairpin.
  let j=0,px=b.x,py=b.y,d=0,trackAngle=D.slope;
  const response=1-exp(-dt*13);
  for(let i=0;i<N;i++){
    const s=i*gap,o=D.line[i],h=ease((s-1.1)/2.3);
    while(j<track.length&&d<s+.55){
      const p=track[j++],dx=(px-p.x)*S,dy=(py-p.y)*S;
      d+=sqrt(dx*dx+dy*dy);
      if(dx*sin(yaw)>.035)trackAngle=clamp(atan2(dy,abs(dx)),-.62,.62);
      px=p.x;py=p.y;
    }
    const follow=mix(trackAngle,D.slope,.46);
    const rest=(-.65+.54*h+.10*sin(t*3-s*.87))*(1-dart)+follow*(.61+.39*dart);
    // Draw the throat down and back, curl it out over the breastbone,
    // then drop the ribcage almost vertically into the haunches.
    const neck=-.38-1.69*ease(s/1.76)+.91*ease((s-1.76)/1.7);
    const rise=neck*star-.30*(1-ease(s/1.7))*snap;
    const arch=(-.75+.17*h)*fall-.21*blow;
    // Pin the chin low. Coil the breast under the high haunches,
    // rounding off at the pelvis so the tail can lash independently.
    const crouch=.08+1.04*ease((s-.74)/3.12)-.94*ease((s-4.12)/2.64);
    const creep=crouch*cat+(.54-.58*h)*flat;
    const stoop=(-.35+.72*h)*cold+(-.84+.54*h)*roar+(-.64+.57*h-.31*(1-D.live))*dead;
    let a=rest*fly+rise+arch+creep+stoop;
    a=mix(a,max(a,.37-.31*h),lift);
    a=D.bends[i]+=clamp((a-D.bends[i])*response,-dt*3.1,dt*3.1);
    if(D.breath){
      const rear=-1.3-.52*D.draw+.94*ease((s-.85)/2.6);
      const thrust=.48-.36*ease(D.stroke/.86)-.55*ease((s-.3)/3.7)
        +.18*pulse(D.stroke-s*.026,.07,.29);
      // The hindquarters are still hanging down when the head strikes.
      const whip=mix(.32-1.36*ease(s/2.5),thrust,ease((D.stroke-.014*s)/.17));
      a=mix(a,(D.exhale?whip:rear)-.18*D.cough,D.breath);
    }
    q.setFromEuler(euler.set(a,yaw,0,'YXZ'));
    const reach=D.breath&&D.exhale ? .32*D.breath*(1-h) : 0;
    if(i)u.add(v.set(0,0,-gap*(1+reach+.11*snap*(1-ease((s-2)/2)))).applyQuaternion(q));
    o.position.copy(u);o.quaternion.copy(q);
    const bulk=(1+.21*star*ease(s/2)*(1-ease((s-4)/2))+.033*wave)*ease((D.live*12-s)*.6);
    let size=bulk;
    if(D.breath){
      const lump=1-ease(abs(s-2.28+1.98*D.swallow)/1.24);
      size=mix(bulk,1+.61*lump*D.throat+.1*D.draw*h-.16*D.cough,D.breath);
    }
    o.scale.set(max(.001,size),max(.001,size),max(.001,ease(D.live*6)));
  }

}
export function face(D,b,dt){
  const {J,time:t,star,snap,fall,roar,dart,flat,cold,dead}=D;
  const open=.11+.06*sin(t*3)+.21*star+.46*snap+.52*roar-.19*dart-.22*flat-.10*D.cat+.035*cold+.22*dead+.12*D.impact+.065*(b.jaw>0);
  J.jaw.rotation.x=blend(D,'jaw',open+.13*abs(D.lead)*cos(D.yaw),1-exp(-dt*20));
  if(D.breath)J.jaw.rotation.x=mix(D.jaw,D.gape,D.breath);
  const blink=b.shut>0&&b.mode!=='change'||b.flash>.18||t%3.1<.09?1:.1*fall+.31*cold;
  let lid=blend(D,'lid',blink,1-exp(-dt*18));
  if(D.breath)lid=mix(lid,D.cough,D.breath);
  J.lidL.rotation.z=-lid*1.52;J.lidR.rotation.z=lid*1.52;
  J.eyeL.scale.y=J.eyeR.scale.y=1-.97*lid;
  for(let i=0;i<D.curls.length;i++){
    const o=D.curls[i],a=t*5-i*1.1;
    const heat=ease(D.fire*1.55-.53*(i%4)/3);
    o.rotation.x=-1.39*star-.85*dart-.81*flat-1.48*(1-heat)+.09*sin(a)+.11*snap;
    o.rotation.z=.09*cos(a*.76);
    const k=(.28+.72*heat)*(1-.42*dart-.31*flat);
    o.scale.set(k,k*(1+.064*sin(a)),k);
    if(D.breath){
      const whip=.49*sin(37*D.recovery-i*.33)*pulse(D.recovery,.16,.38);
      o.rotation.x=mix(o.rotation.x,whip-.56*D.kick+.13*D.draw,D.breath);
      o.rotation.z*=1-D.breath;
      o.scale.y=mix(o.scale.y,1+.18*D.kick-.24*D.cough,D.breath);
    }
  }
}
// Wing fan and both halves of the hinged breast share the same shoulder frame.
export function wings(D,b){
  const {time:t,star,fall,cat,dart,cold,roar,snap,blow,dead,live}=D;
  const fold=D.fold,chill=clamp(cold+dead);
  const loose=1-clamp(fold+star+fall+chill+roar+blow+cat);
  const phase=3.45*t,flap=sin(phase)*loose;
  const gate=D.gate;
  const onRoad=ease((b.y-230)/40);

  b.heart=null;
  for(const arm of D.shoulders){
    const {wing,elbow,tip,a,chest,vault,keel,heart}=arm;
    const side=a*sin(-D.yaw);
    mount(D,wing,3.36,.64*a,.57);
    const scale=max(.001,ease((live-.26)*2.6));
    wing.scale.setScalar(scale*(1-.38*fold-.16*dart+.13*cat-.12*chill));
    const sweep=-.27+.14*side-1.24*star+.11*snap-.12*roar-.74*fold+.57*cat-.66*chill;
    const bank=.09+.57*flap+.22*star+.45*fold-.54*chill;
    // Turn the whole saddle towards the viewer for the rain gate. The
    // fingers counter-rotate at the wrist as the two long bones close.
    wing.rotation.set(mix(sweep,-.11,gate),D.yaw*(1-gate),a*mix(bank,-.10-1.20*blow,gate),'YXZ');
    elbow.rotation.set(-.35*fold-.18*chill+.11*flap,0,a*(.22*fold+.11*star-.16*gate));
    const w=D.breath;
    if(w){
      const pitch=mix(-.23+.36*D.draw,-.41+.7*D.brace,D.beatBack);
      const spread=mix(-.35-.32*D.draw,.29-.98*D.brace,D.beatBack);
      wing.rotation.set(mix(wing.rotation.x,pitch,w),mix(wing.rotation.y,D.yaw*mix(.09,.74,D.beatBack),w),
        mix(wing.rotation.z,a*(spread+.12*side),w),'YXZ');
      elbow.rotation.set(elbow.rotation.x*(1-w),0,mix(elbow.rotation.z,a*.16,w));
    }
    q.copy(wing.quaternion).multiply(elbow.quaternion).invert();
    rot.setFromEuler(euler.set(
      mix(-.1+.08*star+.17*snap-.21*roar+.29*flap-.41*chill-.04*fold+.76*cat,-.34-.69*blow,gate),
      mix(D.yaw,-a*.96,gate),a*(.21*flap-.20*gate),'YXZ'));
    if(w){
      const pitch=mix(.04+.12*D.draw,.03-.54*D.brace,D.beatBack);
      rot.setFromEuler(euler.set(mix(euler.x,pitch,w),mix(euler.y,mix(-a*1.14,D.yaw,D.beatBack),w),
        mix(euler.z,a*(.19-.5*D.brace),w),'YXZ'));
    }
    tip.quaternion.multiplyQuaternions(q,rot);
    for(let i=0;i<4;i++){
      const ray=arm.rays[i], web=arm.webs[i];
      ray.rotation.x=.075*loose*sin(phase-.4-i*.19)+(.18*i-.27)*fold+.05*star-.18*chill;
      ray.scale.set(1-.85*fold,1-.64*fold,1-.29*chill-.22*cat);
      web.scale.setScalar(.24+.76*ease(D.ignite*1.4-i*.13));
      web.rotation.x=.036*sin(6*t-i)-.36*chill;
      if(w){
        ray.rotation.x=mix(ray.rotation.x,.065*(i-1.5)-.31*D.kick,w);
        web.rotation.x*=1-w;
      }
    }
    mount(D,chest,2.4,.86*a,-.18-.27*star);
    chest.translateZ(cold*.68);
    if(b.mode==='change'){
      const change=b.change??0;
      const merge=ease((change-.43)/.105);
      glassAt(b,4.1,u);
      u.z=2.65;
      chest.position.lerp(u,1-merge);
    }
    chest.position.y=mix(chest.position.y,Y(270),cold*onRoad);
    chest.scale.setScalar(max(.001,(1+.16*star+.06*roar)*ease((live-.12)*4)));
    const gape=.06+.07*sin(t*3)+.28*star+.88*cold+.21*roar-.16*snap;
    vault.rotation.x=-gape;keel.rotation.x=gape-.48*cold;
    heart.scale.setScalar(1+.1*sin(t*6)+cold*(.64+.11*sin(t*12))+.17*star-.14*snap);
    if(w){
      vault.rotation.x=mix(vault.rotation.x,-.33*D.swallow,w);
      keel.rotation.x=mix(keel.rotation.x,.33*D.swallow,w);
      heart.scale.setScalar(mix(heart.scale.x,1+.38*D.swallow-.29*D.cough,w));
    }
    if(a*D.turn>0)heart.scale.multiplyScalar(1-.99*cold);
    if(b.mode==='cold'&&a*D.turn<0){
      v.copy(heart.position).multiply(chest.scale).applyQuaternion(chest.quaternion).add(chest.position);
      b.heart=D.heartPoint;
      b.heart.x=v.x/S; b.heart.y=312-v.y/S;
    }
  }
}
// Flex the elbow back on itself to bring the wrists under the ribs.
export function paws(D,dt){
  const {time:t,star,fall,cat,cold,roar,dead,live}=D;
  const fast=D.gather,hang=cold+dead;
  for(const h of D.hips){
    const {front,a,leg,shin,paw,claws}=h;
    const side=-a*sin(D.yaw),stride=.15*sin(t*3+a*1.3+(front?0:PI));
    mount(D,leg,front?3.76:5.84,(front?.77:.39)*a,0);
    let angle=front?-.03-.35*side:.38+.34*side;
    angle+=stride+(front?(.73-.04*side-.7*stride)*cat-.34*roar:.34*cat)+.14*fall;
    angle=mix(angle,front?-1.01-.34*side+.31*D.snap:-.02+.46*side,star);
    angle=mix(angle,.065-.31*side,hang);
    angle=mix(angle,front?1.54-.09*side:1.26-.36*side,fast);
    angle=h.angle+=clamp((angle-h.angle)*(1-exp(-dt*22)),-dt*4.25,dt*4.25);
    if(D.breath){
      const swing=mix(front?-1.27:-.12,front?.5+.54*D.kick:1.04+.62*D.brace,ease(D.stroke/.16));
      angle=mix(angle,swing-.25*side-.31*D.cough,D.breath);
    }
    leg.rotateX(angle);
    shin.rotation.x=front?-.12-.34*star-.38*cat+(-1.07-.29*side)*fast:.15*stride-.19*fast;
    paw.rotation.x=front?.29*cat-.72*fast-.15*stride+.58*star:.27*fast-.18*side;
    claws.rotation.x=-.81*cat-.47*roar-.19*fall+.22*hang-(front?.71:.09)*fast+.48*star;
    if(D.breath){
      shin.rotation.x=mix(shin.rotation.x,front?-.31:.12,D.breath);
      paw.rotation.x=mix(paw.rotation.x,front?.66:-.3,D.breath);
      claws.rotation.x=mix(claws.rotation.x,front?.38:-.19,D.breath);
    }
    const clearance=clamp((leg.position.y-.28)/(front?4.1:3.34),.28,1);
    const k=max(.001,ease((live-(front?.23:.43))*3.6)*mix(clearance,front?.79:.91,fast));
    leg.scale.setScalar(k);
  }
}
export function lash(D,dt){
  const {time:t,cat,dart,flat,live,star,cold}=D;
  const tail=D.links[0];
  const end=D.line[N-1];
  tail.position.copy(end.position);tail.rotation.set(0,D.yaw,0,'YXZ');
  const wag=1-.89*dart-.82*flat;
  for(let i=0;i<5;i++){
    const o=D.links[i],a=t*3.5-i*.84;
    const swim=(.16*sin(a)+.045+.218*cat*sin(t*5-i*.76)-.09*cold)*wag
      +(i===0?D.bends[N-1]*.82-.24*cat:0);
    const drape=clamp((end.position.y-.83)/1.44);
    const desired=mix(swim,i===0?-.69*drape+.16*D.snap:(.10+.12*drape+.034*sin(a)),star);
    const turn=D.recoil[i]+=clamp((desired-D.recoil[i])*(1-exp(-dt*8)),-2.5*dt,2.5*dt);
    if(D.breath){
      if(i)o.rotation.set(0,0,0);
      const wave=pulse(D.stroke-.14-i*.046,.12,.43);
      const curve=mix(i===0?-.65:.41,(i===0?-.44:.2)+(i<2?.53:-.47)*wave,ease((D.stroke-.09-i*.023)/.21));
      o.rotateX(mix(turn+(i===0?.145*D.snap:0),curve,D.breath));
      if(i)o.rotation.y=.13*wag*cos(a)*(1-D.breath);
    }else if(i===0)o.rotateX(turn+.145*D.snap);
    else o.rotation.set(turn,.13*wag*cos(a),0);
    o.scale.setScalar(max(.001,ease((live-.54-.076*i)*6)));
  }
  D.tail.J.whip.rotation.x=.21*wag*sin(t*5)-.39*star;
  if(D.breath)D.tail.J.whip.rotation.x=mix(D.tail.J.whip.rotation.x,.33-.73*D.kick,D.breath);
  D.tail.J.torch.scale.setScalar(.15+.85*ease((D.ignite-.39)*1.65));
}
// Position in the straightened glass skin, measured from its neck.
function glassAt(b,s,out){
  let x=b.x,y=b.y,z=-1,run=0;
  for(let i=0;i<b.track.length;i++){
    const p=b.track[i],dx=x-p.x,dy=y-p.y,d=sqrt(dx*dx+dy*dy)*S;
    if(run+d>=s){
      const k=(s-run)/max(.001,d);
      return out.set(X(x-dx*k),Y(y-dy*k),mix(z,p.z??-1,k));
    }
    run+=d;x=p.x;y=p.y;z=p.z??-1;
  }
  return out.set(X(x),Y(y),z);
}
function burst(D,b){
  if(b.mode==='fallen'){
    for(let i=0;i<14;i++){
      const piece=D.shards[i],{o,at,start}=piece;
      const t=D.entry-.06-.089*i;
      if(t<0||t>1.9){
        piece.shed=false;o.visible=false;o.scale.setScalar(.001);
        continue;
      }
      if(!piece.shed){
        piece.shed=true;
        const j=D.line[22-(i*8%21)];
        at.copy(j.position);start.copy(j.quaternion);
      }
      const f=2.4*i;
      o.position.copy(at).add(v.set((.6+6*sin(f))*t,(3*cos(f)-8.6*t)*t,1.3*sin(3*f)*t));
      o.quaternion.copy(start);o.rotateX(5*t);o.rotateY((i%5-2)*3*t);
      const k=ease(t*7)*ease((1.9-t)*2.2)*ease(o.position.y*.86);
      o.visible=k>.002;
      o.scale.setScalar(max(.001,k*.72));
    }
    return;
  }
  const age=b.mode==='change'?((b.change??0)-.45)*3.4:10;
  for(let i=0;i<14;i++){
    const {o,at,start}=D.shards[i],p=mounts[i];
    D.shards[i].shed=false;
    o.visible=age<1.6&&age>-.12;
    if(!o.visible){o.scale.setScalar(.001);continue}
    if(age<0||!at.x){
      glassAt(b,1.7-p.z,at);
      o.rotation.set(0,D.yaw,0,'YXZ');
      o.position.copy(at).add(v.set(p.x,p.y,0).applyQuaternion(o.quaternion));
      o.rotateY(PI/2);at.copy(o.position);start.copy(o.quaternion);
    }
    const a=max(0,age),f=i*2.4;
    o.position.copy(at).add(v.set(9*sin(f)*a,(5+8*cos(f)-13*a)*a,-1.7*a));
    o.quaternion.copy(start);o.rotateX(5*a);o.rotateY((i%5-2)*3*a);
    o.scale.setScalar(max(.001,ease(1+age*9)*ease((1.6-age)*2)*ease(o.position.y*.86)));
  }
}
export function pose(D,b,now,dt,shake=0){
  dt=clamp(dt,0,.1);
  motion(D,b,dt);
  const heading=D.yaw;
  if(D.breath)D.yaw=mix(heading,D.turn,D.breath);
  line(D,b,dt,shake);
  face(D,b,dt);wings(D,b);paws(D,dt);lash(D,dt);D.yaw=heading;burst(D,b);
  for(let i=0;i<D.parts.length;i++){
    const f=D.parts[i];
    if(i<names.length)f.root.visible=!D.old&&D.live>0;
    f.flash.w=D.flash.w;
    f.hurt.value=max(D.hurt.value,D.dead*(i<names.length?1.65:.53));
    f.fade.value=ease((D.dead-.52)*2)*ease((.63-D.live)*1.62);
    f.behind.value.copy(D.behind.value);
  }
  if(D.old){
    D.chest.root.visible=true;
    for(const arm of D.shoulders){
      arm.chest.scale.setScalar(.001+ease((b.change??0)/.45)*.98);
      arm.heart.scale.setScalar(1.78);
    }
  }
}
