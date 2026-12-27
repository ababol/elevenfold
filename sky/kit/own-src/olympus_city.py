from bl import *
from math import sin,cos
random.seed(31)
def start():
 reset()
 global stone,brass,gold,green,dark,tiles,wood,window
 stone=mat('marble','#ddba94',.42)
 tiles=[mat('wet stone'+str(i),c,.26,.18) for i,c in enumerate(['#c7ab98','#b49989','#c8ae9a','#cfb297','#b49990'])]
 brass=mat('bronze','#905534',.4,.51)
 gold=mat('bronze gilt','#fbb659',.34,.59)
 green=mat('patina bronze','#306169',.44,.55)
 wood=mat('cedar wood','#653338')
 dark=mat('slate','#302437')
 window=mat('glow window','#ffcc75',glow='#ff962e',power=4)
def cube(x,y,z,w,d,h,m,b=.03):
 return box('block',(w,d,h),(x,y,z),m=m,bevel=b,seg=1)
def done(name,s=.7):
 o=join(list(bpy.context.scene.objects),name)
 painted(o,.18,.98,.12,.19);shadows(o,s,8,1.3)
 export('own/olympus-'+name+'.glb')
start()
for i in range(4):
 for j in range(4):
  cube(-3+i*2,-1.5+j,-.147,1.995,.994,.294,random.choice(tiles),.023)
for z,h,d,m in [(-.39,.19,3.98,dark),(-.439,.075,4.07,gold),(-.68,.37,3.83,green),(-.91,.094,3.96,brass),(-1.6,1.33,3.73,stone)]:
 cube(0,0,z,8,d,h,m,.019)
for i in range(8):
 x=i-3.5
 for y in [-1,1]:
  cube(x,y*1.94,.008,.975,.128,.03,brass,.009)
  cube(x,y*1.79,.004,.994,.043,.018,gold,.006)
 cube(x,-1.955,-.51,.19,.16,.39,brass)
 cube(x,-2.047,-.432,.094,.035,.091,gold,.01)
done('span')
def column(x,y,z,h,r):
 for k in [-1,1]:
  u=z if k==-1 else z+h
  cube(x,y,u,r*2.9,r*2.9,.38*r,stone,.057)
  for j,m in enumerate([brass,gold,green,gold,stone]):
   cyl('base',r*[1.39,1.32,1.25,1.15,1.18][j],.17*r,(x,y,u-k*r*(.24+j*.16)),m=m,seg=20,bevel=.024)
 cyl('column',r,h,(x,y,z+h*.5),m=stone,seg=24,r2=.89*r)
 for j in range(12):
  a=j*TAU/12
  cyl('flute',.122*r,h-1.94*r,(x+.89*r*cos(a),y+.89*r*sin(a),z+h*.5),m=stone,seg=7,r2=.087*r)
start()
column(0,0,0,6,.58)
for i in [-1,1]:
 tube('electrode',[(i*.23,0,6),(i*.53,0,6.7),(i*.41,0,7.3),(i*.66,0,7.85)],[.18,.15,.1,0],gold)
torus('ring',.65,.083,(0,0,6.9),(1.57,0,0),green,24,7)
done('spire')
start()
for i in range(6):
 column(i*2.34-5.85,0,0,7,.63)
for z,d,w,h,m in [(-.9,10,16,1.62,stone),(-2.2,9,15,1.2,green),(-3.92,8,14,2.3,stone),(7.22,8,14,.36,brass),(7.7,8,14,.66,stone),(8.11,9,15,.22,gold)]:
 cube(0,3,z,w,d,h,m)
