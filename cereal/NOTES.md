# The Threshing Plain · round 11
Level 02 starts in the field. `?field=today` restores the old road, canal, crop, background and camera.
The crossings remain at 36–54 and 62–85 m. The camp keeps its road. The camera, controls, speed, actor lighting and rules are unchanged.
Once a town wall beyond a crossing is built, buildings replace the back rows. The crop above the canal becomes a garden inside the wall.

## Planting and motion
- In `levels/02/view/world.js`, the earth slopes into the open water at 36 and 85 m. In `field.js`, `cover` spans both crossings and the camp, while `margin` keeps the two walks separate.
- The near bank grows over both mouths. Short grain crosses the camp foreground. The merchant clearing uses a broken edge, loose stalks and 90 clumps of stubble.
- Rear rows from 2.14 to about 7 m use tiles 12–15 from the same atlas as the near ears. They taper into lower overlapping rows. The atlas and figure lights are unchanged.
- `rear` controls the depth of the gaps. `shoulderSun` and `facets_` bring out kernels under glancing light. `vergeSun` lets low light under the heads where the road emerges, keeping the charging bull legible. A highlight limit keeps the brightest grains from blooming across neighbouring strokes.
- `amber` gives sheltered stalks red-brown reflected light. `rootShade` deepens the foot. The fast part of the hollow reaches farther back. Its shade falls away before the tips.
- Near roots vary in lean by about ±12° and length by ±20%. Some turn edge-on and one in eight leans across its neighbours. `crest` and `wave` carry the larger shifts of light.
- Contact comes in over 0.74 m and releases on jumps. Facing eases at 8/s. `knees` and `brush` hold grain near the belt. Escorts share the strongest pressure at each root.
- The world grid covers 64 × 12 m at four cells/m on desktop and 40 × 12 at three on phone. Red stores a 4–6 s crease, green the spring, blue escort pressure or lateral fall, alpha clearance.
- The springs retain their 2π/11.7 s period with ±15% variation and damping of 1.20/s. Every 3.55 m the feet scatter 3 or 6 pieces of chaff. Dodges and landings throw 22.
- Phone uses fewer rows. Its fixed plants form a separate indexed batch that can leave the light pass and picture together offscreen. The other batch compiles without the crossing response. Lower settings thin distant fill rows. The spring solver sleeps when all stems settle.

## Checks
- More than 20 desktop comparisons in `out/r11`, starting each with the full-speed run. Final side-by-side sheets and whole frames are in `28` and `p28`. Only the walk take slows Sella.
- `./look.sh strip reel 0 6` gives two seconds each of real, walk and meet at 60 fps. `strokes.jpg` follows the ground at 48.9 m for 20 consecutive sprint frames.
- In real frames 30–60 every six frames, x 1100–1309 and y 435–501 at 1600 wide, rear luminance averaged 167 and saturation 57.4%. Tuft SD was 28.1 and stroke SD 15.6.
- Tufts use a 2 px Gaussian blur and strokes the residual. Foreground tuft SD was 22.8 in the middle half of the bottom fifth. These are patch samples. Sunlit ranks near the camp can still reach about 198.
- Across 16 walk crops the patch ahead of the bow averaged RGB 132, 89, 46 and luminance 95. At the upper rim it averaged 161, 115, 60.
- Desktop `read` light/colour, real 71.0/77.5 → 71.6/78.0, walk 91.8/84.6 → 99.6/91.1, meet 44.6/52.7 → 56.0/60.1, rush 93.6/86.9 → 97.0/88.7. Rush alone scored 98.5/89.9 against 92.7/86.2.
- Simulated phone, real 67.7/72.9 → 69.9/75.2, walk 85.8/78.7 → 98.6/90.2, meet 63.4/64.8 → 74.8/73.6, rush 70.2/64.7 → 78.7/72.7.
- Real still flags visible area, 1.65 → 1.06% on desktop and 1.82 → 1.18% on phone. Wheat covers legs and Sella can overlap the knight.
- `calm` field mean / worst 1%, desktop 4.27/16.3 → 4.26/21.3, simulated phone 3.40/16.0 → 4.31/23.6. The test includes a moving archer.
- No whole tufts switched in the sprint frames I checked. Fine shimmer is still possible, especially on the phone.
- 495/512 files. All 400 rule comparisons and four complete games matched. In tents, herd and boss1, `?field=today` differed by >8 on 0.50%, 1.54% and 1.58% of pixels, then 0.00% in all three on repeat.
- Desktop ms/frame at 2332 × 1458, better of two runs, real 10.5 → 8.3, walk 11.1 → 8.7, meet 11.4 → 9.1 and rush 11.1 → 8.7.
- WebKit phone ms/frame, finest/fine/simple at full speed, portal 5/5.5/4.5 → 4/4.5/5.5 and city 4/4.5/6.5 → 4.5/6/5.
- Slowed simulation, portal 15.5/15/15 → 15.5/15.5/14.5 and city 19.5/20/18 → 13.5/18/18.5.
- Phone draw calls and triangles fell in every comparison. Timing varied across runs and some settings missed parity by up to 1.5 ms in the final run. The harness covers city and portal only. Physical phone crossing cost is unmeasured.
