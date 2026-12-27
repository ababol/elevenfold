from king_kit import *
leaf=[mat('olive leaves'+str(i),m,double=True) for i,m in enumerate(['094648','257358','709755','c59943'])]
flower=[mat('flower'+str(i),m) for i,m in enumerate(['f16e45','ffbe58','ffeed2'])]
for i in range(126):
    x=U(-1.6,1.6);z=U(-.23,.23)
    h=U(.12,.6)*(.62+.31*cos(x*3))
    a=U(0,6.28)
    for k in range(3):
        a+=2.1
        def p(t,b):
            return (x+t*.11+h*t*t*cos(a)+b*sin(a),h*(1.4*t-.62*t*t),z+.53*t*h*sin(a)-b*cos(a))
        sheet(pick(leaf),[[p(t,b*.042*sin(pi*t)) for b in (-1,0,1)] for t in (0,.34,.64,1)])
    if i%2==0:
        q=(x+.1,h*1.16,z)
        line(leaf[0],.007,(x,0,z),q,n=4,k=1)
        egg(pick(flower),q,(.056,.045,.054),1)
end('garden')
