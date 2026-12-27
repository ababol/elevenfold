# The lantern mills, lifted from the dawn study and rebuilt in interchangeable pieces.
import os,sys
root=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
sys.path.insert(0,root+'/sky/kit/py')
from bl import *
from math import sin,cos
reset()
wood=mat('apple wood','#9e5541')
slat=mat('cedar plank','#c47a48')
bark=mat('bark','#53293b')
jade=mat('blue tile','#396083')
sea=mat('enamel tile','#50839b')
copper=mat('bronze','#ae603c')
rim=mat('brass','#f6b960')
warm=mat('glow | window','#ffc771')
cream=mat('linen','#fff2c4')
white=mat('lime plaster','#ffedcf')
red=mat('rose cloth','#c14453')
def pole(p,r,m):return tube('rib',p,r,m,6,res=2)
def part(name,n):
 if '--' in sys.argv and name not in sys.argv[sys.argv.index('--')+1:]:
  bpy.ops.object.select_all(action='SELECT')
  bpy.ops.object.delete()
  return
 o=join(list(bpy.context.scene.objects),name)
 painted(o,.15,4,.09,.16)
 shadows(o,.78,9,.82)
 thin(o,n)
 export('/private/tmp/sky-'+name+'.glb')
 bpy.ops.object.select_all(action="SELECT")
 bpy.ops.object.delete()
def band(r,h,z,m,r2=None):cyl('hoop',r,h,(0,0,z),m=m,r2=r2,seg=24)
def ring(n,r,z,w,d,h,m):
 for i in range(n):
  a=i*TAU/n
  box('stake',(w,d,h),(r*sin(a),-r*cos(a),z),(0,0,a),m)
def roof():
 profile=[(2.12,2.34),(2.09,2.45),(1.94,2.53),(1.76,2.94),(1.51,3.45),(1.15,3.75),(.72,3.91),(.36,4.14),(0,4.61)]
 lathe('roof',profile,32,m=jade)
 for i in range(12):
  a=i*TAU/12
  pole([(r*sin(a),-r*cos(a),z) for r,z in profile],.044,copper if i%2 else rim)
  for j,(r,z) in enumerate([(2.03,2.52),(1.83,2.94),(1.57,3.38),(1.15,3.78)]):
   b=a+TAU/24
   def pt(u,d,h):return ((r+d)*sin(b+u),(r+d)*-cos(b+u),z+h)
   v=[pt(-.245,-.21,.35),pt(0,-.15,.42),pt(.245,-.21,.35),pt(.24,0,.03),pt(.16,.05,-.09),pt(0,.1,-.15),pt(-.16,.05,-.09),pt(-.24,0,.03),pt(0,.08,.105)]
   new('petal',v,[(8,(k+1)%8,k) for k in range(8)],sea if (i+j)%3 else jade,True)
 for r,z in [(1.11,3.78),(1.84,2.87)]:
  torus('band',r,.05,(0,0,z),m=copper,seg=24,side=5)
 band(.27,.73,4.5,warm)
 band(.448,.24,4.89,jade,.07)
 ball('top',.112,(0,0,5.08),m=rim,sub=2)
def cottage():
 band(1.38,2.81,.94,white,1.63)
 band(1.61,.91,1.35,warm)
 ring(20,1.61,1.35,.124,.166,1.27,wood)
 ring(10,1.603,1.35,.41,.19,1.14,white)
 for r,z,m in [(1.59,.66,slat),(1.67,.81,rim),(1.65,1.76,wood),(1.68,1.86,copper),(1.73,2.09,wood),(1.97,2.18,bark),(2.1,2.3,rim)]:
  band(r,.12,z,m)
 for m,w,y in [(bark,1.03,-1.69),(slat,.81,-1.76)]:
  box('door',(w,.16,1.26),(0,y,.54),m=m)
  cyl('arch',w/2,.16,(0,y,1.17),(TAU/4,0,0),m,16)
 box('door',(.05,.06,1.55),(0,-1.86,.75),m=wood)
 for x in [-.13,.13]: ball('knob',.058,(x,-1.92,.76),m=rim,sub=1)
 roof()
cottage()
part('mill',4700)
for i in range(6):
 a=i*TAU/6+.21
 def fan(r,t,z):return (r*sin(a+t),z,r*cos(a+t))
 pole([fan(.13,0,0),fan(1.19,0,0),fan(1.72,0,0)],.046,copper)
 pole([fan(.62,0,0),fan(1.45,.31,.06),fan(1.53,.39,.05)],[.026,.03,.013],rim)
 for j in range(2):
  r=.57+.81*j
  v=[fan(r,0,0),fan(r+.05,.21+.16*j,.06),fan(r+.21,.38,.04),fan(r+.18,.17,-.057),fan(r+.16,0,0)]
  if j==0:v=[fan(.63,0,0),fan(.82,.135,0),fan(1.49,.38,.055),fan(1.41,.2,-.067),fan(1.38,0,0)]
  thick(new('sail',v,[(0,1,3,4),(1,2,3)],red if j else cream),.035)
