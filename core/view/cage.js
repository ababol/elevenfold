// The cages in which the castle locks up the band (rules/band.js, view/band.js; level 1's opening has eleven at once).
// STAND-IN with today's look, until Astra's is here. Everything is a pure function of what set() gets.
import * as T from 'three';
import {solid} from './mat.js';

const {sin, cos, PI, min, max} = Math, TAU = 2 * PI;
const clamp = x => min(1, max(0, x));
function ease(x) { x = clamp(x); return x*x*(3-2*x); }

// Colour, material kind, and light caught by a polished edge.
const stone = [0x9d937f,3,0], slate = [0x36394a,3,0], chalk = [0xc3b38f,3,0],
  teal = [0x197e78,0,0], deep = [0x0d5252,0,0], gold = [0xe8a948,17,.025],
  brass = [0x966635,1,0], frost = [0x85a4dc,0,.51], iron = [0x171723,2,0],
  cliff = [0x41404a,8,0], copper = [0xb34b36,0,0], silk = [0xffdb79,0,0];
const BODY=0, FOOT=1, GATE=2, LANTERN=3, CHIP=4, SPARK=5, BEACON=6;
function model() {
  const block = () => ({position:[], color:[], _kj:[], damage:[], detail:[]});
  const keep = block(), light = block();
  let part = BODY, pivot = 0, cut = null, target = keep;
  const paint = new T.Color();
  function vertex(p, mat, u, v) {
    const [x,y,z] = p, q = cut ? cut(x,y,z) : p;
    target.position.push(x,y,z);
    target.color.push(...paint.setHex(mat[0]).toArray());
    target._kj.push(mat[1],part,pivot,mat[2]);
    target.damage.push(q[0],q[1],q[2],q[3] || 0);
    target.detail.push(u,v);
  }
  function face(m,a,b,c,d,window=false) {
    const w=window ? 1 : 0;
    vertex(a,m,-w,0); vertex(b,m,w,0); vertex(c,m,w,w);
    if (d) { vertex(c,m,w,w); vertex(d,m,-w,w); vertex(a,m,-w,0); }
  }
  // Turn a section bottom to top, with a flat centred on the front.
  function turn(x,z,n,r,y,rows) {
    const point = (r,y,i) => [x+r*sin((i-.5)*TAU/n),y,z+r*cos((i-.5)*TAU/n)];
    for (const [R,Y,m,win] of rows) {
      for (let j=0;j<n;j++) {
        const a=point(r,y,j), b=point(r,y,j+1), c=point(R,Y,j+1), d=point(R,Y,j);
        if (!r) face(m,a,c,d); else face(m,a,b,c,R ? d : null,win);
      }
      r=R; y=Y;
    }
  }
  function glow(x,y,z,w,h,m) {
    target=light;
    face(m,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],true);
    target=keep;
  }
  // A sealed, overhanging plinth. The rock pulls back immediately under
  // the lip so a bank can cut across it without exposing a skirt of rock.
  part=FOOT;
  const deck=keep.position.length;
  turn(0,0,16,0,-.091,[[1.27,-.091,slate],[1.33,-.055,deep],[1.33,.012,stone],[1.31,.026,brass],[0,.026,slate]]);
  for(let i=deck/3;i<keep.position.length/3;i++){
    keep.position[i*3]=keep.damage[i*4]=keep.position[i*3]*1.19;
    keep.position[i*3+2]=keep.damage[i*4+2]=keep.position[i*3+2]*.90;
  }
  const ridge=(j,k)=>{
    const a=TAU*(j%8)/8+.21*k;
    const r=k?.555+.104*sin(a*3):.865;
    return [r*sin(a),k?-.44+.113*cos(3*a):-.09,r*.57*cos(a)];
  };
  for(let j=0;j<8;j++){
    const a=ridge(j,0),b=ridge(j+1,0),c=ridge(j+1,1),d=ridge(j,1);
    face(slate,[0,-.09,0],b,a);
    // The local u across a facet picks out just the two side arrises.
    const facet=(p,u,v=-1)=>vertex(p,j%2?cliff:slate,u,v);
    facet(d,-1); facet(c,1); facet(b,1);
    facet(d,-1); facet(b,1); facet(a,-1);
    facet([-.04,-1.099,.02],0,-2); facet(c,1); facet(d,-1);
  }
  part=BODY;
  // The hall has its own broad teal eave. Set the keep well back on it.
  turn(0,0,16,0,2.322,[[1.086,2.322,slate],[1.086,2.222,slate],[1.19,2.222,brass],
    [1.19,2.27,deep],[1.01,2.407,teal],[.736,2.424,deep]]);
  // All ledges share the same twelve seams. Each height gets its own
  // chipped edge, so the courses stay joined even on the cut side.
  cut=(x,h,z)=>{
    const step=h<2.48?.51:h<2.69?.305:h<2.77?.205:h<2.976?.024:h<3.08?.145:h<3.28?.095:.219;
    const plane=step-.10*Math.abs(z)+.089*sin(h*52+z*13)+.043*cos(z*24-h*27);
    const d=x-plane;
    if(d<=0)return [x,h,z];
    const tooth=sin(x*21+z*32+h*18);
    return [plane,h+.057*tooth*min(1,d*6),z,1+.32*tooth];
  };
  let r=.736, y=2.424;
  for(const [R,Y,m] of [[.644,2.714,chalk],[.503,2.993,chalk],[.36,3.271,slate]]){
    turn(0,0,12,r,y,[[r,y+.048,teal],[R,y+.065,deep],[R,Y,m,true],[R+.043,Y,slate]]);
    y=Y; r=R+.043;
  }
  turn(0,0,12,r,y,[[r,3.309,slate],[.17,3.486,copper],[0,3.486,slate]]);
  cut=null;
  for(const i of [-1,0,1]){
    const h=i?3.656:3.797, a=i?.051:.078;
    turn(i*.123,0,6,a,3.428,[[a,h-.031,slate],[a+.009,h,gold],[0,h,iron]]);
  }
  // Left lamp and its break at the neck.
  turn(-1.39,.16,8,0,0,[[.18,0,slate]]);
  turn(-1.39,.16,8,.18,0,[[.12,1.9,stone],[.13,2.05,brass],[0,2.05,gold]]);
  part=LANTERN;
  turn(-1.39,.16,8,.12,2.05,[[.12,2.93,stone],[.2,3.02,slate],[.21,3.28,brass,true],[0,3.41,deep]]);
  part=BODY;
  for(const s of [-1,1]){
    const x=s*1.258,z=.367;
    turn(x,z,8,0,.01,[[.237,.01,deep],[.237,.14,stone],[.196,.195,brass],[.196,.56,chalk],
      [.2,.60,gold],[.2,.92,teal],[.193,.955,brass],[.193,1.31,chalk,true],
      [.245,1.348,brass],[.245,1.486,deep],[.224,1.602,teal],[.063,1.72,teal],[0,1.826,gold]]);
    // Ribs leave the far wall open.
    for(const a of [1.42,1.92,2.38,2.88]) {
      const t=a===2.38?.072:.031;
      turn(s*1.126*sin(a),1.126*cos(a),4,t,.02,[[t,2.245,t>.05?stone:iron]]);
    }
  }
  // A barrel vault, separate gold reveal and springers.
  const arch=(i,r,z)=>{
    const a=PI*(min(12,max(0,i))/12-.5);
    return [r*sin(a),i<0||i>12?0:1.335+.833*r*cos(a),z-.45*sin(a)**2];
  };
  for(let i=-1;i<13;i++){
    const strip=(r,z,R,Z,m)=>face(m,arch(i,r,z),arch(i+1,r,z),arch(i+1,R,Z),arch(i,R,Z));
    strip(.975,1.041,.975,1.11,slate);
    strip(.975,1.11,1.023,1.15,gold);
    strip(1.023,1.15,1.149,1.12,stone);
    strip(1.149,1.12,1.154,1.041,slate);
    strip(1.154,1.041,.975,1.041,slate);
  }
  // Sweep the shoulders of the arch back to the eave.
  const eave=i=>{
    const a=PI*(i/12-.5);
    return [1.124*sin(a),2.24+.07*cos(a),1.128*cos(a)];
  };
  for(let i=0;i<12;i++){
    face(slate,arch(i,1.149,1.12),arch(i+1,1.149,1.12),eave(i+1),eave(i));
  }
  // Rosette, in relief.
  const sun=(a,r,z)=>[r*sin(a),2.359+r*cos(a),z];
  for(let i=0;i<20;i++){
    const a=i*PI/10,b=a+PI/10,h=i%2?.102:.23,k=i%2?.23:.102;
    face(brass,sun(a,.294,1.045),sun(b,.294,1.045),sun(b,.283,1.245),sun(a,.283,1.245));
    face(gold,sun(b,.283,1.245),sun(a,.283,1.245),sun(a,.246,1.26),sun(b,.246,1.26));
    face(deep,sun(b,.246,1.26),sun(a,.246,1.26),sun(0,0,1.26));
    face(i%2?gold:silk,sun(b,k,1.273),sun(a,h,1.273),sun(0,0,1.31));
  }
  part=GATE;
  // Three short irons above and below the window. Four full-height
  // shafts flank it, all following the arch in plan.
  const gateZ=x=>1.083-.45*(x/.975)**2;
  const crown=x=>1.35+.833*Math.sqrt(max(0,.975**2-x*x));
  for(const x of [-.908,-.782,-.369,0,.369,.782,.908]){
    pivot=crown(x);
    const broken=x===.782, bent=x===.908, front=gateZ(x);
    const ends=Math.abs(x)<.4 ? [[.054,.553],[1.838,pivot]] :
      broken||bent ? [[.054,.58],[.58,1.02],[1.02,1.48],[1.48,pivot]] : [[.054,pivot]];
    for(const [lo,hi] of ends){
      cut=(a,b,c)=>{
        const bend=clamp(1-Math.abs(1.02-b)/.89);
        if(bent) return [a-.052*bend,b,c+.58*bend*bend];
        if(broken) return hi<=1.02 ? [a-.087*b,b*.63,c+.12*b] : [a-.146*bend,pivot-(pivot-b)*.51,c+.397*bend];
        return [a,b,c];
      };
      turn(x,front,4,.037,lo,[[.037,hi,iron]]);
      const p=(u,v)=>[x+u,v,front+.029], edge=x<0?.018:-.018;
      face(frost,p(edge-.006,lo),p(edge+.006,lo),p(edge+.006,hi),p(edge-.006,hi));
      glow(x+edge,(hi+lo)/2,front+.034,.034,(hi-lo)/2,[0x81a8ff,0,.14]);
    }
  }
  cut=null;
  for(const h of [.07,.55,1.86]){
    const span=h===.07?.949:.782;
    const p=(j,y,z=0)=>{
      const x=span*(j-2)/2;
      const rise=Math.abs(j-2)===2?(h===.07?0:h<1?.135:-.227):0;
      return [x,h+rise+y,gateZ(x)+z];
    };
    for(let i=0;i<4;i++){
      const segment=(y,z,Y,Z,m)=>{
        const a=p(i,y,z), b=p(i+1,y,z), c=p(i+1,Y,Z), d=p(i,Y,Z);
        pivot=crown(a[0]); vertex(a,m,0,0);
        pivot=crown(b[0]); vertex(b,m,0,0); vertex(c,m,0,0);
        vertex(c,m,0,0); pivot=crown(a[0]); vertex(d,m,0,0); vertex(a,m,0,0);
      };
      segment(-.024,.029,.024,.029,iron);
      segment(.024,.029,.024,-.017,h===.07?brass:iron);
      segment(.024,-.017,-.024,-.017,iron);
      segment(-.024,-.017,-.024,.029,iron);
    }
  }
  part=CHIP;
  for(let i=0;i<8;i++){
    pivot=i;
    turn(0,0,4,0,-.09,[[.081,0,i%2?stone:teal],[0,.11,i%3?slate:gold]]);
  }
  part=SPARK;
  glow(.153,2.876,.63,.31,.405,[0xffb65c,0,1]);
  part=BEACON;
  glow(0,1.25,1.31,1,1,[0xffb65c,0,1]);
  function finish(data){
    const g=new T.BufferGeometry();
    for(const name in data) g.setAttribute(name,new T.Float32BufferAttribute(data[name],name==='detail'?2:name==='damage'||name==='_kj'?4:3));
    g.computeVertexNormals();
    return g;
  }
  return [finish(keep),finish(light)];
}

