from king_kit import *
parts={}
def group(name,p):
    taken=set(x[0] for x in parts.values())
    o=join([x for x in bpy.context.scene.objects if x not in taken],name)
    parts[name]=o,Vector(P(*p))
night=mat('storm feather','ebc194',.5,.18,double=True)
blue=mat('blue feather','ffefce',.38,.22,double=True)
slate=mat('slate plume','fff8e6',.41,.2,double=True)
sun=mat('amber bronze','ffc570',.35,.61,double=True)
white=mat('breast feather','f1e7d5',.57)
milk=mat('silver nape','ead6bc',.52)
amber=mat('beak','f8ac3d',.34,.32)
iris=mat('eye','ffffd8',.22,.08,'61dfff',3.3)
ember=mat('heart','ffef79',.24,.15,'ffab27',5)
# Separate quills with a cambered vane, not a cutout wing.
for s in [-1,1]:
    def arc(m,r,*p,**kw):return line(m,r,*[(s*x,y,z) for x,y,z in p],**kw)
    arc(night,[.8,.89,.53,.2],(.5,.2,0),(2.21,1,.04),(4.38,1.58,-.32),(7.22,1.26,-1.23),n=11,k=5)
    for row in range(4):
        count=[18,16,14,13][row]
        for j in range(count):
            u=j/(count-1)
            start=.76+u*5.58
            # spread the outer primaries like fingers
            tx=1.38+10.98*(u**1.13)
            ty=-2.86+1.57*u+4.35*u**4+.13*cos(u*9)
            base=.56+1.33*sin(u*2.36)
            reach=[1,.696,.47,.273][row]
            def quill(t,b):
                k=t*reach
                w=(.28+.228*k)*(.14+.86*sin(pi*t**1.39)**.58)
                if row==0 and u>.66:w*=1-.56*t**3
                x=start+(tx-start)*k+.386*sin(pi*k)
                y=base+(ty-base)*k+.214*sin(k*pi)-.46*sin(pi*k)*u*u
                z=-.81*u*u-.82*k+.244*row+.14*(1-abs(b))-.17*k*k+u*.36
                return (s*(x+w*b*(1-.83*u**2)),y+w*b*(.19+u**2),z+.11*b)
            m=[[blue,night,slate],[sun,blue,blue],[slate,blue,night],[sun,blue,slate]][row][j%3]
            sheet(m,[[quill(k/12,b) for b in (-1,-.28,0,.39,1)] for k in range(13)])
            if row<2:
                line(edge if j%3==0 else bronze,[.043,.038,.024,.004],*[quill(t,0) for t in (0,.4,.7,.98)],k=3,n=5)
            if row==0 or row==3:
                line(gold if row==3 else edge,[.012,.025,.004],*[quill(t,1) for t in (.23,.69,.989)],k=4,n=4)
    for i in range(7):
        a=i/6
        arc(gold if i%2 else bronze,[.086,.204,.014],(1+a*3.97,.46+1.244*sin(a*1.93),.64-.46*a),(1.54+a*4.29,1.007+1.19*sin(a*1.93),.67-.46*a),(2.1+a*5.19,1.57+1.11*sin(a*1.94),.23-.43*a),f=.53)
    group('wing'+str(s),(s*.69,.52,0))
# breast, folded tail, mantle
egg(night,(0,-.17,0),(1.51,1.84,1.19),3)
# Mantle feathers curl forward over the shoulders, with a second
# layer of shorter overlapping breast coverts below the clasp.
def covert(m,x,y,z,dx,dy,dz,w):
    def feather(t,b):
        span=w*(.41+.68*sin(t*pi))*min(1.,(1.-t)*3.2)
        return (x+dx*t+b*span,y+dy*t-b*span*dx/dy,z+t*dz+.064*(1.-abs(b))+.071*sin(t*pi))
    sheet(m,[[feather(t,b) for b in (-1,-.28,0,.28,1)] for t in (0,.23,.47,.69,.83,.997)])
for s in [-1,1]:
    for j in range(3):
        for i in range(6):
            a=i/5
            covert([night,blue,slate,blue][(i+j)%4],s*(.825+1.24*a),.78+.72*a-.28*j,1.072-.087*j+.038*a,s*(.42+.37*a),-.627+.13*a,.006-.083*j,.19)
    for j in range(3):
        for i in range(4-j):
            a=i+.34*j
            covert([blue,night,slate,blue][(2*i+j)%4],s*(.093+a*.195),-.85-.264*j+.091*a,1.207-.117*j-.066*a,s*(.045+.087*a),-.592-.046*sin(8*a),-.148,.162)
for i in range(-4,5):
    x=i*.302
    line(blue if i%2 else slate,[.248,.367,.064],(.14*x,-.39,-.56),(x,-1.61,-1.44),(x*1.56,-3.18+.48*x*x,-3.21),f=.46)
for s in [-1,1]:
    def arc(m,r,*p,**kw):return line(m,r,*[(s*x,y,z) for x,y,z in p],**kw)
    for i in range(6):
        a=i/5
        arc([blue,night,sun][i%3],[.112,.276,.009],(.21,-1.01+1.3*a,.86),(.638,-1.14+1.33*a,1.02),(.99+a*.78,-1.49+a*.91,.416),f=.56)
    arc(gold,.07,(.01,-.59,1.178),(.61,-.22,1.158),(1.382,.51,.698))
    for j in range(3):
        arc(edge if j==0 else gold,[.061,.132,.003],(.08,-.668-j*.155,1.206),(.38,-.565-j*.145,1.205),(.8-j*.09,-.254-j*.169,1.12),f=.6)
