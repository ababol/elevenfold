import * as T from 'three';
export function ease(k, a, b) {
  const x = Math.min(1, Math.max(0, (k-a)/(b-a)));
  return x*x*(3-2*x);
}
export function pose(J, {k, rise, docked, still, t}) {
  const e = (a,b) => ease(k,a,b), wind = still ? 0 : e(.76,1);
  J.base.userData.still = still;
  // Each cassette travels its own height. Keep the caps rigid through the lift.
  for (let i=0; i<4; i++) {
    const step = i ? J['step'+i] : J.stairs;
    step.position.y = (rise-1)*1.2*(i+1);
    step.scale.x = e(.37,.44);
    J['stem'+i].scale.y = e(.51+i*.034,.59+i*.034);
    J['light'+i].scale.setScalar(e(.585+i*.037,.65+i*.037));
    if (i) J['pane'+i].scale.y = e(.59+i*.025,.72+i*.025);
  }
  J.deck.position.y = (rise-1)*6;
  J.deck.scale.x = e(.37,.44);
  J.rail.scale.y = e(.638,.763);
  J.vine.scale.y = e(.54,.795);
  J.ivy.scale.y = e(.684,.886);
  const fold = e(.365,.524), lift = e(.547,.727);
  J.heart.scale.setScalar(e(.317,.413)*(1-.77*fold+.77*lift));
  J.heart.position.y += .44*(1-fold)-2.25*(fold-lift);
  // Flatten against the outside of the rising lip, beyond Sella's feet.
  const tuck = e(.369,.439)-e(.548,.688);
  J.heart.position.z += .94*tuck;
  J.heart.scale.z *= 1-.88*tuck;
  J.wick.scale.setScalar(e(.78,.917)*(1+.042*wind*Math.sin(t*1.6)));
  J.crown.scale.setScalar(e(.145,.245));
  J.mask.scale.setScalar(e(.227,.285));
  J.mask.position.z -= 5.1*(1-e(.242,.32));
  J.eave.scale.setScalar(e(.224,.318));
  J.columns.scale.y = e(.202,.345)*(1+6*(1-rise)/3.65);
  const tower = e(.244,.396);
  J.tower.scale.set(tower,e(.212,.281),tower);
  J.tower.position.x -= .94*(1-e(.259,.418));
  J.tower.position.y += 1.17*(1-e(.217,.43));
  J.shaft.scale.y = e(.221,.337)*(1+(J.tower.position.y-6*rise)/3.86);
  J.bell.scale.setScalar(tower);
  J.flag.scale.setScalar(e(.52,.72));
  J.flag.rotation.y = wind*(.16*Math.sin(t*1.72)+.055*Math.cos(t*3));
  J.bell.rotation.z = wind*(.048*Math.sin(t*1.57)+.46*Math.sin(docked*8)*Math.sin(Math.PI*docked));
  for (const side of [-1,1]) {
    const lag = side>0 ? .032 : 0;
    const arm = J['arm'+side], palm = J['palm'+side];
    const unfold = e(.232+lag,.402+lag);
    arm.scale.set(unfold,e(.204+lag,.283+lag)*(.82+.18*unfold),unfold);
    arm.position.y *= arm.scale.y;
    palm.scale.setScalar(unfold);
    palm.rotation.z = -side*.29*(1-e(.36+lag,.59+lag)) + side*.16*ease(docked,0,.92);
    for (const a of [-1,1])
      J['prong'+side+'_'+a].rotation.z = a*(.42*(1-e(.384+lag,.589+lag))+.24*ease(docked,.2,1));
    J['bay'+side].scale.y = e(.596+lag,.782+lag);
    J['bough'+side].scale.setScalar(e(.283+lag,.422+lag));
    const pendant = J['pendant'+side];
    pendant.scale.setScalar(e(.433+lag,.597+lag));
    pendant.rotation.z = .087*wind*Math.sin(t*1.67+side);
    for (let i=0;i<4;i++) {
      const petal = J['petal'+side+'_'+i], start = .255+lag+i*.026;
      petal.position.z -= 2.35*(1-e(.288,.379));
      petal.scale.setScalar(e(start,start+.151));
      petal.rotation.z = side*((.72-i*.16)*(1-e(start,start+.207)) +
        .017*wind*Math.cos(t*1.31-.38*i)+.055*(e(.845,.923)-e(.923,.997)));
    }
  }
}

