from king_kit import *
aub=mat('plum velvet','61394f',.49)
sil=mat('polished gold','c98041',.29,.71)
veil=mat('glass petal','fb869a',.18,.18,'ffa3ae',.29,alpha=.58,double=True)
milk=mat('pearl','f9bbb2',.26,.34,'ffc4a5',.41)
line(aub,[.084,.238,.16,.119,.06,0],(-.54,.02,0),(-.21,0,0),(.11,.04,0),(.58,.13,0),(.89,.34,0),(.99,.49,0),n=14)
for i in range(5):egg(sil,(.1+.14*i,.04+i*.034,0),(.051,.17-.014*i,.17-.014*i))
egg(aub,(-.52,0,0),(.18,.15,.166),3)
for i in [-1,1]:
 egg(ink,(-.62,.02,.11*i),(.061,.079,.049))
 line(sil,[.021,.021,.015,.006],(-.51,.02,0),(-.69,.27,.11*i),(-.91,.37,.31*i),(-1.04,.27,.47*i))
 for j in range(3):line(sil,[.032,.023,.005],(-.33+j*.14,0,.13*i),(-.22+.12*j,-.23,i*.26),(-.64+.23*j,-.38,i*.32))
base=join(list(bpy.context.scene.objects),'Silkmoth');painted(base)
for i in [-1,1]:
 for j in range(2):
  def pt(t,b):
   w=.391*sin(t*pi)**.69*(.59+.69*t)*(1-j*.21)
   return (-.26+t*(.49+.78*j)+b*w,.11+t*(1.46-.61*j)+.14*sin(t*pi)-b*w*.63,i*(.12+t*1.12-.19*j+w*.33*b))
  sheet(veil,[[pt(t/16,b) for b in [-1,-.38,0,.38,1]] for t in range(17)])
  for b in [-1,-.48,.24,1]:
   line(sil if abs(b)==1 else milk,.023 if abs(b)==1 else .011,*[pt(t/16,b) for t in range(17)],n=5,k=1)
  for t in [.63,.78,.85]:
   line(milk,.012,*[pt(t+.04*b,b) for b in [-1,0,1]],n=5)
  for b in [-.63,.65]:egg(milk,pt(.8,b),(.044,.045,.04))
 o=join([o for o in bpy.context.scene.objects if o!=base and not o.name.startswith('veil')],'veil'+str(i))
export('own/iris-moth.glb')
