# The little Olympus. Depth runs away from the player in Blender.
import sys, os
sys.dont_write_bytecode=True
sys.path.insert(0, os.path.abspath('../ref'))
from bl import *
from math import sin,cos
reset()
ivory=mat('marble honey','#ffedcf')
rose=mat('marble dawn','#d69e88')
gold=mat('brass old gold','#ffc358')
sun=mat('sunlight','#ffcc60')
wine=mat('tile wine','#9b2643')
dark=mat('plaster mulberry','#45182f')
cloth=mat('cloth','#cd2546')
fire=mat('hearth','#ff983d')

def block(x,y,z,w,d,h,m,b=0):
    return box('block',(w,d,h),(x,y,z+h/2),m=m,bevel=b,seg=1)

# The setting is gold, the insets are sunlit stone. Brass alone goes dark under the moon.
honey=mat('gilt plaster','#efab4b')
cream=mat('marble highlight','#fff1d2')
bronze=mat('bronze chestnut','#98502b')
haze=mat('plaster twilight','#67263a')
shadow=mat('stone terra','#a96959')
border=mat('cloth gold','#ffbb48')
floor=mat('cloth runner','#af2443')

def disk(x,y,z,r,h,m,r2=None,n=12):
    return shade(cyl('turned',r,h,(x,y,z+h*.5),m=m,r2=r2,seg=n),43)

def mould(name,pts,d,x,y,z,m,b=0):
    o=plate(name,pts,d,(x,y,z),m=m)
    if b: soften(o,b,1)
    return o

def column(x,y,z,t,r,simple=False):
    # The change of taper sits below eye height. The shaft flares into a gilt neck.
    n=10 if simple else 16
    block(x,y,z,2.44*r,2.44*r,.4*r,ivory,.024)
    disk(x,y,z+.38*r,1.21*r,.34*r,honey,1.04*r,n)
    low=z+.7*r
    high=t-.94*r
    if not simple:
        disk(x,y,low,r*1.065,.16*r,gold,n=n)
        lathe('shaft',[(r,low),(r*1.01,low+(high-low)*.31),(.943*r,low+(high-low)*.71),(.875*r,high)],n,(x,y,0),m=ivory)
    else:
        disk(x,y,low,r,high-low,ivory,.87*r,n)
    disk(x,y,high-.12*r,r*.945,.22*r,gold,n=n)
    disk(x,y,high+.075*r,.89*r,.48*r,honey,r*1.28,n)
    block(x,y,t-.41*r,2.56*r,2.56*r,.43*r,cream,.026)
    if not simple:
        disk(x,y,high-.27*r,.91*r,.15*r,shadow,n=n)
        for side in (-1,1):
            cyl('scroll',r*.31,.14,(x+side*r*.86,y-r*.94,high+.37*r),(TAU/4,0,0),gold,10)
            ball('boss',.15*r,(x+side*r*.86,y-r*1.018,high+.37*r),(1,.42,1),honey,1)

def steps(z,w,n):
    for i in range(n):
        front=-1.59+.19*i
        level=i*z/n
        width=w-.1*i
        block(0,(front+4)/2,level,width,4-front,z/n,ivory,.037)
        block(0,front+.022,level+.016,width-.052,.05,.058,rose,.01)
        # A strip of wine wool folds down the centre of the stair.
        for x,span,m in [(0,1.02,floor),(-.54,.06,border),(.54,.06,border)]:
            block(x,front+.012,level+.008,span,.026,z/n,m)
            block(x,front+.115,level+z/n-.01,span,.23,.023,m)
    for s in (-1,1):
        block(s*(w/2-.53),-.57,z-.26,.91,.89,.26,honey,.04)

def altar(z):
    disk(0,-.07,z,.43,.105,shadow,.4,16)
    disk(0,-.07,z+.103,.385,.134,cream,.235,16)
    disk(0,-.07,z+.235,.22,.102,gold,.29,16)
    lathe('bowl',[(.24,.29),(.4,.36),(.545,.5),(.584,.62),(.51,.62),(.41,.44),(0,.44)],16,(0,-.07,z),m=honey)
    disk(0,-.07,z+.56,.61,.082,gold,.608,16)
    disk(0,-.07,z+.639,.54,.017,sun,n=16)
    for i in range(10):
        a=TAU*i/10
        ball('rivets',.044,(.543*sin(a),-.07-.543*cos(a),z+.49),m=gold,sub=1)

def banner(x,y,t):
    # The shorter folded cloth leaves the feet of the outer pair clear.
    for i,(drop,m) in enumerate([(0,cloth),(.07,border),(.16,cloth)]):
        pts=[(-.38,.2),(0,0),(.38,.2),(.38,1.74-drop),(-.38,1.74-drop)]

        mould('banner',pts,.076,x,y-.025*i,t-1.74+drop,m,.009)
    mould('flash',[(-.095,0),(.16,.29),(.025,.29),(.185,.54),(-.046,.54),(-.176,.2),(-.025,.2)],.045,x,y-.097,t-1.21,border)
    for side in (-1,1):
        block(x+.235*side,y-.091,t-1.38,.066,.079,1.38,cloth,.02)