// Let the flame pass up the four steps before it reaches the two branches.
// Small pools of light, attached to the same hangers as their glass.
export function makeLight(T) {
  const group = new T.Group(), lamps = [];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d'), glow = ctx.createRadialGradient(48,48,0,48,48,48);
  for (const [stop,alpha] of [[0,1],[.12,.76],[.33,.27],[.64,.06],[1,0]])
    glow.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,96,96);
  const map = new T.CanvasTexture(canvas);
  const spark = new T.Sprite(new T.SpriteMaterial({map, color:0xffae42,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending}));
  group.add(spark);
  let base;
  function light(name, y, z, size, cue, opacity) {
    const m = new T.Sprite(new T.SpriteMaterial({map, color:0xffae42,
      transparent:true, depthWrite:false, blending:T.AdditiveBlending}));
    m.scale.set(size,size,1);
    m.position.set(0,y,z);
    base.getObjectByName(name).add(m);
    lamps.push({m,cue,opacity});
  }

  // A folded leaf with a lighter, curled tip.
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,-1,0, -.54,-.2,0, -.43,.48,.21, 0,1,.4, .52,.14,.12, 0,.05,.38
  ],3));
  g.setIndex([0,5,1,1,5,2,2,5,3,3,5,4,4,5,0]);
  g.setAttribute('color',new T.Float32BufferAttribute([
    .7,.4,.15, 1,.63,.24, 1,.96,.48, 1,1,.85, .56,.28,.18, 1,.86,.54
  ],3));
  const leaves = new T.InstancedMesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),81);
  leaves.frustumCulled=false;
  group.add(leaves);
  const D=new T.Object3D(), tint=new T.Color();
  function drift(k) {
    let count=0;
    for (let i=0;i<81;i++) {
      const last=i===80, ash=i<34, seed=(i*.618034)%1, side=i%2?1:-1;
      const start=last ? .854 : ash ? .064+i*.007 : .159+(i-34)*.0063;
      const u=(k-start)/(last ? .146 : ash ? .21 : .255+seed*.202);
      if (u<=0 || u>=1) continue;
      const s=Math.sin(Math.PI*u);
      const r=last ? .37*ease(u,0,.14)*(1-ease(u,.91,1)) : s*(ash ? .052 : .118+seed*.11);
      if (last) {
        D.position.set(2.83+.72*Math.sin(u*2*Math.PI)-1.33*u,11.43-5.36*u*u+.14*s,1.19-1.66*u);
        spark.position.copy(D.position);
        spark.scale.setScalar(1.7+.58*s);
        spark.visible=true;
        spark.material.opacity=s*.8;
        tint.setRGB(4.5,2.4,.48);
      } else {
        const x=ash?side*seed*5.7:-1.84+side*(1.9+seed*4.76);
        const y=ash?3.44+seed*4.6:10.73+3.18*seed;
        D.position.set(x+u*(2.04+seed*2)+.84*s*Math.sin(7*u+i),y+s*1.4+(ash?u*3:-10*u*u),1.23+.6*s*Math.sin(i+u*5));
        if (ash) tint.setRGB(2.8*(1-u),.94*(1-u),.19);
        else tint.setRGB(1.38+seed,.24+seed*.73,.071);
      }
      if (last) D.rotation.set(.38*Math.sin(7*u),.8*Math.sin(9*u),-.78+u*3.1);
      else D.rotation.set(.44*Math.cos(i+u*6),i+u*4,i+u*4.2+Math.sin(7*u));
      D.scale.setScalar(r);
      D.updateMatrix();
      leaves.setMatrixAt(count,D.matrix);
      leaves.setColorAt(count++,tint);
    }
    leaves.visible=!!count;
    leaves.count=count;
    if (count) leaves.instanceMatrix.needsUpdate=leaves.instanceColor.needsUpdate=true;
  }
  return {group,update(t,k) {
    if (!base) {
      base=group.parent.getObjectByName('base');
      const glass=group.parent.getObjectByName('glass');
      if (glass) glass.material.opacity=.61;
      for (let i=0;i<4;i++) light('light'+i,.23,.23,1.9,.612+.032*i,.94);
      for (const a of [-1,1]) {
        light('palm'+a,.81,.39,3.2,.746+.024*a,.82);
        light('pendant'+a,-1.07,.31,2.7,.798+.018*a,.98);
      }
      light('heart',0,1.01,6.6,.82,.39);
      light('mask',.97,.59,2.4,.861,.74);
    }
    const still=base.userData.still;
    for (const {m,cue,opacity} of lamps) {
      m.visible=k>cue;
      m.material.opacity=opacity*ease(k,cue,cue+.071)*(still?1:1+.091*Math.sin(t*1.76+cue*29));
    }
    spark.visible=false;
    if (k>0 && k<1 && !still) drift(k);
    else leaves.visible=false;
  }};
}