// Use the same deformation in the depth pass, on the metal and on its light.
// motion = fracture, gate, rising walls, foot. energy = cold, spill, debris time, flare.
const motion = `
attribute vec4 motion,energy,damage;
attribute vec2 detail;
vec3 movePart(vec3 p){
  float id=_kj.y;
  vec3 v=mix(p,damage.xyz,motion.x);
  if(id==1.)return v*motion.w;
  if(id==2.){
    v.xz=mix(v.xz,p.xz,motion.y);
    v.y=mix(v.y,_kj.z,motion.y);
  }
  if(id==5. && energy.y==0.)return vec3(0.);
  if(id==6.)v.xy=vec2(0.,1.25)+(v.xy-vec2(0.,1.25))*energy.w;
  if(id==3.){
    vec3 base=vec3(-1.39,2.05,.16);
    float t=energy.z, a=3.9*t;
    vec3 arm=p-base;
    arm.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*arm.xy;
    v=base+arm*(1.-t*t)+t*vec3(-1.3,1.5-3.1*t,.6);
  }
  if(id==4.){
    float t=energy.z, a=_kj.z;
    vec3 d=vec3(sin(12.*a),cos(19.2*a),sin(7.*a));
    v=p*(step(.001,t)*(1.-t*t))+vec3(.42,2.77,.42)+t*(vec3(.9,1.8,.34)+d*1.6)-vec3(0.,3.2*t*t,0.);
  }
  v.y+=motion.z;
  return v;
}`;
// Keep the level's lighting and grain, adding just the local illumination.
function deform(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=movePart(position);')
    .replace('vec4 q_=vec4(position,1.)','vec4 q_=vec4(transformed,1.)');
}
function surface(shader){
  deform(shader);
  shader.vertexShader=shader.vertexShader.replace('void main()',motion+`
      varying vec4 vCell;
      void main()`)
    .replace('vec3 transformed=movePart(position);',`
      vec3 transformed=movePart(position);
      vCell=vec4(detail,energy.x*(_kj.w+.016*max(0.,-normal.y)+.086*step(.5,-detail.y)),damage.w*motion.x);
    `);
  shader.fragmentShader='varying vec4 vCell;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    // A little reflected light in the pigment's own hue keeps the materials
    // distinct at night. The cold light is confined to the cut edges.
    outgoingLight=outgoingLight*.55+vColor.rgb*(.33+.13*max(0.,vUp));
    if(ki==17)outgoingLight+=vec3(.36,.178,.028);
    if(vCell.y>=0.)outgoingLight+=vec3(.26,.46,1.)*vCell.z;
    if(vCell.y<0.){
      float edge=abs(vCell.x)-vCell.y-1.;
      outgoingLight+=vec3(.018,.014,.009)+vec3(.48,.74,1.26)*vCell.z*smoothstep(.87,1.,edge);
    }
    if(vCell.y>0.){
      vec2 uv=vec2(vCell.x,max(0.,vCell.y-.57)*2.1);
      float arch=max(length(uv),(.18-vCell.y)*3.+.43);
      outgoingLight*=.14+.86*smoothstep(.60,.71,arch);
      outgoingLight+=vec3(1.,.57,.19)*(1.-smoothstep(.365,.43,arch))*1.06;
    }
    if(vCell.w>.30){
      float seam=step(.58,vCell.w)*(1.-step(.80,vCell.w));
      outgoingLight=vec3(.033,.029,.037)+.07*max(0.,vUp)+seam*vec3(2.75,.91,.168);
    }
    #include <opaque_fragment>`);
}

