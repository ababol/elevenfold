# First review

## Ground
1. The lane vanishes from above, the boots exit frame and the sky is flat. Reverse winding, reframe, invalidate the sky shader.
2. Pale shoulders merge with the hair, the crest hides the foot and there is a cut edge at the stream. Lower the rim, pull back and overlap relief cards.
3. Spray stands in a line, print rims are faint and the dune feels smooth. Stagger and soften cards, heat the prints and sample the same relief on the dune.
4. Empty horizon, bare margins, no scale in depth. Carry the swell to a palace with moored pavilions and luminous reeds.

## Play
1. Front crest masks the stride, back ram floats, highlights behind the head. Compress the crest, pitch the ram onto its heels and lay a shaded bank behind Sella.
2. Bare edges, little charge at the foot, bolt gets lost in bright cloud. Plant rushes, break light off the heels and darken the cloud under the arc.
3. Legs align, reeds touch the ram and sparks are too big. Advance the stride, clear the hind leg and reduce seed size.
4. Aim trail too straight at the heel, bird's head overlaps the hit and the front margin repeats. Lift the tip of the heel spark, turn the bird and vary the foam.

## Boss
1. One missing head, floating reins, bow facing down. Fan necks, derive ends in bridle space, reverse aim pitch.
2. Flyaway rein tips, clipped sun, too much similar silver. Follow head turns, shift sun and separate coats with colour.
3. Stray hoof at muzzle, flat sky behind hand, dim charge under wheel. Fold foreleg, light the vapour and put sparks under the rim.
4. Water warm throughout, repeated front tufts, busy edge at second muzzle. Cool reflected shade, break up the spray and raise the far horse.

## Arrival with the town
1. The storm bank cuts through the palace, the flag hides two horses and a lantern string ends in air. Separate the bank and the horses, and take the cord all the way to the distant pavilion.
2. The water reads silver, the stairs disappear and a hoof nearly touches a flag. Increase the gold under the reflection, raise the stair and give the horses clear sky.

# The horses of the sky

## Arrival
1. The lane was smooth, the roof felt like a fairground and the water looked dark. Replace the dune with merging banks, put the lamps on sails and lift the gold.
2. Hard peaks at the prints, buried reeds and a mast behind the horses. Lower the large lobes, bring up the seeds and move the second skiff across the bend.
3. Feet above the crest, a faint trail and a tail on the sail. Sink the team into spray, warm the hollows and make more room by the mast.

## Guard boat
1. The cord crossed the archer, white against the hair lost the runner and a ram hovered. Move the archer forward, shade the bank and lower the ram.
2. Check the three stages separately in the film. Follow the glow underfoot, the short fork at the heels and the climb to the scarf. Let the horns take the light a little before the tumble.

## Chariot
1. The king scowled, the head hid his waist and the reins looked like harness studs. Lift the brow, draw the head back and run fine lines straight to the necks.
2. Hooves above nothing, a foreleg aimed at Sella's hair and too little contrast on the manes. Dissolve the hooves, lift the lead pair and carve more shadow under the wave.

## Wrath
1. Check the raised fist, the size of the hub and the height of the shoulder against the eight directions of fire.
2. The breaking edge hid Sella. The wheel clipped the frame. The hand crossed her return shot. Send the left foam behind her, reduce the rim and lower the spent arm.
3. Two horses crossed his eyes. The overlap made a blue spot at the crest and the recoil came too fast. Give the turn depth, bound cloud opacity and spread the recoil over seven frames.

## Second review checks

Decoded 1600 × 900 images. Use sh pitches/horses/check.sh arrive play boss wrath for the measurements and 400 px colour and grey views.

| View | Mean RGB | Luma | Mean HSV saturation | Pixels above 45% |
| --- | ---: | ---: | ---: | ---: |
| Arrival | 172.4 | 171.8 | 28.7% | 19.4% |
| Play | 164.2 | 163.7 | 28.9% | 17.1% |
| Boss | 158.2 | 156.9 | 31.4% | 21.2% |
| Wrath | 159.4 | 157.9 | 31.9% | 22.0% |

At 400 px in grey, Sella reads against the bank in all four. The horse bodies lose definition against the wave in the chariot shot. The heads, wheel and king carry that silhouette. Watch the joins under the spray and the arm as the wave folds.

