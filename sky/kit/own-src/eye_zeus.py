from bl import *
from math import sin,cos,pi
reset()
iv=mat('carved ivory','#e7cda5',.49)
bone=mat('carved ivory edge','#fff5d8',.36)
shadeM=mat('carved ivory dusk','#c39a74')
gold=mat('gold leaf','#ceb17b',.36,.71)
br=mat('antique bronze','#845236',.421,.69)
cu=mat('bronze shadow','#45382d',.48,.67)
dark=mat('black bronze','#172530',.38,.54)
hair=mat('storm silver','#8599a1',.47,.28)
deep=mat('storm steel','#445665',.45,.38)
hi=mat('silver','#ccdbd6',.4,.4)
inlay=mat('glow pupil','#e7a846',.37,.37,'#ffb126',1.31)
gl=mat('glow mint','#cbffff',.3,0,'#86fff0',3)
amber=mat('glow amber','#a74303',.51,.1,'#ff7104',2.32)
def P(x,h,d):return (x,-d,h)
def orb(p,s,m,sub=2):return ball('boss',1,P(*p),(s[0],s[2],s[1]),m,sub)
def line(a,r,m,k=7,res=2,flat=1):
 return tube('lock',[P(*p) for p in a],r,m,side=k,res=res,flat=flat)
def slab(p,s,m,b=.045):return box('block',(s[0],s[2],s[1]),P(*p),m=m,bevel=b,seg=1)
def section(a,m,n=24,powx=.8,folds=0):
 v=[];f=[]
 for j,(h,w,d,l,*x) in enumerate(a):
  for i in range(n):
   t=TAU*i/n
   def curve(z):return math.copysign(abs(z)**powx,z)
   r=1+folds*cos(11*t+j*.32)
   v.append(P((x or [0])[0]+w*curve(sin(t))*r,h,d+l*curve(cos(t))*r))
   if j:
    b=j*n+i;c=j*n+(i+1)%n;f.append((b-n,c-n,c,b))
 f+=[tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))]
 return new('carving',v,f,m,True)
def part(name,p=(0,0,0),parent=None,ao=False):
 o=join([x for x in bpy.context.scene.objects if x.type=='MESH' and not x.parent],name+'Mesh')
 painted(o,.099,3,.12,.08)
 if ao:shadows(o,.76,9,dist=.35)
 e=link(bpy.data.objects.new(name,None));e.location=P(*p)
 bpy.context.view_layer.update()
 o.parent=e;o.matrix_parent_inverse=e.matrix_world.inverted()
 if parent:e.parent=parent;e.matrix_parent_inverse=parent.matrix_world.inverted()
 return e
