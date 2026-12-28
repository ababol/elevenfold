export const light = '#ffe2a0';
export const clips = {asleep:{time:5, loop:true}, wake:{time:1.5}, idle:{time:6,loop:true}, charge:{time:1.2}, fire:{time:1,loop:true}, spent:{time:1}, 'spent-loop':{time:4,loop:true}, dark:{time:1.2}};
const ease = (a,b,t) => {const u=Math.min(1,Math.max(0,(t-a)/(b-a))); return u*u*(3-2*u)};
const tau = Math.PI*2;
const mix=(x,y,k)=>x+(y-x)*k;
const origin={
  drum:[0,.177,0],beam:[.98,.177,0],bank:[-.804,0,.4926],
  brow:[.235,0,0],crown:[.235,0,0],jaw:[.235,0,0],chin:[.235,0,0],
  gaze:[.235,0,0],iris:[0,0,0],stop:[.235,0,0],wick:[.235,0,0],
  sol:[.62,.026,-.408],luna:[-.665,-.028,.38],daylight:[0,0,0]
};
function reset(J,rest){
  for(const name in origin){
    const j=J[name];
    j.position.set(...(rest?.[name]?.at ?? origin[name]));
    j.scale.set(1,1,1);
    j.rotation.set(0,0,0);
  }
}

