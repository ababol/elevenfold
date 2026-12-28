import sys; sys.path.insert(0, '.'); from elk import *
# The White Bull wears the red moon from tip to tip.
E = Elite('sky-C',
    body=('base',0,2,0), neck=('body',0,2.13,.54), head=('neck',0,2.45,1.49),
    earL=('head',.39,2.7,1.42), tail=('body',0,2.41,-1.62), tuft=('tail',0,1.4,-2.14),
    foreL=('body',.42,1.88,.75), kneeL=('foreL',.42,.84,.99), shoeL=('kneeL',.42,.26,.75),
    hindL=('body',.4,1.92,-1.13), hockL=('hindL',.4,.86,-1.57), heelL=('hockL',.4,.26,-1.26),
    bell=('neck',0,1.34,1.35), eyeL=('head',.514,2.53,1.88),
    prize=('neck',0,2.85,.72))
milk, lilac, snow = '#ffefdf','#b5b2da','#fffaf1'
blue, ink, gold, wine = '#26375c','#17152e','#f6bd56','#812443'
side = (1,0,0)

def horns(q):
    # A skew plane through the poll gives both horns a clear span in profile.
    steps = (25,15,9)[q]
    path = [(0,3.04,1.44,.27),(.45,3.14,.86,.24),(.72,3.43,.56,.165),
            (.88,3.79,.38,.09),(.85,4.19,.4,.002)]
    path = [(-x,y,2.88-z,w) for x,y,z,w in path[:0:-1]] + path
    line = curve(path,steps)
    g = limb(line,'#ea2219',(12,8,5)[q],.85,(1,0,1),50)
    g.paint(MOON_D,lambda v: .86*sm(3.13,2.77,v[:,1]))
    g.fade(MOON_L,3.96,4.22)
    E.add('head',*glow(g))