// ---------- the fallen boss folds into the port ----------
const cache = new WeakMap();
const mix = (a,b,t) => a+(b-a)*t;
const matrix = new T.Matrix4(), inverse = new T.Matrix4();
const tint = new T.Color();
// Weld the copies at hard edges. A coarser weld joins the opposite petals
// at the back of the head, which must be able to turn independently.
function* pieces(f, geometry) {
  const {position: at, _kj: kj} = geometry.attributes, h = at.array.slice(), n = at.count;
  const parent = new Int32Array(n), index = geometry.index.array;
  const mask = (1 << Math.ceil(Math.log2(2*n)))-1;
  const table = new Int32Array(mask+1);
  function root(i) {
    while (i !== parent[i]) i = parent[i] = parent[parent[i]];
    return i;
  }
  for (let i = 0; i < n; i++) {
    const p = i*3, joint = kj.getY(i);
    let slot = (h[p]*127613 + h[p+1]*251693 + h[p+2]*754937 + joint*337) & mask;
    while (table[slot]) {
      const j = table[slot]-1, k = 3*j;
      if (h[p]===h[k] && h[p+1]===h[k+1] && h[p+2]===h[k+2] && joint===kj.getY(j)) break;
      slot = (slot+1)&mask;
    }
    if (!table[slot]) table[slot]=i+1;
    parent[i]=table[slot]-1;
  }
  yield;
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i]);
    parent[root(index[i+1])] = a;
    parent[root(index[i+2])] = a;
  }
  yield;
  const groups = new Array(n), list = [];
  for (let i=0; i<n; i++) {
    if (i && (i & 8191)===0) yield;
    const id=root(i), p=i*3, x=h[p], y=h[p+1], z=h[p+2];
    let q=groups[id];
    if (!q) {
      q=groups[id]={j:f.joints[kj.getY(i)].name, kind:kj.getX(i), offsets:[],
        l:x,r:x,b:y,t:y,front:z,back:z,x:0,y:0,z:0,seed:list.length*.618034%1,bone:null};
      list.push(q);
    }
    q.offsets.push(p);
    q.l=Math.min(q.l,x); q.r=Math.max(q.r,x);
    q.b=Math.min(q.b,y); q.t=Math.max(q.t,y);
    q.back=Math.min(q.back,z); q.front=Math.max(q.front,z);
  }
  for (const q of list) {
    q.x=(q.l+q.r)/2; q.y=(q.b+q.t)/2; q.z=(q.back+q.front)/2;
  }
  return {at,h,list};
}

