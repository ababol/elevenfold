// Thunder stones cut as sapphires, set in folded gold.
import * as T from 'three';
import {X,Y,S,smooth,lerp} from './kit.js';
export function treasure(root){
  const weave=locks();
  const spin=new T.Object3D(), tint=new T.Color();
  const cut=new T.OctahedronGeometry(1), gems=new T.InstancedMesh(cut,new T.ShaderMaterial({
    vertexShader:`varying vec3 N,C;void main(){N=mat3(instanceMatrix)*normal;C=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N,C;void main(){vec3 n=normalize(N);float l=dot(n,normalize(vec3(-.6,.9,.38)));
    gl_FragColor=vec4(C*(.45+1.44*smoothstep(-.4,.95,l))+.62*pow(max(0.,dot(n,normalize(vec3(-.4,.57,.7)))),9.),1.);}`
  }),54);
  gems.frustumCulled=false; gems.setColorAt(0,tint); root.add(gems);
  function put(x,y,z,w,h,d,r,color){
    spin.position.set(x,y,z); spin.scale.set(w,h,d); spin.rotation.set(0,0,r); spin.updateMatrix();
    gems.setMatrixAt(gems.count,spin.matrix); gems.setColorAt(gems.count++,tint.setHex(color));
  }
  // From rolled lip to crown loop. The clapper and socket use the same cuts as the clasps.
  function bell(n){
    const path=[[.03,-.57],[.96,-.57],[.98,-.45],[.8,-.34],[.61,.36],[.48,.64],[.18,.78],[.14,1.08],[.01,1.09]];
    return new T.LatheGeometry(path.map(a=>new T.Vector2(...a)),n);
  }
  const shapes=[bell(15),bell(9),bell(6)];
  const bells=new T.InstancedMesh(shapes[0],new T.ShaderMaterial({
    vertexShader:`varying vec3 N,C;varying float h;
      void main(){N=mat3(instanceMatrix)*normal;C=instanceColor;h=position.y;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N,C;varying float h;
      void main(){
        vec3 n=normalize(N);
        float l=dot(n,normalize(vec3(-.6,.9,.45)));
        vec3 gold=mix(vec3(.26,.061,.012),vec3(1.34,.69,.119),smoothstep(-.51,.85,l));
        if(abs(h+.24)<.07||abs(h-.48)<.045)gold*=vec3(.31,.28,.59);
        float glint=pow(max(0.,dot(n,normalize(vec3(-.37,.4,.82)))),22.);
        gl_FragColor=vec4((gold+vec3(1.,.89,.57)*glint)*C,1.);
      }`
  }),2);
  bells.frustumCulled=false; bells.setColorAt(0,tint); root.add(bells);
  // Recessed stone with a dark bezel and a bevel that catches the sky.
  const metal=new T.ShaderMaterial({
    vertexShader:`varying vec3 N,P;varying float power;
      void main(){N=mat3(instanceMatrix)*normal;P=position;power=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N,P;varying float power;
      void main(){
        vec3 n=normalize(N);
        float l=dot(n,normalize(vec3(-.6,.9,.45))),r=length(P.xz);
        vec3 c=mix(vec3(.21,.045,.009),vec3(1.43,.68,.092),smoothstep(-.55,.93,l));
        if(r<.71){
          float arc=abs(P.x+.38*P.z+.13*sin(P.z*15.)+.048*sin(P.z*38.));
          c=mix(vec3(.009,.013,.081),vec3(.024,.23,.7),smoothstep(-.2,.88,l));
          c+=vec3(.77,1.61,2.)*power*(1.-smoothstep(.015,.081,arc));
        }
        c+=vec3(1.,.87,.59)*pow(max(0.,dot(n,normalize(vec3(-.38,.54,.79)))),32.);
        gl_FragColor=vec4(c+max(0.,power-1.),1.);
      }`
  });
  const facets=[[.01,-.21],[1,-.19],[1,.09],[.86,.24],[.73,.19],[.71,.05],[.62,.26],[.41,.4],[0,.44]];
  const settings=new T.InstancedMesh(new T.LatheGeometry(facets.map(a=>new T.Vector2(...a)),10),metal,2);
  settings.frustumCulled=false;settings.setColorAt(0,tint);root.add(settings);
  // Under the slipping mantle the belt stays buckled round his waist.
  const chest=new T.Mesh(new T.LatheGeometry([[4,-13],[5,-10],[5.3,-9.6],[5.3,-8.5],[5,-8.3],[6,-6.8],[6.62,-5],[6.05,-3],[3.3,-1.7],[.1,-1.4]].map(a=>new T.Vector2(...a)),20),new T.ShaderMaterial({
    vertexShader:`varying vec3 N,P; void main(){P=position;N=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 N,P; void main(){
      vec3 n=normalize(N);
      float l=dot(n,normalize(vec3(-.69,.99,.37)));
      vec3 c=mix(vec3(.34,.094,.086),vec3(1.,.435,.232),smoothstep(-.63,.93,l));
      c*=.81+.19*smoothstep(-6.55,-6.01,P.y+.073*P.x*P.x);
      if(P.y< -8.34)c=vec3(.15,.021,.065)*(.91+.37*l);
      if(abs(P.y+8.54)<.15||abs(P.y+9.58)<.14||abs(P.y+9.)<.6&&abs(P.x)<1.17)c=vec3(1.14,.55,.09)*(.72+.6*l);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  chest.geometry.scale(1,1,.43);
  chest.matrixAutoUpdate=false; root.add(chest);
  const anchor=new T.Vector3();
  // The laurel tips ride up with the hair. Each slap shakes one branch loose.
  function laurel(b,s,i,t,age){
    const gone=b.broken&kingBit(3,i);
    if(gone&&(i!==b.last||age>1.6||!b.scored))return;
    const fall=gone?age:0, crown=smooth(.43,.98,s.stand);
    for(let j=0;j<10;j++){
      const f=j/9, blade=j%2;
      anchor.set(i*(.9+f*2.39),1.19+f*.9,2.1-.55*f).applyMatrix4(s.face);
      const x=lerp(anchor.x,i*(1.68+f*2.49),crown)+i*fall*(3+2*f);
      const y=lerp(anchor.y,13.89+f*1.63+.32*blade-4.2*s.stoop,crown)+fall*(3+2*sin(j)-7*fall);
      const size=smooth(1.6,1.26,fall)*(.41+.59*crown);
      put(x,y,lerp(anchor.z,-1.05-.021*j,crown),.22*size,(.65+.18*blade)*size,.18,i*(-1.37+.97*blade+.22*f)+fall*(4+j),blade?0xffdb66:0xf9aa27);
    }
  }
  return (b,s,t,cloud,lod)=>{
    chest.matrix.copy(s.torso); chest.matrixWorldNeedsUpdate=true;
    chest.visible=s.drop>.01;
    settings.count=gems.count=bells.count=0; bells.geometry=shapes[lod];
    const age=kingAge(b), change=b.mode==='roar', fallen=b.mode==='fallen';
    for(let i=-1;i<=1;i+=2){
      laurel(b,s,i,t,age);
      const pop=b.last===i&&b.flash>0?b.flash/.45:0;
      const stone=b.broken&kingBit(1,i)?(b.phase===1||change&&b.phase===2?pop:0):1;
      if(stone>.68){
        anchor.set(.17*i,.74,3.27).applyMatrix4(i<0?s.left:s.right);
        const x=anchor.x,y=anchor.y,z=anchor.z+.13;
        const roll=.12*i+.14*s.fist;
        spin.rotation.set(1.38,.13*i,roll,'ZXY');
        spin.position.set(x,y,z); spin.scale.set(1.18,1,1.28); spin.updateMatrix();
        settings.setMatrixAt(settings.count,spin.matrix);
        const pulse=b.mode==='stuck'&&i===b.face?.75+.24*Math.sin(t*18):.04;
        settings.setColorAt(settings.count++,tint.setScalar(pop?3:pulse));
        for(let j=0;j<4;j++){
          const a=j*1.571+.77+roll;
          put(x+.87*Math.cos(a),y+.92*Math.sin(a),z+.29,.146,.29,.12,a-1.571,0xffcb55);
        }
      }
      const ring=b.broken&kingBit(2,i)?(b.phase===2||change&&b.phase===3?pop:0):1;
      if(ring>.68){
        anchor.set(i*2.08,-1.52,2.38).applyMatrix4(s.face);
        const open=s.sit, size=.73+open*.36;
        const x=lerp(anchor.x,i*2.85,open), y=lerp(anchor.y,10.05+.13*Math.sin(3*t+i)+.83*s.laugh,open);
        const z=lerp(-1.04,-1.28,open);
        const r=.17*Math.sin(3.2*t+i)+s.laugh*i*.47;
        spin.position.set(x,y,z); spin.rotation.set(0,0,r); spin.scale.setScalar(size); spin.updateMatrix();
        bells.setMatrixAt(bells.count,spin.matrix); bells.setColorAt(bells.count++,tint.setScalar(ring<1?4:1));
        put(x+.72*size*Math.sin(r),y-.71*size,z,.31*size,.37*size,.3,r,0x1955a5);
      }
      if(pop>0&&(b.phase<3||change)){
        const part=b.phase-(change?1:0),f=1-pop;
        for(let j=0;j<9;j++){
          const a=j*2.4;
          put(i*kingSpan(part)*S+3.1*f*Math.cos(a),kingHeight(part)*S+f*(2.9*Math.sin(a)-2*f),-.51,.22*pop,.49*pop,.19,a+f*7,j%2?0xffbe40:0x67d7ff);
        }
      }
    }
    weave(b,s,t,cloud,lod);
    if(s.daze>.01)for(let i=0;i<3;i++){
      const a=i*2.0944+age*3.47,x=5.2*Math.cos(a),y=16.16+.87*Math.sin(a);
      for(let j=0;j<2;j++)put(x,y,-1.3,.14*s.daze,.56*s.daze,.26,j*1.571+.41*Math.sin(t*4),0xffcf38);
    }
    settings.instanceMatrix.needsUpdate=settings.instanceColor.needsUpdate=true;
    bells.instanceMatrix.needsUpdate=bells.instanceColor.needsUpdate=true;
    gems.instanceMatrix.needsUpdate=gems.instanceColor.needsUpdate=true;
  };
}

const {sin,cos}=Math;
// The centres follow a cubic. Each lock rolls back into itself at the tip.
function locks(){
  const v=new T.Vector3();
  function point(a,b,c,d,k){
    const l=1-k;
    return a*l*l*l+3*b*k*l*l+3*c*k*k*l+d*k*k*k;
  }
  return (b,s,t,cloud,lod)=>{
    const m=b.mode, age=kingAge(b);
    const grow=m==='fallen'?smooth(3.75,1.22,age):m==='roar'&&b.phase===2?smooth(.94,2.9,age):+(b.phase>1);
    if(grow>0){
      const shake=m==='gulp'?smooth(.06,1,age):m==='laugh'?smooth(1.7,.3,age):0;
      for(let j=0;j<3;j++){
        const l=b.phase>1?b.ledges[j]:null, side=j%2?1:-1;
        const x=l?X(l.x-b.x+l.w/2):side*1.57, y=l?Y(l.y):2.7+j*2.9;
        const edge=x+side*(l?l.w*.021:3.3);
        const tip=lerp(s.lip.y-1.52,y-.83-1.57*s.stoop,grow), z=-1.52+j*.23;
        const charge=m==='gulp'?.72*age/b.long:m==='laugh'?.72+age*.72:-1;
        const spent=m==='laugh'?smooth(1.71,.68,age):1;
        for(let i=0;i<2;i++){
          const d=i?-side:side;
          v.set(d*(.49+j*.48),-1.42,2.1).applyMatrix4(s.face);
          v.y=Math.min(s.lip.y-1.69,v.y-1.12);
          const u=lerp(v.x,i?x-.9*side:edge,grow);
          const sway=sin(1.42*t-j*.6)*.52;
          const ax=v.x+d*(.94+shake)+sway,ay=v.y-1.37;
          const cx=u-d*(1.9+.38*sin(t+j)),cy=tip-1.97;
          const count=9-j*2-lod;
          for(let a=0;a<=count;a++){
            const f=a/count, angle=f*13+j*3+.73*sin(t*1.77-f*3);
            const px=point(v.x,ax,cx,u,f)+.31*cos(angle);
            const py=Math.min(s.lip.y-1.71,point(v.y,ay,cy,tip,f)+.22*sin(angle));
            const dark=i?.47:.79, hot=i?0:smooth(f-.21,f+.06,charge)*spent;
            const size=(3.46-.31*f+.18*sin(angle))*grow;
            const r=dark*(1-.62*hot),g=dark+.055-.38*hot,blue=.27+.75*dark+.27*hot;
            const depth=z-.58+.49*f-.28*i;
            cloud.put(px,py,depth,size,size*1.08,.24*sin(angle),r,g,blue);
            if(a>0&&a<count&&lod===0)cloud.put(px-.37*d,py-.23,depth+.02,size*.68,size*.69,.28*d,r*.79,g*.87,blue);
            if(a%2===0&&lod<2)cloud.put(px+.64*d,py-.22,z-.41+.43*f,size*.67,size*.62,angle,r*.95,g,blue);
          }
          const hot=i?0:smooth(.79,1,charge)*spent;
          for(let a=0;a<5;a++){
            const angle=a*1.18-.68, w=grow*(2.88-a*.24);
            cloud.put(u+d*(.81*cos(angle)-.28),tip-.26+.51*sin(angle),z+a*.073,w,w*.81,angle*d,
              (i?.56:.88)-.43*hot,(i?.65:.94)-.37*hot,1.08+.21*hot);
          }
        }
      }
      // A cup of darker fleece underneath the moustache.
      cloud.put(0,7.44-3*s.stoop,-.91,3.98*grow,2.18*grow,0,.38,.48,.72);
      for(let d=-1;d<=1;d+=2)cloud.put(1.21*d,7.82-3*s.stoop,-.82,2.46*grow,1.37*grow,.58*d,.67,.78,1);
      const high=s.stand*(m==='fallen'?smooth(2.8,.1,age):1);
      if(high>0){
        for(let d=-1;d<=1;d+=2){
          const l=b.ledges[d<0?3:4];
          const h=(l?Y(l.y):11.95)-4.2*s.stoop;
          cloud.put(d*4.29,h-.9,-1.34,5.27*high,2.94*high,.14*d);
          cloud.put(d*4.89,h-.62,-1.13,2.75*high,2.08*high,-.19*d);
        }
        for(let i=-3;i<=3;i++){
          const top=kingTop(b)*S-4.2*s.stoop;
          cloud.put(i*1.11,top-1.08-.12*i*i,-2.61-.08*i,(3.12+.42*cos(i*4))*high,3.32*high,.42*i+.11*sin(t*2+i));
        }
      }
    }
  };
}