def chamber(y,z,t):
    w=2.48 if not stage else 2.98
    block(0,y+.95,z,w,.36,t-z,dark,.05)
    # A lit niche with a deep lintel, and an unlit alcove behind the flame.
    block(0,y+.743,z,1.51,.18,t-z-.32,honey,.045)
    block(0,y+.635,z,1.27,.1,t-z-.45,haze,.038)
    for s in (-1,1):
        block(s*.529,y+.57,z+.09,.163,.076,t-z-.63,fire,.025)
        block(s*(w/2-.17),y+.69,z,.22,.25,t-z,bronze,.031)
    block(0,y+.562,t-.72,.986,.085,.17,fire,.03)
    block(0,y+.559,t-.51,1.79,.21,.17,gold,.033)
    if stage:
        for sign in (-1,1): banner(sign*2.235,y+.016,t)
    if stage<2:
        block(0,2.37,z,w-.051,3.21,t-z,haze,.048)
        for sign in (-1,1):
            for d in (1.69,3.44):
                column(sign*(2.68 if stage else 2.31),d,z,t,.292,True)

def relief(y,b,w,rise,upper):
    # Cast half a sun rising from two banks of cloud.
    scale=min(w/5.86,rise/1.49)
    def motif(name,pts,distance,depth,m,bev=0):
        mould(name,[(a*scale,c*scale) for a,c in pts],depth,0,y-distance,b,m,bev)
    if upper:
        # A star above the sun, echoed in the water below the road.
        star=[(0,.01),(.17,.33),(.68,.49),(.17,.63),(0,1.08)]
        motif('star',star+[(-x,z) for x,z in star[-2:0:-1]],.083,.184,sun,.014)
        for side in (-1,1):
            wing=[(.24,.18),(.95,.18),(1.54,.35),(.8,.33)]
            motif('wing',[(side*x,z) for x,z in wing],.06,.146,honey,.012)
        return
    for k in range(-3,4):
        a=k*.40
        def polar(r,t): return (r*sin(t),.27+r*cos(t))
        motif('ray',[polar(.44,a-.12),polar(.82 if k%2 else .91,a),polar(.44,a+.12)],.045,.106,honey,.014)
    # Crop the sun at the horizon so it never cuts through the cornice.
    for r,d,m in [(.5,.055,gold),(.418,.137,sun)]:
        arc=math.acos(-.17/r)
        pts=[(r*sin(a),.29+r*cos(a)) for a in [arc*(j/8-1) for j in range(17)]]
        motif('sun',pts,d,.16,m,.015)
    for s in (-1,1):
        pts=[(-.09,.025),(1.83,.025),(1.65,.18),(1.33,.2),(1.19,.31),(.99,.31),(.88,.24),(.76,.38),(.54,.416),(.39,.35),(.29,.206),(.14,.206)]
        motif('cloud',[(s*u,v) for u,v in pts],.125 if s>0 else .137,.28,cream,.018)
        motif('wind',[(s*u,v) for u,v in [(.12,.048),(1.49,.048),(1.22,.127),(.7,.117),(.61,.225),(.46,.19),(.42,.117)]],.273,.055,honey,.008)

def roof(y,t,w,h,depth,upper):
    a=.52 if not upper else .25
    b=t+a
    rise=h-b
    block(0,y+depth/2-.22,t,w-.28,depth+.44,a,ivory,.034)
    block(0,y+depth/2-.265,t+a-.128,w-.104,depth+.53,.128,bronze,.023)
    block(0,y+depth/2-.326,t+a-.079,w,depth+.652,.125,honey,.021)
    if not upper:
        block(0,y-.452,t+.044,w-.38,.095,.089,gold,.013)
        for i in range(-6,7):
            x=i*(w-.87)/12
            block(x,y-.492,t+.146,.147,.122,.217,rose,.015)
            block(x,y-.552,t+.166,.084,.048,.193,honey)
    d=depth+.56
    mould('gable',[(-w/2,0),(w/2,0),(0,rise)],d,0,y-.56+d/2,b,wine)
    # Keep the gold verge broad even at phone size.
    for s in (-1,1):
        rake=.14 if upper else .19
        pitch=[(0,rise),(s*w/2,0),(s*(w/2-rake*w/(2*rise)),0),(0,rise-rake)]
        mould('verge',pitch,d+.13,0,y-.67+(d+.13)/2,b+.019,honey,.019)
        if not upper:
            mould('lip',[(0,rise),(s*w/2,0),(s*(w/2-.17),0),(0,rise-.078)],.211,0,y-.606,b+.039,gold,.014)
    relief(y-.56,b,w,rise,upper)
    if stage and not upper:
        for s in (-1,1):
            x=s*(w/2-.19)
            mould('crest',[(s*u,v) for u,v in [(-.55,0),(-.28,.17),(-.18,.44),(.07,.72),(.025,.42),(.135,.24),(.14,0)]],.32,x,y-.47,b,honey,.033)
            cyl('curl',.197,.29,(x-.032*s,y-.567,b+.168),(TAU/4,0,0),gold,14)
            ball('boss',.107,(x-.032*s,y-.705,b+.168),(1,.47,1),honey,2)
    if not stage:
        mould('diamond',[(0,0),(.18,.28),(0,.55),(-.18,.28)],.22,0,y-.45,h-.18,gold,.016)
        disk(0,y-.45,h-.14,.24,.135,honey,.16,10)