// Work back through the posed bone. This keeps the silhouette, shadow and
// reflection together, yet leaves all of the boss's IK and live state alone.
// Use the last hit's pause to spread the one-time weld over the first few frames.
// A seek straight into the fold finishes any outstanding work immediately.
function bind(f, pause) {
  const geo=f.mesh.geometry;
  let entry=cache.get(geo);
  if (!entry) {
    entry={iterator:pieces(f,geo),set:null};
    cache.set(geo,entry);
  }
  while (!entry.set) {
    const {done,value:set}=entry.iterator.next();
    if (!done) {
      if (pause) return null;
      continue;
    }
    entry.iterator=null;
    entry.set=set;
    set.color=geo.attributes.color;
    set.rgb=set.color.array.slice();
    set.bones=f.joints.map(()=>new T.Matrix4());
    for (const q of set.list) q.bone=set.bones[geo.attributes._kj.getY(q.offsets[0]/3)];
  }
  return entry.set;
}
function restore(set) {
  set.at.array.set(set.h); set.at.needsUpdate=true;
  set.color.array.set(set.rgb); set.color.needsUpdate=true;
}

function fold(set,q,k) {
  const {j,l,r,b,t,x,y,z,kind,front,seed}=q;
  const e=(a,b)=>ease(k,a,b);
  const side=x<0?-1:1, lag=side>0 ? .032 : 0;
  let ax=x,ay=y,az=z,X=x,Y=y,Z=z,w=1,h=1,d=1,angle=0;
  let hue=0x428f7e, wash=0, close=0;
  const bow=e(.016,.162), settle=e(.098,.293);
  if (j==='head'||j==='jaw') {
    const sign=x< -1.2?-1:1;
    ax=-1.2; ay=13.29; az=-3.45;
    X=-1.2-1.1*settle; Y=13.29-1.71*bow-.65*settle; Z=-3.45+4.27*settle;
    const face=l>-2.41 && r<.01 && front>-2.56 && t<14.8;
    if (face) {
      // The lower edge of each eye stays on the cheek as the lash falls.
      const eye=b>13.12 && t<13.62;
      const brow=b>13.36 && t<13.99;
      const tear=kind===13 && b<13.2;
      close=1-e(.284,.318);
      w=.86+.14*(1-settle); h=.89+.11*(1-settle); d=1-.55*settle;
      Z+=.17*bow-.72*e(.267,.312);
      if (eye) { h*=1-.8*e(.028,.127); Y-=.095*e(.028,.127); }
      if (brow) { angle=-sign*bow*.42; Y+=.36*bow; h*=1-.42*bow; }
      if (tear) d*=1-e(.016,.13);
      if (t<12.83 && b>12.26) Y+=.106*bow;
      hue=eye||brow?0x342820:0xffe6bc;
      wash=(eye||tear?1:.49)*bow;
    } else if (front>-3.65 && (l< -4.7||r>3) && b>13.3) {
      const curve=e(.126,.368);
      w=1-.369*curve; h=1-.8*curve; d=1-.69*curve;
      angle=-sign*.06*curve; Z-=.43*curve;
      close=1-e(.34,.438+seed*.056);
      hue=0xe6b864; wash=e(.137,.367);
    } else {
      const delay=.052*seed+(sign>0 ? .026 : 0);
      const bend=e(.133+delay,.365+delay);
      angle=-sign*bend*(y>15 ? .87 : .42);
      w=1-.22*bend; h=1-.28*bend; d=1-.69*bend;
      Y+=bend*.22; Z-=1.17*bend;
      close=1-e(.254+delay,.394+delay);
      hue=seed<.25?0xffde90:seed<.55?0x459e84:0x9acf94;
      wash=e(.137+delay,.328+delay);
    }
    w*=close; h*=close; d*=close;
  } else if (/^(arm|fore|fist|sleeve|fan)/.test(j)) {
    const fist=j.startsWith('fist'), up=e(.091+lag,.387+lag);
    const armX=1.5+side*5;
    ax=5.6*side; ay=fist?2:6; az=-1.3;
    const hand=e(.235+lag,.433+lag);
    X=mix(ax,armX+side*(fist ? 1.29 : .64),up)+side*2.15*Math.sin(Math.PI*up);
    Y=mix(ay,fist?7.88:5.86,up)-.49*bow*(1-up);
    Z=mix(az,-1.64,up);
    angle=side*(fist ? 2.89 : .53)*up;
    w=h=d=(1-.43*hand)*(1-e(.318+lag+seed*.04,.44+lag+seed*.026));
    if (!fist) h*=1-.59*up;
    wash=e(.124+lag,.36+lag); hue=kind===14?0xffdd94:0x409883;
  } else if (j==='body' && b>=10.99 && x<0) {
    // Retract the neck into the cornice before the sleeping mask arrives.
    ax=-1.2; ay=11; az=-3.45;
    X=-1.2-1.1*settle; Y=11-1.58*bow+.36*settle; Z=mix(az,-.34,settle);
    w=h=d=1-e(.171,.284); wash=settle;
  } else if (j==='body' && b>=9.89 && t<=11.01 && r-l>12) {
    // The parapet rolls in from the right and becomes the eave.
    ax=0; ay=10.48; az=-1.4;
    const slide=e(.255,.395);
    X=-.01*settle-2.29*slide; Y=10.48-1.58*bow+.61*settle; Z=-1.4+settle;
    w=(1-.49*slide)*(1-e(.343,.417));
    d=h=(1-.57*settle)*(1-e(.309,.408));
    wash=e(.14,.32); hue=y>10.54?0xffe4ac:0x225b54;
  } else if (j==='core' || j.startsWith('lid') || (j==='body' && b>10.9 && x>1.8 && x<4.2)) {
    // The closed lily swings up into the belfry.
    const toll=e(.183,.413);
    ax=3.1; ay=11.2; az=.1;
    X=mix(ax,5.91,toll); Y=11.2-1.58*bow+1.23*toll; Z=mix(az,-1.34,toll);
    angle=-Math.PI*toll;
    w=h=d=1-e(.291,.411); hue=0xffc549; wash=e(.174,.333);
  } else if (j==='body' && b>10.95 && x>3) {
    const stack=e(.135,.377);
    ax=4.8; ay=11; az=-3.5;
    X=mix(ax,5.91,stack); Y=11-1.58*bow+.36*stack; Z=mix(az,-1.45,stack);
    w=h=d=1-e(.333,.426);
    wash=e(.214,.39);
  } else if (j==='body' && kind===13 && Math.abs(x)<2 && t<9.2) {
    const sink=e(.028,.361), beat=e(.185,.273)-e(.273,.364);
    ax=0; ay=6.56; az=-1.28; X=1.5*sink; Y=6.56-3.21*sink; Z=mix(az,.46,sink);
    w=h=(1-.42*sink+.061*beat)*(1-e(.357,.406));
    d=w*(1-.65*sink); wash=.86*e(.016,.159); hue=0xb75021;
  } else if (/^(foot|leg|shin)/.test(j)) {
    const kneel=e(.009,.188), slide=e(.153,.482);
    ax=side*2; ay=0; az=-1.45;
    X=mix(ax,1.5+side*3.13,slide); Y=.12*kneel; Z=mix(az,.36,slide);
    angle=-side*.41*kneel*(1-slide);
    w=d=1-e(.417+seed*.04,.562);
    h=w*(1-.42*kneel); wash=slide;
  } else if (j==='body' && Math.abs(x)>4.39) {
    const hinge=e(.149+lag,.39+lag);
    ax=side*5.6; ay=8.12; az=-1.35;
    X=mix(ax,1.5+side*5,hinge); Y=8.12-1.47*bow-2.15*hinge; Z=mix(az,-1.64,hinge);
    angle=side*hinge*.85;
    w=h=d=1-e(.264+lag,.412+lag);
    hue=kind===13?0xf9b643:0x327968; wash=e(.158,.384);
  } else {
    const arch=e(.236,.481), trim=e(.329+seed*.076,.549+seed*.052);
    ax=0; ay=3; az=-1.35;
    X=1.5*arch; Y=3-1.47*bow-1.19*arch; Z=mix(az,-.34,arch);
    w=1-.12*arch; h=1+.047*settle-.455*arch; d=1-.55*arch;
    // Fold down the long chest leads. The new flutes rise through their feet.
    h*=1-trim; w*=1-trim*trim; d*=1-trim;
    hue=seed>.6?0xffedad:0x338879; wash=e(.145,.422);
  }
  Y-=set.altitude;
  tint.setHex(hue);
  applyPiece(set,q,ax,ay,az,X,Y,Z,w,h,d,angle,wash,e(.016,.132));
}

