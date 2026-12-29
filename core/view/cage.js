// The cages in which the castle locks up the band (rules/band.js, view/band.js; level 1's opening has eleven at once).
// STAND-IN with today's look, until Astra's is here. Everything is a pure function of what set() gets.
import * as T from 'three';
import {solid} from './mat.js';

const {sin, cos, PI, min, max} = Math, TAU = 2 * PI;
const clamp = x => min(1, max(0, x));
function ease(x) { x = clamp(x); return x*x*(3-2*x); }

// The last number is how much blue light reaches the surface. The little
// windows are recessed arches painted in the local coordinates of each bay.
const stone = [0x586783,3,.12], slate = [0x364260,3,.07], chalk = [0xddd2b5,3,.21],
  teal = [0x238987,0,.12], deep = [0x12515e,0,.08], gold = [0xf4b854,17,.24],
  brass = [0xbe8038,1,.13], frost = [0x86abff,0,1.3], iron = [0x202c47,2,.03],
  cliff = [0x434964,8,.08], copper = [0xb36548,0,.08],
  banner = [0xc76845,9,.05], silk = [0xffe6a3,0,.12];
const BODY=0, FOOT=1, GATE=2, LANTERN=3, CHIP=4, SPARK=5, BEACON=6, RAIL=7;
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
  // The geode under the courtyard. Offset the seams between successive strata.
  part=FOOT;
  turn(0,0,16,1.3,-.092,[[1.34,-.03,slate],[1.34,.024,chalk],[0,.024,stone]]);
  const edge=(i,k) => {
    const a=TAU*(i%14)/14, r=[1.29,.95,.62][k]+.115*k*sin(5*a+2*k);
    return [r*sin(a+k*.2),[-.065,-.39,-.69][k]+.068*k*cos(4*a+k),r*cos(a+k*.2)];
  };
  for(let j=0;j<14;j++){
    for(let k=0;k<2;k++) face((j+3*k)%4 ? cliff : slate,edge(j,k+1),edge(j+1,k+1),edge(j+1,k),edge(j,k));
    face(cliff,[.03,-1.09,.04],edge(j+1,2),edge(j,2));
    if(j%3===1) turn(1.05*sin(j*TAU/14),1.05*cos(j*TAU/14),5,0,-.56-.17*sin(j),[[.28,-.06,slate]]);
  }
  // Pendants under the outlying towers, tied into the rock.
  for(const s of [-1,1]){
    turn(s*1.155,.65,8,0,-.418,[[.27,-.052,slate],[.29,0,brass]]);
    for(let i=0;i<4;i++){
      const x=s*(.76+.078*i);
      turn(x,.99-.048*i,4,0,-.29-.18*sin(1+2*i),[[.064,-.032,i===1?teal:[0x8679c2,0,.11]]]);
    }
  }
  turn(-1.39,.16,8,0,-.31,[[.18,0,slate]]);
  part=BODY;
  // A different fracture plane on every storey, running through the cornices.
  let r=1.20, y=2.325;
  turn(0,0,16,0,y,[[r,y,stone]]);
  for(const [n,R,Y,limit] of [[16,1.06,2.60,.62],[14,.89,2.88,.17],[12,.68,3.14,.045],[10,.48,3.37,.23]]){
    cut=(x,h,z)=>{
      const ledge=limit+(h===y ? .16 : 0);
      const d=x-.09*z-ledge+.072*sin(h*61+z*13);
      return d>0 ? [x-d,max(2.325,h-.08*d),z,.73+.27*cos(h*48+z*4)] : [x,h,z];
    };
    turn(0,0,n,r,y,[[r,y+.055,teal],[R,y+.076,deep],[R,Y,slate,true],[R+.055,Y,stone]]);
    y=Y; r=R+.055;
  }
  turn(0,0,10,r,y,[[.28,3.49,copper],[0,3.49,slate]]);
  cut=null;
  for(const i of [-1,0,1]){
    const h=i?3.62:3.6999, a=i?.064:.098;
    turn(i*.158,0,6,a,3.44,[[a,h-.036,iron],[a+.009,h,gold],[0,h,iron]]);
  }
  // Left lamp and its break at the neck.
  turn(-1.39,.16,8,0,0,[[.18,0,slate]]);
  turn(-1.39,.16,8,.18,0,[[.12,1.9,stone],[.13,2.05,brass],[0,2.05,gold]]);
  part=LANTERN;
  turn(-1.39,.16,8,.12,2.05,[[.12,2.93,stone],[.2,3.02,slate],[.21,3.28,brass,true],[0,3.41,deep]]);
  part=BODY;
  for(const s of [-1,1]){
    const x=s*1.155,z=.65;
    turn(x,z,8,0,0,[[.29,0,deep]]);
    turn(x,z,8,.29,0,[[.29,.17,chalk],[.23,.23,brass],[.23,1.15,stone],[.286,1.21,teal],
      [.286,1.28,deep],[.224,1.32,chalk],[.224,1.72,chalk,true],[.281,1.77,gold],
      [.281,1.9,deep],[.229,2.04,teal],[.07,2.146,teal],[0,2.255,gold]]);
    const p=(a,h,d=.894)=>[x+a,h,d];
    face(banner,p(-.145,.58),p(.145,.58),p(.145,1.2),p(-.145,1.2));
    face(banner,p(-.145,.58),p(0,.45),p(.145,.58));
    face(silk,p(-.09,.86,.9),p(0,.7,.9),p(.09,.86,.9),p(0,1.02,.9));
    // Ribs leave the far wall open.
    for(const a of [1.09,1.46,1.92,2.38,2.88]) {
      const t=a===1.09?.13:a===2.38?.085:.034;
      turn(s*1.17*sin(a),1.17*cos(a),5,t,.02,[[t,2.34,t>.05?stone:iron]]);
    }
  }
  // A barrel vault, separate gold reveal and springers.
  const arch=(i,r,z)=>{
    const a=PI*(min(12,max(0,i))/12-.5);
    return [r*sin(a),i<0||i>12?0:1.415+.89*r*cos(a),z-.36*sin(a)**2];
  };
  for(let i=-1;i<13;i++){
    const strip=(r,z,R,Z,m)=>face(m,arch(i,r,z),arch(i+1,r,z),arch(i+1,R,Z),arch(i,R,Z));
    strip(.9,1.036,.9,1.11,brass);
    strip(.9,1.11,.958,1.15,gold);
    strip(.958,1.15,1.09,1.12,chalk);
    strip(1.09,1.12,1.114,1.036,stone);
    strip(1.114,1.036,.9,1.036,stone);
  }
  // Rosette, in relief.
  const sun=(a,r,z)=>[r*sin(a),2.49+r*cos(a),z];
  for(let i=0;i<20;i++){
    const a=i*PI/10,b=a+PI/10,h=i%2?.102:.23,k=i%2?.23:.102;
    face(brass,sun(a,.294,1.045),sun(b,.294,1.045),sun(b,.283,1.245),sun(a,.283,1.245));
    face(gold,sun(b,.283,1.245),sun(a,.283,1.245),sun(a,.246,1.26),sun(b,.246,1.26));
    face(deep,sun(b,.246,1.26),sun(a,.246,1.26),sun(0,0,1.26));
    face(i%2?gold:silk,sun(b,k,1.273),sun(a,h,1.273),sun(0,0,1.31));
  }
  part=GATE;
  for(const x of [-.718,-.439,.439,.718]){
    pivot=1.425+.89*Math.sqrt(.81-x*x);
    const broken=x===.439;
    for(const [lo,hi] of [[.024,.68],[.68,1.07],[1.07,1.48],[1.48,pivot]]){
      cut=(a,b,c)=>{
        if(x<0) return [a,b,c];
        const bend=clamp(1-Math.abs(1.07-b)/1.04);
        if(!broken) return [a+.16*bend,b,c+.46*bend];
        return hi<=1.07 ? [a+.046*b,b*.54,c+.08*b] : [a+.168*bend,pivot-(pivot-b)*.66,c+.15*bend];
      };
      const front=1.068-.36*x*x/.81;
      turn(x,front,5,.027,lo,[[.027,hi,iron]]);
      const p=(u,v)=>[x+u,v,front+.026];
      face(frost,p(-.008,lo),p(.008,lo),p(.008,hi),p(-.008,hi));
      glow(x,(hi+lo)/2,front+.044,.068,(hi-lo)/2,[0x81a8ff,0,.36]);
    }
  }
  cut=null;
  part=RAIL;
  for(let i=0;i<6;i++) {
    const p=(j,h,z=0)=>{
      const x=(j-3)*.296;
      return [x,h,1.105-.36*x*x/.81+z];
    };
    face(iron,p(i,.045),p(i+1,.045),p(i+1,.104),p(i,.104));
    face(frost,p(i,.104),p(i+1,.104),p(i+1,.114,-.065),p(i,.114,-.065));
  }
  part=CHIP;
  for(let i=0;i<8;i++){
    pivot=i;
    turn(0,0,4,0,-.09,[[.081,0,i%2?stone:teal],[0,.11,i%3?slate:gold]]);
  }
  part=SPARK;
  glow(.53,2.79,1.08,.64,.65,[0xffb65c,0,1]);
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
  if(id==7.)v.y=mix(p.y,2.24-.66*p.x*p.x,motion.y);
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
    v=p*(step(.001,t)*(1.-t*t))+vec3(.69,2.77,.6)+t*(vec3(.9,1.8,.34)+d*1.6)-vec3(0.,3.2*t*t,0.);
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
      vCell=vec4(detail,(_kj.x==17.?-1.-.08*energy.x:energy.x*_kj.w+.09*max(0.,-normal.y)+.07*step(.01,_kj.w)),damage.w*motion.x);
    `);
  shader.fragmentShader='varying vec4 vCell;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=vCell.z<0.?vec3(.66,.32,.055)+vec3(.2,.35,.62)*(-vCell.z-1.):vec3(.24,.43,1.)*vCell.z;
    if(vCell.y>0.){
      vec2 uv=vec2(vCell.x,max(0.,vCell.y-.57)*2.1);
      float arch=max(length(uv),(.18-vCell.y)*3.+.43);
      outgoingLight*=.52+.48*smoothstep(.57,.74,arch);
      outgoingLight+=vec3(1.,.57,.19)*(1.-smoothstep(.42,.52,arch))*1.48;
    }
    outgoingLight=mix(outgoingLight,vec3(.32,.107,.041)+vec3(2.,.72,.1)*smoothstep(.61,.85,vCell.w),smoothstep(.31,.52,vCell.w));
    #include <opaque_fragment>`);
}

