# same.py A.png B.png : how many points of two pictures differ
import sys,numpy as np
from PIL import Image
a,b=(np.asarray(Image.open(f).convert('RGB')).astype(int) for f in sys.argv[1:3]); d=abs(a-b).max(2)
print(sys.argv[2],'EXACTLY AS IN ROUND 7' if not d.any() else 'CHANGED: %.2f %% of the points, biggest step %d of 255, mean %.3f'%((d>0).mean()*100,d.max(),d.mean()))
