// The falling beard and its four rolls give way beneath the combing hand.
import * as T from 'three';
import {KING_SCALE} from './zeus-rig.js';
import {S,smooth} from './kit.js';
import {fleece} from './zeus-cloud.js';
const {sin,cos,abs,max,min}=Math;

// Bake the groove once. Its outer turn runs out along the top of the roll.
function spiral(){
  const w=384,h=144,field=new Float32Array(w*h).fill(1);
  for(let i=0;i<420;i++){
    const angle=8.49-i*.024, r=2+.064*i+.00018*i*i;
    const x=w-73+r*cos(angle),y=73+r*sin(angle);
    for(let v=max(0,Math.floor(y)-25);v<min(h,y+26);v++)
      for(let u=max(0,Math.floor(x)-25);u<min(w,x+26);u++){
        const d=((x-u)**2+(y-v)**2)/575;
        field[u+v*w]=min(field[u+v*w],d);
      }
  }
  const bytes=new Uint8Array(w*h*4);
  for(let i=0;i<field.length;i++)field[i]=Math.pow(field[i],.42);
  for(let i=0;i<field.length;i++){
    bytes[i*4]=128+min(125,max(-125,480*(field[i-2]-field[i+2])||0));
    bytes[i*4+1]=128+min(125,max(-125,480*(field[i-2*w]-field[i+2*w])||0));
    bytes[i*4+2]=255*field[i]; bytes[i*4+3]=255;
  }
  const tex=new T.DataTexture(bytes,w,h);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

// Shape the silhouette in the mesh so the shelves also read in reflection.
function roll(nx,ny){
  const g=new T.PlaneGeometry(1,1,nx,ny), pos=g.attributes.position;
  const knot=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  g.setAttribute('knot',knot);
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2, v=pos.getY(i)*2;
    const a=v*1.57, end=max(0,(abs(u)-.64)/.36), round=cos(end*1.57);
    const rib=sin(14*u-.82*cos(a))+.44*sin(23*u+v);
    const fluff=.5*sin(33*u+3*v)+.25*sin(47*u-5*v);
    const y=sin(a)*round;
    const c=cos(1.57*u);
    knot.setXYZ(i,sin(1.57*u),c*sin(a),c*cos(a));
    const x=abs(u)>.64?Math.sign(u)*(.64+.36*sin(end*1.57)):u;
    pos.setXYZ(i,x*.5+.006*fluff*(1-y),(y-1)*.98+(.033*rib+.021*fluff)*(1-y),-.48+round*cos(a)*(.265+.025*rib+.013*fluff));
    g.attributes.uv.setXY(i,.5+.5*x,.5+.5*y);
  }
  g.computeVertexNormals();
  return g;
}

