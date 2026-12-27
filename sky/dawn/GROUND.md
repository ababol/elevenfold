1. Import `{field}` from `../dawn/cloud.js` in your shots file. It depends only on Three.js and the pitch context.
2. In extra(ctx), use `const lane = field(ctx,{start:-18,end:18})` for a side view along X, with feet at Y=0, Z=0 and water at Y=-0.54.
3. Only layered bank cards draw. Each uses the sky bank’s relief, light, thickness and torn outline. Keep the underlying height function invisible.
4. For a view down the valley use `entry:true, start:-5, end:29, right:1.95`. Add a second field with `entry:true, far:true, left:6.67, right:22` across the brook.
5. The coordinates are metres along and across. Use `lane.point(along,across)` for a prop’s world [x,y,z] at full rise.
6. Pass `marks:[[along,across,radius]]` for resting feet or roots. Use `lane.tuft(along,across,width,heightRatio,offset)` for loose vapour.
7. Pass `prints:[[along,across],...]`. Call `lane.stamp(index,weight)` from 0 to 1 and back as each hollow lights and closes. Add flowers separately.
8. Pass `swell:[centre,radius,height]` and drive `lane.swellTo(amount)` from 0 to 1. Raise the rider by height times amount.
9. Use `lane.pulse.set(x,y,z,power)` for a light inside the bank and `lane.glow.set(r,g,b)` for its linear colour.
