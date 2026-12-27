// Decode every frame at native resolution. Sample the full scene for luma
// and the area above the canal for HSV saturation (both on a 0..255 scale).
import {spawn,execFileSync} from "node:child_process"
import {fileURLToPath} from "node:url"
for(const name of process.argv.slice(2)){
 const file=fileURLToPath(new URL(name,import.meta.url))
 const [w,h]=execFileSync("ffprobe",["-v","error","-select_streams","v:0","-show_entries","stream=width,height","-of","csv=p=0",file]).toString().trim().split(",").map(Number)
 const proc=spawn("ffmpeg",["-loglevel","error","-i",file,"-f","rawvideo","-pix_fmt","rgb24","-"])
 const buf=Buffer.alloc(w*h*3),top=w*Math.floor(h*.8)
 let n=0,frames=0,yMin=255,yMax=0,sMin=255,sMax=0
 for await(const data of proc.stdout){
  let j=0
  while(j<data.length){
   const len=data.copy(buf,n,j)
   n+=len;j+=len
   if(n<buf.length)continue
   let y=0,s=0
   for(let i=0;i<buf.length;i+=3){
    const r=buf[i],g=buf[i+1],b=buf[i+2]
    y+=.299*r+.587*g+.114*b
    const m=Math.max(r,g,b)
    if(i<top*3&&m)s+=255*(1-Math.min(r,g,b)/m)
   }
   y/=w*h;s/=top
   sMin=Math.min(s,sMin);sMax=Math.max(s,sMax)
   yMin=Math.min(y,yMin);yMax=Math.max(y,yMax)
   n=0;frames++
  }
 }
 if(!frames||n)throw Error('Incomplete file '+name)
 console.log(name,w,h,frames,'frames  luma',yMin.toFixed(2),yMax.toFixed(2),'  saturation',sMin.toFixed(2),sMax.toFixed(2))
}
