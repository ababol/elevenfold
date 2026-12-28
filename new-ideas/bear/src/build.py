"""North Bear. Metres, facing +Z. Run with Blender's bundled Python from bear/."""
import sys, os
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.abspath('../../hydra'))
from foe import *
from enamel import breast, coat, regalia
F=Foe.__new__(Foe)
F.at={}; F.ix={}; F.extras={'joints':[]}; F.most=[26000]*3
def joint(j,parent,x,y,z):
    F.ix[j]=len(F.at)
    F.at[j]=A(x,y,z)
    F.extras['joints'].append([j,parent,*(F.at[j]-F.at.get(parent,0)).tolist()])
joint('hip',None,0,3,0)
joint('spine','hip',0,3,0)
joint('belly','spine',0,2.38,1.37)
joint('neck','spine',0,4.12,5)
joint('head','spine',0,4.15,5.65)
joint('eyes','head',0,4.6,7.53)
joint('jaw','head',0,3.8,6.6)
joint('breast','spine',0,1.93,3.9)
for s,k in [(1,'L'),(-1,'R')]:
    for j,parent,x,y,z in [('arm','spine',1.55,3.85,4.45),('leg','hip',1.13,3,0)]:
        joint(j+k,parent,x*s,y,z)
        joint(j+'2'+k,j+k,x*s,1.82,z+(-.46 if j=='arm' else .23))
        joint(j+'3'+k,j+'2'+k,x*s,.52,z+(.05 if j=='arm' else -.35))
    joint('fur'+k,'spine',s*2.24,5.02,4.14)
    joint('flake'+k,'spine',s*1.78,4,3.55)
    joint('rump'+k,'leg'+k,s*2.35,3.07,0)
    joint('ruff'+k,'neck',s*1.51,4.45,5.64)
    for j,x,z in [('arm',1.55,4.29),('leg',1.13,-.19)]:
        joint(j+'Mail'+k,j+'2'+k,s*(x+.66),1.44,z)
    for j in ['fur','flake','rump','ruff','armMail','legMail']:
        joint(j+'Glow'+k,j+k,*F.at[j+k])
    for i in range(4): joint('rib'+str(i)+k,'breast',0,2.48,3.9)
    joint('plate'+k,'spine',s*1.55,3.85,4.45)
    joint('claw'+k,'arm3'+k,s*1.55,.5,4.8)
joint('crown','head',0,4.6,5.5)
joint('heart','breast',0,1.93,3.9)

