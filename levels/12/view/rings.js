// The rings of light over the star bowls (rules/orbit.js): the brass crescent bowl, the ring of running light, the beams that hold it up, and the shining track of every arrow that circles in it.
//   const R = makeRings(scene, {uTime});   R.update(rings, x of the camera in metres, dt, now)
import * as T from 'three';
import {X, S, rnd, clamp01} from './kit.js';
import {still} from './models.js';
const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
export function makeRings(scene, {uTime}) {
  const sets = [], band = new T.RingGeometry(0.80, 1.16, 96, 1), beam = new T.PlaneGeometry(1, 1);
  const make = () => {
    const u = {uTime, wind:{value:0}, on: {value: 0}, call: {value: 0}, flash: {value: 0}, lit: {value: 0}, A: {value: new T.Vector4(0, 0, 0, 0)}, B: {value: new T.Vector4(0, 0, 0, 0)}}; // A, B: an arrow: angle, turn, how much of the ring its track covers, shining
    const ring = new T.Mesh(band, new T.ShaderMaterial({...LIGHT, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on,call,flash,lit,wind;uniform vec4 A,B;varying vec2 p;
      float h(float n){return fract(sin(n*91.7)*4375.5);}
      vec4 track(vec4 a,float w,float d){if(a.z<=0.)return vec4(0.);float back=mod((a.x-w)*a.y,6.28318)/6.28318;float k=max(0.,1.-back/a.z);k*=k;vec3 c=mix(vec3(2.3,.42,.12),vec3(2.4,1.5,.45),a.w);return vec4(c*(exp(-d*d*5200.)*1.6+exp(-d*d*700.)*.8)*k,k);}
      void main(){float r=length(p),w=atan(p.y,p.x),d=r-1.;vec3 cy=vec3(.10,1.05,1.35),am=vec3(1.55,.50,.0),c=mix(cy,am,call);
        float core=exp(-d*d*9000.)*1.5+exp(-d*d*420.)*.30,run=0.;
        for(int i=0;i<7;i++){float n=float(i),o=(h(n+1.)-.5)*.15,sp=(.35+.5*h(n+3.))*(1.+call*1.5),q=fract(w/6.28318*(1.+floor(h(n+5.)*2.))-uTime*sp*.5+h(n+7.));run+=smoothstep(.0,.45,q)*smoothstep(1.,.93,q)*exp(-(d-o)*(d-o)*26000.);}
        float pulse=1.+.35*call*sin(uTime*14.)+flash*1.2;vec3 col=c*(core*(.72+.28*lit)+run*.9)*pulse;vec4 a=track(A,w,d),b=track(B,w,d);col=col*(1.-.55*max(a.w,b.w))+a.rgb+b.rgb;float eat=1.-smoothstep(0.,.04,wind*1.04-fract(w/6.28318));gl_FragColor=vec4(col*on*eat,min(1.,core*1.3)*call*on*.9*eat);}`}));
    const beams = new T.Mesh(beam, new T.ShaderMaterial({...LIGHT, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on,call,flash;varying vec2 p;void main(){float x=(p.x-.5)*2.,y=p.y,s=0.;for(int i=0;i<5;i++){float a=(float(i)-2.)*.36,c=mix(a,a*.06,y);s+=exp(-(x-c)*(x-c)*mix(700.,2600.,y))*(.55+.45*sin(uTime*2.3+float(i)*2.1));}vec3 c=mix(vec3(.10,1.05,1.35),vec3(1.55,.50,.0),call);gl_FragColor=vec4(c*s*(.5+.5*flash)*smoothstep(0.,.12,y)*smoothstep(1.05,.8,y)*on,min(1.,s)*call*.5*smoothstep(1.05,.8,y)*on);}`}));
    const root = new T.Group(), bowl = still('crescent'); ring.renderOrder = beams.renderOrder = 22; root.add(bowl, beams, ring); scene.add(root); return {root, ring, beams, bowl, u, of: null};
  };
  const near=[];
  for(let i=0;i<5;i++){const s=make();s.root.visible=false;sets.push(s);}
  return {sets, update(rings, x, dt) {
    const fly=boss?.phase===2 && boss.mode==='change' && !boss.cast.demo;
    near.length=0;
    for(const g of rings) if(fly ? g.boss || g.x>=4380 && g.x>=edge(1) : !(boss?.phase>1) && g.glow>.005 && Math.abs(X(g.x)-x)<32) near.push(g);
    for (const s of sets) if (s.of && !near.includes(s.of)) s.of = null;
    for(const g of near) {
      let slot=null, found=false;
      for(const s of sets) {
        if(s.of===g){found=true;break;}
        if(!s.of)slot=s;
      }
      if(found)continue;
      if(!slot)sets.push(slot=make());
      slot.of=g; slot.fresh=true;
    }
    for (const s of sets) { const g = s.of; s.root.visible = !!g; if (!g) continue; const r = ringR(g) * S, foot = (312 - RING.foot) * S, u = s.u, soft = 1 - Math.exp(-dt * 7); s.root.position.x = X(g.x); s.ring.position.y = foot + r; s.ring.scale.setScalar(r); s.beams.position.y = (foot + 0.2) / 2 + 0.1; s.beams.scale.set(1.5, foot - 0.1, 1); s.bowl.scale.set(r / 2.4 * 0.86, 0.62, 0.86); 
      // FLOAT: arrows that circle over the bowl carry it: one lifts it a little, two lift it higher, and while it hangs it rocks like a boat. A spring, so it bobs when an arrow joins and settles softly when the last one is gone.
      const load = +(g.on[0]?.mode==='orbit') + (g.on[1]?.mode==='orbit'), goal = load ? 0.12 + 0.24 * load : 0, t = uTime.value, h = fly ? 0 : Math.min(dt, 0.05); if (s.fresh) { s.up = goal; s.upV = 0; } s.upV += ((goal - s.up) * 26 - s.upV * 4.6) * h; s.up = Math.max(0, s.up + s.upV * h);
      const free = clamp01(s.up / 0.2), k = free * (0.7 + 0.3 * load); s.bowl.position.y = -(1 - g.glow) * 1.4 + s.up + 0.035 * k * Math.sin(t * 2.1 + g.x); s.bowl.rotation.set(0.03 * k * Math.sin(t * 1.3 + g.x), 0, 0.05 * k * Math.sin(t * 1.7 + g.x * 0.7) - 0.05 * clamp01(Math.abs(s.upV)) * Math.sign(s.upV)); /* the beams of light grow shorter with it */ s.beams.position.y += s.up / 2; s.beams.scale.y = Math.max(0.2, foot - 0.1 - s.up);
     
      s.ring.position.set(0,foot+r,0); s.ring.rotation.set(0,0,0);
      s.bowl.visible=s.ring.visible=s.beams.visible=true; u.wind.value=0; u.on.value=g.glow; u.call.value += ((g.call > 0 ? 1 : 0) - u.call.value) * (s.fresh ? 1 : soft); u.flash.value = g.flash || 0; u.lit.value = g.lit; s.fresh = false;
      for(let i=0;i<2;i++){ const v=i?u.B:u.A, a = g.on[i]; if (a && a.mode === 'orbit') v.value.set(-a.at, -a.turn, Math.min(0.8, 0.12 + a.round * 1.1), a.round >= 1 ? 1 : 0); else v.value.z = 0; } }
  }};
}