Run node pitches/horses/meter.mjs play wrath for frame averages. At 30 fps, the 174 frames of Play run from 160.53 to 165.61 and the 276 frames of Wrath from 155.09 to 167.71. Check Play 72 and 102 for full charge and the chain, Wrath 165 for the strike at the heels and 222 for the return. The mirror carries the light down to the near edge.

# Third review

1. Ground. Adapt Dawn's low caps to the curved banks. Keep the 0.51 m blend and the 36% to 108% relief range. Remove the fine relief texture and soften the few cards left by the water. Lower the arrival lighting on the broad tops to keep space for the prints.
2. Race. Solid ivory and pale gold coats carry real shadows. The four horses share a model with articulated knees and hocks. Check the nostrils, eye glints, jaw, breast straps and hoof positions at full size. The full team with driver, chariot and wheel uses 56,990 triangles.
3. King. Dawn's curls and laurel frame the laugh. Raise the inner brow and sweep the chin locks sideways. Pin the draped linen at one shoulder and expose the sash above the rail.
4. Wrath. The first moving bank showed outlines and an occasional hoof beneath it. Extend the lower edge, write depth and cull the team during coverage. Let the horses emerge on either side of the wheel. The return shot targets the projection of the hub on the bow plane.

## Final exports

| 1600 × 900 | Mean RGB | Luma | Mean saturation | Above 45% |
| --- | ---: | ---: | ---: | ---: |
| Arrival | 172.8 | 172.0 | 28.2% | 17.4% |
| Play | 167.2 | 166.4 | 28.4% | 14.7% |
| Boss | 165.8 | 165.3 | 32.5% | 22.0% |
| Wrath | 167.2 | 166.1 | 31.4% | 19.9% |

At 400 px in grey, the sun hub and both leading horses read well. The rear pair overlap the manes. The bank is easier to follow in profile than at the near right turn in Arrival, where the edge still looks firm.

The final Play film spans 162.67 to 166.16 mean luma. Frames 97 to 107 show the chain, and both rams lie on their sides at frame 173. Wrath spans 157.19 to 174.14 after adding a second roll below the crest. In frames 70, 71, 91 and 92 the cloud covers the entire team. Check the strike at 165 and the answer at 222. Both exports are 1280 × 720 at 30 fps. Phone performance remains untested.

## Walking bank studies

The previous smooth surface is retired. The lane now uses the relief texture and scattering of the moving wave, in rows adapted from Iris. Only the shadow receiver lies horizontal. The lights and hollows are calculated along the viewing ray through each cloud. The upper colour measurement covers the first 80% of each frame.

1. The lane reads as cloud at 400 px. The right edge repeats, the boots seem high and the arrival averages 179. Vary the bank, lay a thin veil at ankle height and deepen the lilac.
2. Wider puffs fill the lowest edge but pinch the canal in the distance. The shade is too uniform on the far bank. The wide tops hide most of the prints in profile.
3. The lower playing line reads better. The canal looks straighter than intended and the lamps hang clear of the bank. Retain the calm low top, turn the far cards along the bend and let cloud rise into the reeds.
4. The new curve opens up the stream and the broad heads hold the path together. At 400 px the left runner can disappear into a high spray in Wrath. Lower that spray and let the forward row cover the base of the wave. Keep the cooler shadow under the prints. Give the moving wave more lilac as it fills the frame.

## Delivered bank and laugh

Dawn's neck, eyes, beard and jaw are copied directly from dawn-risen.glb into horses-sun.glb by own-src/horses_laugh.py. Run it with Python after building horses_king. The driver and chariot use 50,126 triangles. The four horses reuse a 6,934 triangle mesh. That makes 77,862 triangles drawn for all five figures and the chariot before effects. The figure setting in AAA is 1.0.

| Export | Luma | Upper 80% saturation |
| --- | ---: | ---: |
| Arrival | 170.92 | 75.43 |
| Play | 170.13 | 67.30 |
| Boss | 169.67 | 78.71 |
| Wrath | 168.59 | 76.73 |
| Play, all 174 frames | 167.09 to 170.32 | 66.25 to 70.10 |
| Wrath, all 276 frames | 150.84 to 170.34 | 66.43 to 84.36 |

Run node pitches/horses/measure.mjs arrive.jpg play.jpg boss.jpg wrath.jpg play.mp4 wrath.mp4 to repeat the measurements. The far team still overlaps in profile. Test a lower detail horse for the back pair on a phone.
