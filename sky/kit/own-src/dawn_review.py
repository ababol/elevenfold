from bl import *
exec(open('own-src/dawn_king.py').read().split('# BODY')[0])
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=3;sc.cycles.use_denoising=True
sc.render.resolution_x=1120;sc.render.resolution_y=399;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('w');sc.world.color=(.4,.51,.73)
for o in list(sc.objects):
 o.data.transform(Matrix.Translation(o.location));o.location=(0,0,0)
 for i,angle in [(-1,0),(1,-1.47)]:
  c=copy(o);c.location.x=i*7.7;c.rotation_euler.z=angle
 o.rotation_euler.z=-.66
bpy.ops.object.light_add(type='SUN',location=(-10,-6,8))
s=bpy.context.object;s.rotation_euler=(-s.location).to_track_quat('-Z','Y').to_euler();s.data.energy=3;s.data.angle=.11
bpy.ops.object.camera_add(location=(0,-30,-.46),rotation=(1.571,0,0))
sc.camera=bpy.context.object;sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=23.7
sc.render.image_settings.file_format='JPEG';sc.render.filepath=os.path.abspath('look/dawn-head.jpg')
bpy.ops.render.render(write_still=True)
