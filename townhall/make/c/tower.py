# Blender z is height. The helpers take x, height and depth towards the viewer.
import sys, os
sys.dont_write_bytecode=True
sys.path.insert(0,os.path.abspath('../ref'))
from bl import *
from math import sin, cos, pi
reset()
stone=mat('marble honey','#f4ddbb')
cream=mat('lime plaster','#ffe8d0')
shadeStone=mat('marble umber','#b18268')
dark=mat('iron peacock','#214049')
teal=mat('enamel','#286564')
gold=mat('brass','#ffbe4a')
cast=mat('casting','#ffc143')
wine=mat('cloth wine','#641c3b')
wood=mat('oak','#72362b')
light=mat('dawn','#ffcb86')
spark=mat('spark','#ffda7c')
def block(x,y,z,w,h,d,m,b=0):
 return box('ashlar',(w,d,h),(x,-z,y),m=m,bevel=b,seg=1)
def shape(x,y,z,pts,d,m):
 return plate('relief',pts,d,(x,-z,y),m=m)
def arc(r,n=12):
 return [(r*cos(i*pi/n),r*sin(i*pi/n)) for i in range(n+1)]
def arch(x,y,z,r,w,d,m):
 shape(x,y,z,arc(r+w)+arc(r)[::-1],d,m)
sys.path.insert(0,os.path.dirname(__file__))
from finish import finish, course, contacts
from math import exp
sun=mat('bright enamel','#ffca62')
cider=mat('bronze','#ad5926')
pearl=mat('alabaster marble','#fff0ce')
mulberry=mat('plaster shadow','#57343c')
pear=mat('pear wood','#bc6940')
amber=mat('casting dusk','#ca731c')
glint=mat('spark pale','#ffc65b')
def cutout(x,y,z,r,h,d,m):
 return shape(x,y,z,[(r,-h)]+arc(r)+[(-r,-h)],d,m)
def jewel(x,y,z,r,m,stretch=1):
 return ball('cabochon',r,(x,-z,y),scale=(1,.72,stretch),m=m,sub=2)
def star(x,y,z,r,m,k=1.22):
 shape(x,y,z,[(r*u,r*v*k) for u,v in [(0,1),(.26,.26),(1,0),(.26,-.26),(0,-1),(-.26,-.26),(-1,0),(-.26,.26)]],.044,m)
def band(x,y,z,r,h,m,n=12):
 return cyl('edge',r,h,(x,-z,y),m=m,seg=n)

def bell(x,y,z,s,big=False):
 # A dark mouth, flared lip, and a hand painted glint that stays on the casting.
 L=(x,-z,y)
 n=32 if big else 12
 def turn(prof,m):
  return lathe('voice',[(a*s,b*s) for a,b in prof],n,L,m=m)
 def gild(p,n,base):
  a=(p.x-x)/s
  h=(y-p.z)/s
  f=.45+.45*exp(-((a+.18)/.24)**2)+.18*exp(-((a-.34)/.08)**2)
  f*=1-.42*exp(-((h-.42)/.24)**2)
  return (f,f**1.7,f**2)
 p=[(.766,-1.45),(.747,-1.37),(.59,-1.22),(.50,-1.04),(.43,-.56),(.38,-.39),(.25,-.27),(.12,-.236),(0,-.23)]
 paint(turn(p,cast),gild)
 turn([(0,-1.36),(.65,-1.48),(.75,-1.48),(.755,-1.405)],cider)
 turn([(.744,-1.454),(.785,-1.43),(.78,-1.36),(.71,-1.322)],sun)
 turn([(.415,-.52),(.46,-.49),(.43,-.423),(.39,-.407)],gold)
 band(x,y-.15*s,z,.119*s,.36*s,cider,10)
 band(x,y-1.436*s,z,.065*s,.26*s,cider,8)
 jewel(x,y-1.566*s,z,.143*s,glint,1.18)
 if big:
  turn([(.523,-1.1),(.541,-1.084),(.52,-1.028),(.49,-1.01)],gold)
  turn([(.598,-1.235),(.62,-1.217),(.56,-1.16)],amber)
  turn([(.66,-1.471),(.715,-1.493),(.757,-1.477)],glint)
  star(x,y-.79,z+.477,.155,cider,1.3)
  star(x,y-.79,z+.51,.118,spark,1.4)
  for a in [-1,1]:
   shape(a*.318,y-.792,z+.365,[(0,.098),(.052,0),(0,-.1),(-.052,0)],.085,gold)
  band(0,y-.205,z,.174,.14,gold)