/** count: how many there are at most. LIGHTEN: adds light without touching the outline (view.js) */
export function createCages(count, {LIGHTEN, still = false} = {}) {
  const root=new T.Group(), [frame,shine]=model();
  const moves=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const energy=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const metal=solid({tag:'castleCage',detail:.31,patch:surface});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=s=>{
    deform(s);
    s.vertexShader='attribute vec4 _kj;\n'+motion+'\n'+s.vertexShader;
  };
  const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,...LIGHTEN,
    vertexShader:`
    attribute vec4 _kj;
    attribute vec3 color;
    varying vec3 tint;
    varying vec2 uvLight;
    `+motion+`
    void main(){
      vec3 p=movePart(position);
      tint=color*_kj.w*(_kj.y==6.?min(energy.w,3.):_kj.y==5.?energy.y:energy.x);
      uvLight=vec2(detail.x,_kj.y>=5.&&_kj.y<=6.?detail.y*2.-1.:0.);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec3 tint; varying vec2 uvLight;
    void main(){float a=max(0.,1.-length(uvLight)); gl_FragColor=vec4(tint*a*a,1.);}`});
  function batch(g,m){
    g.setAttribute('motion',moves);
    g.setAttribute('energy',energy);
    const mesh=new T.InstancedMesh(g,m,count);
    mesh.frustumCulled=false; mesh.count=0; root.add(mesh);
    return mesh;
  }
  const walls=batch(frame,metal), glints=batch(shine,glow);
  walls.castShadow=true; walls.customDepthMaterial=depth; glints.renderOrder=6;
  const pos=new T.Vector3(), scale=new T.Vector3(), rot=new T.Quaternion(), angles=new T.Euler();
  const matrix=new T.Matrix4(), transforms=new Float32Array(count*16), params=new Float32Array(count*8);
  const active=new Uint8Array(count);
  const hide=i=>{active[i]=0;};
  return {root, hide,
    /** cage i. x, y, z: the middle of its floor, in metres. size: 1 = as in the game. turn: round the upright axis. tilt: [round x, round z], tipped round its own middle, 1.25 m up. power: its cold light, 1 = calm, up to 2.5 at a blow.
     *  shown: 0 to 1, how far it is there when it appears by itself. crack: seconds since a blow has cracked it, -1 = whole. open: seconds since they are free, -1 = locked; gone after 1.6 s. now: seconds, for what lives in it */
    set(i, {x = 0, y = 0, z = 0, size = 1, turn = 0, tilt = null, power = 1, shown = 1, crack = -1, open = -1, now = 0}) {
      if(size<=0 || shown<=0 || open>=1.45) return hide(i);
      const broken=ease(crack/.14), t=clamp(crack/.8);
      // The gate catches once, then strikes the vault and takes the walls up with it.
      const tug=.074*ease((open-.028)/.029)-.044*ease((open-.057)/.023);
      const gate=max(1-ease((shown-.655)/.3),tug+.97*ease((open-.08)/.235));
      const lift=1-(1-clamp((open-.307)/1.143))**1.67;
      const drop=1-ease((shown/.646)**1.35)+.016*ease((shown-.646)/.069)*(1-ease((shown-.715)/.085));
      const recoil=.068*ease((open-.257)/.051)-.068*ease((open-.308)/.085);
      // Only scale while the lowest masonry is clear of the tallest instrument.
      const s=size*ease(shown/.275)*ease((1.45-open)/.79);
      if(s<=0) return hide(i);
      active[i]=1;
      rot.setFromEuler(angles.set(tilt?tilt[0]:0,turn,tilt?tilt[1]:0,'YXZ'));
      pos.set(0,-1.25*s,0).applyQuaternion(rot);
      pos.x+=x; pos.y+=y+1.25*size; pos.z+=z;
      matrix.compose(pos,rot,scale.setScalar(s)).toArray(transforms,i*16);
      const j=i*8, breath=still?1:1+.105*sin(now*1.55);
      params[j]=broken; params[j+1]=gate;
      params[j+2]=(lift*7.61+drop*3.6+recoil)*size/s;
      params[j+3]=ease((shown-.265)/.345)*(1-ease((open-.25)/.21));
      params[j+4]=power*breath*(1+.69*gate*(1-lift))*(1-.52*broken+broken*(1-t)*(still?1:1+.78*sin(47*crack)));
      params[j+5]=broken*(.14+1.48*(1-t)**3);
      params[j+6]=t; params[j+7]=ease((open-.98)/.33)*.58/max(.15,s/size);
    },
    /** after the last set() of a picture */
    done() {
      let n=0;
      for(let i=0;i<count;i++) if(active[i]){
        matrix.fromArray(transforms,i*16);
        walls.setMatrixAt(n,matrix); glints.setMatrixAt(n,matrix);
        const j=i*8;
        moves.setXYZW(n,params[j],params[j+1],params[j+2],params[j+3]);
        energy.setXYZW(n,params[j+4],params[j+5],params[j+6],params[j+7]);
        n++;
      }
      walls.visible=glints.visible=n>0;
      walls.count=glints.count=n;
      if(n) walls.instanceMatrix.needsUpdate=glints.instanceMatrix.needsUpdate=moves.needsUpdate=energy.needsUpdate=true;
    },
    end() {
      root.removeFromParent();
      walls.dispose(); glints.dispose(); frame.dispose(); shine.dispose();
      metal.dispose(); glow.dispose(); depth.dispose();
    },
  };
}
