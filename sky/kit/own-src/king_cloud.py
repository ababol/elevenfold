# Offline cloud stamps. Pack incidence, sky exposure, thickness and density.
import numpy as np,random,math,zlib,struct
def chunk(tag,b):
    return struct.pack('>I',len(b))+tag+b+struct.pack('>I',zlib.crc32(tag+b))
N=1024
Y,X=np.indices((N,N),dtype='f')
for seed in range(3):
    R=random.Random(920+seed).uniform
    rng=np.random.default_rng(seed)
    def noise(s):
        a=rng.random((N//s+2,)*2,dtype='f')-.5
        i,j=(Y/s).astype(int),(X/s).astype(int)
        u,v=X/s-j,Y/s-i
        u=u*u*(3-2*u);v=v*v*(3-2*v)
        return (a[i,j]*(1-u)+a[i,j+1]*u)*(1-v)+(a[i+1,j]*(1-u)+a[i+1,j+1]*u)*v
    def warp():return sum(noise(s)*s**.77*.96 for s in [128,64,32,16,8,4,2])
    x,y=X+warp(),Y+warp()
    D=np.full_like(X,-100);Z=D.copy()
    def puff(cx,cy,z,r,n):
        s=np.s_[max(0,int(cy-r-60)):int(cy+r+60),max(0,int(cx-r-60)):int(cx+r+60)]
        d=r-np.hypot(x[s]-cx,(y[s]-cy)*R(1,1.35))
        D[s]=np.maximum(D[s],d)
        h=z+np.sqrt(np.maximum(0,d*(2*r-d))) -np.maximum(0,-d)*6
        Z[s]=np.maximum(Z[s],h)
        if n:
            for i in range(10 if n>1 else 5):
                a=R(0,6.283);b=R(.3,1.32)
                puff(cx+.86*r*math.cos(a)*math.sin(b),cy+.77*r*math.sin(a)*math.sin(b),z+.85*r*math.cos(b),r*R(.25,.51),n-1)
    for a,b,c,d in [(500,355,35,221),(335,554,45,194),(660,565,45,199),(478,683,120,164),(212,683,0,119),(806,692,15,106)]:
        puff(a+R(-35,35),b+R(-50,50),c,d,3)
    def blur(a,s):
        for k in (0,1):
            a=(a+np.roll(a,s,k)+np.roll(a,-s,k))/3
        return a
    z=blur(blur(Z+warp()*.64,2),1)
    light=0;ao=0
    for i in [3,9,23,53,110,210]:
        p=np.roll(z,(i,-i),(0,1))
        light+=np.clip(.46+(z-p)*.31/i,0,1)/6
        ao+=np.clip(.54+(z-np.roll(z,i,0))*.33/i,0,1)/6
    data=np.clip(np.stack([light,ao,z/410,.5+D/22],-1)*255,0,255).astype('uint8')
    open('pitches/king/bank%d.png'%seed,'wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',N,N,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in data)))+chunk(b'IEND',b''))
