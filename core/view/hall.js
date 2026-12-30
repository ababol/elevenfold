// The music hall at the start of the road (rules/hall.js): The Shell, modelled and moved by Astra 6.3 (gpt-6.3-astra, high), picked by Arnaud on 2026-12-27 out of three. Seven petals of ivory and glass over three terraces with a place for each of the Twelve. The petals open when somebody comes near while the band plays; a small flame burns in the cup before everyone who is there.
// Its places, movement and light below are Astra's as they came, in metres from the middle of the hall. createHall() at the end puts them into the game.
import * as T from 'three';
import {load, figure, have} from './models.js';
import {ownLamp} from './own-lamps.js';

// Floor height and the two parabolic sweeps of the terrace nose.
const TIERS = [
  [5.96, 0.43, -2.31, -0.012, 0.15],
  [5.42, 1.58, -4.23, 0.017, 0.56],
  [5.08, 2.85, -5.75, 0.026, 0.66]
]

const SEATS = [
  [-1.62, 0.43, -3.27], [1.09, 1.58, -5.15],
  [-3.32, 1.64, -4.63], [1.61, 0.43, -3.28],
  [-3.53, 0.43, -3.27], [3.62, 0.43, -3.29],
  [3.5, 1.64, -4.64], [-2.86, 2.95, -6.1],
  [2.91, 2.95, -6.39], [-1.59, 1.58, -4.8],
  [-0.34, 2.85, -6.46], [0, 0.43, -3.43]
].map(([x,y,z]) => ({x,y,z,turn: -x*.026}))

// Wick positions are tied to the front of the curved ivory lips.
const WICKS = [-2.55,2.1,-4.54,2.56,-4.87,4.87,4.56,-4.09,4.05,-2.28,-1.42,0]
const CUPS = SEATS.map(({y},i) => {
  const x = WICKS[i], [w,h,z,b,r] = TIERS[y<1 ? 0 : y<2 ? 1 : 2]
  return [x,h-(y<1 ? .09 : .14)+r*(x/w)**2,z+b*x*x-.115]
})

// Closing draws the outer ribs inward and nests the upper cups toward the back.
const petals = [
  // turn, vertical compression, depth compression, delay
  [-.048,.134,.016,0],[-.114,.286,.28,.05],[-.077,.335,.29,.1],
  [.021,.367,.31,.15],[.097,.378,.31,.2],[.141,.378,.27,.25],[.114,.158,.024,.31]
]
function pose(J,s,rest) {
  const full = Math.sqrt(s.n/12)
  for(let i=0;i<petals.length;i++){
    const bone=J['petal'+i]
    const [turn,drop,depth,delay]=petals[i]
    const t=Math.max(0,Math.min(1,(s.near-delay)/.69))
    const swell=s.still ? 0 : .021*(1-Math.cos(s.b*Math.PI/4-delay*3))
    const folded=1-full*(.16+t*t*(3-2*t)*(.84-swell))
    bone.rotation.z=turn*folded
    bone.scale.set(1,1-drop*folded,1-depth*folded)
  }
}
const LAMP = [0, 3.5, -2.55], LAMP_POWER = 38 // the one real lamp of the hall: its place in metres, how strong

