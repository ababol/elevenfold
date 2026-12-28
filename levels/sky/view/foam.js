// A foot gathers a crest of the cloud road, which slowly unravels behind it.
import * as T from 'three';
import {S,X,Y,lerp,clamp01,rnd} from './kit.js';
import {HILLS,uHills} from './hills.js';
import {debug} from './view.js';
import {CLOUD_LIGHT} from './land-cloud.js';

const count=64, STEP=0, TUFT=1, AIR=2, CUSHION=3;

// A small bank of five heads. Bake the normals and the shadow from higher
// neighbours once. Each head melts away at its own height along the foot.
function crest(){
  const w=128,h=80,d=new Float32Array(w*h),pixels=new Uint8Array(4*w*h);
  function lobe(x,y,r,z){
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const a=r*r-(x-i)**2-(y-j)**2;
      if(a<=0)continue;
      const k=i+j*w,v=z+Math.sqrt(a),s=Math.max(0,1-Math.abs(d[k]-v)/7);
      d[k]=Math.max(d[k],v)+1.75*s*s;
    }
  }
  lobe(29,36,23,-2);
  lobe(55,46,29,-1);
  lobe(89,40,25,0);
  lobe(108,29,16,2);
  lobe(66,29,21,10);
  // A pair of shallow shoulders, just enough to break up the roundest edges.
  lobe(36,48,13,3);
  lobe(82,53,13,5);
  for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){
    const k=j*w+i,v=d[k],p=4*k;
    pixels[p]=pixels[p+1]=128;
    if(!v)continue;
    const x=d[k-2]-d[k+2],y=d[k-2*w]-d[k+2*w],s=124/Math.hypot(x,y,4.6);
    let shade=0;
    for(let a=3;a<=18&&j+a<h;a+=3){
      const above=k+a*w;
      shade=Math.max(shade,(d[above]-v)/(a+3));
    }
    const foot=9+4*Math.sin(i*.154)+2*Math.cos(i*.236);
    const fade=clamp01((j-foot)/23);
    pixels[p]=128+s*x;pixels[p+1]=128+s*y;
    pixels[p+2]=255*clamp01(shade);
    pixels[p+3]=255*clamp01(v/10)*fade*fade*(3-2*fade);
  }
  const t=new T.DataTexture(pixels,w,h);
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

