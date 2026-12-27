# Blender's numpy. Offline scattering atlas: direct, ambient, thickness, opacity.
import numpy as np, struct,zlib
F=np.float32
def png(name,img):
 def chunk(c,b):return struct.pack('>I',len(b))+c+b+struct.pack('>I',zlib.crc32(c+b))
 h,w,_=img.shape
 open('pitches/eye/'+name+'.png','wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in img)))+chunk(b'IEND',b''))
def build(seed):
 np.random.seed(seed)
 D,H,W=162,320,320
 a=np.full((D,H,W),-80,dtype=F)
 u=np.random.uniform
 def puff(x,y,z,r,n):
  w=r*u(.89,1.18)
  def sl(x,r):return slice(max(0,int(x-r-12)),max(0,int(x+r+12)))
  s=sl(z,r*.75),sl(y,r),sl(x,w)
  b=a[s]
  Z,Y,X=(np.arange(k.start,k.start+l,dtype=F) for k,l in zip(s,b.shape))
  np.maximum(b,r-np.sqrt(((X-x)*r/w)**2+(Y[:,None]-y)**2+((Z[:,None,None]-z)*1.5)**2),out=b)
  if n:
   for _ in range(10):
    t=u(0,6.28);p=u(-.6,1.3)
    puff(x+np.sin(t)*w*.84*np.cos(p),y+np.cos(t)*r*.84*np.cos(p),z+np.sin(p)*r*.59,r*u(.19,.46),n-1)
 for i in range(12):
  angle=i*2.399
  dist=53+(i%3)*8
  puff(160+dist*np.cos(angle),160+dist*np.sin(angle),u(55,103),u(33,54),2)
 puff(159,157,92,78,2)
 puff(174,151,117,43,2)
 for size in (48,22,10,5,2):
  b=u(-1,1,tuple(2+k//size for k in a.shape)).astype(F)
  for axis,k in enumerate(a.shape[::-1]):
   i=np.arange(k,dtype=F)/size;j=i.astype('i');f=i-j.astype(F);f=(f*f*(3-2*f)).reshape((k,)+(1,)*axis)
   b=np.take(b,j,-axis-1)*(1-f)+np.take(b,j+1,-axis-1)*f
  a+=b*(size**.82*.47)
 np.clip((a+2)*.036,0,.26,out=a)
 a*=np.minimum(1,np.minimum(np.arange(W),np.arange(W)[::-1])/40)**2
 a*=np.minimum(1,np.minimum(np.arange(H),np.arange(H)[::-1])[:,None]/38)**2
 # light from upper right, behind
 sh=np.zeros((H,W),F);image=np.zeros((H,W,4),F)
 for i,b in enumerate(a):
  sh=np.roll(sh,(1,1),(0,1));sh[0]=0;sh[:,0]=0
  sh=.975*sh+.025*(np.roll(sh,3,0)+np.roll(sh,-3,1))*.5+b
  amb=np.cumsum(b,0)
  image*=(1-b[:,:,None])
  image[:,:,0]+=b*(np.exp(-sh*.58)*.84+np.exp(-sh*.082)*.16)
  image[:,:,1]+=b*np.exp(-amb*.17)
  image[:,:,2]+=b*i/D
  image[:,:,3]+=b
 image[:,:,:3]/=np.maximum(.001,image[:,:,3:])
 png('billow'+str(seed),(np.clip(image,0,1)*255).astype('uint8'))
for i in range(3):build(i)
