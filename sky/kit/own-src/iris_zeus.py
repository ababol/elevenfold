exec(open('own-src/iris_head.py').read())
ivory=mat('linen pearl','#fff0d6',.72)
pearl=mat('feather','#ffe6cc',.43,.13)
rose=mat('rose feather','#df8673',.49,.18)
shadeblue=mat('silk','#314362',.64,.18)
silk=mat('robe','#26747a',.54,.22)
sun=mat('glow ambrosia','#ffae26',.36,.1,'#ff7602',2.6)
core=mat('glow sun','#ffda7c',.28,.2,'#ffe271',6)
def pivot(name,loc,parent=None):
 o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o);o.location=loc
 if parent:attach(o,parent)
 return o
def attach(o,par):
 bpy.context.view_layer.update()
 o.parent=par;o.matrix_parent_inverse=par.matrix_world.inverted()
def part(name,p,parent,limit,ao=False):
 o=finish(name+'Mesh',ao=ao);thin(o,limit);f=pivot(name,p,parent);attach(o,f);return f
root=pivot('stride',(0,0,-18))
body=pivot('torso',(0,0,-10),root)
neck=pivot('headTurn',(0,.5,-1.7),body)
for n in ['neck','jaw','irisL','irisR','beardL','beardR']:
 o=bpy.data.objects[n]
 if n=='jaw':
  jaw=pivot('chin',(0,-.8,-1.),neck);attach(o,jaw)
 else:attach(o,jaw if 'beard' in n else neck)
# Single wind-swept chiton. The lifted hem follows the advancing knee.
silk=mat('mist linen','#92babc',.52)
amber=mat('silk thread','#f2ca78',.47,.38)
def drape(t,a):
 z=-2.19-19.35*t
 c=max(0,(t-.36)/.64)
 x=3.12*c*c
 w=2.64+1.44*sin(min(1,t*3.1)*3.14)**.72+3.46*c
 d=1.52+.69*sin(min(1,t*3.05)*3.14)**.61+2.55*c
 fold=.084*sin(13*a+t*3.7)+.043*sin(8*a-t*3.42)
 lunge=max(0,cos(a+.98))**6
 wave=sin(a*4+t*8)*c
 return (x+w*sin(a)*(1+fold)-3.4*lunge*sin(pi*c),-.2-d*cos(a)*(1+fold)-1.96*lunge*sin(pi*c),z+(6.6*lunge+.52*wave)*c+.33*sin(2*a+t*6))
pi=TAU/2
def fabric(ts,m,shift=0):
 n=104;v=[];f=[]
 for j,t in enumerate(ts):
  for i in range(n):
   a=TAU*i/n
   x,y,z=drape(t,a)
   v.append((x+shift*sin(a),y-shift*cos(a),z))
   k=j*n+i;b=j*n+(i+1)%n
   if j:f.append((k,b,b-n,k-n))
 new('chiton',v,f,m,True)
fabric([i/43 for i in range(44)],ivory)
fabric([.968,.975,.982],amber,.054)
fabric([.992,1],gold,.054)
B((0,0,-2),(1.72,1.42,1.84))
for i in [-1,1]:
 for j in range(3):
  T([(4*i,.21,-3.09-j*.26),(3.1*i,-1.62,-3.59-j*.35),(1.82*i,-2.36,-4.58-j*.41),(0,-2.52,-5.24-j*.44)],[.39,.42,.31,.16],[ivory,amber,silk][j])
 T([(0,-2.62,-6.11),(1.34*i,-2.38,-5.89),(2.92*i,-1.98,-4.63),(4.08*i,-1,-3.81)],[.17,.13,.12,.02],gold)
part('linen',(0,0,-8),body,12500,True)
for j,(r,y,m) in enumerate([(1.64,2.7,bronze),(1.49,2.93,blue),(1.08,3.16,gold),(.93,3.32,sun),(.63,3.51,core)]):
 B((0,-y,-6.04),(r,.43,r),m,0,3)
for r,y,g,m in [(1.57,2.94,.082,gold),(1.12,3.36,.12,bronze),(.994,3.48,.055,gold)]:
 torus('chased',r,g,(0,-y,-6.04),(TAU/4,0,0),m,36,6)
for j in range(16):
 a=j*TAU/16
 T([(sin(a+.065*r)*r,-3.44+(r-1.17)*.68,cos(a+.065*r)*r-6.04) for r in (1.13,1.41,1.79)],[.016,.138,.017],gold,6,2)
