// The Loose Thread. Local -X is the nose. All dimensions in metres.
// Build one rigid skin per figure, including the small independently moving pieces.
import * as T from 'three';
import {Build, ball, skeleton} from './kit.js';
import {figure, M} from './models.js';
import {flat} from './flat.js';

const {sin, cos, PI} = Math, tau = 2 * PI;
const cream = '#fff4cc', white = '#fffefa', gold = '#ffbf42', lemon = '#fff194';
const plum = '#330c36', wine = '#80103c', silk = '#c51645', rose = '#ff7664';
const sides = [-1, 1];
function workshop(list) {
  const joints = skeleton(list), b = new Build(joints);
  b.flat = true;
  function bead(j, c, x, y, z, w, h, d, rz = 0, n = 8) {
    b.add(ball(n, 6), c, x, y, z, [w, h, d], {j, rz});
  }
  function cord(j, c, r, points, steps = points.length, closed = false, facets = 6) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed);
    b.add(new T.TubeGeometry(path, steps, r, facets, closed), c, 0, 0, 0, 1, {j});
  }
  // Fold a pointed feather along its spine. Two faces catch different light.
  function quill(j, c, a, end, width, depth = width * .45, other = c) {
    const [x,y,z] = a, dx = end[0]-x, dy = end[1]-y, f = width / Math.hypot(dx,dy);
    const u = x + dx*.38, v = y + dy*.38, w = z + (end[2]-z)*.38;
    const ring = [[u-dy*f,v+dx*f,w],[u,v,w+depth],[u+dy*f,v-dx*f,w],[u,v,w-depth]];
    for (let i=0; i<4; i++) {
      const g = new T.BufferGeometry(), l = ring[i], r = ring[(i+1)%4];
      g.setAttribute('position', new T.Float32BufferAttribute([...a,...r,...l,...end,...l,...r],3));
      g.computeVertexNormals();
      b.add(g, i===1 || i===2 ? other : c, 0,0,0,1,{j});
    }
  }
  function finish(name) {
    const g = b.done(), k = new Float32Array(b.bones.length*2);
    b.bones.forEach((v,i) => { k[i*2+1] = v; });
    g.setAttribute('_kj', new T.BufferAttribute(k,2));
    g.setIndex(b.bones.map((_,i) => i));
    M[name] = {name,joints,solid:[g],leaf:[],glass:[]};
    return flat(figure(name));
  }
  return {bead,cord,quill,finish};
}

