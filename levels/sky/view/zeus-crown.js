// The last climb, from the rolled edges of the pauldrons to the curls over Zeus's brow.
import * as T from 'three';
import {KING_PX as S,KING_SCALE} from './zeus-rig.js';
import {shared,plate,smooth} from './kit.js';
import {summit} from './zeus-pose.js';
import {BAND,hairMark} from './danger.js';
const {sin,cos,PI}=Math;

// The long ridges on a lock wind into a little spiral at the tip.
function paint(wool){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{wool:{value:wool},night:shared.uNight,blood:{value:0},press:{value:new T.Vector4()},comb:{value:new T.Vector3()},hairMark},
    vertexShader:`
    uniform vec4 press;
    uniform vec3 comb;
    varying vec3 dye,N,local;
    varying vec2 st;
    void main(){
      mat3 m=mat3(instanceMatrix);
      N=normalize(transpose(inverse(m))*normal);
      dye=instanceColor;local=position;st=uv;
      vec4 pos=instanceMatrix*vec4(position,1.);
      if(dye.b>.6&&comb.y>.0&&dye.g<1.01){
        float x=(pos.x-press.x)*comb.x;
        float front=smoothstep(5.24,6.31,pos.y+${6.5-HAIR.high*S});
        float push=1.-smoothstep(.0,1.49,abs(x-1.6));
        float dip=1.-smoothstep(.25,1.55,abs(x));
        float spring=1.-smoothstep(.0,1.22,abs(x+2.32-comb.z));
        pos.y+=front*comb.y*(.21*push-.18*dip+.18*spring);
        pos.x+=front*comb.y*comb.x*(.22*push+.15*dip-.1*spring);
        N.x+=front*comb.y*comb.x*(.37*push*(x-1.6)-.32*dip*x);
      }
      if(dye.b>.6&&dye.g>.01){
        float dist=abs(pos.x-press.x);
        float edge=abs(dist-press.y);
        float duck=(1.-smoothstep(.0,press.y,dist))*press.z;
        float puff=(1.-smoothstep(.05,1.67,edge))*press.w;
        float front=smoothstep(3.9,5.1,pos.y);
        pos.y+=front*(.48*puff-.18*duck);
        pos.z+=front*(.064*puff-.045*duck);
      }
      if(dye.b>.6)st=vec2(pos.x*${KING_SCALE},pos.y+${6.5-HAIR.high*S});
      gl_Position=projectionMatrix*modelViewMatrix*pos;
    }`,
    fragmentShader:`
    ${BAND}
    uniform vec4 hairMark;
    uniform sampler2D wool;
    uniform float night,blood;
    varying vec3 dye,N,local;
    varying vec2 st;
    vec3 silk(vec3 n){
      vec2 p=vec2(1.63*(local.x-.38),local.y+.07);
      float r=length(p);
      float a=mix(1.45,4.35,dye.g)*exp(-3.9*r*r);
      vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      vec4 f=texture2D(wool,q*vec2(.21,.32)+.064*local.z);
      float ridge=q.y+.14*q.x*q.x+.048*f.a;
      float strand=.033*sin(17.*ridge)+.016*sin(35.*ridge);
      float roll=(sin(7.7*ridge+.36)+.33)*.075;
      float hollow=1.-smoothstep(.0,.13,abs(q.y+.12));
      float l=dot(n,vec3(-.31,.71,.29));
      float light=.29+.57*l+.255*(f.g-f.r)+.20*(f.b-.87)+.13*(f.a-.5);
      light+=strand+roll-.14*hollow*(1.-smoothstep(.3,.84,r));
      vec3 c=mix(vec3(.222,.189,.36),vec3(.86,.76,.79),smoothstep(-.17,.69,light));
      c=mix(c,vec3(1.19,.998,.84),smoothstep(.6,1.08,light));
      return c*dye.r+.14*max(0.,n.y)*vec3(1.,.57,.28);
    }
    vec3 brass(vec3 n,float l){
      float reflection=pow(max(0.,dot(n,normalize(vec3(-.44,.55,1.)))),12.);
      return mix(vec3(.18,.046,.023),vec3(1.12,.496,.079),l)
        +vec3(.57,.37,.11)*reflection;
    }
    void main(){
      vec3 n=normalize(N);
      float l=smoothstep(-.52,1.,dot(n,normalize(vec3(-.51,.85,.39))));
      vec3 c;
      if(dye.b>.6){
        c=silk(n);
        if(abs(hairMark.z)>.5&&st.y>5.33){
          float h=st.y-.004*st.x*st.x;
          vec4 band=wipeBand(vec2(.5+st.x/hairMark.w,clamp((h-5.3)*.74,.0,.87)),hairMark);
          c=mix(c,band.rgb*(.49+.46*c),band.a*smoothstep(5.33,6.19,h));
        }
      }else if(dye.b>.3){
        float h=st.y;
        c=brass(n,l*(.76+.18*cos(h*27.))+.26*pow(max(0.,cos(h*27.)),8.));
        if(h<.16)c=brass(n,.63+.24*l)*(.92-.13*local.x);
        if(h>.512&&h<.695){
          c=mix(vec3(.029,.021,.065),vec3(.105,.103,.188),l);
          vec2 uv=vec2(fract(10.*st.x+5.6*(h-.594))-.5,(h-.594)*3.13);
          float d=length(uv);
          c*=.64+.36*smoothstep(.096,.19,d);
          c=mix(c,brass(n,.62-uv.y*3.),1.-smoothstep(.094,.123,d));
        }
      }else if(dye.r<.52){
        c=mix(vec3(.066,.022,.073),vec3(.382,.116,.198),l);
        c*=(.73+.27*st.y)*(.9+.13*cos(25.*(1.-st.y)+.46*local.x));
        if(st.y>.955)c=brass(n,l*.83);
      }else{
        c=brass(n,l)*dye+vec3(.23,.12,.02);
        if(dye.g<.46){
          c=brass(n,.52+.27*sign(local.x)+.16*local.y);
          c+=vec3(.42,.27,.12)*(1.-smoothstep(.0,.052,abs(local.x)));
        }
      }
      c*=mix(vec3(1.),vec3(.79,.83,.98)+blood*vec3(.15,-.06,-.12),night);
      gl_FragColor=vec4(c,1.);
    }`
  });
}

