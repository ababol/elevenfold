// Shared look for the pitch kit. Rules run in order, first match wins.
// [material name, tile in game-look, repeats per metre, slope, pigment]
import * as T from 'three';
import {load,probe} from './aaa-assets.js';
import {screenHDR} from './aaa-screen.js';

// Protect optically smooth and sculpted regions before testing substances.
// In particular, "spinel" must not pick up "pine" and "ice" must not match "cornice".
const smooth=/glass|(?:^|[^a-z])ice|icicle|icy|crystal|spinel|sapphire|opal|quartz|gemstone|citrine|zircon|diamond|cloud|mist|foam|water|porcelain/i;
const skip=/skin|(?<!sur)face|head|statue|sculpture|mask|cheek|forehead|nose|mouth|chin|jaw|earlobe|curls|moustache|mustache|whisker|eye|pupil|iris|sclera|lip|tooth|teeth|tongue|beard|hair|brow(?!n)|glow|spark|lightning|bolt|window|pane(?!l)|lamp|flame|wick|emiss|^ink|^line$|moonstone/i;
const leaf=name=>/leaf|leaves|foliage|fern|grass|blossom|petal|tuft|canopy/i.test(name) &&
  !/(gold|silver|gilt|copper|brass|bronze|metal)/i.test(name);
const surfaces=[
  [/bark|trunk|branch|root|cambium/i, 6,.42,1.10,.85],
  [/wood|\boak|^ash$|plank|timber|board|beam|larch|\bpine|cedar|walnut|teak|mahogany/i, 4,.7,.84,.83],
  [/cloth|linen|flax|silk|cape|cloak|robe|fabric|weave|banner|toga|sash|velvet|wool|drape|canvas|leather/i, 8,.9,.61,.58],
  [/gold|gilt|silver|electrum/i, 1,.7,.30,.39],
  [/brass|bronze|copper|iron(?!stone)|steel|metal|verdigris|forge|latten|wrought|patina/i, 1,.8,.54,.64],
  [/plaster|stucco|^lime$/i, 3,.4,.65,.59],
  [/tile|terracotta/i, 5,.7,.59,.65],
  [/paving|paver|cobble|flagstone/i, 11,.4,.86,.72],
  [/stone|marble|slate|ashlar|granite|travertine|basalt|labradorite|masonry|brick|concrete|alabaster/i, 2,.55,.72,.61],
  [/rock|cliff|boulder|crag/i, 7,.3,1.12,.89]
];
function surface(m){
  if(smooth.test(m.name)||/[a-z]Ice/.test(m.name)||skip.test(m.name)||leaf(m.name)||m.transmission>0)return;
  const model=models.get(m)||'';
  if(/marble/i.test(m.name) && (figureModel(m)||/statue|bust|head|face/i.test(model)))return;
  // The sculptors also use metal names for locks of hair on the three gods.
  if(/^(quicksilver|storm (silver|steel)|rain silver|silver)$/i.test(m.name) &&
      /zeus|head|-king$/i.test(model))return;
  if(m.emissiveIntensity>0 && m.emissive && (m.emissive.r+m.emissive.g+m.emissive.b)>0)return;
  return surfaces.find(([test])=>test.test(m.name));
}
const u=value=>({value});
const vec=a=>new T.Vector3(...a);
const models=new WeakMap();
const figureModel=m=>/monster|enemy|mob|boss|zeus|midge|-(king|ram)$/i.test(models.get(m)||'');

// Record the model identity only. Geometry and materials are shared between
// shots, and shot.aaa is not available until light().
export function dress(stage,mesh,name){
  for(const m of [].concat(mesh.material))models.set(m,name);
}
export function light(stage,shot){
  const old=stage.fineLook;
  if(old){
    old.post?.dispose();
    for(const restore of old.restore)restore();
  }
  const base=stage.L.aaa, chosen=shot.aaa??base;
  stage.fineLook=null;
  if(chosen===false)return;
  const opt={...base,...chosen};
  for(const k of ['air','curve','leaves','lamps','water'])opt[k]={...base?.[k],...chosen?.[k]};
  stage.fineLook={opt,restore:[],assets:load(stage)};
  stage.fineLook.air=airUniforms(stage);
}
export function airUniforms(stage){
  return stage.fineLook?.air??{fineAir:u(vec([0,18,0])),fineFog:u(new T.Color()),fineRoad:u(0)};
}

