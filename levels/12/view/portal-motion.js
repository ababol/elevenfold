// By Astra 6.3: how the way home in paradise moves, and what shines in it (paradise.js).  s: t seconds, beat (two a second), near 0 to 1: she stands before it, go: seconds since she set off into it (-1: she has not), still: reduced motion
// The moon wakes up, then smiles with its eye as Sella passes.
function ease(x, a, b) {
  const u = Math.min(1, Math.max(0, (x-a)/(b-a)));
  return u*u*(3-2*u);
}
function swing(s) {
  const arrive = ease(s.near, .08, .83);
  const idle = s.still ? 0 : .128*Math.sin(s.beat*Math.PI/2)*(1-arrive);
  return idle + .10*arrive - .24*ease(s.go,.03,.35)
    + .445*ease(s.go,.35,.88) - .24*ease(s.go,.88,1.46);
}

export function pose(J, s, rest) {
  const arrive = ease(s.near, .08, .83);
  const happy = ease(s.go, .48, .85);
  // Overlap the two shapes and turn the lid while it's hidden.
  const open = ease(arrive,.04,.86)*(1-ease(happy,.27,.87));
  const lid = 1-ease(arrive,.26,.88)*(1-ease(happy,.23,.87));
  J.eye.scale.setScalar(.001+.999*open);
  J.lid.scale.setScalar(.001+.999*lid);
  J.lid.rotation.z = Math.PI*ease(happy,0,.23);
  J.pendant.rotation.z = swing(s);
}

export function makeLight(T, {map, view, LIGHTEN}) {
  const group = new T.Group();
  const level = {value:0}, fire = {value:0}, time = {value:0};
  const vertexShader = `varying vec2 v;
    void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  function plane(w,h,x,y,z,fragmentShader,add) {
    const m = new T.Mesh(new T.PlaneGeometry(w,h), new T.ShaderMaterial({
      ...(add ? LIGHTEN : {}), toneMapped:false, fog:false, vertexShader, fragmentShader,
      uniforms:{level,fire,time, tex:{value:map}, off:{value:map.offset}, rep:{value:map.repeat}}
    }));
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  plane(view.w,view.h,view.x,view.y,view.z+.012,`
    varying vec2 v;
    uniform sampler2D tex;
    uniform vec2 off,rep;
    uniform float level,fire,time;
    void main(){
      vec2 uv=vec2(.513,.51)+(v-.5)*vec2(.934,.975);
      uv.x+=.016*sin(time*.45)*smoothstep(.1,.65,v.y);
      vec3 c=texture2D(tex,off+rep*uv).rgb;
      vec2 p=(uv-vec2(.84,.141))*vec2(1.,1.4);
      float heat=exp(-68.*dot(p,p));
      c*=.81+.38*level;
      c+=vec3(1.,.38,.068)*fire*heat;
      gl_FragColor=vec4(c,1.);
    }`,false);
  const lantern = plane(.94,1.18,1.755,3.83,.24,`
    varying vec2 v;
    uniform float level;
    void main(){
      vec2 p=2.*v-1.;
      float f=max(0.,1.-dot(p,p));
      gl_FragColor=vec4(1.,.68,.22,f*f*level*.72);
    }`,true);
  const floor = plane(2.22,1.4,0,.088,.32,`
    varying vec2 v;
    uniform float fire,level;
    void main(){
      vec2 p=(v-vec2(.55,.96))*vec2(2.14,1.);
      float f=max(0.,1.-dot(p,p));
      gl_FragColor=vec4(1.,.52,.14,f*f*(.28+.38*level+.37*fire));
    }`,true);
  floor.rotation.x=-Math.PI*.5;
  // Light follows the inside wall and rolls onto the rounded lip.
  const xyz=[], uv=[], indices=[];
  const profile=[[-.42,-.017,0],[.22,-.017,.62],[.29,-.006,.69],
                 [.35,.031,.75],[.389,.091,.8],[.394,.166,.85],[.394,.31,1]];
  for(let i=0;i<=22;i++){
    const a=Math.PI*Math.min(20,Math.max(0,i-1))/20;
    const h=(i===0||i===22) ? .08 : 2.03;
    for(let k=0;k<profile.length;k++){
      const [z,d,u]=profile[k], r=1.075+d, n=xyz.length/3, p=n-profile.length;
      const y=h+r*Math.sin(a);
      xyz.push(r*Math.cos(a),y,z);
      uv.push(u,y/3.105);
      if(i&&k) indices.push(p-1,p,n,n,n-1,p-1);
    }
  }
  const wall=new T.BufferGeometry();
  wall.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  wall.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  wall.setIndex(indices);
  group.add(new T.Mesh(wall,new T.ShaderMaterial({
    ...LIGHTEN,toneMapped:false,fog:false,uniforms:{fire,level},vertexShader,
    fragmentShader:`varying vec2 v;
      uniform float fire,level;
      void main(){
        float hot=1.-smoothstep(.0,.68,v.y);
        vec3 c=mix(vec3(.24,.56,1.),vec3(1.,.51,.12),hot);
        float a=(.21+.26*level+.64*fire*hot)*(1.-smoothstep(.02,1.,v.x));
        gl_FragColor=vec4(c,a);
      }`
  })));
  return {group,update(s){
    const t=s.still ? 0 : s.t;
    const a=swing(s);
    lantern.position.set(1.755+.895*Math.sin(a),4.725-.895*Math.cos(a),.24);
    time.value=t;
    level.value=s.near+ease(s.go,.23,1.13);
    fire.value=(.29+.17*level.value+.88*ease(s.go,.39,1.16))*
      (1+.126*Math.sin(9*t)+.079*Math.sin(16*t));
  }};
}
