import * as T from 'three';
import {smooth,lerp,clamp01} from './kit.js';
const {sin,cos,PI,max,min,exp}=Math;

// The dry face and wet bark share a skin. Bind-space height follows the grain
// even when the neck is curled. One material variant, warmed with the bough.
export function sapMaterial(f) {
  const state=new T.Vector4(-2,0,0,0), m=f.mesh.material, standard=m.onBeforeCompile;
  const index=name=>f.joints.findIndex(j=>j.name===name)+'.0';
  m.customProgramCacheKey=()=> 'cedar-wind';
  m.onBeforeCompile=shader=>{
    standard(shader);
    shader.uniforms.uSap={value:state};
    shader.vertexShader=shader.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vWood;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWood=_kj.y;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>', '#include <common>\nflat varying float vWood; uniform vec4 uSap;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if(vWood==${index('n0')}) {
        float t=clamp(vP.y/12.,0.,1.);
        float pulse=max(0.,1.-abs(t-uSap.x)*6.);
        float seam=smoothstep(.57,.98,sin(vP.y*1.94+vP.x*6.8+vP.z*4.));
        gl_FragColor.rgb+=vec3(.31,.89,1.)*(pulse*pulse*uSap.y*(.27+.68*seam)+uSap.w*(.081+.46*seam)*smoothstep(t-.08,t+.18,uSap.w*1.24));
      }
      if(vWood==${index('jaw')} || vWood==${index('maxilla')})
        gl_FragColor.rgb *= mix(vec3(1.),vec3(.24,.31,.32),uSap.z);
      if(vWood==${index('tip')} && ki==13) gl_FragColor.rgb=vec3(.27,.75,.93);
      if(vWood==${index('bud')}) gl_FragColor.rgb=vec3(.23,.66,.85);
      if(vWood>=${index('petal0')} && vWood<=${index('petal5')}) {
        float shoot=mod(vWood-${index('petal0')},2.);
        float ridge=1.-smoothstep(.0,.073,abs(vP.x));
        vec3 blade=gl_FragColor.rgb*mix(.68,.46,shoot);
        vec3 rim=mix(vec3(.48,.57,.45),vec3(.09,.32,.23),shoot);
        gl_FragColor.rgb=blade+rim*smoothstep(.35,1.24,vP.y)+ridge*vec3(.15,.23,.17);
      }
      `);
  };
  return state;
}

// The wave and the growth increment use the same normalized clock.
export function knot(n,h,i,change,fallen,elapsed) {
  const {J,d,light,sap}=n;
  const raw=fallen?0:clamp01(1-h.cut/h.long);
  const progress=change?clamp01((raw-.47-.038*i)/(.45+.002*i)):raw;
  const u=n.progress=n.retreat>0?lerp(n.retreat,progress,smooth(0,.12,elapsed/(fallen?TUNE.boss.reel:h.long))):progress;
  const seal=smooth(.018,.24,u), open=smooth(.6,.88,u), rise=smooth(.25,.68,u);
  const pass=u<.403?(u-.235)/.168:u<.523?(u-.403)/.12:(u-.523)/.093;
  sap.x=1.36*pass-.18;
  sap.y=smooth(.22,.27,u)*smooth(.64,.59,u);
  const swell=smooth(.32,.414,u)+smooth(.463,.532,u)+smooth(.56,.62,u);
  const flush=sap.y*smooth(.5,.91,pass)*smooth(1,.92,pass);
  const kick=(1-smooth(.61,1,u))*smooth(0,.132,n.age)*
    (1+.31*sin((n.age-.06)*27)*exp(-max(0,n.age-.12)*6));
  const whip=n.whip;
  d.x+=kick*(-Math.tanh(d.x*.41)*(1.23-.43*rise)+whip*2.7);
  d.y+=kick*((d.y>6?.65:1.55)-.77*seal+1.12*rise+.31*sin(n.age*36)*exp(-n.age*5)+whip*1.65);
  d.z+=kick*(.24*seal-.16);
  J.tip.rotation.set(1.09-.76*seal,.23*seal,-n.spin*(.92+.24*seal-.26*rise),'ZXY');
  J.tip.scale.setScalar((1.28+.18*rise+.12*flush)*(1-smooth(.74,.97,u)));
  J.bud.scale.set(.42+.31*rise,.39+.33*rise,.42+.31*rise).multiplyScalar(1-.91*open);
  for(let k=0;k<6;k++){
    const petal=n.petals[k], turn=k*PI/3, edge=k%2;
    const spread=smooth(.59+.026*k,.727+.023*k,u);
    petal.rotation.set(1.38*(1-seal)-.07+edge*.18*seal+spread*1.74,turn+seal*1.13+rise*1.85,.13*seal+.22*edge*rise-.15*spread,'YXZ');
    petal.scale.set(.4+.63*seal+.39*rise,.25+.28*seal+.105*swell+.105*rise-.26*spread-.18*edge*seal,.45+.52*seal+.51*rise-.35*spread);
  }
  light.material.opacity=lerp(.24+.27*flush+.08*rise,.215*n.release,open);
}

export function sprout(n) {
  const {J,progress:u}=n;
  const length=smooth(.59,.868,u), breadth=smooth(.66,.91,u), collar=smooth(.753,.933,u);
  const wake=smooth(.88,.965,u), teeth=smooth(.902,1,u);
  const toss=smooth(.875,1,u);
  const shake=sin(PI*3.5*toss)*sin(PI*toss);
  // Start folded inside the closed knot. Extend the snout before the cheeks.
  J.head.position.lerp(J.tip.position,1-length);
  J.head.scale.x*=.14+.86*length;
  J.head.scale.y*=.15+.85*breadth;
  J.head.scale.z*=.13+.87*breadth;
  J.maxilla.rotation.z*=teeth; J.jaw.rotation.z*=teeth;
  J.jaw.rotation.z-=.28*sin(PI*teeth);
  J.head.rotation.z+=n.spin*((1-length)*.49+.46*shake);
  J.head.rotation.y+=.39*shake;
  J.wind.scale.multiplyScalar(teeth);
  J.eye.scale.y*=smooth(.85,.935,u);
  J.mane.rotation.z+=1.2*(1-collar);
  J.mane.scale.multiplyScalar(.16+.84*collar);
  J.antler.rotation.z=.92*(1-wake);
  J.flower.rotation.z=1.23*(1-wake);
  J.antler.scale.multiplyScalar(.06+.94*wake+.12*sin(PI*wake));
  J.flower.scale.multiplyScalar(.08+.92*wake);
  n.sap.z=1-smooth(.654,.928,u);
}

export function pulse(n) {
  const {sap,rings}=n;
  if(sap.y<=0) return;
  for(let j=0;j<=16;j++){
    const v=rings[j].scale, k=1+.48*sap.y*smooth(.198,0,Math.abs(j/16-sap.x));
    v.x*=k; v.z*=k;
  }
}
