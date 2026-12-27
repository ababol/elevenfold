from bl import *
reset()
bpy.ops.import_scene.gltf(filepath=os.path.abspath('own/eye-head.glb'))
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=True
sc.render.resolution_x=sc.render.resolution_y=480;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('w');sc.world.color=(.32,.42,.48)
def light(p,w):
 x=bpy.data.lights.new('k','AREA');x.energy=w;x.shape='DISK';x.size=3
 o=link(bpy.data.objects.new('light',x));o.location=p;o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
light((-4,-5,5),630);light((3,4,4),950)
cam=link(bpy.data.objects.new('cam',bpy.data.cameras.new('c')));sc.camera=cam
sc.render.image_settings.file_format='JPEG'
for i,a in enumerate((0,.63,1.51)):
 p=Vector((math.sin(a)*6,-math.cos(a)*6,-.4));cam.location=p;cam.rotation_euler=(-p).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.abspath('look/eye-face%d.jpg'%i);bpy.ops.render.render(write_still=True)