// In turntable coordinates, measured from the foot. The near half of the
// orbit passes outside the fork, the far half clears the open visor.
const sunRest=[.62,.522,-.482], moonRest=[-.665,.522,.38];
const sunFocus=[1.185,1.577,-.68], moonBack=[-1.224,1.577,.57];
function orbit(a){
  const c=Math.cos(a), s=Math.sin(a);
  // Give the projecting visor extra clearance on the downward pass.
  const x=.990*c-.655*s+.061*ease(-.39,-.63,s)*ease(.24,.69,c);
  return [x,1.648+1.159*s,-.839*s-.894*c];
}
const start=.42, sunHome=orbit(start), moonHome=orbit(start+Math.PI);
function rise(u){
  return arc(sunRest,sunHome,u,.235,-.16,-.152);
}
function place(J,s,m,heat,size=1,spin=0){
  J.sol.position.set(s[0],s[1]-.55,s[2]);
  J.luna.position.set(m[0],m[1]-.55,m[2]);
  // The down-facing point lands on the .29 m rest after its tilt.
  const seated=ease(.99,.522,s[1]);
  J.sol.rotation.set(-.31*seated,.29,spin);
  J.sol.scale.setScalar(size*mix(1,.232/(.286*Math.cos(.31)),seated));
  J.daylight.scale.setScalar(.001+.999*heat);
}
function arc(from,to,k,dx,dy,dz){
  const u=Math.sin(Math.PI*k);
  return [mix(from[0],to[0],k)+dx*u,mix(from[1],to[1],k)+dy*u,mix(from[2],to[2],k)+dz*u];
}
function companions(J,clip,t){
  const e=(a,b)=>ease(a,b,t);
  let s=sunHome,m=moonHome,heat=1,size=1,spin=0;
  switch(clip){
    case 'asleep':
      s=sunRest; m=moonRest; heat=0; break;
    case 'wake':
      s=rise(e(.735,1.49));
      m=arc(moonRest,moonHome,e(.98,1.5),-.052,.21,.076);
      heat=e(.52,.81); break;
    case 'idle': {
      const a=start-t*tau/6+.32*Math.sin(tau*t/6);
      s=orbit(a); m=orbit(a+Math.PI);
      spin=.18*Math.sin(tau*t/6); break;
    }
    case 'charge': {
      const draw=e(.07,1.03);
      s=arc(sunHome,sunFocus,draw,.036,.10,.08);
      m=arc(moonHome,moonBack,e(.24,.94),-.05,0,.04);
      size=1-.32*e(.62,1.045); break;
    }
    case 'fire': {
      const surge=e(0,.185)-e(.87,1), trail=e(.04,.27)-e(.81,1);
      const shiver=.023*surge*Math.sin(11*tau*t);
      s=arc(sunFocus,[1.10,2.72,-.38],surge,-.025,0,-.09);
      m=arc(moonBack,[-1.189,.755,.616],trail,0,0,.021);
      s[1]+=shiver; m[0]-=shiver*.61; size=.68+.32*surge;
      break;
    }
    case 'spent':
    case 'spent-loop': {
      const fall=clip==='spent'?e(.04,.81):1;
      s=arc(sunFocus,sunRest,fall,.121,-.128,-.046);
      m=arc(moonBack,moonRest,clip==='spent'?e(.10,1):1,-.116,0,.231);
      heat=clip==='spent'?1-e(.075,.51):0;
      size=.68+.32*fall; break;
    }
    case 'dark':
      s=rise(1-e(.04,.87));
      m=arc(moonHome,moonRest,e(.24,.98),-.052,0,.076);
      heat=1-e(0,.24); break;
  }
  place(J,s,m,heat,size,spin);
}
export function pose(J, clip, t, o={}) {
  reset(J,o.rest);
  companions(J,clip,t);
  const e=(a,b)=>ease(a,b,t), wave=(period)=>.5-.5*Math.cos(tau*t/period);
  let top=1, bottom=1, high=1, low=1;
  let stop=0, wick=0, bank=0, iris=1, tilt=0, kick=0, glance=0, roll=0;
  switch(clip) {
    case 'asleep':
      top=bottom=high=low=iris=0;
      tilt=-.095+.056*wave(5);
      break;
    case 'wake': {
      tilt=-.095-.059*e(0,.22)+.154*e(.24,.91);
      top=.17*e(.25,.79)+.90*e(.77,1.09)-.07*e(1.09,1.34);
      bottom=.14*e(.34,.83)+.86*e(.81,1.12);
      high=e(.82,1.37); low=e(.86,1.29);
      iris=e(.52,.84);
      break;
    }
    case 'idle': {
      const glanceBeat=e(1.3,1.59)-e(2.18,2.64);
      glance=-.166*glanceBeat; roll=-.16*glanceBeat;
      const blink=e(4.10,4.24)-e(4.31,4.59);
      top=bottom=1-blink;
      high=low=1-(e(4.08,4.25)-e(4.33,4.61));
      break;
    }
    case 'charge':
      bank=e(.03,1.01);
      top=1-.842*e(.22,1); bottom=1-.837*e(.35,1.04);
      high=1-e(.21,.89); low=1-e(.39,.98);
      stop=e(.65,.94); wick=e(.736,1.04);
      kick=.036*e(.68,1.05);
      break;
    case 'fire': {
      // The shutter snaps through its focus once per revolution.
      const flash=e(0,.089)-e(.935,1);
      const back=e(.022,.14)-e(.89,1);
      top=.158+1.12*flash; bottom=.163+1.03*flash;
      high=low=e(.028,.13)-e(.905,.997);
      stop=wick=1-flash;
      bank=1;
      kick=.036-.222*back+.012*flash*Math.sin(tau*t*13);
      tilt=.011*flash*Math.sin(tau*t*9);
      break;
    }
    case 'spent':
    case 'spent-loop': {
      const loop=clip==='spent-loop', end=(a,b)=>loop?1:e(a,b);
      const rebound=end(0,.16);
      top=.158+.54*rebound-.325*end(.22,.74);
      bottom=.163+.53*rebound-.19*end(.34,.78);
      high=.49*rebound-.21*end(.22,.76); low=.42*rebound;
      tilt=-.29*end(.14,.83)+.038*end(.83,1);
      stop=wick=1-end(0,.14);
      bank=1-end(.04,.40);
      kick=.036-.108*end(0,.22);
      iris=1-.032*end(.05,.4)+(loop ? .0135*wave(4) : 0);
      break;
    }
    case 'dark':
      iris=1-e(0,.14); bank=0;
      top=1-e(.22,.56); bottom=1-e(.28,.62);
      high=low=1-e(.19,.62);
      kick=-.242*e(.32,.93);
      tilt=-.79*e(.41,1.02)+.054*e(1.02,1.2);
      break;
  }
  J.drum.position.x+=kick;
  J.drum.rotation.z=tilt;
  J.beam.position.x+=kick+.98*(Math.cos(tilt)-1);
  J.beam.position.y+=.98*Math.sin(tilt);
  J.gaze.rotation.z=glance;
  J.gaze.rotation.y=roll;
  hood(J,top,bottom,high,low);
  // Grow along the taper and keep the advancing front round.
  const fill=.001+.999*bank;
  J.bank.scale.set(fill,Math.min(1,fill*4),fill);
  J.stop.scale.setScalar(.001+.999*stop);
  const strip=.001+.999*wick;
  J.wick.scale.set(Math.min(1,strip*14),strip,Math.min(1,strip*14));
  // Dim the iris behind the curved charging lamp.
  J.iris.scale.setScalar(Math.max(.001,iris-.07*stop));
}
// A ribbon facing the viewer. Coordinates along and across it are in metres.
// The last two metres are drawn over the target, even when it encloses the endpoint.
export function makeBeam(T) {
  const group=new T.Group(), axis=new T.Vector3(1,0,0), dir=new T.Vector3();
  const uniforms={range:{value:0}, time:{value:0}, power:{value:0}, gold:{value:new T.Color(light)}};
  function section(tip) {
    const mat=new T.ShaderMaterial({
      depthTest:!tip, defines:{TIP:tip?1:0},
      uniforms, transparent:true, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending,
      side:T.DoubleSide,
      vertexShader:`
        uniform float range;
        varying vec2 p;
        void main(){
          float cut=max(0.,range-2.);
          #if TIP
            p = vec2(mix(cut,range+1.5,uv.x), (uv.y-.5)*3.);
          #else
            p = vec2(mix(-1.5,cut,uv.x), (uv.y-.5)*3.);
          #endif
          vec3 along = modelViewMatrix[0].xyz;
          vec2 side = normalize(vec2(-along.y,along.x)+vec2(.00001,0.));
          vec4 v = modelViewMatrix[3];
          v.xyz += along*p.x;
          v.xy += side*p.y;
          gl_Position = projectionMatrix*v;
        }`,
      fragmentShader:`
        uniform float range,time,power;
        uniform vec3 gold;
        varying vec2 p;
        float bell(float x){return exp(-x*x);}
        float sunburst(vec2 v, float width){
          vec2 a=abs(v)/width;
          float r=length(a);
          float spikes=bell((a.x+.013)*15.*(a.y+.065))*bell(r*1.35);
          return .34*bell(r*2.)+.89*bell(r*6.)+spikes;
        }
        void main(){
          float x=p.x, y=abs(p.y), k=sqrt(power);
          float along=step(0.,x)*step(x,range);
          float wave=fract((x-time*12.)/3.6)-.5;
          float packet=bell(wave*8.);
          float core=bell(y/(.056*k))*(1.9+.15*sin(22.*x-38.*time));
          float haze=bell(y/(.23*k))*(.32+.25*packet)+.09*bell(y/(.46*k));
          float rim=bell((y-(.10+.10*packet)*k)/(.022*k));
          float flow=packet*(.72*rim+.17*bell(y/.36));
          vec2 hit=vec2(x-range,p.y);
          float r=length(hit);
          float a=atan(hit.y,hit.x+.00001);
          float f=fract(time*2.7);
          float ring=bell((r-(.19+.52*f)*k)/.027)*(1.-f)*.84;
          float sparks=0.;
          for(int i=0;i<9;i++){
            float id=float(i);
            float u=fract(time*1.8+id*.372);
            float b=id*2.4+floor(time*1.8+id*.372)*.47;
            vec2 d=vec2(cos(b),sin(b));
            vec2 h=hit+vec2(0.,.20*u*u);
            sparks+=bell((dot(h,d)-(.17+.86*u)*k)/.105)*bell(dot(h,vec2(-d.y,d.x))/.024)*(1.-u);
          }
          float launch=sunburst(p/(.88+.09*sin(time*41.)),k);
          float burn=sunburst(hit,.84*k)+.47*bell(r/(.49*k))*bell(sin(5.*a+time)*4.);
          vec3 c=gold*(along*(haze+flow)+launch+burn+ring+sparks)+vec3(1.)*core*along;
          gl_FragColor=vec4(c,power);
          #include <colorspace_fragment>
        }`
    });
    mat.forceSinglePass=true;
    const ray=new T.Mesh(new T.PlaneGeometry(1,1),mat);
    ray.frustumCulled=false;
    ray.renderOrder=tip?100:1;
    group.add(ray);
  }
  section(false);
  section(true);
  return {group,update(from,to,t,k){
    dir.subVectors(to,from);
    const length=dir.length();
    group.visible=k>.0001 && length>.0001;
    if(!group.visible) return;
    group.position.copy(from);
    group.quaternion.setFromUnitVectors(axis,dir.normalize());
    uniforms.range.value=length;
    uniforms.time.value=t;
    uniforms.power.value=k;
  }};
}