// A distance behind the road, in metres along the viewing axis. Applying this
// before fog means the reflection has exactly the same aerial perspective.
export const airGLSL=`
uniform vec3 fineAir, fineFog;
uniform float fineRoad;
vec3 fineAtmosphere(vec3 colour,float depth,float height){
  float d=depth-fineRoad-fineAir.x;
  float low=1.-smoothstep(1.,fineAir.y,height);
  float nearBand=smoothstep(4.2,7.5,d)*.0715;
  float mass=smoothstep(5.,54.,d)*(.22+.45*low);
  float amount=(nearBand+mass)*(1.-smoothstep(135.,420.,depth))*fineAir.z;
  return mix(colour,fineFog,clamp(amount,0.,.85));
}`;

// Keep the local axes through rotation, but measure distances in metres
// even for quantised GLBs, mirrored instances and non-uniform scales.
const axes=`
  mat3 fineBasis=mat3(modelViewMatrix);
  #ifdef USE_INSTANCING
    fineBasis*=mat3(instanceMatrix);
  #endif
  vec3 fineScale=max(vec3(.000001),vec3(length(fineBasis[0]),length(fineBasis[1]),length(fineBasis[2])));
  fineFrame=mat3(fineBasis[0]/fineScale.x,fineBasis[1]/fineScale.y,fineBasis[2]/fineScale.z);
  fineP=position*fineScale;
`;
const tri=`
varying mat3 fineFrame;
varying vec3 fineP;
uniform highp sampler2DArray fineTiles;
uniform vec4 fineTile;
vec3 fineSlope;
float fineLight;
void fineGrain(vec3 n){
  vec3 p=fineP*fineTile.y;
  vec3 w=n*n; w*=w; w/=max(.0001,w.x+w.y+w.z);
  float layer=fineTile.x;
  vec3 a=texture(fineTiles,vec3(p.z,-p.y,layer)).rgb*2.-1.;
  vec3 b=texture(fineTiles,vec3(p.x,-p.z,layer)).rgb*2.-1.;
  vec3 c=texture(fineTiles,vec3(p.x,-p.y,layer)).rgb*2.-1.;
  fineSlope=fineFrame*(vec3(0.,-a.y,a.x)*w.x+vec3(b.x,0.,-b.y)*w.y+vec3(c.x,-c.y,0.)*w.z);
  fineLight=dot(vec3(a.b,b.b,c.b),w)*fineTile.w;
}`;
const pools=`
uniform vec4 finePools[4];
uniform vec3 fineLamp;
uniform float fineReach;
float fineSpill(vec3 p){
  float f=0.;
  for(int i=0;i<4;i++){
    vec3 d=(p-finePools[i].xyz)*vec3(1.,.91,.82);
    f=max(f,finePools[i].w*exp2(-fineReach*dot(d,d)));
  }
  return f;
}`;
const foliage=`
uniform vec3 fineKey, fineSun, fineLeaf, fineShade;
void fineTransmit(inout vec3 colour,vec3 base,vec3 n,vec3 V){
  vec3 light=mat3(viewMatrix)*fineKey;
  float back=max(0.,-dot(V,light));
  float crown=smoothstep(-.64,.86,(n*mat3(viewMatrix)).y);
  float thin=(.18+.75*back)*(.4+.6*abs(dot(n,light)));
  colour+=base*fineLeaf*fineSun*thin;
  colour*=mix(fineShade,vec3(1.12,1.13,1.035),crown);
}`;