function lockShape(n,m){
  const g=new T.SphereGeometry(1,n,m,-.56,PI+1.12);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const bend=.26*(1-x*x)-.075*x;
    const wave=sin(y*11+3*x*x+x)+.48*cos(18*x-3*y);
    const r=1+.09*x+.042*wave;
    p.setXYZ(i,x,r*y+bend,z*r);
  }
  g.computeVertexNormals();
  return g;
}

// A section from the back of the step to the hem of the last plate.
// The plates fan out and dip over the arm, leaving the sleeve open behind.
function armour(n){
  const rows=[
    [0,-2.96],[.05,-1.92],[0,-1.05],[-.08,-.68],
    [-.23,-.46],[-.49,-.33],[-.61,-.35],[-.69,-.55],
    [-.74,-.45],[-.81,-.38],[-1.16,-.32],[-1.23,-.54],
    [-1.27,-.49],[-1.38,-.41],[-1.59,-.34],[-1.73,-.37],[-1.82,-.67]
  ];
  const g=new T.PlaneGeometry(1,1,n,rows.length-1);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),j=Math.floor(i/(n+1)),row=rows[j];
    const v=-row[0]/1.82,x=2*u-1;
    const span=1.13+.08*v;
    const outward=.49*v+.14*smooth(.05,.46,v);
    const curve=.54*x*x-.31-.46*x;
    const edge=smooth(.91,1,Math.abs(x));
    const y=row[0]+v*curve-.73*edge-.075*x*x*(1-edge);
    p.setXYZ(i,x*span+outward,y,row[1]-.74*x*x-.46*edge);
    uv.setY(i,j/16);
  }
  g.computeVertexNormals();
  return g;
}

