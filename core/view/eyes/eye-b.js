export const clips = {
  asleep:{time:5,loop:true}, wake:{time:1.5}, idle:{time:6,loop:true},
  charge:{time:1.2}, fire:{time:1,loop:true}, spent:{time:1},
  'spent-loop':{time:4,loop:true}, dark:{time:1.2}
};
export const light = '#a8fff0';
const tau = Math.PI * 2;
const ease = (a,b,t) => {
  const x = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return x*x*(3-2*x);
};

export function pose(J, clip, t, o) {
  const e = (a,b) => ease(a,b,t);
  let lid = 2.34, lit = 1, gaze = 0, glance = -.32, tail = 0, lean = 0;
  let wings = 1, reach = 0, throwBack = 0, droop = 0, fall = 0, bow = 0, ember = 0;
  // Charge is the seam shared by fire and spent. Each second the bird
  // beats its wings once, gathering them for the next pulse.
  if (clip === 'asleep') {
    const breath = 1-Math.cos(t*tau/5);
    lid = 0; lit = 0; wings = 0;
    reach = .027*breath; tail = -.038*breath;
  } else if (clip === 'wake') {
    tail = .16*(e(.02,.23)-e(.25,.68));
    wings = e(.22,1.12) + .065*(e(.87,1.11)-e(1.11,1.46));
    reach = -.12*(e(.11,.29)-e(.29,.64));
    lit = e(.63,1.06);
    lid = .96*e(.48,.97)+1.51*e(.94,1.18)-.13*e(1.18,1.5);
  } else if (clip === 'idle') {
    const peek = e(1.32,1.57)-e(2.18,2.52);
    glance -= .23*peek; gaze = -.16*peek;
    lid *= 1-e(3.84,3.985)+e(4.035,4.31);
  } else if (clip === 'charge') {
    wings = 1-.54*e(.12,.93);
    reach = e(.36,1.05); tail = -.43*e(.17,.79);
    lid -= .55*e(.42,.99);
    lit = 1-.34*(e(0,.39)-e(.39,.92));
    ember = .98*(e(.025,.16)-e(.78,.95));
    lean = -.12*e(.04,.69);
  } else if (clip === 'fire' || clip === 'spent') {
    const fire = clip === 'fire', x = fire ? t%1 : 0;
    const kick = ease(0,.16,x)-ease(.795,1,x);
    const tremor = Math.sin(tau*x*9)*kick;
    throwBack = kick+.022*tremor;
    wings = .46 + .54*kick; reach = 1-kick;
    tail = -.43+.79*(ease(.035,.24,x)-ease(.83,1,x));
    lid = 1.79+.90*(ease(0,.1,x)-ease(.82,1,x))+.022*tremor;
    lean = -.12+.36*kick;
    if (!fire) {
      wings += .20*e(.03,.29)-.11*e(.36,.91);
      droop = e(.22,.96); reach = 1-e(.08,.52);
      lean += .31*e(.19,.89);
      lid += .36*e(0,.18)-.14*e(.23,.72);
      tail += .63*e(.16,1);
      lit = 1-e(.02,.36); ember = .89*e(.47,1);
      gaze = -.24*droop;
    }
  } else if (clip === 'spent-loop') {
    const breath = 1-Math.cos(t*tau/4);
    wings = .55; droop = 1; lid = 2.01; lit = 0; ember = .89+.04*breath;
    lean = .19; tail = .2; gaze = -.24;
  } else if (clip === 'dark') {
    lit = 1-e(0,.24); lid = 2.34*(1-e(.11,.57));
    wings = 1-e(.29,1.03); bow = e(.17,.91);
    lean = -.115*bow; tail = .24*e(.28,.99);
    fall = e(.45,1.2);
  }

  J.head.rotation.z = -.43*bow-.07*droop;
  J.head.position.set(.027*bow,-.102*bow-.039*droop,0);
  J.bill.scale.setScalar(1-.39*bow);
  J.gaze.rotation.set(0, glance*(1-.64*throwBack), gaze+.068);
  J.shine.scale.setScalar(Math.max(.001,lit));
  J.ember.scale.setScalar(Math.max(.001,ember));
  J.brow.rotation.z = lid;
  J.tail.rotation.z = tail;
  J.breast.rotation.z = lean;
  for (const s of [1,-1]) {
    const name = s>0 ? 'wingL' : 'wingR';
    const b = J[name], rest = o.rest[name].at;
    const hanging = s>0 ? fall : 0;
    const shelter = s<0 ? ease(.59,1.16,t)*bow : 0;
    const open = s>0 ? wings+(1-wings)*bow : wings;
    const fan = s>0 ? .385 : -.044;
    const rise = .188*open+.165*reach-.191*droop-.16*bow;
    const fold = ease(.04,.48,hanging);
    b.scale.set(1-.17*fold,1+.145*open-.11*droop-.152*bow-.266*fold,1-.10*fold);
    b.position.set(-.005*open+.168*throwBack+.264*hanging+.018*shelter,
      rest[1]+rise+.55*hanging,s*(.145*open+.06*reach+.077*bow+.14*hanging));
    b.rotation.set(s*(.086*open+.125*droop-.075*hanging),
      -s*(1.31*open+.205*throwBack+.47*droop-.18*bow-.55*hanging-.827*shelter),
      fan*open+.195*throwBack-.115*reach+.022*droop+1.98*hanging-.13*bow-.072*shelter,'ZXY');
  }
}
// A narrow shaft, travelling pairs of pressure waves and two soft flares.
// Local +X is the beam. The flare planes are expanded in view space.
export function makeBeam(T) {
  const group = new T.Group(), axis = new T.Vector3(1,0,0), ray = new T.Vector3();
  const common = {transparent:true, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending};
  const attach = (g,m) => {
    const mesh = new T.Mesh(g,m);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const shaft = (r,c) => {
    const g = new T.CylinderGeometry(r,r,1,16,1,true);
    g.rotateZ(-Math.PI/2); g.translate(.5,0,0);
    return attach(g,new T.MeshBasicMaterial({...common,color:c}));
  };
  const core = shaft(.052,'#f8fffc'), halo = shaft(.121,light), mist = shaft(.215,light);
  const flare = (size,hit) => attach(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    ...common,
    uniforms:{size:{value:size},strength:{value:0},ice:{value:new T.Color(light)},hit:{value:hit},time:{value:0}},
    vertexShader:`
      uniform float size; varying vec2 p;
      void main(){
        p=position.xy;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.xy+=size*p;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec3 ice; uniform float strength, hit, time; varying vec2 p;
      void main(){
        float r=length(p);
        float spoke=pow(max(0.,cos(7.*atan(p.y,p.x+.00001)+time*2.)),12.);
        float wave=fract(time*3.);
        float ring=1.-smoothstep(.01,.055,abs(r-.15-.61*wave));
        float hot=1.-smoothstep(.08,.26,r);
        float glow=pow(max(0.,1.-r),3.);
        float spark=spoke*(1.-smoothstep(.18,.95,r));
        gl_FragColor=vec4(mix(ice,vec3(1.),hot),strength*(glow+hot+hit*(.56*spark+.76*ring*(1.-wave))));
      }`
  }));
  const start = flare(.47,0), end = flare(.86,1);
  // Targets can be inside an enemy. Project just the burn over its skin.
  end.material.depthTest = false;
  end.renderOrder = 5;
  // Two depths of echo in one mesh. A slight cant keeps each hoop
  // elliptical even when the beam is exactly across the screen.
  const xyz=[], ids=[], wave=[];
  for(let i=0;i<8;i++){
    for(let j=0;j<20;j++) for(let h=0;h<6;h++){
      const a=j*tau/20, b=h*tau/6, r=1+.088*Math.cos(b);
      xyz.push(.088*Math.sin(b),r*Math.cos(a),r*Math.sin(a));
      wave.push(i);
      const u=i*120+j*6, v=i*120+(j+1)%20*6, k=(h+1)%6;
      ids.push(u+h,v+h,u+k,v+h,v+k,u+k);
    }
  }
  const hoops = new T.BufferGeometry();
  hoops.setIndex(ids);
  hoops.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  hoops.setAttribute('wave',new T.Float32BufferAttribute(wave,1));
  const u = {ice:{value:new T.Color(light)},span:{value:1},time:{value:0},power:{value:0}};
  attach(hoops,new T.ShaderMaterial({
    ...common, uniforms:u,
    vertexShader:`
      attribute float wave; uniform float span,time,power; varying float alpha;
      void main(){
        float echo=mod(wave,2.);
        float f=fract((floor(.5*wave)+time*2.6)/4.);
        float x=f*span-.31*echo;
        float gate=smoothstep(0.,.6,x)*smoothstep(0.,.6,span-x);
        float r=gate*power*(.25+.22*f)*(1.-.33*echo);
        vec3 p=r*position;
        p.x+=x+.48*p.z;
        alpha=power*gate*(.92-.36*echo);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform vec3 ice; varying float alpha;
      void main(){gl_FragColor=vec4(ice,alpha);}`
  }));
  return {group,update(from,to,t,k){
    ray.subVectors(to,from);
    const span=ray.length();
    group.visible=k>0 && span>.001;
    if(!group.visible) return;
    group.position.copy(from);
    group.quaternion.setFromUnitVectors(axis,ray.normalize());
    const pulse=1+.075*Math.sin(37*t);
    core.scale.set(span,k,k); core.material.opacity=k;
    halo.scale.set(span,pulse*k,pulse*k); halo.material.opacity=.47*k;
    mist.scale.set(span,k,k); mist.material.opacity=.145*k;
    u.time.value=t; u.span.value=span; u.power.value=k;
    start.position.x=Math.min(.09,span);
    end.position.x=span;
    const a=start.material.uniforms, b=end.material.uniforms;
    a.size.value=.49*k*pulse; b.size.value=.86*k*pulse;
    a.strength.value=b.strength.value=k;
    a.time.value=b.time.value=t;
  }};
}
