"""Takes the real game apart: copies what the taped minutes need from /home/user/now/build/02 (read only) into the page folder, and changes the few lines that ask for things this page has not got.
python3 -I tools/assemble.py"""
import os,shutil,re,glob
G='/home/user/now/build/02/';P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
def put(rel,to=None):
    o=P+(to or rel);os.makedirs(os.path.dirname(o),exist_ok=True);shutil.copyfile(os.path.realpath(G+rel),o);os.chmod(o,0o644)
def tree(d,skip=()):
    for f in glob.glob(G+d+'/**',recursive=True):
        r=os.path.relpath(f,G)
        if os.path.isfile(f) and not any(re.search(s,r) for s in skip): put(r)
for d in ('view','water','vendor','rules','own.js','boss-sounds.js','elf'):
    shutil.rmtree(P+d,ignore_errors=True)
tree('view');tree('water');tree('vendor',['peerjs','LICENSE']);tree('rules');tree('elf',['boss-hints'])
for f in ('own.js','boss-sounds.js','coop/names.js','coop/two.js','coop/state.js','title/fishing.js'): put(f)
for f in ('view/title.js','view/hall.js','view/merchant.js','view/speedtest.js'):
    if os.path.exists(P+f) and f!='view/merchant.js' and f!='view/hall.js': os.remove(P+f)
def change(f,*pairs):
    t=open(P+f).read()
    for a,b in pairs:
        assert a in t,(f,a[:70]); t=t.replace(a,b)
    open(P+f,'w').write(t)
FACES="['wren', 'tobin', 'noor', 'marta']"
change('view/people.js',("['wren', 'tobin', 'noor', 'idris', 'mei', 'ren', 'marta', 'aldo']",FACES))
change('view/view.js',
 # one graphics context for the opening and the game
 ("renderer = new T.WebGLRenderer({canvas,","renderer = window.R3 || new T.WebGLRenderer({canvas,"),
 # no music hall, no merchant, no children, no elf, no loot dressing
 ("const hallWork = HALL && import('./hall.js');","const hallWork = null;"),
 ("if (HALL) await (await hallWork).loadHall();",""),
 ("shop = await createMerchant(T, scene, halo);",""),
 ("for (const f of FACES) await loadPeople([`small-${f}`, `teen-${f}`]);",""),
 ("window.KIDS = true;",""),
 ("for (const j of JOBS) await loadPeople(FACES.map(f => `${j}-${f}`));","for (const j of ['villager', 'farmer', 'builder', 'archer', 'knight']) await loadPeople(FACES.map(f => `${j}-${f}`)); await loadPeople(['mender-noor']);"),
 ("import {openTitle} from './title.js';","const openTitle = null;"),
 ("createElf({T, scene, figure, flat, prepare, M, load})","Promise.resolve(null)"),
 ("window.dressHero = wardrobe(hero, h => { hero = h; });","window.dressHero = () => {};"),
 ("u.seed ??= Math.random();","u.seed ??= rnd(u.look, u.post | 0);"),
)
R='rules/all-1.js';t=open(P+R).read()
a=t.index('const TELLS = {');b=t.index('const MATE = {',a);t=t[:a]+'const TELLS = {2: "We only wanted to give the music away. It wanted to keep it."};\n'+t[b:]
t=t.replace('TWELVE_UP','BAND_UP').replace('Twelve strikes','Strikes')
t=t.replace('const BY_DEFAULT = true, fps','const BY_DEFAULT = false, fps').replace("if (was ? was === '1' : BY_DEFAULT) fps.show(true);",'')
open(P+R,'w').write(t)
# what is written over the picture: while the tape runs only coins, what somebody earned and how much life the foes have; hearts and purse come with the keys
change('view/hud.js',("if (!oneScreen()) wounds();","if (window.PLAYING) wounds();"),
 ("portals(); nextWall(); priest(); musician(); enemyLives(); bossLife();","enemyLives(); if (window.PLAYING) { nextWall(); priest(); musician(); bossLife(); }"),
 ("prompt(); corners(); if (two.on) friend(); newDay();","if (window.PLAYING || pay) prompt(); if (window.PLAYING) corners();"))
change('coop/names.js',('TWELVE_UP','BAND_UP'))
change('view/view.js',
 # upright phones: a narrower piece of the land, and the road low in the picture, where the thumb is not
 ("const wide = camera.aspect < 1.6 ? 1.6 / camera.aspect : 1,","const upright = camera.aspect < 1 ? lerp(.5, .74, Math.max(eye.far, eye.globe, eye.port || 0)) : 1, wide = (camera.aspect < 1.6 ? 1.6 / camera.aspect : 1) * upright,"),
 ("camera.layers.enable(1); scene.fog =","camera.layers.enable(1); const lensOf = camera.updateProjectionMatrix; camera.updateProjectionMatrix = function () { lensOf.call(this); if (this.aspect < 1) { this.projectionMatrix.elements[9] += .27; this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); } }; scene.fog ="),
)
import subprocess
subprocess.run(['node',P+'tools/bare.js',P],check=True)
# the way up to the castle: the ending of the floor below, its film, ship, clouds, castle door and its musician
L='/home/user/main/levels/01/';C='/home/user/main/core/'
os.makedirs(P+'air',exist_ok=True)
for f in ('film','zeppelin','clouds'):
    t=open(L+'view/ending/'+f+'.js').read().replace("'../mat.js'","'../view/mat.js'").replace('march?.rider','0')
    open(P+'air/'+f+'.js','w').write(t)
