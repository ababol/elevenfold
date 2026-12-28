// The same sun rests in a shoulder cup and hangs below the chin.
import * as T from 'three';
import {S,smooth} from './kit.js';
import {KING_SCALE} from './zeus-rig.js';

export function makeSun(root){
  const shoulder=kingSun({phase:1,face:1}), chin=kingSun({phase:2});
  const state={value:0};
  const disc=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{state},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*3.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float state;
      void main(){
        float r=length(p);
        if(r>3.5)discard;
        float bevel=smoothstep(.77,.83,r);
        float l=dot(p,vec2(-.52,.83));
        float a=.49+.29*l+.13*cos(12.*l);
        vec3 brass=mix(vec3(.104,.041,.018),vec3(.87,.487,.146),a);
        vec3 metal=brass*(.64+.42*bevel+.33*sin(34.*r)*bevel);
        if(state<-.5){
          float seam=abs(p.x+.21*p.y+.18*abs(fract(p.y*1.6)*2.-1.)-.13);
          seam=min(seam,abs(p.y-.24+.73*p.x+.045*sin(19.*p.x))+max(0.,-p.x));
          metal=mix(vec3(.009,.005,.014),metal*.23,smoothstep(.018,.056,seam));
        }
        float openSun=max(0.,state);
        float halo=exp(-2.02*max(r-1.,0.))*(1.-smoothstep(2.6,3.5,r));
        vec3 fire=mix(vec3(3.4,3.17,.73),vec3(2.36,1.95,.1),smoothstep(.24,1.,r));
        fire+=vec3(.92,.99,.96)*(1.-smoothstep(.015,.05,abs(r-.94)));
        float cover=1.-smoothstep(.98,1.02,r);
        vec3 light=mix(vec3(2.28,1.07,.008),fire,cover);
        gl_FragColor=vec4(mix(metal,light,openSun),max(cover,openSun*.656*halo));
      }`
  }));
  root.add(disc);
  let previous=0, transfer=false;
  return (b,s)=>{
    const first=b.phase===1, change=b.mode==='roar', age=kingAge(b);
    const cup=first||b.phase===2&&change&&age<1;
    // The third sun returns to the first shoulder. A missed shot there
    // leaves it intact even though that side has a permanent broken bit.
    const hit=b.mode==='shake'&&(!first||b.last===b.face);
    const broken=age<1&&(change&&!first||hit);
    const open=sunOpen(b);
    const side=first&&b.hits&&!broken?-b.last:b.face;
    // Before the first hit he may choose either arm at the start of
    // a sweep or windup. Let the old cup swallow the disc before it moves.
    const choosing=first&&!b.hits&&(b.mode==='windup'||b.mode==='sway');
    if(!choosing||s.restart)transfer=false;
    else if(previous&&previous!==side)transfer=true;
    previous=first?side:0;
    const sinking=transfer&&age<.15;
    let size=1,lift=1;
    if(transfer)lift=sinking?smooth(.15,0,age):smooth(.15,.35,age);
    else if(first&&hit&&b.hits)lift=broken?smooth(.76,.61,age):smooth(1,1.2,age);
    else if(broken)size=b.phase===3?smooth(.39,.2,age):smooth(.76,.38,age);
    else if(change)size=first?0:smooth(3.43,4.05,age);
    else if(hit&&b.hits)size=smooth(1,1.42,age);
    else if(first&&b.mode==='idle'&&!b.hits&&b.lean<1.3)size=smooth(0,.52,age);
    size*=smooth(0,.82,lift);
    disc.visible=b.mode!=='roam'&&(b.phase<3||broken)&&size>.001;
    if(!disc.visible)return;
    const at=cup?shoulder:chin;
    disc.position.set(at.x*S*(cup?side:1),at.high*S-1.71*(1-lift),-.34);
    if(change&&b.phase===3){
      disc.position.y-=s.depth*KING_SCALE;
      disc.position.z-=6*smooth(.12,.38,age);
    }
    if(sinking){
      // The parent already follows the incoming plate.
      const to=(side<0?s.left:s.right).elements,from=(side<0?s.right:s.left).elements;
      disc.position.x+=(from[12]-to[12])*KING_SCALE;
      disc.position.y+=(from[13]-to[13])*KING_SCALE;
      disc.position.z+=(from[14]-to[14])*KING_SCALE;
    }
    const tuck=!cup&&!open&&!broken?s.chin:0;
    disc.scale.setScalar(3.5*(cup?1.08:.81)*size*(1-.37*tuck));
    state.value=broken?-1:+open;
  };
}