/** count: how many there are at most. LIGHTEN: adds light without touching the outline (view.js) */
export function createCages(count, {LIGHTEN, still = false} = {}) {
  const root=new T.Group(), [frame,shine]=model();
  const moves=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const energy=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const metal=solid({tag:'castleCage',patch:surface});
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
      if(size<=0 || shown<=0 || open>=1.22) return hide(i);
      const broken=ease(crack/.14), t=clamp(crack/.8);
      // The gate catches once, then strikes the vault and takes the walls up with it.
      const tug=.067*ease(open/.044)-.04*ease((open-.044)/.043);
      const gate=max(1-ease((shown-.655)/.3),tug+.973*ease((open-.106)/.206));
      const lift=1-(1-clamp((open-.307)/.529))**3;
      const drop=1-ease((shown/.646)**1.35)+.016*ease((shown-.646)/.069)*(1-ease((shown-.715)/.085));
      const recoil=.068*ease((open-.257)/.051)-.068*ease((open-.308)/.085);
      const s=size*ease(shown/.34)*ease((1.22-open)/.55);
      if(s<=0) return hide(i);
      active[i]=1;
      rot.setFromEuler(angles.set(tilt?tilt[0]:0,turn,tilt?tilt[1]:0,'YXZ'));
      pos.set(0,-1.25*s,0).applyQuaternion(rot);
      pos.x+=x; pos.y+=y+1.25*size; pos.z+=z;
      matrix.compose(pos,rot,scale.setScalar(s)).toArray(transforms,i*16);
      const j=i*8, breath=still?1:1+.105*sin(now*1.55);
      params[j]=broken; params[j+1]=gate;
      params[j+2]=(lift*2.39+drop*3.6+recoil)*size/s;
      params[j+3]=ease((shown-.265)/.345)*(1-ease((open-.25)/.21));
      params[j+4]=power*breath*(1+.69*gate*(1-lift))*(1-.52*broken+broken*(1-t)*(still?1:1+.78*sin(47*crack)));
      params[j+5]=broken*(.45+2.35*(1-t)**3);
      params[j+6]=t; params[j+7]=ease((open-.76)/.32)*.37/max(.15,s/size);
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