clasp=part('clasp',(0,-3.4,-6),body,3200)
clasp.scale=(.615,)*3
clasp.location.y+=.59
for i,s in [(-1,'L'),(1,'R')]:
 ankle=Vector((-4.34,-2.54,-17.29) if i<0 else (2.43,.67,-20.71))
 knee=Vector((-4.57,-2.46,-12.84) if i<0 else (1.69,.75,-15.86))
 x,y,z=ankle
 T([(.48*i,.29,-9.41),knee,knee.lerp(ankle,.32),ankle],[1.27,1.02,1.06,.59],skin,14,4)
 B((x-.51,y-.63,z-.54),(1.42,1.09,.61),skin,-.11,3)
 B((x-.55,y-.67,z-.91),(1.55,1.19,.25),bronze,-.11)
 for h in [.26,.64,1.96]:
  torus('cuff',.72+.12*h,.096,(x-.05*h,y,z+h),m=gold,seg=22,side=6)
 for k in (-1,1):
  T([(x-k*.71,y-.4,z+1.94),(x+k*.47,y-.59,z+.64),(x+k*.54-.36,y-1.42,z-.41),(x+k*.41-.77,y-1.55,z-.93)],.12,gold)
 part('step'+s,(i,0,-10),root,2100)
 # Narrow primaries, ridged shafts, vanes turning downwind.
 for layer in range(3):
  for j in range(11):
   u=j/10
   A=Vector((i*(1.9+u*1.95),1.81-layer*.46,-2.78-u*.51))
   D=Vector((i*(4.7+6*u)+6.71,4.-3*u-1.27*layer,-20.8+13.8*u**1.51))
   D=A+(D-A)*(1-.202*layer)
   v=[];f=[]
   for b in range(15):
    t=b/14
    P=A.lerp(D,t)+Vector((i*1.37-3.82,-.7,1.45))*sin(t*pi)+Vector((.45,.26,.54))*sin(2*pi*t)
    width=(.02+sin(t*pi)**.56)*(.97-.14*layer)
    for k in [-1,-.28,0,.32,1]:
     v.append(P+Vector((i*(1-u*.68),-.08,u+.04))*k*width+Vector((0,.24*abs(k),-.23*abs(k)))*width)
    l=b*5
    if b:
     for k in range(l,l+4):f.append((k-5,k-4,k+1,k))
   m=[pearl,ivory,silk,pearl,rose,ivory][(j+layer*2)%6]
   m.use_backface_culling=False
   new('plume',v,f,m,True)
   T([v[b*5+2]+Vector((0,-.04,0)) for b in range(0,15,2)],[.04,.061,.057,.046,.039,.028,.018,0],amber,4,1)
  part('cloak'+s+str(layer),A,body,2250)
 S=(4.14*i,0,-4); E=(-7.12,-.5,-5.84) if i<0 else (6.14,1.1,-7.4)
 W=(-9.54,-2.04,-5.62) if i<0 else (6.71,-.3,-10.54)
 B(S,(1.57,1.59,1.61))
 T([S,Vector(S).lerp(Vector(E),.48),E],[1.23,1.12,.92],skin,12)
 for j in range(4):
  T([(2.61*i,-.18,-2.71),(3.98*i,-1.47,-3.19-.24*j),(5.15*i,-.94,-3.55-.42*j),(5.91*i,.01,-3.18-.62*j)],[.44,.55,.31,0],[ivory,pearl,amber,ivory][j],9,4)
 shoulder=part('shoulder'+s,S,body,2600,True)
 def arm(t):return Vector(E).lerp(Vector(W),t)
 B(E,(1.075,1.075,1.075),skin,0,3)
 T([arm(.06),arm(.34),arm(.83),arm(1)],[.87,1.09,.72,.68],skin,12)
 T([arm(.29),arm(.6),arm(.91)],[1.18,.97,.85],blue,12)
 for j in [.29,.39,.83,.94]:T([arm(j-.036),arm(j+.036)],1.39-.51*j,gold,14,1)
 elbow=part('elbow'+s,E,shoulder,1390,True)
 P=(-10.4,-2.22,-5.95) if i<0 else (6.66,-.48,-11.1)
 B(P,(1.14,.99,.54) if i<0 else (.86,.61,1.02),skin,.19)
 wrist=part('wrist'+s,W,elbow,440)
 for j in range(5):
  if i<0:
   a=-2.91+j*.46;l=[1.06,1.49,1.88,1.68][j] if j<4 else 0
   path=[(-10.74,a,-6),(-11.25,a,-5.91),(-10.68-l,a,-5.67),(-10.85-l,a,-5.32),(-10.86-l,a,-5.08)] if j!=4 else [(-9.97,-2.62,-5.95),(-10,-3.12,-5.65),(-10.32,-3.41,-5.38),(-10.6,-3.38,-5.14),(-10.69,-3.33,-5.06)]
  else:
   x=3.65+.43*j
   path=[(x,-2.5,-10.18),(x-.21,-2.62,-10.77),(x-.11,-2.49,-11.33),(x,-2.21,-11.42),(x,-2.1,-11.36)] if j<4 else [(3.94,-2.36,-9.86),(3.58,-2.89,-10),(3.27,-2.8,-10.4),(3.29,-2.73,-10.67),(3.36,-2.64,-10.7)]
  if i>0:path=[(x+2.32,y+1.77,z-.94) for x,y,z in path]
  T(path,[.31,.27,.224,.183,.043],skin,8,3)
 fingers=part('fingers'+s,P,wrist,1250,True)
 if i<0:
  wrist.location.z+=.51
  wrist.rotation_euler.x=.77
  fingers.rotation_euler.y=.22
neck.rotation_euler=(.21,-.087,-.29)
export('own/iris-zeus.glb')
