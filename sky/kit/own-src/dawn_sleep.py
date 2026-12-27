from bl import *
exec(open('own-src/dawn_king.py').read().split('# BODY')[0].replace('if i==1:', 'if False:').replace("[(1,'R')]","[]").replace('z=.53+.135*i','z=.49').replace('#e4986e','#ffc69e').replace('#221427','#452b41').replace('(0,-2.155,-1.065)','(0,-2.272,-1.19)').replace('(0,-2.257,-1.037)','(0,-2.279,-1.108)').replace('(0,-2.094,-1.242)','(0,-2.208,-1.326)').replace('#924d40','#a0788e').replace('#988fb8','#aba4ca').replace('#ffc450','#ffce92').replace('#9c572d','#bd725d'))
o=join(list(bpy.context.scene.objects),'sleep');thin(o,19990)
export('own/dawn-sleep.glb')
