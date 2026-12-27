# Rounds 9 and 10: can you see the figures? Today > new, at phone size, higher is clearer
```
title     light  58.1 >  73.7   colour  61.4 >  75.8   area  1.39 >  1.39 
day4@2    light  54.1 >  61.8   colour  58.5 >  66.0   area  4.09 >  4.01 
forest@1  light  44.0 >  47.3   colour  47.8 >  48.9   area  1.08 >  1.07 
flood@1   light  45.4 >  50.4   colour  47.5 >  50.1   area  0.49 >  0.48 
garden@1  light  48.8 >  57.4   colour  52.3 >  63.0   area  0.29 >  0.29 
winter@1  light  96.1 > 102.4   colour  94.1 > 104.2   area  1.94 >  1.90 
night4@3  light  50.9 >  60.3   colour  54.5 >  63.5   area  6.78 >  6.70 
rift1@1   light  53.3 >  61.5   colour  57.3 >  65.8   area  7.48 >  7.33 
boss2@2   light  52.2 >  64.7   colour  54.6 >  69.7   area 18.41 > 18.34 
```
Light in the pictures by part (contrast.py: 2, 10, 25, 50, 75, 90, 98 % of the points)
```
rift1_1
 whole      today [45, 69, 93, 122, 163, 189, 221] sd 46 sat 99
            astra [41, 67, 89, 119, 163, 194, 219] sd 48 sat 102
 trees      today [65, 89, 114, 165, 182, 197, 217] sd 42 sat 95
            astra [62, 93, 120, 169, 188, 199, 213] sd 42 sat 101
 buildings  today [39, 75, 104, 133, 169, 205, 224] sd 48 sat 92
            astra [29, 67, 104, 137, 181, 201, 221] sd 50 sat 93
 arches     today [45, 65, 81, 102, 132, 173, 219] sd 42 sat 113
            astra [45, 65, 80, 100, 130, 172, 216] sd 42 sat 119
 portal     today [36, 87, 113, 135, 157, 177, 216] sd 39 sat 95
            astra [28, 82, 109, 130, 157, 177, 209] sd 40 sat 90
 road       today [16, 45, 65, 96, 137, 175, 216] sd 50 sat 122
            astra [20, 44, 69, 97, 134, 182, 218] sd 50 sat 113
day4_2
 whole      today [50, 75, 100, 127, 159, 185, 213] sd 41 sat 72
            astra [44, 68, 91, 120, 153, 194, 213] sd 45 sat 65
 trees      today [90, 106, 120, 152, 170, 181, 203] sd 30 sat 54
            astra [86, 99, 113, 139, 165, 182, 204] sd 32 sat 49
 middle     today [37, 64, 88, 118, 148, 182, 213] sd 44 sat 80
            astra [32, 61, 85, 116, 145, 179, 212] sd 44 sat 69
flood_1
 whole      today [55, 75, 92, 115, 154, 186, 217] sd 42 sat 96
            astra [56, 74, 90, 115, 158, 190, 217] sd 43 sat 98
 trees      today [61, 78, 99, 143, 179, 196, 217] sd 46 sat 86
            astra [68, 87, 108, 155, 184, 198, 210] sd 43 sat 84
 middle     today [50, 73, 91, 115, 144, 178, 217] sd 40 sat 91
            astra [49, 69, 87, 115, 148, 181, 209] sd 42 sat 96
night4_3
 whole      today [33, 49, 64, 86, 115, 142, 198] sd 39 sat 77
            astra [17, 34, 51, 77, 111, 154, 196] sd 46 sat 91
 trees      today [51, 66, 79, 96, 122, 139, 160] sd 30 sat 75
            astra [50, 70, 81, 107, 145, 163, 171] sd 37 sat 89
 middle     today [31, 50, 69, 96, 128, 165, 221] sd 46 sat 80
            astra [28, 43, 60, 81, 113, 178, 222] sd 49 sat 87
```
Colour of leaves, path and stone in sun and shade (leafcolour.py), today > new
```
rift1_1 trees left    sun 189/212/144 (68) > 194/212/144 (68)   shade 87/115/62 (53) > 95/119/65 (54)
rift1_1 trees behind  sun 166/189/104 (84) > 180/201/108 (93)   shade 56/87/37 (50) > 54/82/31 (51)
rift1_1 bush right    sun 121/145/64 (80) > 114/139/61 (77)   shade 44/74/10 (64) > 42/72/6 (66)
rift1_1 bush arch     sun 107/129/68 (62) > 103/127/64 (64)   shade 44/72/6 (66) > 43/72/3 (69)
rift1_1 verge         sun 120/136/49 (87) > 111/132/47 (86)   shade 56/94/4 (90) > 52/94/5 (89)
rift1_1 paving        sun 147/148/125 (22) > 147/148/126 (22)   shade 88/95/86 (9) > 83/92/81 (10)
rift1_1 earth road    sun 155/141/100 (55) > 158/141/104 (54)   shade 105/96/67 (39) > 96/87/62 (34)
rift1_1 pillar        sun 229/218/170 (59) > 226/216/174 (52)   shade 85/109/52 (58) > 85/112/47 (65)
flood_1 trees         sun 189/214/189 (25) > 188/212/165 (47)   shade 88/117/76 (41) > 100/127/81 (47)
flood_1 verge         sun 106/130/28 (102) > 103/133/31 (103)   shade 53/92/2 (90) > 51/93/5 (88)
flood_1 path          sun 140/142/120 (22) > 147/149/127 (23)   shade 64/84/47 (37) > 72/89/61 (27)
```
Contrast and light on plants (tone.py), today > round 8 > new
```
rift1_1   dark 42 > 38 > 39  bright 216 > 212 > 214  range 175 > 174 > 175  spread 45 > 43 > 47  leaf sun 181 > 159 > 186  leaf shade 84 > 84 > 80  leaf step 97 > 75 > 106
night4_3  dark 34 > 22 > 28  bright 202 > 203 > 203  range 168 > 181 > 175  spread 39 > 48 > 46  leaf sun 100 > 84 > 107  leaf shade 65 > 46 > 57  leaf step 35 > 38 > 50
day4_2    dark 48 > 42 > 43  bright 209 > 208 > 209  range 161 > 166 > 166  spread 41 > 41 > 41  leaf sun 180 > 178 > 178  leaf shade 106 > 100 > 101  leaf step 74 > 78 > 77
flood_1   dark 55 > 53 > 55  bright 210 > 197 > 204  range 154 > 144 > 149  spread 41 > 37 > 41  leaf sun 190 > 182 > 188  leaf shade 84 > 87 > 85  leaf step 106 > 95 > 103
forest_1  dark 39 > 38 > 38  bright 189 > 187 > 187  range 149 > 149 > 149  spread 36 > 37 > 37  leaf sun 127 > 128 > 128  leaf shade 60 > 56 > 56  leaf step 67 > 72 > 72
```
Buildings and shadows, today > new
```
day4_2   chapel      joints  19.2 >  19.1   shade  26.1 >  25.9   stand   1.7 >   3.0   
day4_2   forge       joints  16.8 >  16.6   shade  21.7 >  20.8   stand  11.2 >  10.3   
day4_2   house       joints  16.7 >  15.4   shade  21.5 >  20.5   stand   8.3 >   4.0   
day4_2   wall        joints  16.0 >  16.2   shade  16.6 >  18.1   stand  10.4 >   4.5   
day4_2   road        joints  17.4 >  14.2   shade  13.0 >  15.2   stand  44.9 >  48.4   
rift1_1  house       joints  20.2 >  20.1   shade  21.9 >  22.7   stand  18.4 >  20.2   
rift1_1  towers      joints  23.6 >  24.3   shade  26.8 >  27.5   stand   6.2 >   4.4   JOINTS TOO SHARP
rift1_1  arch        joints  16.8 >  17.3   shade  30.0 >  29.7   stand  12.5 >  10.3   JOINTS TOO SHARP
rift1_1  high arch   joints  16.1 >  15.0   shade  23.3 >  22.1   stand   8.3 >   5.9   
rift1_1  road        joints  14.6 >  14.0   shade  19.6 >  18.1   stand  18.3 >  14.3   
night4_3 tower       joints  22.3 >  17.6   shade  23.8 >  22.2   stand  22.3 >  35.1   STANDS OUT MORE
night4_3 gate        joints  15.3 >  12.3   shade  23.2 >  22.0   stand  12.6 >  11.9   
night4_3 wall        joints  13.6 >  12.4   shade  17.1 >  21.2   stand  11.6 >  17.2   STANDS OUT MORE
night4_3 road        joints  17.2 >  12.2   shade  21.6 >  23.9   stand  37.5 >  28.0   
flood_1  glasshouse  joints  15.6 >  15.0   shade  17.1 >  17.4   stand   6.2 >   7.8   
flood_1  pillar      joints  19.7 >  19.8   shade  27.0 >  28.5   stand  17.8 >  14.7   
flood_1  road        joints  12.9 >  11.4   shade  14.3 >  13.5   stand  22.1 >  23.2   
boss2_2  towers      joints  20.6 >  19.4   shade  20.2 >  18.6   stand   4.3 >  17.1   SHADOWS MISSING, STANDS OUT MORE
winter_1 glasshouse  joints  11.0 >  12.4   shade  18.6 >  18.7   stand  12.9 >   1.3   JOINTS TOO SHARP
rift1_1  darkest tenth  38.8 >  37.6   
day4_2   darkest tenth  44.4 >  43.0   
forest_1 darkest tenth  48.7 >  45.9   
flood_1  darkest tenth  56.6 >  54.7   
night4_3 darkest tenth  36.9 >  34.9   

```
