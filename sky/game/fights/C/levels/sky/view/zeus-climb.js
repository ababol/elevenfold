// Thunder stones cut as sapphires, set in folded gold.
import * as T from 'three';
import {fleece} from './zeus-cloud.js';
import {X,Y,S,smooth,lerp} from './kit.js';
export function treasure(root){
  const weave=locks(root);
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
// Sweep a soft, scalloped section down each wave, then roll the last turn towards us.
function locks(root){
  const v=new T.Vector3(), data=new T.Matrix4();
  const tips=[-4.18,-3.23,-1.47,.72,2.52,4.27];
  const steps=[2,1,0,0,1,1], lift=[0,-.26,0,.76,.02,1.57];
  const meshes=[new T.PlaneGeometry(1,1,14,60),new T.PlaneGeometry(1,1,10,46),new T.PlaneGeometry(1,1,8,34)];
  const flash={value:0};
  const hair=new T.InstancedMesh(meshes[0],new T.ShaderMaterial({
    uniforms:{wool:{value:fleece()},flash},
    vertexShader:`
    varying vec3 normalHair;
    varying vec4 comb;
    varying vec2 glow;
    void main(){
      vec4 start=instanceMatrix[0], tip=instanceMatrix[1], wave=instanceMatrix[2];
      float side=start.w, grow=tip.w, seed=wave.x;
      float f=min(1.,uv.y*2.), roll=max(0.,uv.y*2.-1.);
      float phi=6.283185*uv.x, a=6.283185*f;
      float lengthY=start.y-tip.y;
      float sway=wave.y*sin(a*.5)+.62*sin(a);
      float slope=1.57*wave.y*cos(.5*a)+3.9*cos(a);
      vec3 p=mix(start.xyz,tip.xyz,f);
      p.x+=grow*(sway+side*.96*f);
      vec2 tangent=vec2(tip.x-start.x+grow*(slope+side*.96),-lengthY);
      float cap=clamp(1.-7.*f,0.,1.);
      float radius=(1.61-.43*f-.58*f*f)*sqrt(1.-cap*cap);
      float line=f*lengthY;
      if(roll>0.){
        float turn=9.425*roll;
        float r=.96-.89*roll;
        vec2 spoke=vec2(side*cos(turn),-sin(turn));
        p.xy=tip.xy+grow*r*spoke;
        p.z+=.77*roll;
        tangent=vec2(-side*sin(turn),-cos(turn))-.094*spoke/max(.1,r);
        radius=(.6-.42*roll)*(1.-smoothstep(.93,1.,roll));
        line+=5.1*roll;
      }
      tangent=normalize(tangent+vec2(0.,-.001));
      vec2 right=vec2(-tangent.y,tangent.x);
      float billow=4.1*line+.76*sin(3.*phi+seed)+seed;
      float swell=.117*cos(billow)+.06*sin(phi*4.+line);
      vec3 n=vec3(right*cos(phi),sin(phi));
      p+=n*vec3(1.,1.,.72)*grow*radius*(1.+swell);
      normalHair=n+vec3(tangent,0.)*(.32*sin(billow)+.11-2.2*cap);
      comb=vec4(cos(phi),line,seed,roll);
      glow=vec2(smoothstep(.22,2.24,abs(p.x)),smoothstep(f-.21,f+.06,wave.z)*wave.w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 normalHair;
    varying vec4 comb;
    varying vec2 glow;
    uniform sampler2D wool;
    uniform float flash;
    void main(){
      vec4 a=texture2D(wool,comb.xy*vec2(.39,.24)+comb.z);
      vec3 n=normalize(normalHair);
      float l=dot(n,normalize(vec3(-.69,.84,.57)));
      float d=.48*l+.31*a.a+.235*a.z+.245*(a.g-a.r);
      float light=smoothstep(-.22,1.03,d);
      vec3 c=mix(vec3(.21,.265,.44),vec3(1.,.921,.84),light);
      float stripe=comb.x+.074*sin(1.43*comb.y+comb.z);
      float groove=abs(fract(stripe*1.94+.5)-.5);
      c*=1.-.19*(1.-smoothstep(.014,.099,groove))*(1.-comb.w);
      c*=mix(vec3(.48,.58,.78),vec3(1.),glow.x);
      c=mix(c,c*vec3(.31,.52,1.16)+vec3(.035,.089,.49),glow.y*mix(.24,1.,glow.x));
      gl_FragColor=vec4(c+flash*vec3(.115,.21,.45)*light,1.);
    }`
  }),6);
  hair.frustumCulled=false;
  root.add(hair);
  return (b,s,t,cloud,lod)=>{
    const m=b.mode, age=kingAge(b);
    const grow=m==='fallen'?smooth(3.75,1.22,age):m==='roar'&&b.phase===2?smooth(.94,2.9,age):+(b.phase>1);
    const puff=cloud.puff;
    hair.count=grow>.01?6:0;
    hair.geometry=meshes[lod];
    flash.value=s.light;
    if(grow>0){
      const shake=m==='gulp'?smooth(.06,1,age):m==='laugh'?smooth(1.7,.3,age):0;
      const charge=m==='gulp'?.72*age/b.long:m==='laugh'?.72+age*.72:-1;
      const spent=m==='laugh'?smooth(1.71,.68,age):1;
      for(let i=0;i<6;i++){
        const side=i<3?-1:1, j=steps[i];
        const l=b.ledges[j], sway=l?X(l.x-b.x+l.w/2)-(j===1?1.55:-1.55):0;
        const y=l?Y(l.y):2.7+j*2.9;
        const depth=i===2?-2.07:i===0||i===5?-2.62:-2.36;
        v.set((i-2.5)*1.24,-1.28,2.09).applyMatrix4(s.face);
        const start=Math.min(s.lip.y-.38,v.y+.26);
        const end=lerp(start,y-1.11+lift[i]-1.57*s.stoop,grow);
        const u=lerp(v.x,tips[i]+sway,grow);
        const wave=.41*sin(1.42*t-i*.29)+.31*side*shake;
        data.set(v.x,u,i*.68,0, start,end,wave,0, -3.32,depth,charge,0, side,grow,spent,1);
        hair.setMatrixAt(i,data);
        // Fleece in the hollows keeps the belt hidden behind the moving locks.
        puff((v.x+u)*.5,(start+end)*.5,-3.88,1.86*grow,(start-end)*.55+.83*grow,0,.21,0,i*.73);
        if(i>0&&i<5)puff(v.x,start-.87,-2.61,1.17*grow,.87*grow,.23*side,
          .5+.5*side*(i-2.5)/1.5,smooth(-.21,.06,charge)*spent*.58,i*.37);
      }
      hair.instanceMatrix.needsUpdate=true;
      const high=s.stand*(m==='fallen'?smooth(2.8,.1,age):1);
      if(high>0){
        for(let d=-1;d<=1;d+=2){
          const l=b.ledges[d<0?3:4];
          const h=(l?Y(l.y):11.95)-4.2*s.stoop;
          puff(d*4.13,h-.9,-2.24,1.79*high,1.01*high,.14*d,1,0,.49);
          puff(d*5.12,h-.8,-2.15,1.01*high,.81*high,-.19*d,1,0,.84);
        }
        for(let i=-3;i<=3;i++){
          const top=kingTop(b)*S-4.2*s.stoop;
          cloud.put(i*1.11,top-1.08-.12*i*i,-2.61-.08*i,(3.12+.42*cos(i*4))*high,3.32*high,.42*i+.11*sin(t*2+i));
        }
      }
    }
  };
}
