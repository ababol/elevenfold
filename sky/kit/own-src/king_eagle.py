from king_kit import *
parts={}
def group(name,p):
    taken=set(x[0] for x in parts.values())
    o=join([x for x in bpy.context.scene.objects if x not in taken],name)
    parts[name]=o,Vector(P(*p))
night=mat('storm feather','172134',.5,.18,double=True)
blue=mat('blue feather','364f64',.38,.22,double=True)
slate=mat('slate plume','55748d',.41,.2,double=True)
sun=mat('amber bronze','bc6b39',.35,.61,double=True)
white=mat('breast feather','f1e7d5',.57)
milk=mat('silver nape','b0c1c6',.52)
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
# nape, eye line and heavy hooked bill
egg(white,(0,.926,1.02),(.98,.984,1.073),3)
for s in [-1,1]:
    def arc(m,r,*p,**kw):return line(m,r,*[(s*x,y,z) for x,y,z in p],**kw)
    for i in range(8):
        a=i/7
        arc(white if i%3 else milk,[.157,.264,.006],(.414+.28*a,.88+a*.62,1.34-a*.42),(.746+.261*a,.364+1.024*a,1.237-.716*a),(.66+1.06*a,-.23+1.763*a,.91-1.11*a),n=8,k=4)
    arc(ink,[.04,.245,.178,.002],(.154,.984,2.045),(.503,.987,1.836),(.821,1.169,1.527),(1.209,1.355,1.132))
    arc(iris,[.015,.091,.012],(.242,.941,2.117),(.52,.989,2.053),(.863,1.155,1.779))
    egg(ink,(s*.494,.975,2.132),(.051,.088,.035))
    arc(white,[.086,.177,.118,.004],(.079,1.028,2.089),(.429,1.188,2.036),(.884,1.432,1.594),(1.334,1.674,.981))
    arc(gold,.082,(0,1.423,1.942),(.61,1.524,1.693),(.92,1.593,1.042))
    for j in range(6):
        a=j/5
        x=.106+.86*a;z=1.937-a*.811
        oak(s,(x,1.461,z),(x+.29,1.976+a*.53,z-.29),.145)
coin(gold,.159,.119,(0,1.46,1.963),8)
coin(green,.096,.144,(0,1.46,1.971),8)
group('raptor',(0,.42,.71))
line(bronze,[.26,.288,.127],(0,.61,1.71),(0,.393,2.212),(0,.464,2.608),n=12)
line(ink,[.37,.327,.144],(0,.666,1.801),(0,.489,2.292),(0,.46,2.629),n=12)
line(amber,[.332,.399,.249,.114,.003],(0,.794,1.814),(0,.741,2.287),(0,.619,2.676),(0,.356,2.826),(0,.031,2.712),n=13,k=5)
for s in (-1,1):egg(bronze,(.29*s,.923,2.429),(.06,.046,.128))
group('bill',(0,.8,1.79))
for o,p in parts.values():painted(o,.136,2.3,.12,.086)
shadows([o for o,p in parts.values()],.95,9)
for o,p in parts.values():o.data.transform(Matrix.Translation(-p));o.location=p
export('own/king-eagle.glb')
