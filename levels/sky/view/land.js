// What the land of the Sleeping Hills adds to every picture: light and air of the hours, the dew canal, what stands on the buildings. view/level.js joins it with Zeus.
import {PHONE} from './mat.js';
import {tracks} from './land-life.js';
import {arches} from './land-light.js';
import {lerp, smooth, X} from './kit.js';
import {loadBase,wheels} from './base.js';
import {update,breath} from './hills.js';
import {makeSky as sharedSky,SKY_GLSL} from './sky.js';
export {BUILT} from './base.js';
export {ledge} from './world.js';
export const PERCH=[-2.85,-2.85], DARK=L=>.14+.43*L;
import {KEYS, MIST, OPEN} from './areas.js';
export {openTitle} from './hill-title.js';
export const INSIDE = true, RIFT_LIGHT = '#8fb4ff', APART = 0.55;
export const first = loadBase, later = async () => [];
let thick = {grove: 0, lap: 0}; export const mood = (m, x) => { m.grove *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); thick = m; }; // the town keeps the trees away
const CANAL = {deep: ['#97c5ce', '#7a7398', '#1d2f58'], sky: ['#bfe0ea', '#f0bfae', '#4a639c'], tint: ['#e4f4f8', '#ffdcc4', '#a4b8e8']}; // the dew by day, dusk and night
export function createLand(options) {
  const {scene,W,focus,mixed,halo,sky3,camera}=options, prints=tracks(W);
  const pool=Array.from({length:9},()=>({x:0,y:0,z:0,colour:0,strength:0})),lights=[];
  const tiers=['high','medium','medium','medium'];
  function fog(i) {
    let v=OPEN[i];
    for(const k of KEYS)v=lerp(v,MIST[k][i],thick[k]);
    return v;
  }
  const rifts=arches(scene,W.cloud);
  const townWheels=wheels(scene), lift=breath(scene,W,halo);
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  return {
    rifts,
    dressed:townWheels.dressed,
    set(dt){
      if(options.fresh)W.clearFalls();
      update();W.flowers.pass();prints(dt,options.fresh);
    },
    end(dt,t){lift(t);townWheels.turn(t);W.spin(t);},
    sky(n, L) { W.cloud.uniforms.dusk.value=Math.min(1,L)*(1-n.night); scene.fog.near = fog(0); scene.fog.far = fog(1); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); },
    lamps(all) {
      // The glitter path follows the visible disc across the dew.
      const sun=sky3.now, eye=camera.position, stripe=pool[0];
      stripe.x=eye.x+sun.dir.x*(eye.z-5.7)/Math.max(.5,-sun.dir.z);
      stripe.y=-.31;stripe.z=5.7;stripe.colour=sun.sun;
      stripe.strength=(1-.57*sun.night)*smooth(.015,.092,sun.dir.y);
      lights.length=1;lights[0]=stripe;
      for(let i=0;i<Math.min(all.length,8);i++){
        const l=all[i],q=pool[i+1];
        q.x=l[0];q.y=l[1];q.z=l[2];q.colour=l[3];q.strength=l[4]*.9;
        lights.push(q);
      }
      W.canal.glow(lights);
    },
    water(dt) { W.wet(dt, focus.x); },
    sharp(level) { W.canal.setQuality(tiers[level]); },
  };
}
// Keep the shared light probe and red moon. A lower, shallower arc stays in the side camera.
export function makeSky(renderer,shared) {
  const sky=sharedSky(renderer,shared),mat=sky.mesh.material,base=sky.hour;
  if(!PHONE)mat.defines.CLEAR_SUN=1;
  sky.hour=o=>{
    const n=base(o),path=o.path;
    if(path&&path.high==null) {
      let k=n.night<.5?path.sun:path.moon;
      if(!sky.title&&!awake()&&!gate&&clock.turn==null) {
        if(n.night<.5) k=path.sun=Math.min(1,(clock.part==='day'?clock.t:clock.part==='dusk'?TUNE.day+clock.t:TUNE.day+TUNE.dusk)/(TUNE.day+TUNE.dusk));
        else if(clock.part==='night') k=path.moon=.075+.85*Math.min(1,clock.t/TUNE.nightMax);
      }
      const up=Math.sin(Math.PI*k),side=Math.cos(Math.PI*k);
      const h=.124+.037*up-.37*(1-Math.abs(2*n.night-1))**2;
      n.dir.set(Math.tan(side*path.wide*.9),Math.tan(h),-1).normalize();
      n.light.set(side*.76,.49+.3*up,.48).normalize();
    }
    return n;
  };
  mat.fragmentShader=mat.fragmentShader.replace(SKY_GLSL,SKY_GLSL.slice(0,SKY_GLSL.indexOf('vec3 skyAt'))+`
    vec3 skyAt(vec3 q,float detail){
      vec2 p=vec2(atan(q.x,-q.z),q.y);
      float v=fb(p*vec2(9.,42.)-t*.023);
      float h=q.y+.022*(v-.5)+.011*sin(8.*q.x);
      float r=distance(q,sunD);
      vec3 c=mix(low,mid,smoothstep(-.012,.163,h));
      c=mix(c,top,smoothstep(.115,.275,h));
      float silk=fb(p*vec2(5.,44.)+vec2(.31*v,.94*v)-t*.013);
      c*=.81+.34*v;
      c+=cloud*.38*smoothstep(.46,.79,silk)*smoothstep(.005,.15,h);
      c+=sunC*(.42*exp(-9.*r)+.32*smoothstep(.57,.83,v)*exp(-4.*r))*(1.-.72*night);
      if(night>.01){
        vec2 g=p*145.;float s=h2(floor(g));
        c+=night*step(.987,s)*vec3(.8,.87,1.3)*(1.-smoothstep(.025,.25,length(fract(g)-.5)));
      }
      return c;
    }`);
  return sky;
}
