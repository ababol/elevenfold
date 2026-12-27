from king_kit import *
stone=mat('wet marble','b9aa9f',.28)
rose=mat('paving rosso','87382e',.31)
slate=mat('black slate','272038',.35)
oak=mat('cedar','692923',.53)
def wing(s,x,y,z,l=1):
    for i in range(9):
        a=i/8
        def feather(u,t):
            b=a+.153*(u-.5)*(1-t**4)
            return x+s*l*((3.51-b*2.52)*t+.18*sin(pi*t)),y+l*((.7+1.54*t)*t-.89*b-.99*b*t),z+l*(.167*sin(u*pi)+.395*t+.14*a)
        for lo,hi,m in [(0,.845,green if i%2 else bronze),(.845,.914,gold),(.914,1,bronze)]:
            o=sheet(m,[[feather(j/4,lo+(hi-lo)*k/5) for j in range(5)] for k in range(6)])
            thick(o,.047)
        line(edge if i==0 else gold,.022*l,*[feather(.5,k*.25) for k in range(5)],n=5,k=2)
def rod(x,y,z,h=1):
    for a,r,q,d,m in [(0,.39,.33,.31,slate),(.31,.345,.359,.079,gold),(.38,.275,.15,1.14,green),(1.52,.23,.211,.13,bronze),(1.65,.133,.079,2.52,bronze),(4.17,.131,.17,.14,gold),(4.31,.064,.005,.77,edge)]:
        band(m,r*h,d*h,(x,y+(a+d*.5)*h,z),q*h,12)
    egg(gold,(x,y+4.4*h,z),(.14*h,.17*h,.14*h))
    for j in range(2):
        def silk(t,v):
            return (x+t*h*(1.9-.38*j-.21*v),y+h*(4.096-.51*j+.145*sin(5*t)-.438*v+.41*t*t),z+.23*sin(t*9+j))
        for a,b,m in [(0,.08,gold),(.08,.94,red),(.94,1,gold)]:
            sheet(m,[[silk(i/18,u) for i in range(19)] for u in (a,b)])
def gate():
    slab(slate,(0,1.52,0),(3.211,3.04,3.046),.091)
    for i in range(9):
        x=(i-4)*.35
        slab(oak,(x,1.526,1.557),(.34,2.828,.18))
        if i%3!=1:
            slab(lamp,(x,1.903,1.669),(.227,.752,.064))
    for k in [-1,1]:
        for z in [-1.6,1.6]:
            x=1.576*k
            band(green,.226,3.022,(x,1.52,z),.154,12)
            for y in [.31,2.519,2.93]:band(gold,.231,.136,(x,y,z),n=12)
        slab(lamp,(k*1.632,1.8,0),(.096,.89,2.55))
        for j in range(7):slab(oak,(k*1.724,1.813,.396*(j-3)),(.14,1.014,.095))
    for y,h,b,m in [(.106,.212,3.68,slate),(.29,.103,3.54,bronze),(1.39,.058,3.453,gold),(2.42,.15,3.51,green),(2.823,.26,3.832,bronze),(3.003,.094,3.94,gold),(3.14,.18,4,slate)]:
        slab(m,(0,y,0),(b,h,b-.047),.025)
    for x in [-1.72,-.87,0,.87,1.72]:
        slab(green,(x,3.498,1.78),(.538,.666,.354),.034)
        slab(gold,(x,3.849,1.78),(.59,.077,.41))
        coin(gold,.075,.05,(x,3.55,1.977),8)
    for s in [-1,1]:
        wing(s,s*.52,3.603,-1.16,.83)
    rod(-1.28,3.198,-.73,.788)
    end('wall')
def road():
    slab(slate,(0,-.339,-.4),(8,.39,3.78))
    for i in range(5):
        for j in range(4):
            slab(rose if i in (0,4) else stone,(-3+2*j,-.086,-1.906+.751*i),(1.991,.172,.745),.013)
    for z in [-1.546,.72,1.348]:slab(gold,(0,0,z),(8,.016,.047),.004)
    slab(bronze,(0,-.136,1.502),(8,.255,.229),.029)
    slab(gold,(0,-.069,1.626),(8,.021,.022),.005)
    for x in [-3,-1,1,3]:
        slab(green,(x,-.152,1.525),(.256,.328,.277))
        coin(gold,.074,.061,(x,-.125,1.672),8)
    end('road')
def dock(gate=False):
    band(slate,2.31,7.53,(0,-3.795,0),2.61)
    for r,y,h,m in [(2.67,-.225,.323,bronze),(2.711,-.096,.113,gold),(2.45,.24,.498,green),(2.571,.526,.1,gold),(2.359,3.438,.284,green),(2.526,3.587,.081,gold)]:
        band(m,r,h,(0,y,0))
    for i in range(12):
        a=i*pi/6;x=2.141*cos(a);z=2.141*sin(a)
        band(stone,.157,2.697,(x,1.931,z),.132)
        for y in (.774,3.174):band(bronze,.207,.238,(x,y,z))
    for s in (-1,1):
        for i in range(10):
            a=i/9
            def vane(u,t):
                b=a+(u-.5)*.167*(1-t**4)
                return (s*(1.9+t*(5.72-1.42*a)+.24*sin(pi*u)*t**5),.18-1.12*b+t*t*(2.89-2.27*b)+t*(.26-.84*b),.128*i+.17*sin(pi*u)-1.51*t)
            for lo,hi,m in [(0,.83,green if i%2 else bronze),(.83,.895,gold),(.895,1,bronze)]:
                o=sheet(m,[[vane(j/5,lo+(hi-lo)*k/6) for j in range(6)] for k in range(7)])
                thick(o,.047)
            line(edge,.035,*[vane(.5,k*.2) for k in range(6)],k=2,n=5)
        for i in range(6):
            band(gold if i%2 else green,2.669-.03*i,.22,(0,-.59-.33*i,0))
    
    band(green,2.437,1.188,(0,4.22,0),.512,24)
    band(bronze,.542,.176,(0,4.847,0))
    if not gate:rod(0,4.892,0,1.17)
    end('pass' if gate else 'dock')
def clear():
    for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
if __name__=='__main__':
    road();clear();gate();clear();dock();clear();rod(0,0,0);end('mast');clear()
    dock(True);clear();rod(0,0,0)
    for o in list(bpy.context.scene.objects):
        if o.name.startswith('fold'):bpy.data.objects.remove(o,do_unlink=True)
    end('pin')
