import * as T from 'three'
// Curved tongues in the bowl, with one warm light on the rim and floor.
export function braziers({scene,stage,rnd}){
 const r=rnd(521)
 for(const o of scene.children.filter(g=>g.isGroup&&g.getObjectByName('bowl'))){
  const light=new T.PointLight('#ff8c35',6,4)
  light.position.y=1.69;o.add(light)
  const g=new T.SphereGeometry(1,10,12)
  for(let j=0;j<12;j++){
   const flame=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{clock:stage.uT,phase:{value:r()*9}},
    vertexShader:`varying float v;uniform float clock,phase;
    void main(){
     v=.5+.5*position.y;
     float f=clock*3.+phase;
     vec3 p=position*vec3(.166,1.,.139);
     p.xz*=1.33-1.11*v;
     p.y=v*(1.+.15*sin(f));
     p.x+=v*(.132*sin(6.7*v-f)+.14*v);
     p.z+=v*.086*sin(8.*v-f);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying float v;
    void main(){gl_FragColor=vec4(mix(vec3(1.944,.791,.076),vec3(.897,.121,.005),v),1.-smoothstep(.51,1.,v));}`,
    transparent:true,depthWrite:false
   }))
   const k=j/12*6.28,dist=.1+r()*.317
   flame.scale.y=.423+.487*r()-.52*dist
   flame.position.set(Math.sin(k)*dist,1.166,Math.cos(k)*dist)
   o.add(flame)
  }
 }
}
