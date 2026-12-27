// Side light across the lock keeper's terrace. Bent leaf cards from the
// game's atlas, with normals following the rounded masses of the crown.
async function tree({T,add,rnd}){
  const rand=rnd(7602), V=(...v)=>new T.Vector3(...v), up=V(0,1,0);
  const atlas=await new T.TextureLoader().loadAsync('game-look/leaf.png');
  atlas.flipY=false;
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=4;
  const wood=new T.MeshStandardMaterial({name:'Oak bark',color:'#553932',roughness:.89});
  const green=new T.MeshStandardMaterial({name:'Oak leaves',map:atlas,roughness:.8,metalness:0,
    vertexColors:true,alphaTest:.47,side:T.DoubleSide});
  const pos=[],nor=[],tex=[],idx=[],col=[];
  function crown(x,y,z,r){
    for(let k=0;k<57;k++){
      const a=k*2.39996,s=2*rand()-1,c=Math.sqrt(1-s*s), b=V(c*Math.cos(a),s,c*Math.sin(a));
      const p=V(x,y,z).addScaledVector(b.clone().multiply(V(1,.75,1)),r*(.5+.48*rand()));
      const side=V(-Math.sin(a),0,Math.cos(a));
      const top=up.clone().lerp(b,.2+.2*rand()).normalize();
      const tone=new T.Color().setHSL(.22+.054*rand(),.43,.22+.18*rand()+.085*s);
      const size=r*(.37+.27*rand()),i=pos.length/3;
      for(let j=0;j<3;j++)for(let h=0;h<3;h++){
        const w=p.clone().addScaledVector(side,(h-1)*size).addScaledVector(top,(1-j)*size)
          .addScaledVector(b,(1-Math.abs(h-1)-Math.abs(j-1))*.18*size);
        pos.push(...w.toArray());
        nor.push(...w.clone().sub(V(x,y-.22,z)).normalize().toArray());
        tex.push(.502+.123*h,.002+.248*j);
        col.push(...tone.toArray());
        const l=i+j*3+h;
        if(h*j)idx.push(l-4,l-1,l,l-4,l,l-3);
      }
    }
  }
  const tree=add(new T.Group());
  function limb(path,radii){
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
    const n=3*(path.length-1), geo=new T.TubeGeometry(curve,n,1,10,false);
    const p=geo.attributes.position;
    for(let i=0;i<=n;i++){
      const a=curve.getPointAt(i/n),j=Math.min(path.length-2,Math.floor(i/3));
      const r=T.MathUtils.lerp(radii[j],radii[j+1],i/3-j);
      for(let h=0;h<11;h++){
        const k=11*i+h, v=V().fromBufferAttribute(p,k).sub(a).multiplyScalar(r*(1+.07*Math.sin(h*3.77))).add(a);
        p.setXYZ(k,v.x,v.y,v.z);
      }
    }
    geo.computeVertexNormals();
    tree.add(new T.Mesh(geo,wood));
  }
  limb([[0,-.3,0],[-.23,.7,.1],[.03,1.9,0],[-.19,2.7,.1],[.31,4.2,0],[.1,5.4,.15],[.39,6.1,0]],
    [.96,.58,.48,.42,.3,.2,.08]);
  for(let i=0;i<9;i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a);
    limb([[0,.86,0],[x*.5,.33,z*.5],[x*1.52,-.08,z*1.52]],[.32,.23,.033]);
    const y=2.22+.29*i,r=3.54-.16*i;
    limb([[0,y,0],[.96*x,y+.82,.96*z],[2*x,y+1.21,2*z],[r*x,y+2.35,r*z]],[.32,.223,.15,.043]);
    crown(r*x,y+2.41,r*z,1.38);
    crown((r-.7)*x-.79*z,y+2.04,(r-.7)*z+.79*x,1.08);
  }
  crown(.24,6.91,0,1.85);
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',tex,2],['color',col,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(idx);
  tree.add(new T.Mesh(g,green));
  tree.traverse(o=>{o.castShadow=o.receiveShadow=true;});
  tree.position.set(6.6,0,-3.6);
  for(const [x,y,z,s] of [[-13,-1,-10,1.4],[13,-1,-11,1.25],[-3,-1,-17,1.85],[8,-1,-28,1.9],[-22,-1,-25,2]]){
    const t=add(tree.clone());
    t.position.set(x,y,z); t.scale.setScalar(s); t.rotation.y=x;
  }
}
const item=(id,x,y,z,s=1,ry=0)=>({m:'own/'+id,at:[x,y,z],s,ry});
export const day={
  camera:{pos:[-.25,3.55,16.9],look:[0,2.28,0],fov:34.5},shadow:17,
  look:{sky:['#3079aa','#77b6c8','#f6d79d'],clouds:.49,cloudColor:'#ffedc8',
    sun:{dir:[.79,.58,.26],color:'#ffe0ad',power:3.72},
    fill:{sky:'#bacfee',ground:'#c18c6b',power:.96},envPower:.5,
    fog:{near:12,far:48,color:'#a0c1c2'},bloom:{strength:.245,threshold:1}},
  items:[item('orbit-road',0,0,0),item('orbit-gate',-5.3,.46,-2.14,1.04,.21),
    item('threshing-tower',-8.6,0,-.32,.93,.12),
    item('threshing-deck',8.55,.14,-.45,[1.09,1,.97]),
    item('orbit-lamp',-3.23,.06,1.71,1.24),item('orbit-lamp',4.72,.16,1.65,1.19),
    item('orbit-dome',10,-2.9,-36,1.06),item('orbit-dome',-13,-5,-42,1.33),
    item('threshing-mill',-.9,-.85,-23,.71,.24)],
  canals:[{kind:'water',y:-.23,area:[-32,2.05,32,8.85],deep:'#195c69',rough:.17,mirror:.48}],
  people:[{name:'sella',at:[-1.42,.01,.3],do:{wind:.62,yaw:1.28}},
    {name:'builder-idris',at:[5.95,.15,.47],do:{mode:'work',face:-1}},
    {name:'archer-mei',at:[-5.35,.46,-1.35],do:{face:1}}],
  extra:tree
};