// The mantle crosses the near ends of the plates and disappears into the beard.
function mantle(n,m){
  const g=new T.PlaneGeometry(1,1,n,m);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i);
    const x=3.14+9.32*u+1.26*v;
    const edge=3.02-.36*(x-5.3)-.03*(x-5.3)**2;
    const fold=.154*cos(25*v+.46*x)+.041*cos(12*v+x);
    const z=-1.52+1.24*smooth(3.82,5.67,x)-1.77*smooth(6.41+v*1.52,7.66+v*1.52,x);
    p.setXYZ(i,x,edge-4.1*v,z+fold);
  }
  g.computeVertexNormals();
  return g;
}

// Keep the full landing level. Beyond each end, roll the lip into the temple.
function parting(n){
  const g=new T.PlaneGeometry(1,1,n+10,7);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const j=i%(n+11)-5, u=Math.min(n,Math.max(0,j));
    const a=PI*(.5-p.getY(i)), end=(j-u)*PI/10;
    const r=.98+.11*sin(.8*j)+.14*sin(a);
    const x=(u/n-.5)*HAIR.wide*S+r*sin(end);
    const ripple=.053*cos(2.81*x)+.031*sin(4.24*x);
    const y=.86*(cos(a)-1)+r*(cos(end)-1)+ripple;
    p.setXYZ(i,x,y,.92*sin(a)-2.36+.44*(1-cos(end)));
  }
  g.computeVertexNormals();
  return g;
}

