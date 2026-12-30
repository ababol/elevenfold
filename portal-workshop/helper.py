"""Takes the pictures Astra orders, outside its sandbox, one at a time. Only fixed names. Ends when 'stop-helper' exists.
If the graphics card is free (../MEASURING): here, with Chrome. If not: the two files go to the thread's branch, a cloud computer draws them and sends the pictures back."""
import os,re,subprocess,time,glob,shutil,json
H=os.path.dirname(os.path.abspath(__file__)); MARK=os.path.join(os.path.dirname(H),'MEASURING'); ME='paradise-portal'; R=H+'/repo'; B='claude/project-thread-152v9x'; REL=R+'/portal-workshop/relay'
def holder():
    try: return open(MARK).read().strip() or '?' if time.time()-os.path.getmtime(MARK)<600 else ''
    except OSError: return ''
def take():
    try: f=os.open(MARK,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(f,ME.encode()); os.close(f); return True
    except FileExistsError:
        if not holder(): os.remove(MARK); return take()
        return False
def git(*a): return subprocess.run(['git','-C',R,*a],capture_output=True,text=True,timeout=120)
def cloud(kind):
    n=str(int(time.time())); git('fetch','-q','origin',B); git('reset','-q','--hard','origin/'+B); os.makedirs(REL,exist_ok=True)
    for f in ('portal.glb','portal-motion.js','build.py'):
        if os.path.exists(f'{H}/{f}'): shutil.copy(f'{H}/{f}',f'{REL}/{f}')
    json.dump({'n':n,'kind':kind},open(REL+'/order.json','w')); git('add','-A','-f','portal-workshop/relay'); git('commit','-qm',f'Portal workshop: {kind}, to be drawn')
    for i in range(5):
        if git('push','-q','origin','HEAD:'+B).returncode==0: break
        git('pull','-q','--rebase','origin',B); time.sleep(2)
    else: return 'could not send it'
    t=time.time()
    while time.time()-t<600:
        time.sleep(5); git('fetch','-q','origin',B); a=git('show',f'origin/{B}:portal-workshop/relay/answer.json').stdout
        try: a=json.loads(a)
        except ValueError: continue
        if a.get('n')==n:
            git('reset','-q','--hard','origin/'+B)
            if a.get('picture'): shutil.copy(f'{REL}/{kind}.jpg',f'{H}/pics/{kind}.jpg')
            return a['says']+' (drawn in the cloud)'
    return 'the cloud did not answer within 10 minutes'
os.makedirs(H+'/pics',exist_ok=True); os.makedirs(H+'/orders',exist_ok=True)
while not os.path.exists(H+'/stop-helper'):
    for o in sorted(glob.glob(H+'/orders/*.order'),key=os.path.getmtime):
        a=open(o).read().split(); os.remove(o); done=o[:-5]+'done'; s='order not understood'; t=time.time(); miss=[f for f in ('portal.glb','portal-motion.js') if not os.path.exists(f'{H}/{f}')]
        if miss: s='missing: '+' '.join(miss)
        elif a and re.fullmatch('game|close|near|go|black|phone|weigh',a[0]):
            if os.path.exists(H+'/build/12') and take():
                try: r=subprocess.run(['node','look.js',a[0]],cwd=H,capture_output=True,text=True,timeout=230,env={**os.environ,'CHROME':'1','LIMIT':'220'}); s=(r.stdout+r.stderr)[-2500:]
                except subprocess.TimeoutExpired: s='too slow, stopped'
                finally:
                    if holder()==ME: os.remove(MARK)
            else:
                try: s=cloud(a[0])
                except Exception as e: s='the way to the cloud failed: '+repr(e)[:300]
            print(time.strftime('%H:%M'),' '.join(a),int(time.time()-t),'s',s[:200].replace('\n',' '),flush=True)
        open(done+'.t','w').write(s+'\n'); os.rename(done+'.t',done)
    time.sleep(.3)
