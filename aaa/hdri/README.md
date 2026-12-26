Eight HDRIs by Poly Haven (https://polyhaven.com, CC0), 512 x 256, equirectangular, as RGBE in an ordinary 8-bit RGBA PNG:
`colour = rgb * 255. / 256. * exp2(a * 255. - 128.)` (rgb, a: 0 to 1). Load without colour conversion and without premultiplied alpha
(`createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'})`), read without filtering or decode before filtering.
Top row = straight up. The sun's disc is already taken out of park, sunrise, sky and sunset (a soft glow of 8 points radius is left at column 307 and row 113, 116, 59, 123), because the level's own DirectionalLight gives it; nothing is brighter than 60. The other files have no sun.
From the npm package @pmndrs/assets 1.7.0 (CC0-1.0).
