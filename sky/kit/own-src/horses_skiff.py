from horses_kit import *
lime=mat('linden wood','ffdeac',.54)
oakwood=mat('honey wood','bf7049',.54)
keel=mat('lacquer wood','355576',.42,.16)
silk=mat('linen silk','ffefcf',.69,double=True)
pink=mat('rose cloth','e494a1',.63,double=True)
trim=mat('braid gold','ffbd67',.34,.53)
rope=mat('cord','744543',.61)
def hull(t,a):
 r=1.13*(1-t*t)**.53
 return (t*(2.45+.84*a),-.49+1.94*a+.88*t**4+.27*t*t,r*(.43+.58*sin(a*1.77)))
for i in [-1,1]:
 for j in range(7):
  def board(t,h):
   x,y,z=hull(t,(j+h)/7);return x,y,i*z
  sheet([keel,keel,oakwood,lime,lime,lime,keel][j],[[board(k/16,h) for k in range(-16,17)] for h in ([0,1] if i>0 else [1,0])])
  line(trim if j in [1,5,6] else oakwood,.057 if j==6 else .023,*[board(k/8,1) for k in range(-8,9)],k=2)
 for j in [-.76,-.52,-.26,0,.26,.52,.76]:
  x,y,z=hull(j,.882)
  coin(bronze,.162,.126,(x,y,z*i),16)
  coin(lamp,.115,.141,(x,y,z*i),16)
 line(lime,[.05,.116,.092,.008],(i*2.7,.54,0),(i*3.23,1.76,0),(i*3.43,2.77,0),(i*3.84,3.05,0))
 line(gold,.048,(i*2.83,.77,0),(i*3.29,1.73,0),(i*3.5,2.75,0),(i*3.84,3.05,0))
sheet(lime,[[hull(k/16,1)[:2]+(hull(k/16,1)[2]*s,) for k in range(-16,17)] for s in [-1,1]])
# A narrow lit cabin and an open forecastle
slab(keel,(-.58,2.01,0),(2.26,1.32,1.7),.09)
for j in range(6):
 x=-1.52+.379*j
 slab(lamp,(x,2.08,.852),(.31,.82,.035))
 for y in [1.73,2.27]:slab(oakwood,(x,y,.9),(.33,.041,.046))
for i in [-1,1]:
 for j in range(4):slab(lamp,(-.58+i*1.132,2.08,j*.38-.57),(.029,.84,.29))
 for j in range(7):
  x=-1.724+j*.38
  band(oakwood,.052,1.24,(x,2.06,.886*i),n=8)
slab(oakwood,(-.58,2.68,0),(2.58,.22,1.97),.082)
slab(trim,(-.58,2.79,0),(2.63,.085,2.06),.04)
for j in range(3):slab(lime,(1+j*.41,1.702+j*.116,0),(.46,.29,1.32),.041)
slab(keel,(1.67,2.26,0),(1.99,.24,1.49),.07)
slab(trim,(1.67,2.39,0),(2.02,.054,1.54))
for x in [1.06,2.11]:
 for z in [-.55,.55]:band(oakwood,.084,.832,(x,1.9,z))
# Two bellied sails stitched along radial seams
band(oakwood,.123,6.69,(-.68,4.82,-.24),.036,n=13)
for y in [3.01,4.32,7.44,7.92]:band(trim,.106,.157,(-.68,y,-.24))
egg(gold,(-.68,8.17,-.24),(.109,.192,.109))
for i in [-1,1]:
 def cloth(t,k):
  return (-.68+i*(.08+(.46*t+2.32*k*t)+(.62+.52*k)*sin(pi*t)),7.69-4.71*t+(.12+.37*i)*k*t+.29*t*k*k,-.23+.72*sin(pi*t)*(.61+sin(k*pi)*.43)+.028*sin(6*pi*k))
 for j in range(6):
  sheet(pink if j in [0,5] or (j==4 and i<0) else silk,[[cloth(t/16,(j+k/4)/6) for k in range(5)] for t in range(17)])
  line(trim,.019,*[cloth(t/8,j/6) for t in range(9)])
 line(oakwood,.042,*[cloth(t/8,1) for t in range(9)])
 line(rope,.018,cloth(0,0),(3.36*i,2.34,0))
 line(rope,.022,cloth(1,1),(-.21+i*3.66,2.73,0))
 line(rope,.019,(-.64,4.46,.86),(i*1.96,3.49,1.03),(3.39*i,2.83,.12))
 for j in range(5):
  t=.18+j*.167
  x,y,z=-.64*(1-t)+i*3.39*t,4.46-1.63*t-.21*sin(pi*t),.86+.44*sin(pi*t)-.74*t
  line(rope,.014,(x,y+.16,z),(x,y-.25,z))
  egg(lamp,(x,y-.27,z),(.11,.18,.11))
  for d in [-1,1]:band(bronze,.082,.046,(x,y-.27+.16*d,z),n=9)
for i in range(2):sheet(pink if i==0 else silk,[[(-.67+k*.221,8.04-i*.188-.176*w*(1-k/14)+.13*sin(k*.771)-k*.041,.12*sin(k*.69)-.23) for w in [0,1]] for k in range(14)])
end('skiff')