// The undercoat closes the gaps where the locks overlap. The shorter
// locks sweep out into the roots of the steps, the longer ones pool below.
function locks(nx,ny){
  // Centre, breadth, depth, hem, bend, direction of the tip.
  const arcs=[
    [0,4.63,-2.61,-1.2,0,0],
    [-3.23,1.63,-2.46,-.57,.35,-.67],
    [3.05,1.96,-2.43,-.29,1.67,.59],
    [-1.57,2.09,-1.92,-.72,2.61,-.77],
    [1.32,2.1,-1.75,-.63,.93,.46],
    [-.09,1.84,-1.51,.49,2.31,-1.02],
    [.86,1.51,-1.42,3.54,4.83,1.74],
    [-.53,1.39,-1.37,6.51,.1,-1.86]
  ];
  const g=new T.BufferGeometry(),pos=[],uv=[],indices=[];
  for(const [x,r,z,bottom,a,tip] of arcs){
    const backing=!tip;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const v=j/ny,u=2*i/nx-1,h=bottom+v*(12.42-bottom),f=h/12.42;
      const t=sin(u*1.54),round=cos(u*1.54);
      const turn=smooth(bottom+2.56,bottom,h);
      const waist=1-.18*f*f-.42*smooth(.67,1,f);
      const wave=(.57*sin(1.09*h+a)+.21*cos(1.83*h-.55*a))*smooth(1,.74,f);
      const centre=x*waist+(backing?0:wave+tip*turn);
      const swell=1+.095*sin(1.89*h+a)+.036*sin(3.12*h+.81*a)-.27*turn;
      const width=r*waist*(backing?1:swell);
      const strand=3.1*u+.27*sin(1.74*h+a+u);
      const fluff=.057*cos(5*strand)+.03*sin(9*strand+h);
      const y=h-(.24+.12*x*x)*f*f+.13*round+turn*(.67-.92*round+.12*sin(6*u+a));
      const d=z-.82*(1-round)+.13*sin(h*1.94+a+u)-3.49*smooth(.8,1,f)-.5*turn;
      const n=pos.length/3;
      pos.push(centre+width*t,y,d+fluff);
      uv.push(strand,round);
      if(j&&i)indices.push(n-nx-2,n-nx-1,n,n-nx-2,n,n-1);
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function treasure(root){
  const shapes=[locks(11,38),locks(7,23),locks(4,13)];
  const rolls=[roll(36,16),roll(24,12),roll(16,8)];
  const wool={value:fleece()}, ledges=CURLS.map(([x,h,w])=>new T.Vector4(x*S,h*S,w*S,1));
  const comb={value:new T.Vector4()};
  const state=CURLS.map(()=>new T.Vector4());
  const timers=CURLS.map(()=>({left:0,start:0,from:0}));
  let last;
  const rake=`
    uniform vec4 comb;
    // Signed distance to the fingers. A single smaller recoil follows the dip.
    vec2 bend(vec2 at){
      float x=(at.x-comb.x)*comb.z;
      float y=at.y-comb.y;
      float push=1.-smoothstep(.09,2.14,abs(x-.17));
      float spring=1.-smoothstep(0.,1.83,abs(x+2.55));
      float strength=comb.w*(1.-smoothstep(.51,2.93,abs(y)));
      return strength*vec2(comb.z*(push-.35*spring),.34*spring-.74*push);
    }
  `;
  const fall=new T.Mesh(shapes[0],new T.ShaderMaterial({
    uniforms:{wool,comb,tousle:{value:0},chin:{value:0},steps:{value:ledges}},
    vertexShader:`
      ${rake}
      uniform float chin,tousle;
      varying vec3 n,q;
      varying vec2 lock;
      void main(){
        n=normal; q=position; lock=uv;
        float loose=smoothstep(.22,4.34,abs(q.x));
        q.x+=tousle*loose*(.21*sign(q.x)+.19*sin(1.69*q.y+.51*q.x));
        q.y+=tousle*loose*.11*cos(q.x*1.65+q.y);
        q.y-=(.42+1.16*chin)*smoothstep(6.6,12.42,q.y);
        if(comb.w>0.){
          vec2 b=bend(q.xy*vec2(1.23,${KING_SCALE}));
          q.x+=.54*b.x;
          q.y+=.46*b.y;
          q.z+=.58*b.y;
          n.x+=.35*b.x;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      uniform vec4 steps[${CURLS.length}];
      uniform sampler2D wool;
      varying vec3 n,q;
      varying vec2 lock;
      void main(){
        vec4 m=texture2D(wool,q.xy*vec2(.17,.082));
        float l=dot(normalize(n),vec3(-.38,.58,.35))+.26*(m.g-m.r)+.19*(m.b-.72);
        float hair=.06*sin(5.*lock.x+.31*q.y)+.034*sin(9.*lock.x+.7*q.y);
        float crest=.68*l+.18*lock.y+hair+.16*(m.a-.5)-.085;
        vec3 c=mix(vec3(.281,.236,.396),vec3(1.09,.92,.86),smoothstep(-.3,.96,crest));
        float shade=0.;
        for(int i=0;i<${CURLS.length};i++){
          vec4 stepAt=steps[i];
          vec2 d=q.xy*vec2(1.23,${KING_SCALE})-stepAt.xy-vec2(.11,-1.92);
          d.x=max(0.,abs(d.x)-stepAt.z*.35);
          shade=max(shade,stepAt.w*(1.-smoothstep(.32,1.87,length(d))));
        }
        c*=1.-.63*shade-.17*smoothstep(9.2,11.31,q.y);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  const curls=new T.InstancedMesh(rolls[0],new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{wool,comb,charge:{value:state},scroll:{value:spiral()}},
    vertexShader:`
      ${rake}
      varying vec2 p,groove;
      attribute vec3 knot;
      varying vec3 cue,n;
      uniform vec4 charge[${CURLS.length}];
      void main(){
        vec4 roll=charge[gl_InstanceID];
        cue=roll.xyz;
        float tight=roll.y;
        p=vec2(instanceMatrix[3].x<0.?1.-uv.x:uv.x,uv.y);
        n=vec3(normal.x*.16,normal.y*2.15,normal.z);
        vec3 local=position;
        groove=p;
        if(tight>0.){
          // Wind the end spiral into the whole lock as the shelf disappears.
          float c=cos(roll.w),s=sin(roll.w);
          vec2 centre=vec2(.81,.5);
          vec2 uvTip=(p-centre)*vec2(2.67,1.);
          vec2 coil=vec2(sign(instanceMatrix[3].x)*knot.x,knot.y);
          vec2 turn=mat2(c,s,-s,c)*mix(uvTip,.46*coil,tight);
          groove=centre+turn*vec2(.375,1.);
          local=mix(local,vec3(.5*knot.x,knot.y-1.,.51*knot.z-.76),tight);
          n=mix(n,knot,tight);
        }
        vec4 q=instanceMatrix*vec4(local,1.);
        // The root turns up and back into the falling strand.
        float root=(1.-tight)*(1.-smoothstep(.0,.32,p.x));
        float side=sign(instanceMatrix[3].x);
        q.z+=.14-root*.63;
        float hem=(1.-tight)*(1.-smoothstep(.0,.21,p.y))*instanceMatrix[1].y;
        q.y-=.21*hem;
        q.x+=side*.18*hem;
        q.x-=side*root*(1.-p.y)*.81*instanceMatrix[1].y;
        q.y+=root*(.49+.53*(1.-p.y))*instanceMatrix[1].y;
        if(comb.w>0.){
          vec2 b=bend(q.xy);
          q.xy+=vec2(.64*b.x,b.y*(.43+.57*p.y));
          q.z+=.25*b.y;
          n.x+=.17*b.x;
        }
        gl_Position=projectionMatrix*modelViewMatrix*q;
      }`,
    fragmentShader:`
      uniform sampler2D wool,scroll;
      varying vec2 p,groove;
      varying vec3 cue,n;
      void main(){
        float stream=p.y-.056*sin(8.*p.x+2.6*p.y)-.23*exp(-9.*p.x);
        float lane=stream*14.+.61*sin(14.*p.x+stream);
        vec4 m=texture2D(wool,vec2(p.x*.68,stream*.5));
        vec3 g=texture2D(scroll,groove+.008*(m.rg-.5)).rgb;
        float along=1.-smoothstep(.54,.79,p.x);
        vec2 tufts=.48*(m.rg-.5);
        tufts.y+=along*(.22*sin(lane)+.061*cos(2.45*lane));
        vec3 N=normalize(n+vec3((g.xy-.5)*1.67+tufts,0.));
        float l=dot(N,vec3(-.47,.84,.29))+.23*(m.b-.7)+.15*(m.a-.5);
        float f=smoothstep(-.95,1.12,l+.42*p.y-.43);
        vec3 c=mix(vec3(.332,.283,.433),vec3(1.21,.982,.91),f);
        c*=(.72+.28*g.z)*(.58+.42*smoothstep(.0,.52,p.y));
        c+=vec3(.66,.48,.29)*smoothstep(.65,.976,p.y)*smoothstep(.05,.2,p.x);
        float folds=.68*f+.32*g.z+.055*along*sin(lane);
        vec3 hot=mix(vec3(.126,.004,.026),vec3(.94,.052,.132),smoothstep(.12,.79,folds));
        hot+=vec3(.39,.31,.29)*smoothstep(.61,1.,folds);
        hot+=vec3(.42,.21,.17)*smoothstep(.88,.98,p.y);
        float join=smoothstep(.01,.175,p.x+.05*(m.b-.7)+.035*(1.-p.y));
        // A few tapering locks trail under the roll.
        float comb=cos(32.*p.x-13.*p.y+.87*sin(11.*p.x)+.58*m.r);
        float fringe=.054-.047*pow(.5+.5*comb,3.)+.026*(m.b-.7);
        float edge=smoothstep(fringe-.01,fringe+.019,p.y);
        if(cue.z>0.)c=mix(c,vec3(.49,.158,.049),cue.z*(1.-smoothstep(.18,.75,N.z)));
        gl_FragColor=vec4(mix(c,hot,cue.x),mix(join*edge,1.,cue.y));
      }`
  }),CURLS.length);
  const stamp=new T.Object3D();
  curls.frustumCulled=fall.frustumCulled=false;
  curls.renderOrder=-1;
  root.add(fall,curls);
  return (b,s,t,cloud,lod)=>{
    const change=b.mode==='roar', age=kingAge(b);
    const enter=change&&b.phase===2, sink=change&&b.phase===3;
    const length=enter?smooth(.78,2.38,age):sink?1-smooth(.13,1.04,age):+(b.phase===2);
    fall.visible=length>.001;
    curls.visible=false;
    if(sink){
      // Back the parting while the old fringe folds under the new crown.
      const fill=smooth(.42,.64,age)*smooth(1.02,.86,age);
      if(fill>.001)cloud.puff(0,s.face.elements[13]+1.72,-6.59,3.54*fill,1.15*fill,0,1,0,.61);
      if(s.inhale>.001)for(let i=-1;i<=1;i+=2){
        cloud.put(i*(9.72-.41*s.inhale),.52+.22*s.inhale,.32,6.14,4.57*s.inhale,.11*i);
      }
      const wash=sin(Math.PI*smooth(.13,2.4,age));
      if(wash>0)for(let i=-1;i<=1;i+=2)cloud.put(i*(6.9+age*1.52),-.46,-1.03,9.2,9*wash);
    }
    if(!fall.visible)return;
    fall.geometry=shapes[lod];
    curls.geometry=rolls[lod];
    // Submerge the hem while keeping the top of the beard under the chin.
    const tip=sink?.32*(1-length)+length:length;
    fall.scale.set(1.23*(.51+.49*length),KING_SCALE*tip,1);
    const y=sink?s.lip.y+.35-12.04*tip-1.6*smooth(.62,1.04,age):enter?(1-length)*(s.lip.y-.53):0;
    fall.position.set(.55*s.rattle+(1-length)*s.lip.x*KING_SCALE,y*KING_SCALE,-1.47*(1-length));
    fall.material.uniforms.chin.value=s.chin;
    fall.material.uniforms.tousle.value=s.tousle;
    const press=b.mode==='sway'?smooth(.47,.19,b.t):b.mode==='wipe'?1:
      b.mode==='idle'&&s.sleeve?smooth(.22,0,age):0;
    comb.value.set((b.spot-b.x)*S,b.level*S,b.face,press);
    // The bolt and the contact shadow use the moving roll's centre and span.
    s.curlSteps=ledges;
    s.curlState=state;
    for(let i=0;i<CURLS.length;i++){
      const red=kingRed(b,i),shock=kingShock(b,i),left=kingFurl(b,i);
      const heat=red>0?.73+.27*smooth(0,.42,red):shock>=0?smooth(TUNE.boss.bolt,0,shock):0;
      const timer=timers[i],cue=state[i];
      // A hit can interrupt either turn, even shortening a bolt's timer.
      if(last!==b||left>timer.left||left>.35&&timer.left-left>.12){
        timer.from=last===b?cue.y:0;
        timer.start=left>TUNE.boss.furl-.27?TUNE.boss.furl:last===b&&left>.35?left:0;
      }
      timer.left=left;
      const elapsed=timer.start-left;
      const snap=timer.start>0?smooth(0,.12,elapsed):1;
      const opening=smooth(.35,0,left);
      const tight=(timer.from+(1-timer.from)*snap)*(1-opening);
      const bounce=left>0&&elapsed>=.12&&elapsed<.24?sin(Math.PI*(elapsed-.12)/.12):0;
      const spring=left>0&&left<.35?sin(opening*Math.PI*2)*.13:0;
      const singe=timer.start===TUNE.boss.furl&&left>0?smooth(.27,.064,elapsed):0;
      cue.set(heat,tight,singe,3.8*tight+.28*bounce+spring);
      const v=ledges[i],c=CURLS[i],start=1.62+i*.44;
      const k=enter?smooth(start,start+.42,age):sink?1-smooth(.03,.62,age):1;
      const plop=enter?.14*sin(18*(age-start-.42))*smooth(start+.77,start+.42,age)*k:0;
      const sway=red?.048*sin(62*red)*(.54+.46*red)*(s.quiet?.16:1):0;
      const wind=tight+.055*bounce+spring;
      const w=c[2]*S, span=w+(1.54-w)*wind;
      const x=c[0]*S*(1-.5*wind), y=c[1]*S+.24*wind+.48*sin(Math.PI*tight);
      const height=1-.23*tight+.06*bounce;
      stamp.position.set(x*(.47+.53*k)+s.rattle*(1.16-.24*i),y-(1-k)*1.1+sway+1.46*plop,-.21*tight);
      stamp.scale.set(span*(k+.59*plop),height*(k+plop),k);
      stamp.rotation.z=.14*s.rattle;
      v.set(stamp.position.x,stamp.position.y+.49*tight,span,k*(1-.46*tight));
      if(singe>0){
        const puff=.29*sin(Math.PI*elapsed/.27);
        if(puff>.001)cloud.puff((x+Math.sign(x)*span*.41)/KING_SCALE,(y+.13+elapsed*2.9)/KING_SCALE,.03,puff,puff*.79,.35,1,0,i*.32);
      }
      stamp.updateMatrix();
      curls.setMatrixAt(i,stamp.matrix);
      if(k>0)curls.visible=true;
    }
    last=b;
    curls.instanceMatrix.needsUpdate=true;
    const foam=sink?sin(Math.PI*smooth(.12,1.65,age)):0;
    cloud.put(-1.6,-.04,-.72,11,4.14*length);
    cloud.put(2.6,-.05,-.81,10.4,3.84*length);
    if(foam>0)for(let i=-1;i<=1;i+=2)cloud.put(7.7*i,.4,-1.7,9,8.3*foam);
  };
}