def crest(y,z,s):
 # A morning star in a blue field, repeated on the bell and banners.
 for dz,r,m in [(0,1.12,cider),(.05,1,sun),(.09,.82,teal)]:
  shape(0,y,z+dz,[(s*r*u,s*r*v) for u,v in [(-.4,.28),(0,.36),(.4,.28),(.35,-.1),(.24,-.26),(0,-.43),(-.24,-.26),(-.35,-.1)]],.102,m)
 star(0,y,z+.151,.211*s,spark)
def portal():
 for j,(w,d,m) in enumerate([(2.38,1.03,shadeStone),(2.12,.84,stone),(1.89,.63,pearl)]):
  block(0,.068+.115*j,1.065-.1*j,w,.14,d,m,.026)
 H=1.522
 cutout(0,H,.79,.952,1.186,.22,mulberry)
 cutout(0,H,.914,.742,1.177,.103,cider)
 cutout(0,H,.981,.65,1.175,.07,light)
 arch(0,H,1.03,.633,.06,.082,sun)
 # The deep reveal separates lit glass from the face of the stone.
 for a in [-1,1]:
  block(.686*a,.94,1.013,.09,1.182,.12,gold,.016)
  block(.866*a,.916,.932,.24,1.2,.39,stone,.03)
  block(.87*a,1.49,.95,.314,.133,.45,pearl,.025)
  block(.87*a,.47,.95,.31,.23,.432,shadeStone,.028)
  block(.315*a,.936,1.05,.572,1.14,.11,wood,.026)
  for p in [.162,.319,.476]:
   block(p*a,.94,1.112,.151,1.004,.044,pear,.012)
  for h in [.66,1.26]:
   block(.452*a,h,1.15,.301,.067,.05,sun,.009)
  block(.059*a,.942,1.139,.048,1.1,.07,gold)
  jewel(.151*a,.92,1.179,.065,sun)
  block(.315*a,.936,1.15,.081,.575,.051,wood,.013)
 block(0,1.509,1.07,1.37,.095,.15,cider,.018)
 for a in [-.94,0,.94]:
  block(-.31*sin(a),H+.311*cos(a),1.054,.045,.62,.064,cider).rotation_euler.y=-a
 jewel(0,H+.019,1.11,.158,sun)
 for i in range(11):
  def pt(j,r):
   u=(i+j)*pi/11
   return r*cos(u),r*sin(u)
  r=1.036 if i==5 else .992
  shape(0,H,.957, [pt(.016,.747),pt(.016,r),pt(.5,r),pt(.984,r),pt(.984,.747),pt(.5,.747)],.406 if i!=5 else .46,stone if i%2 else pearl)
 crest(2.777,.988,.83)
def banner(x,top):
 low=1.33
 for w,d,y,m in [(.236,1.054,low,sun),(.239,1.09,low+.09,wine)]:
  shape(x,0,d,[(-w,top),(w,top),(w,y+.253),(0,y),(-w,y+.253)],.055,m)
 for a in [-1,1]:
  block(x+a*.207,(top+low+.37)/2,1.129,.048,top-low-.37,.03,sun)
 star(x,low+.572,1.136,.129,sun,1.58)
 block(x,top,1.075,.74,.116,.181,gold,.022)
def lancet(x,h,t,z,r):
 cutout(x,h,z,r+.104,h-t,.16,shadeStone)
 cutout(x,h,z+.06,r+.062,h-t-.086,.12,dark)
 cutout(x,h,z+.115,r,h-t-.133,.06,light)
 block(x,t+.064,z+.08,2*r+.305,.127,.284,stone,.02)
 block(x,h,z+.161,r*2,.05,.058,cider)
 block(x,(h+t+r)/2,z+.161,.048,h-t+r,.06,cider)
