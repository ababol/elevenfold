export const light = '#d8ff9a';
export const clips = {
  asleep: {time:5, loop:true}, wake: {time:1.5}, idle: {time:6, loop:true},
  charge: {time:1.2}, fire: {time:1, loop:true}, spent: {time:1},
  'spent-loop': {time:4, loop:true}, dark: {time:1.2}
};
const step = (a,b,t) => {
  const x = Math.min(1, Math.max(0, (t-a)/(b-a)));
  return x*x*(3-2*x);
};
const rad = Math.PI/180, tau = 2*Math.PI;
// Positions on the open fan, in order around the bud, starting just left of noon.
const direction = [102,141,178,215,320,53];
const reach = [1.29,1.35,1.33,1.24,1.145,1.22];
const setback = [.085,-.25,.21,.08,-.40,-.035];
const drift = [12,10,6,-3,-9,16];
const cup = [32,38,33,32,33,38], tired = [20,24,39,42,39,24];
export function pose(J, clip, t, o={}) {
  const S = (a,b) => step(a,b,t), pulse = (a,b,c) => S(a,b)-S(b,c);
  let tilt=0, recoil=0, gaze=0, glance=0, blink=0, power=1, sap=0, sag=0, wilted=0;
  if (clip==='asleep') {
    tilt = 63+2*Math.sin(t*tau/5);
    power = 0;
  }
  if (clip==='wake') {
    tilt = 63-6*pulse(0,.23,.47)-67*S(.31,1.08)+4*S(1.08,1.5);
    power = S(.72,.96);
  }
  if (clip==='idle') {
    glance = -.22*(S(1.2,1.58)-S(2.15,2.77));
    gaze = -.14*(S(1.24,1.55)-S(2.15,2.74));
    blink = pulse(3.84,4,4.27);
  }
  if (clip==='charge') sap = t;
  if (clip==='fire') {
    sap = 1.2;
    recoil = -.102*pulse(0,.1,.97);
  }
  if (clip==='spent'||clip==='spent-loop') {
    sag = clip==='spent' ? S(.15,.96) : 1;
    tilt = -21*sag;
    glance = -.09*sag;
    power = clip==='spent' ? 1-.64*S(.02,.35) : .36+.28*Math.sin(t*tau/4);
    sap = clip==='spent' ? 1.2*(1-S(.1,.45)) : 0;
  }
  if (clip==='dark') {
    wilted = S(.27,1.2);
    tilt = -60*wilted;
    power = 1-S(0,.24);
  }
  J.bow.rotation.z = tilt*rad;
  J.bow.position.x = recoil;
  J.bow.scale.setScalar(1-.17*wilted);
  J.gaze.rotation.set(0,gaze,glance);
  J.halo.scale.setScalar(.001+.999*step(.68,1,power));
  J.spark.scale.setScalar(.001+.999*step(0,.7,power));
  for (let i=0;i<3;i++) {
    J['sap'+i].scale.setScalar(.001+.999*step(i*.26,i*.26+.2,sap));
  }
  for (let i=0;i<6;i++) {
    const j=J['petal'+i], fold=J['fold'+i], a=i*tau/6;
    const lag=i%2 ? 0 : .085;
    let open=1-step(0,.61,blink), seal=step(.48,1,blink), wind=0, droop=0, spring=0;
    if (clip==='asleep') { open=0; seal=1; }
    if (clip==='wake') {
      seal=1-S(.36+lag,.9+lag);
      open=S(.69+lag,1.15+lag);
      spring=pulse(.91+lag,1.15+lag,1.41+lag);
    }
    if (clip==='charge') open=1-S(.15+lag,1.03);
    if (clip==='fire') {
      wind=S(0,.14+lag*.45)-S(.85-lag*.28,1);
      open=wind;
    }
    if (clip==='spent'||clip==='spent-loop') {
      open=0;
      droop=clip==='spent' ? S(.15+lag,.85+lag) : 1;
    }
    if (clip==='dark'&&i!==0) {
      open=1-S(.11+lag,.72+lag);
      seal=S(.5+lag,1.08+lag);
    }
    // First unseal as a cup. Then roll each broad face out to the same inclined plane.
    const angle=(cup[i]+(tired[i]-cup[i])*droop)*(1-seal);
    j.rotation.set(a,0,angle*rad,'XYZ');
    const flutter=wind*Math.sin(tau*(10*t+i*.25));
    const sweep=direction[i]+wind*drift[i]+flutter*1.6;
    const yaw=(i===4 ? 13 : i===2 ? 19 : 30)*rad;
    fold.rotation.set((i===0||i===1 ? 90 : -90)*rad,yaw,sweep*rad,'YZX');
    j.quaternion.slerp(fold.quaternion,open);
    fold.rotation.set(-a,0,0,'XYZ');
    const lower=i===3 ? .19*step(1,21,angle) : 0;
    // Seat the narrow root inside the pearl. Stagger the two whorls in depth.
    const short=i===3||i===4;
    const radius=reach[i]+spring*(short ? 0 : .026)-wind*(i===4 ? .19 : short ? .07 : .015);
    const seat=short ? .26 : .30;
    const along=seat*Math.cos(sweep*rad), up=seat*Math.sin(sweep*rad);
    const depth=setback[i];
    const tuck=1-(i>=2&&i<=4 ? .92 : .24)*open*(1-open);
    j.scale.set(((1-lower)*(1-open)+(radius-seat)/1.06*open)*tuck,1-.66*open,
                1+(short ? -.06 : -.045)*open);
    // The near pair peel towards the viewer as they pass the equator.
    const peel=4*open*(1-open);
    j.position.set(open*(along*Math.cos(yaw)+depth*Math.sin(yaw))+(i===0 ? .12*peel : 0),
                   up*open-peel*(i===1 ? .17 : 0),
                   open*(depth*Math.cos(yaw)-along*Math.sin(yaw))+peel*(i===2 ? .12 : i===1 ? .40 : 0));
  }
}

