from bl import *
from math import sin,cos
reset()
wood=mat('apple wood','#7e4141',.67)
slat=mat('cedar plank','#b76345',.64)
bark=mat('bark','#48273a',.74)
jade=mat('oxidised copper','#28586a',.44,.35)
copper=mat('bronze','#af6237',.38,.54)
rim=mat('gilded bronze','#f8be5b',.32,.56)
warm=mat('window glow','#fdac51',.44,.15,'#ff912a',2.41)
cream=mat('linen','#ffdfa0',.83)
red=mat('rose cloth','#c14453',.76)
def pole(p,r,m):return tube('rib',p,r,m,7,res=2)
def part(name,p=(0,0,0)):
 o=join([o for o in bpy.context.scene.objects if not o.get('done')],name)
 painted(o,.18,4,.09,.16);shadows(o,.81,12,.92)
 thin(o,10100)
 o.location=p;o['done']=1
def band(r,h,z,m,r2=None):cyl('hoop',r,h,(0,0,z),m=m,r2=r2,seg=36,bevel=.024)
def ring(n,r,z,w,d,h,m):
 for i in range(n):
  a=i*TAU/n
  box('stake',(w,d,h),(r*sin(a),-r*cos(a),z),(0,0,a),m,.027)
def wall():
 band(1.43,3.55,1.05,bark,1.72)
 ring(32,1.464,1.1,.283,.13,3.3,slat)
 band(1.595,1.49,1.57,warm)
 ring(24,1.6,1.55,.181,.194,1.65,wood)
 for z in [.84,1.22,2.22,2.37]:
  band(1.66,.074,z,rim if z==2.37 else bark)
 for i in range(8):
  a=i*TAU/8
  def pt(u,r,z):return (r*sin(a+u),-r*cos(a+u),z)
  pole([pt(-.23,2.33,-.38),pt(-.04,1.69,.55),pt(0,1.681,1.64),pt(0,1.86,2.42),pt(.14,2.16,2.89)],[.016,.185,.143,.175,.094],bark)
  pole([pt(.3,2.54,-.22),pt(.13,1.854,.47),pt(0,1.79,1.26)],[0,.092,.032],copper)
  pole([pt(u,1.85,2.4-.38*sin(u*4)) for u in [j*.0982 for j in range(9)]],.039,rim)
  ball('drop',.089,pt(.39,1.85,1.94),(.81,.81,1.45),warm,2)
  box('peg',(.22,.19,.32),pt(0,1.789,1.27),(0,0,a),jade,.041)
 for r,z,m in [(1.74,.65,jade),(1.72,.74,rim),(1.86,2.61,jade),(2.03,2.73,copper),(2.16,2.82,rim),(2.11,2.94,bark),(2.16,3.06,jade),(2.17,3.15,rim)]:
  band(r,.145,z,m)
 ring(16,2.012,3.39,.54,.24,.55,jade)
 ring(16,2.014,3.69,.573,.271,.075,rim)
 ring(16,2.148,3.412,.11,.08,.113,rim)
wall()
part('basket')
export('own/dawn-wall.glb')
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete()
band(1.32,2.81,.94,wood,1.63)
band(1.61,1.04,1.19,warm)
ring(20,1.61,1.19,.15,.166,1.37,bark)
for r,z,m in [(1.68,.64,jade),(1.67,.76,rim),(1.65,1.53,bark),(1.69,1.75,copper),(1.73,2.09,copper),(1.97,2.18,bark),(2.1,2.3,rim)]:
 band(r,.12,z,m)
profile=[(2.12,2.34),(2.09,2.45),(1.94,2.53),(1.76,2.94),(1.51,3.45),(1.15,3.75),(.72,3.91),(.36,4.14),(0,4.61)]
lathe('roof',profile,36,m=jade)
for i in range(16):
 a=i*TAU/16
 pole([(r*sin(a),-r*cos(a),z) for r,z in profile],.039,copper if i%2 else rim)
for r,z in [(1.11,3.78),(1.84,2.87),(.47,4.08)]:
 torus('band',r,.058,(0,0,z),m=copper,seg=32,side=6)
band(.27,.73,4.5,warm)
band(.448,.24,4.89,jade,.07)
ball('top',.112,(0,0,5.08),m=rim,sub=2)
part('pod')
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
part('wheel',(0,-1.996,3.45))
export('own/dawn-house.glb')
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete()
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
part('branches')
export('own/dawn-bough.glb')