def temple(y,z,t,w,h,depth,posts,r,upper=False):
    for p in posts: column(p,y,z,t,r,upper)
    if upper:
        block(0,y+depth/2+.24,z,w*.62,depth-.48,t-z,dark,.02)
        for side in (-1,1):
            block(side*w*.293,y+.47,z,.26,.15,(t-z)*.78,fire,.017)
        block(0,y+depth/2-.21,z-.12,w-.25,depth+.42,.13,rose,.025)
    else:
        chamber(y,z,t)
    roof(y,t,w,h,depth,upper)

def wing(z):
    x=-4.05 if stage==2 else -5
    mid=(x-2.7)/2
    w=-x-1.95
    for p in ([x, x+.85] if stage==2 else [x,x+.91,x+1.82]):
        column(p,1.1,z,3.98,.26,True)
    column(x,3.49,z,3.98,.26,True)
    block(mid,2.28,3.98,w,3.38,.42,ivory,.034)
    block(mid,2.28,4.32,w+.04,3.4,.15,wine,.023)
    block(mid,2.28,4.47,w+.09,3.44,.125,honey,.022)
    # A smaller echo of the scrolls turns the outer corner.
    block(x,1.07,4.59,.61,.64,.117,rose,.022)
    mould('scroll',[(-.245,0),(-.236,.16),(-.105,.34),(.035,.48),(.056,.26),(.29,0)],.31,x,.94,4.68,honey,.021)
    cyl('boss',.146,.21,(x-.061,.742,4.812),(TAU/4,0,0),gold,12)
    for i in range(3 if stage==2 else 5):
        block(x-.113+i*.442,.57,4.046,.152,.117,.235,honey,.021)
    block(mid,2.28,0,w,3.38,z,rose,.03)
    for i in range(3): block(mid,2.22,.28*i,w+.06,3.52,.184,ivory,.026)
    block(mid,2.25,z-.15,w+.06,3.48,.152,honey,.025)

def crown():
    for s in (-1,1):
        for x,z,r in [(0,8.85,.236),(.29,8.786,.189),(.52,8.71,.135)]:
            if x or s==1:
                ball('gilded cloud',r,(x*s,2.33,z),(1.36,1.1,1),honey,2)
    pts=[(-.21,0),(.38,.61),(.06,.61),(.37,1.05),(-.04,1.05),(-.39,.42),(-.04,.42)]
    mould('lightning',pts,.23,0,2.26,8.79,gold,.024)
    mould('light',[(u*.79,v*.766) for u,v in pts],.084,0,2.134,8.927,sun,.014)

def create():
    z=.76 if not stage else 1.02
    w=5.86 if not stage else 6.56
    steps(z,w,4 if not stage else 5)
    temple(-.29,z,[3.96,4.78,4.45,4.32][stage],w,[5.91,7.36,6.57,6.26][stage],4.24 if stage<2 else 1.34,
           [-2.31,-.98,.98,2.31] if not stage else [-2.73,-1.73,-.85,.85,1.73,2.73],.355 if not stage else .31)
    altar(z)
    if stage>=2:
        block(0,2.52,z,3.79,2.99,4.92-z,dark,.061)
        block(0,2.539,4.45,5.08,2.94,.39,haze,.04)
        temple(1.40,4.94 if stage==2 else 4.84,7.12 if stage==2 else 6.57,4.96,8.62 if stage==2 else 7.59,2.52 if stage==2 else 1.05,[-2.045,-.991,.991,2.045],.247,True)
        for side in (-1,1):
            column(side*2.39,3.54,z,4.48,.285,True)
        wing(z)
        if stage==3:
            block(0,3.21,4.81,2.42,1.59,1.998,dark,.04)
            temple(2.98,6.8,8.035,3.42,8.94,1.04,[-1.36,-.67,.67,1.36],.178,True)
            crown()

def finish(o):
    # Warm bounce in sheltered corners and pale, scuffed upper edges.
    def weather(p,n,base):
        grain = fbm(p, 3.2, 3, 5)
        fleck = fbm(p, 11, 2, 145)
        value = .99 + .15*grain + .07*fleck + .12*n.z - .18*max(0,1-p.z)**2
        shade = max(0,-n.z)*.18 + max(0,1-p.z)*.08
        return value, value*(1-shade), value*(1-.64*shade)
    paint(o,weather)
    shadows(o,.66,16,.61,(.94,.39,.57))

for stage in range(4):
    create()
    o=join(list(bpy.context.scene.objects),'temple')
    finish(o)
    export(os.path.abspath('../work/hall-a-%d.glb'%stage))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