// One shaft of light, two soft ends, and a single batch of windblown seeds.
export function makeBeam(T) {
  const group=new T.Group(), delta=new T.Vector3(), X=new T.Vector3(1,0,0);
  const settings={transparent:true, blending:T.AdditiveBlending, depthWrite:false, depthTest:false, toneMapped:false};
  const uniforms={tint:{value:new T.Color(light)}, force:{value:0}, time:{value:0}, reach:{value:0}};
  function luminous(geometry,falloff) {
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      ...settings, uniforms,
      vertexShader:`
        varying vec3 N, V, axis;
        varying float along;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          V=-p.xyz;
          axis=normalize(modelViewMatrix[0].xyz);
          N=normalMatrix*normal;
          along=position.x;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 N, V, axis;
        varying float along;
        uniform vec3 tint;
        uniform float force,time,reach;
        void main(){
          float f=clamp(dot(normalize(N),normalize(V)),0.,1.);
          float r=sqrt(max(0.,1.-f*f));
          ${falloff}
          gl_FragColor=vec4(tint*energy,force);
          #include <colorspace_fragment>
        }`
    }));
    group.add(mesh);
    return mesh;
  }
  const cylinder=new T.CylinderGeometry(.31,.31,1,24,1,true);
  cylinder.rotateZ(-Math.PI/2);
  cylinder.translate(.5,0,0);
  const ray=luminous(cylinder,`
    vec3 side=normalize(V-axis*dot(V,axis));
    r=abs(dot(normalize(N),cross(side,axis)));
    float wave=pow(max(0.,.5+.5*cos(along*reach*1.7-time*19.)),6.);
    float energy=(1.-smoothstep(.13,.25+.12*wave,r))*3.1
                +(.25+.35*wave)*pow(max(0.,1.-r),3.);
  `);
  const orb=new T.SphereGeometry(1,18,12);
  const bloom=`
    float energy=4.*(1.-smoothstep(.13,.33,r))+.85*pow(max(0.,1.-r),3.);
  `;
  const source=luminous(orb,bloom), burn=luminous(orb,bloom);
  // The target is often inside a creature. Keep the impact on its visible surface.
  ray.renderOrder=1;
  burn.renderOrder=3;
  const seed=new T.OctahedronGeometry(1);
  const seeds=new T.InstancedMesh(seed,new T.MeshBasicMaterial({...settings,color:light}),26);
  seeds.frustumCulled=false;
  seeds.renderOrder=2;
  group.add(seeds);
  const stamp=new T.Object3D();
  function place(i,x,y,z,angle,lean,size,width) {
    stamp.position.set(x,y,z);
    stamp.rotation.set(angle,0,lean);
    stamp.scale.set(size,width,width*.74);
    stamp.updateMatrix();
    seeds.setMatrixAt(i,stamp.matrix);
  }
  return {group,update(from,to,t,k) {
    group.visible=k>0;
    if (!group.visible) return;
    group.position.copy(from);
    delta.copy(to).sub(from);
    const length=delta.length(), swell=Math.sqrt(k);
    group.quaternion.setFromUnitVectors(X,delta.normalize());
    uniforms.force.value=k;
    uniforms.time.value=t;
    uniforms.reach.value=length;
    ray.scale.set(length,swell,swell);
    source.scale.setScalar((.50+.035*Math.sin(32*t))*swell);
    burn.position.x=length;
    burn.scale.setScalar((.72+.04*Math.cos(35*t))*swell);
    seeds.material.opacity=.92*k;
    for (let i=0;i<26;i++) {
      const a=i*1.77+t*(i%2 ? 1.4 : -1.7);
      if (i<12) {
        const u=(i*.618034+10*t/Math.max(4,length))%1;
        const w=Math.sin(u*Math.PI)*swell;
        const r=(.18+.28*Math.sin(i+u*5)**2)*w;
        place(i,u*length,r*Math.cos(a),r*Math.sin(a),a,.31*Math.cos(i+u*6),.21*w,.067*w);
      } else {
        const landing=i>=18, u=(i*.618034+2.25*t)%1;
        const r=(.09+u*(landing ? .72 : .34))*swell;
        const w=Math.sin(u*Math.PI)*swell;
        const x=landing ? length-.21*u : .44*u;
        place(i,x,r*Math.cos(a),r*Math.sin(a),a,landing ? 1.25+.7*u : .57,.26*w,.081*w);
      }
    }
    seeds.instanceMatrix.needsUpdate=true;
  }};
}
