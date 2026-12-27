from bl import *
from math import sin,cos,pi
reset()
stone=mat('wet marble','#6a6460',.25,.17)
ink=mat('black stone','#36343a',.28,.19)
gold=mat('gilt bronze','#e8a34f',.28,.68)
bronze=mat('old bronze','#975635',.34,.66)
sea=mat('bronze patina','#28716c',.4,.51)
pale=mat('limestone','#b8b39c',.38)
def b(x,h,z,w,t,d,m=stone,r=.026):
 return box('block',(w,d,t),(x,-z,h),m=m,bevel=r,seg=1)
def ring(h,r,t,m,x=0,z=0):return torus('band',r,t,(x,-z,h),m=m,seg=32,side=6)
def pot(prof,m,x=0,z=0,seg=32):return lathe('turned',prof,seg,(x,-z,0),m=m)
def save(name):
 o=join(list(bpy.context.scene.objects),name)
 painted(o,.24,2.1,.08,.23)
 shadows(o,.71,6,.47)
 export('own/eye-'+name+'.glb')
 bpy.data.objects.remove(o,do_unlink=True)
random.seed(54)
b(0,-.52,-1,6,.69,5.25,ink)
for i in range(3):
 for j in range(4):
  b(-2+2*i,-.126,.985-1.3*j,1.996,.25,1.292,random.choice([stone,stone,stone,ink]),.019)
for z in [1.32,-3.28]:
 b(0,0,z,6,.014,.063,gold,.004)
 b(0,0,z-.1,6,.014,.02,bronze,.002)
b(0,-.208,1.63,6,.115,.118,bronze)
b(0,-.163,1.691,6,.029,.03,gold,.007)
for x in [-2,0,2]:
 b(x,-.2,1.69,.2,.3,.06,bronze)
 b(x,-.164,1.733,.093,.093,.034,gold,.016).rotation_euler.y=.785
save('road')
for h,r,t,m in [(.15,1.44,.3,ink),(.39,1.31,.19,stone),(.54,1.19,.13,bronze),(10.42,1.21,.26,stone),(10.65,1.38,.21,ink)]:
 b(0,h,0,2*r,t,2*r,m,.037)
pot([(0,.58),(1.2,.58),(1.2,.71),(1,.78),(.95,.86),(.84,1.33),(.71,9.3),(.77,9.59),(1.1,10.06),(1.13,10.3),(0,10.31)],ink)
for h,r,t,m in [(.72,1.15,.077,gold),(.93,.985,.096,stone),(1.18,.92,.058,bronze),(1.37,.87,.032,gold),(9.46,.75,.05,bronze),(9.56,.76,.032,gold),(10.23,1.13,.061,gold)]:
 ring(h,r,t,m)
for i in range(20):
 t=i*pi/10
 tube('reed',[(r*sin(t),r*cos(t),h) for r,h in [(.828,1.37),(.84,1.56),(.708,9.14),(.705,9.39)]],[.015,.082,.071,.01],stone,6,res=1)
 tube('leaf',[(r*sin(t),r*cos(t),h) for r,h in [(.77,9.52),(.93,9.85),(1.14,10.13)]],[.01,.132,.061],bronze,6,res=2)
save('column')
pot([(0,0),(.68,0),(.68,.16),(.54,.21),(.39,.39),(.31,.77),(.53,.87),(1,1.23),(1,1.33),(.91,1.33),(.7,1.12),(0,1.07)],bronze)
for h,r in [(.23,.52),(.78,.365),(1.29,1)]:ring(h,r,.045,gold)
pot([(0,1.14),(.7,1.14),(.7,1.16),(0,1.16)],ink)
save('bowl')
for i in range(2):
 torus('chain',.31,.099,(i*.905,0,0),(pi/2 if i else 0,0,0),bronze,16,6).scale.x=1.84
save('link')
oak=mat('carved oak','#75422d',.5)
darkwood=mat('timber wood','#381c1e')
pane=mat('lamp panes','#ffbc62',.23,0,'#ff912a',3)
b(0,1.52,0,4.2,3.04,3.27,ink,.07)
for i in range(8):
 x=i*.51-1.785
 b(x,1.69,1.639,.49,2.77,.16,oak)
for i in range(4):
 x=i*1.03-1.545
 b(x,1.74,1.735,.86,1.58,.129,darkwood)
 b(x,1.793,1.816,.653,1.152,.064,pane)
 for k in (-1,1):
  b(x+k*.147,1.804,1.871,.041,1.19,.07,bronze,.008)
  b(x,1.79+k*.249,1.87,.699,.049,.089,bronze,.01)
 b(x,1.16,1.84,.945,.093,.239,gold)
for h,t,d,m in [(.197,.391,3.8,stone),(.45,.079,3.79,gold),(.732,.33,3.63,darkwood),(2.76,.27,3.79,oak),(3.1,.38,4,sea),(3.291,.08,4.091,gold)]:
 b(0,h,0,4.55,t,d,m)
