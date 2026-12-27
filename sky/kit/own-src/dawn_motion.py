"""Check rendered frame luma and motion and retain a short proof strip around the blow."""
import subprocess as sp,sys
for s in sys.argv[1:]:
    f='pitches/dawn/'+s+'.mp4'
    data=sp.check_output(['ffmpeg','-loglevel','error','-i',f,'-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo','-'])
    n=160*90*3
    frames=[data[i:i+n] for i in range(0,len(data),n)]
    level=[sum(pic)/n for pic in frames]
    delta=[sum(abs(a-b) for a,b in zip(u,v))/n for u,v in zip(frames,frames[1:])]
    print(s,len(frames),'frames',min(level),max(level),'peak',level.index(max(level)),'largest mean step',max(delta),'at',delta.index(max(delta)))
    print('motion by half-second', [round(max(delta[i:i+15]),2) for i in range(0,len(delta),15)])
    seq=[40,50,59,68,76,87,98,113,119,124,138,169] if s=='play' else [93,115,124,132,138,144,151,164,185,197,208,215]
    filt="select='"+'+'.join('eq(n,%d)'%i for i in seq)+"',scale=480:-1,tile=3x4"
    sp.run(['ffmpeg','-y','-loglevel','error','-i',f,'-vf',filt,'-frames:v','1','-q:v','2','look/dawn-action-'+s+'.jpg'],check=True)
    # Alternate strip for the feet and the whole arm movement.
    seq=[2,10,16,21,28,33,39,47,51,55,59,61] if s=='play' else [2,24,43,59,75,102,118,127,148,174,223,272]
    frame='crop=560:230:156:336,scale=480:-1' if s=='play' else 'scale=480:-1'
    filt="select='"+'+'.join('eq(n,%d)'%i for i in seq)+"',"+frame+",tile=3x4"
    sp.run(['ffmpeg','-y','-loglevel','error','-i',f,'-vf',filt,'-frames:v','1','-q:v','2','look/dawn-pose-'+s+'.jpg'],check=True)
    # Final movement and cropped eye study.
    seq=[147,151,154,157,160,163,165,167,169,170,171,173] if s=='play' else [81,94,105,117,127,132,142,146,153,161,170,196]
    frame='crop=440:212:324:374' if s=='play' else 'crop=360:270:508:0'
    filt="select='"+'+'.join('eq(n,%d)'%i for i in seq)+"',"+frame+",tile=3x4"
    sp.run(['ffmpeg','-y','-loglevel','error','-i',f,'-vf',filt,'-frames:v','1','-q:v','2','look/dawn-detail-'+s+'.jpg'],check=True)
