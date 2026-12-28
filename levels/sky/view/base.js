// The town grows from a family of glazed lantern mills and observation decks.
import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {M, many} from './models.js';
import {loadGlb} from './glb.js';
import {setDoor} from './gates.js';
import {shared} from './mat.js';
import {loadPainted} from './olympus.js';
import {X} from './kit.js';

export const BUILT = ['hall','home-a','home-b','builder-hut','bowmaker','armourer','workshop','gate-wall','town-wall','archer-tower','lamp','ledge'];
const FILES = Object.fromEntries(['far-mill','far-sail','far-bough','basket','bough','lamp','mill','parapet','sail','stump'].map(n => [n,{url:'hills/'+n+'.glb', joints:false}]));
const sizes = {'home-a':.76,'home-b':.85,'builder-hut':.84,bowmaker:.88,armourer:.9,workshop:.94};
const palace = [1.05,1.22,1.41,1.58];
// Trial town halls to pick from: ?hall=a, b, c or d in the address. Without it the town hall is the mill of today.
const TRY = /[?&]hall=([a-d])\b/.exec(location.search)?.[1];
const own = TRY ? await import(`./hall-${TRY}.js`) : null;
function piece(n, s=1, x=0, y=0, z=0, tall=s, depth=s, rose=false) {
  const src = M[n].solid[0], g = new T.BufferGeometry();
  for (const k of ['position','normal','color','_kj']) g.setAttribute(k, src.attributes[k].clone());
  g.setIndex(src.index);
  if (rose) {
    const c = g.attributes.color;
    for (let i=0;i<c.count;i++) if (c.getZ(i)>c.getX(i)*1.6) c.setXYZ(i,c.getZ(i)*1.45,c.getY(i)*.67,c.getZ(i)*.61);
  }
  return g.scale(s,tall,depth).translate(x,y,z);
}
function make(name,...pieces) {
  const g = pieces.length===1 ? pieces[0] : mergeGeometries(pieces);
  g.computeBoundingSphere();
  M[name] = {name,solid:[g],leaf:[],glass:[],joints:[]};
}
export async function loadBase() {
  await Promise.all([loadGlb(FILES),loadPainted(),own?.load()]);
  make('lamp-0',piece('lamp'));
  for (const k in sizes) {
    const s = sizes[k], shop = !k.startsWith('home');
    const parts = [piece('mill',s,0,0,0,shop?s*.94:s,s,shop)];
    if (shop) parts.push(piece('lamp',.68,-1.45,0,.7),piece('lamp',.68,1.45,0,.7));
    make(k+'-0',...parts);
  }
  for (let i=0;i<4;i++) {
    const s=palace[i], wings=[piece('mill',s)];
    if (!own && i) for (const side of [-1,1]) {
      wings.push(piece('mill',.51+.12*i,side*s*1.7,0,-.8,.56+.16*i,.78,true));
      if (i===3) wings.push(piece('lamp',1.45,side*2.17,0,.8));
    }
    if (!own) make('hall-'+i,...wings);
    const top=(STAGES[i].top||LEVEL.camp?.deck||41)/20, deck=(STAGES[i].deck+7)/20;
    const w=.74+.075*i;
    make('archer-tower-'+i,piece('basket',w,0,0,0,deck/3.2,w,i===1));
    make('gate-wall-'+i,piece('basket',w,0,0,-2.85,top/3.2,.77),
      piece('parapet',.63,0,0,-5.58,top/2.65,2.94),
      piece('parapet',.63,0,0,-8.51,top/2.65,2.94),piece('lamp',1,0,0,1.55));
    setDoor(i,{place:{x:0,z:-1.43,w:2.96,h:i?2.55:1.85}});
    make('town-wall-'+i,piece('parapet',1,0,0,0,.61+.13*i));
    if(i>1) make('town-wall-'+i+'b',piece('parapet',1,0,0,0,.61+.13*i),piece('lamp',1.34,0,0,.64));
  }
}
// Slots are owned by the core. Keep a single batch of turning wheels for the visible ones.
export function wheels(scene) {
  const group=many('sail',[],0,{max:12,wide:true}), mesh=group.children[0], slots=new Map(), d=new T.Object3D();
  scene.add(group);
  const pane=new T.ShaderMaterial({name:'Lantern windows',transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:shared.uNight},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float night;
      void main(){
        float r=dot(p,p);
        gl_FragColor=vec4(vec3(1.,.51,.115)*(.31+night*.39),exp(-r*22.)*(1.-smoothstep(.15,.25,r)));
      }`});
  const glows=new T.InstancedMesh(new T.PlaneGeometry(1,1),pane,36);
  scene.add(glows);glows.frustumCulled=false;
  function light(x,y,z,w,h) {
    d.position.set(x,y,z);d.rotation.set(0,0,0);d.scale.set(w,h,1);d.updateMatrix();glows.setMatrixAt(glows.count++,d.matrix);
  }
  let time;
  const hall=own?.create({scene,light});
  function spin(s,slot) {
    if(!slot.m.visible)return;
    if(hall&&slot.kind==='hall')return hall.turn(slot,time);
    const h=slot.m.scale.y,a=slot.m.position;
    if(slot.kind==='lamp'){
      light(a.x,2.29*h,a.z+.34,2,2.34*h);
      return;
    }
    const y=s*h*(slot.kind==='hall'||slot.kind.startsWith('home')?3.45:3.24);
    d.position.set(a.x,y,a.z+2.03*s);
    d.rotation.z=-time*.46+X(slot.x);d.scale.set(s,s*h,s);d.updateMatrix();
    mesh.setMatrixAt(mesh.count++,d.matrix);
    light(a.x,y,a.z+2.39*s,2.41*s,2.41*s*h);
    light(a.x,1.36*s*h,a.z+1.94*s,6.17*s,3.54*s*h);
  }
  return {
    dressed(slot,i) {
      if(slot.kind==='bench')slot.m.position.y=.23;
      const s=slot.kind==='hall'?palace[i]:sizes[slot.kind];
      if (s||slot.kind==='lamp') slots.set(slot,s);
      if (hall&&slot.kind==='hall') hall.dressed(slot,i);
    },
    turn(t) {
      time=t;mesh.count=glows.count=0;
      slots.forEach(spin);
      mesh.instanceMatrix.needsUpdate=glows.instanceMatrix.needsUpdate=true;
    }
  };
}