export function makeCrown(root,wool){
  const mat=paint(wool),stamp=new T.Object3D(),groups=[];
  // One program for the whole crown. Blue selects wool, armour or cloth and ornaments.
  // On wool the other two channels control brightness and the twist of the lock.
  const path=new T.Color(1,0,1),bump=new T.Color(1,.7,1);
  const gold=new T.Color(0,0,.4),violet=new T.Color(0,0,0);
  const laurel=new T.Color(0xe09926),star=new T.Color(0xffdb69);
  function batch(count,near,mid=near,far=mid){
    const mesh=new T.InstancedMesh(near,mat,count);
    mesh.lods=[near,mid,far];
    mesh.frustumCulled=false;
    mesh.setColorAt(0,path);
    root.add(mesh);groups.push(mesh);
    return mesh;
  }
  function put(shape,c,x,y,z,w,h,d,r=0){
    stamp.position.set(x,y,z);
    stamp.scale.set(w,h,d);
    stamp.rotation.z=r;
    stamp.updateMatrix();
    shape.setMatrixAt(shape.count,stamp.matrix);
    shape.setColorAt(shape.count++,c);
  }
  const locks=batch(24,lockShape(18,9),lockShape(12,7),lockShape(9,5));
  const lane=batch(1,parting(36),parting(24),parting(16));
  const cups=batch(2,armour(24),armour(16),armour(12));
  const robe=batch(2,mantle(18,12),mantle(12,9),mantle(8,6));
  const points=[];
  for(let i=0;i<10;i++){
    const r=i%2?.46:1,a=PI*.2*i;
    points.push([sin(a)*r,cos(a)*r]);
  }
  const stars=batch(LEVEL.hits[2],plate('kingStar',points,.22,.034));
  const leaf=batch(1,plate('kingLeaf',[[0,1],[.41,.2],[.39,-.35],[0,-1],[-.39,-.35],[-.41,.2]],.14,.033));
  const top=HAIR.high*S, offset=top-6.5;
  // Centre, signed length (the curled end), breadth, relief, slope and curl.
  // Stagger the ends of the locks like overlapping feathers around the face.
  const waves=[
    [-3.4,5.08,-3.22,-3.94,1.19,1.62, .08,.2],
    [ 3.2,5.02,-3.36, 4.14,1.28,1.75,-.10,.4],
    [-5.53,4.41,-2.59,-1.96,1.55,1.44, .48,.4],
    [ 5.2,4.33,-2.64, 2.45,1.49,1.52,-.35,.2],
    [-4.3,5.16,-1.93,-2.60,1.15,1.4, .26,.7],
    [ 4.6,5.16,-1.96, 2.33,1.16,1.47,-.31,.8],
    [-2.1,5.48,-1.79,-2.63, .86,1.34, .18,.3],
    [ 2.4,5.4,-1.67, 2.71, .95,1.27,-.15,.5],
    [  .1,5.28,-1.36,-1.24, 1.03,1.12,-.16,1],
    [-4.1,3.98,-2.02,-2.03,1.03,1.58, .25,1],
    [ 4.2,3.79,-2.26, 2.21,1.08,1.64,-.16,.85],
    [-4.19,2.51,-2.17,-2.02,1.17,1.48,-.41,.2],
    [ 4.42,2.53,-2.15,2.09,1.22,1.39, .29,.4],
    [-3.92,1.39,-1.59,-2.08,1.04,1.29,-.21,.65],
    [ 3.94,1.42,-1.6,2.1,1.05,1.29, .21,.65],
    [-2.38,.66,-1.17,1.85,.78,.92,-.51,.58],
    [ 2.37,.64,-1.17,-1.83,.78,.91,.53,.58],
    [-3.84,.01,-1.14,-2.32,1.14,1.06, .16,.48],
    [ 3.36,.19,-1.03,2.39,1.01, .94, .36,.72],
    [ -.15,.41,-1.53,2.48,.78,1.29, .08,.31],
    [ .03,1.01,-2.23,3.54,1.06,.39, .04,.57]
  ];
  const cotton=new T.Color(),crest=new T.Color(1,1.02,1);
  const eye=new T.Vector3();
  function hair(b,s,cloud,up){
    const sinking=b.mode==='roar';
    const drop=sinking?(SHOULDERS.high*S+1.52)*(1-s.surface):4.2*(1-up);
    const level=SHOULDERS.high*S-drop;
    const w=SHOULDERS.wide*S*.5;
    // Grow out of the existing hair as the face lowers into place.
    const rise=b.mode==='roar'?s.face.elements[13]-3.04:
      b.mode==='fallen'?offset+(s.face.elements[13]-3.04-offset)*(1-up):offset-drop;
    const spread=.67+.33*up;
    // Unfold the landing from inside the existing hair. Its rear edge
    // stays in the fringe until the front locks have covered the brow.
    if(sinking){
      const bloom=smooth(.14,1,up);
      if(bloom>0)put(lane,path,0,top+rise-offset-1.42*(1-bloom),-4.6*(1-bloom),.58+.42*bloom,.62+.38*bloom,.73+.27*bloom);
    }else{
      const bloom=smooth(.69,1,up);
      if(bloom>.001)put(lane,path,0,top+rise-offset-1.52*(1-bloom),-4.9*(1-bloom),bloom,bloom,bloom);
    }
    if(!sinking||s.surface>0)for(let i=-1;i<=1;i+=2){
      const shrug=b.mode==='roar'?0:s.roots[i<0?0:1].y;
      put(cups,gold,i*SHOULDERS.x*S,level+.22*shrug,0,i*w,1,1,.088*i*shrug);
      put(robe,violet,0,level-3.1,0,i*.83,1,1);
      cloud.put(i*9.46,.26-drop,-2.41,6.91,3.38,.11*i);
    }
    const m=b.mode,t=kingAge(b),fallen=m==='fallen';
    const comb=m==='roar'?0:s.comb;
    for(let j=0;j<waves.length;j++){
      const q=waves[j];
      const size=sinking?spread:up;
      // The temple curls roll behind the round hair as the crown relaxes.
      const retreat=fallen?(1-up)*(j<9?4.7:7.8):(sinking?4.1:5.1)*(1-up);
      cotton.setRGB(.86+.14*smooth(-2.44,-1.55,q[2]),q[7],1);
      put(locks,cotton,q[0]*spread*.86+(j>10?.71*s.face.elements[12]*up:0),3.04+(q[1]-3.04)*spread+rise-(j<9?.02:0),q[2]-retreat-(j===8?.35*comb:0),q[3]*size*.86,q[4]*size,q[5]*size,q[6]);
    }
    if(m!=='roar'&&s.frown)s.brow.set(-.42*up+.98*s.frown,.29*up-.35*s.frown,.14*s.frown);
    if(comb)s.brow.y+=comb*(1-smooth(.02,.31,s.cross))*.67;
    const rake=!comb?0:m==='sway'?smooth(.48,.73,t):m==='wipe'?1:smooth(.29,.03,t);
    const after=m==='idle'?t*2*WIPE.hair*S/TUNE.boss.wipe:0;
    mat.uniforms.comb.value.set(b.face,rake,after);
    if(rake>.001){
      const x=(b.spot-b.x)*S,dir=b.face;
      const wave=rake*smooth(HAIR.wide*S*.5+1.17,HAIR.wide*S*.5-.24,dir*x+1.66);
      if(wave>.001)put(locks,crest,x+dir*1.68,top-.67+.28*wave,-1.67,1.59*dir*wave,.83*wave,.91*wave,-.06*dir);
      const bounce=rake*smooth(0,.27,s.cross)*smooth(2.46,0,after);
      if(bounce>.001)put(locks,crest,x-dir*(2.14-after),top-.63+.18*bounce,-1.38,-1.32*dir*bounce,.61*bounce,.87*bounce,.06*dir);
    }
    const hits=fallen?LEVEL.hits[2]:b.hits;
    const dizzy=fallen||m==='dizzy';
    const mark=dizzy&&b.scored?smooth(.03,.38,t):1;
    const slap=m==='slap',hard=b.scored;
    const beat=slap?sin(PI*t/b.long)*(hard?1:.34):0;
    const bruises=Math.max(0,hits-1+mark);
    const crook=smooth(1,2,bruises)+.35*smooth(2,3,bruises);
    s.wreath.set(up*(.41*beat-.045),up*.178*crook);
    // Keep the walkable strip level. Only the curls hanging over it give under the palm.
    const tuck=m==='feel'?smooth(0,.84,t/b.long):slap?smooth(.46,.13,t):0;
    mat.uniforms.press.value.set((b.spot-b.x)*S,slapRadius(b)*S,tuck,beat);
    if(hits&&up>.01){
      const size=up*(.96*smooth(0,1,bruises)+.26*Math.max(0,bruises-1));
      if(size>.001)put(locks,bump,-2.66,top-.42+(fallen?rise-offset:-drop),-3.38,1.08*size,.86*size,.93*size);
      if(fallen&&mark>.001){
        // Catch on the low side of the wreath, then stick to the eyelid as he sways.
        eye.set(-.84-.5*(1-mark),.13+.92*(1-mark),2.95).applyMatrix4(s.face);
        const angle=Math.atan2(s.face.elements[1],s.face.elements[0]);
        put(leaf,laurel,eye.x,eye.y,eye.z,.57*up*mark,.88*up*mark,.61*up*mark,angle-.59+3*(1-mark));
      }
    }
    if(dizzy&&hard&&s.daze>.01&&mark>.01){
      const count=Math.min(hits+1,LEVEL.hits[2]);
      for(let i=0;i<count;i++){
        const a=t*(2.59+.24*hits)+i*2*PI/count;
        const r=(.205+.047*hits+.063*cos(a))*s.daze*mark;
        put(stars,star,WIPE.hair*S*sin(a),top+1.29+.48*cos(a),-2.2,r,r,r,a);
      }
    }
  }
  return (b,s,t,cloud,lod)=>{
    for(let i=0;i<groups.length;i++)groups[i].count=0;
    const up=b.phase===3&&b.mode==='roar'?s.crown||0:summit(b);
    mat.uniforms.blood.value=clock.bloody?1:0;
    if(up>.001)hair(b,s,cloud,up);
    else s.wreath.set(0,-.116*s.offer);
    for(let i=0;i<groups.length;i++){
      const mesh=groups[i];
      mesh.geometry=mesh.lods[lod];
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  };
}
