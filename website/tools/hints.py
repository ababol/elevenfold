"""hints.py OUT: tells the browser at once what the first picture needs, and the rest as soon as that is here, so that no request waits for another file. After bundle.sh"""
import sys,os,re,json
O=sys.argv[1].rstrip('/')+'/';R=lambda f:open(O+f).read()
def statics(f,seen):
    if f in seen: return seen
    seen.append(f);d=os.path.dirname(f)
    for m in re.findall(r'(?:\bfrom|\bimport)\s*"(\.[^"]+\.js)"',R(f)): statics(os.path.normpath(os.path.join(d,m)),seen)
    return seen
def lazy(f): return [os.path.normpath(os.path.join(os.path.dirname(f),m)) for m in re.findall(r'\bimport\("(\.[^"]+\.js)"\)',R(f))]
now=statics('page.js',[]);later=[]
for f in lazy('page.js')+[x for c in list(now) for x in lazy(c)]:
    if re.search(r'/(opening|programs)-',f): statics(f,now)
for f in [x for c in list(now) for x in lazy(c)]:
    if re.search(r'/(view|tape|hud|models)-',f): statics(f,later)
for f in [x for c in list(later) for x in lazy(c)]:
    if re.search(r'/(eye-a|gate-a)-',f): statics(f,later)
every=[os.path.relpath(os.path.join(r,f),O) for r,_,fs in os.walk(O) for f in fs]
thin=[f for n in ('people','models') for f in every if re.fullmatch(r'view/thin-'+n+r'-\w+\.js',f)] # which triangles a phone leaves out (view/thin.js): only phones fetch them
later=[f for f in dict.fromkeys(later) if f not in now and f not in thin]
link=lambda rel,f,more='':f'<link rel="{rel}" href="{f}"{more}>'
C=' crossorigin'
PORT,=[f[:-5] for f in os.listdir(O+'first') if f.startswith('port') and 'depth' not in f and not f.endswith('-s.webp')] # the picture of the chosen hour (HOUR in opening.js): exactly one, and half as large (-s) for phones
NEW=re.search(r'first/wide\.webp(\?v=\d+)',R('index.html')).group(1);assert any(f"'{NEW}'" in R(f) or f'"{NEW}"' in R(f) for f in ['view/'+f for f in os.listdir(O+'view') if f.startswith('opening')]),'NEW in opening.js and ?v= in index.html differ'
head='\n'.join([link('modulepreload',f) for f in now+['pack/0.js']]+[*[link('preload','first/'+f+t+'.webp'+NEW,' as="image" media="(pointer:'+m+')"'+C) for f in (PORT,'port-depth') for t,m in (('','fine'),('-s','coarse'))],link('preload','tex/detail.webp',' as="fetch"'+C),link('preload','tex/leaf.webp',' as="fetch"'+C)])
pictures=[f for f in ('plain/ears.webp','plain/straw.webp','plain/woods.webp') if os.path.exists(O+f)]
scripts=re.findall(r'[\w/-]+\.js',re.search(r'\[((?:"[^"]+\.js",?)+)\]\.map\(',''.join(R(f) for f in now))[1])
second='''<script>
// As soon as the port has all it needs: the flight, then the town, then what stands behind the portal
PACKS.load(0).then(()=>{const l=(rel,href,as)=>{const e=document.createElement('link');e.rel=rel;e.href=href;if(as)e.as=as;if(as==='fetch')e.crossOrigin='';document.head.append(e)}
PACKS.ahead(1,2,3,4);for(const f of '''+json.dumps(later)+''')l('modulepreload',f);for(const f of '''+json.dumps(scripts)+''')l('preload',f,'script');for(const f of '''+json.dumps(pictures)+''')l('preload',f,'fetch')},()=>{})
</script>'''
h=open(O+'index.html').read();i=h.index('</script>',h.index('window.PACKS'))+9
h=h[:i]+'\n'+("<script>if(matchMedia('(pointer: coarse)').matches)for(const f of "+json.dumps(thin)+"){const e=document.createElement('link');e.rel='modulepreload';e.href=f;document.head.append(e)}</script>\n" if thin else '')+second+h[i:];j=h.index('<link');h=h[:j]+head+'\n'+h[j:];open(O+'index.html','w').write(h)
print('now',now,'\nlater',later,scripts,pictures)
