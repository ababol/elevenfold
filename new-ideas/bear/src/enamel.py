"""The breast and overlapping shells of the North Bear, in bind space."""
from foe import *
W,I,B,D,G,T='#fff9eb','#f1e2bd','#b4caca','#122139','#dbac55','#125149'

def breast(F,n):
    # Chest coordinates are width, height, distance off the sternum.
    def chest(p): return p.turn('x',90).move(0,1.93,3.9)
    # Inset well. The lips roll back around a common axis on the spine.
    cup=[(-.65,1.64,1.77),(.35,1.65,1.75),(.88,1.46,1.66),
         (1.19,1.33,1.53),(1.21,1.19,1.4),(.77,1.01,1.13),(.67,.75,.9)]
    well=form(cup,'#132439',20,.98,'z',34)
    well.v[:,1]*=np.where(well.v[:,1]>0,.90,.94)
    F.add('breast',chest(well))
    # Continue the white throat below the uppermost pair, behind the hollow.
    F.add('breast',chest(form([(-.98,1.42,.69,1.59),(.16,1.22,.66,1.57),
                                (.77,.97,.47,1.62),(1.05,.48,.32,1.57)],W,n,.95,'z',44)))
    # Sweep each hollow-ground strip along the rounded chest. The inner
    # shoe peeks out just beneath the porcelain at the seam.
    for i in range(4):
        bone='rib'+str(i)+'L'
        def strip(metal):
            section=[(-.98,-.05),(-.83,.08),(-.44,.15),(.72,.12),(1,0),(.9,-.08),(-.82,-.15)]
            rows=[]
            for u,tip in [(.0,.70),(.04,.94),(.12,1),(.26,1),(.42,1),(.6,.95),(.79,.86),(.95,.56),(1,.23)]:
                row=[]
                for v,d in section:
                    h=(i-1.5)*.848+.59*u-.12+.413*v*tip+.1*np.sin(np.pi*u)
                    a=.025+1.31*u-.023*metal
                    r=2.21-.155*h*h+d-.09*metal-.29*u*u
                    row.append((r*np.sin(a),h-.077*metal,r*np.cos(a)-.55))
                rows.append(row)
            return chest(grid(rows,G if metal else W,'cloth',True,True,flip=True).edges(42))
        F.both(bone,strip(True),kind=23)
        F.both(bone,strip(False),kind=23)
    # Irregular brilliant cut. Individual faces share the bright honey centre.
    a=[(-.25,-1.39),(.84,-.92),(1.21,.16),(.61,1.18),(-.41,1.34),(-1.16,.52),(-1.06,-.64)]
    rim=[(*v,.88) for v in a]
    mid=[(.74*x-.07,.77*y+.035,1.38) for x,y in a]
    top=[(.38*x-.04,.39*y+.048,1.64) for x,y in a]
    def facet(u,v,w,col):
        p=Part([u,v,w],[(0,1,2)],col)
        p.v=p.v*(.67,.67,.67)+(-.09,-.071,.18)
        F.add('heart',chest(p),kind=13)
    for i in range(7):
        k=(i+1)%7
        facet(rim[i],rim[k],mid[i],['#f27506','#ff9708','#ffcb35','#fb8706'][i%4])
        facet(mid[i],rim[k],mid[k],['#ffac12','#eb6603','#ffad17'][i%3])
        facet(mid[i],mid[k],top[k],['#ff9b08','#ffc019','#ffdf40'][i%3])
        facet(top[i],mid[i],top[k],['#ffd74b','#ffea7e','#ffbc24'][i%3])
        facet(top[i],top[k],(-.08,.12,1.72),'#fff6b8')

