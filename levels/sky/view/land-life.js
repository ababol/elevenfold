// Star flowers root at the cloud line and open as a fold lifts them.
import * as T from 'three';
import {shared,PHONE} from './mat.js';
import {X,Y,rnd} from './kit.js';
import {uHills,HILLS} from './hills.js';
export function meadow(scene,night) {
  const pos=[],col=[],indices=[];
  function leaf(x,y,a,h,r,w,c,d) {
    const v=pos.length/3,dx=Math.cos(a),dz=Math.sin(a);
    pos.push(x,y,0,x+dx*r*.38-dz*w,y+h*.63,dz*r*.38+dx*w,
      x+dx*r*.38+dz*w,y+h*.57,dz*r*.38-dx*w,x+dx*r,y+h,dz*r);
    col.push(...c,...d,...c,...d);
    indices.push(v,v+1,v+2,v+2,v+1,v+3);
  }
  // A fan of short leaves and two whorls of luminous petals share one mesh.
  for(let i=0;i<5;i++)leaf(0,-.045,i*2.39,.12+rnd(i,2)*.17,.23,.034,[.075,.068,.122],i%2?[.16,.32,.32]:[.5,.242,.19]);
  leaf(0,0,0,.61,.09,.014,[.29,.156,.13],[1.45,.75,.22]);
  for(let i=0;i<8;i++){
    const inner=i%2;
    leaf(.09,.585,i*.7854,inner?.179:.103,inner?.139:.214,.072,[3.45,1.77,.57],[5.3,4.9,3.91]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);
  const player=new T.Vector2(),swap=new T.Matrix4();
  let total=0,dayCount=0;
  const mat=new T.ShaderMaterial({name:'Star flowers',vertexColors:true,side:T.DoubleSide,uniforms:{t:shared.uTime,night,uHills,player:{value:player}},
    vertexShader:`
    ${HILLS}
    uniform vec2 player;
    uniform float t,night;
    centroid varying vec3 c;
    void main(){
      vec3 at=instanceMatrix[3].xyz;
      float h=at.y>2.?0.:hillY(at.x),d=at.x-player.x;
      float open=smoothstep(.02,.62,night);
      // Test by location since the phone can reorder the visible instances.
      bool day=at.z<0. && at.x<237. && mod(floor(at.x)+1.,6.)==0.;
      float bloom=mix(day?.82:0.,1.,open);
      vec3 v=position;
      if(v.y>.56)v.xz=(v.xz-vec2(.09,0.))*(.94+.49*smoothstep(0.,2.,h))+vec2(.09,0.);
      if(v.y<.35)v.xz*=.84+.37*sin(at.x*14.);
      v.x+=v.y*v.y*(.18*sin(t*1.7+at.x*4.)+.64*player.y*exp(-2.*d*d));
      vec3 q=(instanceMatrix*vec4(v*bloom,1.)).xyz;
      q.y+=h*(1.-smoothstep(.22,2.38,abs(at.z)));
      c=color*mix(vec3(1.),vec3(.39,.48,.85),night*step(color.r,1.))*(1.+h*.23);
      c*=mix(vec3(.64,.69,.78),vec3(1.),open);
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }`,
    fragmentShader:'centroid varying vec3 c;void main(){gl_FragColor=vec4(clamp(c,0.,5.),1.);}'});
  const m=new T.InstancedMesh(g,mat,768),d=new T.Object3D();
  // The blooms stay on the bank, out of the reflection pass.
  m.layers.set(1);scene.add(m);m.frustumCulled=false;
  function lily(x,y,z,s,turn,day=false){
    d.position.set(x,y,z);d.rotation.y=turn;d.scale.setScalar(s);
    d.updateMatrix();
    // A few daytime lilies lead the batch. At night draw the full meadow.
    if(day&&dayCount<m.count){
      m.getMatrixAt(dayCount,swap);
      m.setMatrixAt(m.count,swap);
    }
    m.setMatrixAt(day?dayCount++:m.count,d.matrix);
    m.count++;
  }
  return {
    plant(x,r){
      m.count=dayCount=0;
      for(const l of RUINS){
        const mid=X(l.x+l.w/2);
        if(Math.abs(x-mid)>r)continue;
        for(let i=0;i<5;i++){
          const side=i<3?-1:1;
          lily(mid+side*(X(l.w)*.46-.31*(i%3)),Y(l.y)-.025,.18+.18*rnd(l.x,i),.62+.5*rnd(i,l.x),i*2.35);
        }
      }
      for(let j=Math.floor(x-r);j<x+r;j++){
        const density=(j>237?.21:.7)*(PHONE?.86:1);
        if(rnd(j,33)>density||rnd(Math.floor(j/2),84)<.2)continue;
        const bank=rnd(j,17)>.56;
        for(let i=0;i<(bank?3:2);i++){
          const pick=rnd(j,i+7),shore=bank?i!==2:i===1;
          const along=j+.34*i+.19*rnd(j,i);
          if(!shore&&Math.abs(along-X(LEVEL.merchant))<3)continue;
          const day=!shore&&j<237&&(j+1)%6===0;
          lily(along,shore?-.09:.045,shore?2.29:-1.05-rnd(j,4)*.64,
            (shore?.81:1.09)*(.59+pick*.82),rnd(i,j)*6.28,day);
        }
      }
      total=m.count;
      m.count=night.value>.02?total:dayCount;
      m.instanceMatrix.needsUpdate=true;
    },
    pass(){m.count=night.value>.02?total:dayCount;player.set(X(p.x),Math.max(-1,Math.min(1,p.vx/120)));}
  };
}

