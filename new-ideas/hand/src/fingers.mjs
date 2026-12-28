// Sample the finished pose, including transitions, rather than individual keys.
import {T, root, f, pose, attacks, reach} from './rig.mjs';
const up=new T.Vector3(), start=new T.Vector3(), end=new T.Vector3();
let silver;
f.coat=amount=>{ silver=amount; };
const dt=1/60;
let samples=0, upright=0, failed=0, worst=0;
function sample(phase,t,flash,mode) {
  pose(f,{phase,t,flash,mode,bloom:0,x:0});
  root.updateMatrixWorld(true);
  up.set(0,1,0).transformDirection(root.matrixWorld);
  const standing=up.y>0;
  // Compare all three hinge bends. Finger length and lateral spread don't count as curl.
  const [ring,middle,index]=f.digits.slice(1,4);
  const excess=Math.max(...middle.map((joint,k)=>
    Math.max(ring[k].rotation.x,index[k].rotation.x)-joint.rotation.x));
  // Check the silhouette in front elevation too, including tipped and inverted poses.
  // Measure each finger's visible reach along the projected wrist axis in its own lengths.
  up.z=0; up.normalize();
  const lengths=[1,2,3].map(i=>{
    const [a,b,c]=f.digits[i];
    // Blade growth travels from cuff to tips. Use the same tip band as quicksilver().
    const band=.64*Math.min(1,(a.position.y+b.position.y+c.position.y+reach[i]+3)/12);
    const u=Math.min(1,Math.max(0,(silver-band)/.36)), blade=u*u*(3-2*u);
    const tip=reach[i]+1.94*blade;
    const length=(b.position.y+c.position.y+tip)*a.scale.y;
    a.getWorldPosition(start);
    c.localToWorld(end.set(-.32*blade,tip,0));
    return end.sub(start).dot(up)/length;
  });
  const lead=lengths[1]-Math.max(lengths[0],lengths[2]);
  worst=Math.max(worst,lead);
  samples++;
  if(standing) upright++;
  // Reject even one hinge violation upright, or a middle finger projecting
  // over a tenth of a digit beyond both neighbours in any orientation.
  if(!Number.isFinite(excess+lead) || (standing && excess>1e-8) || lead>.1) {
    if(failed++<6) console.log({phase,t,flash,mode,excess,lead});
  }
}
for(const [i,q] of attacks.entries()) {
  // Include the unhit release in each phase. Try a hit at every possible
  // tick of its opening, including hits that recoil into the closing motion.
  for(let n=0;n<=Math.ceil((q.release+1)/dt);n++) {
    const t=n*dt;
    sample(i+1,t,0,'guard');
    if(i && t<.48) sample(i+1,t,.48-t,'rise');
    for(let age=0;age*dt<.48;age++) {
      const hit=(n-age)*dt;
      if(hit>=q.open && hit<q.release) sample(i+1,t,.48-age*dt,'jam');
    }
  }
}
for(let n=0;n<=4/dt;n++) sample(3,n*dt,Math.max(0,.48-n*dt),'farewell');
console.log({samples,upright,failed,maxProjectedLead:worst});
if(failed) process.exitCode=1;
