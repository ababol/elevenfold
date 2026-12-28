// The marionette's trimmings. One skin, with a bone across each pleat of silk.
// All pivots start at the origin. The rows can separate at any arrow height.
import * as T from 'three';
import {M, figure} from './models.js';
import {flat, prepare} from './flat.js';

export const ROWS = 24;
export function makeSilk() {
  const pos = [], col = [], idx = [], kj = [], skin = [], weights = [];
  const joints = [{name:'base', parent:null, at:[0,0,0]}];
  function bone(name) {
    joints.push({name, parent:'base', at:[0,0,0]});
    return joints.length - 1;
  }
  function point(j, p, color) {
    pos.push(...p);
    col.push(...color);
    kj.push(0, j);
    skin.push(j,0,0,0);
    weights.push(255,0,0,0);
    return pos.length / 3 - 1;
  }
  const ivory = [2.4,1.94,1.17], gold = [2.1,1.02,.16], ochre = [.83,.29,.046];
  const red = [2.02,.009,.054], pink = [2.78,.094,.172], ruby = [.9,.004,.064], shade = [.41,.006,.056];
  const edge = [-.46,-.415,-.35,-.3,-.17,.18,.31,.36,.42,.46];
  const dyes = [gold,ivory,ruby,pink,red,ruby,shade,ivory,gold];
  function strip(name) {
    let last=0;
    for (let i=0; i<=ROWS; i++) {
      const row = bone(name+i), start = pos.length/3;
      for (let k=0; k<dyes.length; k++) {
        for (const x of [edge[k],edge[k+1]]) {
          const notch = i === 0 ? .19*(1-Math.abs(x)/.46) : 0;
          const color = dyes[k].slice();
          if (k>=2 && k<=6) {
            // Light running diagonally over the weave, on the red silk only.
            const sheen = Math.pow(.5+.5*Math.cos(i*1.16-2.7*x),5);
            color[0] *= .73+.5*sheen;
            color[1] += .11*sheen;
            color[2] += .12*sheen;
          }
          point(row,[x,i+notch,.055*Math.cos(8*x)],color);
        }
        const u=start+2*k, v=last+2*k;
        if (i) idx.push(v,v+1,u,u,v+1,u+1);
      }
      last = start;
    }
  }
  // The gold binding winds round a dark silk core. Rows have their
  // own pivots so that a plucked cord and its helix vibrate together.
  function cord(i) {
    for(let j=0;j<=ROWS;j++) {
      const row=bone('wire'+i+'_'+j);
      for(let n=0;n<6;n++) {
        const a=n*Math.PI/3, base=point(row,[.116*Math.sin(a),j,.116*Math.cos(a)],n===0?[.28,.012,.055]:[.052,.008,.036]);
        if(j) {
          const next=n===5?base-5:base+1;
          idx.push(base-18,next-18,base,base,next-18,next);
        }
      }
      for(let f=0;f<6;f++) {
        const a=2*Math.PI*f/6;
        for(let side=0;side<2;side++) {
          const v=point(row,[.133*Math.sin(a),j+(f+side*.94)/6,.133*Math.cos(a)],side?gold:ivory);
          if(!side && (j || f)) idx.push(v-2,v,v+1,v+1,v-1,v-2);
        }
      }
    }
  }
  function snap(i) {
    const sparks=bone('spark'+i), threads=bone('thread'+i);
    for(let k=0;k<9;k++) {
      const a=2*Math.PI*k/9, x=Math.cos(a), y=Math.sin(a);
      const n=point(sparks,[.16*x,.16*y,.05],ivory);
      point(sparks,[.55*x-.075*y,.55*y+.075*x,0],ivory);
      point(sparks,[x*(k%2?1.14:.81),y*(k%2?1.14:.81),0],gold);
      point(sparks,[.55*x+.075*y,.55*y-.075*x,0],gold);
      idx.push(n,n+1,n+2,n+2,n+3,n);
    }
    for(const s of [-1,1]) {
      for(let k=0;k<3;k++){
        const color=k===1?ivory:gold;
        const n=point(threads,[.23*s,.07,0],color);
        point(threads,[s*(.55+.21*k),.7+.12*k,.03],color);
        point(threads,[s*(.54+.21*k),.8+.12*k,.03],color);
        point(threads,[s*(.38+.51*k),1.38-.43*k,.07],color);
        idx.push(n,n+1,n+2,n+1,n+2,n+3);
      }
    }
  }
  function eye(side) {
    const white=bone('white'+side), pupil=bone('pupil'+side);
    const ink=[.026,.004,.046];
    for(const [joint,r,z,c,x,y] of [[white,.375,0,ink,0,0],[white,.317,.025,[2.1,2.1,1.8],0,0],
        [pupil,.142,0,ink,0,0],[pupil,.05,.024,ivory,.046,.054]]) {
      const n=point(joint,[x,y,z],c);
      for(let i=0;i<16;i++){
        const a=Math.PI*i/8;
        point(joint,[x+r*Math.cos(a),y+r*Math.sin(a),z],c);
        idx.push(n,n+1+i,n+1+(i+1)%16);
      }
    }
  }
  function disc(j, r, z, n=12) {
    const center=point(j,[0,0,z+.125],ivory);
    let last;
    for (const [radius,depth,dye] of [[.28,.12,ivory],[.56,.09,gold],[.65,.084,ochre],[.78,.08,ivory],[1,0,gold],[1,-.12,ochre]]) {
      const start=pos.length/3;
      for(let i=0;i<n;i++) {
        const a=i*2*Math.PI/n;
        point(j,[r*radius*Math.cos(a),r*radius*Math.sin(a),z+depth],dye);
        const k=(i+1)%n;
        if (!last) idx.push(center,start+i,start+k);
        else idx.push(last+i,start+i,start+k,last+i,start+k,last+k);
      }
      last=start;
    }
  }
  // The return fold is dark inside the loop. A narrow gilt binding
  // follows the outer contour, including the swallowtail notch.
  function pleat(j, s, path, apex, palette) {
    const mirror = ([x,y,z]) => [s*x,y,z];
    const inset = p => p.map((v,i)=>v*.86+apex[i]*.14);
    for(let i=0;i<path.length;i++) {
      const a=path[i], b=path[(i+1)%path.length], c=inset(a), d=inset(b);
      const q=palette[i], start=point(j,mirror(apex),q);
      point(j,mirror(c),q); point(j,mirror(d),q);
      point(j,mirror(a),gold); point(j,mirror(b),ivory);
      point(j,mirror(c),gold); point(j,mirror(d),gold);
      idx.push(start,start+1,start+2,start+3,start+4,start+5,start+4,start+6,start+5);
    }
  }
  for (let i=0;i<3;i++) {
    cord(i); snap(i);
    strip('up'+i+'_'); strip('end'+i+'_');
    const j=bone('bow'+i);
    for (const s of [-1,1]) {
      pleat(j,s,[[0,0,.06],[.72,.56,0],[.96,.5,.13],[1,.04,.16],[.83,-.25,.04]],
        [.64,.13,.35],[pink,red,ruby,shade,red]);
      pleat(j,s,[[0,0,0],[.58,-.35,0],[.87,-1.03,.15],[.52,-.88,.18],[.32,-1.23,.17]],
        [.36,-.57,.19],[shade,red,pink,ruby,red]);
    }
    disc(j,.295,.33,8);
  }
  for (const limb of ['foreL','foreR','hindL','hindR']) {
    disc(bone(limb+'1'),.328,0);
    disc(bone(limb+'2'),.25,0);
    disc(bone(limb+'3'),.174,0,8);
  }
  eye('L'); eye('R');
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setAttribute('_kj',new T.Float32BufferAttribute(kj,2));
  geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(skin,4));
  geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Each row is moved by its own joint, so use row-local coordinates.
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++) {
    const name=joints[skin[4*i]].name;
    if(name.includes('_')) p.setY(i,p.getY(i)-Number(name.split('_')[1]));
  }
  const model=M['puppet-silk']={name:'puppet-silk',solid:[geo],glass:[],leaf:[],joints};
  prepare(model);
  return flat(figure(model.name));
}

// Keep the other phases' paint intact. Turn the outer flight feathers
// ivory and replace luminous ink on the eye and bill with ordinary paper.
export function puppetPaper() {
  const model=M['griffin-paper'], g=model.solid[0].clone();
  const {color:c,_kj:k}=g.attributes;
  for(let i=0;i<c.count;i++) {
    const joint=model.joints[k.getY(i)].name;
    const r=c.getX(i), b=c.getZ(i), green=c.getY(i);
    if(k.getX(i)===13) {
      k.setX(i,0);
      if (b>r) c.setXYZ(i,1,1.65,1.45);
      else c.setXYZ(i,1.5,.57,.047);
    } else if (/^(prim|sec)/.test(joint) && green<.17 && r>green*2) {
      const light=.24+Math.min(1,r*3.8);
      c.setXYZ(i,light*1.35,light*.96,light*.56);
    } else if (/^(hind|fore)/.test(joint)) {
      const light=joint.startsWith('hind')?1.66:1;
      c.setXYZ(i,r*1.8*light,green*1.9*light,b*1.55*light);
    }
  }
  return g;
}
