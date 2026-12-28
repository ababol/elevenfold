// One drawing for the whole giant. Each carved piece has its own bind origin.
import * as T from 'three';
import {loadGlb} from './glb.js';
import {KINDS} from './mat.js';

let pending;
export function loadRig() {
  const part = i => ({url: 'zeus/king' + i + '.glb', exact: true, kinds: {'rain silver':'snow','foam':'snow','cloud blue':'snow','Pentelic*':'shell','glow sun':'lamp','glow ambrosia':'lamp','glow lightning':'cool','glow blossom':'ember'}});
  return pending ||= loadGlb({zeus0:part(0),zeus1:part(1),zeus2:part(2)});
}
const id = kind => KINDS.findIndex(row => row[0] === kind).toFixed(1);
export function rig(root, models, wool) {
  const parts = [models.zeus0, models.zeus1, models.zeus2], joints = {}, bones = [], matrices = [];
  for (const j of parts[0].joints) {
    const b = new T.Object3D();
    b.bind = new T.Vector3(...j.world);
    b.position.copy(b.bind);
    b.inverse = new T.Matrix4().makeTranslation(-b.bind.x,-b.bind.y,-b.bind.z);
    joints[j.name] = b;
    bones.push(b);
    matrices.push(new T.Matrix4());
  }
  const u = {plates:{value:new T.Vector2()},charged:{value:0},shock:{value:0},dark:{value:0},pose:{value:matrices}, wool:{value:wool}, strike:{value:new T.Vector2()}, sleep:{value:0}, laugh:{value:0}, flash:{value:0}};
  const mesh = new T.Mesh(parts[0].solid[0], new T.ShaderMaterial({
    uniforms:u, vertexColors:true,
    vertexShader:`
    uniform mat4 pose[${bones.length}];
    uniform float laugh,shock;
    uniform vec2 plates;
    attribute vec2 _kj;
    varying vec3 vC,vP,vN,rest,eye;
    varying float kind;
    void main(){
      int joint=int(_kj.y+.5);
      mat4 m=pose[joint];
      vec3 point=position;
      // Keep the round shoulder inside each cap when the gold shatters.
      float bare=0.;
      vec3 localN=normal;
      if(joint==${bones.indexOf(joints.shoulderL)} || joint==${bones.indexOf(joints.shoulderR)}){
        bare=1.-(point.x<0.?plates.x:plates.y);
        vec3 centre=vec3(sign(point.x)*6.15,-3.46,0.);
        vec3 d=point-centre;
        localN=mix(normal,normalize(d),bare);
        point=centre+mix(d,normalize(d)*2.56,bare);
      }
      // A hammered kite clasp, with the original chased gold bevels.
      if(joint==${bones.indexOf(joints.heart)}){
        vec2 d=point.xy-vec2(0.,-6.62);
        d*=1.08*length(d)/max(.001,abs(d.x)+abs(d.y));
        point.xy=vec2(d.x,d.y*1.14-6.62);
      }
      // Lift the cheek pads and the ends of the moustache together.
      if(joint==${bones.indexOf(joints.neck)}){
        float fluff=smoothstep(1.98,3.5,length(point.xy));
        point.xy+=point.xy*vec2(.56,.65)*fluff*shock;
        float x=abs(point.x), front=smoothstep(.95,1.74,point.z);
        float cheek=front*smoothstep(.27,.96,x)*(1.-smoothstep(1.48,2.,x))
                   *(1.-smoothstep(.19,.8,abs(point.y+.47)))*laugh;
        point.y+=.31*cheek;
        point.z+=.13*cheek;
        point.x+=sign(point.x)*(.13*cheek+smoothstep(1.44,2.44,x)*.26*laugh);
        point.y+=smoothstep(.36,.79,point.y)*front*.17*laugh;
      }
      // Press the sleeping eyelids into two high arcs above the cheeks.
      if(joint==${bones.indexOf(joints.lidL)} || joint==${bones.indexOf(joints.lidR)}){
        float happy=smoothstep(.12,.77,laugh);
        float span=(abs(point.x)-.88)/.66;
        point.y+=happy*(.39-.53*span*span+.42*(point.y-.13*span*span));
        point.z+=happy*.31;
      }
      // Open the centre without stretching the upturned corners.
      if(joint==${bones.indexOf(joints.laugh)}){
        float depth=point.y+1.27-.34*point.x*point.x;
        point.y+=laugh*(1.65*depth-.04-.096*point.x*point.x);
      }
      vP=(m*vec4(point,1.)).xyz;
      mat3 axes=mat3(m);
      vec3 scale=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
      vN=normalize(axes*(localN/max(scale,vec3(.00001))));
      eye=cameraPosition-(modelMatrix*vec4(vP,1.)).xyz; vC=mix(color,vec3(.86,.31,.16),bare);
      kind=bare>.5?${id('shell')}:_kj.x; rest=position;
      if(joint==${bones.indexOf(joints.neck)}){
        float soot=(1.-smoothstep(.34,1.14,length((point.xy-vec2(0.,-.69))*vec2(.64,.9))))*smoothstep(1.16,1.75,point.z);
        vC=mix(vC,vec3(.005,.003,.009),soot*shock);
      }
      if(joint==${bones.indexOf(joints.laugh)}){
        float tongue=1.-smoothstep(.24,.57,length(vec2(position.x,1.96*(point.y+1.56))));
        vC+=laugh*tongue*vec3(.49,.048,.061);
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
    }`,
    fragmentShader:`
    uniform vec2 strike;
    uniform sampler2D wool;
    uniform float flash,sleep,dark,charged;
    varying vec3 vC,vP,vN,rest,eye;
    varying float kind;
    void main(){
      vec3 n=normalize(vN), L=normalize(vec3(-.72,.92,.44)), V=normalize(eye);
      float l=dot(n,L), rim=pow(1.-clamp(dot(n,V),0.,1.),3.), spec=max(0.,dot(n,normalize(L+V)));
      float s=dot(vP.xy-strike,vP.xy-strike);
      float mat=floor(kind+.5);
      vec3 c=vC*(vec3(.36,.31,.53)+vec3(1.13,.97,.73)*smoothstep(-.4,.95,l));
      if(abs(mat-${id('snow')})<.1){
        vec4 a=texture2D(wool,rest.xy*.24+rest.z*.09);
        float d=.4*l+.32*a.a+.26*a.z+.21*(a.g-a.r);
        c=mix(vec3(.246,.325,.543),vec3(1.095,.985,.93),smoothstep(-.17,1.,d))*(.45+.7*vC.b);
        c*=smoothstep(.0,.32,vC.b);
      }else if(abs(mat-${id('lamp')})<.1){
        c=vec3(.69,.24,.046)*(.92+.67*l)+vec3(1.,.75,.26)*(.8*rim+1.6*pow(spec,12.));
      }else if(abs(mat-${id('ember')})<.1 || abs(mat-${id('cool')})<.1){
        c=abs(mat-${id('cool')})<.1 ? mix(vC,vec3(.65,.94,1.),.54) : vec3(3.42,2.33,1.08)*(1.-sleep*.59);
      }else if(abs(mat-${id('cloth')})<.1){
        c+=vec3(.073,.021,.015)+vec3(.13,.046,.017)*pow(spec,8.);
      }else if((mat>.5 && mat<2.5)||abs(mat-${id('gold')})<.1){
        c+=vec3(1.,.72,.32)*(.25*rim+1.25*pow(spec,29.)+.14*smoothstep(.35,.47,n.y));
      }else if(abs(mat-${id('shell')})<.1){
        c+=vec3(.071,.016,.026)+.14*pow(spec,12.)+sleep*vec3(.22,.15,.103);
      }
      c=mix(c,vec3(.44,.263,.291),.121);
      c+=vec3(.68,.32,.14)*rim*max(l+.16,0.);
      vec3 bolt=normalize(vec3(-vP.x*.49,15.2-vP.y,-1.7-vP.z));
      float shine=max(0.,dot(n,bolt))*(.5+.5*smoothstep(3.,12.,vP.y));
      c*=mix(vec3(1.),vec3(.24,.32,.61)+shine*(.4+charged*vec3(1.23,.81,.34)),dark);
      c+=vec3(.89,.6,.21)*rim*charged*shine;
      gl_FragColor=vec4(mix(c,vec3(2.,1.74,1.37),flash*exp(-s*.42)),1.);
    }`
  }));
  mesh.frustumCulled=false;
  root.add(mesh);
  function child(name,parent) {
    const b=joints[name];
    b.parentBone=parent;
    b.position.sub(parent.bind);
    return b;
  }
  function apply(b) {
    b.updateMatrix();
    if(b.parentBone) b.matrix.premultiply(b.parentBone.matrix);
  }
  function finish(lod) {
    mesh.geometry=parts[lod].solid[0];
    for(let i=0;i<bones.length;i++) matrices[i].multiplyMatrices(bones[i].matrix,bones[i].inverse);
  }
  return {j:joints,child,apply,finish,u};
}
