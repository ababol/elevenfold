import * as T from 'three'
const V=p=>new T.Vector3(...p)
export function line(ctx,pts,r,col,lit=0){
 let o=ctx.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),18,r,5),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:lit,metalness:.41,roughness:.43})))
 return o
}
const bulb=new T.SphereGeometry(1,9,7)
export function glow(ctx,p,s,color=0xffcb64,e=2.4){
 const o=ctx.add(new T.Mesh(bulb,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:e,roughness:.37})))
 o.position.set(...p);o.scale.set(...s)
 return o
}
export function reeds(ctx,x,y,z,s,seed){
 let R=ctx.rnd(seed)
 for(let i=0;i<15;i++){
   let l=s*(.38+R()**2*.94),k=s*(R()-.35),u=x+(R()-.5)*s*1.52,v=z+R()*.38
   line(ctx,[[u,y,v],[u+k*.38,y+l*.68,v-.1],[u+k,y+l,v]],.014*s,0x854664)
   glow(ctx,[u+k,y+l,v],[.035*s,.078*s,.035*s],0xffb548,2.4).rotation.z=-k/l
   for(let j=0;j<2;j++){
    const b=(R()-.5)*1.59
    blade(ctx,u,y,v+.11*j,s,l,b,j)
   }
 }
}
export function seeds(ctx,x,y,z,s,n,seed){
 let r=ctx.rnd(seed)
 for(let i=0;i<n;i++){
 let h=s*(.004+.009*r())
 let p=[x+(r()-.5)*s*2,y+s*r()**1.87,z+s*(r()-.5)]
 glow(ctx,p,[h,h*(i%4?1.31:3.71),h],0xffcf61,3.8).rotation.z=r()*1.34
 if(!(i%4))glow(ctx,p,[h*2.35,h*.48,h],0xffdf89)
 }
}

// A folded blade narrows into a filament and bends down under the seed.
const blades=[0x418188,0xc86d72].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.65}))
function blade(ctx,x,y,z,s,l,b,j){
 const g=new T.PlaneGeometry(1,1,2,7),pos=g.attributes.position
 for(let k=0;k<8;k++){
   let t=k/7,w=s*.062*(.21+Math.sin(t*3.13)**.65)*(1-t**4)
   for(let i=-1;i<=1;i++){
    let d=b*t*(.14+.59*t),u=w*i
    pos.setXYZ(3*k+i+1,x+l*d+u*.82,y+l*(t*.97-d*d*.59)-u*b,z+l*d*(j-.5)+u*.71-Math.abs(u)*.53)
   }
 }
 g.computeVertexNormals()
 let leaf=ctx.add(new T.Mesh(g,blades[j]))
 leaf.castShadow=leaf.receiveShadow=true
}
