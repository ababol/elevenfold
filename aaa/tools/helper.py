"""Takes the pictures and runs the checks Astra orders, outside its sandbox, one at a time. Only fixed commands and fixed names. Ends when 'stop-helper' exists.
Lives in the work folder beside repo/ (the clone) and before/01 (level 1 as it is today)."""
import json,os,re,shutil,subprocess,time,glob,sys
H=os.path.dirname(os.path.abspath(__file__)); R=H+'/repo'; T=R+'/aaa/tools'; MARK=os.path.join(os.path.dirname(H),'MEASURING')
ALL='title,day4@2,forest@1,flood@1,garden@1,winter@1,night4@3,rift1@1,boss2@2'; SPOT=r'[a-z][a-z0-9]{1,11}(@\d+(\.\d+)?(@-?\d+)?)?'
# a python that has Pillow, for pairs.py: PY=..., this one, or the one that comes with Codex (the Mac's own python3 has no Pillow)
PY=next((x for x in (os.environ.get('PY'),sys.executable,os.path.expanduser('~/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3')) if x and os.path.exists(x) and not subprocess.run([x,'-c','import PIL'],capture_output=True).returncode),'python3')
def busy(): return os.path.exists(MARK) and time.time()-os.path.getmtime(MARK)<1200 and open(MARK).read().strip()!='aaa-astra'
def run(a,sec,keep=3500,**e):
    try: r=subprocess.run(a,cwd=R,capture_output=True,text=True,timeout=sec,env={**os.environ,'CHROME':'1',**e}); return (r.stdout+r.stderr)[-keep:].replace(H+'/','')
    except subprocess.TimeoutExpired: return 'too slow, stopped after %d s\n'%sec
