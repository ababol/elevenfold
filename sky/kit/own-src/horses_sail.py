from horses_kit import *
wood=mat('cedar wood','843943',.51)
paint=mat('lacquer wood','25596e',.37,.22)
apricot=mat('silk canopy','eb7456',.59,double=True)
cloth=mat('rose cloth','902343',.62,double=True)
cream=mat('linen cloth','ffd895',.6,double=True)
def deck(y,r,h,m,b=.045):band(m,r,h,(0,y,0),n=16,b=b)
for y,r,h,m in [(.33,1.73,1.36,wood),(.34,1.87,.29,green),(.56,1.89,.12,gold),(1.4,1.51,1.95,paint),(2.38,1.73,.27,bronze),(2.69,1.96,.44,wood),(2.83,2.01,.107,gold),(2.95,1.84,.17,green),(3.04,1.86,.043,edge),(5.51,1.85,.12,gold),(5.33,1.76,.29,wood)]:deck(y,r,h,m)
for j in range(12):
 a=j*TAU/12
 def p(r,y,d=0):return (sin(a+d)*r,y,cos(a+d)*r)
 line(wood,[.091,.173,.1,.15],p(2.42,-.33),p(1.7,.76),p(1.62,1.71),p(1.97,2.7))
 line(gold,[.043,.061,.056],p(2.52,-.31),p(1.87,.63),p(1.71,1.31))
 sheet(lamp,[[p(1.578,y,d*w) for d in (-1,0,1)] for y,w in [(.87,.158),(1.88,.158),(2.04,.121),(2.139,.004)]])
 for d in [-.19,0,.19]:line(bronze,.033,p(1.593,.85,d),p(1.593,1.96,d),p(1.593,2.19,d*.1))
 line(bronze,.036,p(1.61,1.56,-.21),p(1.61,1.56),p(1.61,1.56,.21))
 egg(gold,p(2,2.582),(.081,.081,.081))
 if j%3==2:
  band(wood,.099,2.41,p(1.64,4.14))
  for y in [3.19,3.54,4.82,5.08]:band(gold,.136,.089,p(1.64,y))
  line(gold,[.033,.088,.026],p(1.77,4.67),p(1.77,5.03,.236),p(1.83,5.21,.44))
 if j%2==0:
  line(gold,.022,p(2.14,5.49),p(2.14,4.99))
  egg(lamp,p(2.14,4.783),(.138,.266,.138))
  for y in [4.57,5]:band(bronze,.141,.082,p(2.14,y))
  line(red,[.046,.01],p(2.14,4.57),p(2.14,4.31))
 folds=[(2.27,5.52),(1.876,5.681),(1.41,6.189),(.641,6.702),(.343,7.011),(.161,7.496)]
 sheet(apricot if j%2 else cloth,[[p(r*(1-.055*sin(k*pi/6)),y-(.213 if r>2 else .066)*sin(k*pi/6),k*TAU/72) for k in range(7)] for r,y in folds])
 line(gold,.044,*[p(r,y) for r,y in folds])
 line(edge,.062,*[p(2.27*(1-.055*sin(k*pi/6)),5.52-.213*sin(k*pi/6),k*TAU/72) for k in range(7)])
deck(7.451,.27,.189,gold)
band(bronze,.046,1.36,(0,7.831,0))
egg(gold,(0,8.52,0),(.096,.14,.096))
for j in range(2):
 sheet(cream if j else red,[[(k*.285,8.39-j*.22-.18*w*(1-k/14)+.13*sin(k*.94)-k*k*.007,.23*sin(k*.89)) for w in [0,.5,1]] for k in range(12)])
end('sail')