function patch(m,shared,assets,actor,restore){
  const before=m.onBeforeCompile, key=m.customProgramCacheKey, id=key.call(m);
  const leaves=leaf(m.name)&&!skip.test(m.name)&&!smooth.test(m.name);
  const tile=!actor && surface(m);
  const figure=actor||figureModel(m);
  const spill=shared.finePools && !/glow|lamp|window|pane(?!l)|wick|cloud|water|^line$/i.test(m.name);
  // The HDR target has a spare alpha channel on opaque fragments. Distinguish
  // pigment from emission without inferring temperature from a red pixel.
  const lamp=/window|pane(?!l)|lamp|lantern|wick|pilot|hearth|torch|iris|amber|glow[ _-]+(sun|ambrosia|core)/i.test(m.name);
  const tag=!m.transparent && !m.premultipliedAlpha && !m.transmission;
  const code=[id,lamp,tag,'fine',!!tile,leaves,figure,!!spill,actor].join('/');
  m.customProgramCacheKey=()=>code;
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r);
    Object.assign(s.uniforms,shared);
    if(tile){
      const [,index,scale,slope,pigment]=tile;
      s.uniforms.fineTiles=u(index===11||index===7?assets.detail:assets.finish);
      s.uniforms.fineTile=u(new T.Vector4(index,scale,slope,pigment));
      s.vertexShader='varying mat3 fineFrame; varying vec3 fineP;\n'+s.vertexShader
        .replace('#include <project_vertex>',axes+'\n#include <project_vertex>');
      s.fragmentShader=tri+'\n'+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          #ifdef FLAT_SHADED
            fineGrain(normalize(cross(dFdx(fineP),dFdy(fineP))));
          #else
            fineGrain(normalize(vNormal)*fineFrame);
          #endif
          diffuseColor.rgb*=1.+fineLight;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor-.35*fineLight,.05,1.);`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          normal=normalize(normal-(fineSlope-normal*dot(normal,fineSlope))*fineTile.z*1.15);`);
    }
    s.fragmentShader=airGLSL+(leaves?foliage:'')+(spill?pools:'')+'uniform float fineFigures;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`{
        vec3 fineWorld=cameraPosition-vViewPosition*mat3(viewMatrix);
        ${leaves?`#ifdef STANDARD
          outgoingLight-=.84*totalSpecular;
          #endif
          fineTransmit(outgoingLight,diffuseColor.rgb,normal,normalize(vViewPosition));`:''}
        ${spill?`outgoingLight+=fineLamp*fineSpill(fineWorld)*(.24+diffuseColor.rgb)*${leaves?'.23':actor?'.32':'1.'};`:''}
        ${figure?'outgoingLight*=fineFigures;':''}
        outgoingLight=fineAtmosphere(outgoingLight,vViewPosition.z,fineWorld.y);
      }
      #include <opaque_fragment>
      ${tag?`#ifdef OPAQUE
        float fineE=max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b));
        gl_FragColor.a=smoothstep(.04,.65,fineE);
        ${lamp?'if(totalEmissiveRadiance.r>1.3*totalEmissiveRadiance.b)gl_FragColor.a*=-1.;':''}
      #endif`:''}`);
  };
  m.needsUpdate=true;
  // Drop cached shader uniforms before another shot reuses this GLB.
  restore.push(()=>{m.onBeforeCompile=before;m.customProgramCacheKey=key;m.dispose();m.needsUpdate=true;});
}

// Split merged lantern meshes into local sources. The four most visible
// sources share one cheap falloff calculation on solids, no shadow passes.
function sources(stage,opt){
  const lights=[];
  const point=new T.Vector3();
  for(const p of opt.pools||[])lights.push({p:typeof p==='number'?vec([p,1.35,-1]):vec(p),weight:1,explicit:true});
  stage.scene.traverseVisible(o=>{
    if(o.isPointLight){
      if(o.color.r>1.25*o.color.g && o.color.r>2*o.color.b && o.intensity>0)
        lights.push({p:o.getWorldPosition(new T.Vector3()),weight:Math.min(.45,o.intensity*.05)});
      return;
    }
    const m=o.material;
    if(!o.isMesh||!m?.emissive||m.userData.aaa===false||figureModel(m)||!/window|pane(?!l)|lamp|lantern|wick|pilot|hearth|torch/i.test(m.name))return;
    const c=m.emissive;
    if(c.r*m.emissiveIntensity<.08||c.r<c.b*1.2)return;
    const groups=[],pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i+=Math.max(1,Math.floor(pos.count/600))){
      point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      const group=groups.find(g=>g.p.distanceToSquared(point)<1.9);
      if(group)group.p.lerp(point,1/++group.n);
      else groups.push({p:point.clone(),n:1,weight:Math.min(1,c.r*m.emissiveIntensity*.48)});
    }
    lights.push(...groups);
  });
  const result=[];
  for(const l of lights){
    point.copy(l.p).project(stage.cam);
    l.score=l.explicit?1e6:l.weight/(1+Math.max(0,Math.abs(point.x)-.85)*8+Math.abs(point.y)*.5+l.p.distanceTo(stage.cam)*.045);
  }
  for(const l of lights.sort((a,b)=>b.score-a.score)){
    if(result.some(q=>l.p.distanceToSquared(q.p)<.8))continue;
    result.push(l);
    if(result.length===4)break;
  }
  if(!result.length||opt.pool===0)return;
  return u(Array.from({length:4},(_,i)=>result[i]?new T.Vector4(...result[i].p.toArray(),result[i].weight):new T.Vector4(0,0,0,0)));
}

function water(o,opt,w,restore){
  const m=o.material, a=m.uniforms;
  // The planar image is already lit in linear space. Grade it just once.
  // Reserve partial core strength for the reflection. The canal is opaque.
  const rt=a.img.value.renderTarget;
  if(rt && rt.width>w)rt.setSize(w,Math.round(w*9/16));
  if(rt)restore.push(()=>rt.dispose());
  const mult=v=>v.map(n=>Number(n).toFixed(5)).join(',');
  m.fragmentShader=m.fragmentShader
    .replace('g *= rough',`g *= ${(opt.ripple??.74).toFixed(5)} * rough`)
    .replace('vec3 col = mix(body, im, m);',`im *= vec3(${mult(opt.mirror??[.91,.94,.98])});
      vec3 col = mix(body, im, m);`)
    .replace('gl_FragColor = vec4(col, 1.);',`gl_FragColor=vec4(col*vec3(${mult(opt.tint??[1,1,1])})*${(opt.brightness??.96).toFixed(5)},.46);`);
  m.needsUpdate=true;
}
export async function ready(stage,shot){
  const state=stage.fineLook;
  if(!state)return;
  const {opt,restore}=state,{air,lamps,leaves}=opt,{L,scene}=stage;
  const assets=await state.assets;
  // Prepare the sky probe without replacing the kit's light until we have
  // sampled it from the actual shot camera, after the first animation tick.
  const next={L,r:stage.r,scene:{}};
  await probe(next,opt,assets);
  scene.updateMatrixWorld(true);
  const fog=air.colour?new T.Color(air.colour):new T.Color(L.fog.color).lerp(new T.Color(L.fill.sky),.48).multiplyScalar(.53);
  state.air.fineAir.value.set(air.start??0,air.height??18,(air.strength??.65)*(1-.74*(shot.night??0)));
  state.air.fineFog.value.copy(fog);
  const shared=state.shared={
    ...state.air, fineFigures:u(opt.figures??1.045),
    fineKey:u(vec(L.sun.dir).normalize()),fineSun:u(new T.Color()),
    fineLeaf:u(vec(leaves.light??[.95,1.08,.38]).multiplyScalar(leaves.through??.56)),
    fineShade:u(vec(leaves.shade??[.6,.71,.88])),
    fineLamp:u(vec(lamps.colour??[1,.54,.2]).multiplyScalar(.49*(lamps.pool??1))),
    fineReach:u(.55/(lamps.reach??1)**2)
  };
  const emitters=sources(stage,lamps);
  if(emitters)shared.finePools=emitters;
  function activate(){
    if(next.env){
      stage.env?.dispose();
      stage.env=next.env;
      scene.environment=next.env.texture;
    }
    scene.environmentIntensity=next.scene.environmentIntensity;
    const actors=new Set(),seen=new Set();
    for(const {a} of stage.actors)a.root.traverse(o=>actors.add(o));
    scene.traverse(o=>{
      if(!o.isMesh)return;
      if(o.userData.liquid && o.material.uniforms?.img)return water(o,opt.water,stage.canvas.width,restore);
      for(const m of [].concat(o.material)){
        if(seen.has(m)||!(m.isMeshStandardMaterial||m.isMeshToonMaterial)||m.userData.aaa===false)continue;
        seen.add(m);
        patch(m,shared,assets,actors.has(o),restore);
      }
    });
  }
  state.post=screenHDR(stage,opt,shared.fineRoad,activate);
}
export function render(stage,t){
  const state=stage.fineLook;
  if(!state)return stage.comp.render();
  const {shared,post}=state,{sun,cam}=stage;
  shared.fineSun.value.copy(sun.color).multiplyScalar(sun.intensity*.32);
  shared.fineKey.value.copy(sun.position).sub(sun.target.position).normalize();
  shared.fineRoad.value=Math.abs(cam.position.z*cam.matrixWorld.elements[10]);
  post.render();
}
