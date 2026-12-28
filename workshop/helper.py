"""Takes the pictures and runs the checks Astra orders, outside its sandbox, two at a time. Only fixed commands and fixed names. Ends when 'stop-helper' exists. Every order builds its own copy of the level (links, so it costs no space) in shots/ and removes it afterwards."""
import os,re,shutil,subprocess,time,glob,threading
H=os.path.dirname(os.path.abspath(__file__)); G=threading.Semaphore(2); R=H+'/repo'; ENV={**os.environ,'CHROME':'1'}
def run(a,sec,**more):
    try: r=subprocess.run(['node']+a,cwd=R,capture_output=True,text=True,timeout=sec,env={**ENV,**more}); return (r.stdout+r.stderr)[-2500:].replace(H+'/','')
    except subprocess.TimeoutExpired: return 'too slow, stopped after %d s\n'%sec
def answer(o,done):
    try: s=work(o,done)
    except Exception as e: s='the helper failed: %r'%e
    open(done+'.t','w').write(s+'\n'); os.rename(done+'.t',done)
def work(o,done):
    a=open(o).read().split('\n')[:-1]; os.remove(o); s='order not understood: '+' '.join(a)[:200]
    m=len(a)==2 and re.fullmatch(r'(0[1-9]|1[0-2])',a[1]) and re.fullmatch(r'rules|(?P<k>back|other|near|phone|wind|windother|windphone):(?P<n>[123])(?::(?P<a>\d(?:\.\d+)?)-(?P<b>\d(?:\.\d+)?))?|change:(?P<c>[234])',a[0])
    if m:
        n=a[1]; tmp=f'{H}/shots/{os.path.basename(done)[:-5]}'
        with G:
            t=time.time(); s=run(['tools/build.js',n,'--out',tmp],60); d=f'{tmp}/{n}'
            if not os.path.exists(d+'/index.html'): s='THE LEVEL DOES NOT BUILD\n'+s
            elif a[0]=='rules': s=''.join(f'== {what}\n'+run(c,200) for what,c in (('each part can be beaten',['tests/boss.js',d]),('two players see the same world',['tests/coop.js',d,'only=boss1,boss2,boss3','seconds=15'])))
            else:
                more={}
                if m['c']: name=f'{n}-change-{m["c"]}'; c=['tests/change.js',d,f'{tmp}/x','only='+m['c'],'to='+('6' if m['c']!='4' else '5'),'every=0.2']; f=f'{tmp}/x-{m["c"]}.jpg'
                else:
                    k=m['k']; name=f'{n}-{k}-{m["n"]}'+(f"-{m['a']}-{m['b']}" if m['a'] else ''); c=['tests/wind.js',d,f'{tmp}/x'] if k.startswith('wind') else ['tests/back.js',d,f'{tmp}/x','part='+m['n']]; f=f'{tmp}/x.jpg'
                    if k in ('other','windother'): c+=['side=-1']
                    if k=='near': c+=['far=190']
                    if k in ('phone','windphone'): more={'PHONE':'1'}
                    if m['a']: A=float(m['a']); c+=[f'from={A}',f"to={min(float(m['b']),A+1.6)}",'every=0.05','size=800x450','row=4']
                    else: c+=['to='+('3.6' if k.startswith('wind') else '2.3'),'every='+('0.15' if k.startswith('wind') else '0.1'),'size=560x315','row=6']
                s=run(c,170,**more)
                if os.path.exists(f): shutil.move(f,f'{H}/out/{name}.jpg'); s=s.replace(f[len(H)+1:],f'out/{name}.jpg')+f'\npicture: out/{name}.jpg ({int(time.time()-t)} s)'
                else: s+='\nNO PICTURE'
        shutil.rmtree(tmp,ignore_errors=True)
    return s
for d in ('orders','shots','out','logs'): os.makedirs(f'{H}/{d}',exist_ok=True)
while not os.path.exists(H+'/stop-helper'):
    for o in glob.glob(H+'/orders/*.order'):
        try: os.rename(o,o[:-5]+'busy')
        except OSError: continue
        threading.Thread(target=answer,args=(o[:-5]+'busy',o[:-5]+'done')).start()
    time.sleep(.3)
