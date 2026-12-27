import * as T from 'three';
import {ownLamp} from './own-lamps.js';
import {X,Y,lerp,smooth} from './kit.js';
const {sin,cos,max,min,PI}=Math;

// The rules test horizontal slices. Shear each ring towards the muzzle,
// keeping its horizontal diameter constant even when aiming across the road.
const vertexShader=`
uniform vec4 line;
uniform float time,power;
varying vec3 stream;
void main(){
  float t=position.y+.5;
  float phase=t*18.-time*16.;
  float r=line.w*power*(1.+.037*sin(phase)+.024*sin(phase*1.71));
  float x=mix(line.x,line.z,t);
  stream=vec3(position.x,position.z,phase);
  vec3 p=vec3(x+position.x*r,mix(line.y,.035,t),position.z*r);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fragmentShader=`
varying vec3 stream;
uniform float power;
void main(){
  float edge=abs(stream.x), u=stream.z+stream.x*4.;
  float curl=pow(.5+.5*cos(u),8.)+.7*pow(.5+.5*cos(u*1.48-stream.x*11.),12.);
  float core=1.-smoothstep(.21,.76,edge+.17*sin(u*1.4));
  vec3 c=mix(vec3(.052,.79,.68),vec3(1.43,1.68,1.64),core)+curl*vec3(.46,.61,.72);
  float alpha=(.68+.3*core+.13*curl)*power;
  #ifdef VEIL
    alpha*=.39;
  #endif
  gl_FragColor=vec4(c,alpha);
}`;

// Twisting sheets of spray peel away from the core. Their projected
// size stays small enough to leave the red danger strip readable.
function eddies(uniforms){
  const g=new T.PlaneGeometry(1,1,1,72), mat=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:false,
    vertexShader:`
    uniform vec4 line;
    uniform float time,power;
    varying float foam;
    void main(){
      float t=uv.y, a=16.*t-11.*time;
      float r=(1.03+.23*sin(19.*t-8.*time)+position.x*.17)*power;
      float w=sin(3.14159*t);
      vec3 p=vec3(mix(line.x,line.z,t)+w*r*cos(a)*1.41,line.y*(1.-t)+w*r*sin(a)*.37,.35+w*r*sin(a));
      foam=smoothstep(.0,.24,w)*(.65+.35*sin(a))*power;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying float foam;
    void main(){gl_FragColor=vec4(.55,1.22,.96,foam*.93);}`
  });
  mat.name='Wind in leaves';
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=7;
  return mesh;
}
export function wind(root,halo) {
  const group=new T.Group(), line=new T.Vector4(), uniforms={line:{value:line},power:{value:0},time:{value:0}};
  const shaft=new T.Mesh(new T.CylinderGeometry(1,1,1,18,32,true),
    new T.ShaderMaterial({name:'Cedar wind',uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.BackSide}));
  shaft.frustumCulled=false;
  shaft.renderOrder=6;
  const swirl=eddies(uniforms);
  // A dim continuation is visible behind the rising slabs.
  const veil=shaft.clone();
  veil.material=shaft.material.clone();
  veil.material.uniforms=uniforms;
  veil.material.depthFunc=T.GreaterDepth;
  veil.material.fragmentShader='#define VEIL\n'+fragmentShader;
  // The wide and distant strips still use the same flow shader. All three
  // geometries have position, normal and UV, so changing detail needs no compile.
  const columns=[shaft.geometry,new T.CylinderGeometry(1,1,1,8,2,true),new T.PlaneGeometry(2,1)];
  const ribbons=[swirl.geometry,new T.PlaneGeometry(1,1,1,36),new T.PlaneGeometry(1,1,1,20)];
  const ground=ownLamp('#8cffff',5), throat=ownLamp('#73d9ff',4);
  const flash=halo('#a4fff8',5), cloud=halo('#85e4ff',4);
  flash.renderOrder=cloud.renderOrder=8;
  const glints=Array.from({length:5},(_,i)=>{
    const g=halo('#6ee9f2',1);
    g.layers.set(1);
    g.scale.set(3.35-i*.33,.20+.05*i,1);
    g.renderOrder=8;
    group.add(g);
    return g;
  });
  const trail=Array.from({length:9},()=>{
    const s=halo('#67dedb',1);
    s.scale.set(2.64,.52,1);
    s.material.opacity=0;
    s.renderOrder=7;
    group.add(s);
    return s;
  });
  // A single flock of folded leaves, seeds and splashes.
  const bits=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({fog:false}),82);
  bits.frustumCulled=false;
  const shapes=[bits.geometry,new T.TetrahedronGeometry(1),new T.TetrahedronGeometry(1)];
  const twig=new T.Object3D(), tint=new T.Color();
  for(let i=0;i<bits.count;i++){
    const j=i*29%82;
    bits.setColorAt(i,tint.set(j<30 && j%3 ? j%2?'#91ce97':'#508573':j%4?'#e7fff7':'#9edffc'));
  }
  group.add(bits,shaft,veil,swirl,flash,cloud);
  root.add(ground,throat,group);
  let stop=1, last=0, cursor=0, tick=0;
  return function update(b,dt,time,reset,lod) {
    const q=b.beam, active=q && b.mode==='beam', tune=TUNE.boss;
    if(reset){
      stop=1; last=0; tick=0;
      for(let j=0;j<trail.length;j++) trail[j].material.opacity=0;
    }
    if(q){
      const h=b.heads[q.h];
      line.set(X(h.x),Y(h.y),X(q.x),X(tune.beamWide));
      last=active?smooth(-.025,.08,tune.beam[b.phase-1]-b.t):0;

      stop=0;
    } else stop+=dt;
    group.visible=!!q || stop<.61;
    ground.intensity=throat.intensity=0;
    if(!group.visible) return;
    shaft.geometry=veil.geometry=columns[lod];
    swirl.geometry=ribbons[lod];
    bits.geometry=shapes[lod];
    bits.count=lod===0?82:lod===1?42:15;
    const power=uniforms.power.value=last*smooth(.15,.015,stop)*(q?1:.76+.24*cos(stop*94));
    const charge=q && !active?smooth(tune.beamWarn,.06,b.t):0;
    uniforms.time.value=time;
    const {x,y,z:end}=line;
    shaft.visible=veil.visible=swirl.visible=power>0;
    flash.position.set(end,.16,.58);
    flash.material.opacity=power*(.78+.12*sin(63*time));
    cloud.position.set(x,y,.76);
    cloud.material.opacity=.56*charge+.49*power;
    for(let i=0;i<glints.length;i++){
      const g=glints[i], ripple=sin(time*7+i*13.8);
      g.position.set(end+.26*ripple+(x-end)*i*.052,-.265,3.04+i*1.12+.09*ripple);
      g.material.opacity=power*(.54+.19*ripple-i*.067);
    }
    ground.position.set(end,1.08,.22);
    ground.intensity=power*11;
    throat.position.set(x,y,.97);
    throat.intensity=charge*4+power*6;
    for(let i=0;i<trail.length;i++){
      const mat=trail[i].material;
      mat.opacity=max(0,mat.opacity-dt*.72);
    }
    if(active && (tick-=dt)<=0){
      const s=trail[cursor];
      s.position.set(end,.091,.47);
      s.material.opacity=.415;
      tick=.065; cursor=(cursor+1)%trail.length;
    }
    bits.visible=power+charge>0;
    if(!bits.visible) return;
    for(let id=0;id<bits.count;id++){
      const j=id*29%82;
      const seed=j*2.39996, t=(j*.618+time*(1.55+.45*sin(seed)))%1;
      let a=seed+11*t, px,py,pz,size,angle;
      if(j<30){
        const radius=(1.34+.42*sin(seed))*power;
        px=lerp(x,end,t)+radius*cos(a); py=y*(1-t); pz=radius*sin(a)+.39;
        size=power*sin(PI*t)*(j%3?.295:.132);
        angle=a;
      } else if(j<54){
        const k=(time*.95+j*.38197)%1, r=(1-k)*(2.55+.76*cos(seed));
        a=seed+3*k;
        px=x+r*cos(a); py=y+r*sin(a); pz=.47+r*.31*sin(seed);
        size=charge*sin(PI*k)*.156; angle=a;
      } else {
        const r=(.57+1.6*t);
        px=end+r*cos(seed); py=.065+(3.76+2.93*sin(seed*4))*t*(1-t); pz=.5+r*.53*sin(seed);
        size=power*(1-t)*(.35+.19*sin(seed)); angle=-cos(seed)*(1.26+t);
      }
      twig.position.set(px,py,pz);
      twig.scale.set(size*(j<30?.51:.23),size,size*.3);
      twig.rotation.set(.34*sin(a),seed+5*t,angle);
      twig.updateMatrix();
      bits.setMatrixAt(id,twig.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;
  };
}
