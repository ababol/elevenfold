// The rings of light over the star bowls (rules/orbit.js): the brass crescent bowl, the ring of running light, the beams that hold it up, and the shining track of every arrow that circles in it.
//   const R = makeRings(scene, {uTime});   R.update(rings, x of the camera in metres, dt, now)
import * as T from 'three';
import {X, S, smooth, clamp01} from './kit.js';
import {still} from './models.js';
const LIGHT = {transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor};
export function makeRings(scene, {uTime}) {
  const sets = [], band = new T.RingGeometry(0.80, 1.16, 96, 1), beam = new T.PlaneGeometry(1, 1);
  const make = () => {
    const u = {uTime, cut1: {value: new T.Vector4()}, cut2: {value: new T.Vector4()}, wind:{value:0}, on: {value: 0}, call: {value: 0}, flash: {value: 0}, lit: {value: 0}, A: {value: new T.Vector4(0, 0, 0, 0)}, B: {value: new T.Vector4(0, 0, 0, 0)}}; // A, B: an arrow: angle, turn, how much of the ring its track covers, shining
    const ring = new T.Mesh(band, new T.ShaderMaterial({...LIGHT, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on,call,flash,lit,wind;uniform vec4 A,B;varying vec2 p;
      float h(float n){return fract(sin(n*91.7)*4375.5);}
      vec4 track(vec4 a,float w,float d){if(a.z<=0.)return vec4(0.);float back=mod((a.x-w)*a.y,6.28318)/6.28318;float k=max(0.,1.-back/a.z);k*=k;vec3 c=mix(vec3(2.3,.42,.12),vec3(2.4,1.5,.45),a.w);return vec4(c*(exp(-d*d*5200.)*1.6+exp(-d*d*700.)*.8)*k,k);}
      uniform vec4 cut1,cut2; // angle, half opening, age + 1, direction
      void cut(vec4 b,float w,inout float d,inout float mask,inout vec3 flare,vec3 c){
        if(b.z==0.)return;
        float age=b.z-1., a=mod(w-b.x+3.141593,6.283186)-3.141593, dist=abs(a);
        float edge=dist-b.y, pull=smoothstep(.0,.3,b.y);
        float wave=sin(edge*14.-age*45.)*exp(-max(0.,edge)*1.8-max(0.,age-.19)*4.);
        d-=pull*(.036*wave+.046*sign(a)*exp(-abs(edge)*10.));
        // A stepped diagonal tear cuts each filament to a different length.
        edge+=pull*(.44*sign(a)*d+.045*sin(d*126.));
        mask*=mix(1.,smoothstep(-.009,.009,edge),smoothstep(.0,.08,b.y));
        float tip=pull*exp(-abs(edge)*15.);
        float charge=1.-smoothstep(.078,.115,age);
        float front=dist-max(0.,1.95-age*22.);
        float rush=charge*(exp(-front*front*12.)+exp(-dist*4.)*2.);
        float gold=step(a*b.w,0.)*charge*exp(-dist*(1.3+age*38.));
        float click=smoothstep(.695,.74,age)*(1.-smoothstep(.74,.84,age))*exp(-dist*12.);
        flare+=(mix(c,vec3(1.9,1.8,1.65),.6)*(rush+tip*3.+click*3.)+
          vec3(2.4,1.05,.19)*gold)*(exp(-d*d*1350.)+.36*exp(-d*d*180.));
      }
      void main(){float r=length(p),w=atan(p.y,p.x),d=r-1.;vec3 cy=vec3(.10,1.05,1.35),am=vec3(1.55,.50,.0),c=mix(cy,am,call);
        float mask=1.,base=d;vec3 flare=vec3(0.);
        cut(cut1,w,d,mask,flare,c);cut(cut2,w,d,mask,flare,c);
        float core=exp(-d*d*9000.)*1.5+exp(-d*d*420.)*.30,run=0.;
        for(int i=0;i<7;i++){float n=float(i),o=(h(n+1.)-.5)*.15,sp=(.35+.5*h(n+3.))*(1.+call*1.5),q=fract(w/6.28318*(1.+floor(h(n+5.)*2.))-uTime*sp*.5+h(n+7.));run+=smoothstep(.0,.45,q)*smoothstep(1.,.93,q)*exp(-(d-o)*(d-o)*26000.);}
        float pulse=1.+.35*call*sin(uTime*14.)+flash*1.2;vec3 col=c*(core*(.72+.28*lit)+run*.9)*pulse;vec4 a=track(A,w,base),b=track(B,w,base);col=(col+flare)*mask*(1.-.55*max(a.w,b.w))+a.rgb+b.rgb;float eat=1.-smoothstep(0.,.04,wind*1.04-fract(w/6.28318));gl_FragColor=vec4(col*on*eat,min(1.,core*1.3)*mask*call*on*.9*eat);}`}));
    const beams = new T.Mesh(beam, new T.ShaderMaterial({...LIGHT, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uTime,on,call,flash;varying vec2 p;void main(){float x=(p.x-.5)*2.,y=p.y,s=0.;for(int i=0;i<5;i++){float a=(float(i)-2.)*.36,c=mix(a,a*.06,y);s+=exp(-(x-c)*(x-c)*mix(700.,2600.,y))*(.55+.45*sin(uTime*2.3+float(i)*2.1));}vec3 c=mix(vec3(.10,1.05,1.35),vec3(1.55,.50,.0),call);gl_FragColor=vec4(c*s*(.5+.5*flash)*smoothstep(0.,.12,y)*smoothstep(1.05,.8,y)*on,min(1.,s)*call*.5*smoothstep(1.05,.8,y)*on);}`}));
    const glass = makeGlass(), root = new T.Group(), bowl = still('crescent'); ring.renderOrder = beams.renderOrder = 22; root.add(bowl, beams, ring, glass.mesh); scene.add(root); return {root, ring, glass, beams, bowl, u, of: null};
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
      const cuts = fly ? null : g.cracks;
      setCut(u.cut1.value, cuts?.[0]); setCut(u.cut2.value, cuts?.[1]);
      s.glass.mesh.visible = !!cuts?.length;
      if (s.glass.mesh.visible) s.glass.draw(g, u.call.value, u.cut1.value, u.cut2.value);
      for(let i=0;i<2;i++){ const v=i?u.B:u.A, a = g.on[i]; if (a && a.mode === 'orbit') v.value.set(-a.at, -a.turn, Math.min(0.8, 0.12 + a.round * 1.1), a.round >= 1 ? 1 : 0); else v.value.z = 0; } }
  }};
}

