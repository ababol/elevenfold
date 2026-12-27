// The upturned palm carries the player. Each cross-section shares its top edge with handAt.
import * as T from 'three';
import {X,S,smooth} from './kit.js';

export function lift(root,halo) {
  const run=HAND.run*S, width=HAND.wide*S, top=HAND.high*S;
  const points=[],indices=[], geo=new T.BufferGeometry();
  function pad(rows) {
    const n=10;
    for(let i=0;i<rows.length;i++){
      const [x,z,r,d,up=0]=rows[i], start=points.length/3;
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        points.push(x,up+d*(Math.min(.8,Math.cos(a))-.8),z+r*Math.sin(a));
        const l=start+j, k=start+(j+1)%n;
        if(i)indices.push(l-n,k-n,l,l,k-n,k);
      }
    }
  }
  for(let i=0;i<4;i++){
    const z=i===0?-1.12:i===1?0:(i-1)*.92, x=i===1?0:i===3?1.51:.6;
    pad([[x,z*1.59,.05,.05],[x+.15,z*1.55,.34,.31],[x+.45,z*1.51,.43,.42],
      [2.7,z*1.38,.45,.44],[3.3,z*1.29,.42,.41],[4.4,z*1.14,.48,.51],[run,z,.49,.59],[run+.45,z,.34,.44]]);
  }
  pad([[5.3,0,1.31,.08],[5.62,0,1.63,.49],[run,0,1.94,.69],[7.3,0,2.1,.91],[8.6,0,1.96,.97],
    [run+width,0,1.55,.88],[10.45,-.58,1.32,.83,-.19],[11.28,-.91,1.21,.87,-.37],[12.32,-1.62,1.2,1.25,-.89],[13.71,-2.61,1.45,1.2,-3.69]]);
  pad([[4.52,-3.43,.04,.045,.58],[4.71,-3.38,.38,.31,.81],[5.05,-3.28,.49,.5,.92],[5.9,-2.93,.53,.47,.77],[6.38,-2.73,.57,.53,.64],[7.39,-1.79,.74,.72,.24],[8.63,-1.26,.94,.87],[9.6,-.86,.52,.68]]);
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const level={value:0}, curl={value:0};
  const palm=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{level,curl},side:T.DoubleSide,
    vertexShader:`
    varying vec3 n,p; uniform float level,curl;
    void main(){
      p=position;
      p.y+=level*clamp(p.x/${run.toFixed(2)},0.,1.);
      float tip=1.-smoothstep(0.,6.,p.x);
      p.y+=curl*tip*tip*3.1+smoothstep(2.,3.2,-p.z)*.46;
      n=normal;
      n.x+=n.y*(curl*tip-.35)*step(p.x,6.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 n,p;
    void main(){
      vec3 N=normalize(n);
      float l=dot(N,normalize(vec3(-.62,.92,-.22)));
      vec3 c=mix(vec3(.24,.052,.066),vec3(1.05,.462,.264),smoothstep(-.54,.87,l));
      c+=vec3(.19,.084,.023)*pow(1.-abs(N.z),5.);
      float joint=p.x-.23*p.z*p.z;
      float crease=min(abs(joint-1.79),min(abs(joint-3.54),abs(p.x-.076*p.z*p.z-5.77)));
      c*=1.-.33*exp(-crease*27.)*smoothstep(.15,.64,N.y);
      if(p.z>1.47 && abs(p.x-4.47)<.193){
        c=vec3(.58,.236,.062)*(.55+.51*l)+vec3(1.,.75,.34)*
          (.5*smoothstep(.11,.18,abs(p.x-4.47))+pow(max(0.,N.y*.85+N.z*.526),15.));
      }
      // The wrist turns under the cloud beyond the walkable palm.
      float cuff=abs(p.x+.26*p.z-10.86);
      if(cuff<.59){
        vec3 metal=cuff>.43 || cuff<.06 ? vec3(1.,.51,.086) : vec3(.092,.074,.133);
        c=metal*(.69+.51*l)+vec3(1.,.71,.32)*pow(max(0.,N.y*.78+N.z*.62),18.);
      }
      float d=distance(p.xz,vec2(7.85,0.));
      c+=vec3(1.24,.71,.24)*smoothstep(.1,.75,N.y)*(exp(-1.1*d*d)+
         .48*exp(-abs(d-1.07)*52.)+.27*exp(-abs(d-1.19)*83.));
      gl_FragColor=vec4(c,1.);
    }`
  }));
  const lamp=halo('#ffe59a',4);
  root.add(palm,lamp);
  palm.frustumCulled=false;
  return (b,y,cloud)=>{
    palm.visible=lamp.visible=b.mode==='fallen'&&b.crumble<=1.4;
    if(!palm.visible)return;
    const x=X(gate.foot-b.x),h=handAt(gate.x)*S;
    level.value=h;
    curl.value=smooth(0,8,y);
    palm.position.set(x,y,0);
    lamp.position.set(X(gate.x-b.x),y+h+.35,.1);
    lamp.material.opacity=.75*h/top;
    // A bank in front of the forearm hides the join as the palm comes through.
    cloud.put(x+13.67,y+.63,.67,5.78,3.54,.12);
    cloud.put(x+12.8,y+.23,.96,4.52,2.52,-.08);
    if(y>0)for(let i=0;i<18;i++){
      const side=i%2?1:-1,k=smooth(0,3,y);
      const a=i*3.71;
      cloud.put(x+8+side*(10.3+4*Math.sin(a)),2+i*.68,-8.7+4*Math.sin(i*31),
        (16+4*Math.cos(a))*k,(9+3*Math.sin(i*14))*k,side*.37*Math.cos(a*3),1.14,1.12,1.21);
    }
    for(let i=0;i<10;i++){
      const a=i*1.81;
      cloud.put(x+5+i*1.18,y-.49+.29*Math.sin(a+now),-2.8+Math.cos(a),4.6,2.6,.15*Math.sin(a));
    }
  };
}