for s in [-1,1]:
 x=2.023*s
 b(x,1.73,1.86,.284,3,.32,darkwood)
 for y in [.6,2.638,3.75]:b(x,y,1.866,.377,.245,.416,bronze)
 for z in [-1.47,1.475]:
  b(x,4.89,z,.23,3.43,.228,oak)
  for y in [3.39,3.66,5.74,6.11]:b(x,y,z,.35,.167,.356,gold)
  b(x-s*.346,5.65,z,.153,1.36,.16,oak).rotation_euler.y=-s*.673
 for y in [4.485,4.983]:
  b(2.199*s,y,1.742,.617,.125,.589,bronze)
 b(2.199*s,4.737,1.738,.424,.477,.432,pane)
 for j in [-1,1]:b(2.199*s+.2*j,4.737,1.963,.051,.48,.045,bronze)
for i in range(9):
 x=i*.52-2.08
 b(x,3.639,1.974,.49,.617,.203,sea)
 b(x,3.962,1.974,.521,.086,.25,gold)
 b(x,3.693,2.09,.145,.145,.054,bronze).rotation_euler.y=pi/4
b(0,6.123,0,5.483,.327,4.482,darkwood)
b(0,6.285,0,5.58,.071,4.58,gold)
for i in range(3):
 w=2.793-i*.822
 plate('gable',[(-w,6.342+i*.45),(w,6.342+i*.45),(w-.884,6.862+i*.45),(.884-w,6.862+i*.45)],4.49,m=sea,bevel=.021)
 for s in [-1,1]:
  b((w-.459)*s,6.56+i*.45,2.241,1.205,.139,.191,bronze).rotation_euler.y=s*.512
b(0,7.746,0,.91,.179,4.739,gold)
save('gate')
# Thunder kites
copper=mat('weathered copper','#a26a43',.42,.58)
quill=mat('slate feathers','#3f5366',.478,.361)
patina=mat('old bronze feathers','#466766',.51,.44)
eye=mat('amber eye','#ffc36a',.4,0,'#ff9b0a',2)
spark=mat('beak glow','#e7fff5',.4,0,'#a1ffe7',3.3)
def feather(a,r,m,k=7):
 return tube('feather',[(x,-z,y) for x,y,z in a],r,m,side=k,res=2)
def gem(x,y,z,a,c,d,m):
 return ball('pin',1,(x,-z,y),(a,d,c),m,2)
feather([(-.663,.05,.01),(-.231,.03,0),(.324,.03,0),(.956,.174,0)],[.149,.276,.237,.016],ink,12)
feather([(-1.09,-.179,0),(-1.003,.022,0),(-.793,.073,0),(-.557,.104,0)],[.002,.073,.096,.133],copper)
feather([(-1.031,-.084,0),(-.85,-.017,0),(-.601,-.011,0)],[.004,.047,.09],ink)
gem(-1.066,-.097,.033,.024,.039,.037,spark)
feather([(-.867,.149,0),(-.568,.128,0),(-.341,.154,0),(.073,.342,0)],[.07,.219,.222,.003],quill,11)
for s in [-1,1]:
 gem(-.678,.14,.181*s,.051,.041,.035,eye)
 feather([(-.844,.164,.116*s),(-.569,.234,.207*s),(.029,.451,.19*s)],[.011,.053,.004],copper)
 for i in range(4):
  feather([(-.721,.053,.139*s),(-.367,.091-.08*i,.219*s),(.091+.047*i,.248-.128*i,.264*s)],[.016,.071,.003],copper if i==0 else quill)
 for i in range(4):
  feather([(.336,.061,.092*s),(.954,.102,(i*.043+.062)*s),(1.39+.074*i,.13+.079*i,(.16+i*.106)*s)],[.082,.071,.003],quill if i!=3 else copper)
 feather([(.11,-.129,.091*s),(.292,-.246,.112*s),(.217,-.347,.151*s),(.105,-.367,.15*s)],[.049,.052,.025,.001],copper)
save('mob')
for i in range(10):
 t=i/9
 a=[(0,0,0),(-.183+.59*t,.688-.526*t,.213),(.137+.559*t,1.281-.886*t,.45),(.676+.554*t,2.074-1.727*t,.571)]
 feather(a,[.075,.136,.11,.001],copper if i==0 else patina if i==4 else ink if i%2 else quill)
 feather([(x,y,z+.082) for x,y,z in a],[.038,.063,.032,.001],bronze if i in (0,1,6) else quill)
 feather([(0,0,.146),(-.113+.475*t,.39-.239*t,.281),(.101+.721*t,1.09-.857*t,.466)],[.047,.118,.007],copper if i%2 else bronze)
save('wing')
# Roofless drum keyed to a floating basalt mass
pot([(0,-3.3),(11.41,-3.3),(12,-2.61),(12,-1.43),(12.47,-1.33),(12.47,-.96),(12.12,-.91),(12.12,-.26),(0,-.26)],ink,seg=64)
for i in range(3):
 r=12.65-i*.65;z=-.63+i*.23
 pot([(0,z-.23),(r,z-.23),(r,z-.05),(r-.046,z),(0,z)],stone,seg=64)
 ring(z-.12,r,.04,gold)
for i in range(47):
 t=TAU*i/47
 x=10.7*sin(t);y=10.7*cos(t);h=random.uniform(3.2,9)
 cyl('basalt',random.uniform(.32,.868),h,(x,y,-2-h/2),(.14*cos(t),-.14*sin(t),t),ink,6,r2=1.36,bevel=.043)
ring(-1.72,12,.135,bronze)
save('drum')
