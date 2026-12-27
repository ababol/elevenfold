# THE SLEEPING HILLS: a playable level for the browser game ElevenFold

You are GPT 6.3 Astra, art director, modeller and animator of this game. You designed The Sleeping Hills (sky/dawn/, pictures and films beside it: arrive.jpg, play.jpg, boss.jpg, wrath.jpg, play.mp4, wrath.mp4). Arnaud, the owner, picked it out of six designs and wrote: "can yoi implement sleeping hills same as other level with different biome, make it with astra 6.3 high as a seprate level, i will play it and decide if its good enough". So your design now becomes a real level. Arnaud plays it and says yes or no. The bar is your own four pictures: the game must look like them, at 60 pictures a second.

## The idea
A bright, fairy-like sunrise land above the sea of clouds. One walks ON the clouds: broad, soft, peach and lilac cloud, warm rim light, long calm shapes, pink blossom trees, white windmill houses, a brook of clear dew that mirrors it all. The hills are the beard of Zeus, who sleeps at the end of the road. An arrow shot down into the cloud makes the cloud swell: a hill rises, carries you, throws monsters into the air, sinks after 5 seconds.
What Arnaud said about looks, all of it counts:
- "i dont know it's a bit too dark i would love to walk on the cloud trhemselves , something feeric" (feerique = like a fairy tale). Bright scenes: average brightness of a day picture about 135 to 175 of 255.
- on other levels: "color are a bit too much saturated no?" and "I told you i want less saturation but i dont want to have grey color instead". So calm, clear colours, never grey, never neon.
- "do you not feel characters rewceive too much light". Characters stand out because the background is calmer and lighter, not because they glow.
- "i did like the more cozy light of building": windows and lamps warm, and the wood and plaster around them lit by them, also by day a little.
- shadows and contrast on trees must stay clear; bright must not mean flat. Cloud needs real form: lit tops, lilac shaded sides, a warm rim, depth in three to five planes.
- Every level has a canal of a liquid with beautiful reflections. Here: dew.
A smooth mesh reads as snow, small tufts read as crumbs: read sky/dawn/GROUND.md and cloud.js. The ground is built from the same torn, layered cloud as the sky banks.

## How this level is built
Read README.md first (how core/ and levels/NN/ work together). levels/sky/ is this level. Its rules are written and tested; plain stand-in shapes show them now, and everything already runs. THREE runs work at the same time, each in its own copy, each with its own files. Your brief lists yours. Never change a file that is not yours: not core/, not other levels, not rules/, not tests/, not tools/. If you need something from there, write it into your notes. No git.
Lengths in the rules are px: 20 px = 1 m, x along the road, y down, GROUND_Y = 312 is the road. X(), Y(), S in core/view/kit.js turn them into metres. The road is at z = 0, the camera looks from +z, 23 to 29 m away. Sella is 1.75 m. The buildings stand at z -3 to -11, the canal runs from z 2.4 to 9.6.
`swells` (rules/swell.js) are the hills: {x, up 0 to 1, high px, mode tell | rise | hold | sink, a: its arrow}. view/hills.js gives their shape to every shader and program (HILLS, uHills, hillY(x)); it belongs to the land run, and its three names and their meaning stay as they are, because everybody uses them. floorAt(x) in the rules is the same shape.
The picture reads the rules and never writes them. dt may be 0 or 0.1; the same at 15 and 144 pictures a second. `fresh`, another boss object or a jump of the developer menu = start from the pose of that moment.

## Limits
- The whole game goes to a private page with at most 512 files and 256 MB: 444 files are shared, this level has about 60 for itself, all three runs together. Your brief says how many files and MB you may have. Models as .glb with meshopt compression (the kit in tools/ or your bl.py; look at how levels/03/wood/*.glb are made and loaded: view/glb.js), no textures of your own above 512 px, no web fonts, no libraries.
- Phones count: an iPhone must draw 60 pictures a second. Few transparent layers over each other: at no point of the picture more than about 4 sheets of cloud, and never full-screen ones; cut-out or solid cloud with soft shading where you can. Everything that repeats is instanced. Lower versions for the distance (coarse 0, 1, 2). Nothing is created per picture: no new objects, materials or arrays while playing. All programs exist before the game starts (createLevel, ahead()).
- No Math.random that changes rules. No text in the picture. No copies of characters or designs from other games, films or brands.
- Clean code in the style of the files around it: a short sentence at the top of each file says what it is, plain names, no dead code. Remove the word STAND-IN and what belonged to it when you replace it.

## Look at it
WORKSHOP.md in your folder explains how to order pictures from the REAL level (shots, move, change, rules, cost, phone). Order several at once, look at every one yourself, order none you won't look at. Order `cost` alone.
Work like this: notes with the idea and plan in ten lines; big shapes everywhere first; pictures; then refine what is weakest, again and again. Compare with your design pictures side by side each round. Ask yourself: is it bright? Do I walk on cloud? Would a child say "wow"? Where are Sella and the danger, within half a second? Twelve to eighteen honest rounds, then stop. At the end write sky/game/<ID>-NOTES.md (at most 25 lines: files, triangles, cost, what is still weak) and answer with the same in at most 10 lines.
Install and download nothing, start no lasting programs, stop none you did not start.