def head():
 section([(-.94,.37,.11,.56),(-.64,.71,.06,.75),(-.18,.87,0,.81),(.03,.89,.02,.78),(.19,.89,0,.88),(.7,.82,-.04,.89),(1,.57,-.04,.68),(1.2,.06,0,.1)],iv,32,.74)
 section([(-.42,.09,.94,.13),(-.345,.162,1.015,.198),(-.23,.135,.995,.2),(.14,.125,.84,.123),(.27,.18,.77,.127),(.422,.197,.734,.102)],iv,12,.87)
 orb((0,.24,-.47),(.96,1.05,.81),deep,3)
 for s in (-1,1):
  def l(a,*args):return line([(x*s,h,d) for x,h,d in a],*args)
  orb((s*.145,-.35,.965),(.109,.082,.135),shadeM)
  orb((s*.125,-.389,1.041),(.064,.037,.06),cu)
  orb((s*.86,-.18,.05),(.17,.34,.18),iv)
  orb((s*.91,-.17,.19),(.072,.245,.08),shadeM)
  l([(.12,.045,.838),(.34,.042,.81),(.58,.11,.706),(.743,.145,.49)],[.064,.152,.117,.04],cu,10,3)
  l([(.145,.055,.914),(.36,.019,.911),(.575,.077,.839),(.68,.12,.721)],[.004,.088,.054,.002],bone,9,3)
  u=s*.363-.033
  orb((u,.029,.982),(.091,.077,.02),inlay)
  orb((u-.008,.018,.999),(.049,.058,.022),dark)
  orb((u-.024,.039,1.016),(.018,.014,.009),bone,1)
  l([(.142,.044,.948),(.36,.104,.991),(.58,.127,.887),(.73,.146,.748)],[.009,.025,.023,.002],cu)
  l([(.185,-.11,.853),(.374,-.148,.838),(.646,-.07,.765),(.779,.02,.57)],[.003,.018,.009,.001],shadeM)
  for j in range(3):
   l([(.56,.049-.025*j,.835),(.697,.041-.046*j,.695),(.803,.082-.057*j,.558)],[.008,.013,.001],shadeM,5,2)
  l([(.208,-.338,.929),(.442,-.408,.906),(.565,-.617,.831)],[.012,.025,.008],shadeM)
  l([(.043,.195,.934),(.08,.352,.889),(.071,.483,.869)],[.013,.018,.002],shadeM)
  l([(.121,.379,.884),(.297,.428,.827),(.569,.445,.716)],[.006,.013,.001],shadeM)
  l([(.12,-.04,.86),(.36,-.079,.867),(.595,-.029,.786),(.76,.07,.61)],[.015,.049,.048,.01],shadeM)
  l([(.17,-.35,.78),(.42,-.252,.673),(.617,-.21,.555),(.83,-.076,.36)],[.01,.184,.198,.032],iv,8,2)
  l([(.046,.148,.928),(.27,.171,.98),(.56,.244,.87),(.845,.265,.563)],[.047,.118,.123,.004],deep,8,3)
  l([(.1,.18,1),(.34,.238,1.035),(.603,.34,.893),(.873,.326,.537)],[.006,.062,.047,.005],hi)
  # Separate swept strands, raised at the parting, ending below the wreath.
  for i in range(11):
   u=i/10
   d=.963-1.128*u
   z=.942+.452*u+.08*sin(4.32*u)+.046*sin(i*1.72)
   path=[(.012+.044*u,.551+u*.653,d),(.178+.197*u,z+.133,d+.039),(.68+.233*u,z+.164,d-.123),(1.044+.131*u,z-.085,d-.421),(1.158,z-.49,d-.696),(.985,z-.89,d-.72)]
   l(path,[.047,.122,.153,.142,.094,.005],deep if i%4==2 else hair,6,2)
   l([(x,h+.128,d+.065) for x,h,d in path[:5]],[.003,.022,.043,.03,.002],hi if i%3 else deep,5,2)
  for j in range(4):
   z=.075*j
   l([(.04,.607+z,1.069),(.27,.827+z,1.103-z*.17),(.657,.984+z,.989-z*.348),(1.036,.881+z,.587-z*.644),(1.21,.533+z,.241-z*.574)],[.004,.054,.062,.046,.006],hair if j%2 else deep,6,2)
  for i in range(5):
   d=.43-i*.29
   path=[(.74,.67,d),(1.028,.27,d+.06),(1.08,-.32,d-.1),(.98+.097*sin(i*1.78),-.898+.12*sin(i),d-.26),(1.22+.184*sin(i*1.78),-1.339+.136*cos(i*2),d-.47)]
   l(path,[.15,.22,.21,.233,.011],hair if i%2==0 else deep,8,3)
   for j in range(3):
    l([(x+.19*sin(.58*j+.12),h,d+.211*cos(.58*j+.12)) for x,h,d in path],[.003,.027,.02,.041,.002],hi if j!=1 else deep,5,2)
  # olive leaves
  for j in range(5):
   x=.17+.224*j;d=1.05-.32*x*x;h=.55+.08*j
   l([(x,h,d),(x+.19,h+.159,d-.05),(x+.39,h+.42+.036*j,d-.166)],[.014,.118,.003],gold,6,2,.48)
   l([(x,h,d),(x+.22,h+.016,d-.04),(x+.48,h+.139,d-.17)],[.014,.085,.003],br,6,2,.5)
  l([(0,.542,1),(.52,.618,.935),(1.01,.78,.615),(1.24,.867,.03)],.048,gold)
 # Lightning split through the right temple
 line([(.22,.602,.928),(.31,.43,.907),(.292,.38,.902),(.463,.24,.89)],[.01,.021,.025,.004],br,5,1)
 line([(.435,-.055,.88),(.471,-.198,.859),(.409,-.22,.858),(.51,-.47,.775)],[.023,.014,.021,.002],br,5,1)
 orb((0,.63,1.01),(.15,.202,.095),gold)
 neck=part('neck',(0,-.52,0),ao=True)
 line([(-.42,-.709,.814),(-.18,-.611,1),(.18,-.611,1),(.42,-.709,.814)],[.006,.047,.047,.006],cu)
 line([(-.31,-.703,.907),(0,-.674,1),(.31,-.703,.907)],[.01,.069,.01],shadeM)
 for s in (-1,1):
  line([(0,-.44,1),(.21*s,-.477,1.04),(.46*s,-.574,.979),(.677*s,-.746,.814),(.824*s,-.804,.644)],[.05,.113,.139,.082,.009],hi,9,3)
 jaw=part('jaw',(0,-.48,.5),neck)
 orb((0,-.981,.42),(.91,.662,.6),deep,3)
 for i in range(-4,5):
  k=i/4;x=k*.81;j=abs(k)
  a=[(x,-.691+.54*j,.834-j*j*.34),(x*1.04,-.968+.43*j,.958-.31*j*j),(x*1.09+.064,-1.34+.42*j,1.03-.42*j*j),(x*.906-.074*cos(i),-1.594+.54*j+.085*sin(i*3.86),.98-.41*j*j),(x*.82-.051*cos(i),-1.785+.43*j+.071*sin(i*3.86),.874-.4*j*j+.04*cos(i*3.2))]
  line(a,[.079,.176,.198,.126,.005],hair if i%2==0 else deep,8,3)
  for j in [-1,0,1]:
   line([(x+.081*j,h,d+(.191-.032*abs(j))*f) for (x,h,d),f in zip(a,[.5,1,1,.71,.05])],[.003,.023,.024,.021,.001],hi if j else deep,5,3)
 part('beard',(0,-.72,.66),jaw)
 neck.scale=(.96,1,1.133)
 return neck
