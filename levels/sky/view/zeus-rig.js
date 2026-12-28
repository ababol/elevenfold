// One drawing for the whole giant. Each carved piece has its own bind origin.
import * as T from 'three';
import {loadGlb} from './glb.js';
import {KINDS} from './mat.js';
import {S,shared} from './kit.js';

// The figure is scaled once. Convert rule pixels to its local metres here.
export const KING_SCALE=1.4, KING_PX=S/KING_SCALE;
export const kingX=x=>x*KING_PX;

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
  // Keep the body in one draw. Trim the submerged arms off both ends
  // of the index buffer when the crown becomes the platform.
  const heart=bones.indexOf(joints.heart);
  const section=parts[0].joints.map(({name})=>{
    const side=name.includes('L')?-1:1;
    if(/^(cloak|shoulder)/.test(name))return 2+side*2;
    if(/^(upper|elbow|palm|wrist|digit|thumb)/.test(name))return 2+side;
    return 2;
  });
  for(const part of parts){
    const geometry=part.solid[0], indices=geometry.index, ids=geometry.attributes._kj;
    if(geometry.userData.ends)continue;
    const ordered=[[],[],[],[],[]];
    for(let i=0;i<indices.count;i+=3){
      const joint=ids.getY(indices.getX(i));
      if(joint!==heart)ordered[section[joint]].push(indices.getX(i),indices.getX(i+1),indices.getX(i+2));
    }
    let used=0;
    geometry.userData.ends=ordered.map(group=>{
      indices.array.set(group,used);
      return used+=group.length;
    });
    geometry.setDrawRange(0,used);
  }
  const shown=new Uint8Array(5);
  const u = {climb:{value:0},ramp:{value:new T.Vector4()},wreath:{value:new T.Vector2()},crown:{value:0},drop:{value:0},pose:{value:matrices}, wool:{value:wool}, sun:{value:new T.Vector4()}, sleep:{value:0}, laugh:{value:0}, flash:{value:0}};
  u.combing={value:0};
  u.browLift={value:0};
  const mesh = new T.Mesh(parts[0].solid[0], new T.ShaderMaterial({
    uniforms:u, vertexColors:true,
    vertexShader:`
    uniform mat4 pose[${bones.length}];
    uniform float laugh,drop,crown,sleep,combing,browLift;
    uniform vec4 ramp;
    uniform vec2 wreath;
    attribute vec2 _kj;
    varying vec3 vC,vP,vN,rest,eye;
    varying float kind;
    void main(){
      int joint=int(_kj.y+.5);
      mat4 m=pose[joint];
      vec3 point=position;
      if(joint==${bones.indexOf(joints.torso)}){
        point.y-=drop*15.;
      }
      // Lift the cheek pads and the ends of the moustache together.
      if(joint==${bones.indexOf(joints.neck)}){
        if(abs(_kj.x-${id('brass')})<.1||abs(_kj.x-${id('ember')})<.1){
          point.z+=.67+crown*(.51+.19*abs(point.x));
          point.y-=.09+crown*(.04+.3*(point.y-1.));
          point.x*=1.-.15*crown;
          point.y+=wreath.x+wreath.y*point.x;
        }
        float x=abs(point.x), front=smoothstep(.95,1.74,point.z);
        // Sink the three umber cheek creases under the skin as the lids close.
        if(abs(_kj.x-${id('enamel')})<.1&&point.y>-.51&&point.y<.24)point.z-=.68*sleep;
        // Keep the carved smile thin when the lids close.
        if(point.y<-.71&&point.z>1.89&&x<1.11){
          float lip=sleep*smoothstep(-1.52,-1.27,point.y)*(1.-smoothstep(-.97,-.71,point.y));
          point.y+=lip*(.36*x*x-.71*(point.y+1.08)-.095);
        }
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
        point.y+=laugh*(1.65*depth-.04-.096*point.x*point.x)-.27*(1.-laugh)*point.x*point.x;
      }
      if(joint==${bones.indexOf(joints.teeth)})point.y-=.32*point.x*point.x;
      if(joint==${bones.indexOf(joints.shoulderL)}||joint==${bones.indexOf(joints.shoulderR)}){
        float h=point.y+3.46;
        point.y+=ramp.w*(.42+.44*max(-h,0.));
      }
      // Roll the proximal ring into the round deltoid. Both surfaces
      // share the radial normal where the upper arm emerges.
      bool upper=joint==${bones.indexOf(joints.upperL)}||joint==${bones.indexOf(joints.upperR)};
      vec3 delta=vec3(0.);
      float join=0.;
      if(upper){
        float side=sign(point.x);
        vec3 root=vec3(side*${joints.upperR.bind.x},${joints.upperR.bind.y},${joints.upperR.bind.z.toFixed(5)});
        vec3 offset=point-root;
        float along=dot(offset,vec3(side*.55,-.68,.39));
        point-=offset*.22*ramp.w*(1.-smoothstep(.3,1.,along));
        delta=mat3(m)*(point-root);
        join=ramp.w*(1.-smoothstep(.38,1.85,along));
      }
      vP=(m*vec4(point,1.)).xyz;
      // Fit the near side of the stroke between the wool and the runner.
      // Keep the depth order of the knuckles, cuff and elbow.
      if(point.x*combing>0.&&abs(point.x)>3.4){
        vP.z=min(vP.z+1.36*smoothstep(-3.2,-1.3,vP.z),.17+.068*vP.z);
      }
      // Only the upper contour presses against the walkable plane. Project
      // the plane from z=0 so the edge meets her soles at either reach.
      bool plate=joint==${bones.indexOf(joints.shoulderL)}||joint==${bones.indexOf(joints.shoulderR)};
      bool arm=upper
            ||joint==${bones.indexOf(joints.elbowL)}||joint==${bones.indexOf(joints.elbowR)};
      if((arm||plate)&&point.x*ramp.x>0.&&ramp.y>0.){
        float top=${ARM.top*KING_PX}, edge=${ARM.end*KING_PX};
        vec3 cam=(cameraPosition-modelMatrix[3].xyz)/${KING_SCALE.toFixed(5)};
        float slope=plate&&ramp.x*vP.x<edge?0.:ramp.z;
        float y=top-slope*(ramp.x*vP.x-edge);
        y+=vP.z/cam.z*(cam.y-top+slope*(cam.x*ramp.x-edge));
        float gap=y-vP.y;
        vP.y=mix(vP.y,y-max(0.,gap-.13*smoothstep(-1.,0.,-gap)),smoothstep(.62,1.,ramp.y));
      }
      // Only the hair and face flatten against the walkable crown.
      if(abs(position.x)<3.4||position.y>-.9)vP.y-=crown*max(0.,vP.y-browLift-${HAIR.high*KING_PX-.77})*.91;
      mat3 axes=mat3(m);
      vec3 scale=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
      vN=normalize(axes*(normal/max(scale,vec3(.00001))));
      if(join>0.)vN=normalize(mix(vN,normalize(delta),join));
      // Across the straightened right-hand slope, light both elbow rings
      // from one rounded section instead of the two overlapping end caps.
      if(arm&&ramp.x>0.&&ramp.y>.85&&point.x>0.){
        vec3 elbow=(pose[${bones.indexOf(joints.elbowR)}]*vec4(${joints.elbowR.bind.toArray().map(x=>x.toFixed(5)).join(',')},1.)).xyz;
        vec3 axis=normalize(vec3(1.,-ramp.z,0.)), offset=vP-elbow;
        float along=dot(offset,axis);
        float blend=smoothstep(.85,1.,ramp.y)*(1.-smoothstep(.72,2.1,abs(along)));
        vec3 radial=offset-axis*along;
        vN=mix(vN,radial/max(.01,length(radial)),blend);
      }
      eye=cameraPosition-(modelMatrix*vec4(vP,1.)).xyz; vC=color; kind=_kj.x; rest=position;
      // The sculpted shoulder plates share the gold rims and indigo stripe of the cups.
      if(plate){
        if(color.b>color.r){
          kind=${id('enamel')};
          vC=vec3(.035,.035,.126);
        }else{
          kind=${id('gold')};
          vC=vec3(.98,.421,.041)*(.93+.19*color.r);
        }
      }
      if(joint==${bones.indexOf(joints.laugh)}){
        float tongue=1.-smoothstep(.24,.57,length(vec2(position.x,1.96*(point.y+1.56))));
        vC+=laugh*tongue*vec3(.49,.048,.061);
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
    }`,
    fragmentShader:`
    uniform vec4 sun;
    uniform sampler2D wool;
    uniform float flash,sleep,climb,combing;
    varying vec3 vC,vP,vN,rest,eye;
    varying float kind;
    void main(){
      vec3 n=normalize(vN), L=normalize(vec3(-.72,.92,.44)), V=normalize(eye);
      float l=dot(n,L), rim=pow(1.-clamp(dot(n,V),0.,1.),3.), spec=max(0.,dot(n,normalize(L+V)));
      if(abs(kind-${id('gold')})<.1){
        vec3 plate=mix(vec3(.21,.054,.012),vC,smoothstep(-.56,.84,l))
          +vec3(.53,.32,.068)*pow(spec,12.);
        gl_FragColor=vec4(plate,1.);
        return;
      }
      float s=dot(vP.xy-sun.xy,vP.xy-sun.xy);
      vec3 c=vC*(vec3(.36,.31,.53)+vec3(1.13,.97,.73)*smoothstep(-.4,.95,l));
      if(abs(kind-${id('snow')})<.1){
        vec4 a=texture2D(wool,rest.xy*.24+rest.z*.09);
        float d=.4*l+.24+.09*a.a+.07*a.z+.045*(a.g-a.r);
        c=mix(vec3(.29,.265,.413),vec3(1.,.925,.84),smoothstep(-.17,1.,d))*(.45+.7*vC.b);
      }else if(abs(kind-${id('lamp')})<.1){
        c=vC*(.16+sun.w*4.)+vec3(2.,1.4,.7)*sun.w*exp(-s*10.);
      }else if(abs(kind-${id('ember')})<.1 || abs(kind-${id('cool')})<.1){
        c=abs(kind-${id('cool')})<.1 ? mix(vC,vec3(1.,.93,.89),.91) : vec3(1.,.57,.14)*(1.-sleep*.42);
      }else if(abs(kind-${id('cloth')})<.1){
        c+=vec3(.073,.021,.015)+vec3(.13,.046,.017)*pow(spec,8.);
      }else if(kind>.5 && kind<2.5){
        c+=vec3(1.,.72,.32)*(.25*rim+.29*pow(spec,29.)+.14*smoothstep(.35,.47,n.y));
      }else if(abs(kind-${id('shell')})<.1){
        c*=mix(vec3(1.),vec3(1.29,.61,.59),flash*(1.-smoothstep(1.6,3.,abs(rest.x)))); c+=vec3(.106,.036,.034)+.14*pow(spec,12.)+sleep*vec3(.22,.15,.103);
      }
      c=mix(c,vec3(.44,.263,.291),.121);
      c+=vec3(.68,.32,.14)*rim*max(l+.16,0.)+vec3(.31,.61,1.3)*sun.w/(1.+.093*s+.36*abs(vP.z-sun.z));
      // Outside the face the carved hands share the light of the fitted arm.
      if(abs(kind-${id('shell')})<.1&&(abs(rest.x)>3.4||climb>0.)){
        // Carry the same grain around the bend from elbow to wrist.
        vec4 grain=texture2D(wool,vec2(rest.x+.38*rest.z,rest.y+.81*rest.z)*.43);
        float warm=smoothstep(-.55,1.,dot(n,normalize(vec3(-.57,.96,.46)))+.11*(grain.b-.5));
        float bounce=1.-smoothstep(.85,7.2,vP.y);
        bool face=abs(rest.x)<=3.4;
        if(!face)warm=mix(.18+.09*bounce,.91-.12*bounce,warm);
        vec3 skin=mix(vec3(.145,.039,.079),vec3(.776,.249,.129),warm);
        if(!face)skin+=bounce*vec3(.012,.006,.035)+.064*(grain.r-grain.g)*vec3(1.,.51,.49);
        float edge=pow(1.-abs(n.z),3.);
        skin+=(face?vec3(.37,.16,.075):vec3(.23,.12,.052))*edge*warm;
        skin+=.041*pow(max(0.,dot(n,normalize(vec3(-.42,.58,1.)))),14.);
        c=mix(c,skin,face?climb:1.);
      }
      // Keep the soft sky fill on the carved arm and cuff as they leave
      // the bank of mist behind the beard.
      if(rest.x*combing>0.&&abs(rest.x)>3.4){
        float air=smoothstep(-5.4,-2.7,vP.z);
        c=mix(c,vec3(.31,.245,.31),.147*air*abs(combing));
      }
      gl_FragColor=vec4(c,1.);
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
    // Flatten only the crown above the moving forehead, never the face.
    u.browLift.value=boss.phase===3&&boss.mode==='roar'?joints.neck.position.y-(HAIR.high*KING_PX-3.46):0;
    if(boss.phase!==2)u.combing.value=0;
    else u.combing.value*=1-.76*shared.uNight.value;
    mesh.geometry=parts[lod].solid[0];
    shown.fill(0);
    for(let i=0;i<bones.length;i++){
      const e=matrices[i].multiplyMatrices(bones[i].matrix,bones[i].inverse).elements;
      if(e[0]||e[1]||e[2]||e[4]||e[5]||e[6]||e[8]||e[9]||e[10])shown[section[i]]=1;
    }
    const ends=mesh.geometry.userData.ends;
    const start=shown[0]?0:shown[1]?ends[0]:ends[1];
    mesh.geometry.setDrawRange(start,ends[shown[4]?4:shown[3]?3:2]-start);
  }
  return {j:joints,child,apply,finish,u};
}
