from horses_kit import *
# A cluster of translucent-looking shells with sunlit ribs.
mist=mat('cloud silk','c19baf',.65,.15,'bb7181',.19)
white=mat('cloud ice','ffe4be',.43,.2)
air=mat('cloud shade','7a79a1',.5)
rays=mat('glow sunbeams','ffdd93',.39,.2,'ffc563',1.73)
def cup(x,y,z,r,h):
 def dome(m,pts):
  lathe('shell',[(w*r,y+t*r) for w,t in pts],24,P(x,0,z),m=m)
 band(air,.786*r,h,(x,y-.5*h,z),.94*r,b=.05)
 dome(white,[(.88,-.24),(1.13,-.057),(1.07,0),(.9,.06)])
 dome(mist,[(.93,0),(1,.37),(.84,.72),(.43,1.05),(.12,1.27),(.02,1.59)])
 for j in range(12):
  a=j*TAU/12
  def p(w,t,d=0):return (x+w*r*sin(a+d),y+t,z+w*r*cos(a+d))
  line(white,[.126*r,.053*r,.066*r,.141*r],p(1,-.07),p(.947,-.61*r),p(.929,-.84*h),p(.98,-h),k=2,n=6)
  line(rays,[.023*r,.039*r,.023*r,.001],p(1,0),p(.926,.602*r),p(.32,1.16*r),p(.007,1.64*r),k=3,n=5)
  line(rays,.045*r,p(.935,-h,.21),p(.969,-h*.5,.21),p(.94,-.44*r,.21),n=5,k=1)
 band(rays,.048*r,1.59*r,(x,y+1.764*r,z),.007*r,n=9)
 egg(rays,(x,y+1.991*r,z),(.096*r,)*3)
cup(0,6,-.6,3.54,8.4)
cup(0,12,-.6,2.06,5)
cup(0,16.3,-.6,.98,2.3)
for i in [-1,1]:
 cup(i*4.29,5.19,.9,1.364,6.21)
 cup(i*6.37,7.44,-1.7,.774,9.43)
 cup(i*7.84,2.29,-1.28,1.68,4.35)
 cup(i*2.7,2.43,3.17,.82,4.36)
 cup(i*9.74,4.73,-3.81,.59,6.44)
end('palace',.53)