neck=head()
export('own/eye-head.glb')
linen=mat('verdigris robe','#20535a',.51,.32)
jade=mat('robe shadow','#112f36',.55,.18)
# A continuous weighted cloth surface. The folds fan out from the left hip.
def drape(rows,n,m,fn):
 verts=[];faces=[]
 for j in range(rows):
  for i in range(n):
   verts.append(P(*fn(j/(rows-1),i/(n-1))))
   k=j*n+i
   if i*j:faces.append((k-1-n,k-1,k,k-n))
 return new('linen',verts,faces,m,True)
def scarf(u,v):
 x=-1.82+3.99*v+.19*u
 y=4.64-1.42*v-.526*sin(pi*v)-u*(.48+1.013*sin(pi*v)**1.39)
 z=3.116+.828*sin(pi*v)**.479-.31*u
 f=u*(16.4+5.88*v)+v*3.92+sin(u*8.17+2.25*v)*.89
 return (x,y+.114*sin(f)*v,z+.084*sin(f)+.031*sin(2*f)+.043*sin(11*v+3*u))
drape(32,23,linen,scarf)
for u,r,m in [(0,.072,gold),(.93,.021,gold),(1,.043,br)]:
 line([scarf(u,i/22) for i in range(23)],r,m,6,1)
def lap(u,v):
 x=-2.271+v*1.14-.36*u
 y=4.722-(3.94-1.783*v)*u**1.477+.14*sin(4*v)
 z=2.708+1.429*sin(min(1,u*2.39)*1.571)-.51*u**1.86
 f=v*(14+5*u)+.92*sin(v*8.13+u*3)+1.4*u
 return (x,y+.084*cos(f),z+.074*sin(f)+.038*sin(f*2))
