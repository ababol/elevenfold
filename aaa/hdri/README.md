Eight HDRIs by Poly Haven (https://polyhaven.com, CC0), 512 x 256, equirectangular, as RGBE in an ordinary 8-bit RGBA PNG:
`colour = rgb * 255. / 256. * exp2(a * 255. - 128.)` (rgb, a: 0 to 1). Load without colour conversion and without premultiplied alpha
(`createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'})`), read without filtering or decode before filtering.
Top row = straight up. The sun is in some of them (park, sunrise, sky, sunset): thousands of times brighter than the rest.
From the npm package @pmndrs/assets 1.7.0 (CC0-1.0).
