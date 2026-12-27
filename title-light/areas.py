"""Pairs of pictures NAME-old.jpg, NAME-new.jpg in a folder: how far do the average colours of the areas (20 x 9 of them) lie apart?  python3 areas.py FOLDER
Two runs of one and the same build of level 2 differ a little (moving things out of step); a change of light, sky, haze or ground moves whole areas."""
import sys,glob,subprocess,statistics as st
def small(f): return subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=20:9:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
bad=0; worst=[0,0,0]; n=0
for f in sorted(glob.glob(sys.argv[1]+'/*-old.jpg')):
    a,b=small(f),small(f.replace('-old','-new')); d=[y-x for x,y in zip(a,b)]; n+=1
    m=[max(abs(v) for v in d[i:i+3]) for i in range(0,len(d),3)]; middle=st.median(m); whole=max(abs(sum(d[c::3])/len(m)) for c in range(3)); most=max(m)
    worst=[max(x,y) for x,y in zip(worst,(middle,whole,most))]
    if '-v' in sys.argv: print(f.split('/')[-1][:-8],middle,round(whole,2),most)
    if middle>4 or whole>3: bad+=1; print(f"LOOK CHANGED {f.split('/')[-1][:-8]}: middle area {middle:.1f}, whole picture {whole:.2f} of 255")
print(f"{n} pairs looked at by areas, largest: middle area {worst[0]:.1f}, whole picture {worst[1]:.2f}, one area {worst[2]} of 255; {bad} changed"); sys.exit(bad>0)
