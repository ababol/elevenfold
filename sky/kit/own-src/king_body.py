from king_zeus import *
for o,p in parts.values():
    o.location.z+=4.5;o.location.y-=.14
    parts[o.name]=o,p+Vector((0,-.14,4.5))
    apply(o)
leather=mat('oxhide leather','542130',.55)
ivory=mat('linen','f1d7ae',.78,double=True)
cloth=mat('royal robe','163650',.59,double=True)
light=mat('glow ambrosia','fff082',.24,.15,'ffab16',5)
# leather cuirass, wrap and tassets
loft(deep,[(0,y,0,w,d) for y,w,d in [(1.89,.59,.395),(2.36,.485,.32),(2.62,.447,.295),(2.94,.496,.36),(3.43,.723,.43),(3.68,.747,.39),(3.86,.365,.238)]],24)
line(skin,[.27,.232,.264],(0,3.72,0),(0,4,.034),(0,4.32,.128),n=14)
for i in range(5):
    q=i*.099
    line(cloth if i%2 else teal,[.108,.109,.126,.112],(-.6,3.44+q,.056),(-.444,3.243+q,.327),(0,3.15+q,.383),(.697,3.5+q*.5,.1),n=9)
line(gold,.029,(-.63,3.39,.12),(-.419,3.166,.379),(0,3.085,.468),(.695,3.46,.11))
for y,m,r,d,h in [(2.17,red,.517,.35,.29),(2.38,leather,.508,.348,.183),(2.52,gold,.497,.35,.04),(2.32,gold,.53,.366,.042)]:
    loft(m,[(0,y,0,r,d),(0,y+h,0,r-.021,d-.01)],28)
coin(gold,.153,.079,(0,2.426,.365),8)
coin(green,.111,.094,(0,2.426,.36),8)
for i in range(16):
    a=TAU*i/16
    def hem(u,v):
        b=a+u*.425
        return (.476*sin(b)+v*(.651*sin(b)+.136-.29*cos(b)),2.29-v*(.86+.14*cos(a*3)-.12*sin(pi*u)),(.375+.49*v)*cos(b)+.064*sin(u*pi))
    for lo,hi,m in [(0,.87,cloth if i%2 else deep),(.87,.916,gold),(.916,1,teal)]:
        sheet(m,[[hem(j/4,t) for j in range(5)] for t in (lo,hi)])
group('torso',(0,2.4,0))
# A winged heart with a hooked head, nested in the collar
coin(bronze,.137,.102,(0,3.209,.523),16)
coin(edge,.114,.081,(0,3.209,.582),16)
egg(light,(0,3.209,.636),(.091,.104,.054),3)
for side in [-1,1]:
    for j in range(3):
        q=j*.043
        line(edge if j==0 else gold,[.016,.031,.003],(side*.078,3.228-q,.605),(side*.154,3.259-q,.58),(side*(.248-q),3.347-1.42*q,.54),n=6)
line(gold,[.043,.056,.029,.001],(.031,3.318,.581),(0,3.375,.62),(-.072,3.372,.63),(-.084,3.325,.657))
egg(ink,(-.024,3.387,.669),(.012,.009,.009))
group('clasp',(0,3.209,.688))
# lunge
for s in (-1,1):
    x=1.09*s;z=-.58*s
    line(deep,[.303,.298,.186,.181],(.24*s,2.08,.02),(.58*s,1.708,z*.63),(x*.906,1.17,z+.19),(x,1.02,z),n=13)
    line(leather,[.172,.205,.117,.13],(x*.95,1.11,z+.11),(x,.861,z),(x*1.3,.29,z-.18),(x*1.3,.15,z-.166),n=12)
    line(gold,[.12,.166,.089],(x*.95,1.15,z+.252),(x,.887,z+.116),(x*1.3,.327,z-.084),n=9)
    for h in range(3):
        q=h*.31
        line(edge,[.199-.032*h]*2,(x*(.96+q*.39),1.014-q,z+.102-q*.36),(x*(.984+q*.39),.952-q,z+.07-q*.36),n=12,k=1)
    for j in range(3):
        q=j*.117
        line(edge if j==0 else bronze,[.223-q*.046,.218-q*.044],(x*(.806-q*.56),1.284+q,z+.158-q*.45),(x*(.785-q*.56),1.32+q,z+.149-q*.45),n=14,k=1)
    egg(gold,(x*.945,1.155,z+.19),(.201,.226,.173))
    for y,h,m in [(.117,.139,leather),(.056,.05,gold),(.034,.042,ink)]:
        egg(m,(x*1.3,y,z-.015),(.181,h,.369),3)
    line(gold,[.022,.109,.04],(x*1.3,.118,z+.342),(x*1.3,.21,z+.143),(x*1.3,.276,z+.011))
    group('stride'+str(s),(s*.25,2.06,0))