def build(q):
    def N(a,b,c): return (a,b,c)[q]
    add,both = E.add,E.both
    def shape(j,path):
        add(j,form(path,milk,N(18,10,6),.91,'z',55).fade(lilac,2,1.04))
    shape('body',[(-1.83,.21,.31,2.08),(-1.66,.52,.59,2.02),(-1.24,.71,.72,2),
                  (-.66,.67,.61,2.05),(.05,.81,.91,2.06),(.58,.9,.98,2.03),
                  (.97,.75,.86,2.05),(1.2,.43,.58,2.12)])
    shape('neck',[(.11,.63,.77,2.11),(.54,.91,1.08,2.12),(.89,.88,.93,2.14),
                  (1.25,.68,.77,2.19),(1.54,.48,.54,2.29)])
    shape('head',[(1.18,.32,.39,2.46),(1.53,.61,.6,2.47),(1.85,.53,.55,2.4),
                  (2.12,.4,.39,2.18),(2.32,.37,.31,2.03)])
    add('head',form([(1.94,.34,.22,1.96),(2.18,.47,.32,1.95),(2.43,.44,.28,1.97),
                     (2.5,.28,.18,1.97)],blue,N(12,8,6),.74,'z',50),warn=True)
    both('earL',blade([(.34,2.69,1.48,.06),(.74,2.67,1.23,.155),(1.04,2.81,.94,.003)],milk,.46,(1,0,1)))
    both('eyeL',ball((.514,2.53,1.88),(.08,.14,.18),ink,n=N(10,6,4),m=N(6,4,3)))
    horns(q)
    if q==2:
        both('eyeL',Part([(.6,2.52,1.81),(.6,2.415,1.924),(.54,2.52,2.044),(.588,2.608,1.916)],
                         [(0,1,2),(2,3,0)],gold).shine(1))
    if q<2:
        both('eyeL',ball((.557,2.51,1.923),(.049,.097,.097),gold,n=N(10,6,4),m=N(6,4,3)).shine(1))
        both('head',blade([(.45,2.75,1.58,.018),(.56,2.69,1.82,.095),(.44,2.56,2.074,.042)],blue,.62,(1,0,.4)))
        both('head',ball((.35,2.049,2.407),(.085,.085,.118),ink,n=N(9,5,4),m=N(5,3,3)))
        add('head',torus((0,1.775,2.36),.197,.045,gold,axis='z',n=N(18,10,6),m=N(6,4,3)))
    if q==0:
        both('eyeL',ball((.593,2.52,1.953),(.029,.073,.047),ink,n=8,m=5),
             ball((.622,2.557,1.943),.025,snow,n=6,m=4).shine(1))
        both('earL',blade([(.56,2.68,1.42,.04),(.8,2.68,1.28,.092),(.98,2.78,1.04,.002)],'#c17778',.54,(1,0,1)))
        add('head',blade([(0,3.17,1.59,.067),(0,3,1.89,.245),(0,2.8,2.05,.14),(0,2.57,2.12,.012)],snow,.69))
        both('head',blade([(.15,3.06,1.57,.108),(.31,2.975,1.79,.18),(.45,2.74,1.9,.015)],milk,.86))
        both('head',blade([(.24,2.45,2.01,.094),(.51,2.29,1.69,.184),(.48,2.14,1.34,.003)],milk,.53,side))
    # Shoulder to knee, haunch to hock.
    for front in (True,False):
        hip,knee,foot = ('foreL','kneeL','shoeL') if front else ('hindL','hockL','heelL')
        x,y,z = E.at[hip]
        a,b,c = E.at[knee]
        d,e,f = E.at[foot]
        upper = [(x,y+.42,z,.21),(x,y,z,.42 if front else .47),
                 (x,1.4,z+.09,.31 if front else .41),(x,b+.11,c,.176),(x,b-.12,c,.125)]
        lower = [(x,b+.13,c,.115),(x,b,c,.174),(x,.42,f-.04,.109),(x,.2,f,.15)]
        both(hip,limb(upper if q<2 else upper[1:],milk,N(12,7,4),.91,side,52).fade(lilac,1.65,.84))
        both(knee,limb(lower if q<2 else lower[1:],lilac,N(9,6,4),1,side,50).fade(blue,.67,.28))
        both(foot,form([(0,.17,.24,f+.066,x),(.12,.182,.24,f+.05,x),(.313,.133,.137,f,x)]
                       [::2 if q==2 else 1],blue,N(10,7,5),.71))
        if q<2:
            both(knee,form([(.33,.16,.154,f-.02,x),(.45,.14,.146,f-.035,x)],gold,N(10,6,4)))
        if q==0:
            both(foot,blade([(x-.14,.13,f+.201,.008),(x,.115,f+.299,.04),(x+.14,.13,f+.201,.01)],ink,.33))
    add('tail',limb([(0,2.46,-1.52,.123),(0,2.29,-1.97,.087),(0,1.98,-2.09,.054),
                     (0,1.36,-2.14,.073)],milk,N(9,6,4)))
    add('tuft',limb([(0,1.5,-2.14,.06),(0,1.06,-2.28,.177),(0,.66,-2.07,.006)],blue,N(9,6,4)))
    sash=[(0,3.08,.46,.115),(.71,2.79,.57,.157),(.91,2.29,.74,.195),
          (.81,1.81,.99,.19),(.42,1.42,1.26,.15),(0,1.34,1.35,.125)]
    both('neck',limb(sash,wine,N(10,6,4)))
    if q==0:
        both('neck',limb([(x,y,z-.154,.062) for x,y,z,r in sash],gold,7))
        add('bell',form([(.84,.138,.136,1.44),(.92,.2,.17,1.42),(1.14,.12,.12,1.4),
                        (1.34,.058,.068,1.36)],gold,10))
    # Folded lily cups. Their tips face out over the dark backing leaves.
    for j,(x,y,z,r) in enumerate([(.43,3.095,.49,.204),(.83,2.81,.589,.261),
             (1.04,2.42,.726,.321),(1.042,2,.891,.262),(.872,1.678,1.16,.286),(.46,1.385,1.41,.2)]):
        p=A(x,y,z)
        n=unit(A(x,(y-2.25)*.68,z-.6))
        u=unit(np.cross(n,side if abs(n[0])<.57 else A(0,1,0)))
        v=np.cross(n,u)
        if q==2:
            petals=[p+n*.14]
            for i in range(8):
                angle=i*np.pi/4+j
                petals.append(p+n*.168+(u*np.cos(angle)+v*np.sin(angle))*r*(.58 if i%2 else 1.12))
            flower=Part(petals,[(0,i+1,(i+1)%8+1) for i in range(8)],snow)
            both('neck',flower.paint(gold,[1]+[0]*8).shine(1))
            continue
        for i in range(N(6,5,4)):
            a=i*2*np.pi/N(6,5,4)+j*2
            h=r*(np.cos(a)*u+np.sin(a)*v)
            w=np.cross(n,h)*.365
            mid=p+h*.57+n*r*.28
            tip=p+h+n*r*.64
            pts=[p,mid-w,tip,mid+w,mid+n*r*.29]
            if q==0:
                g=Part(pts,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],snow)
                g.paint('#dd8180',[1,.3,0,.23,.09])
            else:
                g=Part(pts[:4],[(0,1,2),(2,3,0)],milk)
            both('neck',*glow(g))
        if q<2:
            both('neck',ball(p+n*r*.39,r*.312,gold,n=N(8,5,4),m=N(4,3,3)))
            for d in ((-1,1) if q==0 else (-1,)):
                leaf=unit(A(.045,.5*d,-d))
                both('neck',blade([(*p,.036),(*(p+leaf*.23),.129),(*(p+leaf*.437+n*.12),.002)],
                     '#24465a' if d==1 else '#3f6873',.48,n))
E.save(build, 'sky-C/sky-C.glb')
