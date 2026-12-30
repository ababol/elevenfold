// Burning glass. All the brush strokes share one sheet, in paint order.
import * as T from 'three';
import {S,X,Y,lerp,smooth,clamp01} from './kit.js';
const {sin,cos,min,max,abs,PI}=Math;
const wine=new T.Color('#470722'), coral=new T.Color('#ed1811'),
  gold=new T.Color(1.45,.53,.004), white=new T.Color(2.6,2.36,1.56),
  lemon=new T.Color(2.5,1.55,.29);
const shade=new T.Color('#911423'), firelight=new T.Color(1.45,.19,.012), pigment=new T.Color();

export function makeSunbeam({scene,camera}){
  // Worst case at ignition, before the sun ribbons disappear
  // 432 incoming + 384 panes + 320 ribs + 576 rim + 352 shaft + 144 deck + 280 splash.
  const g=new T.BufferGeometry(), attr=(key,n)=>{
    const a=new T.BufferAttribute(new Float32Array(2700*n),n).setUsage(T.DynamicDrawUsage);
    g.setAttribute(key,a);return a;
  };
  const pos=attr('position',3), ink=attr('ink',4), ix=new T.BufferAttribute(new Uint16Array(7500),1);
  g.setIndex(ix.setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:true,
    vertexShader:`attribute vec4 ink; varying vec4 tint;
      void main(){ tint=ink; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec4 tint; void main(){ gl_FragColor=tint; }`});
  mat.forceSinglePass=true;
  const sheet=new T.Mesh(g,mat), source=new T.Vector3(), joint=new T.Vector3();
  sheet.frustumCulled=sheet.visible=false;
  sheet.layers.set(1);
  scene.add(sheet);
  let n,count,fx,fy,base,foot,half,t,fire,off,lock,flash,flicker;
  function vertex(x,y,z,c,a){
    ink.setXYZW(n,c.r,c.g,c.b,a);
    // Give Sella depth priority without moving the burn a pixel off z=0.
    if(z<0&&z>-4.7){
      const eye=camera.position;
      x+=(eye.x-x)*z/eye.z;
      y+=(eye.y-y)*z/eye.z;
    }
    pos.setXYZ(n++,x,y,z);
  }
  // One transverse cut through a stroke. Join to the preceding cut.
  function join(cols){
    const indices=ix.array;
    for(let i=n-cols+1;i<n;i++){
      indices[count++]=i-1-cols;indices[count++]=i-cols;indices[count++]=i;
      indices[count++]=i-1-cols;indices[count++]=i;indices[count++]=i-1;
    }
  }
  function pair(x,y,z,dx,dy,c,a,i){
    vertex(x-dx,y-dy,z,c,a);vertex(x+dx,y+dy,z,c,a);
    if(i)join(2);
  }
  // Project a bone along the view ray onto the sheet behind the actors.
  function anchor(o,z){
    o.getWorldPosition(joint);
    const eye=camera.position;
    joint.sub(eye).multiplyScalar((eye.z-z)/-joint.z).add(eye);
  }
  function gather(D,sun){
    const z=-4.85;
    sun(z,source);
    const u=min(t,lock), fill=smooth(0,.35,u), hold=smooth(.74,lock,u);
    for(let j=0;j<3;j++){
      anchor(j===1?D.line[8]:D.shoulders[j>>1].tip,z);
      const dx=joint.x-source.x,dy=joint.y-source.y,L=max(.2,Math.hypot(dx,dy));
      const bow=(j===0?-1:1)*(j===1?2.7:3.1)*(1-.35*hold);
      const alpha=fill*smooth(.3,2,L)*(1-smooth(0,.13,fire));
      for(let layer=0;layer<3;layer++){
        for(let i=0;i<=24;i++){
          const r=i/24*smooth(.02,.4,u),k=sin(PI*r);
          const bend=k*(bow+.55*sin(6*r-7*u+j)*(1-hold));
          const x=source.x+dx*r-dy/L*bend,y=source.y+dy*r+dx/L*bend;
          const wave=.5+.5*cos(r*10-u*18+j);
          const w=(.066+(1-r)*1.24)*(.62+.78*wave*wave)*(1-.21*hold);
          const d=w*(layer===0?1:layer===1?.83:.44);
          pair(x,y,z+.012*(3*j+layer),-dy/L*d,dx/L*d,layer===0?coral:layer===1?gold:white,
            alpha*(layer===0?.89:layer===1?.95:1)*smooth(.1,.34,r),i);
        }
      }
    }
  }
  // Stretch the two webs out to the fingers. The wrist is the high
  // point of each fan, the last two fingers meet under the breast.
  function glass(D){
    const fill=smooth(.65,.91,t)*(1-smooth(0,.13,off));
    const radius=4.8+.26*D.kick;
    const burn=smooth(.36,lock,t)*(1-smooth(0,.12,off))*(1-.65*flicker);
    for(let side=-1;side<=1;side+=2){
      const theta=.79+side*D.bank, span=theta+PI/2;
      const wx=fx+side*radius*cos(theta),wy=fy+radius*sin(theta);
      // The panes grow in from their scalloped outer edges.
      for(let j=0;j<6;j++){
        for(let i=0;i<=4;i++){
          const a=(j+i/4)/6*PI-PI/2;
          const scoop=sin(i*PI/4),r=radius-.065*scoop;
          for(let l=0;l<=4;l++){
            const h=l/4;
            const hot=smooth(.95,1.2,burn+h*.9);
            pigment.copy(shade).lerp(firelight,.23+.56*scoop+.15*h)
              .lerp(j%2?gold:lemon,hot*(.42+.42*scoop));
            vertex(fx+side*cos(a)*r*h,fy+sin(a)*r*h,-4.55,pigment,fill);
          }
          if(i)join(5);
        }
      }
      for(let j=1;j<=4;j++){
        const a=theta-span*j/4;
        for(let layer=0;layer<2;layer++){
          for(let i=0;i<=10;i++){
            const r=i/10,bow=.33*sin(PI*r);
            const x=lerp(wx,fx+side*radius*cos(a),r)+side*bow;
            const y=lerp(wy,fy+radius*sin(a),r);
            const w=(.12-.08*r)*(1-layer*.56);
            pair(x,y,-4.5+.02*layer,w,0,layer?gold:wine,fill,i);
          }
        }
      }
      // A blade of light at each knuckle, tapering to the next.
      for(let layer=0;layer<4;layer++){
        for(let i=0;i<=36;i++){
          const p=i/36,a=PI*(.5-p);
          const cut=sin(PI*(i%6)/6);
          const r=radius-.065*cut;
          const w=(.052+.155*cut+.08*sin(PI*p))*(1-.27*layer);
          const edge=smooth(.64,.90,t)*(1-smooth(0,.12,off));
          const x=side*cos(a),y=sin(a);
          pair(fx+x*r,fy+y*r,-3.22+layer*.018,x*w,y*w,
            layer===0?wine:layer===1?coral:layer===2?gold:white,edge*(layer<2?1:burn),i);
        }
      }
    }
  }
  // One translucent wedge. Its broad end draws in until the spot locks.
  function focus(){
    const k=smooth(.26,lock,t),a=smooth(.25,.68,t)*(.35+.65*k);
    for(let layer=0;layer<3;layer++){
      const radius=(5.44-2.37*k)*(layer===0?1:layer===1?.958:.62);
      for(let i=0;i<=6;i++){
        const u=i/6,x=lerp(foot,fx,u),y=lerp(base,fy,u);
        const w=lerp(.08,radius,u);
        const opacity=(layer===0?.40:layer===1?.38:.40)*a*(1-smooth(.52,1,u));
        pair(x,y,-.55+.01*layer,w,0,layer===0?coral:layer===1?lemon:white,opacity,i);
      }
    }
  }
  // Straight rays below the lens. One quadratic fillet joins the
  // diverging sides to the vertical 3 m strike on the road.
  function pour(){
    const knee=base+3.06,blend=1.05,top=fy-knee-.5*blend;
    for(let layer=0;layer<4;layer++){
      for(let i=0;i<=44;i++){
        const y=i<=14?lerp(base-.12,knee,i/14):lerp(knee,fy,(i-14)/30);
        const d=max(0,y-knee),h=(d<blend?d*d/(2*blend):d-.5*blend)/top;
        const u=(y-base+.12)/(fy-base+.12);
        const cut=1-smooth((1-u)*.13,.089+(1-u)*.13,off);
        const mid=lerp(foot,fx,h),w=(half+h*(3.25+flash*.79))*cut;
        for(let a=-1;a<=1;a+=2){
          const p=1.62*y+fire*21+a*3.7;
          const crest=.5+.5*sin(p+1.4*sin(.53*p+a));
          const licks=crest*crest*crest;
          const r=layer===0?1:layer===1?.88:layer===2?.68+.13*licks:
            .29+.22*licks+.18*flash-.26*flicker;
          const edge=((layer===0?0:.068)+.09*h)*(licks+.22*sin(p*2.7));
          const x=mid+a*(r*w+cut*edge);
          const alpha=(1-smooth(.76,1,u))*cut*(1-flicker*.63);
          vertex(x,y,-.51+layer*.01,layer===0?wine:layer===1?coral:layer===2?gold:white,alpha);
        }
        if(i)join(2);
      }
    }
  }
  // Scorched boards. Backtrack along the crawl, allowing for the
  // acceleration from rest. Draw at the actual height of each plank.
  function road(q){
    const v=(q.v||0)*S,dir=v<0?-1:1;
    const age=min(.6-off,max(0,fire-off)), ramp=abs(v)/(420*S);
    const tail=abs(v)*min(age,max(0,fire-off-ramp*.5));
    const dim=1-smooth(.09,BEAM.lens.rest,off);
    for(let i=0;i<24;i++){
      const x0=(Math.floor(foot/.32)-6*dir-12+i)*.32;
      const back=(foot-x0)*dir;
      const heat=dim*(1-smooth(.04,half,max(-back,back-tail)))*(1-smooth(.02,.6,off+max(0,back-half)/max(.1,abs(v))));
      if(heat<=0)continue;
      for(let j=0;j<3;j++){
        const d=(1.68+.21*sin(x0*19))*heat**.35*(1-j*.33);
        const c=j===0?coral:j===1?gold:lemon;
        for(let l=-1;l<=1;l+=2){
          const x=x0+l*.15;
          const y=Y(floorAt(x/S))+.06+j*.008;
          vertex(x,y,-d,c,heat);vertex(x,y,d,c,heat);
          if(l>0)join(2);
        }
      }
    }
  }
  function splash(){
    const a=(1-smooth(.07,.31,off))*(1-.5*flicker);
    for(let j=0;j<8;j++){
      const side=j%2?1:-1,r=(fire*2.35+j*.386)%1;
      const x=foot+side*(half*.55+(1.27+.85*flash)*r);
      const y=base+.12+4*r*(1-r)*(.6+1.23*flash+.54*cos(4*j));
      const l=.34*(1-r)*(1+flash),h=l*(1.3-2*r);
      for(let k=0;k<2;k++){
        const d=(1-.48*k)*a;
        const c=k?white:coral;
        pair(x-side*l*d,y-h*d,-.39+.01*k,0,0,c,a,0);
        pair(x,y,-.39+.01*k,-h*d*.42,side*l*d*.42,c,a,1);
        pair(x+side*l*d,y+h*d,-.39+.01*k,0,0,c,a,2);
      }
    }
    for(let j=0;j<3;j++){
      for(let i=0;i<=36;i++){
        const r=i/18-1,x=foot+r*(1.86+flash*.82)*(1-j*.12);
        const y=Y(floorAt(x/S))+.055;
        const spike=(.5+.5*cos(r*22+fire*13))**4;
        const h=a*(1-j*.25)*(1-r*r)*(.3+.81*spike+.86*flash);
        pair(x,y+h*.5,-.41+j*.008,0,h*.5,j===0?coral:j===1?gold:white,a,i);
      }
    }
  }
  return function beam(dt,now,D,sun){
    sheet.visible=false;
    const b=boss,q=b.beam;
    if(state==='dead'||!D?.root.visible||q?.kind!=='lens'||q.t<=0||b.phase!==2||
      (b.mode!=='beamWarn'&&b.mode!=='beam'))return;
    const B=BEAM.lens;
    n=count=0;
    t=q.t;lock=B.load-B.lock;fire=t-B.load;off=q.out||max(0,fire-B.fire);
    flash=1-smooth(0,.22,fire);
    const left=B.fire-fire;
    flicker=smooth(.4,.13,left)*(.6+.4*cos(47*left));
    foot=X(q.spot);half=B.half*S;base=Y(floorAt(q.spot))+.045;
    anchor(D.shoulders[D.lensHeart].heart,0);fx=joint.x;fy=joint.y;
    if(t>.02&&fire<.13)gather(D,sun);
    if(t>.64&&off<.13)glass(D);
    if(fire<0){
      if(t>.22)focus();
    }else{
      road(q);
      if(off<.22)pour();
      if(off<.31)splash();
    }
    if(!count)return;
    g.setDrawRange(0,count);
    pos.needsUpdate=ink.needsUpdate=ix.needsUpdate=true;
    sheet.visible=true;
  };
}