drape(16,25,linen,lap)
for v,r,m in [(0,.064,gold),(.074,.029,gold),(1,.047,br)]:
 line([lap(i/15,v) for i in range(16)],r,m,6,1)
part('train',ao=True)
# The plinth and draught of the chair
for h,w,d,t,m in [(.21,8.5,4,.42,dark),(.47,8.1,3.8,.14,gold),(1.72,7.85,3.62,2.4,cu),(2.93,8,3.66,.25,br),(3.1,7.9,3.7,.1,gold)]:
 slab((0,h,-.58),(w,t,d),m)
slab((0,2.38,-1.92),(7.81,4.52,.75),dark,.11)
chair=part('throne',ao=True)
for s in (-1,1):
 slab((s*1.95,7.61,-1.92),(3.9,5.92,.75),dark,.09)
 slab((s*1.895,10.61,-1.9),(3.79,.3,1),br)
 slab((s*1.93,10.82,-1.9),(3.86,.126,1.05),gold)
 # overlapping eagle pinions in relief, inlaid in the back
 for i in range(9):
  x=3.33-.294*i
  line([(s*x,10.38,-1.49),(s*(x-.05),9.87-i*.105,-1.39),(s*(x-.54),8.74-i*.149,-1.43),(s*(x-1.6),7.69-i*.21,-1.48)],[.12,.224,.182,.003],br if i%2 else cu,7,2,.61)
  line([(s*x,10.36,-1.29),(s*(x-.12),9.54-i*.127,-1.245),(s*(x-.63),8.65-i*.149,-1.23)],[.039,.028,.002],gold,5,2)
 for z,h in [(-1.72,10.91),(1.26,4.81)]:
  x=s*3.747
  low=4.62 if z<0 else 0
  slab((x,(h+low)*.5,z),(.68,h-low,.818),dark,.07)
  for y in [low+.3,low+.68,h-.72,h-.44,h]:slab((x,y,z),(.85,.138,.984),gold if y in [h,.68] else br)
  slab((x,(h+low)*.5,z+.44),(.133,h-low-.58,.113),br)
  if z<0:
   for j in range(4):
    line([(x,7.82,-1.67),(x+s*(.39+j*.135),9.46,-1.53),(x+s*(.26+j*.47),11.63-.37*j,-1.67)],[.21,.269,.003],gold if j==0 else br,6,3)
   part(('backCast' if s<0 else 'backRest'),(s*3.4,4.62,-1.8))
 slab((s*3.51,4.67,-.05),(1.22,.58,4.29),br,.1)
 slab((s*3.51,4.58,-.05),(1.27,.089,4.32),gold)
 # Carved eagles look outward from the ends of the arm rests
 x=s*3.73
 orb((x,3.54,1.93),(.521,.739,.44),cu)
 orb((x,4.06,2.139),(.397,.389,.484),br)
 line([(x,4.12,2.41),(x,4.074,2.812),(x,3.807,2.897)],[.23,.145,.004],gold,9,3)
 for j in [-1,1]:
  orb((x+j*.24,4.166,2.471),(.087,.082,.071),dark)
  line([(x,4.12,2.66),(x+j*.31,4.28,2.48),(x+j*.46,4.18,2.06)],[.079,.088,.027],gold,6,2)
  for i in range(5):
   u=i*.167
   line([(x,3.05+u,2.24),(x+j*.406,3.56+u*.44,2.114),(x+j*(.64+.44*u),3.161,1.93),(x+j*(.32+.67*u),1.09+.79*u,1.82)],[.059,.157,.139,.002],br if i%2 else gold,6,2)
 part('armRest'+str(s),ao=True)
