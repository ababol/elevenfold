# The shared sky renderer
It runs automatically in pitch.js. Use look.sh as usual. Set look.shade to 'real' for metals and roughness.
Use look.aaa for a whole pitch. shot.aaa overrides individual settings. Use aaa: false for the original kit.
```js
aaa: {
  image:'sky', imagePower:.78, environment:.5, figures:1.045, contact:.8,
  air:{colour:'#71939e', start:0, height:18, strength:.65},
  curve:{exposure:1, saturation:1, contrast:1, glow:1, threshold:1, vignette:1},
  lamps:{pool:1, reach:1}, leaves:{through:.56},
  water:{brightness:.96, ripple:.74, mirror:[.91,.94,.98]}
}
```
Only set what you need. The example overrides the automatic air colour and look.envPower.
- image uses 'sky', 'park', 'sunset', 'night' or null for the kit probe. imagePower .4–1.2, imageTint linear RGB.
- environment .2–1 scales reflections on solids. figures .9–1.2 lights people and mob, enemy, monster, boss, Zeus, -ram or -king model files.
- contact 0–1 controls depth shadows. Air starts 4 m behind the lane plus start (−2 to 20 m).
- air.height 4–40 m, strength 0–1.3. Zero keeps look.fog. A high fog.near avoids double haze.
- curve works with look.tone. Keep exposure, saturation and contrast near 1 (.9–1.1). Exposure multiplies look.exposure.
- At load, a single comparison against the original kit sets a fixed colour and brightness correction for the shot.
- The correction limits large changes to exposure and saturation. Sky and water recede. Compact lights retain their colour.
- glow 0–1.2 and threshold .7–1.5 multiply look.bloom.strength and threshold. radius is unused. Vignette 0–1.2.
- water.brightness .8–1.1, ripple .45–1, tint and mirror linear RGB multiply the canal and its reflected image.
- Lamps use up to four fixed pools from warm emissive window, pane, lamp, lantern, wick, pilot, torch or hearth materials and warm shot.lamps.
- Give panes warm emission (try #ffad54 at 2). lamps.pool 0–1.5, reach .5–2, colour [1,.54,.2].
- lamps.pools accepts road x values or [x,y,z] positions in metres. These get priority. Use real PointLights for moving sources.
- Name GLB and Standard materials by substance. Examples include stone, marble, slate, paving, brick, tile, rock, wood, oak, plank, bark, bronze, copper, gold, iron, cloth, linen, robe, leather. Keep your base roughness. No UVs needed.
- Leaf, leaves, fern, grass and foliage transmit light. leaves.through .2–.8. Glass, ice, crystal, skin, eyes, hair, statue faces, glow, cloud and water get no grain.
- Set material.userData.aaa=false to bypass surface edits. Custom ShaderMaterial is untouched. Keep the Three shader include markers if patching Standard.
- Custom shaders output linear HDR. No tone mapping or sRGB conversion. Brightest channel near 1 starts bloom, 1.7 gives full glow.
- For a white bolt, let a thin core reach 2.4 or more and taper into colour below 1. Keep cloud bodies below 1.
- Opaque surfaces write depth for contact. Use depthTest:true, depthWrite:false on translucent banks, rays and bolt ribbons.
- To opt into air, import airGLSL from ../../aaa.js and prepend it to your fragment shader. Call fineAtmosphere(rgb, positiveViewDepth, worldY).
- In extra(), bind fineAir, fineFog and fineRoad via airUniforms(stage). Use the actual view camera for the mirror.
- Set mesh.userData.noMirror=true to hide an effect in the canal. Keep light count constant and animate intensity.
- Keep one shade mode across a pitch. The kit caches model materials from the first shot. Actor blinks use the game’s random timer. Set window.KEEP=true in your shots module for repeatable open eyes.
