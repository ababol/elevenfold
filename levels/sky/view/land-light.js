// Portals are eddies of cold air. The gate at the western end is made of sunrise instead.
import {hills,MILLS} from './olympus.js';
import * as T from 'three';
import {shared} from './mat.js';
import {X,rnd} from './kit.js';

export function arches(scene,cloud) {
  const ring=cloud.batch(scene,64),plane=new T.PlaneGeometry(6.7,6.7);
  const swirl=new T.ShaderMaterial({name:'Cloud gate',transparent:true,depthWrite:false,uniforms:{t:shared.uTime,grain:cloud.uniforms.noiseMap},
    vertexShader:`
      varying vec2 p;
      varying vec3 k;
      void main(){
        p=position.xy; k=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying vec3 k;
      uniform sampler2D grain;
      uniform float t;
      void main(){
        float r=length(p);
        if(r>3.32)discard;
        float a=atan(p.y,p.x)+t*.57;
        float n=texture2D(grain,p*.043+t*.006).r;
        float d=r+.08*sin(4.*a)+n*.06;
        float w=sin(a*4.+r*7.+n)*.5+.5;
        float rim=exp(-6.*abs(d-1.91));
        float flow=exp(-24.*abs(d-1.9+.08*cos(a*3.+t*2.)))+pow(w,8.)*.26;
        vec3 c=mix(vec3(.026,.043,.144),vec3(.09,.27,.68),w*.47+.46*r);
        c+=vec3(.26,.65,1.43)*(rim*1.6+flow*2.+exp(-r*3.));
        c=mix(c,vec3(2.,1.3,.46)*(.64+rim*1.9+flow),k.y);
        gl_FragColor=vec4(c+k.x,max(1.-smoothstep(1.95,2.1,r),.7*exp(-2.51*abs(r-2.))));
      }`});
  const light=new T.InstancedMesh(plane,swirl,3),colour=new T.Color(),d=new T.Object3D();
  light.setColorAt(0,colour);scene.add(light);light.frustumCulled=false;
  function one(x,z,hit,warm) {
    for(let i=0;i<19;i++){
      const a=i*6.283/19,r=2.23+.085*Math.cos(i*13.4);
      ring.put(x+r*Math.cos(a),2.2+r*Math.sin(a),z+.23*rnd(i),2.05,1.15+.73*rnd(i,17),warm?5:4,.69,a+1.57);
    }
    d.position.set(x,2.2,z+.34);d.updateMatrix();
    light.setMatrixAt(light.count,d.matrix);light.setColorAt(light.count++,colour.setRGB(hit,warm,0));
  }
  return list=>{
    light.count=ring.mesh.count=0;
    one(-30.8,-3.15,0,1);
    for(const r of list)one(X(r.x),-1.21,r.hit>.15?.67:0,0);
    light.instanceMatrix.needsUpdate=light.instanceColor.needsUpdate=true;
    ring.done();return true;
  };
}

export function streams(scene,W){
  const cloud=W.cloud;
  const places=[[128,5,-11],[141,7,-16],[154,3.8,-8],[168,6,-13],[181,4.7,-9],[195,6.1,-19]];
  const cloudlets=hills(scene,W,12);
  const mat=new T.ShaderMaterial({name:'Dew falls',uniforms:{t:shared.uTime,night:shared.uNight,grain:cloud.uniforms.noiseMap},
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      varying vec2 p;
      varying float seed;
      void main(){
        seed=instanceMatrix[3].x;
        p=uv; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float seed;
      uniform float t,night;
      uniform sampler2D grain;
      void main(){
        float y=p.y;
        float x=(p.x-.5-.14*sin(seed)*(1.-y)*(1.-y))*(.63+.54*y);
        float flow=sign(cos(seed))*t*.071;
        vec2 uv=vec2(x*.24+seed,y*.145+flow);
        vec2 n=texture2D(grain,uv).rg;
        float thread=texture2D(grain,uv*vec2(2.4,.51)).b;
        float f=smoothstep(.22,.85,n.x*.55+thread*.75);
        vec3 c=mix(vec3(.18,.67,.91),vec3(1.4,1.77,1.94),f);
        c+=vec3(1.6,.74,.21)*pow(1.-y,3.)+3.*pow(thread*n.y,7.);
        gl_FragColor=vec4(c*(1.-night*.52),(.27+.67*f)*(1.-smoothstep(.096,.23,abs(x)))*smoothstep(.0,.32,y)*(1.-smoothstep(.93,1.,y)));
      }`});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,places.length),d=new T.Object3D();
  mesh.count=0;
  for(const [x,y,near] of places){
    // A spring beside a mill rises behind it, so that its cloud never cuts into the wall.
    let z=near;for(const m of MILLS)if(Math.abs(x-m.x)<9)z=Math.min(z,m.z-3*m.s);
    const sign=Math.sin(x)<0?-1:1;
    cloudlets.put(x-.8,y+2.3,z-.4,12.5,1,sign);cloudlets.put(x+sign*1.6,y+1.25,z+.21,10,3,sign);
    d.position.set(x,y*.5,z+.49);d.scale.set(3.21,y+.34,1);d.updateMatrix();
    mesh.setMatrixAt(mesh.count++,d.matrix);
  }
  mesh.computeBoundingSphere();scene.add(mesh);cloudlets.done();
}