# arms and hands
nail=mat('nails','e7a581')
vein=mat('skin vein','a86347')
for s in (-1,1):
    sh=(s*.643,3.627,0);el=(s*1.31,3.336,.261);w=(s*1.622,3.667,.822)
    if s<0:el=(-1.209,3.54,.627);w=(-1.612,3.61,1.242)
    def mix(a,b,t):return tuple(Vector(a).lerp(Vector(b),t))
    def off(v,x=0,y=0,z=0):return tuple(Vector(v)+Vector((s*x,y,z)))
    line(skin,[.298,.287,.25,.268,.214,.171],sh,mix(sh,el,.26),mix(sh,el,.48),off(mix(sh,el,.627),y=.041),mix(sh,el,.829),el,n=16)
    line(skin,[.119,.174,.071],off(mix(sh,el,.31),y=-.087),off(mix(sh,el,.55),y=-.108,z=.017),off(mix(sh,el,.912),y=-.06))
    line(vein,[.002,.013,.008,.001],off(mix(sh,el,.42),y=.206,z=.149),off(mix(sh,el,.607),y=.254,z=.142),off(mix(sh,el,.69),y=.246,z=.07),off(mix(sh,el,.88),y=.167,z=.052))
    
    egg(teal,sh,(.381,.339,.368),3)
    egg(bronze,(s*.692,3.776,0),(.38,.244,.384),3)
    coin(gold,.162,.083,(s*.688,3.755,.322),12)
    coin(green,.121,.109,(s*.688,3.755,.322),12)
    coin(edge,.057,.127,(s*.688,3.755,.322),8)
    for i in range(3):
        line(gold,[.025,.072,.002],(.65*s,3.854,.183-i*.13),(.845*s,3.953,.123-i*.108),(s*(1.112-.093*i),4.097+i*.057,-.115-i*.09),f=.65)
    for a,b,r,m in [(.21,.38,.327,bronze),(.36,.41,.327,edge),(.42,.51,.292,gold)]:
        line(m,[r,r*.97],mix(sh,el,a),mix(sh,el,b),n=16,k=1)
    group('shoulder'+str(s),sh)
    line(skin,[.176,.224,.24,.155,.137],el,off(mix(el,w,.182),y=.027),mix(el,w,.36),mix(el,w,.7),w,n=14)
    line(vein,[.003,.014,.008,.002],off(el,y=.172),off(mix(el,w,.18),x=.069,y=.241),off(mix(el,w,.29),x=.055,y=.225),off(mix(el,w,.45),x=.113,y=.179))
    for a,b,r,q,m in [(.392,.97,.266,.163,bronze),(.41,.90,.273,.186,green),(.36,.447,.272,.278,gold),(.45,.469,.274,.272,edge),(.85,.96,.207,.185,gold),(.94,.978,.197,.191,edge)]:
        line(m,[r,q],mix(el,w,a),mix(el,w,b),n=15,k=1)
    group('elbow'+str(s),el)
    x,y,z=w
    # Palm pads, folded digits, raised knuckles and the opposing thumb
    def palm(u,v,d):return (x+s*u,y+v,z+d)
    egg(skin,palm(.013,.029,.094),(.165,.228,.161),3)
    egg(skin,palm(-.092,.083,.167),(.106,.168,.104))
    for i,(h,l,r) in enumerate([(.174,.319,.061),(.062,.35,.064),(-.045,.326,.059),(-.142,.281,.05)]):
        a=.096-.014*i
        line(skin,[1.12*r,1.094*r,.955*r,.94*r,.89*r,.78*r,.57*r],
            palm(.082,h*.69,.059),palm(.131,h,.208),palm(a,h+.011,l-.036),
            palm(.014,h+.006,l),palm(-.087,h-.009,l-.012),
            palm(-.134,h-.031,l-.08),palm(-.107,h-.038,l-.152),n=11,k=3)
        egg(skin,palm(a,h+.012,l-.041),(r*1.03,r*1.05,r*1.014))
        egg(nail,palm(-.154,h-.026,l-.084),(.018,.034,.033))
        line(vein,[.002,.007,.004],palm(.116,h*.35,.016),palm(.165,h*.82,.115),palm(.162,h,.219),n=5)
    line(skin,[.096,.088,.081,.071,.036],palm(-.084,.124,.091),palm(-.166,.164,.243),
         palm(-.142,.134,.348),palm(-.069,.069,.407),palm(-.019,.044,.405),n=12,k=4)
    egg(nail,palm(-.053,.081,.471),(.045,.037,.012)).rotation_euler.y=s*.52
    group('wrist'+str(s),w)
# mantle is a bank of layered flight feathers
for tier in range(3):
    for i in range(9):
        a=i/8
        length=3.65-1.34*a-.74*tier+.11*sin(i*7)
        def vane(u,t):
            b=a+(u-.5)*.177
            return (.256-b*.77+length*t+.281*sin(pi*u)*t,3.829+.327*sin(t*6+b*2)-t*(.239+2.56*b)+.134*tier+.095*sin(u*pi),-.156+.32*tier*t-.083*sin(pi*u)*t-.53*b-1.54*t+.17*cos(9*t+3*b))
        for lo,hi,m in [(0,.897,[teal,deep,cloth][tier]),(.897,.936,gold),(.936,1,[deep,red,teal][tier])]:
            sheet(m,[[vane(j/6,lo+(hi-lo)*k/9) for j in range(7)] for k in range(10 if lo==0 else 0)] if lo==0 else [[vane(j/6,k) for j in range(7)] for k in (lo,hi)])
    group('cape'+str(tier),(0,3.72,-.17))
save('zeus')
