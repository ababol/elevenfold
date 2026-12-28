import * as T from 'three';
import {smooth} from './kit.js';
import {pinions,embers} from './cinders.js';
import {flight} from './third-motion.js';
import {makeLamp} from './lamp.js';

function eyes(head){
  const pos=[],col=[];
  for(const s of [-1,1]){
    for(const f of [1,.62]){
      const x=.74-.085*f;
      const a=[s*(x+.13),.07+.31*f,.5-.52*f], b=[s*(x+.13),.09+.13*f,.46+.11*f],
        c=[s*(x-.06),.06-.105*f,.5+.48*f], d=[s*(x+.1),.035-.095*f,.46-.11*f];
      for(const p of [a,b,c,a,c,d]){pos.push(...p);col.push(4,f===1?.26:2,.05);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const e=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  head.add(e);
  return e;
}

export function makeThird({scene,camera,shown}){
  let height, transmission, sparks, fans, cached, g, paper, shadow, move, level, gold, eye, owner;
  const group=new T.Group(), lamps=[];
  return {
    async load(){
      g=shown();
      move=flight(g);
      scene.add(group);
      group.visible=false;
      for(let i=0;i<4;i++)lamps.push(makeLamp(group,i,camera));
      eye=eyes(g.J.head);
      eye.visible=false;
      level=g.look.level;
      g.look.level={...level};
      gold=new T.Color('#ffd57b');
      paper=g.mesh.geometry;
      shadow=new T.BufferGeometry();
      for(const [name,attr] of Object.entries(paper.attributes))
        shadow.setAttribute(name,name==='color'||name==='_kj'||name==='_sn'?attr.clone():attr);
      shadow.index=paper.index;
      shadow.boundingSphere=paper.boundingSphere;
      fans=pinions(g,shadow);
      sparks=embers(group,g);
      const P=shadow.attributes.position;
      height=new Float32Array(P.count);
      for(let i=0;i<P.count;i++)
        height[i]=P.getY(i)+.18*Math.sin(P.getZ(i)*3)+.09*Math.sin(P.getX(i)*8);
      const K=shadow.attributes._kj;
      const N=shadow.attributes.normal, S=shadow.attributes._sn;
      transmission=new Float32Array(P.count);
      const base=paper.attributes.color;
      for(let i=0;i<K.count;i++){
        const name=g.joints[K.getY(i)].name;
        const mask=name==='head'||name==='jaw'||name.startsWith('crest');
        transmission[i]=mask?.047:.42+.9*base.getX(i)+.51*base.getY(i);
        if(K.getX(i)===13)S.setXYZ(i,N.getX(i),N.getY(i),N.getZ(i));
        K.setX(i,0);
      }
    },
    update(dt,now){
      const b=boss;
      if(owner===b&&b.mode==='fallen'&&TUNE.boss.binding-b.crumble<.49){
        group.visible=false;
        return true;
      }
      if(!inThird()||THIRD.kind!=='lamps'){
        if(owner){
          owner=null;
          cached=undefined;
          group.visible=eye.visible=false;
          g.J.head.scale.setScalar(1);
          fans(false);
          g.mesh.geometry=paper;
          g.root.scale.setScalar(1);
          Object.assign(g.look.level,level);
          g.look.hulls[0][0].material.color.set(level.colour);
          g.motion.dispose();
        }
        return false;
      }
      owner=b;
      g.root.visible=true;
      g.glow.visible=false;
      g.mesh.geometry=shadow;
      g.flash.w=g.hurt.value=0;
      move(b,dt,now);
      group.visible=!!b.lamps;
      const target=target3();
      if(group.visible)for(let i=0;i<4;i++)lamps[i](b.lamps[i],b,target,now);
      const t=b.long-b.t, last=b.mode==='t-last', begin=b.mode==='t-begin';
      const dark=begin?smooth(.91,2.1,t):last?smooth(1.5,.9,t):b.mode.startsWith('t-')?1:0;
      const burn=last||b.mode==='t-hurt'?smooth(0,.065,t)*smooth(1.29,.94,t)*(.69+.31*Math.cos(t*14)):0;
      eye.visible=dark>.45;
      // The boss depth is compressed behind the road. Cull the far slit
      // ourselves in profile so it cannot shine through the skull.
      const turn=g.root.rotation.y+g.J.head.rotation.y*1.6;
      eye.geometry.setDrawRange(turn<-.56?12:0,Math.abs(turn)>.56?12:24);
      g.J.head.scale.setScalar(1+.2*dark);
      const holes=b.hits+(last?1:0)-(last||b.mode==='t-hurt'?smooth(.67,.14,t):0);
      fans(dark>.94||last&&t<1.09,holes,burn,now);
      sparks(now,b,dark,burn);
      if(cached===dark&&!burn)return true;
      cached=burn||dark>0&&dark<1?undefined:dark;
      const C=shadow.attributes.color, base=paper.attributes.color;
      for(let i=0;i<C.count;i++){
        const gap=dark*6.4-1-height[i];
        const d=begin||last?smooth(-.32,.32,gap):dark;
        const seam=last||begin?Math.max(0,1-Math.abs(gap)*2.1):0;
        const k=(1-d)*(last?1.52:1);
        // Dark folds stay visible inside the light. The palest stock
        // transmits most of it, while the folded mask blocks it.
        const heat=burn*transmission[i];
        C.setXYZ(i,base.getX(i)*k+.025*d+heat*2.7+seam*3,base.getY(i)*k+.003*d+heat*.66+seam*.98,
          base.getZ(i)*k+.054*d+heat*.15+seam*.09);
      }
      C.needsUpdate=true;
      g.look.level.line=.36+dark*1.42;
      g.look.level.rim=1-dark;
      g.look.hulls[0][0].material.color.set(level.colour).lerp(gold,dark);
      return true;
    },
  };
}
