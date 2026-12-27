import {wide,tall} from './places.js';
import {NOTES,drumBeat} from './song.js';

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
  // A moss cap, a narrow trunk and a flared root leave the path open.
  const xyz=[], rgb=[], faces=[], rings=23;
  function vertex(x,y,z,colour,shade){
    xyz.push(x,y,z);
    tint.setHex(colour).multiplyScalar(shade);
    rgb.push(tint.r,tint.g,tint.b);
  }
  for(const [r,y,col] of [[.001,1,0x657553],[.61,1,0x526c48],[.77,.92,0x3e6042],[.71,.78,0x43583d],[.68,.7,0x49403e],[.77,.16,0x473d39],[1.03,-.04,0x354d39]]){
    const first=xyz.length/3;
    for(let i=0;i<rings;i++){
      const a=i*2*Math.PI/rings, v=Math.sin(a*5+.6)+.52*Math.cos(3*a);
      const radius=r*(1+v*.117), n=first+i, m=first+(i+1)%rings;
      vertex(radius*Math.sin(a),y+(y<1?v*.065:0),radius*Math.cos(a),col,1+.25*Math.sin(a*9));
      if(first)faces.push(n-rings,n,m,m,m-rings,n-rings);
    }
  }
  for(let i=0;i<180;i++){
    const a=2.4*i,r=.58+.24*Math.sin(i*31.7),n=xyz.length/3;
    const x=r*Math.sin(a),z=r*Math.cos(a),y=.98-Math.max(0,r-.53)*.58;
    const colour=i%3?0x426940:0x668046;
    vertex(x-.014,y-.07,z,colour,.38);
    vertex(x+.014,y-.07,z,colour,.38);
    vertex(x+.043*Math.sin(i),y+.057+.046*Math.cos(i*.72),z,colour,1);
    faces.push(n,n+1,n+2);
  }
  const turf=new T.BufferGeometry();
  turf.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  turf.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  turf.setIndex(faces);
  const bench=batch(turf,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),12);
  for(let i=0;i<12;i++)bench.setColorAt(i,tint.setHex(0xffffff));
  let aspect, timer=0, fresh=true;
  function layout(){
    if(aspect===camera.aspect)return;
    aspect=camera.aspect;
    const phone=aspect<=1.2, row=phone?tall:wide;
    bench.count=0;
    for(let i=0;i<12;i++){
      const r=row[i], {x,y,z,turn,scale}=r;
      const spread=phone?Math.min(2.28,aspect/(390/844)):1;
      const X=phone?2.66+(x-2.66)*spread:x;
      const k=scale*(phone?Math.min(1.43,Math.sqrt(spread)):1);
      const Y=y*(phone?Math.min(1.43,Math.sqrt(spread)):1);
      seats[i]={...r,x:X,y:Y,scale:k};
      // Lamps stay on the lawn even as the taller seats grow behind them.
      let depth=Math.max(z+.54*k,phone?.49:.32);
      // A closer pair of knees can eclipse a rear lamp. Bring just those
      // lamps forward on the same sightline, including in an empty garden.
      for(let j=0;j<i;j++){
        const front=row[j];
        if(front.row>=r.row)continue;
        if(Math.abs(r.lamp-front.u)<.46*front.ratio+.085)
          depth=Math.max(depth,front.z+.56*seats[j].scale);
      }
      const lens=phone?12:8.95, centre=phone?2.66:0;
      const lamp=stage[i]=new T.Vector3(base+centre+r.lamp*spread*(lens-depth)/(lens-2.225),.008,depth);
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
      }else if(drumBeat(b)){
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
    for(let i=owned.length-3;i<owned.length;i++){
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
    bench.count=0;
    for(let i=0;i<12;i++){
      const a=stage[i], k=light[i]=fresh?lit[i]:Math.max(0,Math.min(1,light[i]+(lit[i]?dt:-dt)/1.52));
      const r=seats[i], growth=smooth(k,0,1);
      // The musicians bring a seat of their own. A stump only lifts those in the rows behind, once their figure is there (guests.js).
      if(k && r.y && c.seated?.(i+1)){
        at.position.set(base+r.x,0,r.z);
        at.rotation.set(0,r.turn,0);
        at.scale.set(.39*r.scale,r.y*growth,.4*r.scale);
        at.updateMatrix();
        bench.setMatrixAt(bench.count++,at.matrix);
      }
      const f=growth*(.95+.05*Math.sin(t*4.2+i*11));
      lamps.setColorAt(i,brass.setRGB(.096+2.034*f,.195+.745*f,.53-.20*f));
      dot(flames,i,a.x,a.y+wick+.012,a.z+.061,.105,.164,1.15*f);
      dot(pools,i,a.x,a.y+.01,a.z,.72,.68,.44*f,true);
    }
    fresh=false;
    bench.visible=bench.count>0;
    if(bench.visible)bench.instanceMatrix.needsUpdate=true;
    lamps.instanceColor.needsUpdate=true;
    flames.instanceMatrix.needsUpdate=pools.instanceMatrix.needsUpdate=true;
    flames.instanceColor.needsUpdate=pools.instanceColor.needsUpdate=true;
  }
  return {bench,seats,stage,light,sparks,windows,embers,update,end(){
    for(const o of owned){o.dispose();o.material.dispose();if(o.geometry!==shell)o.geometry.dispose();}
  }};
}
