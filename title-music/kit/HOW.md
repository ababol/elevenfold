# Building a model on this Mac
There is no plain python with bpy here. Blender's own Python builds the kit:

    sh kit/mk.sh NAME        runs kit/NAME.py, writes kit/out/NAME.glb, prints size and triangles (about 1 s)

Tested with `sh kit/mk.sh example` (three test sticks in kit/out/). Then: `cp kit/out/NAME.glb repo/core/title/props/`.

Better than cp: `node kit/pack.mjs NAME` compresses the model (meshopt) and puts it there; the raw file is five times as big.
