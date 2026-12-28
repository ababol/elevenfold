// The black sun. Every seam belongs to two pieces, from the first thread
// of light to the two burnt lips of glass left lying on the bridge.
import * as T from 'three';
import {Y,S,smooth as ease,lerp as mix,rnd} from './kit.js';
import {shared} from './mat.js';
import {ownLamp} from './own-lamps.js';
import {LINE} from './ink.js';

const {sin,cos,PI,min,max}=Math;
const R=1.15, divisions=7, rings=3;
const vector=()=>new T.Vector3();

// Spherical Voronoi cells. The front two meet just left of centre.
// Give the smaller pieces the inside of the flower.
function cut(){
  // Position and rotation fraction in the upright, half-open pose,
  // followed by the time the weight of each piece comes to rest.
  const bud=[
    [-.24,.078,1.37,.92,5.27],[.85,.16,.77,.71,5.42],
    [-1.20,.78,.62,.31,5.55],[1.13,.77,.30,.38,5.61],
    [-1.02,.13,-.36,.54,5.49],[-.94,.89,-.97,.23,5.71],
    [.91,.91,-1.0,.29,5.78],[-.09,.73,-1.29,.81,5.88]
  ];
  const cells=[], corners=[], seams=[];
  function seed(angle,latitude){
    const n=vector().set(sin(angle)*cos(latitude),sin(latitude),cos(angle)*cos(latitude));
    cells.push({n,edges:[]});
  }
  seed(3.24,1.44);seed(-.76,.49);seed(.49,.62);seed(1.81,.36);
  seed(3.07,.58);seed(4.29,.34);seed(-.18,-.46);seed(1.05,-.36);
  seed(2.42,-.57);seed(3.59,-.34);seed(4.91,-.6);seed(.25,-1.49);
  // Four fractures run only part way through the glass. The two
  // faces on either side of each of those lines move as one petal.
  const pieces=[];
  function petal(top,base,x,z,bearing,tilt,twist){
    const id=pieces.length, a=cells[top], b=cells[base];
    a.id=b.id=id;
    const n=vector().addVectors(a.n,b.n).normalize();
    const up=top===base?vector().set(0,1,0):a.n.clone();
    up.addScaledVector(n,-up.dot(n)).normalize().applyAxisAngle(n,twist);
    const frame=new T.Matrix4().makeBasis(vector().crossVectors(up,n),up,n);
    const normal=vector().set(sin(bearing)*sin(tilt),-cos(tilt),cos(bearing)*sin(tilt));
    const tip=vector().set(sin(bearing)*cos(tilt),sin(tilt),cos(bearing)*cos(tilt));
    const end=new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(vector().crossVectors(tip,normal),tip,normal).multiply(frame.transpose()));
    const [bx,by,bz,turn,land]=bud[id];
    pieces.push({x,z,n,end,bx,by,bz,turn,land,low:Infinity,pose:new T.Matrix4()});
  }
  // Two low splinters across the foreground, a split lip on either
  // side, and the long back pieces which stay partly upright.
  petal(6,6,-.18,1.32,-.24,0,.07);
  petal(7,7,.72,.92,.58,0,-.24);
  petal(1,1,-1.27,.68,-1.12,.33,.15);
  petal(2,2,.85,-.35,2.42,.34,.45);
  petal(10,11,-1.42,-.57,-1.51,.28,.14);
  petal(5,9,-.92,-1.10,-2.36,.73,.08);
  petal(3,8,.63,-1.21,2.77,.64,-.12);
  petal(0,4,-.06,-1.49,3.19,.31,.05);
  for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
    const a=cells[i].n, b=cells[j].n, c=cells[k].n;
    const p=vector().subVectors(b,a).cross(vector().subVectors(c,a)).normalize();
    if(p.dot(a)<0)p.negate();
    if(cells.some(f=>f.n.dot(p)>p.dot(a)+1e-6))continue;
    corners.push({p,ids:[i,j,k],time:Infinity});
  }
  for(let i=0;i<corners.length;i++)for(let j=i+1;j<corners.length;j++){
    const a=corners[i], b=corners[j];
    const common=a.ids.filter(i=>b.ids.includes(i));
    if(common.length!==2)continue;
    const joined=cells[common[0]].id===cells[common[1]].id;
    const edge={key:seams.length,joined,a,b,length:a.p.angleTo(b.p),path:[]};
    for(const i of common)cells[i].edges.push(edge);
    seams.push(edge);
  }
  // Fire follows the shortest route *along* the fractures. Shared times
  // keep it continuous through a fork, including around the far side.
  const source=corners.reduce((a,b)=>a.p.z>b.p.z?a:b);
  source.time=0;
  for(let i=0;i<corners.length;i++)for(const {a,b,length} of seams){
    a.time=min(a.time,b.time+length); b.time=min(b.time,a.time+length);
  }
  for(const [id,{a,b,path,length}] of seams.entries()){
    const across=vector().crossVectors(a.p,b.p).normalize();
    for(let i=0;i<=divisions;i++){
      const u=i/divisions, bend=sin(u*PI)*(.17*(rnd(id,i)-.5)+.055*sin(u*7+id));
      const p=vector().lerpVectors(a.p,b.p,u).addScaledVector(across,bend*length).normalize();
      const time=min(a.time+length*u,b.time+length*(1-u));
      path.push({p,time:3+time*.55});
    }
  }

  const xyz=[],data=[],forks=[],index=[];
  const fork=new T.Vector4();
  function vertex(p,id,side,d,time){
    xyz.push(p.x,p.y,p.z);data.push(id,side,d,time);
    fork.toArray(forks,forks.length);
    return xyz.length/3-1;
  }
  // Fans on both radii, joined by a solid cut face. Distance to the
  // boundary drives both the molten line and the cool bevel.
  for(const [id,f] of cells.entries())for(const {key,path,joined} of f.edges){
    const part=pieces[f.id];
    const reverse=vector().crossVectors(path[0].p,path[divisions].p).dot(f.n)<0;
    const start=2+Math.floor(4*rnd(id,key)), span=.16+.25*rnd(key,id);
    const sign=rnd(key+11,id)>.5?1:-1;
    for(let j=0;j<=divisions;j++){
      const {p,time}=path[reverse?divisions-j:j];
      for(let i=0;i<=rings;i++){
        const u=i/rings, v=vector().lerpVectors(f.n,p,u).normalize();
        // Taper a hairline into the face from a kink in the main seam.
        fork.set((j-start)*.1*u*sign,span,path[reverse?divisions-start:start].time,rnd(key+3,id));
        const point=v.clone().sub(part.n).applyQuaternion(part.end);
        if(point.y<part.low){part.low=point.y;part.contact=point.x;}
        const d=v.distanceTo(p), face=joined?1.25:1;
        const a=vertex(v,f.id,face,d,time), b=vertex(v,f.id,-face,d,time);
        if(!j||!i)continue;
        const h=a-2*(rings+(joined?1:2));
        index.push(a-2,h,a,b-2,b,h+1);
        if(i>1)index.push(a-2,h-2,h,b-2,h+1,h-1);
      }
      if(joined)continue;
      const c=vertex(p,f.id,2,0,time);
      vertex(p,f.id,-2,0,time);
      if(j){
        const d=c-2*(rings+2);
        index.push(d,d+1,c,c,d+1,c+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('cut',new T.Float32BufferAttribute(data,4));
  geo.setAttribute('twig',new T.Float32BufferAttribute(forks,4));
  geo.setIndex(index);
  geo.boundingSphere=new T.Sphere(vector(),3);
  return {geo,pieces};
}

const vertexShader=`
  attribute vec4 cut,twig;
  uniform mat4 pose[8];
  varying vec3 n,eye,edge,local;
  varying vec4 branch;
  #include <fog_pars_vertex>
  void main(){
    mat4 m=pose[int(cut.x)];
    vec3 dir=normalize(mat3(m)*position);
    // A little more glass at the base, tapering to a fine broken edge.
    float inside=.972-.034*smoothstep(.04,.31,cut.z);
    vec3 p=(m*vec4(position*(cut.y>0.?1.:inside),1.)).xyz;
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    n=dir;local=p;
    eye=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
    edge=cut.yzw;if(abs(cut.y)>1.5)edge.x=2.;branch=twig;
    #ifdef INK
      float w=max(${LINE.metres},-mvPosition.z*${LINE.pixels}/(projectionMatrix[1][1]*450.));
      mvPosition.xyz+=mat3(viewMatrix)*dir*sign(cut.y)*w;
      mvPosition.z-=3.*w;
    #endif
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;
const fragmentShader=`
  uniform float t,heat,bloom;
  uniform vec3 uSunCol,uSunDir;
  varying vec3 n,eye,edge,local;
  varying vec4 branch;
  #include <fog_pars_fragment>
  // Only the open shell. The horizon is reflected at different angles
  // across each curved face. Break it into banks of soft sky and clearings.
  vec3 smokedGlass(vec3 ray,vec3 N,float facing,float sky){
    float azimuth=ray.x*4.7+ray.z*2.3+local.x*1.67;
    float bank=smoothstep(-.8,.82,sin(8.*ray.z-11.*ray.x+local.x*3.));
    float clear=smoothstep(-.36,1.12,sin(azimuth)+.52*sin(2.7*azimuth));
    float height=ray.y+.22*ray.x-.46+.034*sin(azimuth);
    float spread=mix(.31,.063,clear*(.67+.33*bank));
    float cloud=1.-smoothstep(0.,spread,abs(height));
    vec3 surface=vec3(.0014,.001,.003)+vec3(.007,.007,.015)*sky;
    surface+=vec3(.24,.35,.52)*cloud*(.024+(.14+.82*bank)*clear*clear);
    surface+=vec3(.044,.045,.086)*smoothstep(.76,.98,ray.y)*(1.-clear);
    surface+=vec3(.023,.026,.057)*(1.-smoothstep(.0,.24,abs(ray.y+.55)))*clear;
    if(edge.x<0.){
      // The surviving heat is buried near the roots. Looking through
      // sloping glass shifts the bright pockets behind the surface.
      vec3 p=local+.13*N;
      float reach=length(p.xz)+.58*max(0.,p.y+1.08);
      float folds=sin(10.*p.x+7.*p.z+3.*p.y)+.65*sin(17.*p.z-23.*p.y+4.*p.x);
      float stria=sin(39.*p.y+15.*p.z-6.*p.x+folds*1.6);
      float back=smoothstep(.1,1.,-local.z);
      float seam=step(1.1,-edge.x);
      float coal=(1.-smoothstep(.84,1.63+.68*back,reach+.07*folds))
        *smoothstep(.15,.72,facing)*smoothstep(.01,.14,edge.y+.14*seam);
      float core=smoothstep(.17,.95,coal+.25*folds+.22*stria);
      float vein=seam*(1.-smoothstep(.0,.022,edge.y));
      surface+=(vec3(.24,.023,.001)+vec3(.54,.196,.018)*(core*core+.67*vein))*coal
        *(.31+.78*back)
        *(1.+1.4*(1.-smoothstep(5.5,9.,t)));
    }
    return surface;
  }
  void main(){
    vec3 N=normalize(n), V=normalize(eye);
    float facing=abs(dot(N,V)), rim=1.-facing;
    vec3 ray=reflect(-V,N);
    float sky=smoothstep(.35,.91,ray.y);
    float glass=smoothstep(1.8,3.2,t);
    float opened=smoothstep(4.6,5.24,t);
    vec3 c=vec3(.002,.0004,.006);
    c+=glass*(vec3(.022,.012,.073)*sky+vec3(.035,.002,.009)*smoothstep(.42,.95,-ray.y)
      +vec3(.056,.014,.134)*rim*rim+.08*uSunCol*smoothstep(.979,.999,dot(ray,uSunDir)));
    // At release uHot is zero. Keep the incandescent torus of the
    // eclipse (.611 core in a .664 rim) until its ember dies away.
    float ember=1.-smoothstep(1.76,2.77,t);
    float lip=1.-smoothstep(.24+.108*ember,.38+.111*ember,facing);
    c+=mix(vec3(3.2,1.4,.15),vec3(3.45,1.32,.16),ember)*lip*(1.-opened);
    float fire=smoothstep(-.05,.05,t-edge.z);
    float width=(.007+.012*smoothstep(3.,4.6,t))*(.75+.48*branch.w);
    float d=edge.y;
    float aa=clamp(fwidth(d)*.7,.001,.035);
    float vein=1.-smoothstep(width-aa,width+aa,d);
    float leak=exp(-d*16.);
    if(edge.x>.5 && edge.x<1.5 && t>3. && t<5.5){
      float a=d/branch.y;
      float kink=.36*a-.64*max(0.,a-.23)+.88*max(0.,a-.42)-.72*max(0.,a-.66);
      float tip=abs(branch.x-branch.y*(kink-.16*a*branch.w));
      float fine=max(.001,min(.03,fwidth(branch.x)*.65));
      float burn=smoothstep(.03,.13,t-branch.z-a*(.27+.54*branch.w));
      float filament=1.-smoothstep(.007-fine,.007+fine,tip);
      c+=vec3(2.4,.74,.092)*(filament+.32*exp(-tip*55.))*burn*max(0.,1.-a)*heat;
    }
    float cutFace=abs(edge.x);
    float split=1.-smoothstep(1.05,1.22,cutFace);
    float cooling=smoothstep(5.,5.5,t);
    vec3 obsidian=vec3(0.);
    if(t<5.5){
      float line=ray.y+.23*ray.x;
      float horizon=smoothstep(.35,.8,ray.x)*.69+.31;
      float band=smoothstep(.53,.55,line)*(1.-smoothstep(.55,.59,line))*horizon;
      float flash=smoothstep(.83,.84,line)*(1.-smoothstep(.84,.9,line))*smoothstep(.1,.45,-ray.x);
      obsidian=vec3(.002,.0008,.008)+vec3(.013,.006,.041)*sky
        +vec3(.023,.026,.057)*smoothstep(.55,.79,line)+vec3(.23,.32,.48)*band+vec3(.22,.24,.38)*flash;
      obsidian+=vec3(.034,.009,.093)*rim*rim;
      float glint=dot(ray,normalize(vec3(-.41,.63,.66)));
      obsidian+=vec3(2.4,2.,1.4)*smoothstep(.9988,.99996,glint)*(1.-smoothstep(5.,5.14,t));
      if(edge.x<0.){
        float inside=1.-smoothstep(.39,1.87,length(local.xz));
        obsidian+=vec3(.13,.027,.005)*inside*inside;
      }
    }
    if(t>5.)obsidian=mix(obsidian,smokedGlass(ray,N,facing,sky),cooling);
    if(edge.x<0.){
      // Light caught in the concave back wall. Keep its silhouette
      // and the forward edges dark against the halo.
      vec2 distanceToFlame=local.xy+vec2(0.,.16);
      obsidian+=vec3(2.4,.74,.1)*bloom*smoothstep(.22,.86,-local.z)
        *exp(-2.2*dot(distanceToFlame,distanceToFlame));
    }
    c=mix(c,obsidian,edge.x<0.?1.:opened);
    float molten=heat*mix(1.,.025,smoothstep(4.63,5.04,t));
    c+=fire*(vec3(3.7,1.66,.25)*vein+vec3(.97,.14,.012)*leak)*molten;
    c+=opened*split*vec3(.84,.24,.048)*(1.-smoothstep(.002,.012+aa,d))*(1.-.96*cooling);
    if(cutFace>1.5)c=(vec3(.042,.027,.083)+vec3(.12,.12,.19)*branch.w)*(1.-.82*cooling)
      +vec3(1.8,.61,.082)*molten*fire;
    gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
  }`;

// One pool and eight contact shadows, sampled on the crowned bridge.
// Their footprints are fixed relative to the resting place.
function footprints(pieces,uniforms){
  const pos=[],uv=[],indices=[];
  for(let i=0;i<=pieces.length;i++){
    const f=pieces[i], r=f ? .84 : 2.12;
    const x=f?.x??0, z=f?.z??0;
    const count=f?4:16;
    for(let j=0;j<=count;j++){
      const u=2*j/count-1, a=pos.length/3;
      pos.push(x+r*u,0,z+r,x+r*u,0,z-r);
      uv.push(u,1,+!!f,u,-1,+!!f);
      if(j)indices.push(a-2,a,a-1,a-1,a,a+1);
    }
  }
  const geo=new T.BufferGeometry(), p=new T.Float32BufferAttribute(pos,3);
  geo.setIndex(indices);geo.setAttribute('position',p);
  geo.setAttribute('spot',new T.Float32BufferAttribute(uv,3));
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`attribute vec3 spot; varying vec3 patchSpot;
      void main(){patchSpot=spot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float t,heat,clearance; varying vec3 patchSpot;
      void main(){
        float q=dot(patchSpot.xy,patchSpot.xy);
        float contact=1.-smoothstep(.05,.81,q);
        if(patchSpot.z>.5)gl_FragColor=vec4(.008,.003,.021,.64*contact*smoothstep(4.97,5.67,t));
        else {
          float strength=(heat*.74)*smoothstep(3.44,3.8,t);
          float h=smoothstep(.0,2.3,clearance);
          float shadow=(1.-smoothstep(.01,.042+.56*h,q))*(1.-h)*.64
            *smoothstep(2.79,3.,t)*(1.-smoothstep(4.6,5.08,t));
          float pool=strength*contact*contact;
          float alpha=shadow+pool*(1.-shadow);
          gl_FragColor=vec4(vec3(1.7,.54,.07)*pool*(1.-shadow)/max(.001,alpha),alpha);
        }
      }`}));
  let at,level;
  function place(x,y){
    if(at===x&&level===y)return;
    at=x;level=y;
    for(let i=0;i<p.count;i+=2){
      const h=Y(floorAt((x+p.getX(i))/S))-y+.021;
      p.setY(i,h);p.setY(i+1,h);
    }
    p.needsUpdate=true;
  }
  return {mesh,place};
}

// Each ribbon has two banks of vertices which coincide at the tear.
// Their parameter ranges shorten toward the two anchors after it breaks.
function tendons(uniforms){
  const pos=[],index=[],steps=18;
  for(let id=0;id<3;id++)for(let half=0;half<2;half++){
    for(let i=0;i<=steps;i++){
      const a=pos.length/3, u=i/steps;
      pos.push(u,-1,2*id+half,u,1,2*id+half);
      if(i)index.push(a-2,a-1,a,a,a-1,a+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(index);
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,defines:{STRAIGHT:1},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform vec3 tether;
      uniform float t, radius;
      varying vec2 thread;
      void main(){
        float id=floor(position.z*.5), end=mod(position.z,2.), s=id-1.;
        float snap=2.205+.14*id;
        float retract=smoothstep(snap,snap+.15,t);
        float neck=smoothstep(snap-.24,snap,t);
        float split=.43+.11*s;
        float u=mix(mix(0.,split,end),mix(split,1.,end),position.x);
        u=mix(u,end,retract);
        vec3 a=tether+vec3(s*.31,.095*s,s*.13);
        vec3 dir=normalize(tether+vec3(.001,0.,0.));
        vec3 b=radius*normalize(dir+vec3(-dir.y,dir.x,.18)*s*.49);
        float taut=smoothstep(1.86,2.4,t);
        vec3 bow=vec3(.24*s,-.44-.51*s-.66*taut,.17*s);
        float bend=4.*u*(1.-u);
        vec3 p=mix(a,b,u)+bend*bow;
        vec2 tangent=b.xy-a.xy+4.*(1.-2.*u)*bow.xy;
        float pinch=1.-neck*(1.-smoothstep(.0,.32,abs(u-split)));
        float w=(.081+.107*(1.-bend))*(1.-.36*taut)*pinch;
        p.xy+=normalize(vec2(-tangent.y,tangent.x)+vec2(.0001))*position.y*w;
        thread=vec2(position.y,(1.-retract)*smoothstep(1.84,2.04,t));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 thread;
      void main(){
        float core=1.-smoothstep(.05,.7,abs(thread.x));
        gl_FragColor=vec4(vec3(2.6,.24,.005)+vec3(2.5,1.9,.27)*core,thread.y*(.7+.3*core));
      }`}));
  mesh.material.forceSinglePass=true;
  mesh.frustumCulled=false;
  return mesh;
}

