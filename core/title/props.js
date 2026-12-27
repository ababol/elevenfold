import {FINE,shared} from '../view/mat.js';
// The things Sella holds by the river and the fire, made by Astra: ./props/NAME.glb (metres; grip at 0, tip along +y), with the same thin line and light as the people.
//   const p = await props(T);  p.rod, p.float, p.fish (hook anchor for p.meal), p.stick, p.banjo, p.axe, p.log, p.half, p.meal (the same fish lying along the stick, +y): put them in the scene;  p.cook(0..1): how brown the meal is;  p.eaten(0..3): whole, half, bitten flank, bones;  p.lit(camera, renderer, at, light): before each picture
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {Look} from '../view/ink.js';
const NAMES = ['rod', 'float', 'stick', 'banjo', 'fish-raw', 'fish-bitten', 'fish-bones', 'fish-cooked', 'axe', 'log', 'log-half'];
export async function props(T) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), looks = [], list = await Promise.all(NAMES.map(n => loader.loadAsync(new URL(`./props/${n}.glb`, import.meta.url).href)));
  const make = ({scene, parser}) => {
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material, line = m.name === 'line'; Object.assign(m, {side: T.DoubleSide, shadowSide: T.BackSide, envMapIntensity: .8}); o.castShadow = !line; o.receiveShadow = true; o.frustumCulled = false; o.userData.ink = line ? {hull: false, tone: .3} : {tone: 1, back: .002}; });
    const own = {line: .36, tone: .44, rim: .9, soft: .19, fill: .14, near: .35, colour: '#32212b', ...parser.json.extras?.look}, look = new Look(scene, {level: own}); look.U.uInk.value.set(own.colour); for (const [ink] of look.hulls) { ink.material.color.set(own.colour); ink.layers.set(1); } looks.push(look);
    const item=NAMES[list.findIndex(g=>g.scene===scene)];
    if (FINE && (item==='banjo'||item.startsWith('log'))) {
      // Work in the model's rest frame so the grain follows her hands.
      const materials=new Set();
      scene.traverse(o=>{ if(o.material?.isMeshStandardMaterial && o.material.name!=='line')materials.add(o.material); });
      for(const m of materials){
        const before=m.onBeforeCompile, key=m.customProgramCacheKey();
        m.customProgramCacheKey=()=>key+'-river-'+item+m.name;
        m.onBeforeCompile=(s,r)=>{
          before.call(m,s,r);
          s.uniforms.fabric=shared.uFinish;
          s.vertexShader='varying vec3 dress;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndress=position;');
          s.fragmentShader='uniform highp sampler2DArray fabric;varying vec3 dress;\n'+s.fragmentShader;
          const finish=item==='banjo' ? `
            float drum=1.-smoothstep(.096,.108,length(dress.xy));
            outgoingLight*=mix(vec3(1.,.91,.73),vec3(.75,.68,.59),drum);
            outgoingLight+=vec3(.43,.58,.86)*(1.-drum)*pow(max(0.,dot(normal,normalize(vec3(-.6,.4,1.)))),12.);
          ` : `
            float cut=1.-smoothstep(.002,.008,min(dress.y,.28-dress.y));
            float ring=length(dress.xz+vec2(.007,-.009));
            float grain=sin(ring*243.+sin(97.*dress.z)*.36);
            vec4 bark=texture(fabric,vec3((dress.xy+dress.zy*vec2(.64,0.))*vec2(4.,1.4),6.));
            outgoingLight*=mix(vec3(.84,.72,.68)*(1.+1.48*(bark.b-.5)),vec3(1.05,.93,.73)*(.87+.25*grain),cut);
          `;
          s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
        };
      }
    }
    return scene;
  };
  const [rod,float,stick,banjo,...meals] = list.slice(0,7).map(make), [axe,log,half] = list.slice(8).map(make);
  // The roast has the same positions and vertex order as the raw carp.
  // Match by material. All four models store RGBA, but bitten skin and
  // bones use normalized Uint16 instead of floats. Never overwrite alpha.
  const roast = new Map(), skin = [], bones = [];
  function golden(attr,cut) {
    for(let i=0;i<attr.count;i++){
      const red=attr.getX(i), green=attr.getY(i), blue=attr.getZ(i);
      // Preserve the ivory cut surfaces and ribs. Bake the same glaze
      // over the grill marks, belly and fins on every portion.
      if(cut && green>.74*red && blue>.54*red) continue;
      attr.setXYZ(i,Math.min(1,red*1.65+.04),green*.85,blue*.32);
    }
    attr.needsUpdate=true;
  }
  list[7].scene.traverse(o=>{
    if(!o.isMesh) return;
    const attr=o.geometry.attributes.color;
    golden(attr,false);
    roast.set(o.material.name,attr);
  });
  meals.forEach((g,n)=>g.traverse(o=>{
    if(!o.isMesh || o.userData.noInk) return;
    const now=o.geometry.attributes.color;
    if(!n) skin.push({now,raw:now.clone(),brown:roast.get(o.material.name)});
    else golden(now,true);
    if(n===2) bones.push({now,clean:now.clone()});
  }));
  function char(k){
    for(const {now,clean} of bones){
      for(let i=0;i<now.count;i++) now.setXYZ(i,clean.getX(i)*(1-.96*k),
        clean.getY(i)*(1-.98*k),clean.getZ(i)*(1-.99*k));
      now.needsUpdate=true;
    }
  }
  let done = 0;
  // The raw variant has the same tail rig as the pond fish and the exact
  // vertex order of the roast. Keep it from hook to first bite.
  const fish = new T.Group(), meal = new T.Group();
  for (const o of meals) { o.rotation.z = -Math.PI/2; meal.add(o); }
  const tail = meals[0].getObjectByName('tail');
  // The second bite takes a scallop from the remaining flank. Keep
  // the head and tail in register with the intact and bones meshes.
  const flank=[];
  meals[1].traverse(o=>{
    if (!o.isMesh || o.userData.noInk) return;
    const pos=o.geometry.attributes.position;
    flank.push({pos,rest:pos.array.slice()});
  });
  let portion = -1, bites=0;
  return {rod,float,fish,stick,banjo,meal,axe,log,half,tail,
    char,
    cook(k) {
      if(k===done) return;
      done=k;
      for(const {now,raw,brown} of skin){
        for(let i=0;i<now.count;i++) now.setXYZ(i,
          raw.getX(i)*(1-k)+brown.getX(i)*k,
          raw.getY(i)*(1-k)+brown.getY(i)*k,
          raw.getZ(i)*(1-k)+brown.getZ(i)*k);
        now.needsUpdate=true;
      }
    },
    get portion() { return portion; }, get bites(){ return bites; },
    eaten(n) {
      if(n===3) char(0);
      bites=n; portion=n===3?2:n?1:0;
      if (n===1 || n===2) for (const {pos,rest} of flank) {
        for (let i=0;i<pos.count;i++) {
          const k=n===2 ? 1-T.MathUtils.smoothstep(Math.abs(pos.getX(i)-.006),.008,.044) : 0;
          const y=rest[3*i+1];
          pos.setY(i,y-k*.74*Math.max(0,y+.024));
        }
        pos.needsUpdate=true;
      }
      meals.forEach((o,i)=>{o.visible=i===portion;});
    },
    lit(camera, renderer, at, light) { for (const l of looks) l.update(camera, renderer, .4, at, light); },
    dispose() { for (const g of list) g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.skeleton?.dispose(); } }); }};
}
