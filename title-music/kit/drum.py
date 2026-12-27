"""The log and the lamps. All the turned work uses the same brass."""
from pk import *
import math
brass, bark, honey, cord = '#c59958','#65473a','#d7ad79','#eee0b9'
q=Prop(left=('base',-.16,.39,0), right=('base',.16,.39,0))
# Hollow shell. Leave a slit between the two sawn lips.
def stave(a,b,outer,inner,col):
    def point(t,r,x):
        return [x,.156+r*math.cos(t),r*math.sin(t)]
    rows=[]
    for t in np.linspace(a,b,16):
        rows.append([point(t,r,x) for x,r in [(-.238,inner),(-.238,outer-.006),(-.23,outer),(.23,outer),(.238,outer-.006),(.238,inner),(-.238,inner)]])
    q.add(grid(rows,col,'cloth',True,True).edges(36))
stave(.65,2*math.pi-.65,.117,.086,'#a7734d')
for s in [-1,1]:
    def ring(x,r,length,c):
        q.add(band(x-length/2,x+length/2,r,r,c,n=11,t=.003).turn('z',-90).move(y=.156))
    ring(.218*s,.125,.076,bark)
    ring(.17*s,.121,.018,'#694137')
    ring(.167*s,.122,.007,brass)
    ring(.257*s,.109,.008,honey)
    ring(.259*s,.075,.006,'#bd8a58')
    ring(.262*s,.06,.005,honey)
    for i in range(4):
        t=i*.628
        q.add(box((.061,.008,.024),'#86604a',(.216*s,.124,0),.003).turn('x',90*i+3*s).move(y=.156))
    q.add(box((.072,.096,.205),bark,(s*.172,.048,0),.011,taper=.69))
    q.add(box((.087,.025,.21),'#986443',(s*.172,.016,0),.005))
    q.add(box((.36,.039,.068),honey if s>0 else '#be905e',(s*.014,.253,s*.044),.006))
    q.add(box((.34,.009,.023),'#432f30',(0,.231,s*.007),.002))
    # Each mallet pivots at the middle of the glove.
    def wrap(y,r,h,c):
        q.add(band(y-h/2,y+h/2,r,r,c,n=6,t=.002).move(s*.16,.39).on('left' if s<0 else 'right'))
    wrap(.083,.019,.312,'#e7c793')
    wrap(-.064,.021,.018,bark)
    wrap(.18,.022,.03,'#663952')
    joint='left' if s<0 else 'right'
    q.add(ball((s*.16,.39+.233,0),.049,'#fff1c8',n=9,m=6).on(joint))
    wrap(.227,.052,.022,'#3d3b49')
q.save('drum',3000)
p=Prop(flame=('base',0,.106,0))
def turn(c,*profile):
    p.add(form([(h/1000,r/1000,r/1000) for h,r in profile],c,n=10,sq=1,edge=34))
turn(brass,(0,53),(6,60),(16,60),(22,49),(28,32),(43,23),(51,33),(60,56),(70,56),(74,46))
turn('#aba294',(71,43),(87,54),(124,50),(163,37))
turn('#765142',(158,43),(164,55),(172,54),(180,36),(194,21),(201,21))
turn(brass,(194,22),(201,26),(208,25),(213,12))
for s in [-1,1]:
    p.add(tube([(s*.049,.06,0),(s*.065,.096,0),(s*.048,.17,0)],.005,brass,n=5,steps=5))
p.save('lamp',700)
