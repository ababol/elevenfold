// Merge the upper lobes into one field before taking normals. A wide blend
// radius leaves a valley of light at each join instead of a hard seam.
export function billows(x0,x1,z0,width,nx,nz,R){
 const {min,max,sin,cos}=Math,start=x0,end=x1,left=z0-width/2,right=z0+width/2
 const dx=(end-start)/nx,dz=width/nz,A=nx,B=nz
 const H=new Float32Array((A+1)*(B+1)).fill(-2)
 // Blend low ellipsoidal caps before sampling. The skirts run past
 // each equator so that even a deep saddle has a continuous tangent.
 function dome(x,z,r,d,h){
  for(let i=max(0,Math.floor((x-r*1.6-start)/dx));i<=A&&start+i*dx<x+r*1.6;i++){
   let a=((start+i*dx-x)/r)**2
   for(let j=max(0,Math.floor((z-d*1.6-left)/dz));j<=B&&left+j*dz<z+d*1.6;j++){
    const u=a+((left+j*dz-z)/d)**2
    const l=i+(A+1)*j,y=h-(.38+.23*d)*u*(1+.19*u),k=.51
    H[l]=max(H[l],y)+.25*k*max(0,1-Math.abs(H[l]-y)/k)**2
   }
  }
 }
 for(let x=start-1;x<end+2;x+=1.52){
  for(let z=left-1;z<right+2;z+=1.22){
   const X=x+R()*.97,Z=z+R()*.82,h=.34+R()*.42
   dome(X,Z,1.14+.92*R(),1.08+R()*.75,h)
   const a=R()*6.28
   dome(X+cos(a)*.96,Z+sin(a)*.94,.61+.6*R(),.62+.48*R(),h-.23+.29*R())
  }
 }
 return H
}