export function loom() {
  const list = [['base',null,0,0,0],['belly','base',0,2.38,0],['wrap','belly',0,0,0],
    ['inner','belly',0,0,0],['outer','belly',0,0,0],['slip','belly',0,0,0],
    ['tail','belly',1.64,.18,0],['end','tail',1.76,.46,0],
    ['neck','belly',-1,.38,0],['collar','neck',0,0,0],['head','neck',-1.11,1.55,0],['jaw','head',-.63,-.19,0]];
  for (const s of sides) {
    list.push(['wing'+s,'belly',-.65,.49,1.03*s],['fan'+s,'wing'+s,0,0,0],['strings'+s,'fan'+s,0,0,0],
      ['ear'+s,'head',.14,.42,.31*s],['eye'+s,'head',-.41,.09,.75*s]);
    for (const a of sides) list.push(['leg'+s+a,'base',a*1.22,2.34,s*.69],['foot'+s+a,'base',a*1.36,.27,s*.69]);
  }
  const {bead, cord, quill, finish} = workshop(list);
  bead('belly', white,0,0,0,1.94,1.34,1.14,0,12);
  for(const s of sides) for(let i=0;i<4;i++)
    quill('belly', white, [-.88+i*.51,-.14,.69*s],[.25+i*.51,-1.42+.18*i,.71*s],.45,.31,cream);
  bead('wrap',wine,0,0,0,2.08,1.46,1.23,0,12);
  // Great-circle windings on a spindle. Turn whole families to cross the grain.
  for (const [angle, offset, c, r] of [
    [.56,-.76,gold,.17],[.56,-.56,silk,.25],[.56,-.29,cream,.21],[.56,0,silk,.22],
    [.56,.26,gold,.2],[.56,.54,silk,.24],[.56,.76,cream,.18],
    [-.72,-.34,gold,.13],[-.72,-.12,silk,.24],[-.72,.1,rose,.17],[-.72,.28,lemon,.105]]) {
    const points = [], h = Math.sqrt(1-offset*offset)*(angle<0 ? 1.12 : 1);
    for(let i=0;i<16;i++) {
      const t = tau*i/16, v = h*sin(t);
      points.push([2.07*(offset*cos(angle)-v*sin(angle)),1.44*(v*cos(angle)+offset*sin(angle)),1.22*h*cos(t)]);
    }
    const layer = angle<0 || offset===-.29 ? 'outer' : offset===.54 ? 'slip' : 'inner';
    cord(layer,c,r,points,16,true);
  }
  cord('tail',wine,.18,[[0,0,0],[.85,-.06,0],[1.76,.46,0]],8);
  cord('tail',gold,.067,[[0,.12,.1],[.85,.06,.1],[1.76,.58,.1]],8);
  quill('tail',silk,[.75,-.08,0],[1.94,.56,0],.26,.24,gold);
  bead('end',gold,-.05,-.02,0,.156,.162,.174);
  bead('neck',cream,-.36,.64,0,1.04,1.33,.99,.47,10);
  for (let i=0;i<4;i++) {
    const pts = [];
    for(let n=0;n<12;n++) pts.push([-.1-i*.19+cos(n*tau/12),.05+.31*i+cos(n*tau/12)*.36,.98*sin(n*tau/12)]);
    cord('collar',[gold,wine,silk,lemon][i],i===3?.105:.185,pts,12,true);
  }
  for(const s of sides) {
    // Swept harp frame and a comb of ivory flight feathers above the open strings.
    const j='fan'+s, point=(x,y)=>[x,y,s*x*.29];
    cord(j,gold,.19,[point(0,0),point(.26,2),point(1.34,3.37),point(3.92,4.18)],12);
    cord(j,cream,.13,[point(0,0),point(1.4,.4),point(3,1.64),point(3.92,4.18)],12);
    for (let i=0;i<6;i++) {
      const x=.45+.55*i, y=[2.22,2.99,3.42,3.63,3.84,4][i], low=[.1,.24,.46,.78,1.26,1.9][i];
      cord(i%2 ? 'strings'+s : j,[silk,lemon,cream,silk,lemon,cream][i],.091,[point(x,low),point(x,y)],1);
      quill(j,cream,point(x-.36,y-.7),point(x+.98,y+1.12-i*.105),.39,.18,i%2?gold:'#f39248');
      quill(j,white,point(x-.24,y-.57),point(x+.81,y+.86-i*.1),.19,.25,cream);
      quill(j,silk,point(x-.3,y-.64),point(x+.44,y+.31),.2,.27,wine);
    }
    quill(j,lemon,point(2.84,3.34),point(4.82,4.71),.35,.2,gold);
    bead('wing'+s,cream,.28,.22,0,.83,.5,.42,.54);
    for(let i=0;i<3;i++) quill('wing'+s,cream,[-.27,.05,0],[1.35-i*.26,.02+i*.47,.35*s],.32,.19,gold);
    for(const a of sides) {
      const leg='leg'+s+a, foot='foot'+s+a;
      bead(leg,a<0?wine:plum,0,-.59,0,.53,.98,.51);
      bead(leg,gold,0,-1.47,0,.335,.8,.31);
      for(let i=0;i<3;i++) {
        const pts=[], r=[.52,.47,.35][i];
        for(let n=0;n<8;n++) pts.push([r*cos(tau*n/8),-.54-.39*i+.13*cos(tau*n/8),r*sin(tau*n/8)]);
        cord(leg,[silk,gold,cream][i],.13,pts,8,true,5);
      }
      bead(foot,'#ef822e',-.12,.04,0,.57,.31,.43);
      for(let n=-1;n<=1;n++) {
        const x=-.93+Math.abs(n)*.14;
        quill(foot,lemon,[-.18,.19,n*.19],[x,-.22,n*.39],.21,.17,gold);
        quill(foot,white,[-.49,.12,n*.26],[x-.12,-.26,n*.43],.115,.11);
      }
    }
  }
  // A hooked upper bill with one unbroken cutting edge. No light in the mouth.
  bead('head',cream,0,0,0,1.11,.94,.88,0,12);
  quill('head',gold,[-.49,-.13,0],[-1.88,-.25,0],.46,.51,'#f68927');
  quill('head',gold,[-1.24,.08,0],[-1.88,-.81,0],.305,.31,'#ff912a');
  quill('head',lemon,[-.61,.14,0],[-1.78,-.18,0],.16,.41,gold);
  quill('jaw','#cd5022',[.06,-.06,0],[-1.1,-.15,0],.2,.38,gold);
  for(const s of sides) {
    for(let i=0;i<5;i++){
      const t=i*.52-.93;
      quill('head',white,[-.68,-.08,.41*s],[1.96*cos(t)-.23,1.65*sin(t)-.3,.53*s],.49,.37,cream);
    }
    quill('head',cream,[-.5,-.06,.51*s],[.77,-1.23,.99*s],.41,.22,gold);
    quill('head',white,[-.6,-.04,.55*s],[1.3,-.74,1.06*s],.385,.24,cream);
    quill('head',plum,[-1.11,.02,.46*s],[1.58,.79,.78*s],.46,.41,wine);
    const eye='eye'+s;
    bead(eye,plum,0,0,0,.51,.45,.16,.32);
    bead(eye,lemon,-.06,0,.1*s,.338,.317,.108);
    bead(eye,plum,-.16,-.02,.18*s,.166,.25,.08);
    bead(eye,white,-.212,.09,.246*s,.064,.071,.047);
    quill('head',white,[-1.04,.016,.86*s],[1.1,1.12,.88*s],.22,.29,cream);
    quill('ear'+s,cream,[-.56,-.12,0],[1.42,1.43,.58*s],.34,.24,gold);
    quill('ear'+s,wine,[0,.12,.16*s],[1.42,1.43,.6*s],.2,.19,silk);
  }
  return finish('thread-griffin');
}

