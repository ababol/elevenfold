import {wide,tall} from './places.js';
import {NOTES} from './song.js';

export function night(c,base,model,camp,banjo){
  const {T,group,camera}=c, at=new T.Object3D(), tint=new T.Color(), owned=[];
  const smooth=T.MathUtils.smoothstep;
  function batch(g,m,n){
    const o=new T.InstancedMesh(g,m,n);
    o.frustumCulled=false; o.setColorAt(0,tint);
    group.add(o);
    owned.push(o);
    return o;
  }
  let shell;
  model.traverse(o=>{if(o.isMesh)shell=o.geometry;});
  const wick=model.getObjectByName('flame').position.y;
  const lamps=batch(shell,new T.MeshBasicMaterial({vertexColors:true}),12);
  const brass=new T.Color(), light=new Float32Array(12), lit=new Uint8Array(12);
  // One soft footprint on the lawn and a narrow heart inside the paper.
  function glow(n){
    return batch(new T.PlaneGeometry(),new T.ShaderMaterial({
      depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 v; varying vec3 hue;
        void main(){v=uv*2.-1.;hue=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v; varying vec3 hue;
        void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(hue*a*a,1.);}`
    }),n);
  }
  const flames=glow(12), pools=glow(12);
  const seats=[], stage=[];
  let aspect, timer=0;
  function layout(){
    if(aspect===camera.aspect)return;
    aspect=camera.aspect;
    const phone=aspect<=1.2, row=phone?tall:wide;
    for(let i=0;i<12;i++){
      const {x,z,turn,scale}=row[i];
      const spread=phone?Math.min(2.26,aspect/.462):1;
      const X=phone?2.66+(x-2.66)*spread:x;
      const k=scale*spread;
      seats[i]={x:X,z,turn,scale:k};
      const lamp=stage[i]=new T.Vector3(base+X,.008,z+.54*k);
      at.position.copy(lamp); at.rotation.set(0,turn*.38,0); at.scale.setScalar(1);
      at.updateMatrix();lamps.setMatrixAt(i,at.matrix);
    }
    lamps.instanceMatrix.needsUpdate=true;
  }
  function dot(o,i,x,y,z,w,h,power,flat=false){
    at.position.set(x,y,z);
    at.rotation.set(flat?-Math.PI/2:0,0,0);
    at.scale.set(w,h,1);at.updateMatrix();
    o.setMatrixAt(i,at.matrix);o.setColorAt(i,tint.setRGB(power,.49*power,.135*power));
  }
  // Window positions in the castle's front elevation. Use the same bob as
  // the tower and project onto a plane just in front of its stonework.
  const panes=[[-5,42],[4,60],[11,29],[-12,36],[6,52],[-9,27],[2,39],
    [13,35],[-5,54],[1,19],[-14,30],[7,44],[-1,33],[11,21]];
  const sparks=glow(10), embers=glow(6), windows=glow(4);
  const origins=Array.from({length:10},()=>new T.Vector3());
  const wickPoint=banjo.joints.strum;
  let previous=-1;
  function notes(t,h){
    const end=h.index, castle=c.W.castle, size=castle.scale.x;
    if(previous!==end && end)wickPoint.localToWorld(origins[(end-1)%10].set(0,0,.045));
    previous=end;
    let strings=0, coals=0, answers=0;
    for(let i=end-1;i>=Math.max(0,end-10);i--){
      const b=NOTES[i][0], high=NOTES[i][1], age=t-b/1.5;
      if(age>4)break;
      if(b>=110 && b<126){
        if(age>1.17)continue;
        const w=panes[i%14], k=.81, a=castle.position, eye=camera.position;
        const f=smooth(age,0,.096)*(1-smooth(age,.18,1.17));
        dot(windows,answers++,eye.x+k*(a.x-eye.x+w[0]*size),eye.y+k*(a.y-eye.y+w[1]*size),
          eye.z+k*(a.z-eye.z),size*6,size*8,1.12*f);
      }else if(b>=64 && b<=78){
        if(high<.75 || age>1.13)continue;
        for(let j=0;j<3;j++){
          const a=camp.position, r=age/(.84+.14*j);
          dot(embers,coals++,a.x+.13*(j-1)*r+.056*Math.sin(5*r+j*2),.42+r*(.29+j*.076),a.z+.06,
            .048,.072,.85*(1-smooth(r,.29,1)));
        }
      }else{
        const a=origins[i%10], r=age/4;
        const drift=.65+.22*Math.sin(i*2.7), f=smooth(r,0,.052)*(1-smooth(r,.39,1));
        dot(sparks,strings++,a.x+r*drift+.104*Math.sin(6*r+i)*Math.min(1,r*5),
          a.y+(.83+.9*high)*(1.55*r-.55*r*r),a.z+.065-.36*r,.069,.081,.81*f);
      }
    }
    sparks.count=strings;embers.count=coals;windows.count=answers;
    for(let i=3;i<owned.length;i++){
      const o=owned[i];
      if(o.count)o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;
    }
  }
  function update(dt,t,h){
    layout();
    notes(t,h);
    timer-=dt;
    if(timer<=0){
      const joined=c.joined();
      for(let i=0;i<12;i++)lit[i]=joined.includes(i+1)?1:0;
      timer=.75;
    }
    for(let i=0;i<12;i++){
      const a=stage[i], k=light[i]=Math.max(0,Math.min(1,light[i]+(lit[i]?dt:-dt)/1.52));
      const f=smooth(k,0,1)*(.95+.05*Math.sin(t*4.2+i*11));
      lamps.setColorAt(i,brass.setRGB(.28+1.85*f,.29+.65*f,.42-.09*f));
      dot(flames,i,a.x,a.y+wick+.012,a.z+.061,.105,.164,1.15*f);
      dot(pools,i,a.x,.018,a.z,.72,.68,.44*f,true);
    }
    lamps.instanceColor.needsUpdate=true;
    flames.instanceMatrix.needsUpdate=pools.instanceMatrix.needsUpdate=true;
    flames.instanceColor.needsUpdate=pools.instanceColor.needsUpdate=true;
  }
  return {seats,light,sparks,windows,embers,update,end(){
    for(const o of owned){o.dispose();o.material.dispose();if(o.geometry!==shell)o.geometry.dispose();}
  }};
}