// Let the barrel settle back until the closed glass is on the aiming pivot.
// The light surface stays level in the world while the yoke turns under it.
export function refill(J,k,t,o={}){
  const r=o.ready || 0;
  if(r>=.6) return pose(J,'idle',0,o);
  pose(J,'spent',Math.min(1,t),o);
  if(t<=.62) return;
  const seat=ease(.62,1.08,t);
  const unfold=ease(.13,.33,r);
  const draw=seat*(1-ease(.105,.32,r));
  J.drum.position.x=mix(J.drum.position.x*(1-seat),-.235*.925,draw);
  J.drum.position.y=mix(J.drum.position.y,.087,draw);
  J.drum.scale.setScalar(1-.075*draw);
  J.drum.rotation.z*=1-ease(.62,1.04,t);
  J.beam.position.x=J.drum.position.x+.98*J.drum.scale.x*Math.cos(J.drum.rotation.z);
  J.beam.position.y=J.drum.position.y+.98*J.drum.scale.y*Math.sin(J.drum.rotation.z);
  const close=ease(.62,.974,t);
  const top=J.brow.rotation.z/1.09*(1-close)+1.08*unfold-.08*ease(.33,.56,r);
  const bottom=-J.jaw.rotation.z/.968*(1-close)+ease(.145,.36,r);
  const high=J.crown.rotation.z/.51*(1-close)+ease(.19,.55,r);
  const low=-J.chin.rotation.z/.41*(1-close)+ease(.21,.5,r);
  hood(J,top,bottom,high,low);
  J.iris.scale.setScalar(mix(J.iris.scale.x,1,ease(.067,.18,r)));
  const rise=ease(.91,1.62,t);
  if(rise===0) return;
  const angle=mix(-1.16,Math.PI/2,k);
  const climb=[1.08*Math.cos(angle),Math.max(.522,1.49+1.21*Math.sin(angle)),-.61*Math.cos(angle)];
  const n=o.night || 0;
  const wait=ease(.19,.6,r), home=ease(.07,.6,r);
  const s=arc(arc(sunRest,climb,rise,.137,.016,-.075),sunHome,home,.22,.32,-.115);
  const m=arc(moonRest,moonHome,wait,-.052,.21,.076);
  if(n===0) return place(J,s,m,rise,1,.29*rise*Math.sin(Math.PI*k));
  // In the dark the moon climbs instead, on its own side, and the sun waits on
  // its rest (Arnaud, 2026-12-25). At dusk and dawn, n between 0 and 1, they trade places.
  const moonClimb=[-climb[0],climb[1],-climb[2]];
  const m2=arc(arc(moonRest,moonClimb,rise,-.137,.016,.075),moonHome,home,-.22,.32,.115);
  const s2=arc(sunRest,sunHome,wait,.235,.16,-.152);
  const blend=(a,b)=>a.map((v,i)=>mix(v,b[i],n));
  place(J,blend(s,s2),blend(m,m2),mix(rise,wait,n),1,(1-n)*.29*rise*Math.sin(Math.PI*k));
  J.luna.scale.setScalar(1+.35*n*rise*(1-home));
}