export function knot() {
  const {cord,quill,bead,finish} = workshop([['base',null,0,0,0],['tie','base',0,0,0],
    ['fringe','tie',.48,-.25,0],['pin','base',0,-.69,0]]);
  const turquoise = new T.Color(.003,1.87,1.28);
  // One trefoil, with a gold selvedge peeking out from behind the silk.
  const path=[];
  for(let i=0;i<48;i++){
    const t=tau*i/48;
    path.push([.251*(sin(t)+2*sin(2*t)),.251*(cos(t)-2*cos(2*t))+.09,.226*sin(3*t)]);
  }
  cord('tie',lemon,.217,path.map(([x,y,z])=>[x,y,z-.087]),48,true,8);
  cord('tie',turquoise,.18,path,48,true,8);
  cord('tie','#b0fff4',.036,path.map(([x,y,z])=>[x,y+.095,z+.146]),48,true,4);
  bead('fringe',gold,.09,-.02,0,.265,.30,.28,-.6);
  for(let i=-2;i<=2;i++) quill('fringe',turquoise,[.14,-.02,0],[1.11-Math.abs(i)*.07,-.32+.17*i,.1],.154,.18,'#05dfc6');
  cord('pin',plum,.077,[[0,0,0],[0,2.68,0]],1);
  cord('pin',white,.047,[[0,0,.044],[0,2.68,.044]],1);
  for(const s of sides) {
    quill('pin',white,[0,1.85,0],[.28*s,2.87,0],.155,.095,gold);
    quill('pin',silk,[0,2.21,.045],[.29*s,2.92,.045],.11,.09);
  }
  return finish('thread-knot');
}

// Inside the final winding. A forward-set face keeps both brows readable on
// the turn. The two little wings hinge at the shoulder and cross at the tips.
export function hatchling() {
  const list=[['base',null,0,0,0],['puff','base',0,.73,0],
    ['face','puff',-.07,.77,0],['chin','face',-.52,-.09,0]];
  for(const s of sides) list.push(['stub'+s,'puff',-.12,.17,s*.44],
    ['brow'+s,'face',-.54,.16,s*.24],['pupil'+s,'face',-.525,.04,s*.285],
    ['toe'+s,'base',-.03,.105,s*.21]);
  const {bead,quill,finish}=workshop(list);
  const apricot='#ffbd78', ink='#2b092a';
  bead('puff',apricot,0,0,0,.54,.60,.53,0,12);
  bead('puff',cream,-.17,-.015,0,.436,.525,.46,0,12);
  bead('face',cream,0,0,0,.637,.59,.65,0,12);
  quill('face',gold,[.05,.32,0],[.45,.81,.05],.14,.14,apricot);
  quill('face',white,[-.11,.38,0],[.16,.85,0],.15,.12,cream);
  for(const s of sides) {
    quill('face',white,[-.22,-.13,s*.38],[.55,.09,s*.61],.24,.19,cream);
    quill('face',cream,[-.19,-.09,s*.4],[.44,-.42,s*.6],.2,.16,apricot);
    const eye='pupil'+s;
    bead(eye,ink,0,0,0,.161,.255,.226);
    bead(eye,white,-.044,.004,s*.019,.144,.217,.186);
    bead(eye,ink,-.113,-.012,s*.042,.105,.164,.125);
    bead(eye,white,-.205,.052,s*.062,.042,.053,.048);
    const brow='brow'+s;
    quill(brow,plum,[-.23,-.032,-s*.21],[.53,.39,s*.52],.136,.122,wine);
    quill(brow,ink,[-.22,-.056,-s*.21],[.45,.24,s*.56],.09,.12,plum);
    const wing='stub'+s;
    bead(wing,gold,-.03,-.21,0,.153,.34,.134,-.16);
    for(let i=-1;i<=1;i++) quill(wing,white,[0,.02,0],[-.12+i*.24,-.69+.07*Math.abs(i),s*.09],.148,.142,cream);
    bead('toe'+s,gold,0,0,0,.23,.106,.145);
    for(let i=-1;i<=1;i++) quill('toe'+s,lemon,[0,.028,0],[-.33,-.076,i*.17],.073,.089,gold);
  }
  bead('face',ink,-.61,-.135,0,.136,.185,.179);
  bead('chin',wine,-.14,.005,0,.157,.082,.135);
  bead('chin','#ff7759',-.2,.048,0,.083,.061,.092);
  quill('face',gold,[-.48,-.048,0],[-1,-.095,0],.142,.21,'#ff912a');
  quill('chin','#ec7223',[0,0,0],[-.43,-.035,0],.112,.152,gold);
  return finish('thread-chick');
}
