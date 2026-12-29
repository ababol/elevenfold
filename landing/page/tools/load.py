"""First load: only what the page can show, in the order it shows it (view/parts.js). After min.mjs, on the small files. Can be run again.
python3 -I tools/load.py [other copy of the page]"""
import os,sys
N=(sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/view/'
def rep(t,a,b,n=1):
    if (b and b in t) or (not b and a not in t): return t
    assert t.count(a)==n,(a[:120],t.count(a)); return t.replace(a,b)
def edit(f,*pairs):
    t=open(N+f).read()
    for a,b in pairs: t=rep(t,a,b)
    open(N+f,'w').write(t)
# One round: the wheel, the giant on the disc and the disc itself never come. Only what the last fall of Old Barley needs stays of view/threshing.js
open(N+'threshing.js','w').write('''import*as T from"three";import{ownLamp}from"./own-lamps.js";import{figure,M}from"./models.js";import{flat}from"./flat.js";import{makeEnding}from"./change.js";import{rein}from"./foes.js";
// ONE ROUND (tape/run.js): parts 2 and 3 of the fight are not here, nor their models. Written by tools/load.py
export function makeThreshing({scene,halo,land,fixed}){const table=new T.Group;table.name="plain";scene.add(table);for(const o of land)if(!o.isLight&&!fixed.has(o)&&o.parent===scene)table.add(o);const ending=makeEnding(scene,halo);let old=null,straps=null,eyeLight=null;const build=()=>{old=flat(figure("barley"),M.barley.solid);old.root.visible=false;scene.add(old.root);old.root.scale.setScalar(.8);straps=[0,1].map(()=>{const r=rein(.55);r.visible=false;scene.add(r);return r});eyeLight=ownLamp("#38a8ff",14);eyeLight.layers.enable(1);scene.add(eyeLight)};return{field(){},get figures(){return old?[old]:[]},keeps:()=>true,set:()=>false,late(){},boss(dt,time,behind,bull){if(bull&&!old)build();const b=boss;if(ending(b,null,straps,eyeLight,old,bull)){if(old){if(!b.short)old.root.visible=false;else behind(old.behind.value)}return true}return!!stage.after}}}
''')
edit('change.js',('if(!fold&&giant)fold=kneeling(giant,straps,light);',''),('if(fold)fold(b,mine?-1:t,x,last===b&&giant.root.visible);','') )
edit('level.js',('import{loadThreshing,makeThreshing}from"./threshing.js"','import{makeThreshing}from"./threshing.js"'),('import{loadLand,loadBase,loadBoss,SAILS}from"./world.js"','import{loadLand,loadBase,loadBoss,loadWild,SAILS}from"./world.js"'),
 ('later=async()=>{for(const level of[1,2,3])await loadBase(level);await loadBoss();await loadThreshing();return["bull","calf","ox","barley"]}','later=async()=>{await loadBase(1);return[]},NIGHT=[()=>loadBase(2,["hall"])],FAR=[()=>loadBoss(),()=>loadWild(["bull"]),()=>loadWild(["calf","rein-ring"])],LATE=[()=>loadWild(["ox"]),()=>loadWild(["drum"]),()=>loadBase(2,["gate-wall","archer-tower","town-wall"]),()=>loadBase(0,["hall","town-wall"]),()=>loadBase(3)]'))
# the plain: the animals and the walls that nobody has built yet come later
edit('world.js',('export async function loadBase(level){await loadGlb(Object.fromEntries(BASE.map(','const WILD=["bull","calf","ox","drum","rein-ring"];export const loadWild=names=>loadGlb(Object.fromEntries(names.map(n=>[n,OWN[n]])));export async function loadBase(level,only){const has=n=>!only||only.includes(n);await loadGlb(Object.fromEntries(BASE.filter(b=>has(b[0])).map('),
 ('const door=split("gate-wall-"+level,"door");if(door)setDoor(level,door);const sails=level>1&&split(','const door=has("gate-wall")&&split("gate-wall-"+level,"door");if(door)setDoor(level,door);const sails=has("hall")&&level>1&&split('),
 ('if(level>1)M[`town-wall-${level}b`]=M["town-wall-"+level]','if(level>1&&has("town-wall"))M[`town-wall-${level}b`]=M["town-wall-"+level]'),
 ('Promise.all([loadGlb(OWN),loadBase(0),loadField()])','Promise.all([loadGlb(Object.fromEntries(Object.entries(OWN).filter(([n])=>!WILD.includes(n)))),loadBase(0,["gate-wall","archer-tower"]),loadField()])'))
edit('view.js',('import*as OWN from"./level.js"','import{later as notYet,NIGHT,FAR,LATE}from"./parts.js";import*as OWN from"./level.js"'),
 ('.filter(n=>!OWN.BUILT?.includes(n)),REST=["hare","deer",...FOE_FILES,...stageFiles(1),...OWN.SOON||[],...stageFiles(2),...stageFiles(3)];','.filter(n=>!OWN.BUILT?.includes(n)&&!notYet("models/"+n)),REST=[...FOE_FILES,...stageFiles(1),...OWN.SOON||[],...stageFiles(2),...stageFiles(3)].filter(n=>!notYet("models/"+n));'),
 # a thing whose model is still on its way is not drawn, and tried again with the next picture
 ('const m=all[n]||=(()=>{const m2=make();scene.add(m2);return m2})();m.visible=true;','if(!all[n]){let m2;try{m2=make()}catch(e){if(e.missing)break;throw e}scene.add(m2);all[n]=m2}const m=all[n];m.visible=true;'),
 ('await loadPeople(FACES.map(f=>`${j}-${f}`));await loadPeople(["mender-noor"]);await loadPeople(FACES.map(riderFile));if(OWN.MATE)await loadPeople(["mate"]);','await loadPeople(FACES.map(f=>`${j}-${f}`).filter(n=>!notYet("people/"+n)));await loadPeople(["mender-noor"]);'),
 ('for(const n of[...SIEGE_FILES,...OWN.LATER||[]])await load([n]).then(()=>prepare(M[n])).catch(()=>{});',''),
 ('prepare(M[n]);await red3.load()};','prepare(M[n])};'),
 ('await Promise.all([people(),things()]);await areas()})();','await Promise.all([people(),things()]);await areas()})();const one=n=>load([n]).then(()=>{if(SIEGE_FILES.includes(n))prepare(M[n])}),person=n=>loadPeople([n]),byPart=part=>part.filter(f=>/^(models|people)/.test(f)&&f!=="models/elite").map(f=>()=>f[0]==="m"?one(f.slice(7)):person(f.slice(7))),inTurn=async(jobs,pause)=>{for(const job of jobs){await pause();await job().catch(e=>console.warn("Later",e))}};export const grows=pause=>inTurn([...byPart(NIGHT),...OWN.NIGHT].map(f=>async()=>f()),pause),far=pause=>inTurn([...OWN.FAR,()=>prepare(M.bull),()=>prepare(M.calf),()=>prepare(M.barley),...byPart(FAR)].map(f=>async()=>f()),pause),late=pause=>inTurn([...byPart(LATE),...OWN.LATE,()=>prepare(M.ox),()=>red3.load()].map(f=>async()=>f()),pause);'))
# the guitar player's model is small already (tools/lite.mjs): a phone takes less away from it. Two pictures are the same as webp without loss, and smaller
edit('people.js',('if(o.isSkinnedMesh)lighter(o.geometry)})}','if(o.isSkinnedMesh)lighter(o.geometry,name==="linnea"?.7:.25)})}'))
edit('mat.js',('"tex/finish.png"','"tex/finish.webp"'))
N=N[:-5]
edit('opening.js',("'first/port-depth.png'","'first/port-depth.webp'"))