section([(3.2,1.97,0,1.24),(4.39,1.91,.05,1.22),(5.15,1.636,0,1.05),(6.13,1.955,0,1.23),(6.81,2.193,0,1.315),(7.34,2.28,0,1.155),(7.81,1.855,0,.92),(8.11,.876,0,.76),(8.9,.75,0,.742)],dark,44,.81,.029)
# Cascading mantle and torn seam
for i,x in enumerate([0,.177,.553,.82,1.39]):
 line([(-2.2+x*.3,7.1+x*.43,.01),(-2.03+x*.49,6.42+.85*x,.931),(-1.335+x*.42,5.6+x*.82,1.23),(-.035+.13*x,5.11+x*.38,1.29),(1.43,5.19+x*.53,1.126),(2.034,5.74+x*.58,.07)],[.22,.251,.26,.139+.042*i,.194,.17],linen if i in [0,2,3] else jade,9,3)
section([(5.279,.2,1.244,.086),(5.69,1.449,.75,.709),(6.29,1.925,.51,1.076),(6.801,2.016,.53,1.007),(7.234,1.92,.571,.84),(7.751,1.673,.514,.52)],cu,32,.81)
for s in [-1,1]:
 for j in [0,.163]:
  line([(0,5.286+j,1.361),(s*1.065,5.625+j,.997),(s*1.799,6.19+j,.864),(s*2.091,6.811+j,.48)],[.071,.104,.089,.058],br if j==0 else dark,7,3)
for y,r,m in [(4.8,.31,cu),(5.05,.068,gold),(4.51,.072,gold)]:
 torus('girdle',1.879,r,P(0,y,0),m=m,seg=36,side=8).scale.y=.715
for s in (-1,1):
 for i in range(3):
  u=i*.37
  line([(s*(1.15+u),6.62+u,1.18),(s*(1.635+u),7.49,.85),(s*(1.751+u),7.893,-.05),(s*(1.82+u),7.57,-1.33)],[.05,.299,.346,.205],br if i!=0 else gold,9,3)
 for r,d,m in [(.569,1.02,cu),(.486,1.17,gold),(.421,1.225,dark),(.295,1.264,br)]:
  cyl('brooch',r,.146,P(1.922*s,7.387,d),(pi/2,0,0),m,16,bevel=.015)
 for i in range(8):
  a=i*pi/4
  line([(1.922*s+sin(a)*r,7.387+cos(a)*r,z) for r,z in [(.02,1.36),(.252,1.371),(.391,1.309)]],[0,.089,.009],gold,6,1)
 orb((1.922*s,7.387,1.395),(.159,.153,.104),seaGem:=mat('green bronze','#157171',.243,.42))
# Heart exposes the light inside a cleft in the bronze
crack=[(1.095,7.623,1.47),(.77,6.99,1.65),(.83,6.69,1.687),(.494,6.259,1.741),(.653,6.146,1.685),(.232,5.341,1.48)]
for off,m,k in [(-.177,dark,1.64),(.053,amber,1.245),(.278,mat('glow core','#e89617',.4,0,'#ffcf41',4.1),.385)]:
 line([(x,y,z+off) for x,y,z in crack],[v*k for v in [.011,.112,.22,.171,.112,.008]],m,8,1)
for a in [[(.7,6.62,1.78),(.315,6.524,1.719),(.233,6.69,1.665),(-.284,6.531,1.67)],[(.61,6.36,1.744),(1.18,6.12,1.502),(1.235,5.812,1.393),(1.601,5.757,1.27)],[(.77,6.894,1.7),(1.122,7.015,1.546),(1.151,7.236,1.45),(1.459,7.38,1.31)]]:
 line(a,[.096,.051,.035,.002],amber,5,1)