function setCut(v, b) {
  if (!b) { v.z = 0; return; }
  const t = b.t, whip = 1 - (1 - clamp01((t - .078) / .087)) ** 3;
  const gap = whip * (.87 - .24 * smooth(.18, .32, t) + .05 * Math.sin(38 * (t - .18))) * (1 - smooth(.46, BREAK.joins, t));
  v.set(-b.at, gap, 1 + t, -b.turn);
}

// One sheet of triangles for both breaks. Positions below are in road pixels relative to the ring centre.
const SHADOW = [.008,.015,.055], ICE = [.06, .82, 1.4], SUN = [1.65, .56, .06], WHITE = [1.7, 1.9, 2], GOLD = [2, 1.22, .23];
function makeGlass() {
  const geo = new T.BufferGeometry(), pos = new T.BufferAttribute(new Float32Array(768 * 3), 3),
    ink = new T.BufferAttribute(new Float32Array(768 * 4), 4);
  geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('ink', ink.setUsage(T.DynamicDrawUsage));
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({...LIGHT, forceSinglePass: true,
    vertexShader: 'attribute vec4 ink; varying vec4 tint; void main(){tint=ink;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec4 tint;void main(){gl_FragColor=tint;}'}));
  mesh.visible = false; mesh.renderOrder = 23; mesh.frustumCulled = false; mesh.scale.set(S, -S, 1);
  let count, opacity;
  function point(x,y,c,k) {
    pos.setXYZ(count,x,y,-.09);
    ink.setXYZW(count++,c[0]*k*opacity,c[1]*k*opacity,c[2]*k*opacity,Math.min(1,k)*opacity*.58);
  }
  function glint(x,y,r,c,k) {
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4, b=a+Math.PI/4, l=i%2?r*.23:r, m=i%2?r:r*.23;
      point(x,y,c,k); point(x+l*Math.cos(a),y+l*Math.sin(a),c,0); point(x+m*Math.cos(b),y+m*Math.sin(b),c,0);
    }
  }
  function chip(x,y,a,l,w,c,k) {
    const dx=Math.cos(a), dy=Math.sin(a);
    point(x+l*dx,y+l*dy,WHITE,k); point(x-w*dy,y+w*dx,c,k); point(x-.62*l*dx,y-.62*l*dy,c,k*.6);
    point(x+l*dx,y+l*dy,WHITE,k); point(x-.62*l*dx,y-.62*l*dy,WHITE,k); point(x+w*dy*.54,y-w*dx*.54,c,k);
  }
  function fracture(b,r,gap,c,otherCut) {
    const t=b.t, u=t-.09, x=r*Math.cos(b.at), y=r*Math.sin(b.at);
    const flash=smooth(0,.085,t)*(1-smooth(.084,.124,t));
    if (flash) glint(x,y,17*flash,WHITE,2);
    const click=smooth(.70,BREAK.joins,t)*(1-smooth(BREAK.joins,BREAK.heals,t));
    if (click) glint(x,y,11*click,WHITE,2);
    if (gap>.01) for(let d=-1;d<=1;d+=2) {
      const a=b.at+d*gap, size=smooth(.01,.3,gap);
      if (otherCut.z && Math.cos(a+otherCut.x)>Math.cos(otherCut.y)) continue;
      const dx=Math.cos(a), dy=Math.sin(a);
      // A sliver peels away from each torn edge, still attached at the root.
      chip((r+2*d)*dx+2*d*dy,(r+2*d)*dy-2*d*dx,a-d*1.57-.54,5*size,1.45*size,c,size);
      glint(r*dx,r*dy,6*size,WHITE,1.2*size);
    }
    if (u<=0 || u>.48) return;
    for(let i=0;i<7;i++) {
      const d=(i%2?1:-1)*b.turn, life=.31+.08*(i%3), k=1-smooth(.09,life,u);
      if(!k) continue;
      const a=b.at+d*(1.13+.28*i), travel=(1-Math.exp(-10*u))*(33+9*(i%3));
      const px=x+Math.cos(a)*travel, py=y+Math.sin(a)*travel-(70+85*Math.sin(b.at))*u+340*u*u;
      const size=(i<4?1:.54)*Math.sqrt(k);
      chip(px,py,a+d*(u*9+i),9*size,3.8*size,i===2||i===6?GOLD:c,k);
    }
  }
  // A soft keyline behind the shaft keeps it legible against lit windows.
  function tail(a,g) {
    const t=a.age-BREAK.jams, k=1-smooth(.08,.38,t);
    if (!k) return;
    const ax=Math.cos(a.a), ay=Math.sin(a.a);
    const x=a.x-g.x-BREAK.arm*ax, y=a.y-ringY(g)-BREAK.arm*ay;
    const glow=.27*k;
    for(let i=0;i<10;i++) {
      const start=i*Math.PI/5, end=start+Math.PI/5;
      point(x,y,GOLD,glow); point(x+13*Math.cos(start),y+13*Math.sin(start),SUN,0);
      point(x+13*Math.cos(end),y+13*Math.sin(end),SUN,0);
    }
    const past=Math.max(0,t-.085);
    const tx=breakX(a,past)-g.x, ty=breakY(a,past)-ringY(g);
    const dx=x-tx, dy=y-ty, w=3*k/(Math.hypot(dx,dy)||1);
    for(let d=-1;d<=1;d+=2) {
      point(x,y,GOLD,1.4*k); point(tx,ty,SUN,0);
      point(x-d*w*dy,y+d*w*dx,SUN,0);
    }
    for(let i=0;i<12;i++) {
      const angle=i*Math.PI/6, next=angle+Math.PI/6;
      const l=18*Math.cos(angle), b=6*Math.sin(angle);
      const m=18*Math.cos(next), n=6*Math.sin(next);
      point(x,y,SHADOW,k*1.25);
      point(x+ax*l-ay*b,y+ay*l+ax*b,SHADOW,0);
      point(x+ax*m-ay*n,y+ay*m+ax*n,SHADOW,0);
    }
  }
  function draw(g,call,first,second) {
    const r=ringR(g), c=call>.5?SUN:ICE;
    mesh.position.y=(312-ringY(g))*S; opacity=g.glow; count=0;
    fracture(g.cracks[0],r,first.y,c,second);
    if(g.cracks[1]) fracture(g.cracks[1],r,second.y,c,first);
    for(const a of arrows) if(a.mode==='break' && a.ring===g) tail(a,g);
    geo.setDrawRange(0,count); pos.needsUpdate=ink.needsUpdate=true;
    mesh.visible=count>0;
  }
  return {mesh,draw};
}
