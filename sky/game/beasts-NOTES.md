# The Sleeping Hills · Beasts
Nine game files, 673,447 bytes. Only levels/sky/view/foes.js changed this pass.
Cloudlet is 18% larger about its feet. Collision sizes, other models and the Kid’s ember are unchanged.
The finch bar clears the wing stroke and shares the beak’s lift when carrying an arrow.
The two bar offsets match the projection in core/view/hud.js:117. Recheck if its nine-pixel gap changes.
Checked hoof contact on flat cloud and a swell in close and emulated phone views.
Workshop pictures include out/code-feet-hill-0-near.jpg and out/code-bars-hill-0-phone.jpg.
Rules passed once. All parts beaten and both co-op worlds matched in all three fights.
At roar 2.39 s only the sky copy compiled late in the joined run, core/view/sky.js:160–161.
The earlier cloth delay did not recur. See core/view/people.js:33,65 and core/view/ink.js:45.
Both programs belong to core and remain unchanged. No late flock program appeared.
Near triangles for lamb, ram, finch, kid, brass and elite are 1,285 / 5,835 / 1,410 / 4,573 / 5,492 / 8,080.
Earlier Mac fight medians were 6.0–8.1 ms before joining. Physical iPhone frame time remains unverified.
Rebuild the models with node sky/game/beasts-src/flock.mjs from repo/.