body=part('torso',(0,3.81,0),ao=True)
neck.parent=body;neck.matrix_parent_inverse=body.matrix_world.inverted()
neck.location+=Vector(P(0,9.466,.39));neck.rotation_euler=(.19,0,-.17)
# Small pieces of the shell lift away from the storm, with their own pivots.
def flake(parent,name,origin,u,v,w,matl):
 o=Vector(origin);u=Vector(u);v=Vector(v);w=Vector(w)
 a=[(-.78,-.42),(-.98,.73),(-.06,.94),(.51,.68),(.84,.86),(.97,-.19),(.24,-.96),(.02,-.64)]
 vertices=[];faces=[]
 for layer,(k,z) in enumerate([(1,-.12),(1,-.033),(.92,.0)]):
  for j,(x,y) in enumerate(a):
   vertices.append(P(*(o+k*(x*u+y*v)+w*(z-.088*x*x-.041*y*y))))
   i=layer*8+j;n=layer*8+(j+1)%8
   if layer:faces.append((i-8,n-8,n,i))
 vertices.append(P(*(o+w*.04)))
 for j in range(8):faces.append((16+j,16+(j+1)%8,24))
 faces.append(tuple(reversed(range(8))))
 new('fragment',vertices,[tuple(reversed(f)) for f in faces],matl,False)
 part(name,origin,parent)