shutil.copyfile(L+'view/mate.js',P+'air/guitar.js')
t=open(P+'air/clouds.js').read();i=t.index('vec3 shown(vec3 c){');j=t.index('}',i)+1;open(P+'air/clouds.js','w').write(t[:i]+'vec3 shown(vec3 c){return c;}'+t[j:]) # the opening draws straight to the screen
subprocess.run(['node',P+'tools/bare.js',P,'air'],check=True)
change('view/mat.js',('tex/detail.png','tex/detail.webp'),('tex/leaf.png','tex/leaf.webp'))
change('view/field.js',(" + '.png'"," + '.webp'"))
change('view/backdrop.js',("0, e[5] / HIGHER, 0, 0,","0, e[5] / HIGHER, e[9] / HIGHER, 0,"))
change('view/screen.js',("camera.position.y, -e[9], 2 *","camera.position.y, camera.projectionMatrix.elements[9] / camera.projectionMatrix.elements[5] * e[5] - e[9], 2 *"))
change('view/stickers.js',('crop.set(kx, 0, 0, -1 - x * kx, 0, ky, 0, -1 - y * ky, ','crop.set(kx, 0, 0, -1 - x * kx, 0, ky, 0, -1 - y * ky + ky * camera.projectionMatrix.elements[9], '))
change('view/view.js',('own3.view && !rises','own3.view && (!rises || boss.calm && !window.PLAYING)'),('seen(orb.x)','seen(orb.x, boss.calm ? 60 : span)'))
# the last shot: the picture goes slowly from the Eye to the giant and stays with him
change('view/level.js',('      eye.stage = (eye.stage ?? 0) + ((stage.on',"""      if(boss.calm&&!window.PLAYING){const asleep=boss.mode==='roam',tall=camera.aspect<1,go=asleep?(tall?.92*smooth(.04,.6,boss.lit||0):.64*smooth(.08,.95,boss.lit||0)):1;eye.last=snap?go:(eye.last??go)+(go-(eye.last??go))*(1-Math.exp(-dt*(asleep?1.4:1.9)));eye.giant=snap||eye.giant==null?X(boss.x):eye.giant+(X(boss.x)-eye.giant)*(1-Math.exp(-dt*2.2));const l=smooth(0,1,eye.last),to=tall?{cx:-3.7,cy:4.3,high:-.2,dist:9.47/lerp(.5,.74,Math.max(eye.far,eye.globe||0))}:{cx:-8,cy:5.1,high:-.3,dist:20.5};at.cx=lerp(at.cx,eye.giant+to.cx,l);at.cy=lerp(at.cy,to.cy,l);at.high=lerp(at.high,to.high,l);at.dist=lerp(at.dist,to.dist,l)}
      eye.stage = (eye.stage ?? 0) + ((stage.on"""))
# phones draw the game's lighter sky, whose evening stays blue: here it gets the colours the big picture has
change('view/level.js',('    hour(n) {','    hour(n) {if(!FINE&&!awake()&&!gate){const u=sky3.u,t=clock.part===\'day\'?clock.t/(TUNE.day+TUNE.dusk):1,k=Math.max(smooth(0,1,clock.light),.6*smooth(.76,.92,t))*(1-smooth(0,.8,u.night.value))*(1-(n.red||0));if(k>.002)for(const[to,c,w]of[[u.top.value,EVE[0],.85],[u.mid.value,EVE[1],.85],[u.low.value,EVE[2],.85],[u.cloud.value,EVE[3],.85],[n.fog,EVE[4],.6],[n.sun,EVE[5],.45],[n.hemi[0],EVE[6],.4]])to.lerp(c,k*w)}'),('export function createLevel',"const EVE=['#8a4f9e','#e9808a','#ffae72','#ff9d8c','#b07a94','#ffa468','#d39ac0'].map(c=>new T.Color(c));"+'\nexport function createLevel'))
# after a fallen giant (only when the visitor plays) the picture goes to the musician
change('view/view.js',('portWide = eye.port = (eye.port ?? 0) + (((gate && !gate.small && Math.abs(gate.x - p.x) < 640) ? 1 : 0) - (eye.port ?? 0)) * (views.snap ? 1 : 1 - Math.exp(-dt * 0.9)), plain = lerp(lerp(21.5, 34, eye.far), 41, portWide) * (1 + eye.high * 0.24 + eye.globe * 0.62);','toMate = +!!(gate && mate && mate.free > .3 && !window.PLAYING), portWide = eye.port = (eye.port ?? 0) + (((gate && !gate.small && Math.abs(gate.x - p.x) < 640) ? 1 - toMate : 0) - (eye.port ?? 0)) * (views.snap ? 1 : 1 - Math.exp(-dt * 0.9)), byMate = eye.mate = (eye.mate ?? 0) + (toMate - (eye.mate ?? 0)) * (views.snap ? 1 : 1 - Math.exp(-dt * 1.1)), plain = lerp(lerp(lerp(21.5, 34, eye.far), 41, portWide) * (1 + eye.high * 0.24 + eye.globe * 0.62), camera.aspect < 1 ? 13 : 15.5, byMate);'),('let cx = lerp(lerp(side, eye.px','let cx = lerp(lerp(lerp(side, mate ? X(mate.x) - wideHalf * (camera.aspect < 1 ? 0 : .36) : side, byMate), eye.px'))
change('view/inside.js',("new GLTFLoader().loadAsync","new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync"))
t=open(P+'view/inside.js').read();open(P+'view/inside.js','w').write("import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';\n"+t)
subprocess.run(['python3','-I',P+'tools/textures.py'],check=True)