coin(bronze,.408,.14,(0,-.59,1.183))
coin(edge,.321,.18,(0,-.59,1.223))
egg(ember,(0,-.59,1.343),(.248,.282,.127))
for s in (-1,1):
    for i in range(3):
        q=.116*i
        line(edge if i==0 else gold,[.082,.074,.006],(s*.25,-.526-q,1.336),(s*.514,-.431-q,1.275),(s*(.811-.38*q),-.207-1.42*q,1.123),n=6)
line(gold,[.106,.151,.078,.001],(.085,-.268,1.25),(0,-.116,1.304),(-.193,-.146,1.382),(-.236,-.261,1.415))
egg(ink,(-.071,-.116,1.461),(.044,.033,.027))
group('breast',(0,0,0))
for s in (-1,1):
    x=s*.86
    line(blue,[.467,.498,.252],(x*.73,-1.12,.08),(x,-1.63,.536),(x,-2.164,.691),n=11)
    for j in range(2):
        for i in range(3):
            covert([slate,blue,night][(i+j)%3],x+(i-1)*.178,-1.43-.209*j,.944+.004*j-.046*abs(i-1),(i-1)*.109,-.495+.098*abs(i-1),.012,.161)
    line(amber,[.223,.192,.28],(x,-1.989,.536),(x,-2.352,.991),(x,-2.553,1.31))
    for i in (-1,0,1):
        a=x+i*.283
        line(amber,[.155,.145,.096],(x,-2.463,1.24),(a,-2.557,1.638),(a,-2.762,1.729))
        line(ink,[.112,.09,.005],(a,-2.738,1.714),(a,-2.965,1.721),(a-.041*s,-3.135,1.436))
    line(ink,[.16,.101,.01],(x,-2.628,1.185),(x,-2.924,1.076),(x,-3.127,1.326))
    group('foot'+str(s),(x,-1.173,.148))
# White hackles turn from the sternum up to the skull.
line(milk,[1.09,.92,.79,.69],(0,.14,.08),(0,.93,.42),(0,1.63,.88),(0,1.84,1.35),n=18,k=4)
for j in range(3):
 for i in range(-7,8):
    a=i*.33
    b=1.64-j*.36
    line(white if (i+j)%3 else milk,[.18,.27,.25,.006],
      (.62*sin(a),b,1.01-.18*j+.57*cos(a)),(.75*sin(a),b-.26,.83-.22*j+.68*cos(a)),
      (.84*sin(a),b-.55,.65-.2*j+.84*cos(a)),(1.02*sin(a),b-.99+.21*sin(a*3),.28-.18*j+.91*cos(a)),k=3,n=7)
group('hackles',(0,.64,.41))
# Slimmer skull, deep angular orbit, low crown following the brow.
egg(white,(0,1.92,1.33),(.873,.84,1.12),3)
for s in [-1,1]:
    def arc(m,r,*p,**kw):return line(m,r,*[(s*x,y,z) for x,y,z in p],**kw)
    for i in range(7):
        a=i/6
        arc(white if i%3 else milk,[.15,.22,.006],(.41+.31*a,1.76+.74*a,1.93-.74*a),(.73+.124*a,1.56+.86*a,1.19-.5*a),(.73+.51*a,1.+1.47*a,.44-.68*a),n=8,k=3)
    arc(ink,[.035,.199,.139,.002],(.17,1.94,2.426),(.547,1.966,2.214),(.81,2.15,1.75),(.98,2.29,1.06))
    arc(iris,[.011,.086,.009],(.302,1.897,2.482),(.622,1.98,2.35),(.89,2.143,1.86))
    egg(ink,(s*.644,1.99,2.398),(.038,.074,.032))
    arc(white,[.084,.159,.113,.002],(.09,2.044,2.47),(.44,2.133,2.418),(.8,2.32,1.976),(1.091,2.46,1.03))
    arc(gold,.061,(0,2.44,2.224),(.58,2.565,1.84),(.78,2.53,1.34))
    for j in range(5):
        a=j/4
        x=.078+.605*a;z=2.24-.84*a
        oak(s,(x,2.45+.086*a,z),(x+.14,2.765+.11*a,z-.49),.116)
coin(gold,.123,.119,(0,2.47,2.264),8)
coin(green,.072,.144,(0,2.47,2.281),8)
line(bronze,[.254,.26,.073],(0,1.65,2.057),(0,1.396,2.627),(0,1.445,3.19),n=12)
line(ink,[.37,.298,.102],(0,1.7,2.1),(0,1.526,2.76),(0,1.514,3.24),n=12)
line(amber,[.381,.41,.281,.165,.003],(0,1.84,2.1),(0,1.856,2.685),(0,1.66,3.19),(0,1.319,3.42),(0,.893,3.27),n=15,k=6)
for s in (-1,1):egg(bronze,(.323*s,1.992,2.884),(.054,.045,.134))
group('raptor',(0,1.77,1.21))
for o,p in parts.values():painted(o,.136,2.3,.12,.086)
shadows([o for o,p in parts.values()],.39,12)
for o,p in parts.values():o.data.transform(Matrix.Translation(-p));o.location=p
export('own/iris-eagle.glb')