def gallery(x,base):
 block(x,base+1.14,-1.19,2.77,2.28,2.38,cream,.048)
 course(x,base,-.86,[(0,2.99,3.01),(.17,2.99,3.01),(.26,2.84,2.9)],shadeStone)
 block(x,base+2.106,-.89,2.97,.23,3.18,teal,.03)
 block(x,base+2.235,-.89,3.05,.081,3.26,sun)
 for a in [-1.32,0,1.32]:
  X=x+a
  course(X,base,.458,[(.19,.385,.39),(.41,.385,.39),(.49,.273,.295),(1.3,.235,.28),(1.42,.376,.43)],stone,.015)
  block(X,base+1.36,.453,.384,.084,.44,gold)
 for a in [-.66,.66]:
  X=x+a
  cutout(X,base+1.29,.032,.554,1.1,.12,mulberry)
  if base==0:
   lancet(X,base+1.258,base+.29,.115,.319)
  else:
   cutout(X,base+1.294,.126,.343,1.008,.11,teal)
   star(X,base+1.185,.191,.189,sun)
   block(X,base+.418,.415,1.12,.47,.217,stone)
   block(X,base+.661,.412,1.13,.078,.304,sun)
  shape(X,base+1.393,.426,[(.66,.68),(-.66,.68),(-.66,0)]+arc(.525,10)[::-1]+[(.66,0)],.36,stone)
  arch(X,base+1.392,.62,.506,.082,.08,shadeStone)
  shape(X,base+1.942,.675,[(-.102,.115),(.102,.115),(.064,-.09),(-.064,-.09)],.095,sun)
def sidebell(x,h,s):
 r=.77*s
 for a in [-r,r]:
  course(x+a,h,.16,[(0,.325,.44),(.22,.325,.44),(.31,.249,.36),(.965*s,.249,.36),(1.018*s,.305,.44)],stone)
  block(x+a,h+.99*s,.16,.333,.084,.452,gold)
 arch(x,h+1.01*s,.16,r-.129,.254,.39,stone)
 arch(x,h+1.01*s,.329,r+.04,.089,.092,sun)
 block(x,h+1.535*s,.16,1.057*s,.103,.188,dark)
 bell(x,h+1.535*s,.16,.601*s)
 block(x,h-.086,-.55,1.82*s,.199,2.011,teal,.028)
 block(x,h,-.55,1.87*s,.077,2.121,sun)
def wing(a,Y):
 # Each flight feather curves up past the next, with a bright leading edge.
 for k in range(4):
  x=3.78-.362*k
  h=.993-.367*k
  p=[(1.195,.292-.064*k),(1.65,.406-.156*k),(x-.476,h-.24),(x,h),(x-.135,h-.292),(x-.438,h-.548),(x-.855,h-.714),(1.55,-.094-.16*k)]
  shape(0,Y,.39+k*.105,[(a*u,v) for u,v in p],.168, [sun,gold,sun,gold][k])
  shape(0,Y,.485+k*.105,[(a*u,v) for u,v in (p[:4]+[(x-.53,h-.366),(1.705,.194-.167*k)])],.036,cast)
 jewel(1.557*a,Y+.066,.834,.221,cider)
 star(1.557*a,Y+.066,.996,.165,glint)
