// The road and floating ledges share a soft relief, lit from the moving disc.
import * as T from 'three';
import {X,Y,rnd} from './kit.js';
import {HILLS,uHills} from './hills.js';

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
    uniform float night,red,dusk;
    uniform vec3 disc;
    void main(){
      #ifdef ISLAND
        vec2 p=vec2(v.x,v.z*1.65);
      #else
        vec2 p=vec2(v.x,min(.0,v.y)-.195*v.z+.72*rise);
      #endif
      vec3 n=texture2D(noiseMap,p*.052).rgb-.5;
      vec2 uv=(p+.034*n.xy)*vec2(.082,.23);
      vec4 relief=texture2D(fleece,uv);
      vec3 m=relief.rgb;
      vec3 b=texture2D(fleece,uv*2.7+.3).rgb;
      m=m*.84+b*.16;
      float shade=.56*(relief.a-.64)+.27*(m.b-.65)+.2*(m.g-.5)+.15*disc.x*(m.r-.5)+.033*n.z;
      #ifdef ISLAND
        vec2 q=vec2(abs(v.y-.5)*6.,v.z-.507);
        float edge=length(vec2(max(0.,q.x-2.52),q.y*1.44));
        if(edge>.399+.37*(m.b-.62)+.104*(relief.a-.64)+.019*n.x-.086*pow(abs(v.y-.5)*2.,4.))discard;
        float light=.42+.41*smoothstep(-.09,.22,q.y)-.1*smoothstep(.06,.27,-q.y)+shade*.73;
      #else
        float lip=smoothstep(1.63,2.38,v.z);
        float light=.684+.036*smoothstep(-.1,.2,v.y)+shade;
        light-=.299*lip+.104*smoothstep(2.27,2.38,v.z);
        light-=.1*smoothstep(.3,1.8,rise)*smoothstep(.4,1.5,v.z);
      #endif
      light=clamp(light,0.,1.);
      vec3 day=mix(vec3(.289,.35,.517),vec3(.755,.715,.782),smoothstep(.0,.73,light));
      day=mix(day,vec3(1.096,.955,.847),smoothstep(.44,.94,light));
      day*=mix(vec3(1.),vec3(.95,.83,.94),dusk);
      vec3 moon=mix(vec3(.066,.099,.196),vec3(.574,.614,.827),light*(.6+.4*light));
      vec3 rose=mix(vec3(.079,.045,.099),vec3(.508,.315,.33),light*(.52+.48*light));
      gl_FragColor=vec4(mix(day,mix(moon,rose,red),night),1.);
    }`;
  const mat=new T.ShaderMaterial({name:'Cloud road',uniforms,vertexShader,fragmentShader});
  const islands=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.ShaderMaterial({name:'Cloud ledges',uniforms,vertexShader,fragmentShader,defines:{ISLAND:1}}),RUINS.length);
  const matrix=new T.Matrix4();
  RUINS.forEach((l,i)=>islands.setMatrixAt(i,matrix.makeScale(X(l.w),1.65,1).setPosition(X(l.x+l.w/2),Y(l.y)-.52,.23)));
  scene.add(islands);
  // A low rolling back edge, a level lane, then the turn down into the water.
  const profile=[[-11.3,-.37],[-8,-.165],[-5,.102],[-3.4,.09],[-2,.09],[-1,.025],[0,0],[.65,.01],[1.24,.04],[1.67,.09],[2,.085],[2.25,-.046],[2.38,-.31],[2.38,-.67]];
  const pos=[],idx=[],n=profile.length,step=5;
  for(let i=0;i<=(land.to-land.from)*step;i++){
    const x=land.from+i/step;
    for(let j=0;j<n;j++){
      const [z,y]=profile[j],a=i*n+j;
      const roll=.055*Math.sin(6*x+j)+.026*Math.sin(9*x+2*j)+.068*Math.sin(x*2.5+j);
      const outside=Math.max(0,Math.min(1,(Math.abs(x)-86)/3));
      const slope=Math.max(0,-z-4.5)*.21*outside;
      pos.push(x,y-slope+roll*(j<4?1:j>11?0:Math.min(.33,Math.abs(z)*.32)),z);
      if(i&&j)idx.push(a-n-1,a-n,a,a-n-1,a,a-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  W.ground=new T.Mesh(g,mat);W.ground.layers.set(1);W.ground.frustumCulled=false;scene.add(W.ground);
  W.lay=(x,r)=>{
    r=Math.min(r,66);
    const start=Math.max(0,Math.floor((x-land.from-r)*step));
    g.setDrawRange(start*(n-1)*6,Math.ceil(r*step*2+2)*(n-1)*6);
  };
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
