from bl import *
from math import sin,cos
reset();random.seed(331)
R=random.uniform
wood=mat('oak bark','#58312b',.85)
tube('bole',[(0,0,-3),(.11,0,0),(.52,.01,1.31),(-.07,0,2.52),(-.63,0,4.14),(.09,.26,6.41)],[1.68,1.21,.93,.82,.59,.19],wood,12,res=3)
v=[];f=[]
for i in range(13):
 a=i*2.39
 p=Vector((cos(a),sin(a),0))
 tube('root',[p*.53+Vector((0,0,1.58)),p*.93,p*1.54+Vector((0,0,-.8)),p*2.25+Vector((0,0,-1.7))],[.34,.43,.37,0],wood,res=2)
 end=p*R(2.9,5.1)+Vector((0,0,4.2+i*.26))
 stem=Vector((.21,0,1.61+i*.12))
 mid=stem.lerp(end,.64)-Vector((0,0,.81))
 tube('limb',[stem,stem.lerp(mid,.5)+p*.29,mid,end],[.41,.295,.206,.06],wood,res=2)
 for j in range(3):
  b=end+Vector((R(-1,1),R(-1,1),R(-.12,.84)))
  tube('twig',[mid,mid.lerp(b,.55)+Vector((0,0,.27)),b],[.14,.083,0],wood,5,res=2)
  o=ball('leaf',1,b,(1.34,1.06,.81),mat('foliage','#a3531e'),2)
  rough(o,.62,1.7)
  for k in range(33):
   a=R(0,6.28);l=R(-1.42,1.41)
   c=b+Vector((1.59*cos(a)*cos(l),1.31*sin(a)*cos(l),sin(l)))*R(.84,1.08)
   for u in [-1,0,1]:
    angle=a+u*.81
    w=Vector((cos(angle),sin(angle),R(-.88,.53)))*R(.29,.49)
    d=Vector((-sin(angle),cos(angle),R(-.6,.6)))*.102
    centre=c+w*.48+Vector((0,0,.066))
    n=len(v);v.extend([c,centre-d,centre,c+w,centre+d])
    f.extend([(n,n+1,n+2),(n+2,n+1,n+3),(n+3,n+4,n+2),(n+2,n+4,n)])
new('leaf',v,f,mat('oak leaves','#d48521',double=True))
o=join(list(bpy.context.scene.objects),'oak');painted(o,.27,2,.19,.3);shadows(o,.69,6,1)
export('own/olympus-oak.glb')
