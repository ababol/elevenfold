// The charge in Brontes's anvil, its three discharges and the wake in the clouds.
import {shared} from './mat.js';
import {ownLamp} from './own-lamps.js';

const {sin,cos,PI,min,max,sqrt,floor}=Math;

export function effect(T,kit) {
  const {rule,rand,ramp,mix}=kit;
  const windows=rule.blows.map((t,i)=>rule.danger(t).find(w=>w.n===i));
  const root=new T.Group(), g=new T.BufferGeometry();
  // One batch. Premultiplied colour lets the blue sheath hold against daylight
  // while the white centre and the outer light add to the scene.
  const quadCount=750, index=new Uint16Array(6*quadCount);
  for(let i=0;i<quadCount;i++) {
    const j=i*4;
    index.set([j,j+1,j+2,j+2,j+1,j+3],6*i);
  }
  g.setIndex(new T.BufferAttribute(index,1));
  function buffer(name,size) {
    const a=new T.BufferAttribute(new Float32Array(4*quadCount*size),size);
    g.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
    return a;
  }
  const pos=buffer('position',3), uv=buffer('uv',2), tint=buffer('tint',4);
  const mat=new T.ShaderMaterial({
    uniforms:{night:shared.uNight},
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,premultipliedAlpha:true,
    vertexShader:`
      attribute vec4 tint;
      varying vec4 c;
      varying vec2 p;
      void main(){
        p=uv; c=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float night;
      varying vec4 c;
      varying vec2 p;
      void main(){
        if(c.w<.5){
          float r=abs(p.x);
          float core=1.-smoothstep(.055,.175,r);
          float day=1.-smoothstep(.04,.55,night);
          float shell=1.-smoothstep(.13+.06*day,.41+.13*day,r);
          float glow=max(0.,1.-r);
          vec3 blue=mix(vec3(.18,.044,.98),vec3(.065,.24,1.),shell);
          blue=mix(blue,vec3(.039,.092,.66),day);
          vec3 edge=mix(blue,vec3(1.,.34,.046),c.y);
          vec3 light=mix(vec3(.59,1.3,2.),vec3(3.4,3.55,3.9),c.z);
          gl_FragColor=vec4((light*core+edge*(.43*shell+.42*glow*glow))*c.x,
                            min(1.,c.x*(1.+day*.53))*shell*.96);
        }else if(c.w>1.5){
          // A torn, lit crest and a darker hollow below it.
          vec2 q=p;
          q.x+=.018*sin(12.*q.y+2.*q.x);
          q.y+=.014*sin(13.*q.x+3.*q.y);
          float d=length(q*vec2(.95,1.56))-.76;
          d=min(d,length(q-vec2(.19,.31))-.49);
          d=min(d,length(q+vec2(.33,-.25))-.4);
          float a=(1.-smoothstep(-.14,.097,d))*smoothstep(-.46,.06,q.y)*c.r;
          float roll=smoothstep(.03,.54,q.y)-.49*smoothstep(-.05,.14,d);
          float curl=length((q-vec2(.11,.21))*vec2(1.,1.4));
          roll-=.39*smoothstep(.19,.46,curl)*(1.-smoothstep(.46,.52,curl));
          vec3 cloud=mix(vec3(.135,.119,.29),vec3(.71,.81,1.17),clamp(roll,0.,1.));
          gl_FragColor=vec4(cloud*a,a);
        }else{
          float a=max(0.,1.-dot(p,p));
          gl_FragColor=vec4(c.rgb*a*a*a,0.);
        }
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  root.add(mesh);
  let n,seed,side;
  let bottom=-Infinity, top=Infinity;
  function vertex(x,z,y,u,v,r,g,b,kind) {
    pos.setXYZ(n,x*side,y,z);
    uv.setXY(n,u,v);
    tint.setXYZW(n++,r,g,b,kind);
  }
  function glow(x,z,y,w,h,r,b,c) {
    vertex(x,z-w,y-h,-1,-1,r,b,c,1);
    vertex(x,z+w,y-h,1,-1,r,b,c,1);
    vertex(x,z-w,y+h,-1,1,r,b,c,1);
    vertex(x,z+w,y+h,1,1,r,b,c,1);
  }
  // Displace successive midpoints. The large bends survive the little fractures.
  const Z=new Float32Array(33), Y=new Float32Array(33);
  function arc(x,z,y,X,a,b,width,end,power,steps,rough=.27,heat=0) {
    const dz=a-z,dy=b-y,len=sqrt(dz*dz+dy*dy);
    if(len<.006 || power<.005) return;
    const k=++seed;
    Z[0]=z; Y[0]=y; Z[steps]=a; Y[steps]=b;
    for(let d=steps/2;d>=1;d/=2) for(let j=d;j<steps;j+=2*d) {
      const bend=(rand(k,j)-.5)*rough*4*d/steps;
      const slide=(rand(j,k)-.5)*d*.33/steps;
      Z[j]=(Z[j-d]+Z[j+d])*.5+dy*bend+dz*slide;
      const height=(Y[j-d]+Y[j+d])*.5-dz*bend+dy*slide;
      Y[j]=max(bottom,min(top,height));
    }
    let prev=0,w=0,p=0;
    for(let j=0;j<=steps;j++) {
      const f=j/steps,q=mix(x,X,f);
      const h=mix(width,end,f)*(.76+.47*rand(k+317,j))*6;
      const amp=power*min(1,h*24);
      const hot=min(1,h*4);
      if(j>0) {
        vertex(prev,Z[j-1]-dy*w,Y[j-1]+dz*w,-1,0,p,heat,min(1,w*len*4),0);
        vertex(prev,Z[j-1]+dy*w,Y[j-1]-dz*w,1,0,p,heat,min(1,w*len*4),0);
        vertex(q,Z[j]-dy*h/len,Y[j]+dz*h/len,-1,0,amp,heat,hot,0);
        vertex(q,Z[j]+dy*h/len,Y[j]-dz*h/len,1,0,amp,heat,hot,0);
      }
      prev=q; w=h/len; p=amp;
    }
  }

  // Three different ways for the current to jump. Sometimes it ploughs
  // straight down, sometimes the lower fork gets ahead of the leader.
  function low(z,y,r,h,age,power,strong,s) {
    const key=seed, lead=floor(rand(key,85)*3);
    const eye=y+h*(.42+.127*lead+.085*rand(key,10));
    const nose=z+r*(lead===1?.96:.74+.17*rand(key,1));
    const mid=z+r*(.26-.76*rand(key,4));
    const bend=y+h*(lead===2?.14+.26*rand(key,2):.56+.31*rand(key,2));
    const back=z-r*.94, heel=y+h*(.14+.69*rand(key,5));
    const tail=min(strong?4.6:3.64,z-rule.from), size=strong?1.26:1;
    const heat=1-ramp(age,.035,.16);
    for(let j=0;j<6;j++) {
      const d=j%2?1:-1, u=rand(key,j+48);
      const stem=z+r*d*(1.16+.93*u), ground=s.ground(stem);
      const height=(.49+.52*rand(key,j+18))*size;
      puff(-.78,stem,ground+.31*height,d*(.39+.22*u),height,.8);
      puff(-.51,stem+d*.29,ground+.81*height,d*.21,.18,.61);
      glow(.17,stem,ground+.27*height,.43,.27,.073,.13,.29);
    }
    glow(-.58,z,y+h*.47,1.81,1.08,.039,.037,.27);
    glow(-.41,nose-.17,eye,.89,.68,.054,.096,.46);
    if(tail>.65) {
      const fork=z-tail*(.33+.32*rand(key,13)), b=y+h*(.14+.8*rand(key,7));
      const x=rand(key,9)*1.78-1.11;
      arc(-.32,back,heel,x,fork,b,.051,.028,.79,8,.27,heat);
      arc(x,fork,b,-1.2,z-tail,y+h*rand(key,14),.026,0,.62,16,.21,heat);
      arc(x,fork,b,.55,z-tail*.72,y+.08,.024,.004,.61,8);
      if(lead!==1) arc(x,fork,b,-.86,z-tail*.91,y+h*.94,.016,.004,.44,8);
      arc(-.25,mid,bend,-.95,z-tail*.84,y+h*rand(key,19),.029,0,.65,16,.19);
    }
    if(strong) {
      // The last blow splits the leader and throws white cinders off the road.
      const crest=y+h*.92;
      arc(-.43,nose,eye,-.23,z+r*.39,crest,.112,.069,power,8,.23,heat);
      arc(-.23,z+r*.39,crest,-.35,back,y+h*.63,.062,.032,power,8,.19,heat);
      arc(-.35,back,y+h*.63,-1,z-tail*.93,y+.88*h,.038,0,.8,16,.22);
      arc(-.32,back,heel,.12,z-r*.14,y+.05,.062,.045,power,8,.22);
      for(let j=0;j<14;j++) {
        const d=rand(key,j+57), v=rand(key,j+76);
        glow(.08-.81*d,z-r-tail*d,y+.11+.83*v,.062+.087*d,.026+.02*v,.56,1,1.56);
      }
    }
    const crown=z+r*(rand(key,6)*1.75-.86);
    arc(-.25,mid,bend,-.68,crown,y+h,.083,.027,.99,4,.21);
    arc(-.68,crown,y+h,-1.2,back,y+h*.78,.031,.009,.74,8,.26);
    if(lead===0 || strong) arc(-.43,nose,eye,.48,crown,y+h,.05,.024,.83,8,.33);
    // Root each fork in a different patch of cloud.
    for(let j=0;j<(strong?4:3);j++) {
      const tip=z+r*(.98-(strong?.54:.77)*j-.36*rand(key,j+40));
      const x=j===0?.34:j===1?-1.18:1.16;
      const base=y+.035;
      const hot=j===lead || strong;
      arc(j===2?-.25:-.43,j===2?mid:nose,j===2?bend:eye,x,tip,base,
          hot?.084:.046,hot?.041:.014,hot?.99:.65,8,.29,heat);
      glow(x,tip,base,.56,.14,.21,.54,1.6);
      if(hot) glow(x,tip,base,.23,.21,.69,1.01,2.1);
    }
    arc(-.32,back,heel,-.25,mid,bend,.046,.09,power,8,.24,heat);
    arc(-.25,mid,bend,-.43,nose,eye,.116,.19*size,power,4,.18,heat);
    arc(-.43,nose,eye,-.24,z-.44*r,y+h,.126,.041,power,4,.21,heat);
    arc(-.43,nose,eye,-.19,z+r*.21,y+.045,.144,.069,power,4,.25,heat);
    for(let j=0;j<6;j++) {
      const d=j%2?1:-1, u=rand(key,j+35);
      const stem=z+r*d*(1.03+u*.88);
      const height=(.27+.42*rand(key,j+31))*size;
      puff(.23,stem,s.ground(stem)+.12,d*(.31+.25*u),height,.76);
    }
    glow(-.37,nose-.17,eye,.81,.62,.19,.42,1.18);
    glow(-.31,nose,eye,.46*size,.376*size,4.31,4.78,5.3);
    glow(-.27,nose,eye,1.25,.076,1.82,2.02,2.44);
    glow(-.26,nose,eye,.063,.56,.78,1.13,1.57);
  }
  // Three feathered streamers follow a single white leader. The two
  // outside strokes define the vertical limits, the middle travels furthest.
  function high(z,y,r,h,power) {
    const key=seed, nose=z+.86*r, eye=y+h*(.41+.19*rand(key,2));
    const tail=min(4.44,z-rule.from), spine=z-r*.75;
    const heart=eye+(.5-rand(key,5))*.54;
    glow(-.77,z,eye,1.97,2.38,.043,.083,.32);
    glow(-.46,spine,heart,1.72,.87,.067,.13,.42);
    for(let j=0;j<2;j++) {
      const tip=z-r*(.43+.46*rand(key,5+j)), end=y+j*h;
      const hook=z+r*(.29-.63*rand(key,11+j));
      const shoulder=mix(eye,end,.44+.29*rand(key,15+j));
      const x=j?.98:-1.16;
      if(tail>.65) {
        const a=z-tail*(.34+.1*rand(key,j)), b=mix(eye,end,.58+.28*rand(key,9+j));
        arc(-.5,hook,shoulder,x,a,b,.044,.023,.69,16,.22);
        arc(x,a,b,-.88,z-tail*(j?.83:.68),mix(eye,end,.44+.41*rand(key,17+j)),.021,0,.62,16,.16);
        arc(x,a,b,x*.48,a-.28,y+.18+(b-y)*.34,.018,.002,.68,8,.21);
      }
      arc(-.43,spine,heart,x,tip,end,.034,.014,.72,16,.18);
      arc(-.39,nose,eye,x,z+.28*r,mix(eye,end,.79),.038,0,.73,8,.23);
      arc(-.55,tip,end,-.5,hook,shoulder,.043,.158,power,8,.18);
      arc(-.5,hook,shoulder,-.39,nose,eye,.162,.213,power,4,.17);
    }
    if(tail>1) {
      const a=z-tail*.56, b=heart+.66*(rand(key,42)-.5);
      arc(-.43,spine,heart,-.75,a,b,.12,.052,.88,8,.17);
      arc(-.75,a,b,-1.2,z-tail,eye,.053,.003,.84,16,.21);
      arc(-.75,a,b,.43,z-tail*.79,b-.77,.021,.003,.64,8);
    }
    arc(-.43,spine,heart,-.39,nose,eye,.135,.257,power,4,.19);
    glow(-.34,nose-.16,eye,.94,.76,.41,.83,1.74);
    glow(-.24,nose,eye,.44,.37,3.8,4.1,4.8);
    glow(-.24,nose,eye,1.32,.08,1.62,1.97,2.24);
    glow(-.24,nose,eye,.055,.59,.78,1.13,1.57);
  }
  function puff(x,z,y,w,h,k) {
    vertex(x,z-w,y-h,-1,-1,k,0,0,2);
    vertex(x,z+w,y-h,1,-1,k,0,0,2);
    vertex(x,z-w,y+h,-1,1,k,0,0,2);
    vertex(x,z+w,y+h,1,1,k,0,0,2);
  }

  // Lay the wake in road coordinates. Each cluster rolls up once as the
  // leader crosses it, and stays behind even after the bolt runs out.
  function wake(age,i,s) {
    const lead=rule.from+age*rule.speed, spacing=.34;
    const a=max(1,floor((lead-rule.from-.5*rule.speed)/spacing));
    const b=floor((min(lead,rule.far)-rule.from)/spacing);
    for(let j=a;j<=b;j++) {
      const z=rule.from+j*spacing, y=s.ground(z), u=(lead-z)/(.5*rule.speed);
      if(u>1) continue;
      const k=(1-u)**2*(i===2?1.38:1), f=rand(j,6);
      glow(.26,z,y+.057,.61,.23,.053*k,.109*k,.28*k);
      glow(.32,z,y+.07+.036*f,.51,.061,.19*k,.33*k,.84*k);

      const lift=4*u*(1-u), h=lift*(.22+.25*f), w=.24+.21*rand(j,2);
      const x=-.66+.78*rand(j,7);
      const c=(1-u)*lift;
      const split=ramp(u,.48,.74);
      puff(x,z-.12*u,y+.18*h,.38+w,h*1.36,.74*c*(1-split));
      if(split>0) {
        puff(x,z-.3*u,y+h*.68,w*.69,h*.66,c*split);
        puff(x,z+.23*u,y+h,w*.47,h*.51,c*split);
      }
      glow(x,z-.12*u,y+.68*h,w,h,.19*c,.23*c,.46*c);
      glow(x,z+.12,y+h*.94,w*.54,h*.78,.26*c,.29*c,.46*c);
      const ember=ramp(u,.12,.32)*(1-ramp(u,.39,1));
      glow(.74,z,y+.082+.065*f,.44,.114,.79*ember,.19*ember,.065*ember);
      glow(.72,z,y+.081+.063*f,.36,.047,.79*ember,.46*ember,.16*ember);
    }
  }

  // Once the live edge reaches the limit, only cooling pieces stay.
  const run=(rule.far-rule.from)/rule.speed;
  function scatter(age,i,s) {
    const u=(age-run)/.32, fade=(1-u)**2, w=windows[i];
    const y=s.ground(rule.far)+w.y0;
    for(let j=0;j<21;j++) {
      const k=i*23+j, x=rand(k,23)*1.8-1;
      const z=rule.far+w.r*(2*rand(k,8)-1)+u*(rand(k,2)-.72)*2.1;
      const up=rand(k,15), h=y+(w.y1-w.y0)*rand(k,6)*(1-u)+u*(up*.85-u);
      if(h<y) continue;
      const a=(rand(k,3)-.68)*fade*.71, b=(up*.47-u*.51)*fade;
      arc(x,z,h,x+.12,z+a,h+b,.026*fade,.005,fade,4);
      glow(x,z,h,.096,.092,.29*fade,.61*fade,1.3*fade);
    }
    if(!rule.high[i]) glow(.46,rule.far,y+.06,1.92,.49,.21*fade,.41*fade,1.58*fade);
  }

  const travel=rule.blows.map(()=>ownLamp('#90baff',5.9));
  root.add(...travel);
  function bolt(t,i,z,s,age) {
    const w=windows[i], h=w.y1-w.y0,y=s.ground(z)+w.y0;
    seed=100*floor(t*15)+i*13001;
    const power=1+.14*sin(t*94)+.1*cos(t*63);
    const lamp=travel[i], highArc=rule.high[i];
    lamp.position.set(1.12*side,y+h*.54,z);
    lamp.intensity=(highArc?4.6:2.55)*power;
    // Blossom crowns and cloud banks use their own daylight shader.
    // Keep the reflected colour behind players on the road.
    const light=highArc?.13:.058;
    glow(-1.83,z,y+h*.57,3.98,3.44,light*.24,light*.51,light*2.35);
    // Keep the live filaments in the rule's vertical band. The light,
    // vapour and cooling fragments are free to spread outside it.
    bottom=y;
    top=y+h;
    if(!highArc) {
      glow(.44,z,y+.078,2.32,.42,.074,.16,.63);
      glow(.91,z,y+.084,1.61,.26,.089,.29,.93);
      low(z,y,w.r,h,age,power,i===2,s);
    } else high(z,y,w.r,h,power);
    bottom=-Infinity;
    top=Infinity;
  }
  const anvil=rule.from+.2, face=1.18;
  // Borrow the game's street lamps. No change to the number of scene lights.
  const forge=ownLamp('#839dff',5.4);
  root.add(forge);
  function charge(t,age,i) {
    const build=ramp(age,-.41,-.13), beat=build*(.83+.14*sin(t*35)+.09*sin(t*57));
    const h=(rule.high[i]?.57:.36)*beat+.15*build, y=face+h*.57;
    const w=(rule.high[i]?.49:.64)*build;
    forge.intensity=4*beat;
    forge.position.set(1.13*side,face+.39,anvil);
    glow(1.68,anvil-.71,2.13,1.22,1.54,.031*beat,.078*beat,.195*beat);
    glow(.9,anvil,face+.14,1.44,.95,.092*beat,.15*beat,.89*beat);
    glow(.87,anvil,y,.35+w,.36+h,.15*beat,.48*beat,1.38*beat);
    glow(.87,anvil,y,w,h,4*beat,4.7*beat,5*beat);
    for(let j=0;j<4;j++) {
      const d=j%2?1:-1, k=rand(seed,j);
      const a=anvil+d*w*(.26+.54*k), b=y+h*(.12+.58*rand(j,seed));
      arc(.79,anvil,y,.58,a,b,.035,.021,beat,4);
      arc(.58,a,b,.86,anvil+d*w*1.22,face+.01,.021,.011,beat,8,.27);
    }
    glow(.92,anvil,face+.044,1.01,.058,.56*beat,.95*beat,1.73*beat);
  }
  function pressure(age,s) {
    const u=age/.36, radius=.34+2.34*u*(2-u), k=(1-u)**2;
    let x=0,z=anvil+radius,y=s.ground(z)+.09;
    for(let j=1;j<=44;j++) {
      const a=j*PI/22, X=radius*.69*sin(a), Z=anvil+radius*cos(a), Y=s.ground(Z)+.09;
      const w=.026+.047*k;
      vertex(x,z,y-w,-1,0,.59*k,.54*k,.39*k,1);
      vertex(x,z,y+w,1,0,.59*k,.54*k,.39*k,1);
      vertex(X,Z,Y-w,-1,0,.59*k,.54*k,.39*k,1);
      vertex(X,Z,Y+w,1,0,.59*k,.54*k,.39*k,1);
      x=X; z=Z; y=Y;
    }
  }

  // Solve the time to the first bounce. Horizontal motion slows after contact.
  function sparks(age,i,s) {
    for(let j=0;j<52;j++) {
      const k=i*91+j, a=age-.041*rand(k,1);
      if(a<=0) continue;
      const vx=rand(k,2)*5-2.5, vz=(j%3?1:-1)*(1+rand(k,3)*7.5);
      const up=rand(k,4)*10.4-3, speed=sqrt(up*up+64*face);
      const land=(up+speed)/32, after=max(0,a-land);
      const bounce=speed*(.24+.19*rand(k,5));
      if(after>bounce/16) continue;
      const z=anvil+vz*(a-.53*after), x=.71+vx*a;
      const y=after>0?after*(bounce-16*after)+s.ground(z):face+a*(up-16*a)+s.ground(z)*(a/land)**2;
      const vy=after>0?bounce-32*after:up-32*a;
      const heat=1-a/(land+bounce/16), p=.4+rand(k,6);
      const l=.044*heat+.008, w=(.012+.022*heat)*p;
      const dz=l*vz, dy=l*vy, m=1.36*w/max(.03,sqrt(dz*dz+dy*dy));
      const r=p*min(3,heat*4), g=r*heat*heat, b=g*heat**5;
      vertex(x,z-dz+m*dy,y-dy-m*dz,-1,-1,r,g,b,1);
      vertex(x,z+dz+m*dy,y+dy-m*dz,1,-1,r,g,b,1);
      vertex(x,z-dz-m*dy,y-dy+m*dz,-1,1,r,g,b,1);
      vertex(x,z+dz-m*dy,y+dy+m*dz,1,1,r,g,b,1);
      glow(x,z,y,w*1.6,w*1.6,r,g,b);
    }
  }
  function flash(k) {
    glow(1.34,anvil,face,1.96,1.35,.27*k,.16*k,.076*k);
    glow(1.38,anvil,face,.66,.42,4*k,3.8*k,3.47*k);
    for(let j=0;j<14;j++) {
      const a=PI*(j+rand(j,36)*.63)/7, d=.47+rand(j,85)*1.48;
      const z=cos(a)*d, y=sin(a)*d*.71;
      const w=.026+.03*rand(j,23);
      vertex(1.38,anvil-y*w,face+z*w,-1,0,3*k,2.4*k,1.4*k,1);
      vertex(1.38,anvil+y*w,face-z*w,1,0,3*k,2.4*k,1.4*k,1);
      vertex(1.37,anvil+z-.01*y,face+y+.01*z,-1,1,k,.67*k,.24*k,1);
      vertex(1.37,anvil+z+.01*y,face+y-.01*z,1,1,k,.67*k,.24*k,1);
    }
  }
  function blow(age,i,z,s) {
    if(age<.36) pressure(age,s);
    sparks(age,i,s);
    if(age>=.44) return;
    const k=1-ramp(age,0,.44), burst=1-ramp(age,0,.13);
    const white=age<1/60;
    const reflected=1-ramp(age,.084,.26);
    glow(2.04,anvil-.98,1.92,1.77,1.75,.074*reflected,.19*reflected,.41*reflected);
    glow(1.86,anvil-.26,2.47,.86,.92,.052*reflected,.099*reflected,.19*reflected);
    forge.intensity=4*k+6*burst;
    forge.position.set(side*1.24,face+.21,anvil);
    glow(1.74,anvil-.55,2.11,1.27,1.35,.034*k,.056*k,.171*k);
    glow(1.14,anvil,face,1.34,.59,.79*k,.27*k,.06*k);
    glow(1.31,anvil,face,1.21,.73,burst*.71,burst*.48,burst*.18);
    glow(1.36,anvil,face,2.38,.096,2*burst,2*burst,1.68*burst);
    if(burst>0) flash(white?1:.42*burst);
    if(age<.26) {
      const d=windows[i], y=s.ground(z)+(rule.high[i]?d.y0:d.y1*.52);
      const f=1-ramp(age,.06,.26);
      arc(.83,anvil,face,-.27,z,y,.053,.032,f,16,.21,.92);
      arc(.88,anvil,face,-.7,z+.15,y,.025,.01,f,8,.29,.88);
    }
  }
  function draw(t,s) {
    n=0;
    forge.intensity=0;
    side=root.rotation.y>0?-1:1;
    for(let i=0;i<rule.blows.length;i++) {
      const z=rule.bolt(t,i), age=t-rule.blows[i];
      seed=100*floor(t*15)+i*13001;
      if(age>=-.41 && age<0) charge(t,age,i);
      if(age>=0 && age<.87) blow(age,i,z,s);
      travel[i].intensity=0;
      if(age>=0 && age<run+.5 && !rule.high[i]) wake(age,i,s);
      if(z!==null) bolt(t,i,z,s,age);
      else if(age>=run && age<run+.32) scatter(age,i,s);
    }
    mesh.visible=n>0;
    g.setDrawRange(0,n*1.5);
    pos.needsUpdate=uv.needsUpdate=tint.needsUpdate=true;
  }
  return {root,draw};
}