def crown(i,Y,floor):
 for a in [-1,1]:
  for z in [.536,-1.018]:
   x=1.293*a
   course(x,floor,z,[(0,.447,.489),(.212,.447,.489),(.343,.318,.364),(Y-floor-.334,.292,.359),(Y-floor-.145,.505,.479)],stone,.019)
   for y in [floor+.237,Y-.304]:
    block(x,y,z,.389,.072,.44,gold)
   if z>0:
    block(x,(floor+Y)/2,.724,.089,Y-floor-.587,.045,shadeStone)
    block(x,Y-.188,z,.517,.118,.518,sun,.02)
 block(0,Y-.059,-.252,3.311,.242,2.472,dark,.034)
 block(0,Y+.054,-.252,3.557,.109,2.638,sun,.027)
 course(0,Y,-.25,[(.104,3.48,2.58),(.214,3.052,2.246),(.328,2.07,1.69),(.453,.88,.86),(.487,.37,.38)],sun)
 for a in [-1,1]:
  shape(0,Y,1.042,[(a*x,y) for x,y in [(0,.072),(1.77,.072),(1.838,.289),(1.472,.213),(.67,.411),(0,.478)]],.165,gold)
  shape(0,Y,1.132,[(a*x,y) for x,y in [(0,.109),(1.729,.109),(1.756,.178),(1.455,.151),(.566,.336),(0,.393)]],.036,cast)
  if i==3:wing(a,Y)
  else:jewel(a*1.738,Y+.28,1.049,.101,sun)
 if i<2:
  jewel(0,Y+.233,1.111,.242,teal)
  star(0,Y+.248,1.276,.234,spark,1.33)
  band(0,Y+.478,-.25,.134,.118,cider)
  jewel(0,Y+.563,-.25,.106,sun)
 else:
  # Lower the casting below the three rows of coins. A longer yoke carries it.
  if i==2:
   band(0,Y-.184,-.1,.089,.455,cider)
   band(0,Y-.309,-.1,.176,.088,sun)
  course(0,Y,-.25,[(.421,.834,.84),(.55,.53,.53),(.633,.32,.32)],gold,.021)
  shape(0,Y,1.124,[(-.42,.09),(-.176,.559),(0,.7),(.176,.559),(.42,.09),(0,-.077)],.227,teal)
  star(0,Y+.458,1.249,.345,spark,1.509)
def tower(i,Y):
 floor=[3.339,4.331,4.686,6.286][i]
 course(0,0,-.58,[(0,2.696,2.656),(floor,2.496,2.583)],cream,.054)
 course(0,0,-.58,[(0,2.961,2.92),(.49,2.961,2.92),(.64,2.798,2.78)],shadeStone,.028)
 for a in [-1,1]:
  for j in range(5):
   block(a*(1.231-.011*j),.829+j*.46,.706,.275 if j%2 else .351,.451,.235,stone,.022)
 portal()
 if i:
  gallery(-2.526,0)
  for a in [-1,1]: banner(a*1.251,floor-.288)
  if i==1:
   star(0,3.546,.85,.195,sun)
   block(0,3.552,.766,1.817,.079,.153,shadeStone)
  else:
   for a in [-1,1]:
    lancet(a*.354,floor-.891,3.319,.764,.198)
   block(0,3.222,-.58,2.763,.164,2.833,stone,.03)
 if i>=2:
  gallery(-2.526,2.26)
  block(2.162,2.25,-1.033,1.94,4.5,2.71,cream,.044)
  for h in [.18,2.18,4.39]:
   block(2.187,h,-1.047,2.1,.235,2.969,teal,.035)
  for a in [-1,1]:
   course(a*1.604,0,.485,[(0,.583,.971),(.541,.583,.971),(.865,.411,.684),(4.293,.367,.651),(4.59,.589,.868)],stone,.029)
   for y in [.536,2.217,4.351]:
    block(a*1.604,y,.484,.559,.113,.871,sun,.018)
   sidebell(a*2.347,4.61,1.103)
   if i==3:sidebell(a*2.236,6.627,.932)
  for h in [0,2.26]:lancet(2.3,h+1.457,h+.417,.355,.281)
 course(0,floor,-.33,[(-.475,2.588,2.529),(-.309,3.187,2.801),(-.092,3.187,2.801)],teal,.024)
 block(0,floor-.065,-.336,3.451,.146,3.035,sun,.024)
 if i:
  for a in range(-4,5):
   block(a*.328,floor+.117,1.087,.084,.307,.117,stone)
  block(0,floor+.261,1.087,3.012,.084,.147,gold,.016)
 crown(i,Y,floor)
for i,Y in enumerate([5.59,6.77,7.32,8.86]):
 tower(i,Y)
 finish(join(list(bpy.context.scene.objects),'Tower'))
 if not i:
  bell(0,0,0,1,True)
  finish(join([o for o in bpy.context.scene.objects if o.name!='Tower'],'Cantor'))
 for o in bpy.context.scene.objects: contacts(o)
 export('townhall/make/c/raw/hall-c-%s.glb'%i)
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.object.delete()