// Compose once per part. The last interpolation releases the live pose.
function applyPiece(set,q,ax,ay,az,X,Y,Z,w,h,d,angle,wash,blend) {
  const m=q.bone.elements, c=Math.cos(angle), s=Math.sin(angle), stay=1-blend;
  const {h:src,at,color,rgb}=set, out=at.array, col=color.array;
  const R=tint.r*255*wash,G=tint.g*255*wash,B=tint.b*255*wash, old=1-wash;
  const tx=X-c*w*ax+s*h*ay,ty=Y-s*w*ax-c*h*ay,tz=Z-d*az;
  const xx=stay+blend*w*(c*m[0]+s*m[4]), xy=blend*h*(c*m[4]-s*m[0]), xz=blend*d*m[8];
  const yx=blend*w*(c*m[1]+s*m[5]), yy=stay+blend*h*(c*m[5]-s*m[1]), yz=blend*d*m[9];
  const zx=blend*w*(c*m[2]+s*m[6]), zy=blend*h*(c*m[6]-s*m[2]), zz=stay+blend*d*m[10];
  const x0=blend*(m[0]*tx+m[4]*ty+m[8]*tz+m[12]);
  const y0=blend*(m[1]*tx+m[5]*ty+m[9]*tz+m[13]);
  const z0=blend*(m[2]*tx+m[6]*ty+m[10]*tz+m[14]);
  const ids=q.offsets;
  for (let j=0;j<ids.length;j++) {
    const p=ids[j], a=src[p], v=src[p+1], u=src[p+2];
    out[p]=xx*a+xy*v+xz*u+x0;
    out[p+1]=yx*a+yy*v+yz*u+y0;
    out[p+2]=zx*a+zy*v+zz*u+z0;
    const i=p/3*4;
    col[i]=old*rgb[i]+R; col[i+1]=old*rgb[i+1]+G; col[i+2]=old*rgb[i+2]+B;
  }
}

let active, owner;
export function change(f,port,k,now) {
  const pause=k<=.016;
  if (active && (owner!==f || pause || k>=.61 || active.at!==f.mesh.geometry.attributes.position)) {
    restore(active); active=null;
    for (const puff of owner.puffs) puff.visible=true;
  }
  if (!f) { owner=null; return; }
  // showBoss chooses the visible season on reset. Never unhide a cached
  // autumn figure over a new winter encounter.
  owner=f;
  f.root.visible=k<.61;
  if (!k || k>=.61) return;
  if (pause) { bind(f,true); return; }
  if (!active) active=bind(f,false);
  active.altitude=f.root.position.y;
  f.root.updateWorldMatrix(true,true);
  inverse.copy(f.root.matrixWorld).invert();
  for (let i=0;i<f.joints.length;i++) {
    matrix.multiplyMatrices(inverse,f.mesh.skeleton.bones[i].matrixWorld);
    active.bones[i].multiplyMatrices(matrix,f.mesh.skeleton.boneInverses[i]).invert();
  }
  for (const puff of f.puffs) puff.visible=k<.17;
  for (const q of active.list) fold(active,q,k);
  active.at.needsUpdate=active.color.needsUpdate=true;
}
