# Garden atlas · final contract for a, b, c and d
levels/01/tex/meadow-a.png etc. 2048 × 2048 RGBA, 4 columns × 4 rows.
512 px square cells numbered left to right, then down from TOP LEFT, starting at 0.
Paint within x=12..499, y=12..499 inclusive in each cell. Foot centre (256,499).
UV covers those 488 px. Use the full height. Keep the 12 px gutters alpha zero.
No ink across cell boundaries. Roots may spread across most of the width.
Cards overlap freely in the world and are randomly mirrored. Nominal width × height in metres
for the 488 px live area, before random variation and the LOOKS multipliers below.

| cells | metres | contents |
|---|---|---|
|0,1,2|1.10 × 1.00|three dense grass / leafy masses, fill bottom half, broken tops|
|3|1.00 × 1.23|loose seed heads / plumes / airy foliage, several stems|
|4,5,6,7|0.82 × 1.30|flowering stems, one species/colour per cell, one or a few stems|
|8,9,10,11|1.05 × 1.58|tall back accents, match colour of cell directly above|
|12,13|0.92 × 0.62|two low fringes, grass/leaves at bank and front, may have small flowers|
|14|0.78 × 0.26|short mown tuft, full cell|
|15|0.10 × 0.10 each|four flying bits in 256 px quadrants, top two petals, bottom two seeds|

Centre each flying bit in its quadrant with 12 px clear all around. Paint natural sRGB
albedo (mid-day local colour), model the petals, leaves, stems. Shader adds linear light,
cast shade, a dark foot gradient, wave highlights and a rim. No baked cast shadows.
Straight alpha, solid interiors, clean antialiased edges, no haze. Bleed nearest opaque
RGB under transparent pixels at least 12 px including gutters, no white or black matte.
Glow mask is procedural, no extra channel. Top 40% of 3 and 4..11, weighted by lightness
and patch noise. Put luminous tips there. Blue/teal/violet emission only in the night garden.

| LOOKS key | meaning |
|---|---|
|height, density, tint, shade|each [meadow,forest,night garden], multipliers, tint is #rrggbb white neutral, shade is foot light fraction|
|depth, fill|height and density factors each [back,road,front bank,low fringe]|
|size, width|height and width factors each [mass,heads,flower,accent,fringe,mown]|
|flowers, heads, accents|flower fraction of all main cards, head fraction of remaining grass, accent fraction of back flowers|
|weights|four relative weights of flower colours 4..7, also 8..11|
|group, drift, ribbon|colour grouping 0..1, patch length in metres, length/width ratio (higher for ribbons)|
|clump|0..1, how strongly the flower share varies between patches|
|wind|[strength,pace,wavelength in metres,bend factor at tips]|
|rim, glow, touch|edge light, night emission and extra emission on contact, linear amounts|
|flight|[count multiplier,petal fraction,scale multiplier]|

A factor of 1 keeps nominal size. Road includes the near lip, bank is beyond it.
