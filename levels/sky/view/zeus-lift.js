// The upturned palm carries the player. Each cross-section shares its top edge with handAt.
import * as T from 'three';
import {KING_SCALE} from './zeus-rig.js';
import {X,S,smooth} from './kit.js';

export function lift(root,halo) {
  const run=HAND.run*S, edge=run+HAND.wide*S, top=HAND.high*S;
  const points=[],indices=[],bands=[], geo=new T.BufferGeometry();
  function pad(rows,part=0) {
    const cuff=part>0,n=cuff?14:10;
    for(let i=0;i<rows.length;i++){
      const [x,z,r,d,up=0]=rows[i], start=points.length/3;
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        bands.push(part);
        const y=cuff?r*Math.cos(a):up+d*(Math.min(.8,Math.cos(a))-.8);
        points.push(x,y,z+r*Math.sin(a));
        const l=start+j, k=start+(j+1)%n;
        if(i)indices.push(l-n,k-n,l,l,k-n,k);
      }
    }
  }
  for(let i=0;i<4;i++){
    const z=i===0?-1.12:i===1?0:(i-1)*.92, x=i===1?0:i===3?1.51:.6;
    pad([[x,z*1.29,.04,.05],[x+.13,z*1.29,.32,.28],[x+.43,z*1.27,.45,.4],
      [Math.max(1.23,x+.46),z*1.25,.45,.42],[Math.max(1.43,x+.48),z*1.24,.46,.43],
      [Math.max(1.68,x+.52),z*1.22,.44,.41],[2.32,z*1.21,.45,.42],
      [2.53,z*1.2,.46,.44],[2.67,z*1.18,.46,.44],[2.86,z*1.17,.45,.42],
      [3.66,z*1.09,.49,.5],[4.04,z*1.04,.5,.53,-.01],[4.28,z,.52,.57,-.028],
      [4.52,z,.51,.56,-.09],[4.84,z,.47,.54,-.16]],-1-i);
  }
  // The heel of the hand meets the rig at the wrist, just past the flat landing.
  pad([[3.66,0,1.42,.09],[4.02,0,1.78,.53],[4.59,0,2.01,.71],[run,0,2.22,.91],
    [7.71,0,2.13,1.05],[8.95,0,1.81,1.01],[edge,0,1.42,.94],
    [edge+.34,-.16,1.17,.92,-.04],[edge+.9,-.35,.86,.72,-.16]]);
  pad([[3.81,-3.29,.07,.07,.71],[4.04,-3.36,.4,.32,.86],[4.47,-3.34,.5,.57,.99],
    [5.24,-3.02,.58,.52,.92],[5.87,-2.62,.65,.63,.74],[run,-2.44,.71,.67,.67],
    [7.02,-1.69,.89,.83,.31],[8.35,-1.13,.91,.89],[9.18,-.72,.57,.7]]);
  // A continuous rim covers the simplified combat cuff in the close-up.
  pad([[0,0,1.08],[.015,0,1.34],[.32,0,1.51],[.35,0,1.51],[.364,0,1.16]],1);
  geo.setAttribute('band',new T.Float32BufferAttribute(bands,1));
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const deploy={value:0}, opening={value:0}, level={value:top}, sleeve={value:new T.Matrix4()};
  const wrist=new T.Vector3(), axis=new T.Vector3(), along=new T.Vector3(1,0,0), turn=new T.Quaternion();
  const palm=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{level,sleeve,deploy,opening},side:T.DoubleSide,
    vertexShader:`
    varying vec3 n,p; varying float rim;
    attribute float band;
    uniform mat4 sleeve;
    uniform float level,deploy,opening;
    // Rotate each phalanx about its own knuckle, from tip towards palm.
    void bend(float joint,float angle){
      vec2 hinge=vec2(joint,level*joint/${run.toFixed(2)}-.41);
      angle*=1.-smoothstep(joint-.38,joint+.38,position.x);
      float a=cos(angle),b=sin(angle);
      mat2 turn=mat2(a,-b,b,a);
      p.xy=hinge+turn*(p.xy-hinge);
      n.xy=turn*n.xy;
    }
    void main(){
      p=position;
      n=normal;
      rim=-1.;
      if(band>.5){
        rim=p.x;
        p.x-=.052*(1.-p.x/.364);
        p.yz*=deploy*${KING_SCALE};
        p=(sleeve*vec4(p,1.)).xyz;
        n=mat3(sleeve)*vec3(n.x*.017,n.yz);
      }else{
        p.y+=level*clamp(p.x/${run.toFixed(2)},0.,1.);
        n.x-=n.y*level/${run.toFixed(2)}*step(p.x,${run.toFixed(2)});
        if(band<-.5 && opening<1.){
          float delay=(-band-1.)*.148;
          float curl=1.-smoothstep(delay,delay+.55,opening);
          if(position.x<1.81)bend(1.43,.91*curl);
          if(position.x<3.05)bend(2.67,1.19*curl);
          if(position.x<4.66)bend(4.28,1.03*curl);
        }
        // The heel follows the cuff even while the fingers are opening.
        p.z*=.74;
        p=sleeve[3].xyz+deploy*(p-vec3(${(edge+.31).toFixed(2)},level-.86,-.15));
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 n,p; varying float rim;
    void main(){
      vec3 N=normalize(n);
      float l=dot(N,normalize(vec3(-.62,.92,-.22)));
      if(rim>=0.){
        float edge=min(rim,.364-rim);
        float trim=max(1.-smoothstep(.046,.052,edge),1.-smoothstep(.004,.009,abs(edge-.073)));
        float glint=pow(max(0.,dot(N,normalize(vec3(.16,.52,.91)))),18.);
        vec3 gold=mix(vec3(.38,.119,.039),vec3(1.48,.76,.17),smoothstep(-.45,.64,l));
        vec3 blue=mix(vec3(.032,.025,.061),vec3(.132,.156,.23),smoothstep(-.3,.77,l));
        gl_FragColor=vec4(mix(blue,gold,trim)+vec3(1.,.79,.35)*glint*(.17+1.6*trim),1.);
        return;
      }
      float key=dot(N,normalize(vec3(-.57,.96,.46)));
      vec3 c=mix(vec3(.145,.039,.079),vec3(.776,.249,.129),.33+.58*smoothstep(-.55,1.,key));
      c+=vec3(.11,.055,.022)*pow(1.-abs(N.z),5.);
      float joint=p.x-.15*p.z*p.z;
      float crease=min(abs(joint-1.42),min(abs(joint-2.67),abs(joint-4.39)));
      c*=1.-.33*exp(-crease*27.)*smoothstep(.15,.64,N.y);
      c*=1.-.17*exp(-abs(p.x+.21*p.z*p.z-8.94)*15.)*max(0.,N.y);
      float d=distance(p.xz,vec2(7.85,-1.78));
      c+=vec3(.61,.34,.12)*smoothstep(.1,.75,N.y)*(exp(-1.1*d*d)+
         .48*exp(-abs(d-1.07)*52.)+.27*exp(-abs(d-1.19)*83.));
      gl_FragColor=vec4(c,1.);
    }`
  }));
  const lamp=halo('#ffe59a',4);
  root.add(palm,lamp);
  palm.frustumCulled=false;
  return (b,y,cloud,j)=>{
    const age=b.long-b.crumble;
    palm.visible=lamp.visible=b.mode==='fallen'&&age>4.26;
    if(!palm.visible)return;
    const x=X(gate.foot-b.x),h=top;
    deploy.value=smooth(4.26,5.51,age);
    opening.value=Math.min(1,(age-5.65)/1.24);
    palm.position.set(x,y,0);
    wrist.setFromMatrixPosition(j.palmR.matrix).multiplyScalar(KING_SCALE);
    axis.setFromMatrixPosition(j.elbowR.matrix).multiplyScalar(KING_SCALE).sub(wrist);
    const length=axis.length();
    turn.setFromUnitVectors(along,axis.normalize());
    sleeve.value.makeRotationFromQuaternion(turn).scale(axis.set(length,1,1)).setPosition(wrist.sub(palm.position));
    lamp.position.set(X(gate.x-b.x),y+h+.35,-1.48);
    lamp.material.opacity=.75*smooth(6.54,7.53,age);
    // The elbow sinks into the moving bank while the entire cuff stays in view.
    y/=KING_SCALE;
    const foot=x/KING_SCALE;
    cloud.put(foot+16.68,.16+.72*y,-.16,5.91,3.52,.12);
    cloud.put(foot+15.88,.05+.72*y,.14,4.52,1.86,-.08);
    if(y>0)for(let i=0;i<18;i++){
      const side=i%2?1:-1,k=smooth(0,3,y);
      const a=i*3.71;
      cloud.put(foot+8+side*(14.7+3*Math.sin(a)),2+i*.68,-8.7+4*Math.sin(i*31),
        (16+4*Math.cos(a))*k,(9+3*Math.sin(i*14))*k,side*.37*Math.cos(a*3),1.14,1.12,1.21);
    }
    for(let i=0;i<10;i++){
      const a=i*1.81;
      cloud.put(foot+(.37+i*1.1)/KING_SCALE,y-.59+.29*Math.sin(a+now),-2.8+Math.cos(a),4.6,2.6,.15*Math.sin(a));
    }
  };
}
