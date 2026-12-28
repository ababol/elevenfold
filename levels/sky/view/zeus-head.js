// The king's fists, the walkable arm and the open palm over the crown.
import {extension,summit,ready} from './zeus-pose.js';
import * as T from 'three';
import {kingX as X,KING_PX as S} from './zeus-rig.js';
import {ball,turned,lerp,smooth} from './kit.js';
const {sin,cos,atan2}=Math;
const skin=0xbc684e, gold=0xda9031, bronze=0x9d5425, deltoid=0xbb684e;
function paint(wool){
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{wool:{value:wool}},
    vertexShader:`
    varying vec3 tint,N,local;varying vec2 st;
    void main(){
      mat3 m=mat3(instanceMatrix);
      N=transpose(inverse(m))*normal;
      tint=instanceColor;local=position;st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform sampler2D wool;
    varying vec3 tint,N,local;varying vec2 st;
    void main(){
      vec3 n=normalize(N), l=normalize(vec3(-.38,.96,.29));
      float key=smoothstep(-.64,1.,dot(n,l)),rim=pow(1.-abs(n.z),3.);
      vec3 c=tint*mix(vec3(.33,.31,.68),vec3(1.64,1.56,1.32),key);
      c+=vec3(.04,.023,.052)+rim*vec3(.33,.19,.09)*key;
      if(tint.r>.4&&tint.b>.062&&tint.b<.11){
        // Skin uses the same warm key and reflected lilac as his face.
        vec4 grain=texture2D(wool,local.xy*.38+local.z*.042);
        float warm=smoothstep(-.55,1.,dot(n,normalize(vec3(-.57,.96,.46)))+.073*(grain.b-.5));
        c=mix(vec3(.145,.039,.079),vec3(.776,.249,.129),warm);
        c+=vec3(.37,.16,.075)*rim*warm+.041*pow(max(0.,dot(n,normalize(vec3(-.42,.58,1.)))),14.);
        float x=min(st.y,1.-st.y);
        float y=abs(st.x-.5)+.5+.018*sin(19.*x);
        float vein=min(abs(y-.916),abs(y-.916+.41*(x-.26))+.08*step(x,.26));
        float a=smoothstep(.04,.18,x)*(1.-smoothstep(.31,.44,x));
        c+=a*exp(-vein*124.)*vec3(-.119,-.012,.021);
        c+=a*exp(-abs(vein-.011)*134.)*vec3(.077,.031,.019);
        if(tint.r<.5){
          float key=.18+.73*warm;
          c=mix(vec3(.145,.039,.079),vec3(.776,.249,.129),key);
          c+=vec3(.23,.12,.052)*rim*key+.041*pow(max(0.,dot(n,normalize(vec3(-.42,.58,1.)))),14.);
        }
      }else if(tint.r<.25&&tint.b>.03){
        c=tint*(.57+1.09*key)+vec3(.026,.012,.032);
        // Let the inner folds pick up the lighter plum of the cloak.
        if(tint.r>.12)c+=vec3(.074,.042,.062)*(1.-smoothstep(.36,.72,st.y));
        float hem=abs(st.y-.88);
        c=mix(c,vec3(.59,.24,.055)*(.64+.76*key),1.-smoothstep(.009,.013,hem));
      }else{
        float metal=1.-smoothstep(.035,.112,tint.b);
        c+=vec3(.54,.32,.11)*metal*(.18*rim+.77*pow(max(0.,dot(n,normalize(vec3(-.3,.52,1.)))),15.));
      }
      gl_FragColor=vec4(c,1.);
    }`
  });
}
export function makeHead(root,wool){
  const mat=paint(wool), stamp=new T.Object3D(), tint=new T.Color(), groups=[];
  function batch(geometry,count,mid=geometry,far=mid){
    const mesh=new T.InstancedMesh(geometry,mat,count);
    mesh.lods=[geometry,mid,far];
    mesh.frustumCulled=false;
    mesh.setColorAt(0,tint);
    root.add(mesh);groups.push(mesh);
    return mesh;
  }
  const forms=batch(ball(20,14),36,ball(14,10),ball(10,7));
  const cuffShape=n=>turned('kingBand',[[0,-.5],[.93,-.5],[1,-.38],[1,.38],[.93,.5],[0,.5]],n);
  const band=batch(cuffShape(32),22,cuffShape(22),cuffShape(14));
  function put(shape,c,x,y,z,w,h,d,r=0,tilt=0){
    stamp.position.set(x,y,z);
    stamp.scale.set(w,h,d);
    stamp.rotation.set(tilt,0,r,'ZYX');
    stamp.updateMatrix();
    shape.setMatrixAt(shape.count,stamp.matrix);
    shape.setColorAt(shape.count++,tint.setHex(c));
  }
  // Bias the folds across the sleeve, opening out towards the hem.
  const silk=new T.CylinderGeometry(1,1,1,48,13,true), skirt=silk.attributes.position;
  for(let i=0;i<skirt.count;i++){
    const u=.5-skirt.getY(i),a=atan2(skirt.getX(i),skirt.getZ(i));
    const fold=7*a+4*u;
    const r=.88+.16*sin(3.14*u)+(.062+.053*sin(3.14*u))*cos(fold)-.022*cos(2*fold);
    // Gather the upper edge before it passes under the cheek.
    const gather=smooth(.035,.38,u)*smooth(0,1,-sin(a));
    const roll=.13*smooth(.12,0,u);
    skirt.setXYZ(i,(r-roll)*sin(a)-u*.44+.46*gather,-u,(r-roll)*cos(a)-1.86*u*u-.32*gather);
  }
  silk.computeVertexNormals();
  const robe=batch(silk,3);
  function plough(b,t,cloud){
    const f=b.face,x=X(b.spot-b.x);
    const press=smooth(-.32,-.16,t)*smooth(.82,.51,t);
    const roll=smooth(-.02,.16,t)*smooth(.86,.56,t);
    const lead=x+f*(WIPE.half*S+.08+.18*roll);
    cloud.put(lead+.28*f,.21+.67*roll,-1.7,3.91,(1.49+3.26*roll)*press,-f*.46);
    cloud.put(lead-.34*f,.21+1.04*roll,-1.79,3.21,3.29*roll,f*.2);
    cloud.put(lead+.62*f,.18+.32*roll,.56,2.74,(1.32+1.56*roll)*press,-f*.22);
    cloud.put(x+.31*f,.08,1.02,3.8,1.29*press,.07*f);
    // Each fold rises where the fingers passed and settles back in place.
    for(let i=0;i<10;i++){
      const u=i/9,d=t-u*TUNE.boss.wipe;
      if(d<0||d>.61)continue;
      const a=smooth(0,.14,d)*smooth(.61,.14,d);
      const at=f*S*lerp(WIPE.near,WIPE.far,u);
      cloud.put(at,.03+.74*a,-.8,4.32,a*(3.52+.64*sin(i*7)),f*(.51-1.54*d));
      cloud.put(at,.05+.39*a,.73,4.07,2.26*a,-f*.13);
    }
  }
  function breakBank(b,cloud){
    const age=kingAge(b),stuck=b.mode==='stuck';
    const k=stuck?smooth(-.04,.16,age):smooth(.56,.12,age);
    if(k<=0)return;
    const x=X(b.spot-b.x),radius=ZEUS.fist*S;
    // Press the innermost wool flat. Between the five upturned folds the
    // lower bank shows through, with its cool shaded side facing the camera.
    for(let j=-2;j<=2;j++){
      const side=Math.abs(j),d=b.face*j;
      const dx=x+d*(radius*.5-.24*(2-side)-.38),z=1.36-.21*side+.041*j;
      const h=k*(1.17+.76*side+.17*sin(j*4));
      const y=-.34+(.36+.32*side)*k;
      cloud.put(x+.76*(dx-x),y-.14,z-.64,2.38,h*.74,.17*d);
      cloud.put(dx,y,z,1.53+.48*side,h,-.27*d+.12);
      cloud.put(dx+.16*d,y-.24,z+.49,1.44+.36*side,h*.76,-.22*d-.09);
    }
    for(let i=-1;i<=1;i+=2){
      if(!stuck||age>.73)continue;
      // A low fan. The largest curl breaks first and lands farthest out.
      for(let j=0;j<3;j++){
        const t=(age-.053*j)/(.49+.057*j+.019*i);
        if(t<=0||t>=1)continue;
        const arc=4*t*(1-t),size=(.59-.121*j)*smooth(0,.14,t)*smooth(1,.71,t);
        const h=.29+(j===1?1.82:1.04+.14*i+.17*j)*arc;
        const dx=x+i*lerp(1.38-.12*j,radius-.46*j,t*(1.46-.46*t));
        const z=-.34-.18*j;
        cloud.puff(dx,h,z,size,size*(.85+.08*j),i*(t-.5),1,0,.37*j);
        cloud.put(dx-.17*i*size,h+.26*size,z+.59*size,2.7*size,2.36*size,i*(t-.66));
      }
    }
  }
  function cuff(x,y,z,r,a,tilt=0){
    const dx=-sin(a)*.32*cos(tilt),dy=cos(a)*.32*cos(tilt),dz=.32*sin(tilt);
    put(band,bronze,x,y,z,r,.79,r,a,tilt);
    put(band,gold,x-dx,y-dy,z-dz,r*1.05,.21,r*1.05,a,tilt);
    put(band,gold,x+dx,y+dy,z+dz,r*1.05,.21,r*1.05,a,tilt);
  }
  // One rounded finger, with a continuous bend from knuckle to nail bed.
  const digit=new T.CylinderGeometry(1,1,1,14,18,true), q=digit.attributes.position;
  for(let i=0;i<q.count;i++){
    const u=q.getY(i)+.5,r=.44*(1-.18*u)*Math.sqrt(1-smooth(.79,1,u)**2);
    q.setXYZ(i,u*2.35,.52*sin(u*3.67)+r*q.getX(i),r*q.getZ(i));
  }
  digit.computeVertexNormals();
  for(let i=0;i<digit.attributes.normal.array.length;i++)digit.attributes.normal.array[i]*=-1;
  const fingers=batch(digit,4);
  // A continuous bend through deltoid, elbow and wrist. Cross sections stay
  // normal to the tangent even with the palm reaching across the centre.
  const bend=new T.CylinderGeometry(1,1,1,20,32,true);
  const surface=bend.attributes.position, normal=bend.attributes.normal;
  const bent=batch(bend,1);
  const start=new T.Vector3(),upper=new T.Vector3(),joint=new T.Vector3(),end=new T.Vector3();
  const arc=new T.CubicBezierCurve3(start,upper,joint,end);
  const at=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),out=new T.Vector3(),v=new T.Vector3();
  function flex(f,x,y,lift,down){
    start.set(f*SHOULDERS.x*S,lerp(-4,1.6,lift),-3.34);
    upper.set(f*10.29,lerp(-2,6.6,lift)-down,-5.64);
    joint.set(f*9.39,lerp(-2,8.52,lift)-2*down,-4.19);
    end.set(x,y,-2.98);
  }
  function bendArm(size){
    for(let i=0;i<=32;i++){
      const u=i/32;
      arc.getPoint(u,at);
      along.subVectors(upper,start).multiplyScalar((1-u)*(1-u))
        .addScaledVector(v.subVectors(joint,upper),2*u*(1-u))
        .addScaledVector(v.subVectors(end,joint),u*u).normalize();
      side.set(-along.y,along.x,0).normalize();
      out.crossVectors(along,side);
      const r=1.36+.44*Math.exp(-45*(u-.25)**2)+.13*Math.exp(-380*(u-.52)**2)+.24*Math.exp(-69*(u-.72)**2)-.23*smooth(.79,1,u);
      for(let j=0;j<=20;j++){
        const a=j*Math.PI*.1,n=i*21+j;
        v.copy(side).multiplyScalar(sin(a)).addScaledVector(out,cos(a));
        normal.setXYZ(n,v.x,v.y,v.z);
        v.multiplyScalar(r*size).add(at);
        surface.setXYZ(n,v.x,v.y,v.z);
      }
    }
    normal.needsUpdate=surface.needsUpdate=true;
    put(bent,skin,0,0,0,1,1,1);
  }
  // The wrist turns towards the camera. The four fingertips rake the front
  // of the crown while the elbow passes behind it, on the starting side.
  function comb(b,s){
    const t=kingAge(b),f=-b.face,back=b.mode==='idle',cross=s.cross;
    const lift=s.comb, reach=back?smooth(.69,.22,t):b.mode==='wipe'?1:smooth(.09,.64,t);
    const press=back?smooth(.16,0,t):b.mode==='wipe'?1:smooth(.51,.74,t);
    const drag=smooth(.03,.46,cross);
    const x=lerp(f*9.06,X(b.spot-b.x),reach);
    const y=lerp(-1.95,HAIR.high*S+2.42,back?smooth(.59,.16,t):b.mode==='wipe'?1:smooth(.015,.51,t))-1.91*press;
    const z=-2.41-3.63*(1-reach)-(back?3.7*smooth(.06,.32,t):0);
    const shoulder=f*(SHOULDERS.x*S-1.42*cross*lift),half=WIPE.half*S;
    start.set(shoulder,lerp(-3.2,2.52+.64*cross,lift),-4.34);
    upper.set(f*(11.27-3.24*cross),lerp(-1.4,9.14,lift),-6.46);
    joint.set(f*(10.25-9.83*cross),lerp(-1.4,10.45,lift)-1.12*press,-5.37);
    end.set(x+f*half*(.86+.18*drag),y+.14,z-.96);
    bendArm(.86);
    cuff(end.x,end.y,end.z,1.12,atan2(along.y,along.x)+Math.PI*.5);
    put(forms,skin,x+.11*f,y,z,half,.78,1.6,.045*f);
    put(forms,skin,x-f*.69*half,y-.16,z+.22,.42,.46,1.05,-.21*f,.38);
    for(let i=0;i<4;i++){
      const a=i-1.5, len=.86-.07*a*a+.04*a;
      const bx=x+f*half*(.439*a+.12),by=y+.065-.046*a*a,bz=z+.78;
      const angle=-Math.PI*.5+f*(.079*a-.054-.024*drag);
      const tilt=-.29+.26*(1-press)+.028*a;
      stamp.position.set(bx,by,bz);
      stamp.scale.set(len,.74,.72);
      stamp.rotation.set(0,angle,tilt,'YZX');
      stamp.updateMatrix();
      fingers.setMatrixAt(fingers.count,stamp.matrix);
      fingers.setColorAt(fingers.count++,tint.setHex(skin));
      v.set(2.11,-.066,0).applyMatrix4(stamp.matrix);
      put(forms,skin,v.x,v.y,v.z,.294,.306,.302);
      put(forms,0xcf8666,v.x,v.y+.139,v.z+.209,.142,.078,.175,0,1.04);
    }
  }
  // The rules retarget the instant she leaves. Keep the last hover as the
  // starting pose, even if the arm was still rising or she crossed his head.
  let owner,fromX,fromY,fromSide,fromLift,fromDrop,fromCurl;
  function slap(b,s,cloud){
    const m=b.mode,t=kingAge(b),low=s.chase;
    const hover=m==='feel',lock=TUNE.boss.locks;
    const back=low&&m==='idle'?smooth(0,b.long,t):0;
    const u=low?(m==='sway'?t/b.long:1):0;
    if(s.restart||!low||m!=='sway')owner=null;
    const caught=low&&owner===b;
    const raised=caught?fromLift:hover?smooth(0,Math.min(.46,(b.long-lock)*.83),t):m==='slap'?1:m==='dizzy'||m==='fallen'?smooth(.83,.03,t):0;
    if(!low&&!raised)return;
    const down=caught?fromDrop:hover?smooth(.17,0,b.t):m==='slap'?1:smooth(.38,0,t);
    const tense=caught?fromCurl:hover?smooth(lock,.29,b.t)*(1-down):0;
    const pat=m==='slap'&&!b.scored?.37*sin(Math.PI*t/b.long):0;
    const height=hover?smooth(0,.82,raised):raised;
    const side=b.face,f=caught?fromSide:side;
    const x=caught?fromX:lerp(f*SHOULDERS.x*S,X(b.spot-b.x),raised);
    const y=caught?fromY:lerp(-2,HAIR.high*S+2.95,height)-2.47*down+.35*tense+pat;
    if(hover){
      owner=b;fromSide=f;fromX=x;fromY=y;
      fromLift=raised;fromDrop=down;fromCurl=tense;
    }
    const hit=(m==='dizzy'||m==='fallen')&&b.scored;
    const hits=m==='fallen'?LEVEL.hits[2]:b.hits;
    const span=(hit?TUNE.boss.slapR[Math.max(0,hits-1)]:slapRadius(b))*S/2.9;
    flex(f,x+2.32*f*span,y,raised,down);
    const half=WIPE.half*S;
    const turn=caught?smooth(.19,.8,u):low?1:0;
    const tap=caught?smooth(0,.12,u)*smooth(.24,.13,u):0;
    const lift=caught?1:smooth(0,.48,u);
    const place=smooth(.41,.89,u);
    const px=X(b.spot-b.x);
    const dx=side*px-(SHOULDERS.x+SHOULDERS.wide*.5)*S;
    const roll=low?smooth(-.42*half,.82*half,dx):0;
    // Only the palm straddling the rounded edge bridges the two heights.
    const edge=!low?0:roll>0&&roll<1?SHOULDERS.high*S*(1-roll):wipeHigh(b.spot)*S;
    const reach=lerp(side*(SHOULDERS.x*S+2.6),px,smooth(.39,.84,u));
    const land=lerp(lerp(-2.8,SHOULDERS.high*S+2.25,lift),edge+WIPE.high*S*.45,place);
    const hx=lerp(x,lerp(reach,side*(SHOULDERS.x*S+2.8),back),turn);
    const hy=lerp(y-.63*tap,land-4.1*back,turn);
    const hz=lerp(-2.63,-.16-4.1*(1-lift)-5.9*back,turn);
    const size=lerp(1,.63,turn);
    // Keep the cuff on the turning palm, even when crossing from the far side.
    const yaw=f===side?f*Math.PI*turn:0,dir=f*cos(yaw),front=f*sin(yaw);
    if(low){
      const swing=caught?smooth(.18,.79,u):1;
      // Round the elbow in front of the side locks until the palm leaves the cup.
      const fold=place*smooth(1.7*half,0,side*px-WIPE.slide[0]*S);
      const base=side*SHOULDERS.x*S;
      start.lerp(v.set(base,-3.1+4.9*lift-4*back,-3.34),swing);
      upper.lerp(v.set(base+side*(.93+2.65*(1-place)),-2+8.22*lift-8*back,-3.15+3.46*fold),swing);
      joint.lerp(v.set(hx-side*(1.86+1.41*roll),hy+1.93*roll+.9,-.15-4*back+.59*fold),turn);
      const heel=lerp(2.32*span,half*.86,turn);
      end.set(hx+dir*heel,hy+turn*(.12+.44*roll),hz-front*heel-.35+.23*turn);
      if(m==='wipe'||back){
        const foam=roll*(1-smooth(0,.46,back));
        const lead=px+side*half;
        cloud.put(lead+.46*side,.36+.35*foam,-1.2,3.54,3.23*foam,-.51*side);
        cloud.put(lead+.96*side,.23,.49,3.15,2.1*foam,-.31*side);
        cloud.put(lead-.24*side,.14,.83,2.46,1.43*foam,.18*side);
      }
    }
    bendArm(size);
    const origin=lerp(f,side,turn)*SHOULDERS.x*S;
    const base=lerp(-3.9,SHOULDERS.high*S-.44,raised)-5*turn;
    if(turn<1){
      put(robe,0x71354d,origin,base,-3.29,f*1.78,2.52,1.69,-.11*f);
      put(band,bronze,origin,base,-3.29,1.58,.18,1.56,-.11*f);
    }
    cuff(end.x,end.y,end.z+.06,1.31*size,atan2(along.y,along.x)+Math.PI*.5);
    const w=lerp(span,half/2.64,turn);
    put(forms,skin,hx+.63*dir*w,hy+.1,hz,2.13*w,1.01*size,1.63*size,.07*dir);
    put(forms,skin,hx+1.52*dir*w,hy,hz-.31-1.52*front*w,1.16*w,1.08*size,1.21*size,.07*dir);
    put(forms,skin,hx-.69*dir*w,hy-.66*size,hz-.51*size+.69*front*w,1.51*w,.39*size,.45*size,.16*dir);
    for(let j=0;j<4;j++){
      const row=j-1.5, knuckle=w*(.43-.55*row);
      const h=hy+(.21+.11*row-.25*turn)*size;
      const len=(1.02-.057*row*row)*w;
      const angle=tense*(.22-.037*row)*(1-turn)-.35*tap-.32*roll*(1-roll)*4-.12*turn*row;
      stamp.position.set(hx-dir*knuckle,h,hz+front*knuckle+(-.05+.72*row)*size);
      stamp.scale.set(-f*len,size,size);
      stamp.rotation.set(0,yaw,-f*angle,'YZX');
      stamp.updateMatrix();
      fingers.setMatrixAt(fingers.count,stamp.matrix);
      fingers.setColorAt(fingers.count++,tint.setHex(skin));
      v.set(2.12,.18,0).applyMatrix4(stamp.matrix);
      put(forms,0xe39775,v.x,v.y,v.z+.155*size,.23*size,.087*size,.189*size,dir*(.72-angle),.51);
    }
  }
  return (b,s,t,cloud,lod)=>{
    for(let i=0;i<groups.length;i++)groups[i].count=0;
    const reach=extension(b),up=b.phase===3&&b.mode==='roar'?s.crown||0:summit(b);
    const rest=ready(b);
    if(rest&&reach<1){
      for(let j=-2;j<=2;j++)cloud.put(j*3.1,.22,-1.69-.12*j,7.36,3.8*rest*(1-reach),.12*sin(j));
    }
    const fit=b.phase===1?rest:b.phase===2&&b.mode==='roar'?smooth(1.78,1.04,kingAge(b)):0;
    if(fit)for(let f=-1;f<=1;f+=2){
      const m=(f<0?s.left:s.right).elements;
      const front=f===b.face?reach:0,x=m[12],y=m[13],z=m[14];
      const base=s.roots[f<0?0:1],r=(1.61-.32*front)*fit;
      put(forms,deltoid,base.x,base.y-.11*front,base.z-.13*front,r,r,r);
      put(robe,0x71354d,x-f*.37,y-.56,z-.07,
        f*1.57*fit,4.76*fit,1.44*fit,-.74*f);
      const fold=stamp.matrix.elements;
      fold[4]+=f*.86*front;
      fold[6]+=1.45*front;
      robe.setMatrixAt(robe.count-1,stamp.matrix);
    }
    if(reach>0&&b.phase<3){
      const f=b.face;
      if(b.mode!=='windup')breakBank(b,cloud);
      for(let i=-1;i<=3;i++)cloud.put(-f*i*3.1,.19,-1.1-.069*i,7.84,3.6*reach,.15*sin(i));
    }
    if(b.phase===2&&s.focus)s.brow.x=.41*s.focus;
    if(b.phase===1&&s.road>-.32)plough(b,s.road,cloud);
    if(up>0&&b.mode!=='roar'&&s.comb)comb(b,s);
    else if(up>0&&b.mode!=='roar')slap(b,s,cloud);
    if(b.mode==='fallen'){
      // The bank rises in front of the shoulder rims as he sinks.
      const crest=smooth(2.06,2.93,kingAge(b))*smooth(4.68,3.32,kingAge(b));
      if(crest>0)for(let i=-1;i<=1;i+=2){
        cloud.put(i*7.82,.41,1.45,8.95,5.23*crest,.14*i);
        cloud.put(i*5.42,.25,1.16,6.58,3.19*crest,-.09*i);
      }
    }
    // The compressed locks roll out from under the palm, then settle in place.
    if(b.slammed>0&&b.phase===3){
      const f=1-b.slammed/.45;
      const x=X(b.spot-b.x),y=HAIR.high*S;
      for(let i=-1;i<=1;i+=2)for(let j=0;j<3;j++){
        const k=smooth(.024*j,.93-.053*j+.04*i,f);
        const lift=4*k*(1-k);
        if(lift<.001)continue;
        const r=(j===1?.83:j===0?.59:.46)*(.94+.09*i*(j-1))*Math.sqrt(lift);
        const d=slapRadius(b)*S-.91+.84*j+k*(.57+.32*j);
        const h=y-.21+lift*(j===1?.77:j===0?.49:.36)+.12*i*lift;
        cloud.puff(x+i*d,h,-.69+.14*j,r,r*.91,i*.23,1,0,j*.61+i);
        cloud.put(x+i*d,h-.25*r,-.73+.14*j,2.44*r,1.84*r,-.12*i);
      }
    }
    for(let i=0;i<groups.length;i++){
      const mesh=groups[i];
      mesh.geometry=mesh.lods[lod];
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  };
}