def coat(F,n):
    # Each leaf is a shallow convex shell with a dark return at its trailing edge.
    # X is the outward normal, coordinates on a plate are longitudinal and high.
    def shell(j,x,y,z,w,h,ang=0,slope=0,gilt=False):
        edge=[(-.98,.2),(-.87,-.42),(-.5,-.83),(.24,-1),(.89,-.58),(1,.04),(.8,.69),(.18,1),(-.53,.84)]
        if j in ('furL','rumpL','flakeL'):
            edge=[(-1,.11),(-.87,-.47),(-.4,-.92),(-.37,-.64),(.18,-1.03),(.13,-.7),
                  (.81,-.86),(.77,-.54),(1,-.22),(.94,.38),(.6,.81),(-.04,.96),(-.65,.71)]
        def shape(scale,depth,c):
            rows=[]
            for r,t in [(.92,-.32),(1,-.12),(.95,0),(.66,.16),(.28,.22)]:
                rows.append([(x+depth+t-.32*(v*r)**2-.18*(u*r)**2+slope*r*v,
                              y+h*v*r*scale+ang*r*u,z-w*u*r*scale) for u,v in edge])
            p=grid(rows,c,'cloth',True,True).edges(49)
            return p.fade(I,y+.3*h,y-h) if c==W else p
        F.both(j,shape(1.083,-.17,T))
        if gilt:F.both(j,shape(1.032,-.041,G),kind=23)
        shell=shape(1,0,W)
        F.both(j,shell.paint('#cadbe7',np.full(len(shell.v),.09)),kind=23)
        # A continuous luminous lining stays just beneath the floating armour.
        F.both(j.replace('L','GlowL'),shape(1.036,-.12,'#34cba7').fade('#558edf',y,y-h),kind=13)
    shell('furL',2.41,4.98,4.14,1.64,1.41,-.23,-.51,True)
    shell('flakeL',2.14,3.98,2.49,1.58,1.49,.28,-.31)
    shell('rumpL',2.42,3.07,.04,1.27,1.42,.15,-.12,True)
    shell('ruffL',1.51,4.45,5.64,1.05,1.23,-.36,-.23)
    # Lamellae over the lower sternum continue around to the flanks.
    for i in range(2):
        outline=[(0,-.8),(1.54,-.22),(1.81,.51),(1.32,.68),(0,.2)]
        for col,scale,depth in [(T,1.07,.08),(I if i==0 else W,1,0)]:
            p=slab(np.array(outline)*scale,.23,col,.073).turn('x',90).move(0,1.18+depth,.99+.91*i)
            p.v[:,1]+=.22*p.v[:,0]**2
            F.both('spine',p)
    # Split vambraces. The forearm and shin show through offset enamel.
    for j,x,z,r in [('arm',1.55,4.29,1.08),('leg',1.13,-.19,1.15)]:
        shell(j+'MailL',x+.57*r,1.44,z,.72,.92,.35,-.04,True)

def regalia(F):
    iron='#183348'
    enamel='#105451'
    brass='#ce9040'
    # A bent length of pinion laid across the brow. The rim dips at the nose.
    def crown(a,h,r):
        return (r*np.sin(a),5.24+h+.18*(1-np.cos(a)),6.15+r*np.cos(a))
    def band(y0,y1,r,c):
        cross=[(y0,r-.29),(y0,r-.04),(y0+.05,r),(y1-.05,r),(y1,r-.04),(y1,r-.29)]
        part=grid([[crown(a,h,t) for h,t in cross] for a in np.linspace(-1.54,1.54,19)],
                  c,'cloth',True,True,flip=True).edges(30)
        F.add('crown',part,kind=23)
    band(-.11,.38,1.55,iron)
    band(-.12,.025,1.6,G)
    band(.235,.39,1.58,brass)
    for i in range(-2,3):
        a=i*.66
        h=1.24-.38*abs(i)
        for col,bottom,height,w in [(enamel,.31,h,.42),(G,.31+h-.16,.21,.45)]:
            p=box((w,height,.39),col,.048,crown(a,bottom+height/2,1.47),turn=[('y',np.degrees(a))])
            rise=p.v[:,1]-5.5
            p.v[:,0]+=.16*rise*np.sin(a)
            p.v[:,2]+=.16*rise*np.cos(a)
            F.add('crown',p,kind=23)
    # Shoulder. A single convex piece of a much larger gear, with a broken
    # edge at either end of the arc, an enamel web and six square teeth.
    def project(p):
        u,v,d=p.v.T.copy()
        p.v=np.c_[3.52+d-.136*u*u-.11*v*v,3.83+v,4.59-u]
        F.both('plateL',p,kind=23)
    def arc(r0,r1,lo,hi,c):
        rows=[]
        for a in np.linspace(-1.46,2.1,21):
            rows.append([(r*np.sin(a),r*np.cos(a),d) for r,d in
                         [(r0,lo),(r1,lo),(r1,hi-.07),(r1-.06,hi),(r0+.06,hi),(r0,hi-.07)]])
        project(grid(rows,c,'cloth',True,True).edges(32))
    arc(.31,1.75,-.53,.06,iron)
    arc(.44,1.63,.02,.16,brass)
    arc(.57,1.48,.09,.19,enamel)
    for i in range(6):
        a=-1.17+.59*i
        # The teeth continue the curved rim into the silhouette.
        for r,h,col in [(1.89,.59,iron),(2.15,.18,G)]:
            p=box((.57,h,.65),col,.052,(r*np.sin(a),r*np.cos(a),-.13),turn=[('z',-np.degrees(a))])
            project(p)