function makeLight(T, SEATS) {
  const group = new T.Group()
  const transform = new T.Object3D()
  function instances(geometry,material,order) {
    const mesh = new T.InstancedMesh(geometry,material,12)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }
  const flameGeometry = new T.SphereGeometry(1,8,7)
  const v = flameGeometry.attributes.position
  for (let i=0; i<v.count; i++) {
    const y = v.getY(i), r = .86-.45*y
    v.setXYZ(i, r*v.getX(i)+.15*y*y, y+1, r*v.getZ(i))
  }
  const flame = instances(flameGeometry,new T.MeshBasicMaterial({
    transparent:true, depthWrite:false, toneMapped:false, color:0xffeb9a
  }),4)
  // Soft falloff in the plane of the stone and in the air around each wick.
  function radiance(order) {
    const quad = new T.PlaneGeometry(2,2)
    const power = new T.InstancedBufferAttribute(new Float32Array(12),1)
    quad.setAttribute('power',power)
    const mat = new T.ShaderMaterial({
      depthWrite:false, transparent:true, blending:T.AdditiveBlending, toneMapped:false,
      vertexShader:`
        attribute float power;
        varying float gain;
        varying vec2 offset;
        void main(){
          offset=position.xy;
          gain=power;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 offset;
        varying float gain;
        void main(){
          float t=length(offset);
          float a=pow(max(0.,1.-t),2.6);
          gl_FragColor=vec4(1.,.60+.18*a,.115,gain*a);
        }`
    })
    return {mesh:instances(quad,mat,order),power}
  }
  const pool = radiance(1), air = radiance(2), bounce = radiance(3)
  function put(mesh,i,x,y,z,w,h,d,angle=0) {
    transform.position.set(x,y,z)
    transform.scale.set(w,h,d)
    transform.rotation.x=angle
    transform.updateMatrix()
    mesh.setMatrixAt(i,transform.matrix)
  }
  for (let i=0; i<12; i++) {
    const [x,y,z] = CUPS[i]
    put(air.mesh,i,x,y+.237,z+.05,.56,.63,1)
    put(pool.mesh,i,x,y+.014,z,.95,.79,1,-Math.PI/2)
    const p = SEATS[i]
    put(bounce.mesh,i,p.x,p.y+.5,p.y<1 ? -4.01 : p.y<2 ? -5.46 : -7.08,1.53,1.48,1)
  }
  return {group, update(s) {
    const warmth = (.44+.56*s.near)*s.night
    for (let i=0; i<12; i++) {
      const cup=CUPS[i], a=s.here[i]
      const r=a*.095
      put(flame,i,cup[0],cup[1]+.144,cup[2],r,r*1.41,r)
      air.power.setX(i,a*(.33+.79*warmth))
      pool.power.setX(i,a*(.12+.61*warmth))
      bounce.power.setX(i,a*warmth*.21)
    }
    flame.instanceMatrix.needsUpdate=true
    pool.power.needsUpdate=air.power.needsUpdate=bounce.power.needsUpdate=true
  }}
}

const S = 0.05, BEAT = 1.5; // metres in a pixel of the rules; beats a second, as in the band's song (90 a minute)
export const loadHall = () => load(['music-hall']);
// at, players: for a hall that is no part of the road (the opening of the ground floor, levels/01/opening/opening.js): its middle in metres and who stands in it
export function createHall({scene, still, at = HALL.at * S, players = hallPlayers()}) {
  const root = new T.Group(), here = Array.from({length: 12}, (_, i) => +players.includes(i + 1)), state = {t: 0, b: 0, n: players.length, here, near: 0, night: 0, still}, rest = {}, light = makeLight(T, SEATS), lamp = ownLamp('#ffc07a', 17); let shell = null;
  root.position.x = at; lamp.layers.enable(1); lamp.position.set(...LAMP); root.add(light.group, lamp); root.visible = false; scene.add(root);
  return {
    root, at,
    /** everything of it, for what is prepared before it is first seen */
    first() { if (!shell && have('music-hall')) { shell = figure('music-hall'); for (const j of shell.joints) rest[j.name] = {at: j.at}; root.add(shell.root); } return root; },
    /** where the feet of musician n are, in metres, and how far they turn */
    seat(n) { const s = SEATS[n - 1]; return {x: root.position.x + s.x, y: s.y, z: s.z, turn: s.turn}; },
    /** how far the petals are open, 0 to 1: follows hallNear() in about two seconds */
    get near() { return state.near; },
    /** show: near enough to be in the picture. dark: how strongly lamps light the road now, 0 to 1. lod: 0 fine, 1 coarser. beat: the beat the band is at, if somebody knows it. open: how far the petals are open, if somebody else says so; here: how bright each flame is */
    update(dt, now, {show, dark, lod, snap, beat = now * BEAT, open: wide, here: lit}) {
      state.here = lit || here; state.n = state.here.reduce((a, b) => a + b, 0);
      const goal = wide ?? hallNear(); state.near = snap || wide !== undefined ? goal : state.near + (goal - state.near) * (1 - Math.exp(-dt * 1.7)); if (show) this.first(); root.visible = show && !!shell; if (!root.visible) { lamp.intensity = 0; return; }
      state.t = now; state.b = beat; state.night = dark; const open = state.near;
      for (const j of shell.joints) { const J = shell.J[j.name]; J.position.fromArray(j.at); J.rotation.set(0, 0, 0); J.scale.setScalar(1); }
      pose(shell.J, state, rest); shell.lod(lod); light.update(state); lamp.intensity = dark * open * LAMP_POWER;
    },
  };
}
