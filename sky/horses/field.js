// The same relief and lighting as the rising wave. Rows and projected
// contacts adapted from Iris. Only the shadow receiver lies horizontal.
import * as T from 'three'
import {bank} from './cloud.js'
export function field(ctx,{entry=false,start=-18,end=18,left=-10,right=1.6,marks=[],far=false,bend=x=>0,seed=13,prints=[]}={}){
 const R=ctx.rnd(seed),pulse=new T.Vector4(),glow=new T.Vector3(1.95,.788,.18)
 const contact=Array.from({length:10},(_,i)=>{
   const [x,z,r]=prints[i]||marks[i-prints.length]||[0,0,0]
   return new T.Vector4(x,z,r,i<prints.length?0:-.51)
 })
 const shared={contact:{value:contact},pulse:{value:pulse},glow:{value:glow}}
 function card(x,y,z,w,h,sun,calm=0,fade=1,drift=.003){
   if(entry){
     if(!calm){
       w*=1.23
       if(far){
         z+=.53+.49*Math.sin(.85*x)
         y-=.21+.21*Math.sin(.8*x)
         h*=1.1+.19*Math.cos(1.43*x)
       }else{
         y-=.11*Math.sin(1.7*x)
         h*=1.12
       }
     }
   }else{
     if(calm)w*=1.12
     if(z>1.3){y+=.071*Math.sin(x*1.36);h*=1.19;w*=1.22}
   }
   const o=bank(ctx,x,y,z,w,h,1+Math.floor(R()*6),.028,sun,'#ecc6c9',{
     ...shared,span:{value:h},top:{value:calm},drift:{value:drift}
   })
   if(entry)o.rotation.y=-Math.PI/2
   if(far)o.rotation.y-=.44
   o.material.uniforms.weight={value:entry?(calm?.84:.74):(z>1.3?.76:.95)}
   o.material.fragmentShader='uniform float weight;\n'+o.material.fragmentShader.replace('float lip=', 'col*=vec3(weight,weight,mix(weight,1.,.51));float lip=')
   o.renderOrder=entry?1040-x*6:1110+z*28
   o.fade.value=fade
   return o
 }
 if(entry){
   for(let x=-7.6;x<end;x+=.74+.63*R()){
     const lip=bend(x)+(far?0:right)
     if(!far){
       const mid=Math.max(0,lip-2.29)*.62
       card(x,-.29+R()*.067,mid-.32,4.76+R()*.71,1.38+R()*.28,.89,.73)
       card(x+.17,-.37+R()*.38,mid-2.69,4.43+R(),2.13+R()*1.55,.85)
       card(x+.21,-.51+R()*.28,lip-.46,3.05+R()*.86,1.66+R()*1.21,.95)
     }else{
       card(x,-.33+.48*R(),lip+3.26,7.19+R(),2.97+R()*1.71,.8)
       card(x+.31,-.5+.43*R(),lip+.51,3.26+R(),2.28+R()*1.14,.91)
     }
   }
 }else{
   const row=(dx,fn)=>{for(let x=start;x<end;x+=dx*(.8+.42*R()))fn(x)}
   row(4.23,x=>card(x,-.64+R()*.65,-2.61+R()*.47,7.8+R()*4.1,2.52+R()*2.03,.68))
   row(3.54,x=>card(x,-.41+R()*.29,-1.35+R()*.52,6+R()*3,1.79+R()*.69,.69))
   row(2.94,x=>card(x,-.27+R()*.08,-.42+R()*.24,5.3+R()*2.1,1.26+R()*.24,1,.83))
   row(3.06,x=>card(x,-.29+R()*.05,.33+R()*.18,5.9+R()*2.21,1.22+R()*.09,1,.92))
   row(3.42,x=>card(x,-.39+R()*.082,1.17+R()*.34,6.8+R()*2.3,1.35+R()*.37,.91))
   row(4.06,x=>card(x,-.5+R()*.133,1.84+R()*.42,6+R()*2.67,1.26+R()*.51,.77,.03,.87))
   row(4.71,x=>card(x,-.53+R()*.152,2.42+R()*.23,4.4+R()*2.4,.74+.54*R(),.62,0,.53,.019))
 }
 if(entry){
   for(let x=-6.1;x<29;x+=2.44+R()*2.15){
     const z=bend(x)+(far?.08:right-.21)
     const f=card(x,-.45+R()*.17,z,2.77+R()*.72,1.27+R()*.94,.81,.02,.88)
     f.rotation.y+=far?.12:-.45
   }
   if(!far)card(-1.92,.49,-.54,4.96,2.39,.25,0,.95)
 }else{
   for(let x=-14;x<15;x+=2.51+R()*2){
     card(x,-.45+R()*.09,2.35+R()*.25,4.98+R()*1.14,1.04+R()*.64,.65,0,.61,.013)
   }
 }
 if(!far){
   const receiver=ctx.add(new T.Mesh(new T.PlaneGeometry(entry?26:34,entry?3.5:2.4).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.31,color:'#594177',depthWrite:false})))
   receiver.receiveShadow=true;receiver.renderOrder=entry?1076:1121
   for(const [x,z,r] of marks){
     for(let j=0;j<5;j++){
       const a=j*1.257,w=.42+R()*.43
       const o=card(x+Math.cos(a)*r*.74,.016+R()*.043,z+Math.sin(a)*r*.75,w,.19+.2*R(),1,.27,.54,.04)
       o.renderOrder=1190
     }
   }
 }
 const veil=prints.map(([x,z,r],i)=>{
    const g=card(x-(entry?.31:0),entry?.085:.063,z+(entry?0:.28),entry?1.06:1.18,.5,.99,.42,.58,.057)
    g.renderOrder=1262;g.fade.value=0
    return g
 })
 return {pulse,glow,stamp(i,w){contact[i].w=w*(entry?2.06:1.51);veil[i].fade.value=.68*w}}
}
