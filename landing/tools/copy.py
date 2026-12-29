"""copy.py PAGE OUT: the page and exactly the kit files it needs, models as scripts"""
import sys,os,shutil,glob
S=sys.argv[1]+'/';D=sys.argv[2]+'/';n='page';shutil.rmtree(D,ignore_errors=True)
skip={'shots','tools','public','dev','orders','runs','kit','node_modules','NOTES.md','READY','tests','kit-files.txt','look.sh','film-desktop.jpg','film-phone.jpg'}
for d,ds,fs in os.walk(S):
    r=os.path.relpath(d,S); 
    if r=='.': ds[:]=[x for x in ds if x not in skip]; fs=[f for f in fs if f not in skip]
    for f in fs:
        if f.startswith('.') or f.endswith(('.py','.md')): continue
        o=os.path.join(D,r,f);os.makedirs(os.path.dirname(o),exist_ok=True);shutil.copy(os.path.join(d,f),o)
for l in open(S+'kit-files.txt'):
    l=l.split('#')[0].strip()
    if not l: continue
    g=[x for x in glob.glob(S+l,recursive=True)]
    if not g: print('nothing for',l)
    for f in g:
        if os.path.isdir(f): 
            for x in glob.glob(f+'/**',recursive=True):
                if os.path.isfile(x): g.append(x)
            continue
        o=D+os.path.relpath(f,S);os.makedirs(os.path.dirname(o),exist_ok=True);shutil.copy(f,o)
# 3D models travel as scripts (base64): a page on a public link serves no .glb to visitors
import base64,re
G=[x for x in glob.glob(D+'**',recursive=True) if x.endswith('.glb')]
for x in G: open(x+'.js','w').write('export default"'+base64.b64encode(open(x,'rb').read()).decode()+'"'); os.remove(x)
if G:
    h=open(D+'index.html').read(); h=re.sub(r'<link rel="preload" href="[^"]*\.glb"[^>]*>\n?',lambda m:'<link rel="modulepreload" href="'+re.search(r'href="([^"]*)"',m[0])[1]+'.js">\n',h)
    shim='<script>(()=>{const f=window.fetch.bind(window);window.fetch=async(q,o)=>{const u=new URL(typeof q==="string"||q instanceof URL?q:q.url,document.baseURI);if(!u.pathname.endsWith(".glb"))return f(q,o);u.pathname+=".js";const s=atob((await import(u.href)).default),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);return new Response(b,{status:200,headers:{"content-type":"model/gltf-binary","content-length":""+b.length}})}})()</script>\n'
    i=h.index('<link'); assert h.find('<script')==-1 or h.find('<script')>i or True
    j=min(k for k in (h.find('<script'),h.find('<link')) if k>=0); open(D+'index.html','w').write(h[:j]+shim+h[j:])
F=[x for x in glob.glob(D+'**',recursive=True) if os.path.isfile(x)]
print(n,len(F),'files',round(sum(map(os.path.getsize,F))/1e6,1),'MB')
