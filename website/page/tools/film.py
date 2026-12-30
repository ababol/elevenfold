"""Puts the film into the picture (after assemble.py, textures.py and min.mjs): the sky, the waking giant and the wheat of "The March", the breaking portal, the hooks for film.js.
python3 -I tools/film.py ASTRA (the folder with march/ and rail/)"""
import sys,os,subprocess
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';A=sys.argv[1].rstrip('/')+'/'
def change(f,*pairs):
    t=open(P+f).read()
    for a,b in pairs:
        assert a in t,(f,a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
def take(f,*pairs):
    t=open(A+'march/view/'+f).read()
    for a,b in pairs:
        assert a in t,(f,a[:90]); t=t.replace(a,b)
    open(P+'view/'+f,'w').write(t.replace('window.DIRECT','window.FILM').replace('DIRECT','FILM'))
take('sky.js',("const watch = at(48,54)-at(75.65,77);","const FW = DIRECT.s, watch = FW*(at(48,54)-at(75.65,77));"),
 ("Math.max(DIRECT.dawn || 0, PHONE ? at(48,54)-at(78.4,80) : shared.uFine.value)","Math.max((DIRECT.dawn || 0)*FW, PHONE ? FW*(at(48,54)-at(78.4,80)) : shared.uFine.value)"),
 ("const morning = at(66.7,69.8)-at(75.65,77);","const morning = FW*(at(66.7,69.8)-at(75.65,77));"),
 ("u.twilight.value.set(at(50,54)-at(56.7,59.45)","u.twilight.value.set(FW*(at(50,54)-at(56.7,59.45))"),
 ("u.dawn.value = path ? at(77,81) : 0","u.dawn.value = path ? FW*at(77,81) : 0"))
take('waking.js',("import {wakeOf} from './eye.js';","import {wakeOf} from './eye.js';\nimport {lid} from './lid.js';"),("  f.root.updateMatrixWorld(true);\n  J.eye.getWorldPosition(spot);","  lid(f, w);\n  f.root.updateMatrixWorld(true);\n  J.eye.getWorldPosition(spot);"))
M=158.25 # the giant lies this many metres further along the road than in The March
take('field.js',("smoothstep(56.,62.,q.x)*(1.-smoothstep(69.,73.,q.x))",f"smoothstep({56+M},{62+M},q.x)*(1.-smoothstep({69+M},{73+M},q.x))"),("q-vec2(74.,0.)",f"q-vec2({74+M},0.)"),("abs(q.x+.69*z-77.+.4*group)",f"abs(q.x+.69*z-{77+M}+.4*group)"),
 ("window.DIRECT?.gust||0","(window.DIRECT?.gust||0)*DIRECT.w"),("window.DIRECT?.openSky||0","(window.DIRECT?.openSky||0)*DIRECT.s"))
js="const fs=require('fs'),path=require('path'),ts=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'typescript'));for(const f of process.argv.slice(1)){let t=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:'ESNext',module:'ESNext',removeComments:true}}).outputText;t=t.replace(/\\/\\/[^\\n'\"`]*(Nerys|[Tt]welve|traitor)[^\\n]*/g,'').replace(/traitor/g,'odd');fs.writeFileSync(f,t)}"
subprocess.run(['node','-e',js]+[P+'view/'+f for f in('sky.js','waking.js','field.js')],check=True)
v=open(A+'march/view/view.js').read();i=v.index('function breakPortal');j=v.index('  const wall = new T.Mesh(new T.CylinderGeometry(0.34');j=v.rindex('\n}\n',i,j)+3
B=v[i:j].replace('still?0:r.hit*Math.sin(now*80)*.06','still?0:(r.hit>0?1:0)*Math.sin(now*80)*.08').replace("(r.glow??1)*","").replace(".16*r.hit","r.hit>.15?.7:0")
change('view/view.js',("let own3=null;let part3=0","\n"+B+"\nlet own3=null;let part3=0"),
 ("ring:f.J.ring,parts:[","ring:f.J.ring,fracture:breakPortal(f,frame),parts:["),
 ("rifts.filter(r=>r.open&&seen(r.x,60));if(!own3.rifts?.(open3))rifts3(open3,(m,r)=>{","rifts.filter(r=>(r.open||r.fall>0)&&seen(r.x,60));if(!own3.rifts?.(open3))rifts3(open3,drawPortal);if(0)rifts3(open3,(m,r)=>{"),
 ("for(const r of rifts)if(r.open)add(r.x,2.2+low(r.x),.8,OWN.RIFT_LIGHT||\"#b469ff\",.35+dark*.9)","for(const r of rifts)if(r.open||r.fall>0&&r.fall<.36)add(r.x,2.2+low(r.x),.8,OWN.RIFT_LIGHT||\"#b469ff\",(.35+dark*.9)*(1-smooth(.02,.36,r.fall||0)))"),
 ("path.high=null;if(before)","path.high=null;const FW=FILM.s;if(FW>0&&FILM.sun!=null&&!before){path.span*=lerp(1,Math.tan(camera.fov*Math.PI/360)/Math.tan(17*Math.PI/180),FW);path.sun=lerp(path.sun,FILM.sun,FW);if(FILM.pos>56)path.moon=lerp(path.moon,FILM.moon,FW);path.travel=lerp(path.travel,1,FW);if(FW===1)return clock.light}if(before)"),
 ("const hourOf=dt=>{const L=skyPath(dt);","const hourOf=dt=>{const L0=skyPath(dt),L=FILM.s>0?lerp(L0,clock.light,FILM.s):L0;"),
 ("moveCamera(dt);intro.move","moveCamera(dt);FILM.camera?.(camera,focus);intro.move"),
 ("const near=Math.abs(s.m.position.x-focus.x)<48+more3();let show=near","const near=Math.abs(s.m.position.x-focus.x)<48+more3()||s.gate&&s.x===orb.x&&orb.on==='boss';let show=near"),
 ("seen(orb.x,boss.calm?60:span)","seen(orb.x,orb.on==='boss'?400:span)"))
change('view/world.js',("-9-rnd(i,72)*34","-13-rnd(i,72)*30"))
t=open(P+'view/level.js').read();i=t.index("if(boss.calm&&!window.PLAYING){");j=t.index("eye.stage=(eye.stage??0)",i);t=t[:i]+t[j:];open(P+'view/level.js','w').write(t)
change('view/level.js',("if(!FINE&&!awake()&&!gate){","if(!FINE&&!awake()&&!gate&&FILM.pos<54){"),(")*(1-(n.red||0));if(k>.002)",")*(1-(n.red||0))*(1-FILM.s*smooth(48,54,FILM.pos));if(k>.002)"))