for s,side in [(-1,'Cast'),(1,'Rest')]:
 flake(body,'rib'+side,(s*1.52,6.45,1.08),(.426,.13*s,-.274*s),(-.05*s,.578,.014),(.529*s,0,.849),br)
 flake(body,'collar'+side,(s*2.091,7.752,.65),(.49,0,-.153*s),(0,.269,-.339),(.25*s,.65,.735),cu)
 for i in range(7):
  x=1.69+i*.206
  line([(s*x,7.7,-.467),(s*(x+.167),6.291,-1.48),(s*(x+.36),3.49,-1.061),(s*(x+.779),.422+1.91*(i/6)**1.39,.21-.27*i)],[.32,.37,.31,.06],br if i%2 else cu,8,3)
 part('cloak'+side,(s*2,7,-.72),body)
 # upper arm
 line([(s*1.984,7.307,.06),(s*2.568,7.199,.035),(s*2.898,6.565,.099),(s*3.265,5.66,.249)],[.683,.885,.766,.575],iv,14,4)
 for i in range(3):
  line([(s*(2.33+.14*i),7.134-i*.196,.05),(s*(2.47+.14*i),6.976-i*.196,.072)],[.975-i*.044,.93-i*.06],br if i==1 else gold,18,1)
 if s>0:
  for chain in [[(3.13,7.768,.406),(2.902,7.291,.872),(3,7.19,.863),(2.89,6.968,.908)],[(2.941,6.45,.82),(3.116,6.207,.795),(3.08,6.138,.766),(3.32,5.878,.784)]]:
   line(chain,[.002,.027,.014,.002],gl,5,1)
 shoulder=part('shoulder'+side,(s*2.32,7.294,.099),body,True)
 flake(shoulder,'armPlate'+side,(s*2.93,6.694,.774),(.49,.117*s,-.058*s),(-.209*s,.486,.056),(.2*s,0,.98),iv)
 E=Vector((s*3.265,5.66,.249))
 W=Vector((-4.627,6.089,2.451) if s<0 else (3.616,5.506,2.48))
 D=(W-E).normalized()
 orb(E,(.602,.587,.637),iv)
 line([E,E.lerp(W,.248),E.lerp(W,.644),W],[.586,.675,.535,.41],iv,14,4)
 for i,j,r,m in [(.568,.937,.625,br),(.59,.62,.657,gold),(.75,.816,.583,cu),(.9,.95,.539,gold)]:
  line([E.lerp(W,i),E.lerp(W,j)],[r,r-.216*(j-i)],m,16,1)
 elbow=part('elbow'+side,E,shoulder,True)
 # hand local fingers spread
 F=Vector((-.927,.209,.426) if s<0 else (.068,-.514,.857)).normalized()
 A=Vector((.39,0,.91) if s<0 else (1,0,0))
 U=F.cross(A).normalized()
 if U.y<0:U=-U
 def palm(d,x=0,y=0):return W+F*d+A*x+U*y
 for i in range(4):
  x=(i-1.5)*.291
  line([palm(.01,x*.65),palm(.37,x),palm(.755,x)],[.243,.29,.196],iv,9,2)
 line([palm(.11,-.21),palm(.35,-.552),palm(.644,-.79,.235),palm(.897,-.817,.421)],[.286,.23,.17,.118],iv,9,3)
 orb(palm(.89,-.815,.418),(.138,.142,.139),iv)
 wrist=part('wrist'+side,W,elbow,True)
 for i in range(4):
  x=(i-1.5)*.283;L=[.91,1,.902,.713][i];u=(.27+.131*i) if s<0 else -.374-.12*sin(i*1.5)
  a=[palm(.652,x),palm(.752+.348*L,x*1.12,u*.111),palm(.759+.657*L,x*1.203,u*.597),palm(.601+.926*L,x*1.209,u)]
  line(a,[.185,.151,.139,.111],iv,9,2)
  orb(a[-1],(.109,.112,.117),iv)
 part('fingers'+side,palm(.667),wrist,True)
 # the legs hinge as the bronze opens
 H=Vector((s*1.17,3.763,.03));K=Vector((s*1.412,3.712,2.833))
 line([H,H.lerp(K,.32),H.lerp(K,.72),K],[1.022,1.159,.997,.893],cu,16,3)
 for i in range(7):
  t=i*.49-1.42
  line([H.lerp(K,j)+Vector((sin(t+j*.309)*s,cos(t+j*.309),0))*r for j,r in [(0,.868),(.351,1.054),(.746,.93),(1,.762)]],[.25,.236,.227,.157],br if i%2 else cu,8,2)
 hip=part('hip'+side,H)
 section([(.39,.55,2.88,.521,s*1.46),(1,.569,2.892,.572,s*1.46),(2.806,.827,2.899,.762,s*1.43),(3.748,.959,2.83,.953,s*1.412),(4.285,.721,2.79,.673,s*1.412),(4.562,.191,2.799,.221,s*1.412)],br,36,.94,.019)
 orb((s*1.411,3.841,3.133),(.806,.829,.735),iv,3)
 for h,r,m in [(.861,.664,gold),(1,.671,cu),(3.116,.943,gold)]:
  torus('edge',r,.07,P(s*1.44,h,2.879),m=m,seg=28,side=6)
 for shift,r,m in [(0,.096,cu),(.106,.038,gold)]:
  line([(s*(1.412+.918*sin(t)),3.708+shift-.299*cos(t),2.864+.966*cos(t)) for t in [-1.56,-1.15,-.76,-.39,0,.39,.76,1.15,1.56]],r,m,6,2)
 orb((s*1.46,.417,3.322),(.676,.364,.988),iv,3)
 for i in range(5):orb((s*(.981+i*.238),.347,4.338-.041*i),(.154-.009*i,.189-.01*i,.252),iv)
 slab((s*1.46,.129,3.422),(1.426,.251,2.36),cu,.12)
 for d in [3.53,3.958]:
  line([(s*(1.46+.646*sin(t)),.338+.454*cos(t),d) for t in [-1.7,-1,-.4,0,.4,1,1.7]],.115,br)
 knee=part('knee'+side,K,hip,True)
 flake(knee,'shin'+side,(s*1.586,2.369,3.567),(.537,.089*s,-.132*s),(.035*s,.675,.111),(.136*s,0,.991),br)
 flake(knee,'edge'+side,(s*1.95,1.74,3.271),(.304,.039*s,-.242*s),(.037*s,.588,.11),(.611*s,0,.791),cu)
 flake(hip,'thigh'+side,(s*1.63,4.675,1.663),(.486,-.188*s,0),(.051*s,.022,-.748),(.247*s,.961,.064),iv)
export('own/eye-zeus.glb')
