"""Packs tape/tape.json into tape/tape.js. python3 -I tools/tape.py"""
import json,gzip,base64,os
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/tape/'
t=json.load(open(P+'../tools/tape.json'));order=['day']
o={'order':order,'chapters':{k:{q:t[k][q] for q in('steps','keys','at','marks')} for k in order}}
b=base64.b64encode(gzip.compress(json.dumps(o,separators=(',',':')).encode(),9,mtime=0)).decode()
open(P+'tape.js','w').write('export default "'+b+'"\n');print(len(b)//1024,'KB',{k:round(t[k]['steps']/120,1) for k in order})
