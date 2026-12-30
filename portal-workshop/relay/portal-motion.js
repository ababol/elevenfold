// The moon wakes up, then smiles with its eye as Sella passes.
function ease(x, a, b) {
  const u = Math.min(1, Math.max(0, (x-a)/(b-a)));
  return u*u*(3-2*u);
}
export function pose(J, s, rest) {
  const arrive = ease(s.near, .08, .83);
  const happy = ease(s.go, .51, .87);
  const open = arrive*(1-happy);
  J.eye.scale.setScalar(.001+.999*open);
  J.lid.scale.set(1-.999*open, 1-2*happy, 1-.999*open);
  J.pendant.rotation.z = (s.still ? 0 : .128*Math.sin(s.beat*Math.PI/2)*(1-arrive))
    + .115*arrive + .20*(ease(s.go,.17,.55)-ease(s.go,.55,1.04));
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
      vec2 uv=vec2(.5)+(v-.5)*.946;
      uv.x+=.021*sin(time*.45)*smoothstep(.1,.65,v.y);
      vec3 c=texture2D(tex,off+rep*uv).rgb;
      vec2 p=(uv-vec2(.84,.141))*vec2(1.,1.4);
      float heat=exp(-55.*dot(p,p));
      c*=.81+.38*level;
      c+=vec3(1.,.43,.095)*fire*heat;
      gl_FragColor=vec4(c,1.);
    }`,false);
  const floor = plane(2.22,1.4,0,.088,.32,`
    varying vec2 v;
    uniform float fire,level;
    void main(){
      vec2 p=(v-vec2(.55,.96))*vec2(2.14,1.);
      float f=max(0.,1.-dot(p,p));
      gl_FragColor=vec4(1.,.52,.14,f*f*(.31+.25*level+.21*fire));
    }`,true);
  floor.rotation.x=-Math.PI*.5;
  return {group,update(s){
    const t=s.still ? 0 : s.t;
    time.value=t;
    level.value=s.near+ease(s.go,.26,1.49);
    fire.value=(.29+.17*level.value+.88*ease(s.go,.65,1.52))*
      (1+.126*Math.sin(9*t)+.079*Math.sin(16*t));
  }};
}
