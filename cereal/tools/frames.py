"""frames.py NAME [phone] FIRST STEP COUNT : takes single pictures out of the film of `look.sh strip`, 60 a second: out/strip/NAME/0095.jpg and so on, numbered as in the film. Pictures taken out before go."""
import sys,os,shutil,subprocess
a=[x for x in sys.argv[1:] if x!='phone']; n,f,s,c=a[0],*map(int,a[1:4]); H=os.path.abspath(__file__).split('/repo/')[0]; d=f"{H}/out/strip{'-phone' if 'phone' in sys.argv else ''}"
shutil.rmtree(f'{d}/{n}',ignore_errors=True); os.makedirs(f'{d}/{n}/t'); l=f+(c-1)*s
subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-i',f'{d}/{n}.mp4','-vf',f"select='between(n,{f},{l})*not(mod(n-{f},{s}))'",'-fps_mode','passthrough','-q:v','2',f'{d}/{n}/t/%04d.jpg'],check=True)
for i,x in enumerate(sorted(os.listdir(f'{d}/{n}/t'))): os.rename(f'{d}/{n}/t/{x}',f'{d}/{n}/{f+i*s:04d}.jpg')
os.rmdir(f'{d}/{n}/t'); print(len(os.listdir(f'{d}/{n}')),'pictures in',f'{d}/{n}'.replace(H+'/',''))
