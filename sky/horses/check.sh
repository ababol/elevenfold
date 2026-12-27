for s in "$@"; do
 f=pitches/horses/$s.jpg
 ffmpeg -loglevel error -y -i "$f" -vf scale=400:-1 look/horses-$s.jpg -vf scale=400:-1,hue=s=0 look/horses-$s-gray.jpg -pix_fmt rgb24 -f rawvideo - | node -e "let b=require('fs').readFileSync(0),n=b.length/3,h=0,l=0,k=0,rgb=0; for(let i=0;i<b.length;i+=3){let [r,g,a]=b.subarray(i,i+3),s=1-Math.min(r,g,a)/(Math.max(r,g,a)||1);rgb+=(r+g+a)/3;l+=r*.299+g*.587+a*.114;h+=s;if(s>.45)k++} console.log('$s',n,(rgb/n).toFixed(1)+' mean RGB',(l/n).toFixed(1)+' luma', (100*h/n).toFixed(1)+'% sat', (100*k/n).toFixed(1)+'% above 45%')"
done