for r,y,m in [(.33,0,bark),(.256,-.11,rim),(.173,-.22,warm)]:cyl('hub',r,.172,(0,y,0),(TAU/4,0,0),m,16,bevel=.032)
part('sail',950)
random.seed(83)
pole([(-.27,0,-.8),(.037,0,.62),(-.28,0,1.64),(.116,-.032,2.7),(-.17,.03,3.72)],[.55,.36,.33,.23,.074],bark)
for i in range(10):
 a=i*2.39
 def b(r,z):return (cos(a)*r,sin(a)*r,z)
 pole([b(.06,.926),b(.41,.21),b(1.21,-.066),b(1.56,-.44)],[.158,.17,.078,0],wood)
 x=1.49+.58*cos(a*3)
 h=2.78+.73*cos(a*2)
 pole([(-.21,0,1.51),b(.63,2.03),b(x*.84,h-.44),b(x,h+.56)],[.183,.13,.099,.037],bark)
 pole([b(x*.79,h-.52),b(x+.46,h-.34),b(x+.74,h+.19)],[.081,.047,0],wood)
 if i%2:
  p=b(x+.46,h-.34)
  pole([p,Vector(p)-Vector((0,0,.41))],.012,rim)
  ball('lamp',.081,Vector(p)-Vector((0,0,.45)),(.88,.88,1.69),warm,2)
part('bough',1700)
band(.48,.71,.085,bark,.32)
band(.31,.03,.45,slat)
for i in range(6):
 a=i*TAU/6
 pole([(0,0,.28),(.42*cos(a),.42*sin(a),.06),(.96*cos(a),.96*sin(a),-.19)],[.18,.13,0],wood)
part('stump',360)
band(.17,2.1,.81,wood,.095)
for z in [.26,1.68,1.96,2.63]: band(.245,.105,z,rim)
band(.26,.65,2.29,warm)
ring(6,.27,2.29,.04,.05,.69,bark)
band(.42,.34,2.8,jade,.06)
ball('top',.105,(0,0,3.04),m=rim,sub=2)
part('lamp',540)
# Unit deck at 3.2, with a skirt of warm lanterns.
band(1.37,3.2,1.22,white,1.58)
band(1.55,1.06,1.56,warm)
ring(20,1.545,1.57,.14,.17,1.25,wood)
for r,z,m in [(1.57,.95,rim),(1.65,2.12,wood),(1.72,2.52,copper),(1.89,2.62,rim),(1.88,2.74,bark),(1.94,2.86,jade),(1.96,2.96,rim),(1.93,3.09,wood)]:
 band(r,.19 if z==3.09 else .11,z,m)
for i in range(8):
 a=i*TAU/8
 def pt(u,r,z):return (r*sin(a+u),-r*cos(a+u),z)
 pole([pt(-.23,2.16,-.28),pt(-.04,1.68,.64),pt(0,1.62,1.64),pt(0,1.9,2.75)],[.016,.179,.143,.126],wood)
 pole([pt(j*.0982,1.74,2.41-.34*sin(j*.393)) for j in range(9)],.033,rim)
 ball('drop',.094,pt(.39,1.76,1.96),(.81,.81,1.45),warm,1)
ring(16,1.812,3.32,.42,.23,.42,jade)
ring(16,1.812,3.54,.46,.25,.06,rim)
ring(16,1.94,3.36,.1,.07,.1,rim)
part('basket',2700)
box('plaster',(4.01,1,2.74),(0,0,1.1),m=white)
for x in [-1.75,0,1.75]:
 box('pier',(.2,1.17,2.81),(x,0,1.14),m=wood)
 box('stone',(.73,1.12,.51),(x,0,2.82),m=jade)
 box('cap',(.78,1.17,.07),(x,0,3.09),m=rim)
for x in [-.875,.875]:
 box('frame',(.77,1.07,.95),(x,0,1.45),m=wood)
 box('window',(.52,1.12,.76),(x,0,1.45),m=warm)
for z,m in [(.5,wood),(2.32,jade),(2.5,rim)]:box('cornice',(4.01,1.22,.16),(0,0,z),m=m)
part('parapet',420)
# Only the soft stone lip shows between the lilies and the hanging cloud.
box('lime',(6,1.13,.26),(0,0,-.157),m=white,bevel=.12)
for i in range(7):
 x=(i-3)*.84
 box('slab',(.85,1.12,.12),(x,0,-.06),m=white,bevel=.05,seg=1)
part('ledge',420)
# The same forms seen across the valley, with the ribs painted by the bands.
def level(r,z,h,m,r2=None):
 cyl('band',r,h,(0,0,z),m=m,seg=12,r2=r2)
level(1.38,.95,2.52,white,1.63)
level(1.65,1.39,.91,warm)
ring(12,1.63,1.26,.17,.19,1.83,wood)
level(2.1,2.24,.23,copper)
lathe('roof',[(2.13,2.34),(1.54,3.44),(.5,4.03),(0,4.6)],12,m=jade)
level(.25,4.47,.73,warm)
level(.46,4.96,.29,jade,.07)
part('far-mill',540)
for i in range(6):
 a=i*TAU/6+.21
 box('arm',(.073,.073,1.7),(.85*sin(a),0,.85*cos(a)),(0,a,0),wood)
 def tip(r,t):return (r*sin(a+t),.01,r*cos(a+t))
 new('cloth',[tip(.45,0),tip(1.55,0),tip(1.54,.34)],[(0,1,2),(2,1,0)],cream)
 new('edge',[tip(1.47,0),tip(1.68,0),tip(1.61,.34),tip(1.45,.34)],[(0,1,2,3),(3,2,1,0)],red)
cyl('sun',.27,.21,(0,0,0),(TAU/4,0,0),warm,10)
part('far-sail',156)
pole([(0,0,-.52),(-.28,0,1.64),(.116,-.032,2.7),(-.17,.03,3.72)],[.49,.33,.23,.074],bark)
for i in range(8):
 a=i*2.39
 pole([(-.21,0,1.51),(cos(a),sin(a),2.33),(2.18*cos(a),2.18*sin(a),3.24)],[.183,.13,.03],bark)
part('far-bough',280)
