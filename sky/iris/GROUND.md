Import `{shore,bank}` from `../iris/ground.js`. It only needs Three and the pitch context.
In extra(ctx), use `const road=shore(ctx,-20,20,-.93,5.25,[[-5,.09,.43,.14,1.14]],18)`.
The inputs are ctx, x start, x end, centre z, width, contacts, seed and optional settings.
Each contact is [x,z,radius,dent depth,warmth] in metres, with warmth from 0 to 2. Use up to eight, walker first.
Call `road.lift(u,i)` in tick from 0 to 1 as contact i lifts (first is 0). Use `road.flash.set(x,z,strength)` for a bolt.
The bank faces a camera at positive z or looks down the path from negative x. Set `{side:false}` for the latter.
Use `{y:0,line:0,air:.04,tint:'#89b7ce',sun:1}` to set lane height, lane z, haze amount, haze colour and sun.
Start water about 0.4 m below the lane and let it run under the bank. Hide any previous ground surface.
For a separate floating island use `bank(ctx,x,y,z,width,height,seed)` and turn it around y to face the camera.
