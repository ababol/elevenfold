// Stream decoded luma without keeping the movie in memory.
import {spawn} from 'node:child_process'
for(const id of process.argv.slice(2)){
 const file='pitches/horses/'+id+'.mp4'
 const stream=spawn('ffmpeg',['-v','error','-i',file,'-vf','scale=320:180','-pix_fmt','gray','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']})
 let buffer=Buffer.alloc(0),last,means=[],changes=[],N=320*180
 for await(const part of stream.stdout){
    buffer=Buffer.concat([buffer,part])
    while(buffer.length>=N){
      let sum=0,d=0
      for(let i=0;i<N;i++){sum+=buffer[i];if(last)d+=Math.abs(buffer[i]-last[i])}
      means.push(sum/N);changes.push(d/N);last=buffer.subarray(0,N);buffer=buffer.subarray(N)
    }
 }
 if(!means.length)throw Error('Missing frames')
 function peak(arr,fn){let n=fn(...arr);return [arr.indexOf(n),n.toFixed(2)]}
 console.log(id,means.length,'frames',peak(means,Math.min),'min',peak(means,Math.max),'max',peak(changes,Math.max),'largest frame delta')
}