W,I,B,D,G,T='#fff9eb','#f1e2bd','#b4caca','#122139','#dbac55','#126055'
add,both=F.add,F.both
def build(q):
    n=F.n(16,10)
    def body(j,rows,c=W):
        add(j,form(rows,c,n,.9,'z',45))
    body('spine',[(-1.72,.42,.55,3.33),(-1.45,1.24,1.31,3.28),(-.83,1.74,1.74,3.35),(0,1.95,1.93,3.34),(1.6,2.02,2.03,3.41),(3,2.23,2.37,3.64),(4.1,2.33,2.72,3.99),(4.9,2.03,2.43,4.04),(5.85,1.53,1.71,4.09),(6.44,1,1.06,4.01)])
    body('neck',[(3.76,1.81,2.12,4.1),(4.71,2.02,2.34,4.13),(5.31,1.81,2.03,4.03),(6.16,1.49,1.56,4.08),(6.92,1.28,1.27,4.12)])
    # A low apron of fur folds into the torso when the front feet take weight.
    body('belly',[(-.85,.79,.53,2.82),(-.49,1.4,1.12,2.48),(.34,1.85,1.47,2.25),
                  (1.29,1.97,1.62,2.26),(2.21,1.89,1.47,2.35),(3.36,1.42,.95,2.7),(4.1,.62,.48,2.75)])
    body('head',[(5.15,.84,1,4.25),(5.8,1.41,1.46,4.28),(6.4,1.55,1.5,4.35),(7,1.41,1.33,4.31),(7.48,1.14,1.07,4.26),(7.93,.89,.73,4.08),(8.64,.72,.56,4.02),(8.94,.5,.4,4.07)])
    body('jaw',[(6.3,.77,.27,3.52),(7.18,.93,.46,3.38),(8.35,.67,.29,3.18),(8.68,.54,.19,3.24)],I)
    body('jaw',[(6.8,.89,.28,3.5),(8.36,.71,.13,3.44),(8.8,.42,.065,3.48)],D)
    add('head',form([(3.86,.24,.15,9),(4.14,.6,.35,8.94),(4.46,.63,.36,8.9),(4.57,.48,.24,8.85)],D,n,.7))
    both('head',ball((1.14,5.5,6.02),(.51,.56,.42),W,n=n,m=9),ball((1.19,5.53,6.24),(.35,.38,.24),T,n=n,m=8))
    both('eyes',ball((.99,4.6,7.53),(.307,.149,.174),D,n=n,m=7).turn('z',22,(.99,4.6,7.53)))
    for j,x,z,y,d,r in [('arm',1.55,4.45,4,-.46,1.08),('leg',1.13,0,3.55,.23,1.26)]:
        f=.05 if j=='arm' else -.35
        def shell(bone,rows,c=W):
            both(j+bone+'L',form([(h,a*r,b*r,z+w,x) for h,a,b,w in rows],c,n,.88,edge=43))
        shell('',[(1.46,.52,.52,d),(1.91,.73,.77,d),(y-.92,.92,1.13,-.1),(y,.99,1.22,0),(y+.76,.77,.94,0),(y+1.05,.35,.42,0)])
        shell('2',[(.36,.59,.63,f),(.67,.68,.71,f),(1.52,.68,.77,d),(2.14,.72,.72,d),(2.4,.46,.53,d)],I)
        shell('3',[(.02,.76,.98,f+.34),(.21,.82,1.08,f+.34),(.51,.79,.99,f+.31),(.85,.59,.62,f),(.95,.44,.47,f)])
    detail(q,n)
def detail(q,n):
    breast(F,n)
    coat(F,n)
    for j,x,z,r in [('arm',1.55,4.5,1.08),('leg',1.13,-.35,1.15)]:
        for i in [-1,0,1]:
            dx=x+i*.46
            both(j+'3L',ball((dx,.33,z+1.12-.08*abs(i)),(.346,.32,.49),W,n=F.n(10),m=6))
            both(j+'3L',limb([(dx,.34,z+1.4,.15),(dx,.22,z+1.65,.123),(dx,.055,z+1.74,.026)],D,7))
    add('head',ball((0,3.54,7.88),(.78,.191,.87),'#26172c',n=n,m=8))
    add('jaw',ball((0,3.58,7.92),(.49,.12,.65),'#a74755',n=n,m=7))
    # Face. A sloping brow over a recessed green eye and two swept cheek plates.
    both('head',limb([(.42,4.58,7.86,.044),(.86,4.79,7.61,.19),(1.24,5.05,7.17,.23),(1.32,5.13,6.69,.035)],W,9))
    both('eyes',ball((.98,4.59,7.675),(.079,.067,.058),'#4accbb',n=10,m=6),
        ball((.99,4.6,7.744),(.051,.078,.043),D,n=8,m=5))
    both('head',ball((.36,4.29,9.23),(.123,.078,.05),'#060f20',n=8,m=5))
    for i in [0,1]:
        both('head',lock([(1.1,4.38-.38*i,7.38),(1.46,4.26-.45*i,6.62),(1.54,4.07-.56*i,5.56)],.52,.42,W if not i else I,out=(1,0,0),steps=7,n=8))
    regalia(F)
    for offset in [-1,0,1]:
        x=1.55+.53*offset
        both('clawL',blade([(x,.41,5.35,.17),(x,.57,5.95,.36),(x,.44,6.52,.265),(x,.06,7.1-.22*abs(offset),.028)],'#ffe1a0',.61,(1,0,0),G),kind=23)

model=os.path.abspath('repo/levels/09/aurora/bear.glb')
F.save(build,model+'.tmp',under=.23,ao=.34)
os.replace(model+'.tmp',model)
print(len(F.at),'joints')
