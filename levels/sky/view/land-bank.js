// The road and floating ledges share a soft relief, lit from the moving disc.
import * as T from 'three';
import {X,Y,rnd} from './kit.js';
import {HILLS,uHills} from './hills.js';
import {CLOUD_LIGHT} from './land-cloud.js';

// Fuse shallow spheres into a seamless relief. Store height and slope for the light.
function fleece(){
  const w=512,h=256,d=new Float32Array(w*h),pixels=new Uint8Array(w*h*4);
  let seed=5;
  const rand=()=>rnd(++seed),at=(x,y)=>(x&511)+(y&255)*w;
  function lobe(x,y,r,z){
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
      const a=r*r-(x-i)**2-(y-j)**2;
      if(a<=0)continue;
      const k=at(i,j),v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/7);
      d[k]=Math.max(d[k],v)+1.75*s*s;
    }
  }
  for(let i=0;i<16;i++)for(let j=0;j<10;j++){
    const x=(i+rand()*.65)*32,y=(j+rand()*.7)*25.6,r=21+rand()*11;
    lobe(x,y,r,0);
    for(let k=0;k<8;k++){
      const a=rand()*6.28,b=rand()*.88;
      lobe(x+Math.cos(a)*b*r,y+Math.sin(a)*b*r,6+rand()*7,r*Math.sqrt(1-b*b)-9);
    }
  }
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const k=at(i,j)*4;
    let x=0,y=0;
    for(let a=1;a<9;a*=2){
      x+=(d[at(i-a,j)]-d[at(i+a,j)])/(8*a);
      y+=(d[at(i,j-a)]-d[at(i,j+a)])/(8*a);
    }
    const l=126/Math.sqrt(1+x*x+y*y);
    pixels[k]=128+l*x;pixels[k+1]=128+l*y;
    pixels[k+2]=Math.min(255,d[k/4]*6.7);pixels[k+3]=255;
  }
  // Paint successive rounded crests into alpha, from the far row to the nearest.
  // Repeat the first rows across the seam so their overlap is identical.
  const puffs=[];
  for(let j=15;j>=0;j--)for(let i=0;i<18;i++){
    const x=(i+rand()*.65)*w/18,y=(j+rand()*.7)*16,r=18+rand()*11;
    puffs.push({x,y,r});
    for(let k=0;k<4;k++){
      const a=rand()*Math.PI;
      puffs.push({x:x+r*.67*Math.cos(a),y:y+r*.67*Math.sin(a),r:r*(.29+rand()*.17)});
    }
  }
  for(const start of [h,0,-h])for(const p of puffs){
    const y=p.y+start,r=p.r;
    for(let j=Math.max(0,Math.floor(y-r));j<=y+r&&j<h;j++)for(let i=Math.floor(p.x-r);i<=p.x+r;i++){
      const a=(i-p.x)/r,b=(j-y)/r,z=1-a*a-b*b;
      if(z<=0)continue;
      const light=42+149*b+84*Math.sqrt(z),k=4*at(i,j)+3;
      pixels[k]+=Math.round((Math.max(0,light)-pixels[k])*Math.min(1,z*4)*Math.min(1,r/21));
    }
  }
  const t=new T.DataTexture(pixels,w,h);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  return t;
}
export function banks(scene,W,land){
  W.cloud.uniforms.fleece={value:fleece()};
  const uniforms={...W.cloud.uniforms,uHills};
  const vertexShader=`
    ${HILLS}
    varying vec3 v;
    varying float rise;
    void main(){
      vec3 q=position;
      #ifdef USE_INSTANCING
        q=(instanceMatrix*vec4(position,1.)).xyz;
        v=vec3(q.x,uv);rise=0.;
      #else
        rise=hillY(q.x)*(1.-smoothstep(.22,2.38,abs(q.z)));
        v=q;q.y+=rise;
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }`;
  const fragmentShader=`
    varying vec3 v;
    varying float rise;
    uniform sampler2D fleece,noiseMap;
    ${CLOUD_LIGHT}
    void main(){
      #ifdef ISLAND
        vec2 p=vec2(v.x,v.z*1.65);
      #else
        vec2 p=vec2(v.x,v.y-.181*v.z+.16*rise);
      #endif
      vec3 n=texture2D(noiseMap,p*.052).rgb-.5;
      vec2 uv=(p+.034*n.xy)*vec2(.082,.23);
      vec4 relief=texture2D(fleece,uv);
      vec3 m=relief.rgb;
      vec3 b=texture2D(fleece,uv*2.7+.3).rgb;
      m=m*.84+b*.16;
      float shade=.47*(relief.a-.684)+.22*(m.b-.65)+.17*(m.g-.5)+.15*disc.x*(m.r-.5)+.033*n.z;
      #ifdef ISLAND
        vec2 q=vec2(abs(v.y-.5)*6.,v.z-.507);
        float edge=length(vec2(max(0.,q.x-2.52),q.y*1.44));
        if(edge>.399+.37*(m.b-.62)+.104*(relief.a-.64)+.019*n.x-.086*pow(abs(v.y-.5)*2.,4.))discard;
        float light=.42+.41*smoothstep(-.09,.22,q.y)-.1*smoothstep(.06,.27,-q.y)+shade*.73;
      #else
        float shoulder=smoothstep(.08,.84,rise);
        float lip=smoothstep(1.52,2.69,v.z-.89*v.y-.21*(relief.a-.6));
        float light=.708+shade*(1.-.81*shoulder);
        light-=.075*smoothstep(.4,1.38,abs(v.z))*(1.-smoothstep(1.42,2.08,abs(v.z)));
        light-=.43*lip+.19*shoulder*smoothstep(.16,1.35,v.z);
      #endif
      gl_FragColor=vec4(cloudColour(light),1.);
    }`;
  shore(scene,land,uniforms);
  folds(scene,uniforms);
  const mat=new T.ShaderMaterial({name:'Cloud road',uniforms,vertexShader,fragmentShader});
  const islands=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.ShaderMaterial({name:'Cloud ledges',uniforms,vertexShader,fragmentShader,defines:{ISLAND:1}}),RUINS.length);
  const matrix=new T.Matrix4();
  RUINS.forEach((l,i)=>islands.setMatrixAt(i,matrix.makeScale(X(l.w),1.65,1).setPosition(X(l.x+l.w/2),Y(l.y)-.52,.23)));
  scene.add(islands);
  // A low rolling back edge, a level lane, then the turn down into the water.
  const profile=[[-11.3,-.37],[-5,.102],[-3.4,.09],[-2,.09],[-1,.025],[0,0],[.65,.01],[1.24,.04],[1.67,.09],[2,.085],[2.25,-.046],[2.38,-.31],[2.38,-.67]];
  const pos=[],idx=[],n=profile.length,step=5;
  for(let i=0;i<=(land.to-land.from)*step;i++){
    const x=land.from+i/step;
    for(let j=0;j<n;j++){
      const [z,y]=profile[j],a=i*n+j;
      const roll=.055*Math.sin(6*x+j)+.026*Math.sin(9*x+2*j)+.068*Math.sin(x*2.5+j);
      const outside=Math.max(0,Math.min(1,(Math.abs(x)-86)/3));
      const slope=Math.max(0,-z-4.5)*.21*outside;
      pos.push(x,y-slope+roll*(j<3?1:j>10?0:Math.min(.33,Math.abs(z)*.32)),z);
      if(i&&j)idx.push(a-n-1,a-n,a,a-n-1,a,a-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  W.ground=new T.Mesh(g,mat);W.ground.layers.set(1);W.ground.frustumCulled=false;scene.add(W.ground);
  W.lay=(x,r)=>{
    r=Math.min(r,58);
    const start=Math.max(0,Math.floor((x-land.from-r)*step));
    g.setDrawRange(start*(n-1)*6,Math.ceil(r*step*2+2)*(n-1)*6);
  };
}

// Four overlapping lobes open with each jump. The walking surface stays at hillY.
function folds(scene,uniforms){
  const mat=new T.ShaderMaterial({name:'Rising billows',uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      ${HILLS}
      uniform float t;
      varying vec2 p;
      varying float fade,y;
      void main(){
        vec4 h=uHills[int(instanceColor.r)];
        vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
        p=uv;
        float up=h.y/3.1;
        fade=smoothstep(0.,.26,up);
        q.x*=1.+.11*(1.-up);
        q.x+=h.x;
        q.y*=up*(1.+.015*sin(t*2.+q.x));
        y=q.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      ${CLOUD_LIGHT}
      uniform sampler2D roll,fleece;
      varying vec2 p;
      varying float fade,y;
      void main(){
        vec4 m=texture2D(roll,p);
        float detail=texture2D(fleece,p*vec2(.51,.68)).a-.62;
        float light=.36+.55*(p.y-.41)+.31*(m.g-.5)+.13*(m.b-.5)+.14*detail;
        float a=smoothstep(.07,.82,m.a)*smoothstep(.09,.46,p.y)*smoothstep(.02,.85,y);
        a*=smoothstep(.08,.27,min(p.x,1.-p.x));
        gl_FragColor=vec4(cloudColour(light),fade*a);
      }`});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,4*uHills.value.length);
  const matrix=new T.Matrix4();
  // The slot travels with the instance, even in a phone backdrop strip.
  const slot=new T.Color();
  for(let i=0;i<mesh.count;i+=4){
    slot.setRGB(i/4,0,0);
    for(let j=0;j<4;j++)mesh.setColorAt(i+j,slot);
    mesh.setMatrixAt(i,matrix.makeScale(5.29,3.76,1).setPosition(-.06,1.84,1.76));
    mesh.setMatrixAt(i+1,matrix.makeScale(4.72,3.04,1).setPosition(-1.32,1.03,1.81));
    mesh.setMatrixAt(i+2,matrix.makeScale(5.36,3.04,1).setPosition(1.46,.75,1.85));
    mesh.setMatrixAt(i+3,matrix.makeScale(7.75,2.46,1).setPosition(-.16,.31,2.02));
  }
  mesh.layers.set(1);mesh.renderOrder=1;mesh.frustumCulled=false;scene.add(mesh);
}

// A few rolling crests break the waterline. The thinner veil drifts past their feet.
function shore(scene,land,uniforms){
  const mat=new T.ShaderMaterial({name:'Waterline mist',uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t;
      varying vec2 p;
      varying float mist,height;
      void main(){
        p=uv;
        vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
        float seed=instanceMatrix[3].x;
        mist=step(2.6,q.z);
        q.y+=.024*sin(.53*t+seed*3.);
        // Fade the upper crests out before the road mesh intersects them.
        height=q.z<2.35?q.y:1.;
        q.x+=mist*(3.*sin(seed+.076*t));
        if(sin(seed*8.)<0.)p.x=1.-p.x;
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      ${CLOUD_LIGHT}
      uniform sampler2D roll,fleece;
      uniform float t;
      varying vec2 p;
      varying float mist,height;
      void main(){
        vec4 m=texture2D(roll,p);
        float fold=texture2D(fleece,p*vec2(.48,.35)-vec2(.009*t,0.)).a-.63;
        float light=.25+.49*smoothstep(.44,.8,p.y)+.32*(m.g-.5)+.15*(m.b-.5)+.19*fold;
        float veil=smoothstep(.04,.87,m.b+.27*fold);
        float opacity=mix(smoothstep(.05,.81,m.a),.4*veil,mist)*smoothstep(.16,.33,p.y);
        gl_FragColor=vec4(cloudColour(mix(light,.71+fold,.94*mist)),opacity*smoothstep(.13,.31,height));
      }`});
  const stride=1.94,count=Math.ceil((land.to-land.from)/stride);
  const bank=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,3*count+Math.ceil(count/4));
  const matrix=new T.Matrix4();
  for(let i=0;i<count;i++){
    const x=land.from+stride*i+.54*rnd(i,45),s=.86+.31*rnd(i,43);
    bank.setMatrixAt(i,matrix.makeScale(3.58*s,1.29*s,1).setPosition(x-.43,-.135,-2.14));
    bank.setMatrixAt(count+i,matrix.makeScale(2.96*s,1.12*s,1).setPosition(x-1,.096,1.92));
    bank.setMatrixAt(2*count+i,matrix.makeScale(3.29*s,1.36*s,1).setPosition(x,-.119+.14*rnd(i,22),2.47));
    if(i%4===0)bank.setMatrixAt(3*count+i/4,matrix.makeScale(7.4*s,.56*s,1).setPosition(x,-.231,2.79));
  }
  bank.layers.set(1);bank.renderOrder=2;scene.add(bank);
}

// A repeating skyline of softly scalloped banks and two branching tree silhouettes.
export function distance(scene,sky){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d');
  let seed=327;
  const rand=()=>rnd(++seed);
  function tuft(x,y,r,depth){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    if(depth)for(let i=0;i<10;i++){
      const a=i*.628+rand()*.45;
      tuft(x+r*.86*Math.cos(a),y+r*.86*Math.sin(a),r*(.18+.2*rand()),depth-1);
    }
  }
  c.fillStyle='#f00';c.fillRect(0,169,512,90);
  for(let i=0;i<16;i++){
    const r=31+rand()*38,x=i*32;
    for(const a of [x,x<256?x+512:x-512])tuft(a,183-.56*r+Math.sin(i*1.57)*12,r,2);
  }
  c.globalCompositeOperation='lighter';c.fillStyle=c.strokeStyle='#0f0';
  for(const x of [98,328]){
    c.lineWidth=13;
    c.beginPath();c.moveTo(x,205);c.lineTo(x-3,105);c.stroke();
    for(let i=-1;i<=1;i++){
      const y=65+Math.abs(i)*26+rand()*14;
      c.lineWidth=6;c.beginPath();c.moveTo(x,151);c.lineTo(x+52*i,y);c.stroke();
      tuft(x+45*i,y,32+rand()*8,2);
    }
  }
  const mask=new T.CanvasTexture(canvas);mask.wrapS=T.RepeatWrapping;
  const mat=new T.ShaderMaterial({name:'Blue distance',uniforms:{mask:{value:mask},air:sky.u.low,red:sky.u.red,night:sky.u.night},
    vertexShader:`
      varying vec3 v;
      void main(){
        v=vec3(uv,instanceMatrix[3].z);
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform sampler2D mask;
      uniform vec3 air;
      uniform float red,night;
      void main(){
        float z=-v.z;
        bool grove=z<30.;
        vec2 uv=vec2(v.x*(grove?38.:z<52.?16.:11.),v.y);
        vec2 m=texture2D(mask,uv).rg;
        if((grove?m.g:m.r)<.48)discard;
        float k=grove?.54:z<52.?.38:.22;
        vec3 blue=mix(vec3(.16,.319,.56),vec3(.029,.053,.131),night);
        blue=mix(blue,vec3(.17,.088,.153),red);
        gl_FragColor=vec4(mix(air,blue,k*smoothstep(.15,.72,v.y)),1.);
      }`});
  const layers=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,3);
  const a=new T.Matrix4();
  layers.setMatrixAt(0,a.makeScale(660,32,1).setPosition(104,1,-71));
  layers.setMatrixAt(1,a.makeScale(660,23,1).setPosition(119,-1,-39));
  layers.setMatrixAt(2,a.makeScale(660,8,1).setPosition(127,.63,-23));
  scene.add(layers);
}