export function makeRefill(T){
  const group=new T.Group();
  group.position.y=1.487;
  const uniforms={level:{value:0}, time:{value:0}, opacity:{value:0},
                  pulse:{value:0}, sunlight:{value:new T.Color(light)}, night:{value:0}};
  const day=new T.Color(light), moon=new T.Color('#c3d6ff');
  const glass=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec3 normalView;
      varying vec3 view;
      void main(){
        normalView=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(position,1.);
        view=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float level,time,opacity,pulse,night;
      uniform vec3 sunlight;
      varying vec3 normalView;
      varying vec3 view;
      float bell(float v){return exp(-v*v);}
      void main(){
        vec3 N=normalize(normalView), V=normalize(view);
        vec3 x=normalize(cross(vec3(0.,1.,0.),V));
        vec2 p=vec2(dot(N,x),dot(N,cross(V,x)));
        float r=length(p), f=max(0.,dot(N,V));
        float swell=sin(3.14159*level)*(.017*sin(p.x*5.-time*2.)+.012*sin(8.*p.x+time));
        float h=p.y-(level*2.-1.)*.946-swell;
        float aa=max(.005,.65*fwidth(h));
        vec3 dark=mix(vec3(.004,.016,.029),vec3(.039,.118,.145),clamp(.65*f+.39*p.y-.21*p.x,0.,1.));
        vec3 bright=sunlight*mix(vec3(1.,.79,.52),vec3(.72,.86,1.),night)*(.53+.53*f);
        bright+=sunlight*.34*exp(-abs(h)*4.);
        vec3 color=mix(bright,dark,smoothstep(-aa,aa,h));
        color+=sunlight*(.15*exp(-abs(h)*16.)+.85*bell(h/(.022+aa)));
        // A broad reflected pane and the turned edge of the glass.
        float pane=bell((p.x+.54-.22*p.y*p.y)/.108)*bell((p.y-.36)/.39);
        color+=vec3(.13,.155,.16)*pane;
        color+=sunlight*.15*bell((r-.843)/.062)*(1.-smoothstep(-.5,.4,h))*smoothstep(.15,.83,p.x);
        color=mix(color,vec3(.014,.036,.047),smoothstep(.907,.94,r));
        color=mix(color,vec3(.47,.32,.115),smoothstep(.938,.95,r)*(1.-smoothstep(.959,.975,r)));
        gl_FragColor=vec4(color,opacity);
        #include <colorspace_fragment>
      }`
  });
  const shell=new T.Mesh(new T.SphereGeometry(.871,36,21),glass);
  const flare=new T.Mesh(new T.PlaneGeometry(3.4,3.4),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        vec4 v=modelViewMatrix[3];
        v.xyz+=vec3(p,.96);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform vec3 sunlight;
      uniform float pulse;
      void main(){
        float d=length(p);
        float a=sin(3.14159*pulse)*exp(-d*d/(.36+.8*pulse))*(1.-smoothstep(1.3,1.7,d));
        gl_FragColor=vec4(sunlight,.69*a);
        #include <colorspace_fragment>
      }`
  }));
  shell.renderOrder=2;
  flare.renderOrder=3;
  group.add(shell,flare);
  return {group,update(k,t,ready=0,night=0){
    uniforms.night.value=night;
    uniforms.sunlight.value.copy(day).lerp(moon,night);
    uniforms.level.value=k;
    uniforms.time.value=t;
    uniforms.opacity.value=ease(.80,1.04,t)*(1-ease(.095,.224,ready));
    uniforms.pulse.value=ease(.032,.545,ready);
    shell.visible=t>.8 && ready<.224;
    flare.visible=ready>.032 && ready<.545;
    glass.depthWrite=t>=1.04 && ready<=.095;
    glass.transparent=!glass.depthWrite;
  }};
}

