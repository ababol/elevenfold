"""Put the level's sound effects back on the silent look.sh renders. No video re-encode."""
from array import array
from functools import lru_cache
import json
from pathlib import Path
import subprocess as sp
from math import tanh

RATE=48000
banks=[]
for base in map(Path,['repo/levels/09/sounds/aurora','repo/core/sounds']):
    banks.append((json.loads((base/'sounds.json').read_text()),(base/'all.mp3').read_bytes()))

@lru_cache(None)
def sample(key,take,rate):
    bank,data=next(item for item in banks if key in item[0]['sounds'])
    files=bank['sounds'][key]['files']
    off,n=bank['pack'][files[take%len(files)]]
    raw=sp.check_output(['ffmpeg','-loglevel','error','-f','mp3','-i','pipe:0',
                         '-af',f'aresample={RATE},asetrate={int(RATE*rate)},aresample={RATE}',
                         '-ac','1','-f','f32le','pipe:1'],input=data[off:off+n])
    return array('f',raw)

def play(at,key,gain,take=0,rate=1,length=99,fade=.007):
    start=round(RATE*at)
    data=sample(key,take,rate)
    n=min(len(data),len(track)-start,round(length*RATE))
    level=gain/max(.08,max(map(abs,data)))
    for i in range(n):
        track[start+i]+=data[i]*level*min(1,i/(RATE*fade),(n-i)/(RATE*fade))

def crane(at,release,hero=True,cover=False,count=3):
    if hero: play(at-(.38 if cover else .245),'bow-shot',.31,1)
    else: play(at-.35,'bow-shot',.24,2)
    play(at,'magnet-catch',.42,rate=.78)
    play(at+.04,'comet-breath-loop',.29,rate=.48,length=release-at+.13,fade=.2)
    for i in range(count):
        play(at+.7-.12*(count-i-1),'gear-jam',.31+.06*i,i,rate=1.19-.14*i)
    play(release,'mantis-dial',.23,rate=.73)
    if cover:
        play(release+.46,'gear-jam',.24,rate=.8)
    else:
        play(release+.32,'beetle-down',.46)
        play(release+.37,'gear-jam',.27)
        play(release+.42,'rat-down',.16)

for name,length in [('road',10.4),('town',10.4),('boss',9.2)]:
    track=array('f',[0])*round(RATE*length)
    play(0,'aurora-day-loop',.108,fade=.18)
    if name=='boss':
        play(.06,'hand-slap1-warn',.23)
        play(1,'hand-slap1',.46)
        play(1.04,'dodge',.23)
        play(2.69,'hand-opens',.2)
        crane(4.05,8.08,cover=True,count=2)
        for t,impact in [(5.64,5.91),(7.99,8.08)]:
            play(t,'bow-shot',.33)
            play(impact,'seed-hit',.54)
        steps=[.08,.88,1.73,2.14,2.36,6.43,7.53,7.74]
    else:
        road=name=='road'
        crane(.98 if road else .79,3.8 if road else 3.65,road,count=2 if road else 3)
        crane(6.74,9.58 if road else 9.65)
        if road:
            play(4.95,'dodge',.27)
            play(6.36,'saw-warn',.19)
        for i,t in enumerate([2.1,2.7,7.83,8.35] if road else [2.5,7.7,8.32]):
            play(t,'bow-shot',.29,i)
            play(t+(.075 if t>7 else .136),'arrow-hit',.26,i)
        steps=[.14,.36,1.51,3.19,3.38,4.87,5.3,7.21,7.44,8.45,9.77] if road else [.11,2.11,2.28,4.15,7.25,8.32,9.15]
    for i,t in enumerate(steps): play(t,'step-grass',.085,i)
    path=Path('out')/(name+'.mp4')
    temp=path.with_suffix('.mix.mp4')
    audio=array('f',(.9*tanh(x*1.35) for x in track))
    sp.run(['ffmpeg','-loglevel','error','-y','-i',str(path),'-f','f32le','-ar',str(RATE),'-ac','1',
            '-i','pipe:0','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','144k',
            '-movflags','+faststart',str(temp)],input=audio.tobytes(),check=True)
    temp.replace(path)
    print(name,round(max(map(abs,audio)),2))
