from king_zeus import *
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=True
sc.render.resolution_x=1440;sc.render.resolution_y=480;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new("Sky");sc.world.color=(.28,.4,.6)
for i,t in enumerate([.03,.69,1.39]):
    for o,p in parts.values():
        u=o if i==2 else copy(o)
        u.rotation_euler.z=-t;u.location=Matrix.Rotation(-t,3,'Z')@p+Vector(((i-1)*1.58+.18*i,0,0))
for p,e,c in [((-3,-4,4),590,(1,.79,.51)),((2,2,2),800,(.74,.94,1))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object;l.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    l.data.energy=e;l.data.color=c;l.data.shape='DISK';l.data.size=3
bpy.ops.object.camera_add(location=(0,-6,-.1),rotation=(pi/2,0,0))
sc.camera=bpy.context.object;sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=4.8
sc.render.filepath=os.path.abspath('look/king-study.jpg');sc.render.image_settings.file_format='JPEG'
bpy.ops.render.render(write_still=True)
