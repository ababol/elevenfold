# Eagle Road

Run these from the root of the picture kit. The meshes and textures are already built.

```sh
sh build.sh king_eagle
sh build.sh king_zeus
sh build.sh king_study
sh build.sh king_body
sh build.sh king_works
sh build.sh king_ram
sh build.sh king_garden
sh look.sh king all
sh look.sh film king play 5.6
sh look.sh film king wrath 10
```

The head study renders all three angles into `look/king-study.jpg`. The body script imports the same head and places every pivot before export. The works script makes the road, wall, airship docks and both rods. Use `king_pass` to rebuild only the winged gates.

## Moving the effects into the game

* `clouds(context, shot)` places the banks in road coordinates. The returned vector holds horizontal position, height, radius and power of the inner light. The four texture channels store incidence, sky exposure, front depth and density. Treat them as data. The relief generator in cloud.js caches one texture per seed. The older PNG banks are unused.
* `bolt(context, seed, width, forks, colour)` makes a ribbon once. Pass the start and end in world metres, power and bead fraction to the returned function each frame. Move the shadow light with the selected arrow. Disable the shadow pass while the channel is cold.
* `pose` in `duel.js` attaches the pivots and exposes both hands and the clasp in world coordinates. `greatBow` follows the two grips. The three components returned by `aureate` control the lower edge of the body, brightness and the fraction rebuilt from rain.
* The films use fixed cues. In play, take the highest embedded arrow across both players, update it as its carrier moves and keep the previous target on equal heights. The eagle still and wrath film use one sequence. `flight(context, king)` returns a function of seconds that controls the wing hinges, talons, travelling shadow and the transfer of surface samples into rain.
