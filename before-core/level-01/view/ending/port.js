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
