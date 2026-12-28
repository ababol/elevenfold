# B · Lavender and lupins, round 2
Run `python3 meadow/make/b.py` from repo with NumPy and Pillow. It writes the 2048 px atlas.
Cells 4–7 and 8–11 run lavender, old rose, blue and lilac. Cells 12 and 13 are lavender and sage with one lupin.
The original day bands follow the road for about 11 m and are about 2.6 m deep. Keep group at 1.
```js
picture:'meadow-b.png', height:[1,.94,1], density:[1.2,1.14,1.17],
tint:['#f1f8fb','#cde7ee',new T.Color(1.68,1.63,.67)], shade:[.4,.35,.24],
depth:[.97,.83,.74,.79], fill:[.92,1,.71,.51],
size:[.89,.91,1,1,1,1], width:[.85,.94,1.19,1.05,.95,.84],
flowers:.69, heads:.08, accents:.35, weights:[3,3,3,3],
group:1, drift:10.75, ribbon:4.15, clump:.23,
wind:[.145,.79,15.5,.83], rim:.09, glow:.29, touch:.17, flight:[1,.9,.95],
```
The garden tint uses linear RGB gains to balance the blue lamps. The dark blue petals lean towards teal.
The shared height noise gives about ±15% variation. Leaning stems and green buds break up the taller peaks.
Back accents are narrower with a little sky colour. The bank has loose stems and lower cushions.
Checked all seven requested scenes. The helper delivered 2717 × 1251, reviewed at native size and scaled to 2880.
With the shared 0.62 wind factor each wave takes about 12.8 s. The wheat’s main wave takes about 4.9 s.
The still-camera field flicker score went from 4.90 to 4.45, then 4.20 with the new shared wind. The lawn scored 3.51.