function foamBatch(scene,cloud) {
  const plane=new T.PlaneGeometry(2,2,4,1), g=new T.InstancedBufferGeometry();
  g.setIndex(plane.index);
  g.setAttribute('position',plane.attributes.position);
  const at=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const shape=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('at',at);g.setAttribute('shape',shape);
  const m=new T.ShaderMaterial({name:'Foot foam',transparent:true,depthWrite:false,
    uniforms:{uHills,head:{value:crest()},night:cloud.night,red:cloud.red,disc:cloud.disc,dusk:cloud.dusk},
    vertexShader:`
      ${HILLS}
      attribute vec4 at,shape;
      varying vec2 uvHead;
      flat varying vec3 fade;
      void main(){
        float t=at.w, size=shape.x, kind=shape.y, side=shape.z, variant=sign(shape.w);
        float seed=abs(shape.w)-1.;
        float drift=t*(2.-t), width,height,lift,opacity,split=0.;
        vec2 q=position.xy;
        uvHead=.5+.5*vec2(q.x*variant,q.y);
        vec3 p=at.xyz;
        if(kind<.5){
          // The boot pushes a low crest in front of the sole. It fills out
          // behind the heel and parts into two lifting wisps as it thins.
          float open=smoothstep(0.,.116,t);
          float rest=smoothstep(.11,.79,t);
          split=smoothstep(.34,.72,t);
          width=size*(.47+.45*open+.53*rest);
          height=min(size,1.46)*(.265+.337*open-.366*rest);
          // Vary which outer heads crest high enough to clear the surface.
          float flank=q.x*variant;
          float tuck=smoothstep(.5,.94,seed)*max(flank,0.)+smoothstep(.64,1.,seed)*max(-flank,0.);
          height*=1.-.26*tuck;
          lift=.012+.069*drift+.144*split;
          lift+=size*q.x*open*(.022*variant-.039*side*drift);
          p.x-=side*size*(.34*drift+(.015+.13*seed*drift)*open*q.y);
          p.z+=.19;
          opacity=1.-smoothstep(.25,.97,t);
        }else if(kind<1.5){
          float pull=smoothstep(0.,.24,t);
          width=.42+.17*pull-.21*t;
          height=.21+.49*pull-.45*t*t;
          lift=.035+.155*drift;
          p.x+=side*.094*pull*q.y;
          p.z+=.13;
          opacity=1.-smoothstep(.29,1.,t);
        }else if(kind<2.5){
          float open=smoothstep(0.,.18,t);
          width=.51+.54*open+.19*t;
          height=.21+.32*open-.28*t*t;
          lift=-.16+.1*drift;
          p.x-=side*.18*drift;
          opacity=1.-smoothstep(.44,1.,t);
        }else{
          float open=smoothstep(0.,.22,t);
          float rest=smoothstep(.24,1.,t);
          p.x+=size*side*(.14+.29*open-.16*rest);
          width=size*(.55+.52*open-.19*rest);
          height=size*(.19+.44*open-.46*rest);
          lift=.018+.035*open*side*q.x;
          p.z+=.17-.33*open;
          opacity=1.-smoothstep(.36,1.,t);
        }
        p.x+=width*.5*q.x;
        if(at.y<.01&&(kind<1.5||kind>2.5))p.y=hillY(p.x);
        p.y+=lift+height*(uvHead.y-.15);
        fade=vec3(opacity,variant,split);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      ${CLOUD_LIGHT}
      uniform sampler2D head;
      varying vec2 uvHead;
      flat varying vec3 fade;
      void main(){
        vec2 uv=uvHead;
        float part=fade.z;
        uv.y+=part*(.11*sin(8.*uv.x)+.034);
        vec4 m=texture2D(head,uv);
        float gap=1.-smoothstep(.03,.24,abs(uv.x-.52));
        float a=m.a*fade.x*(1.-part*gap);
        vec2 slope=m.rg*2.-1.;
        float light=.436+.82*slope.y+.15*disc.x*fade.y*slope.x-.33*m.b;
        vec3 colour=cloudColour(light);
        float day=(1.-night)*(1.-dusk);
        colour=mix(colour,vec3(.245,.264,.51),.6*day*(1.-smoothstep(.04,.33,light)));
        colour=mix(colour,vec3(1.,.99,.972),day*smoothstep(.57,.84,light));
        // The last shaded folds sink into the bank.
        a*=.52+.48*smoothstep(.16,.37,uv.y);
        gl_FragColor=vec4(colour,a);
      }`});
  const mesh=new T.Mesh(g,m);
  mesh.layers.set(1);mesh.userData.span3=[-2,2];mesh.frustumCulled=false;
  mesh.renderOrder=2; // The transparent folds on the hill are behind its crest.
  mesh.visible=false;scene.add(mesh);
  return {mesh,at,shape};
}

