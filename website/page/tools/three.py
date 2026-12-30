"""tools/three.py: small changes in vendor/three.module.min.js (three r182 or near). Can be run again.
1. Two programs with the same text are ONE program (its name is no longer written into the text): fewer to build.
2. renderer.adopt(vertex, fragment, first attribute) may hand over a program that view/programs.js started long before (it is not compiled again)."""
import os,sys
F=(sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/vendor/three.module.min.js'
t=open(F).read()
if 'e.adopt' in t: print('done before');sys.exit()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(a,t.count(a));t=t.replace(a,b)
rep('"#define SHADER_NAME "+n.shaderName','"#define SHADER_NAME "',4)
rep('}(o),_=i.createProgram();let g,v,E=','}(o);let _,g,v,E=')
rep('const S=E+g+s,T=E+v+l,M=gi(i,i.VERTEX_SHADER,S),x=gi(i,i.FRAGMENT_SHADER,T);','const S=E+g+s,T=E+v+l,A9=void 0!==n.index0AttributeName?n.index0AttributeName:!0===n.morphTargets?"position":"",K9=A9+"\\0"+S+"\\0"+T,W9=(e.twins||=new Map).get(K9);if(W9&&W9.program)return W9;e.twins.set(K9,this);const O9=e.adopt?.(S,T,A9),M=O9?O9.vs:gi(i,i.VERTEX_SHADER,S),x=O9?O9.fs:gi(i,i.FRAGMENT_SHADER,T);_=O9?O9.program:i.createProgram();')
rep('i.attachShader(_,M),i.attachShader(_,x),void 0!==n.index0AttributeName?i.bindAttribLocation(_,0,n.index0AttributeName):!0===n.morphTargets&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_),this.getUniforms','O9||(i.attachShader(_,M),i.attachShader(_,x),A9&&i.bindAttribLocation(_,0,A9),i.linkProgram(_)),this.getUniforms')
rep('if(t.cacheKey===n){r=t,++r.usedTimes;break}','if(t.cacheKey===n||t.others&&t.others.has(n)){r=t,++r.usedTimes;break}')
rep('(r=new Oi(e,n,t,o),f.push(r)),r}','(r=new Oi(e,n,t,o),f.includes(r)?(++r.usedTimes,(r.others||=new Set).add(n)):f.push(r)),r}')
rep('this.usedTimes=1,this.program=_','this.usedTimes=2,this.program=_') # a program is never thrown away
open(F,'w').write(t);print('three.js changed')
