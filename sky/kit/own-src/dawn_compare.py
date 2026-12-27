"""Review Dawn colours with the supplied unchanged shots on the left."""
import subprocess as sp,sys
def sample(f):
    b=sp.check_output(['ffmpeg','-loglevel','error','-i',f,'-pix_fmt','rgb24','-f','rawvideo','-'])
    assert len(b)==1600*900*3
    return b
def region(b,x=0,y=0,w=1600,h=720):
    block=b''.join(b[(j*1600+x)*3:(j*1600+x+w)*3] for j in range(y,y+h))
    return tuple(round(sum(block[i::3])/(w*h),1) for i in range(3))
def measure(b):
    pix=b[:1600*720*3]
    s=sum((max(c)-min(c))/max(1,max(c)) for c in zip(pix[::3],pix[1::3],pix[2::3]))
    return round(sum(b)/len(b),2),round(255*s/(1600*720),2)
for s in sys.argv[2:]:
    ref='runs/dawn-show/3-now-'+s+'.jpg'
    new='pitches/dawn/'+s+'.jpg'
    out='look/dawn-'+sys.argv[1]+'-'+s+'.jpg'
    sp.run(['ffmpeg','-loglevel','error','-y','-i',ref,'-i',new,'-filter_complex','[0:v][1:v]hstack=inputs=2,scale=1600:450:flags=lanczos','-q:v','2',out],check=True)
    b=sample(new)
    r=sample(ref)
    print(s,'mean and upper S',measure(b),'sky before/after',region(r,485,3,155,90),region(b,485,3,155,90))
    if s in ('boss','wrath'):
        for y in (622 if s=='wrath' else 575,671):
            print(y,region(r,680,y,315,37),region(b,680,y,315,37))
