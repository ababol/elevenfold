"""pack.py DIST OUT ORDER.json [parts.js]: models and small sounds of a built page into a few files, in the order the page asks for them.
With parts.js (its lists NEAR to LATE, see there) the packs are cut where a part of the way begins, and a list says what to fetch ahead: window.PACKS"""
import sys,os,json,shutil,re,base64,glob
D,O,q=sys.argv[1:4];shutil.rmtree(O,ignore_errors=True);shutil.copytree(D,O)
order=json.load(open(q));rel=[os.path.relpath(os.path.join(r,f),O) for r,_,fs in os.walk(O) for f in fs]
part={}
if len(sys.argv)>4:
    s=open(sys.argv[4]).read()
    for n,name in enumerate(('NEAR','CASTLE','TOWN','NIGHT','FAR','LATE')):
        for f in re.findall(r'"([^"]+)"',re.search(name+r'\s*=\s*\[(.*?)\]',s,re.S)[1]): part[f+'.glb.js']=n
at=lambda f:part.get(f,6 if part else 0)
glb=sorted([f for f in rel if f.endswith('.glb.js')],key=lambda f:(at(f),order.index(f) if f in order else 9999,f));sfx=sorted(f for f in rel if '/sfx/' in f and f.endswith('.mp3'))
if part:
    lost=[f for f in part if f not in rel];assert not lost,lost
    print('not in a part (only when asked for):',' '.join(f[:-7] for f in glb if at(f)==6))
os.makedirs(O+'/pack',exist_ok=True);where={};packs=[];ahead={}
def put(items,cap,n=None):
    cur,size=[],0
    def out():
        if n is not None: ahead.setdefault(n,[]).append(len(packs))
        packs.append(cur)
    for k,v in items:
        if cur and size+len(v)>cap: out();cur,size=[],0
        cur.append((k,v));size+=len(v)
    if cur: out()
def entry(f):
    s=open(O+'/'+f).read();m=re.search(r'export default\s*"([^"]*)"',s);z=1 if re.search(r'packed\s*=\s*1',s) or m[1].startswith('H4sI') else 0
    assert m,f;return (f[:-3],('z' if z else '-')+m[1])
for n in sorted({at(f) for f in glb}):
    I=[entry(f) for f in glb if at(f)==n];total=sum(len(v) for _,v in I);put(I,max(300000,total/max(1,round(total/900000))*1.04) if part else 1500000,n)
put([(f,'-'+base64.b64encode(open(O+'/'+f,'rb').read()).decode()) for f in sfx],2500000)
for n,p in enumerate(packs):
    open(f'{O}/pack/{n}.js','w').write('export default{'+',\n'.join(json.dumps(k)+':'+json.dumps(v) for k,v in p)+'}')
    for k,_ in p: where[k]=n
    print(n,round(sum(len(v) for _,v in p)/1e3),'KB',len(p),'files')
for f in glb+sfx: os.remove(O+'/'+f)
for r,ds,fs in os.walk(O,topdown=False):
    if not os.listdir(r): os.rmdir(r)
shim='''<script>
// Models and small sounds travel in a few packs, in the order the page asks for them. PACKS.ahead(n) fetches the packs of part n before anybody asks. Unpacked one after the other, so that no picture waits for all of them
{const at='''+json.dumps(where,separators=(',',':'))+''',part='''+json.dumps(ahead)+''',real=window.fetch.bind(window),home=new URL('.',document.baseURI).href,here={}
const pack=n=>here[n]||=import(home+'pack/'+n+'.js').catch(()=>new Promise(r=>setTimeout(r,700)).then(()=>import(home+'pack/'+n+'.js?again'))).then(m=>m.default,e=>{delete here[n];throw e})
let turn=Promise.resolve();const door=new MessageChannel,line=[];door.port1.onmessage=()=>line.shift()();const next=()=>turn=turn.then(()=>new Promise(r=>{line.push(r);door.port2.postMessage(0)}))
window.PACKS={at,load:n=>Promise.all((part[n]||[]).map(pack)),async ahead(...parts){const l=parts.flatMap(n=>part[n]||[]),run=async()=>{while(l.length)await pack(l.shift()).catch(()=>{})};await Promise.all([run(),run(),run()])}}
window.fetch=async(q,o)=>{const u=new URL(typeof q==='string'||q instanceof URL?q:q.url,document.baseURI),k=u.href.split(/[?#]/)[0].slice(home.length);if(!(k in at))return real(q,o)
const s=(await pack(at[k]))[k];await next();let b;if(Uint8Array.fromBase64)b=Uint8Array.fromBase64(s.slice(1));else{const t=atob(s.slice(1));b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i)}
const w=s[0]==='z'?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.buffer
return new Response(w,{status:200,headers:{'content-type':k.endsWith('.glb')?'model/gltf-binary':'audio/mpeg','content-length':String(w.byteLength)}})}}
</script>'''
h=open(O+'/index.html').read();n=[m for m in re.finditer(r'<script>.*?</script>',h,re.S) if 'window.fetch=' in m[0]];assert len(n)==1
h=h[:n[0].start()]+shim+h[n[0].end():];open(O+'/index.html','w').write(h)
F=[os.path.join(r,f) for r,_,fs in os.walk(O) for f in fs];print(len(F),'files',round(sum(map(os.path.getsize,F))/1e6,1),'MB',len(packs),'packs')
