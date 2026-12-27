exec(open('own-src/iris_head.py').read())
parts=list(bpy.context.scene.objects)
for a,x in [(-.72,-9),(1.36,8.35)]:
 for p in parts:
  o=p.copy();bpy.context.collection.objects.link(o)
  o.matrix_world=Matrix.Translation((x,0,0))@Matrix.Rotation(a,4,'Z')@p.matrix_world
export('own/iris-review.glb')