function walker() {
  return {left:new T.Vector3(),right:new T.Vector3(),ready:false,surface:null,ground:false,landing:null,
    x:0,y:0,double:false,speed:0,phase:0,run:0,face:1};
}
export function createFoam(o) {
  const {mesh,at,shape}=foamBatch(o.scene,o.W.cloud.uniforms);
  const pool=Array.from({length:count},()=>({age:0,duration:0,x:0,y:0,z:0,force:0,kind:0,side:1,variant:1}));
  const first=walker(),second=walker(),left=new T.Vector3(),right=new T.Vector3();
  let next=0,lastBoss,lastTime;

  function put(kind,x,y,z,force,side,variant,age,duration) {
    const f=pool[next];
    next=(next+1)%count;
    f.x=x;f.y=y;f.z=z;f.force=force;f.kind=kind;f.side=side;f.variant=variant;
    f.age=age;f.duration=duration;
    return f;
  }
  function press(surface,x,z,force,face,age,foot){
    if(surface===GROUND){
      if(handAt(x/S)>0)return;
    }else x=Math.max(X(surface.x),Math.min(x,X(surface.x+surface.w)));
    const y=Y(surface.y);
    if(!foot){
      put(CUSHION,x,y,z,force,-1,1,age,.8);
      return put(CUSHION,x,y,z,force,1,-1,age,.8);
    }
    put(STEP,x,y,z,force*1.4,face,foot*(1+rnd(Math.floor(x*3),17)),age,force>.8?1.4:1);
  }
  function follow(w,h,q,dt) {
    if(!h||q.down||q.dodge>0||q.hurt>.67){w.ready=false;return;}
    const j=h.J,root=h.root.position,speed=Math.abs(q.vx);
    if(w.landing&&w.landing.age>=w.landing.duration)w.landing=null;
    const surface=q.ground&&(q.on===GROUND||RUINS.includes(q.on))?q.on:null;
    // people.js drives the thighs with sine and the knees with cosine at 3/4
    // amplitude. The heel touches .28 radians before the thighs pass. Use the
    // animation's travel to count full cycles between widely spaced poses.
    const stride=q.run*.082/Math.PI;
    const angle=Math.atan2(j.legR.rotation.x-j.legL.rotation.x,
      (j.shinL.rotation.x-j.shinR.rotation.x)*4/3);
    const step=(angle+.28)/Math.PI;
    const phase=speed>20?step+2*Math.round((stride-step)/2):stride;
    left.set(0,-.37,.045).applyMatrix4(j.shinL.matrixWorld);
    right.set(0,-.37,.045).applyMatrix4(j.shinR.matrixWorld);
    if(!w.ready||Math.abs(root.x-w.x)>4+X(q.run-w.run)||Math.abs(root.y-w.y)>4){
      w.double=false;w.landing=null;
    }else if(w.ground&&!q.ground&&q.vy<0&&w.surface){
      const shoe=w.left.y<w.right.y?w.left:w.right;
      if(w.surface!==GROUND||handAt(shoe.x/S)<=0)
        put(TUFT,shoe.x,Y(w.surface.y),shoe.z,1,w.face,w.face,0,.56);
    }else if(!q.ground&&q.flip>0&&!w.double){
      put(AIR,root.x,root.y,root.z,1,q.face,q.face,0,.54);
    }else if(!w.ground&&surface){
      w.landing=press(surface,(left.x+right.x)*.5,(left.z+right.z)*.5,w.double?1:.87,q.face,0,0);
    }else if(surface&&surface===w.surface&&speed>20&&q.catching<=0){
      for(let i=Math.max(Math.floor(w.phase)+1,Math.floor(phase)-4);i<=phase;i++){
        const k=(i-w.phase)/(phase-w.phase),foot=i%2?-1:1;
        const a=foot<0?w.left:w.right,b=foot<0?left:right;
        const pace=clamp01(lerp(w.speed,speed,k)/TUNE.sprint);
        const force=pace*(.9+.2*rnd(i));
        const skipped=phase-w.phase>.8;
        const x=skipped?lerp(w.x,root.x,k)+q.face*.15:lerp(a.x,b.x,k);
        const z=skipped?root.z+.11*foot*q.face:lerp(a.z,b.z,k);
        // Blending out of the air pose can put the same foot down twice.
        if(!w.landing||Math.abs(w.landing.x-x)>.6)
          press(surface,x,z,force,q.face,dt*(1-k),foot);
      }
    }
    w.left.copy(left);w.right.copy(right);w.phase=phase;w.run=q.run;w.speed=speed;w.face=q.face;
    w.x=root.x;w.y=root.y;w.surface=surface;w.ground=q.ground;w.ready=true;
    w.double=!q.ground&&(w.double||q.flip>0);
  }
  return {
    late(dt,time){
      if(lastTime!==undefined&&dt>0)dt=Math.max(0,time-lastTime);
      lastTime=time;
      if(o.fresh||lastBoss!==boss||state!=='play'){
        lastBoss=boss;first.ready=second.ready=false;
        for(let i=0;i<count;i++)pool[i].duration=0;
      }
      for(let i=0;i<count;i++)if(pool[i].age<pool[i].duration)pool[i].age+=dt;
      if(two.on){
        follow(first,debug.hero,two.kits[0].p,dt);
        follow(second,debug.second.hero,two.kits[1].p,dt);
      }else if(debug.second.lone){
        first.ready=false;
        follow(second,debug.second.hero,p,dt);
      }else{
        follow(first,debug.hero,p,dt);
        second.ready=false;
      }
      let n=0;
      for(let i=0;i<count;i++){
        const f=pool[(next+i)%count];
        if(f.age<0||f.age>=f.duration)continue;
        at.setXYZW(n,f.x,f.y,f.z,f.age/f.duration);
        shape.setXYZW(n++,f.force,f.kind,f.side,f.variant);
      }
      mesh.visible=n>0;mesh.geometry.instanceCount=n;
      if(n)at.needsUpdate=shape.needsUpdate=true;
    }
  };
}
