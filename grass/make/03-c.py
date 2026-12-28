"""Drooping wood sedge, glassy beads of dew, and speckled foxglove throats."""
from wood import *

deep=(35,81,73)
celadon=(90,148,106)
silk=(182,204,131)
tip=(207,228,203)
petals=[(236,120,143),(248,155,178),(246,195,142),(239,220,186)]
def dew(p,r):
    dot(p,r,(80,133,141))
    dot(p-r*.11j,r*.88,(161,204,201))
    dot(p+r*(.22+.27j),r*.48,(200,227,233))
    dot(p-r*(.27+.35j),r*.38,(250,248,231))
def blade(p,h,dx,w,c,wet):
    # A slow arch ending in a fine, suspended hook.
    drop=U(.47,1.34)*abs(dx)
    end=p+dx+(drop-h)*1j
    spine=path(p,p+dx*.54-(h*1.35+drop*.26)*1j,end,26)
    rim=[unit(spine[min(26,j+1)]-spine[max(0,j-1)])*1j*w*(1-(j/26)**2)**.88 for j in range(27)]
    for j in range(26):
        a,b=spine[j:j+2]
        r,t=rim[j:j+2]
        light=.79+.35*sin(j*.081)+.28*max(0,sin(j*.24-2.7))**5
        poly([a-r,b-t,b+t,a+r],tone(c,light*.81))
        poly([a,b,b+t,a+r],tone(c,light*1.09))
    line(spine[10:24],mix(c,tip,.27),w*.26)
    if wet:
        j=choice([15,17,19,21,24,26])
        dew(spine[j],U(6,10))
        if random()<.45:dew(spine[j-3],4)
def cascade(h,n,wet=.26):
    side=choice([-1,1])
    for j in range(n):
        d=U(-1,1)
        p=244+U(-55,55)+506j
        dx=d*(222-abs(p.real-244))
        col=mix(deep,celadon,random()) if j<n*.49 else mix(celadon,silk,U(.05,.81))
        blade(p,h*U(.63,1.05)*(.95-.32*j/n),dx*.79+side*54,U(3,9),col,random()<wet)
def hood(p,r,sgn,c):
    # Hood, shaded tube and extended lip with dark spots.
    turn=U(-.23,.32)
    face=U(.89,1.16)
    def q(x,y):return p+r*complex(sgn*x*face,y)*vec(sgn*turn)
    tube=[(0,0),(.57,-.19),(1.2,-.12),(1.67,.33),(2,1.13),(1.62,1.03),(1.36,1.29),(1.36,1.73),(1.02,1.44),(.73,.83),(.25,.58)]
    poly([q(*u) for u in tube],tone(c,.81))
    poly([q(*u) for u in tube[:5]+[(1.52,.83),(.72,.42)]],c)
    line(path(q(.21,.02),q(1.13,-.33),q(1.65,.53)),mix(c,(252,232,210),.53),r*.16)
    mouth=[q(1,.79),q(1.25,.56),q(1.58,.63),q(1.89,1.03),q(1.45,.96),q(1.38,1.4),q(1.54,1.61),q(1.25,1.71),q(1,1.42)]
    poly(mouth,mix(c,(248,227,204),.61))
    poly([q(1.1,.79),q(1.28,.65),q(1.64,.77),q(1.69,.96),q(1.47,.86),q(1.19,1.16)],mix(c,(92,52,81),.83))
    for j in range(7):dot(q(U(1.1,1.33),U(1.1,1.5)),r*.048,(133,72,93))
def spire(k):
    col=petals[k%4]
    dx=[-55,45,19,72,52,-83,-21,8][k-4]
    spine=path(244+504j,241+202j,244+dx+41j,40)
    line(spine,deep,13)
    line(spine,tone(celadon,1.04),7)
    for i in range(6):
        p=spine[4+i*3]
        d=(-1)**i
        leaf(p,p+89*d-29j,p+(158-17*i)*d-90j,25-i*2,mix(deep,celadon,.62))
    for i in reversed(range(14)):
        p=spine[15+int(i*1.87)]
        r=(1-.048*i)*U(49,63)
        d=(-1)**(i+k) if i%4!=3 else choice([-1,1])
        c=tone(col,U(.97,1.08))
        if i>=9:
            leaf(p,p+d*r*.6-r*.98j,p+d*r*1.3-r*.32j,.6*r,mix(c,celadon,(i-9)/6))
        else:
            hood(p,r,d,c)
def draw(i):
    if i==15:
        for j in range(4):
            q=116+256*(j%2)+1j*(116+256*(j//2))
            if j<2:hood(q-80-60j,80,1,petals[j*2])
            else:dew(q,51 if j==2 else 70)
    elif 12<=i<=14:
        cascade(488,53,.13)
        spray(244+522j,352,237,43,deep,celadon,12)
        for k in range(19):
            d=choice([-1,1])
            blade(244+509j,U(250,443),d*U(120,226),U(9,15),mix(celadon,silk,U(.1,.8)),random()<.23)
    elif 4<=i<=11:
        spire(i)
        cascade(197,23,.09)
    else:
        cascade(518,68 if i!=3 else 37,.12 if i!=3 else .44)
    if i!=15:
        spray(244+512j,157,225,38,deep,celadon,9)
paint('c',draw)