def shots(build,phone,spots,out,pre='b_',up=False): return run(['node',T+'/shoot.js',build,out,('390x844' if up else '844x390') if phone else '1280x590',spots,pre],300,**({'PHONE':'1'} if phone else {}))
def work(a):
    k=a[0]; rest=a[1:]; phone='phone' in rest; up='upright' in rest; rest=[x for x in rest if x not in ('phone','upright')]
    if k not in ('shots','motion','time','rules','read','film','blend','title','tone','contrast','feel','fit','look','cost','late','safari','others','day','big','evening','walk') or not all(re.fullmatch(SPOT,x) for x in rest): return 'order not understood: '+' '.join(a)[:200]
    if k=='tone': return 'contrast in out/phone (from the last shots phone), today > round 8 > now\n'+run([PY,T+'/tone.py',H+'/out/phone',H+'/round8/phone'],60,9000)
    if k=='blend': return 'buildings and shadows in out/phone (from the last shots phone), today > now\n'+run([PY,T+'/blend.py',H+'/out/phone'],60,9000)
    s=run(['node','tools/build.js','01','--out',H+'/now'],90); b=H+'/now/01'
    if not os.path.exists(b+'/index.html'): return 'THE LEVEL DOES NOT BUILD\n'+s
    if k=='shots':
        phone=phone or up; d='phone-upright' if up else 'phone' if phone else 'computer'  # upright: the phone held upright, 390x844
        spots=','.join(rest) or ALL; old=f'{H}/before-pictures/{d}'; new=f'{H}/out/{d}'; shutil.rmtree(new,ignore_errors=True)
        lack=[x for x in spots.split(',') if not os.path.exists(f'{old}/b_{x.replace("@","_")}.png')]
        if lack: shots(H+'/before/01',phone,','.join(lack),old,up=up)
        s=shots(b,phone,spots,new,up=up)+run([PY,T+'/pairs.py',old,new,f'{H}/out/pairs-{d}'],60); return s+f'\nplain pictures: out/{d}/, before above now: out/pairs-{d}/, all at phone size: out/pairs-{d}/sheet.jpg\n'+' '.join(sorted(os.path.basename(f) for f in glob.glob(f'{H}/out/pairs-{d}/*.jpg')))
    if k=='motion':
        x=(rest or ['rift1@2'])[0]; f=f'{H}/out/motion-{x.replace("@","_")}.jpg'; o=f'{H}/out/motion-{x.replace("@","_")}-before.jpg'
        if not os.path.exists(o): run(['node',T+'/motion.js',H+'/before/01',o,x],200)
        return run(['node',T+'/motion.js',b,f,x],200)+f'\nout/{os.path.basename(f)} (today: out/{os.path.basename(o)})'
    if k=='read':  # how clearly figures stand out, today and now
        spots=','.join(rest) or ALL; r=[]
        for x in (H+'/before/01',b): r.append(run(['node',T+'/read.js',x,'844x390' if phone else '1280x590',spots],400,**({'PHONE':'1'} if phone else {})))
        try: j=[json.loads(x.strip().split('\n')[-1]) for x in r]
        except Exception: return 'read.js failed\n'+'\n'.join(r)
        return ''.join(x for x in r if 'ERRORS' in x)+'figures against what is behind them, today > now ('+('phone' if phone else 'computer')+')\n'+'\n'.join('%-9s light %5.1f > %5.1f   colour %5.1f > %5.1f   area %5.2f > %5.2f %s'%(x,o['light'],n['light'],o['colour'],n['colour'],o['area'],n['area'],'' if n['light']>=o['light']*.98 and n['colour']>=o['colour']*.98 else '  < TODAY IS CLEARER') for x in j[0] for o,n in [(j[0][x],j[1][x])] if o and n)
    if k=='film':  # the same six seconds of play in both versions, 30 pictures a second, as a phone draws them
        x=(rest or ['forest'])[0].split('@')[0]; r=''
        if x=='all':  # the eight scenes one after the other, as in the films Arnaud sees; today's are in before-films
            L=['day4','night4','boss2','winter','rift1','forest','flood','garden']; shutil.rmtree(H+'/out/film-all',ignore_errors=True); r=run(['node',T+'/film.js',b,H+'/out/film-all','1180x542',','.join(L)],200,PHONE='1')
            return r+''.join(y+'\n'+run([PY,T+'/steps.py',f'{H}/before-films/{y}',f'{H}/out/film-all/{y}',f'{H}/out/film-all-{y}.jpg'],60) for y in L)+'single pictures: out/film-all/SCENE/0000.jpg and so on'
        for v,d in ((H+'/before/01','today'),(b,'now')): shutil.rmtree(f'{H}/out/film-{d}/{x}',ignore_errors=True); r+=run(['node',T+'/film.js',v,f'{H}/out/film-{d}','1180x542',x],120,PHONE='1')
        return r+run([PY,T+'/steps.py',f'{H}/out/film-today/{x}',f'{H}/out/film-now/{x}',f'{H}/out/film-{x}.jpg'],60)+f'single pictures: out/film-now/{x}/0000.jpg and so on, six moments: out/film-{x}.jpg'
    if k=='title':  # the title screen against round 7, point by point; since round 11 only the light from the greenhouse may differ
        r=''
        for d,ph in (('phone',True),('computer',False)): r+=shots(b,ph,'title',f'{H}/out/title-{d}')+run([PY,T+'/same.py',f'{H}/round7/{d}/b_title.png',f'{H}/out/title-{d}/b_title.png'],60)
        return r
    if k in ('feel','fit'):  # shade inside the plants (forest film), boss against its background, light from the greenhouse on the title
        d=H+'/out/feel'; r=run(['node',T+'/shoot.js',b,d,'1311x603','boss2@2,title'],200,PHONE='1')+run(['node',T+'/film.js',b,d+'/film','1180x542','forest'],120,PHONE='1')
        r+=run([PY,'-c',"""import sys
from PIL import Image
d,t,f=sys.argv[1:4]
def pair(a,b,o):
    s=Image.new('RGB',(a.width,a.height*2)); s.paste(a,(0,0)); s.paste(b.resize(a.size),(0,a.height)); s.save(d+'/'+o+'.jpg',quality=92)
for n in ('boss2_2','title'):
    a=Image.open(f'{t}/{n}-today.jpg').convert('RGB'); b=Image.open(f'{d}/b_{n}.png').convert('RGB'); a.save(f'{d}/{n}-today.jpg',quality=92); b.save(f'{d}/{n}-astra.jpg',quality=92); pair(a,b,'pair-'+n)
for k in (36,54,90): pair(Image.open(f'{f}/forest/%04d.jpg'%k),Image.open(f'{d}/film/forest/%04d.jpg'%k),'pair-forest-%d'%k)
""",d,R+'/aaa/shots/round9/page',H+'/before-films'],60)
        if k=='fit':  # does the boss sit in the picture, is the forest warm and deep
            r+=run([PY,'-c',"""import sys
from PIL import Image
d,f=sys.argv[1:3]
for v,x in (('today',f+'/forest/0054.jpg'),('astra',d+'/film/forest/0054.jpg')): Image.open(x).convert('RGB').resize((1311,603),Image.LANCZOS).save(f'{d}/forest_2-{v}.jpg',quality=92)
o=Image.new('RGB',(1640,1560))
for r,v in enumerate(('today','astra')):
    im=Image.open(f'{d}/boss2_2-{v}.jpg'); o.paste(im.crop((560,10,1110,510)).resize((858,780),Image.LANCZOS),(0,r*780)); o.paste(im.crop((400,330,900,510)).resize((770,277),Image.LANCZOS),(866,r*780)); o.paste(im.crop((700,380,950,510)).resize((770,400),Image.LANCZOS),(866,r*780+290))
o.save(d+'/boss-close.jpg',quality=92)
""",d,H+'/before-films'],60)+run([PY,T+'/fit.py',d],60,9000)
            return r+run([PY,T+'/feel.py',d,d+'/film',H+'/before-films'],60,9000)+'today above, now below: out/feel/boss-close.jpg pair-boss2_2.jpg pair-forest-54.jpg pair-forest-36.jpg'
        return r+run([PY,T+'/feel.py',d,d+'/film',H+'/before-films'],60,9000)+'today above, now below: out/feel/pair-boss2_2.jpg pair-title.jpg pair-forest-36.jpg pair-forest-54.jpg pair-forest-90.jpg'
    if k=='contrast':  # light levels by part of the picture, at the size of the comparison page
        d=H+'/out/page'; r=run(['node',T+'/shoot.js',b,d,'1311x603','rift1@1,day4@2,flood@1,night4@3'],200,PHONE='1')
        r+=run([PY,'-c',"import sys,glob,os,shutil\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/b_*.png'):\n n=os.path.basename(f)[2:-4]; Image.open(f).convert('RGB').save(f'{sys.argv[1]}/{n}-astra.jpg',quality=92); shutil.copy(f'{sys.argv[2]}/{n}-today.jpg',sys.argv[1])",d,R+'/aaa/shots/round8/page'],60)
        return r+run([PY,T+'/contrast.py',d],60,9000)+run([PY,T+'/leafcolour.py',d],60,9000)+'pictures: out/page'
    WK={'PW':os.environ.get('PW','playwright'),'NODE_PATH':os.path.dirname(os.environ.get('PW',''))}
    if k=='day':  # daylight: exactly main?
        d='phone' if phone else 'computer'; new=f'{H}/out/day-{d}'; old=f'{H}/main/day-{d}'; L=','.join(rest) or 'boss2@2,day1@2,day4@2,forest@1,forest@2,flood@1,rift1@1,camp@1,ways@1'; shutil.rmtree(new,ignore_errors=True)
        lack=[x for x in L.split(',') if not os.path.exists(f'{old}/b_{x.replace("@","_")}.png')]
        for x in lack: shots(H+'/main/01',phone,x,old)
        r=''.join(shots(b,phone,x,new) for x in L.split(','))
        return r.replace('no errors\n','')+run([PY,T+'/point.py',old,new,f'{H}/out/day-{d}-differs'],60,9000)+f'main/day-{d}/ now out/day-{d}/ differing points out/day-{d}-differs/ (flags may differ)'
    if k=='big':  # at the size Arnaud sees, computer path, 2880 wide; crops of a quarter beside main
        L=rest or 'boss2@2,forest@2,forest@0,rift1@1,flood@1,day4@2,night4@3,garden@1,winter@1,title'.split(','); d=H+'/out/big'; old=H+'/main/big'; r=''; shutil.rmtree(d,ignore_errors=True)
        for x in L:
            q=f'b_{x.replace("@","_")}.png'
            if not os.path.exists(old+'/'+q): r+=run(['node',T+'/shoot.js',H+'/main/01',old,'2880x1326',x],120)
            r+=run(['node',T+'/shoot.js',b,d,'2880x1326',x],120)
        r=r.replace('no errors\n','')
        return r+run([PY,'-c',"""import sys,glob,os
from PIL import Image
a,b=sys.argv[1:3]
for f in glob.glob(b+'/b_*.png'):
    n=os.path.basename(f)[2:-4]; x,y=(Image.open(q).convert('RGB') for q in (a+'/b_'+n+'.png',f)); x.save(f'{b}/{n}-today.jpg',quality=90); y.save(f'{b}/{n}-mix.jpg',quality=90); w,h=x.width//2,x.height//2
    for i in range(4):
        o=Image.new('RGB',(w,h*2)); c=(i%2*w,i//2*h,i%2*w+w,i//2*h+h); o.paste(x.crop(c),(0,0)); o.paste(y.crop(c),(0,h)); o.save(f'{b}/{n}-quarter{i+1}.jpg',quality=90)
""",old,d],200)+'out/big/SCENE-mix.jpg and SCENE-today.jpg; SCENE-quarter1..4.jpg (top left, top right, bottom left, bottom right; main above now, no scaling)'
    if k in ('evening','walk'):  # where the number moves
        L=['evening'] if k=='evening' else ['cave','cave-night','gallery','gallery-night']; e={'PHONE':'1'} if phone else {}; g='-phone' if phone else ''; r=''; new=H+'/out/change'+g; old=H+'/main/change'+g
        lack=[x for x in L if not os.path.exists(f'{old}/{x}/light.txt')]
        if lack: run(['node',T+'/change.js',H+'/main/01',old,'1180x542',','.join(lack)],280,**e)
        for x in L: shutil.rmtree(f'{new}/{x}',ignore_errors=True)
        r=run(['node',T+'/change.js',b,new,'1180x542',','.join(L)],280,**e)
        return r+''.join(x+'\n'+run([PY,T+'/change.py',f'{old}/{x}',f'{new}/{x}',f'{H}/out/change{g}-{x}.jpg'],60) for x in L)+f'moments, main above now: out/change{g}-NAME.jpg; single pictures and light.txt (picture, light of the clock 0 day 1 dusk 2 night, V.debug.fine): out/change{g}/NAME/'
    if k=='look':  # beside round 14: is the look still the same?
        d='phone' if phone else 'computer'; new=f'{H}/out/look-{d}'; shutil.rmtree(new,ignore_errors=True)
        return shots(b,phone,','.join(rest) or ALL,new)+run([PY,T+'/against14.py',f'{H}/round14/{d}',new,f'{H}/out/pairs14-{d}'],60,9000)+f'round 14 above, now below: out/pairs14-{d}/'
    if k=='cost':  # one picture on a phone, main against now, one after the other
        w=[x for x in rest if x in ('fights','boss')]
        return ''.join(f'== {n}\n'+run(['node','tests/cost.js',x,n,'slow']+w,280,9000,**WK) for n,x in (('main',H+'/main/01'),('now',b)))
    if k=='late': return ''.join(f'== {n}\n'+run(['node','tests/late.js',x,'seconds=6'],280,9000,PHONE='1',**WK) for n,x in (('main',H+'/main/01'),('now',b)))
    if k=='safari': return ''.join(f'== {n}\n'+run(['node','tests/safari.js',x,n],200,9000,**WK) for n,x in (('main',H+'/main/01'),('now',b)))
    if k=='others':  # do levels 2 and 5 still look as on main?
        r=''
        for l in ('02','05'):
            s=run(['node','tools/build.js',l,'--out',H+'/now'],90); r+=f'== level {l}\n'+run(['node','tests/same-pictures.js',f'{H}/main/{l}',f'{H}/now/{l}',f'out={H}/out/others-{l}'],280,9000)
        return r+'pictures that differ: out/others-02, out/others-05 (-old = main)'
    if k=='rules': return run(['bash','tests/same.sh',H+'/main/01',b,'seeds=1','seconds=15','games=1'],600)+(run(['node','tests/names.js',b],100) if os.path.isdir(os.environ.get('LINT','/tmp/lint/node_modules')+'/eslint') else 'names check left out: eslint is not on this machine\n')
    if phone: return '== before\n'+run(['node','tests/cost.js',H+'/before/01','before','slow'],400,9000)+'== now\n'+run(['node','tests/cost.js',b,'now','slow'],400,9000)
    return '== before\n'+run(['node',T+'/time.js',H+'/before/01'],200)+'== now\n'+run(['node',T+'/time.js',b],200)
for d in ('orders','out','logs'): os.makedirs(f'{H}/{d}',exist_ok=True)
while not os.path.exists(H+'/stop-helper'):
    for o in sorted(glob.glob(H+'/orders/*.order'),key=os.path.getmtime):
        t=time.time()
        while busy() and time.time()-t<900: time.sleep(5)
        a=[x for x in open(o).read().split('\n') if x]; os.remove(o); t=time.time()
        open(MARK,'w').write('aaa-astra')  # every order holds the mark: a picture taken during somebody else's timing would spoil that timing
        try: s=work(a) if a else 'empty order'
        except Exception as e: s='the helper failed: %r'%e
        finally:
            if os.path.exists(MARK) and open(MARK).read().strip()=='aaa-astra': os.remove(MARK)
        done=o[:-5]+'done'; open(done+'.t','w').write(s+f'\n({int(time.time()-t)} s)\n'); os.rename(done+'.t',done); print(time.strftime('%H:%M'),a,s[-300:].replace('\n',' | '),flush=True)
    time.sleep(.3)
