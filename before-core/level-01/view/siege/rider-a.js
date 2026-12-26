import {soft, mix} from './tools.js';
const {sin,cos,PI,max,min,abs,sqrt} = Math, TAU=2*PI;
export const clips = {
  stand: {time:6, loop:true},
  ride: {time:.46, loop:true, stride:4.37, speed:9.5, look:.128},
  charge: {time:.42, loop:true, stride:5.67, speed:13.5, look:.126},
  strike: {time:.55, next:'charge', look:.127, blend:.08},
  hurt: {time:.35, look:.128, blend:.05},
  fall: {time:1.2, look:1.2, blend:.08}
};
const pulse=(t,a,b,c)=>soft((t-a)/(b-a))*(1-soft((t-b)/(c-b)));
const thrust=t=>pulse(t,0,.118,.41);
const shock=t=>pulse(t,.118,.162,.29)-.34*pulse(t,.19,.267,.39);
const flinch=t=>pulse(t,0,.12,.35);
const side=e=>e==='L'?1:-1;
function lace(g,offset,w){
  for(const e of 'LR'){
    const k=side(e);
    g['skirt'+e]=[offset*(.21+.103*sin(w-.9*k)),0,k*.065*offset];
    g['bib'+e]=[offset*(.054+.063*sin(w-1.6-.86*k)),0,k*.057*offset];
  }
}
function wait(g,t,H,hurt){
  const u=t%6, b=sin(TAU*u/3), k=hurt?flinch(t):0;
  const nod=hurt?0:pulse(u,1.12,1.7,2.38), paw=hurt?0:pulse(u,2.74,3.21,3.69);
  const swish=hurt?0:pulse(u,4.2,4.72,5.63);
  g['@body']=[0,-.013+.007*b-.047*k-.011*paw,-.112*k-.026*paw];
  g.body=[-.104*k-.024*paw,0,0];
  g.neck=[.019*b+.092*nod-.226*k,.085*k,0];
  g.neck2=[.04*nod-.09*k,0,0];
  g.head=[.009*b+.115*nod-.14*k,-.05-.063*nod,0];
  g.earR=[hurt?-.58*k:-.58*pulse(u,.25,.42,.78),0,.05];
  g.earL=[hurt?-.65*k: .113*pulse(u,.48,.65,.95),0,-.055];
  g.crest=[-.068*nod+.09*k,0,0];
  g.mane=[.024*sin(TAU*u/3-.72)-.112*nod,0,0];
  g.tail=[.045+.32*swish+.17*k,0,.42*swish+.064*b];
  g.tail2=[.04+.095*sin(TAU*u/3-1.1),0,.51*pulse(u,4.55,5.04,5.95)-.24*pulse(u,4.95,5.51,6)];
  lace(g,.036+.33*k,TAU*u/3);
  H.all(g,(end,e)=>{
    if(end==='F' && e==='R') return [.21*paw+.212*k,.104+.193*pulse(u,2.92,3.4,3.68)*(hurt?0:1),.93*paw+.78*k];
    return [0,side(e)*(end==='F'?-.103:.115),0];
  });
}
function collapse(g,t,H){
  const kneel=soft(t/.44), sink=soft((t-.21)/.47), roll=soft((t-.44)/.57);
  const fold=soft((t-.05)/.46);
  const flop=soft((t-.65)/.49), rock=pulse(t,.87,1,1.18);
  g.body=[.285*(kneel-sink),0,1.57*roll-.009*rock];
  g['@body']=[-.16*roll,0,.21*kneel+.16*sink];
  g.neck=[.75*kneel-.11*flop,-.105*roll,0];
  g.neck2=[.28*sink,-.068*roll,0];
  g.head=[-.45*sink-.31*flop,-.082*flop,0];
  g.earL=g.earR=[-.72*fold,0,0];
  g.tail=[.68*sink+.25*roll,0,.08*sink];
  g.tail2=[.32*flop,0,.06*flop];
  g.crest=[-.12*kneel+.12*flop,0,0];
  g.mane=[-.22*sink+.18*flop,0,0];
  for(const e of 'LR'){
    const d=side(e), r=soft((t-.72-.032*d)/.42);
    g['legF'+e]=[-1.04*kneel+r*(.03+.23*d),0,0];
    g['shinF'+e]=[2.34*kneel-r*(1.9+.38*d),0,0];
    g['footF'+e]=[.43*kneel-.25*r,0,0];
    g['legB'+e]=[-.72*fold+(.8+.34*d)*r,0,0];
    g['shinB'+e]=[.91*fold-.54*r,0,0];
    g['footB'+e]=[-1.54*fold+(.62+.31*d)*r,0,0];
  }
  // Support the roll on the toes and heels, then on the outside of the mantle.
  const [pitch,,bank]=g.body;
  let height=0;
  function support(x,y,z){
    height=max(height,(z+.02)*sin(pitch)-((y-1.08)*cos(bank)+x*sin(bank))*cos(pitch));
  }
  for(const end of 'FB') for(const e of 'LR'){
    const leg=end+e;
    let [x,y,z]=H.rest('leg'+leg), angle=0, prev=H.rest('leg'+leg);
    for(const [joint,next] of [['leg','shin'],['shin','foot'],['foot',null]]){
      const at=next?H.rest(next+leg):[x,0,prev[2]+(end==='F'?.03:.02)];
      angle+=g[joint+leg][0];
      const dy=at[1]-prev[1], dz=at[2]-prev[2];
      y+=dy*cos(angle)-dz*sin(angle);
      z+=dy*sin(angle)+dz*cos(angle);
      prev=at;
    }

    support(x-.079,y-.095*abs(sin(angle)),z);
    for(const r of [-.095,.095]) support(x-.079,y-r*sin(angle),z+r*cos(angle));
  }
  support(-.368,.65,-.56);
  support(-.368,1.1,-.46);
  support(-.33,.65,.36);
  support(-.17,.617,.66);
  g['@body'][1]=height-1.08;
}
// Interpolate the free hoof only. At each end its speed matches the planted foot.
function flight(t,keys,speed){
  function tangent(i,j){
    if(i===0||i===keys.length-1) return j===1?-speed:0;
    const a=keys[i-1], b=keys[i+1];
    return (b[j+1]-a[j+1])/(b[0]-a[0]);
  }
  for(let i=1;i<keys.length;i++){
    const [a,...p]=keys[i-1], [b,...q]=keys[i];
    if(t<=b){
      const u=(t-a)/(b-a);
      return p.map((v,j)=>mix(v,q[j],soft(u))+(b-a)*u*(1-u)*
        ((1-u)*tangent(i-1,j)-u*tangent(i,j)));
    }
  }
}
export function horse(g,clip,s,H){
  if(clip==='stand'||clip==='hurt') return wait(g,s.t,H,clip==='hurt');
  if(clip==='fall') return collapse(g,s.t,H);
  const easy=clip==='ride', L=easy?clips.ride.stride:clips.charge.stride;
  const a=s.run/L, w=TAU*(a-.06), power=easy?.68:1;
  const jolt=clip==='strike'?shock(s.t):0, drive=clip==='strike'?thrust(s.t):0;
  const tilt=easy ? -.072*cos(w+.99) : -.132*cos(w)+.048*drive-.082*jolt;
  const z=.028*drive-.046*jolt;
  let bounce=easy?-.079-.043*cos(w-.58)+.078*pulse((a%1+1)%1,.607,.794,.998):-.052-.048*cos(2*w+.42)+.026*sin(w+.51);
  g.body=[tilt,0,0];
  g.neck=[(easy?.067:.381)-.092*sin(w-.52)-tilt*.85+.09*jolt,0,0];
  g.neck2=[(easy?.034:.128)-.049*sin(w-.94),0,0];
  g.head=[(easy?-.146:-.883)+.096*sin(w-.25)-.135*jolt,0,0];
  g.earL=[-.67*power+.09*cos(w),0,0];
  g.earR=[-.93*power+.068*cos(w-.52),0,0];
  g.crest=[.17*power+.08*sin(w-.77),0,0];
  g.mane=[.19*power+.143*sin(w-1.38),0,0];
  g.tail=[.94*power+.146*sin(w-.69),0,.087*cos(w)];
  g.tail2=[.157+.211*sin(w-1.56),0,.153*cos(w-.95)];
  lace(g,power,w);
  const contacts=easy?{BR:0,BL:.206,FR:.222,FL:.505}:{BR:-.027,BL:.141,FR:.469,FL:.612};
  const feet={};
  for(const key in contacts){
    const front=key[0]==='F', duty=easy?(front?.142:.185):(front?.096:.135);
    const o=H.step(a-contacts[key]+duty/2,duty,L), d=duty*L/2;
    const t=o.t, v=easy?.79:1;
    let foot=[0,o.z,0];
    if(!o.down){
      foot=flight(t,front?[
        [0,0,-d,0],[.15,.226*v,-.527*v,1.16],[.36,.405*v,-.247*v,1.58],
        [.55,.432*v,.097*v,1.19],[.71,.425*v,.588*v,.34],
        [.805,.347*v,.84*v,-.68],[1,0,d,0]
      ]:[
        [0,0,-d,0],[.141,.227*v,-.692*v,.89],[.279,.419*v,-.812*v,1.16],
        [.46,.387*v,-.198*v,1.14],[.69,.347*v,.341*v,.66],
        [.846,.228*v,.651*v,-.17],[1,0,d,0]
      ],L*(1-duty));
    }
    feet[key]=foot;
    // Keep the pivot inside the reach of the two links throughout contact.
    const [y,dz,p]=foot, [,ay,az]=H.rest('leg'+key), [,by,bz]=H.rest('foot'+key);
    const gap=front?.03:.02, span=front?.755:.806;
    const h=(ay-1.08)*cos(tilt)-(az+.02)*sin(tilt)+1.08;
    const f=(az+.02)*cos(tilt)+(ay-1.08)*sin(tilt)-.02+z;
    const dx=bz+dz+gap*(1-cos(p))+by*sin(p)-f;
    const lim=y+by*cos(p)+gap*sin(p)+sqrt(max(0,span*span-dx*dx))-h;
    const room=o.down?0:.32*soft(min(t,1-t)/.056);
    if(room<.32){
      const d=max(0,.034-abs(bounce-lim-room));
      bounce=min(bounce,lim+room)-d*d/.136;
    }
  }
  g['@body']=[0,bounce,z];
  H.all(g,(end,e)=>feet[end+e]);
}
export function ride(P,clip,s,R){
  const t=s.t, easy=clip==='ride', fast=clip==='charge'||clip==='strike', move=easy||fast;
  const w=s.run/(easy?clips.ride.stride:clips.charge.stride)*TAU-.377;
  const breath=TAU*(clip==='fall'?min(t,1.12):t)/3;
  const b=sin(breath), k=clip==='hurt'?flinch(t):0;
  const hit=clip==='strike'?thrust(t):0, jolt=clip==='strike'?shock(t):0;
  const down=clip==='fall'?soft((t-.07)/.63):0, slide=clip==='fall'?soft((t-.43)/.61):0;
  let lean=.025+.017*b-.35*k+.83*down;
  if(move) lean=(easy?.215:.67)+.079*cos(w-.81)+.27*hit-.26*jolt;
  for(const [e,d] of [['L',1],['R',-1]]){
    P['leg'+e].rotation.set(-.899-.084*down+(move?.052*sin(w-.37):0),d*.09,d*(.695-.35*slide));
    P['shin'+e].rotation.set(1.11+.18*slide,0,-d*.417);
  }
  P.chest.rotation.set(lean,.29*hit-.12*jolt,.087*slide);
  P.head.rotation.x=-lean*.71+(move?.074*cos(w-.36):.022*b)-.114*k+.32*down;
  P.armL.rotation.set(-.84-lean*.79,1.31-.23*hit,.033,'YXZ');
  P.foreL.rotation.set(-.09,0,0);
  P.coatL.rotation.x=move?(easy?.14:-.222)+.116*sin(w-1.19):-.023+.043*b-.35*down;
  P.tail.rotation.x=move?.136*sin(w-1.44)-.062:.044*sin(breath-.62)+.19*k-.37*down-.018*slide;
  let hand=R.at('seat',[-.318,1.548,.268]);
  let dir=[.132,.84,.771+.012*b-.48*k];
  let flag=-.36+.135*b;
  if(easy){
    hand=R.at('seat',[-.319,1.54,.319]);
    dir=[.129,.827,.852+.036*sin(w-.6)];
    flag=-.29+.17*sin(w-.55);
  }
  if(fast){
    hand=R.at('seat',[-.375,1.505+.026*sin(w-.2),.069+.306*hit-.061*jolt]);
    dir=[-.013,-.034+.012*sin(w-.16)-.03*hit+.055*jolt,1];
    flag=-1.85+.149*sin(2*w-.53);
  }
  if(clip==='fall'){
    const drop=soft(t/.61);
    dir=[-.25*slide,.929*(1-drop),.396+.604*drop];
    hand=R.at('seat',[-.395+.235*slide,1.56+.025*down,.209]);
    flag=-.4+.68*drop;
  }
  P.coatR.rotation.x=flag;
  R.reach('R',hand,[-.62,-.54,-.74]);
  R.point(dir);
}
