// What the land of the Sleeping Hills adds to every picture: light and air of the hours, the dew canal, what stands on the buildings. view/level.js joins it with Zeus.
import {PHONE} from './mat.js';
import {arches} from './land-light.js';
import {lerp, smooth, X} from './kit.js';
import {loadBase,wheels} from './base.js';
import {loadStars} from './world.js';
import {update} from './hills.js';
import {makeSky as sharedSky,SKY_GLSL} from './sky.js';
export {BUILT} from './base.js';
export {ledge} from './world.js';
export const PERCH=[-2.85,-2.85], DARK=L=>.03+.5*L;
import {KEYS, MIST, OPEN} from './areas.js';
export {openTitle} from './hill-title.js';
export const SKY_FACE='pale*(1.-smoothstep(-.001,0.,r-mix(.027,.034,night)))'; // where the disc of sun or moon covers the sky
export const INSIDE = true, RIFT_LIGHT = '#8fb4ff', APART = 0.55;
export const first = () => Promise.all([loadBase(),loadStars()]), later = async () => [];
let thick = {grove: 0, lap: 0}; export const mood = (m, x) => { m.grove *= smooth(X(edge(1)) - 2, X(edge(1)) + 9, x); thick = m; }; // the town keeps the trees away
const CANAL = {deep: ['#3454ac', '#2f2272', '#3650ac'], sky: ['#ffffff', '#ffc4d8', '#f2f0ff'], tint: ['#66b4ff', '#ff9f8e', '#5a96ff']}; // the river of starlight by day, dusk and night: its bed, a wash over the painted stream, the light of ripples
// Follow the clock through dawn without the shared sunrise tint or the boss's held dusk.
function landLight(L){
  if(clock.part!=='day'||clock.turn!=null)return L;
  return awake()||gate?0:clock.light;
}
export function createLand(options) {
  const {scene,W,focus,mixed,sky3}=options;
  const pool=Array.from({length:8},()=>({x:0,y:0,z:0,colour:0,strength:0})),lights=[];
  let lastTime=0;
  const tiers=['high','medium','medium','medium'];
  function fog(i) {
    let v=OPEN[i];
    for(const k of KEYS)v=lerp(v,MIST[k][i],thick[k]);
    return v;
  }
  const rifts=arches(scene,W.cloud);
  const townWheels=wheels(scene);
  W.mirror = (r, c) => W.canal.mesh.visible && W.canal.mirror(r, scene, c);
  return {
    rifts,
    // Keep moving mill sails and falls in front of the phone's cached mist.
    behind(){return focus.x>128&&focus.x<240?20:0;},
    dressed:townWheels.dressed,
    set(){
      if(options.fresh){
        W.clearFalls();
        // Camera movement consumes snap before the sky update. Refresh the light and cached strips together.
        if(window.views)window.views.fresh=true;
      }
      // A gap longer than a backdrop refresh invalidates the phone's parallax prediction.
      if(options.fresh||(options.screen.backdrop?.on&&now-lastTime>.25))options.screen.fresh=true;
      lastTime=now;
      update();W.flowers.pass();
    },
    end(dt,t){townWheels.turn(t);W.spin(t);},
    sky(n,L){
      // At dawn the disc must set with the moon. The sky itself keeps its longer red afterglow.
      if(clock.part==='day'&&clock.turn==null)sky3.u.red.value*=smooth(.5,.74,n.night);
      if(!sky3.title)L=landLight(L);
      W.cloud.uniforms.dusk.value=Math.min(1,L)*(1-n.night);
      scene.fog.near=fog(0);scene.fog.far=fog(1);
      // Tighter ripples keep the bright window reflections together at night.
      W.canal.uniforms.style.value.z=.5-.19*n.night;
      for(const k in CANAL)mixed(W.canal.uniforms[k].value,CANAL[k],L);
    },
    lamps(all) {
      lights.length=0;
      for(let i=0;i<Math.min(all.length,8);i++){
        const l=all[i],q=pool[i];
        q.x=l[0];q.y=l[1];q.z=l[2];q.colour=l[3];q.strength=l[4]*.44;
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
    const path=o.path;
    if(!sky.title)o.dusk=Math.min(1,landLight(o.dusk));
    const n=base(o);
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
      c*=.974+.052*v;
      c+=cloud*.26*smoothstep(.51,.81,silk)*smoothstep(.005,.15,h);
      c+=sunC*(.21*exp(-25.*r)+.045*exp(-8.*r))*(1.-.72*night);
      if(night>.01){
        vec2 g=p*145.;float s=h2(floor(g));
        c+=night*step(.995,s)*vec3(.8,.87,1.3)*(1.-smoothstep(.025,.25,length(fract(g)-.5)));
      }
      return c;
    }`);
  return sky;
}
