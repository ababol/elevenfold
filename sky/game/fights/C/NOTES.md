# C · Climb the king
Both sides are open. Walk through Zeus to get the second arm. Two clasps, two bells, two missed slaps.
1. Step out of the red patch during the 2 s wind-up. The fist sticks for 5 s. Jump up the cuff, elbow and shoulder.
Shoot the blue stone from that side. A shot from a raised cloud works too. The other hand tugs at the wrist.
2. The cloak falls away. Jump up the three alternating curls. Stay in the dark middle while the outer locks spark.
When the laugh ends, shoot the bells under the moustache. Breaking one sets off another laugh.
3. Jump by either cheek to the crown. Cross the hair away from the hand shadow. First one hand, then both.
Dodge on the road instead and he bangs his head looking down. A fall costs nothing. Each miss shakes off gold.
After 8 s the palm is open. Walk up the fingers and hold E.
Wake 3.2 s, changes 5 and 5.4 s. Fist radius 47 px. Steps 53/103/148 px on the arm, 54/112/170 on the beard.
Cheeks 239 px, crown 307 px. Targets 26 px radius. Thunder after 2.1 s, every 0.39 s, safe middle ±31 px.
Slap warning 2.35 s, radii 43/63 px. Phone assistance extends warnings.
Game files are levels/sky/rules/zeus.js, view/zeus*.js, view/danger.js and boss-sounds.js. The king GLBs are unchanged.
Also core/elf/boss-hints.js for the three new hints, tests/bosses/sky*.js and only the sky entry in tests/casual.js.
Fresh build 439 files, 60 level files. Body after dropping the unused sun faces has 24,990 / 10,412 / 3,379 triangles.
Automated runs took 59.4 s with manual aim and 60.4 s with auto-aim, zero hearts lost. Casual passed 12/12. Co-op matched. All 104 programs prepared.
Saves matched in all three parts and ending. Walked to +520.625 px in each part. Holding E on the palm won the level.
Mac median frame times were 5.5 / 6.6 ms before changes and 6.0 / 7.3 ms during them. Worst 10.5 ms. No matched baseline or physical iPhone test.
Weak spots include longer gaps between shots through changes, a short fight for experts and angular fingers at low detail.
The curls can overlap, and a slice of the scenery shows at the far left in some frames.
Existing sounds reused. A straining grunt, two pitched brass bell breaks and a soft double head slap would help.
Reviewed all seven film sheets. Scripts in code/ include the 25 s cut. The workshop records MP4s and 1600 × 900 stills.
Take stills from part1 at 5.23 s, part2 at 3.67 s and part3 at 6.90 s.
First round. Tested on ab87f03 (Blue Distance, foam): boss.js 59.4 s, simple=1 60.4 s, casual 12/12, coop same, late 104 programs, none new. A second round on the hanging beard and on lying down follows over it.
