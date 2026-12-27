// Object space relief stays attached to each moving piece, including the reflected view.
export function patina(root){
 root.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  const name=o.material.name,ivory=/ivory/.test(name)
  if(!ivory&&!/bronze|gold/.test(name))return
  const polish=ivory&&/wrist|knee|finger/i.test(o.parent.name)
  const m=o.material, prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  if(m.userData.weathered)return
  m.userData.weathered=true
  m.customProgramCacheKey=()=>key+'-old-'+ivory+polish
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r)
   s.vertexShader='varying vec3 carved;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n carved=position;')
   s.fragmentShader=`varying vec3 carved;
   float chipHash(vec2 q){
     vec3 k=fract(q.xyx*vec3(.1031,.103,.0973));
     k+=dot(k,k.yzx+33.33);
     return fract((k.x+k.y)*k.z);
   }
   float chips(vec2 v){
     vec2 q=floor(v),u=fract(v);u=u*u*(3.-2.*u);
     return mix(mix(chipHash(q),chipHash(q+vec2(1,0)),u.x),mix(chipHash(q+vec2(0,1)),chipHash(q+1.),u.x),u.y);
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cut=carved.xy+carved.z*vec2(.51,-.39);
   float pits=chips(cut*12.);
   float patchy=chips(cut*2.7)*.56+pits*.31+chips(cut*37.)*.13;
   `+(ivory?`
    float fissure=abs(chips(cut*1.71+patchy*.263)-.528);
    float seam=(1.-smoothstep(.0,.015+fwidth(fissure)*.39,fissure))*smoothstep(.32,.68,patchy);
    diffuseColor.rgb*=mix(vec3(.69,.51,.36),vec3(1.09,1.065,1.01),smoothstep(.21,.6,patchy))*(1.-.65*seam);
   `:`
    float coke=smoothstep(.546,.745,patchy);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.56+.79*pits),vec3(.031,.125,.115),coke*.81);
   `)).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 dent=vec3(dFdx(pits),dFdy(pits),0.);
    normal=normalize(normal-${ivory?'.089':'.31'}*dent);
    roughnessFactor=clamp(roughnessFactor+.3*(patchy-.5)-${polish?'.17':'.0'},.19,.8);
   `)
  }
 })
}