export function createHeart(scene){
  const {geo,pieces}=cut(), root=new T.Group();
  const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),pose:{value:pieces.map(f=>f.pose)},
    tether:{value:vector()},radius:{value:0},clearance:{value:0},
    uSunCol:shared.uSunCol,uSunDir:shared.uSunDir,t:{value:0},heat:{value:0},bloom:{value:0}};
  const shell=new T.Mesh(geo,new T.ShaderMaterial({defines:{STRAIGHT:1},uniforms,vertexShader,fragmentShader,fog:true}));
  const ink=new T.Mesh(geo,new T.ShaderMaterial({defines:{STRAIGHT:1,INK:1},uniforms,vertexShader,
    fragmentShader:'void main(){gl_FragColor=vec4(.006,.002,.014,1.);}',side:T.BackSide}));
  const glow=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float heat,bloom;
      void main(){float r=length(p)*2.;float a=max(0.,1.-r);
        gl_FragColor=vec4(1.,.32,.052,a*a*(.64*heat+3.6*bloom*a));}`}));
  const lamp=ownLamp('#ff9c40',4.6);
  glow.position.set(0,-.17,-.42);
  lamp.position.set(0,-.65,1.13);
  const road=footprints(pieces,uniforms);
  const cords=tendons(uniforms);
  root.add(shell,ink,glow,lamp,road.mesh,cords);scene.add(root);root.visible=false;
  const centre=vector(),rot=new T.Quaternion(),scale=vector(),offset=vector();
  const bank=new T.Quaternion(),forward=vector().set(0,0,1);
  function draw(t,x,y,z,from){
    root.visible=t>=1.75;
    if(!root.visible){lamp.intensity=0;return;}
    // Hold, accelerate under gravity, then take the strain. The final
    // two metres are vertical, with a single compression on contact.
    const drift=ease(1.875,2.79,t);
    const drop=max(0,(min(t,2.8)-1.9)/.90);
    const v=max(0,(3.65-t)/.85);
    const fall=t<2.8?.61*drop*drop:1-.39*v*v*(.05+.95*v);
    const radius=t<3.33?mix(from.w??.73,R,ease(1.75,3.33,t)):R;
    root.position.set(x,y+R,z);
    if(t<3.65){
      root.position.x=mix(from.x,x,drift);
      root.position.y=mix(from.y,y+R,fall);
      root.position.z=mix(from.z,z,drift);
    }
    root.position.y-=.024*ease(3.65,3.79,t)*(1-ease(4.6,4.95,t));
    uniforms.radius.value=radius;
    uniforms.clearance.value=max(0,root.position.y-y-radius);
    cords.visible=t>1.84&&t<2.635;
    if(cords.visible){
      const a=uniforms.tether.value;
      a.set(from.x,from.y,from.z).sub(root.position);
      const jaw=ease(1.84,2.08,t);
      a.x+=.74*jaw;a.y+=1.21*jaw;a.z-=2.55*jaw;
    }
    const heat=ease(3,4.45,t)*(1-.83*ease(4.7,5.57,t))*(1-ease(5.57,9,t));
    const bloom=ease(4.6,4.94,t)*(1-ease(4.94,5.76,t));
    uniforms.t.value=min(t,10);uniforms.heat.value=heat;uniforms.bloom.value=bloom;
    glow.visible=t>3&&t<9;
    glow.position.z=mix(-.42,-2.36,ease(4.6,4.66,t));
    lamp.intensity=heat*4*(1-ease(4.6,4.88,t));
    ink.visible=t>4.74;
    road.mesh.visible=t>2.79;
    road.mesh.position.y=y-root.position.y;
    if(road.mesh.visible)road.place(x,y);
    for(let i=0;i<pieces.length;i++){
      const f=pieces[i], n=f.n;
      const reveal=ease(4.6,i===0?4.89:i<4?5.02:5.16,t);
      const u=ease(4.86+.038*i,f.land,t);
      rot.identity().slerp(f.end,mix(f.turn*reveal,1,u));
      const at=x+f.x+R*f.contact;
      const ground=u>0?Y(floorAt(at/S))-y:0;
      // Follow the slope under the two nearly horizontal front leaves.
      if(i<2&&u>0){
        const slope=Y(floorAt((at+.5)/S))-Y(floorAt((at-.5)/S));
        rot.premultiply(bank.setFromAxisAngle(forward,u*Math.atan(slope)));
      }
      centre.copy(n).multiplyScalar(radius+.046*ease(4.6,4.65,t));
      centre.lerp(offset.set(f.bx,f.by-R,f.bz),reveal).multiplyScalar(1-u);
      centre.x+=f.x*u;
      centre.y+=(ground-R*(1+f.low)-(i<2?.048:.017))*u;
      centre.z+=f.z*u;
      centre.sub(offset.copy(n).applyQuaternion(rot).multiplyScalar(radius));
      f.pose.compose(centre,rot,scale.setScalar(radius));
    }
  }
  return {draw};
}
