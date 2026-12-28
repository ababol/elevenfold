// The same forged lightning in his fist, in flight, in the cloud and overhead.
import * as T from 'three';
export function forge(root){
  // Two edges at every turn. Wrap a twelve-sided bevel around the white vein.
  const turns=[[0,-.076,0,-.076],[-.018,.366,.229,.543],[-.219,.281,.024,.455],
    [-.021,.674,.208,.857],[-.208,.598,.039,.759],[.052,1.052,.052,1.052]];
  const profile=[[0,0,0],[.072,.66,1],[.18,.88,2],[.39,1,3],[.58,1,3],
    [.76,.88,2],[.918,.66,1],[1,0,0],[.91,-.76,1],[.72,-1,2],[.28,-1,2],[.09,-.76,1]];
  const pos=[],band=[],index=[],n=profile.length;
  for(let i=0;i<turns.length;i++){
    const [x,y,a,b]=turns[i];
    for(let j=0;j<n;j++){
      const [k,h,c]=profile[j], o=i*n+j, q=i*n+(j+1)%n;
      pos.push(x+(a-x)*k,y+(b-y)*k,i&&i<5?.068*h:0);
      band.push(c);
      if(i)index.push(o-n,q-n,o,q-n,q,o);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('band',new T.Float32BufferAttribute(band,1));
  geo.setIndex(index);
  const mesh=new T.InstancedMesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute float band;
      varying float metal;
      varying vec3 v;
      void main(){
        metal=band;
        vec4 p=instanceMatrix*vec4(position,1.);
        v=p.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      varying float metal;
      varying vec3 v;
      void main(){
        vec3 n=normalize(cross(dFdx(v),dFdy(v)));
        float l=dot(n,normalize(vec3(-.5,.87,.41)));
        vec3 c=mix(vec3(.019,.013,.079),vec3(.083,.067,.21),.5+.5*l);
        vec3 amber=mix(vec3(.41,.084,.013),vec3(1.47,.73,.106),smoothstep(-.68,.64,l));
        c=mix(c,amber,smoothstep(1.09,1.42,metal));
        c+=vec3(.92,.64,.34)*pow(max(0.,dot(n,normalize(vec3(-.41,.7,.66)))),19.);
        c=mix(c,vec3(2.3,1.97,1.47),smoothstep(2.06,2.73,metal));
        gl_FragColor=vec4(c,1.);
      }`
  }),4);
  mesh.frustumCulled=false;
  root.add(mesh);
  const stamp=new T.Object3D();
  function put(x,y,z,length,angle,twist){
    stamp.position.set(x,y,z);
    stamp.rotation.set(0,twist,-angle,'ZXY');
    stamp.scale.setScalar(length);
    stamp.updateMatrix();
    mesh.setMatrixAt(mesh.count++,stamp.matrix);
  }
  return {mesh,put};
}
