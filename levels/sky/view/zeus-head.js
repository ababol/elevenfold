// The folds at the shoulders and the cloud displaced by the king's arms.
import {extension,summit,ready} from './zeus-pose.js';
import * as T from 'three';
import {kingX as X,KING_PX as S} from './zeus-rig.js';
import {ball,lerp,smooth} from './kit.js';
const {sin,cos,atan2}=Math;
const deltoid=0xbb684e;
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
  function foam(b,cloud){
    const side=b.face,half=WIPE.half*S,px=X(b.spot-b.x);
    const edge=(SHOULDERS.x+SHOULDERS.wide*.5)*S;
    const back=b.mode==='idle'?smooth(0,b.long,kingAge(b)):0;
    const foam=smooth(-.79*half,.93*half,side*px-edge)*(1-smooth(0,.46,back));
    const lead=px+side*half;
    cloud.put(lead+.46*side,.36+.35*foam,-1.2,3.54,3.23*foam,-.51*side);
    cloud.put(lead+.96*side,.23,.49,3.15,2.1*foam,-.31*side);
    cloud.put(lead-.24*side,.14,.83,2.46,1.43*foam,.18*side);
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
    if(up>0&&b.mode!=='roar'&&s.chase&&b.mode!=='sway')foam(b,cloud);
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