function hood(J,top,bottom,high,low){
  // The outer shells run out along the leading edge as they retract.
  // Limit travel below the lens where the hood sweeps past the dome.
  J.brow.rotation.z=1.09*top;
  J.crown.rotation.z=.51*high;
  J.jaw.rotation.z=-.968*bottom;
  J.chin.rotation.z=-.41*low;
  J.brow.scale.set(1+.36*top,1+.075*top,1);
  J.crown.scale.set(1+.14*high,1+.112*high,1);
  J.jaw.scale.set(1+.049*bottom,1,1);
  J.chin.scale.set(1+.025*low,1,1);
  J.crown.position.x=.235-.108*high;
  J.chin.position.x=.235-.055*low;
}

// Boss shot. One strip and a camera-facing disc share one draw, including
// the part over the boss where the chosen point can lie inside its skin.
export function makeWakeBeam(T) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0,
    -1,-1,1, 1,-1,1, 1,1,1, -1,1,1
  ],3));
  geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  // Start with a valid span and radii for the warm-up draw.
  const delta=new T.Vector3(1,0,0), ray=new T.Vector4(0,0,0,0);
  const contact=new T.Vector4(0,1,0,0), pulse=new T.Vector4(0,0,1,0);
  const daylight={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{delta:{value:delta},ray:{value:ray},contact:{value:contact},pulse:{value:pulse},tear:{value:0},daylight},
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    // Add light, with a little coverage at the gold edges against snow.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      uniform vec3 delta;
      varying vec3 local;
      varying float span;
      void main(){
        vec4 v=modelViewMatrix[3];
        vec3 d=mat3(modelViewMatrix)*delta;
        span=max(.001,length(d.xy));
        local=position;
        if(position.z<.5){
          local.x=mix(-1.6,span+1.6,.5+.5*position.x);
          local.y*=1.6;
          v.xyz+=d*(local.x/span);
          v.xy+=vec2(-d.y,d.x)*(local.y/span);
        }else{
          local.xy*=4.2;
          v.xyz+=d;
          v.xy+=local.xy;
        }
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform vec4 ray,contact,pulse;
      uniform float tear,daylight;
      varying vec3 local;
      varying float span;
      const vec3 honey=vec3(1.,.43,.052), sun=vec3(1.,.84,.46);
      float bell(float v){return exp(-v*v);}
      // Long points on the axes, short ones between them.
      float star(vec2 v){
        vec2 a=abs(v);
        vec2 b=abs(vec2(v.x+v.y,v.x-v.y))*1.12;
        float d=min(max(a.x,a.y)+4.8*min(a.x,a.y),max(b.x,b.y)+3.6*min(b.x,b.y));
        return 1.-smoothstep(.88,1.04,d);
      }
      void main(){
        vec2 p=local.xy;
        float alpha=0., glass=0.;
        vec3 c=vec3(0.);
        if(local.z<.5){
          float x=p.x, head=span*ray.x;
          float along=step(0.,x)*step(x,head);
          float w=max(.037,.46*fwidth(p.y));
          // Four splinters peel off in reverse order. Their torn ends burn
          // hotter and shear apart while the light runs back to the lens.
          float hot=0.;
          if(tear>0.){
            float u=clamp(x/span,0.,.99999);
            float part=floor(4.*u), f=fract(4.*u);
            float pull=smoothstep(.04*(3.-part),1.-.19*part,tear);
            float split=smoothstep(0.,.20,tear);
            p.y+=mix(-1.,1.,mod(part,2.))*f*(.19*split+.42*pull);
            float end=1.-.09*split-.92*pull;
            along*=step(f,end)*(1.-pull);
            hot=split*bell((f-end)/.074);
            w+=.065*split*smoothstep(0.,.20,min(f,end-f));
          }
          float y=abs(p.y);
          float edge=bell(y/(w+.052));
          c=along*(sun*1.52*bell(y/w)+honey*(.33*edge+(.11+hot)*bell(y/.22)));
          alpha=along*.33*edge;
          glass=along*(1.-smoothstep(w+.045,w+.136,y));
          float lens=length(p);
          c+=ray.y*(sun*bell(lens/.17)+honey*.45*bell(lens/.63));
          c+=ray.w*(sun*1.6*star(p/.93)+honey*.9*bell(lens/.64));
          vec2 tip=vec2(x-head,p.y);
          c+=ray.z*(sun*2.*bell(length(tip)/.235)+honey*.65*bell(length(tip)/.63));
          if(pulse.y>0.){
            // A dart with two trailing barbs and a bright diamond at its head.
            vec2 q=vec2(x-span*pulse.x,p.y)/pulse.y;
            float d=abs(q.x+.52)*.59+abs(q.y)*1.52;
            float wing=abs(abs(q.y)+.39*q.x-.26);
            float trail=smoothstep(-2.2,-1.25,q.x)*(1.-smoothstep(-.5,0.,q.x));
            float barb=bell(wing/.085)*trail;
            float body=1.-smoothstep(.73,.97,d);
            alpha=max(alpha,max(1.-smoothstep(1.,1.32,d),trail*bell(wing/.21)));
            glass=max(glass,max(1.-smoothstep(1.24,1.53,d),trail*bell(wing/.27)));
            c+=honey*(.31*bell(length(q)*1.12)+1.45*barb+.94*body)
              +sun*(1.94*star(q/.95)+1.8*bell(d*1.7));
          }
        }else{
          float r=length(p);
          c=contact.x*(sun*1.8*bell(r/.13)+honey*(.52*bell(r/.39)+.16*bell(r/contact.y)))*(1.-smoothstep(3.,4.2,r));
          if(contact.w>0.){
            float edge=abs(r-contact.z);
            float rim=1.-smoothstep(.039,.091,edge);
            alpha=.86*contact.w*(1.-smoothstep(.09,.168,edge));
            glass=contact.w*(1.-smoothstep(.142,.217,edge));
            c+=contact.w*(sun*1.38*rim+honey*(.38*bell(edge/.21)+.23*bell(edge/.10)));
          }
          if(pulse.w>0.){
            float cut=star(p/pulse.z);
            alpha=max(alpha,pulse.w*star(p/(pulse.z+.38)));
            c+=pulse.w*(honey*(1.2*cut+.33*bell(r/(.62*pulse.z)))
              +sun*(2.45*star(p/(.83*pulse.z))+.42*bell(r/(.24*pulse.z))));
          }
        }
        // Tint the existing edge coverage too, where the fins meet the dart.
        // Blend the rest of the amber behind the luminous core.
        vec3 amber=vec3(.69,.19,.006);
        float tint=.89*daylight*glass;
        float cover=tint*(1.-alpha);
        c+=tint*max(vec3(0.),amber*alpha-c);
        gl_FragColor=vec4(c+cover*amber,alpha+cover);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=mesh.visible=false;
  mesh.renderOrder=100;
  return {mesh,daylight,sun:[0,0,0],moon:[0,0,0],time(t,lit,up){
    this.t=t; this.up=up;
    let i=0;
    while(i<EYE.knocks.length && (up>=0 || lit>=EYE.knocks[i])) i++;
    const until=i<EYE.knocks.length ? EYE.knocks[i]*EYE.wake-t : 99;
    // Measure backwards from the next knock so the dart reaches the
    // target on the rules tick, even as the lens or the target moves.
    const flight=Math.max(0,1-until/.41);
    const force=.61+.13*i;
    this.drawIn=force*ease(.76,.43,until)*(1-ease(0,.19,flight));
    this.kick=force*(ease(0,.19,flight)-ease(.19,.89,flight));
    // ray: reach, lamp, leading point, shutter light
    const reach=Math.min(1,t/.25);
    mat.uniforms.tear.value=Math.max(0,up/.35);
    ray.set(reach,(1.3-.88*ease(.02,.26,t))*(1-ease(.23,.36,up)),1-ease(.22,.27,t),this.drawIn);
    const age=up>=0 ? up : i ? t-EYE.knocks[i-1]*EYE.wake : 99;
    const size=.44+.14*i, spread=1-(1-Math.min(1,age/.56))**3;
    const flash=1-ease(.077,.149,age);
    // contact: glow and radius, ring radius and opacity
    // pulse: distance and size of the dart, radius and intensity of the star
    contact.set(ease(.24,.26,t)*(1-ease(.08,.57,up)),1.1+.49*i,size*(1.23+2.2*spread),1-ease(.13,.5,age));
    pulse.set(flight,1.17*force*ease(0,.085,flight),size*(2.04+.72*flash),flash);
  },draw(from,to){
    mesh.position.copy(from);
    delta.subVectors(to,from);
    mesh.visible=this.up<.57 && delta.lengthSq()>.001;
  }};
}

// Pull the shells in around the lamp, then kick the barrel back as the light
// escapes. The beam joint is a sibling of the drum, so follow its muzzle.
export function poseWake(J,beat,rest) {
  reset(J,rest);
  const {t,up,drawIn,kick}=beat;
  const seat=ease(.31,.82,up), blink=ease(.045,.15,up)-ease(.16,.255,up);
  const close=ease(.28,.50,up);
  const open=ease(0,.1,t)*(1-blink)*(1-close);
  const lids=open*(1-.82*drawIn);
  hood(J,.158*(1-close)+.95*lids,.163*(1-close)+.87*lids,lids,lids);
  const bank=1-ease(.04,.44,up);
  const lamp=Math.max(1-ease(0,.08,t),drawIn);
  const strip=.001+.999*lamp;
  J.stop.scale.setScalar(strip);
  J.wick.scale.set(Math.min(1,strip*14),strip,Math.min(1,strip*14));
  const fill=.001+.999*bank;
  J.bank.scale.set(fill,Math.min(1,4*fill),fill);
  J.iris.scale.setScalar(Math.max(.001,(1-.48*lamp)*(1-close)));
  const lean=ease(.025,.215,up)-ease(.215,.59,up);
  const tilt=.38*lean-.12*ease(.24,.56,up)+(.025+.028*(1-Math.cos(tau*up/5)))*seat;
  const shift=(.036-.10*ease(.01,.14,t)+.12*drawIn-.24*kick)*(1-seat)-.29*lean;
  J.drum.position.x=shift;
  J.drum.rotation.z=tilt;
  J.beam.position.x=shift+.98*Math.cos(tilt);
  J.beam.position.y+=.98*Math.sin(tilt);
  const fall=ease(.02,.72,up);
  for(let i=0;i<3;i++){
    beat.sun[i]=mix(sunFocus[i],sunRest[i],fall);
    beat.moon[i]=mix(moonBack[i],moonRest[i],fall);
  }
  place(J,beat.sun,beat.moon,bank,.68+.32*fall);
}