cube(0,4,3.3,12,4,7,green)
for i in range(9):cube(i*1.24-4.96,1.9,3.53,.61,.25,5,window)
plate('pediment',[(-7.6,8.2),(7.6,8.2),(0,10.74)],8,(0,3,0),m=green,bevel=.07)
for i in [-1,1]:box('cornice',(8.29,8.76,.37),(3.85*i,3,9.52),(0,i*.32,0),gold,.048)
done('temple')
start()
cube(0,0,1.49,4,3,3,wood)
for j in range(7):
 for k in range(5):
  cube((k-2)*.82,-1.47,.29+j*.428,.818,.17,.424,random.choice(tiles),.027)
for i in [-1,0,1]:
 x=.967*i
 cube(x,-1.591,1.48,.746,.161,1.43,green)
 cube(x,-1.699,1.575,.556,.071,1.06,window,.016)
 for r,h,m in [(.377,-1.584,green),(.28,-1.704,window)]:
  cyl('round',r,.103,(x,h,2.095),(TAU/4,0,0),m,20)
 for r,h,m in [(.316,.053,brass),(.403,.057,stone)]:
  tube('arch',[(x+r*cos(a*.19635),-1.773,2.095+r*sin(a*.19635)) for a in range(17)],h,m,7,res=1)
 for u in [-1,1]:
  cube(x+u*.318,-1.778,1.567,.081,.099,1.117,brass,.012)
  cube(x+u*.39,-1.735,1.567,.093,.132,1.13,stone,.022)
 for z in [1.29,2.09]:
  cube(x,-1.786,z,.57,.082,.041,brass,.008)
 cube(x,-1.797,1.71,.045,.072,1.36,brass,.008)
 cube(x,-1.716,.969,.883,.37,.133,stone)
 cube(x,-1.764,2.519,.144,.176,.218,gold)
for i in [-1,1]:
 for j in [-1,1]:column(1.87*i,1.43*j,0,3.14,.323)
for z,m,h in [(.15,green,.31),(.34,brass,.112),(.43,stone,.133),(.53,gold,.045),(2.81,green,.23),(3.04,brass,.21),(3.16,gold,.051),(3.32,stone,.32),(3.512,green,.079)]:
 cube(0,0,z,4.79,3.86,h,m)
for i in range(-7,8):
 cube(i*.306,-1.945,2.846,.17,.135,.178,stone,.013)
for i in range(-2,3):
 x=i*.923
 h=.69 if i%2 else .405
 cube(x,-1.6,3.56+.5*h,.903,.55,h,stone)
 cube(x,-1.6,3.56+h,.944,.61,.076,brass)
 cube(x,-1.6,3.61+h,.951,.63,.033,gold,.008)
 cube(x,-1.89,3.55+.5*h,.699,.07,h-.168,green)
 for j in [-1,1]:
  cyl('rivet',.054,.051,(x+j*.261,-1.938,3.55+.5*h),(1.57,0,0),gold,8)
for i in [-1,1]:
 x=2.14*i
 cyl('lamp',.161,.49,(x,-1.96,2.277),m=window,seg=8)
 for z in [1.98,2.58]:cyl('lamp',.28,.165,(x,-1.96,z),m=brass,r2=.14,seg=8,bevel=.024)
 for j in range(5):
  a=j*.785
  cyl('cage',.017,.533,(x+.163*cos(a),-1.96-.163*sin(a),2.277),m=gold,seg=5)
done('gate')
start()
for i in [-1,1]:
 for j in range(3):
  z=j*.126
  cube(0,0,z,2.38-j*.19,2.38-j*.19,.14,[green,brass,gold][j])
cyl('drum',.91,.37,(0,0,.53),m=stone,seg=20,bevel=.047)
cyl('foot',1,.14,(0,0,.75),m=green,seg=22,bevel=.034)
for j in range(16):
 a=j*TAU/16
 r=.74;h=1.61+cos(a*2)*.31+sin(a)*.5+random.random()*.32
 cyl('flute',.148,h,(r*cos(a),r*sin(a),.78+.5*h),m=stone,seg=9,bevel=.032)
cyl('ruin',.687,1.39,(0,0,1.48),m=stone,seg=24,bevel=.059)
done('ruin')
