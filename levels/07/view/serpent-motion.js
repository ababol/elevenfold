// The Fossil Eater. Unit strokes from motion/fit.mjs, sampled at the
// joints from nape to cuff. Each side of the loop occupies its own depth.
const cobra = [
  9,11.4,-3,9.8575,11.0441,-3.3716,10.5989,10.4886,-3.7479,
  11.1847,9.7629,-4.1088,11.5838,8.9058,-4.4346,11.7751,7.9628,-4.7068,
  11.7483,6.9843,-4.9116,11.5025,6.0243,-5.0451,11.0447,5.1387,-5.1247,
  10.4113,4.3681,-5.1947,9.6807,3.6969,-5.3202,8.9247,3.088,-5.5602,
  8.1751,2.5451,-5.9389,7.4423,2.0894,-6.4442,6.7178,1.7379,-7.0371,
  5.9788,1.4937,-7.665,5.1998,1.3478,-8.2748,4.3625,1.2794,-8.8172,
  3.4622,1.2598,-9.2522,2.509,1.2596,-9.5543,1.5221,1.26,-9.7156,
  0.5225,1.2594,-9.7453,-0.4743,1.2712,-9.6657,-1.4598,1.3248,-9.5049,
  -2.4267,1.4555,-9.2859,-3.3584,1.696,-9.0136,-4.2262,2.0697,-8.6861,
  -4.9928,2.585,-8.303,-5.6187,3.2326,-7.8684,-6.07,3.9872,-7.3921,
  -6.3252,4.8119,-6.8874,-6.376,5.6657,-6.3692,-6.2251,6.5089,-5.8533,
  -5.883,7.3069,-5.357,-5.3624,8.0301,-4.9032,-4.6828,8.6527,-4.5151,
  -3.8716,9.1526,-4.212,-2.9621,9.5119,-4.0028,-1.9908,9.716,-3.8806,
  -0.9929,9.7546,-3.8284,-0.0017,9.6223,-3.8246,0.9502,9.317,-3.8484,
  1.8283,8.8399,-3.8854,2.5954,8.1996,-3.9254,3.2153,7.4157,-3.9607,
  3.6569,6.5189,-3.9865,3.8999,5.5489,-4.0003]
const gulp = [
  9,8.4,-1.7,9.3737,7.4761,-1.7826,9.6812,6.5433,-1.9704,
  9.9094,5.6173,-2.2711,10.0407,4.7197,-2.692,10.057,3.8786,-3.2325,
  9.9411,3.1253,-3.88,9.6844,2.4895,-4.6079,9.2889,1.991,-5.3793,
  8.7656,1.635,-6.1535,8.1285,1.4122,-6.8914,7.395,1.2984,-7.5615,
  6.5827,1.2594,-8.1434,5.7064,1.2599,-8.6252,4.7772,1.2755,-8.9943,
  3.8092,1.2911,-9.2447,2.8183,1.2979,-9.3799,1.8188,1.2926,-9.4104,
  0.8211,1.2768,-9.3452,-0.1674,1.2592,-9.195,-1.1425,1.2599,-8.9733,
  -2.1006,1.3154,-8.6922,-3.0301,1.4694,-8.357,-3.9079,1.7587,-7.9752,
  -4.7014,2.2041,-7.5606,-5.3766,2.8053,-7.133,-5.9075,3.5421,-6.7145,
  -6.2809,4.3836,-6.3241,-6.4952,5.2957,-5.9745,-6.5536,6.2467,-5.671,
  -6.4505,7.2075,-5.4134,-6.1808,8.1461,-5.1983,-5.7458,9.0285,-5.0191,
  -5.1556,9.8213,-4.8669,-4.4291,10.4945,-4.7295,-3.593,11.026,-4.5931,
  -2.6794,11.4038,-4.443,-1.721,11.6267,-4.2646,-0.7485,11.7014,-4.0439,
  0.2111,11.6387,-3.7697,1.1343,11.4501,-3.4349,2.0011,11.1445,-3.0407,
  2.7936,10.7298,-2.5937,3.4977,10.2146,-2.1049,4.108,9.6126,-1.5901,
  4.6234,8.9366,-1.0633,5.0437,8.1993,-0.5345]
const whip = [
  8.4,2.4,-2,8.9636,2.1587,-2.79,9.3261,1.9283,-3.6931,
  9.4681,1.721,-4.661,9.3818,1.5471,-5.642,9.0717,1.4141,-6.5833,
  8.5535,1.3244,-7.4339,7.8543,1.2764,-8.1472,7.026,1.2597,-8.7073,
  6.1233,1.2599,-9.1375,5.1847,1.2667,-9.4823,4.2336,1.2742,-9.7913,
  3.2851,1.2797,-10.108,2.349,1.2817,-10.4597,1.4265,1.2802,-10.8456,
  0.4985,1.276,-11.2182,-0.4592,1.2703,-11.5058,-1.4519,1.2644,-11.6266,
  -2.4458,1.2599,-11.5164,-3.3879,1.2585,-11.181,-4.2279,1.2637,-10.6384,
  -4.921,1.2845,-9.9179,-5.4305,1.3267,-9.0585,-5.7293,1.3923,-8.1064,
  -5.8015,1.4802,-7.1129,-5.6434,1.5875,-6.1314,-5.2635,1.71,-5.2145,
  -4.6824,1.8425,-4.4115,-3.9314,1.9804,-3.7658,-3.0512,2.1195,-3.312,
  -2.0897,2.2581,-3.0747,-1.1001,2.4016,-3.0669,-0.1402,2.5765,-3.2861,
  0.7314,2.8395,-3.6997,1.4678,3.2197,-4.2594,2.0331,3.7246,-4.9116,
  2.4036,4.3482,-5.6,2.57,5.0772,-6.264,2.5541,5.8929,-6.8422,
  2.4189,6.7774,-7.2887,2.2345,7.7222,-7.5594,2.0722,8.7069,-7.6238,
  1.995,9.6927,-7.475,2.0434,10.6329,-7.1378,2.2363,11.4816,-6.6454,
  2.5767,12.197,-6.0352,3.0538,12.7434,-5.3469]
const reverse = [
  5.2,11.9,-3,4.5309,11.2132,-3.2839,4.0196,10.4046,-3.575,
  3.7009,9.5019,-3.864,3.6037,8.5471,-4.1448,3.7315,7.5943,-4.4202,
  4.0574,6.6925,-4.7041,4.5287,5.8698,-5.0221,5.0689,5.1261,-5.4158,
  5.5968,4.4455,-5.924,6.0412,3.8152,-6.5605,6.3403,3.2314,-7.3153,
  6.4473,2.704,-8.1581,6.3385,2.2476,-9.0413,6.0152,1.8754,-9.9113,
  5.4913,1.5972,-10.7163,4.7945,1.4148,-11.41,3.9694,1.3144,-11.966,
  3.0597,1.2718,-12.3792,2.0991,1.2603,-12.6566,1.1101,1.2595,-12.8051,
  0.1105,1.2593,-12.8334,-0.8862,1.2647,-12.7526,-1.8694,1.3039,-12.5743,
  -2.8272,1.4161,-12.3096,-3.7409,1.6375,-11.969,-4.5834,1.9884,-11.5603,
  -5.3231,2.4725,-11.0928,-5.9295,3.0792,-10.5789,-6.3779,3.7876,-10.0338,
  -6.65,4.5711,-9.4752,-6.7293,5.4013,-8.9233,-6.6086,6.2454,-8.4008,
  -6.2935,7.0693,-7.9298,-5.7999,7.8408,-7.5284,-5.1491,8.5298,-7.2094,
  -4.3693,9.1113,-6.9777,-3.4908,9.5655,-6.8296,-2.5424,9.8736,-6.7543,
  -1.5511,10.0044,-6.7413,-0.5544,9.9315,-6.7769,0.4015,9.646,-6.8459,
  1.2705,9.159,-6.9341,2.0097,8.4928,-7.0325,2.5858,7.6818,-7.1342,
  2.9783,6.7675,-7.2347,3.1777,5.7923,-7.3306]
const hook = [
  5,3,-2,4.5885,2.5567,-2.7964,4.3865,2.1429,-3.684,
  4.4046,1.7822,-4.6165,4.6399,1.5002,-5.5466,5.0737,1.3259,-6.4306,
  5.6164,1.2591,-7.2679,6.1581,1.2596,-8.1085,6.5908,1.287,-9.0096,
  6.8161,1.317,-9.9834,6.8119,1.3414,-10.9831,6.5781,1.362,-11.9552,
  6.1273,1.3834,-12.8476,5.4836,1.4053,-13.6125,4.6814,1.4191,-14.2094,
  3.7659,1.4145,-14.6117,2.7928,1.3898,-14.8405,1.797,1.3514,-14.9237,
  0.7985,1.3097,-14.8883,-0.1925,1.2761,-14.758,-1.169,1.2621,-14.5434,
  -2.1264,1.2866,-14.2556,-3.0588,1.3807,-13.9064,-3.9526,1.5718,-13.5009,
  -4.7859,1.8825,-13.0435,-5.5305,2.3262,-12.5449,-6.1586,2.9015,-12.021,
  -6.6441,3.5962,-11.4902,-6.9599,4.3913,-10.9724,-7.0837,5.2573,-10.4879,
  -7.0037,6.1552,-10.0552,-6.7257,7.0409,-9.6833,-6.2642,7.8709,-9.37,
  -5.6432,8.6082,-9.104,-4.8909,9.2236,-8.869,-4.0379,9.6954,-8.6459,
  -3.1129,10.0018,-8.4208,-2.1486,10.1242,-8.1862,-1.1818,10.052,-7.9412,
  -0.2506,9.7837,-7.6945,0.6083,9.327,-7.4624,1.3593,8.6983,-7.2607,
  1.9741,7.9255,-7.1032,2.4325,7.0427,-7.0008,2.7234,6.0869,-6.9573,
  2.841,5.094,-6.9748,2.7839,4.0987,-7.0536]
const lashKey = [
  8.4,3.6,-2,8.9847,3.1919,-2.7011,9.3803,2.7819,-3.5229,
  9.5604,2.391,-4.4256,9.5152,2.0394,-5.3606,9.2466,1.7441,-6.2775,
  8.7682,1.5167,-7.1257,8.1044,1.3634,-7.8577,7.291,1.2833,-8.4339,
  6.3824,1.2596,-8.8509,5.4233,1.2687,-9.1337,4.4414,1.2918,-9.3215,
  3.4505,1.3138,-9.4548,2.4568,1.3238,-9.5662,1.4625,1.3152,-9.6723,
  0.4669,1.2887,-9.7628,-0.5314,1.2577,-9.8114,-1.5311,1.2591,-9.785,
  -2.5162,1.3695,-9.6534,-3.4398,1.6631,-9.4069,-4.2536,2.1432,-9.0793,
  -4.9161,2.7911,-8.7034,-5.3931,3.5753,-8.3065,-5.6594,4.4546,-7.9117,
  -5.6993,5.3785,-7.5312,-5.5096,6.294,-7.1764,-5.0997,7.1489,-6.8585,
  -4.4913,7.894,-6.5852,-3.7179,8.48,-6.3435,-2.8238,8.8696,-6.1225,
  -1.8602,9.0389,-5.9154,-0.8818,8.9773,-5.7181,0.0546,8.6878,-5.5199,
  0.8958,8.1872,-5.3155,1.5944,7.5039,-5.1033,2.1114,6.6764,-4.8841,
  2.418,5.7517,-4.6587,2.497,4.7817,-4.4287,2.3443,3.8213,-4.1958,
  1.9687,2.9247,-3.9612,1.3911,2.1415,-3.7309,0.6437,1.5158,-3.5076,
  -0.2303,1.0837,-3.2853,-1.1759,0.8703,-3.0395,-2.134,0.8689,-2.7531,
  -3.0789,0.9153,-2.429,-4.0113,0.9467,-2.0691]
const cast = [
  8.4,3,-2,8.9577,2.6059,-2.7305,9.3386,2.2372,-3.5784,
  9.5121,1.9136,-4.5086,9.4653,1.6508,-5.4723,9.1994,1.4585,-6.4169,
  8.7264,1.3389,-7.2899,8.0793,1.2845,-8.0503,7.3091,1.2718,-8.688,
  6.465,1.2737,-9.2242,5.5786,1.2781,-9.687,4.669,1.2814,-10.1025,
  3.7456,1.2761,-10.4864,2.8075,1.2663,-10.8325,1.8473,1.2578,-11.1118,
  0.8569,1.2727,-11.2491,-0.1402,1.3312,-11.2013,-1.1013,1.4576,-10.9556,
  -1.9903,1.656,-10.543,-2.7837,1.9222,-9.9955,-3.4571,2.2385,-9.3273,
  -3.9924,2.592,-8.5602,-4.3808,2.9905,-7.7293,-4.6221,3.4488,-6.8739,
  -4.7247,3.9676,-6.0252,-4.689,4.5514,-5.2141,-4.502,5.2012,-4.4774,
  -4.1515,5.9058,-3.8603,-3.6367,6.6317,-3.4041,-2.9804,7.3342,-3.129,
  -2.2128,7.9696,-3.045,-1.3706,8.4981,-3.152,-0.492,8.8821,-3.4357,
  0.3809,9.0948,-3.8748,1.2034,9.1221,-4.443,1.9339,8.9593,-5.1061,
  2.5361,8.6119,-5.8249,2.9801,8.0957,-6.5573,3.2439,7.4365,-7.2615,
  3.3147,6.6683,-7.8977,3.1909,5.8303,-8.4292,2.8823,4.9647,-8.8235,
  2.407,4.1167,-9.0579,1.7928,3.3297,-9.1172,1.0737,2.6452,-8.9976,
  0.2861,2.1015,-8.7077,-0.5313,1.7304,-8.267]
const guard = [
  7.8,5.9,-1.7,8.6291,5.4575,-2.0417,9.3684,4.9612,-2.4969,
  9.9874,4.4196,-3.0656,10.4485,3.8483,-3.7446,10.7164,3.2746,-4.5186,
  10.7672,2.7327,-5.3575,10.5973,2.255,-6.2195,10.2155,1.8662,-7.058,
  9.6394,1.5786,-7.823,8.8975,1.393,-8.4673,8.0326,1.295,-8.9597,
  7.0896,1.2598,-9.2904,6.1058,1.2596,-9.47,5.1074,1.2714,-9.5242,
  4.1081,1.2822,-9.4862,3.1128,1.2855,-9.3903,2.1209,1.28,-9.2634,
  1.132,1.2682,-9.1152,0.1464,1.2593,-8.9462,-0.8342,1.2719,-8.7507,
  -1.8051,1.3399,-8.5209,-2.7536,1.5025,-8.2489,-3.6559,1.794,-7.9316,
  -4.4785,2.2358,-7.5734,-5.1844,2.8299,-7.1877,-5.7455,3.5581,-6.7941,
  -6.1462,4.3911,-6.4129,-6.3821,5.2966,-6.0599,-6.4531,6.243,-5.7449,
  -6.3541,7.1995,-5.4704,-6.0811,8.1322,-5.235,-5.6369,9.0053,-5.0338,
  -5.0339,9.7836,-4.8591,-4.2945,10.4378,-4.6994,-3.4486,10.9469,-4.5408,
  -2.5291,11.3004,-4.3687,-1.5696,11.4984,-4.1686,-0.6004,11.5511,-3.928,
  0.3529,11.472,-3.6366,1.2691,11.274,-3.2881,2.1312,10.9676,-2.8844,
  2.9236,10.5589,-2.4317,3.6311,10.0512,-1.94,4.2427,9.4507,-1.4249,
  4.7468,8.7629,-0.9025,5.1303,7.9964,-0.3874]
const open = [
  7.8,5.9,-1.7,8.6544,5.5,-2.0316,9.3724,5.0113,-2.5273,
  9.9156,4.4602,-3.1607,10.2551,3.8761,-3.8979,10.3728,3.2908,-4.7002,
  10.2625,2.736,-5.5248,9.93,2.2415,-6.3279,9.3932,1.8335,-7.0664,
  8.68,1.5303,-7.6984,7.8274,1.3408,-8.1854,6.8791,1.2596,-8.4921,
  5.8841,1.2574,-8.5926,4.8877,1.2777,-8.5109,3.9107,1.2917,-8.2979,
  2.9521,1.2895,-8.0134,1.9983,1.2742,-7.7131,1.0372,1.2595,-7.4375,
  0.0665,1.2703,-7.1973,-0.9082,1.3449,-6.9866,-1.8727,1.5247,-6.7932,
  -2.8017,1.8442,-6.6064,-3.6619,2.3205,-6.4242,-4.415,2.9548,-6.25,
  -5.0218,3.7335,-6.0899,-5.4469,4.6277,-5.95,-5.6672,5.5962,-5.8338,
  -5.6732,6.592,-5.742,-5.4686,7.5683,-5.6725,-5.0677,8.483,-5.6218,
  -4.4905,9.2989,-5.5852,-3.7625,9.9838,-5.5573,-2.9132,10.5111,-5.5316,
  -1.9764,10.8597,-5.5011,-0.9894,11.0146,-5.4573,0.0073,10.9673,-5.3921,
  0.971,10.7172,-5.2984,1.8583,10.2735,-5.1725,2.6312,9.6589,-5.0149,
  3.2584,8.9026,-4.8285,3.7142,8.0378,-4.618,3.9809,7.1015,-4.3897,
  4.0543,6.1331,-4.1511,3.9397,5.1692,-3.9107,3.6482,4.2414,-3.678,
  3.1961,3.3752,-3.4653,2.5995,2.5934,-3.2837]
const exposed = [
  7.81,5.82,0.31,8.7381,5.5113,0.1019,9.5615,5.0909,-0.2791,
  10.2365,4.5824,-0.8139,10.7279,4.0184,-1.4775,11.0105,3.434,-2.2382,
  11.0705,2.8654,-3.0586,10.9057,2.3475,-3.898,10.5264,1.9124,-4.7146,
  9.9534,1.585,-5.4659,9.2148,1.3746,-6.1064,8.346,1.2752,-6.5915,
  7.3925,1.2577,-6.8924,6.4031,1.2686,-7.0369,5.4036,1.2798,-7.0653,
  4.4046,1.2802,-7.0205,3.4078,1.2702,-6.9409,2.4115,1.2596,-6.855,
  1.4148,1.2671,-6.774,0.4192,1.3233,-6.6993,-0.5683,1.4635,-6.6275,
  -1.532,1.7204,-6.5547,-2.4474,2.1157,-6.4794,-3.2824,2.6605,-6.4019,
  -3.9996,3.353,-6.3238,-4.5612,4.1768,-6.2468,-4.9363,5.1008,-6.1719,
  -5.1029,6.0841,-6.0993,-5.0488,7.0801,-6.0287,-4.7722,8.0386,-5.9587,
  -4.284,8.9084,-5.8874,-3.609,9.6423,-5.8118,-2.7837,10.2009,-5.7285,
  -1.8531,10.5543,-5.6333,-0.868,10.6842,-5.5205,0.118,10.5886,-5.3841,
  1.0548,10.2803,-5.2187,1.901,9.7859,-5.0198,2.6305,9.1436,-4.7845,
  3.2289,8.3914,-4.5088,3.6888,7.5635,-4.1878,4.0093,6.6914,-3.8179,
  4.2027,5.8042,-3.3991,4.2852,4.9242,-2.9314,4.2719,4.0681,-2.4148,
  4.1802,3.2455,-1.8535,4.0209,2.463,-1.2516]
const sweep = [
  8,6,-1.65,8.2235,5.1255,-2.0805,8.2499,4.2592,-2.5793,
  8.0641,3.4432,-3.1267,7.6684,2.7214,-3.6946,7.0831,2.131,-4.2503,
  6.3379,1.7008,-4.7599,5.479,1.4334,-5.1965,4.5514,1.3021,-5.5464,
  3.5865,1.2599,-5.8053,2.6017,1.258,-5.979,1.6068,1.2682,-6.0799,
  0.6085,1.3065,-6.1245,-0.3859,1.4115,-6.1301,-1.362,1.6282,-6.1105,
  -2.2917,1.995,-6.0779,-3.1341,2.5327,-6.0427,-3.8419,3.2385,-6.0136,
  -4.3722,4.0861,-5.9956,-4.6952,5.0325,-5.991,-4.7988,6.0271,-5.9995,
  -4.6862,7.0205,-6.0188,-4.3682,7.9683,-6.045,-3.8636,8.8312,-6.0727,
  -3.1966,9.5759,-6.0949,-2.3956,10.1745,-6.1026,-1.4911,10.6006,-6.0833,
  -0.5202,10.8325,-6.0246,0.4737,10.8561,-5.917,1.4422,10.6659,-5.7561,
  2.3336,10.2643,-5.5458,3.1001,9.6721,-5.2973,3.701,8.9204,-5.0255,
  4.1046,8.049,-4.7468,4.2894,7.1038,-4.4777,4.2458,6.1351,-4.2334,
  3.976,5.1946,-4.0265,3.5011,4.3298,-3.8637,2.8587,3.5734,-3.7408,
  2.0907,2.9402,-3.6442,1.2361,2.4293,-3.551,0.3285,2.0278,-3.4285,
  -0.6012,1.7164,-3.2317,-1.5242,1.4769,-2.9306,-2.426,1.294,-2.5389,
  -3.3014,1.1583,-2.075,-4.1492,1.0655,-1.5529]
const bite = [
  -4,1.65,-0.65,-3.399,1.7198,-1.4462,-2.694,1.7984,-2.151,
  -1.8818,1.8854,-2.728,-0.9675,1.9792,-3.1219,0.0129,2.0746,-3.2944,
  1.0072,2.1641,-3.2364,1.9743,2.2379,-2.993,2.9177,2.289,-2.6653,
  3.8703,2.3121,-2.3622,4.8525,2.3037,-2.1745,5.8517,2.2618,-2.176,
  6.8224,2.1887,-2.4047,7.7131,2.0917,-2.8489,8.4764,1.979,-3.485,
  9.0715,1.8583,-4.2795,9.4668,1.7374,-5.1901,9.6412,1.6231,-6.1681,
  9.5853,1.5202,-7.1612,9.302,1.4325,-8.1162,8.8063,1.3623,-8.9819,
  8.1246,1.3108,-9.7117,7.2933,1.2782,-10.2665,6.3566,1.2628,-10.6164,
  5.3659,1.2599,-10.7525,4.3666,1.2613,-10.7159,3.3805,1.2614,-10.5498,
  2.4138,1.2594,-10.294,1.4635,1.2639,-9.9827,0.5233,1.2978,-9.6438,
  -0.4106,1.3921,-9.2989,-1.3342,1.5782,-8.9637,-2.232,1.8811,-8.6438,
  -3.0788,2.3181,-8.3407,-3.8418,2.8972,-8.0535,-4.4849,3.6127,-7.7807,
  -4.9765,4.4431,-7.5184,-5.2918,5.3568,-7.2619,-5.413,6.316,-7.0064,
  -5.3318,7.2788,-6.7487,-5.0523,8.2029,-6.488,-4.5901,9.0497,-6.225,
  -3.9699,9.7886,-5.9616,-3.2232,10.4004,-5.7006,-2.3842,10.8814,-5.4461,
  -1.4826,11.238,-5.2012,-0.5399,11.4772,-4.9685]
const shut=-.122
const {sin,cos,min,max,sqrt,PI,abs}=Math
function sat(t){return max(0,min(1,t))}
function ease(t){t=sat(t);return t*t*(3-2*t)}
function ramp(t,a,b){return ease((t-a)/(b-a))}
function pulse(t,a,b,c){return ramp(t,a,b)*(1-ramp(t,b,c))}
function mix(a,b,t){return a+(b-a)*t}
function sample(p,i,out){
 const j=max(0,min(45,Math.floor(i))),k=j*3,t=i-j
 return out.set(mix(p[k],p[k+3],t),mix(p[k+1],p[k+4],t),mix(p[k+2],p[k+5],t))
}
export function createSerpent(T,{bones:n=46,spacing=1,eye=[1.10,.95,1.60]}={}){
 const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion(),joint=()=>({position:vec(),quaternion:quat()})
 const array=f=>Array.from({length:n+1},f),bones=Array.from({length:n},()=>({...joint(),scale:vec()}))
 const head=joint(),tail=joint(),api={bones,head,tail,jaw:0,lid:0,crest:0,throat:0,bead:0,reset,update}
 const src=array(vec),path=array(vec),dir=array(vec),old=array(vec),base=vec(),saved=quat()
 const a=vec(),b=vec(),c=vec(),e=vec().fromArray(eye),m=new T.Matrix4(),q=quat(),axis=vec()
 const qLead=quat(),savedIdentity=quat(),prior={},oldTail=quat()
 const before=array(vec),lastDir=array(vec),desired=array(vec),root=vec()
 let rising=false,limited=false,afterStrike=false,fallFrom=guard,twist=0,startTwist=0,buried=false,fromBelow=false,follow=false,mode='',age=0,clock=0,hit=9,lastHurt=0,oldTime=0,blend=0,startJaw,startLid,startCrest,startThroat,startBead,seed
 const H=1/120
 let frac,shake,velocity,prevShake,flutter,fan,speed,prevFan,furl
 function spring(dt,spread){
   frac+=dt
   while(frac>=H-1e-10){
     frac-=H
     seed=(1664525*seed+1013904223)>>>0
     prevShake=shake
     velocity+=H*((seed/4294967296-.5)*140-190*shake-15*velocity)
     shake+=velocity*H
     prevFan=fan
     speed+=H*(380*(spread-fan)-23*speed)
     fan+=H*speed
   }
   furl=mix(prevFan,fan,frac/H)
   flutter=mix(prevShake,shake,frac/H)
 }
 function wantFan(name){
   switch(name){
    case 'roam': case 'fallen': return 0
    case 'roar': case 'strikeWarn': case 'spitWarn': case 'sweepWarn': return 1
    default: return .3
   }
 }
 function reset(s){
   frac=shake=prevShake=velocity=clock=speed=0;fan=prevFan=.3;seed=7123;mode='';hit=9;lastHurt=0
   return update(0,s)
 }
 function turn(yaw,pitch,roll){
   head.quaternion.setFromAxisAngle(axis.set(0,1,0),yaw)
    .multiply(q.setFromAxisAngle(axis.set(1,0,0),-pitch))
    .multiply(q.setFromAxisAngle(axis.set(0,0,1),roll))
 }
 // Undo incipient intersections while an interrupted stroke is unwinding.
 // Distribute the correction over every link between the two contacts.
 function separate(margin=2.68){
   path[0].copy(src[0])
   for(let i=0;i<n;i++)path[i+1].copy(path[i]).add(dir[i])
   let closest=0,lo=0,hi=0
   for(let i=0;i<n;i++)for(let j=i+9;j<=n;j++){
     const d=path[i].distanceToSquared(path[j])
     if(d>7.84)continue
     const gap=margin-.64*(ramp(i,23,46)+ramp(j,23,46))-sqrt(d)
     if(gap>closest){closest=gap;lo=i;hi=j}
   }
   if(closest>0){
     a.subVectors(path[hi],path[lo]).normalize().multiplyScalar(1.7*closest/(hi-lo))
     for(let i=lo;i<hi;i++)dir[i].add(a).normalize()
     return true
   }
 }
 // During emergency surfacing pay out a bounded amount of chain per step.
 function limitSpeed(dt){
   const budget=179.8*dt
   let far=0
   for(let i=0;i<=n;i++)far=max(far,path[i].distanceToSquared(before[i]))
   if(far<=budget*budget){if(age>=max(blend,.5)&&mode!=='travel')limited=false;return}
   root.subVectors(path[0],before[0]).clampLength(0,.965*budget).add(before[0])
   src[0].copy(root)
   for(let i=0;i<n;i++)desired[i].copy(dir[i])
   let k=min(1,1.3*budget/sqrt(far))
   for(let iter=0;iter<22;iter++){
     for(let i=0;i<n;i++)dir[i].lerpVectors(lastDir[i],desired[i],k).normalize()
     for(let pass=0;pass<8;pass++){
       path[0].copy(root)
       far=0
       for(let i=0;i<n;i++){
         const v=dir[i],last=dir[i-1]
         if(i&&v.dot(last)<.9705)v.addScaledVector(last,-v.dot(last)).normalize().multiplyScalar(.241).addScaledVector(last,.97052).normalize()
         path[i+1].copy(path[i]).addScaledVector(v,spacing)
         far=max(far,before[i+1].distanceToSquared(path[i+1]))
       }
       if(pass===7||!separate(2.49))break
     }
     // A fold can bulge towards the water even if both targets are safe.
     let bulge=0
     for(let i=0;i<=n;i++)bulge=max(bulge,path[i].z-(i?.68:.78))
     if(bulge>0){
       far=0
       for(let i=0;i<=n;i++){
         path[i].z-=bulge
         far=max(far,path[i].distanceToSquared(before[i]))
       }
     }
     if(far<=budget*budget)return
     k*=min(.85,.96*budget/sqrt(far))
   }
   path[0].copy(root)
   for(let i=0;i<n;i++)path[i+1].copy(path[i]).addScaledVector(dir[i].copy(lastDir[i]),spacing)
 }
 let player,goalX,entry,afterSweep
 const sub={}
 function update(dt,s){
   if(dt>.100001||!(dt>=0))return reset(s)
   const t=max(0,(s.length||1)-s.t)
   if(mode&&mode!==s.mode&&t<dt-1e-8){
     prior.t=max(0,lastLength-oldTime-dt+t)
     update(dt-t,prior)
     dt=t
   }
   if(dt>H+1e-8&&(limited||mode!==s.mode&&(mode==='travel'||mode==='dive'||mode==='rise'||mode==='breach'))){
     sub.mode=s.mode;sub.length=s.length;sub.ringX=s.ringX;sub.ringY=s.ringY;sub.phase=s.phase
     sub.toX=s.toX;sub.playerX=s.playerX;sub.hurt=s.hurt
     const remaining=s.t
     while(dt>H+1e-8){
       dt-=H;sub.t=min(remaining+dt,s.length)
       advance(H,sub)
     }
     sub.t=remaining
     return advance(dt,sub)
   }
   return advance(dt,s)
 }
 function advance(dt,s){
   const name=s.mode,L=s.length||1,t=max(0,L-s.t),u=sat(t/L),X=s.ringX||0,Y=s.ringY??6.6,f=1+.09*((s.phase||1)-1)
   if(mode===name&&abs(t-oldTime)>.18+dt)return reset(s)
   const st=name==='strike',sw=name==='sweep',sp=name==='spit'
   const strikeTell=st||name==='strikeWarn',sweepTell=sw||name==='sweepWarn',spitTell=sp||name==='spitWarn'
   const attack=strikeTell||sweepTell||spitTell
   const target=(s.playerX??X-8.3)-X, destination=(s.toX??X)-X
   // Interpolate the exact lock instant even if it falls between frames.
   if(mode!==name){
     if(!(st&&mode==='strikeWarn'))player=target
     if(name==='breach'){
       entry=destination-target>7?target+5:target-5
       // Keep the emerging face to one side of the pedestal.
       if(abs(entry)<2.7)entry=entry>=0?2.7:-2.7
     }
     if(!(name==='dive'&&mode==='breach'))goalX=destination
     buried=false
     if(mode)for(let i=0;i<n;i++)if(path[i+1].y<.49)buried=true
     afterStrike=mode==='strike';afterSweep=mode==='sweep'
     if(name==='fallen')fallFrom=(mode==='sweep'||(mode==='sweepWarn'&&oldTime>.68))?sweep:guard
     fromBelow=mode==='travel';follow=mode==='breach'&&name==='dive';oldTail.copy(tail.quaternion);startTwist=twist
     const tidy=oldTime+dt+.001>=lastLength
     const natural=tidy&&t<=dt+.00001&&((name==='strike'&&mode==='strikeWarn')||(name==='sweep'&&mode==='sweepWarn')||(name==='spit'&&mode==='spitWarn'))
     blend=!mode||natural?0:name==='fallen'?1.35:name==='open'?.34:name==='guard'?(mode==='strike'||mode==='sweep'?.58:.42):name==='dive'?.24:name==='rise'||name==='breach'||name==='travel'?(name==='travel'?.48:.23):.32
     if(mode==='guard'&&attack&&!st&&!sw&&!sp)blend=.085
     if(mode&&!natural&&(buried||name==='breach'||name==='rise')&&name!=='open'&&!follow)
       blend=max(blend,min(.68,.92*L))
     if(name==='guard'&&mode)blend=min(.58,blend)
     if(name==='travel'&&mode==='dive'&&tidy)blend=.50
     if(fromBelow&&tidy&&(name==='breach'||name==='rise'))blend=.16
     limited=buried||mode==='travel'||mode==='dive'
     rising=limited&&name!=='travel'&&name!=='dive'&&name!=='breach'&&name!=='rise'
     if(rising)blend=.304
     if(blend){
       for(let i=0;i<n;i++)old[i].copy(dir[i])
       base.copy(head.position);saved.copy(head.quaternion)
       startJaw=api.jaw;startLid=api.lid;startCrest=api.crest;startThroat=api.throat;startBead=api.bead
     }
     age=mode?dt:t;mode=name
   }else {
     age+=dt
     if(!st&&(!strikeTell||oldTime<L-.28))player=strikeTell&&s.t<.28?mix(player,target,sat((L-.28-oldTime)/(t-oldTime))):target
     if(name==='breach'&&oldTime<.56*L)goalX=u>.56?mix(goalX,destination,sat((.56*L-oldTime)/(t-oldTime))):destination
   }
   if(limited){
     for(let i=0;i<=n;i++){before[i].copy(path[i]);lastDir[i].copy(dir[i])}
   }
   prior.mode=name;prior.t=s.t;prior.length=L;prior.phase=s.phase;prior.playerX=s.playerX
   prior.ringX=X;prior.ringY=Y;prior.hurt=s.hurt;prior.toX=s.toX
   lastLength=L;oldTime=t;clock+=dt*f;hit+=dt;spring(dt,wantFan(name))
   if(s.hurt>0&&s.hurt>lastHurt+.0001)hit=0
   lastHurt=s.hurt||0
   const sleep=name==='roam',wake=name==='roar',lock=name==='open',dead=name==='fallen'
   const emergencyLash=rising&&sw
   const slam=st?ramp(u,0,.5)*(1-.18*ramp(u,.57,1)):0
   const lash=sw?ramp(u,.01,.5):0
   const roar=wake?pulse(u,.06,.37,1):0, recoil=pulse(hit,0,.078,.43),sting=recoil-.15*pulse(hit,.24,.43,.61)
   const breath=sin(clock*1.67),sway=sin(clock*2.35+.3)
   const soft=sleep?.32:lock||emergencyLash?0:1-roar
   let dx=soft*(.245*sway+.07*breath)+.62*roar+1.22*sting
   let dy=soft*.225*breath-(sleep?1.12:0)+1.88*roar+.85*sting
   let dz=soft*.10*sin(1.46*clock)-.28*sting
   let yaw=-1.52+.045*soft*sway,pitch=-.12+.05*soft*breath+.55*roar+.33*sting
   let jaw=.112+.04*breath+.67*roar+.28*recoil
   let lid=sleep?.92:wake?.92*(1-ramp(u,.04,.22)):lock?0:.1+.84*pulse(clock%4.77,3.8,3.86,3.97)
   let crest=.34+.64*roar+.1*breath,throat=0
   if(sleep){jaw=.026;crest=.04;pitch-=.112}
   if(name==='guard'){dx*=.29;dy=.082*sin(clock*1.46)-.18;dz-=.27;jaw=shut;pitch=-.12+.014*breath;yaw=-1.52+.012*sway}
   if(lock){pitch=-.076+.002*breath+.33*sting;yaw=-2.178+.002*sway+.15*sting;jaw=.196+.024*breath+.22*recoil}
   lid+=pulse(hit,0,.027,.29)
   turn(yaw,pitch,(lock?.295:.034*sway*soft)+.09*sting)
   if(lock){
     a.copy(e).applyQuaternion(head.quaternion)
     dx+=5.8-a.x-exposed[0];dy+=Y-a.y-exposed[1];dz+=.4-a.z-exposed[2]
   }
   const bore=name==='dive',rise=name==='rise',arc=name==='breach',travel=name==='travel'
   if(arc||travel||bore||rise){
     // Anchor the takeoff at the bank. Shorter leaps turn into depth to
     // preserve the bend radius. Longer ones have a straight crown.
     const reach=arc||follow?goalX-entry:11
     const extra=max(0,abs(reach)-10)
     const straight=extra<2?.25*extra**2:extra-1
     const R=5.5,A=PI*R+straight,span=11+straight
     const back=sqrt(max(0,span*span-reach*reach))
     const jump=(u-.26)/.44
     const advance=u<.26?-10+8.45*ramp(u,0,.16)-1.55*ramp(u,.17,.26):
       u<.70?-3.1+(A+3.1)*(jump+.066*sin(jump*2*PI)):A+(46-A)*((u-.7)/.3)
     const depth=arc?advance:46+31*(1.55*u-.55*u*u),shift=bore?-62*u*u*(2-u):rise?64*(1-u)*(1-u*.57):0
     const goal=arc||follow?goalX:destination
     for(let i=0;i<=n;i++){
       let v=src[i],h=shift+i
       if(arc||follow){
         const l=depth-i,bridge=min(straight,max(0,l-R*PI/2))
         const w=max(0,min(PI,(l-bridge)/R)),k=(R-R*cos(w)+bridge)/span
         v.set(entry+reach*k,4.4+R*sin(w)-.34*sin(w)**2+min(0,l,A-l),-3.6-back*(1-k))
       }else if(travel){
         const l=i-11,travelX=mix(-9,goal+2,ramp(u,.28,.7))
         const angle=max(-1.54,min(1.54,l*.117))
         const plunge=ramp(u,.64,1)
         v.set(mix(travelX-sin(angle)/.117,goal-9,plunge),
           mix(-1.22-(1-cos(angle))/.117-max(0,l-13.16),-12-i,plunge),-3.3)
       }else if(rise&&h>46){
         // Ease the lead-in into a vertical shaft. Keep the buried train
         // under its own entry, far from the canal.
         const l=h-46,w=min(.63,l*.18),d=(cos(.63-w)-cos(.63))/.18
         sample(open,46,v)
         v.x-=.95*d;v.z+=.24*d;v.y-=(sin(.63)-sin(.63-w))/.18+max(0,l-3.5)
       }else if(h>=0)sample(rise?open:guard,h,v)
       else {
         // Continue the neck into a downward arc, then into a straight bore.
         const l=-h,w=min(1.57,-.46+l*.222)
         v.set(7.8-(sin(w)+sin(.46))/.222,5.9+(cos(w)-cos(.46))/.222-max(0,l-9.15),-1.7-.19*min(10,max(0,l-1))*ramp(l,0,4))
       }
     }
     a.subVectors(src[0],src[1]).normalize()
     if(arc||follow){
       const peek=arc?ramp(u,.04,.16)*(1-ramp(u,.235,.325)):0
       const l=depth+1.6
       const lean=max(0,min(PI,(l-min(straight,max(0,l-R*PI/2)))/R))
       turn(mix(Math.atan2(reach,back),Math.atan2(player-entry,1.35),peek),PI/2-lean-1.6*peek,0)
     }
     else if(bore)turn(-PI/2,max(-PI/2,.3+shift*.222),0)
     else {
       // Keep the skull on the same side of the screen through verticals.
       b.set(0,0,1).cross(a)
       if(b.lengthSq()<1e-10)b.set(0,1,0)
       b.normalize()
       c.crossVectors(b,a)
       head.quaternion.setFromRotationMatrix(m.makeBasis(c,b,a))
     }
     if(rise){
       // Lead the tight change at the bottom with the jaw.
       const low=pulse(shift,28,19,5)
       head.quaternion.slerp(q.setFromAxisAngle(axis.set(0,1,0),PI/2),.65*low)
       src[0].y+=.72*low+.36*pulse(u,.55,.72,.92)
     }
     if(rise&&u>.48){
       qLead.copy(head.quaternion)
       // Start while the neck is still at the foot of the arch. A long
       // middle of almost constant angular speed avoids a whip through front.
       const k=sat((u-.505)/.488)
       const pivot=k<.2?3.125*k*k:k>.8?1-3.125*(1-k)**2:1.25*k-.125
       turn(PI/2-3.08*pivot,.57*pulse(u,.5,.735,.99)-.09*ramp(u,.78,.99),0)
       head.quaternion.slerp(qLead,1-ramp(u,.48,.59))
     }
     jaw=arc?shut+.735*pulse(u,.26,.38,.62)+(.12-shut)*ramp(u,.64,.76):.12
     crest=arc?.88:.26
   }else if(attack&&!emergencyLash){
     // Stage in screen space, store the excess length on the far bank.
     const right=sweepTell?ramp(player,-2,2):ramp(player,0,6)
     const fast=1+.07*((s.phase||1)-1)
     const w=rising&&sweepTell?max(0,u-.29):u*fast, recoilBeat=sin(PI*slam)
     const ready=(sw||st||sp)?1:0
     const draw=ready||ramp(w,0,.33)
     const tense=ready||ramp(t,.31*L,min(.72*L,L-.28))
     const lift=ready||draw*(.91+.09*tense)+.035*pulse(w,.25,.34,.48)
     const nape=9-3.8*right
     const angle=Math.atan2(player-nape,3)
     const dip=Math.atan2(-10.35-.5*right,Math.hypot(player-nape,3))
     const down=-.34-.36*cos(angle)**2
     const biteX=player-4.4*sin(angle)*cos(down)
     const biteY=1.05-4.4*sin(down)
     const rush=sp?pulse(u,0,.48,1.3):0
     const up=sp?1-ramp(u,0,.5):1
     const rear=sp?up:ramp(u,.77,.96)
     const aim=st?1:ramp(w,.065,.33)
     const shakeTime=sw?0:ramp(u,.20,.32)*(1-ramp(u,.62,.79))
     const side=sw?1:ramp(u,.62,.87)
     // Ease through the opposing tangents at the crest of the cast.
     const castTime=sw?u+.03*sin(4*PI*u):0
     const swing=.6*ramp(castTime,0,.38)+.26*ramp(castTime,0,.16)+.14*ramp(castTime,.255,.37)
     const wave=sp?0:ramp(u,.17,.33)*(1-ramp(u,.87,1))
     jaw=st?mix(.80,.005,ramp(u,.19,.50)):shut+(.8-shut)*(strikeTell?ramp(t,L-.4,L-.28):sp?pulse(u,.01,.39,1.1):0)
     crest=.34+.65*draw
     throat=wave*(spitTell?1:0)
     if(strikeTell){
       yaw=mix(-1.52,angle,aim)
       pitch=mix(mix(-.12,dip,aim),down,slam)
     }else if(sweepTell){
       yaw=mix(-1.52,-1.52+3.04*right,draw)
       pitch=-.12+.12*draw
     }else{
       yaw=mix(-1.52,-1.52+3.04*right,draw)
       pitch=mix(-.12,1.47+.075*rear,draw*up)-.19*rush
     }
     turn(yaw,pitch,0)
     for(let i=0;i<=n;i++){
       const v=sample(guard,i,src[i]),neck=1-ramp(i,0,13)
       v.z-=.36*ramp(i,37,46)+.27*neck
       v.y-=.18*neck
       v.x-=.15*ramp(i,39,46)
       if(strikeTell){
         const lag=.09*ramp(i,3,36)
         const k=ready||ramp(w,lag,.32+lag)
         const lead=st?mix(slam,ramp(u,0,.63),ramp(i,24,46)):0
         const offset=-11*ramp(i,0,13)
         sample(cobra,i+offset*lead,b)
         b.lerp(sample(reverse,i,c),right)
         b.y+=neck*5.68*(lift-draw)
         v.lerp(b,k)
         if(!st)v.z-=7*right*ramp(i,32,46)*pulse(w,.01,.23,.47)
         if(st){
           sample(bite,i-offset*(1-lead),b)
           b.lerp(sample(hook,i,c),right)
           b.x+=(biteX-mix(-4,5,right))*(1-.65*ramp(i,0,18))
           b.y+=neck*(biteY-mix(1.65,3,right))
           b.z-=neck*(mix(1.1,1.3,right)+1.3*recoilBeat+1.6*cos(angle))
           // Carry a centre-lane bite behind the stone plinth.
           b.z-=2.75*(1-ramp(abs(player+1.8),3,9))
           v.lerp(b,lead)
           // Swing the hinge about the tip, keeping the snout on the
           // screen-space sight line even as the skull levels out.
           v.x+=neck*4.4*sin(angle)*(mix(cos(dip),cos(down),slam)-cos(pitch))
           v.y+=neck*4.4*(mix(sin(dip),sin(down),slam)-sin(pitch))
         }
       }else if(sweepTell){
         const lag=.045*ramp(i,4,25)
         const k=ready||ramp(w,lag,.27+lag)
         sample(whip,i,b)
         b.x+=2.05*ramp(i,27,37)
         b.x+=ramp(i,40,48)*side*(4-16*right)
         b.x+=shakeTime*1.35*ramp(i,38,48)*sin(48*u-i*.31)
         b.z-=neck*right*2
         v.lerp(b,k)
         if(sw){
           sample(lashKey,i,b)
           const end=ramp(i,34,48)
           b.x-=end*.85
           b.y+=end*(-.35+.59*pulse(u,.51,.73,1))
           b.z-=neck*right*2
           sample(cast,i,c)
           c.z-=neck*right*2;c.y+=5.2*ramp(i,36,48)
           v.lerp(c,swing).lerp(b,ramp(castTime,.24,.50))
           v.z-=1.5*pulse(u,.20,.34,.50)
         }
       }else{
         sample(gulp,i,b)
         b.y+=neck*1.12*rear+1.1*pulse(i,2,9,16)*wave
         // Turn the entire shoulder, leaving the low ribs enough height
         // for the wave to start at link ten on either side.
         const shoulder=right*(1-ramp(i,13,32))
         b.x+=.65*shoulder
         b.z-=.66*shoulder
         v.lerp(b,lift*up)
         v.x+=neck*rush*(right*2-1)*1.6
         v.y-=neck*rush*.6
         v.z-=neck*rush*3.1*4*right*(1-right)
         if(sp)v.z-=4.6*ramp(i,33,46)*ramp(u,0,.4)
       }
       // Give the horns room to turn through camera-facing without
       // pushing the snout into the shield or across the waterline.
       v.z-=neck*right*1.4*pulse(w,.025,.165,.31)*(1-ready)
       v.y+=(Y-6.6)*ramp(i,18,29)
     }
   }else if(dead){
     for(let i=0;i<=n;i++){
       // The loop topples away from the road. Retain the hooked far end.
       const v=sample(fallFrom,i,src[i]),unwind=ramp(t,.74,1.72)
       v.z-=max(0,v.y-1.25)*ramp(i,18,26)*1.3+1.3
       v.x-=unwind*9*ramp(i,14,42)
       v.y=1.52-.65*ramp(i,30,46)+.32*pulse(t-i*.011,.44,.55,.72)
       v.x-=.55*ramp(t,0,.55)
       if(i<14)v.z-=1.5*(1-ramp(i,0,14))
     }
     turn(-1.48,.055,-.49);jaw=.04;lid=1;crest=0
   }else{
     const stroke=lock?exposed:sweep
     const w=lock||emergencyLash?1:0
     const off=emergencyLash?8:lock?2:0
     for(let i=0;i<=n;i++){
       const v=src[i],offset=off*ramp(i,0,19)
       sample(guard,i+offset*w,v)
       if(w)v.lerp(sample(stroke,i-offset*(1-w),b),w)
       const neck=1-ramp(i,0,12),loadWave=pulse(hit-i*.018,0,.11,.4),voice=wake?pulse(t-i*.016,.16,.41,.88):0
       if(!lock){
         v.z-=.36*ramp(i,37,46)*(1-w)
         v.x-=.15*ramp(i,39,46)*(1-w)
       }
       v.x+=neck*dx
       v.y+=neck*dy+(Y-6.6)*ramp(i,18,29)
       if(lock){
         v.y+=.105*ramp(i,0,10)-1.11*ramp(i,27,42)-.53*ramp(i,33,46)
         v.z+=.16*ramp(i,32,46)
       }
       v.z+=neck*dz
       const bank=ramp(i,3,14)*(1-ramp(i,37,46))
       v.z+=bank*(.31*sin(clock*1.78-i*.216)+.66*loadWave+.46*voice*sin(24*t-i*.47))
       v.y+=bank*ramp(i,19,29)*(.21*sin(clock*1.84-i*.17)+.46*voice+.42*loadWave)
       if(wake){
         const clear=ramp(i,32,46)*pulse(u,.03,.26,.97)
         v.z-=4.45*clear
         v.y+=.62*clear
         const chest=pulse(i,0,4,11)
         v.x+=chest*.58*pulse(t,.04,.32,.88)
         v.y+=chest*.63*pulse(t,.12,.43,.98)
       }
       if(emergencyLash){
         const end=ramp(i,34,48)
         // Without a windup the fan must pass behind the grounded coil.
         v.z-=9*ramp(i,15,45)
         v.y+=end*(5.8*(1-lash)-.85*lash+.59*pulse(u,.51,.73,1))
         v.x+=end*(1.1-2.9*lash)
       }
     }
   }

   for(let i=0;i<n;i++)dir[i].subVectors(src[i+1],src[i]).normalize()
   src[0].x+=X
   if(blend&&age<blend){
     const g=rising?age/blend:ease(age/blend),face=dead&&!rising?ramp(age,.06,.52):g
     src[0].lerp(base,1-face);
     if(afterStrike)src[0].z-=1.48*pulse(g,0,.36,1)
     head.quaternion.slerp(saved,1-face)
     jaw=mix(startJaw,jaw,face);lid=mix(startLid,lid,face);crest=mix(startCrest,crest,face);throat=mix(startThroat,throat,face)
     // Route the bend round the outside of the returning ribs. A deep
     // vertical shaft has enough room to fold directly towards the socket.
     const shaft=lock&&(fromBelow||base.y<=0)
     for(let i=0;i<n;i++){
       const v=dir[i],prev=old[i],k=dead&&!rising?ramp(age,.016*i,.53+i*.019):g
       const bow=ramp(-prev.dot(v),.32,.96)
       v.lerp(prev,1-k)
       let bend=.82*bow
       if(afterSweep&&!rising)bend+=.55*ramp(i,33,45)
       if(rising){
         const arch=pulse(i,12,23,34)
         if(dead)bend=buried?.48:bend
         else if(sw)bend=.42
         else bend=shaft?.25-.26*arch:.28-.64*arch
       }
       v.z-=sin(PI*k)*bend
       v.normalize()
     }
   }
   // Relax neighbouring tangents on both sides of the bend. Project toward
   // the bed before the last length pass, sharing a landing over several ribs.
   const dry=!(travel||bore||arc||rise)
   const weight=blend?ease(age/blend):1
   twist=mix(startTwist,(arc||travel||follow)?0:PI,weight)
   const emerging=rising?weight**5:1
   // Raise the supporting ribs early, so the floor constraint cannot
   // push the locked snout upwards at impact.
   const bed=1.212+(st?.29*slam+1.24*sin(PI*slam):0)
   for(let pass=0;pass<12;pass++){
     if(pass<11&&((attack&&!rising)||dead||weight<1)&&weight>0)separate()

     let y=src[0].y,z=src[0].z
     for(let i=0;i<n;i++){
       const v=dir[i]
       if(i){
         const l=dir[i-1],dot=l.dot(v)
         if(dot<.9705){
           const f=.5-.1210/sqrt(2-2*dot)
           a.copy(v).sub(l).multiplyScalar(f)
           v.sub(a).normalize();l.add(a).normalize()
         }
       }
       const gap=y-(bed-.68*ramp(i,23,46))
       const low=-sqrt(.34*max(0,gap))
       const high=sqrt(.32*max(0,.64-z))
       if((dry&&v.y<low)||v.z>high){
         const targetY=dry?mix(v.y,max(low,v.y),emerging*weight):v.y,targetZ=mix(v.z,min(high,v.z),weight)
         v.set(v.x,targetY,targetZ).normalize()
       }
       y+=v.y;z+=v.z
     }
   }
   for(let protect=0;protect<9;protect++){
     path[0].copy(src[0])
     // Project onto the unit tangent cone. Keep the end faces exactly coincident.
     for(let i=0;i<n;i++){
       const v=dir[i],last=dir[i-1]
       if(v.lengthSq()<.5)v.set(-1,0,0)
       if(i&&v.dot(last)<.9705){
         v.addScaledVector(last,-v.dot(last)).normalize().multiplyScalar(.241).addScaledVector(last,.97052).normalize()
       }
       path[i+1].copy(path[i]).addScaledVector(v,spacing)
     }
     if((weight>=1&&!dead&&(!attack||rising))||weight===0||protect===8||!separate())break
   }
   let lift=0,behind=0
   for(let i=0;i<n;i++){
     const v=path[i+1]
     if(dry&&(!rising||weight===1))lift=max(lift,1.225-.68*ramp(i,23,46)-v.y)
     behind=max(behind,v.z-.68)
   }
   if(travel){
     let top=-Infinity
     for(let i=0;i<=n;i++)top=max(top,path[i].y)
     lift=min(0,-1.23-top)*weight
   }
   for(let i=0;i<=n;i++){path[i].y+=lift*emerging;path[i].z-=behind}
   if(limited)limitSpeed(dt)
   for(let i=0;i<n;i++){
     const j=bones[i],v=dir[i]
     j.position.lerpVectors(path[i],path[i+1],.5)
     a.copy(v).negate()
     b.set(0,0,1).cross(a)
     if(b.lengthSq()<1e-10)b.set(0,1,0)
     b.normalize()
     c.crossVectors(a,b)
     j.quaternion.setFromRotationMatrix(m.makeBasis(c.negate(),b,a))
     j.quaternion.multiply(q.setFromAxisAngle(axis.set(0,0,1),twist*ramp(i,17,29)))
     const shock=pulse(hit-.016*i,0,.09,.38)
     let r=.88+.12*ramp(i,0,5)-.59*ramp(i,23,46)+.045*shock*(1-ramp(i,4,10))
     if(name==='spitWarn'){
       const center=10-11*ramp(u,.25,.89)
       r=min(r*(1+.40*throat*pulse(i,center-2.2,center,center+2.2)),max(r,(j.position.y-.015)/1.2))
     }
     j.scale.set(r,r,spacing)
   }
   head.position.copy(path[0]);tail.position.copy(path[n]);tail.quaternion.copy(bones[n-1].quaternion)
   // A small final articulation at the brass collar keeps the fan on the iris.
   if(name==='guard'&&(!blend||age>blend*.55)){
     const aim=a.copy(e).applyQuaternion(head.quaternion).add(head.position)
     aim.set(aim.x-.185,mix(Y,aim.y,.41),.24)
     aim.sub(tail.position).normalize()
     b.copy(dir[n-1])
     q.setFromUnitVectors(b,aim)
     if(blend&&age<blend)q.slerp(savedIdentity,1-ramp(age/blend,.55,1))
     tail.quaternion.premultiply(q)
   }
   if(blend&&age<blend){
     const k=ease(age/blend)
     tail.quaternion.slerp(oldTail,1-ramp(k,0,.35))
   }
   if(dry&&emerging===1){
     b.set(0,0,-1).applyQuaternion(tail.quaternion)
     const bounce=lock?.38*pulse(t,.34,.425,.56)+.07*pulse(t,.56,.605,.68):0
     // Contact on the outer brass lip, 1.998 along the tilted shaft.
     const h=tail.position.y-bounce-.012,D=1.998**2+.878**2
     const slope=lock&&h>1&&h<2.15?(.878*sqrt(D-h*h)-1.998*h)/D:(.895+bounce-tail.position.y)/1.85
     if(b.y<slope&&slope<1){
       a.set(b.x,0,b.z).normalize().multiplyScalar(sqrt(1-slope*slope))
       a.y=slope
       tail.quaternion.premultiply(q.setFromUnitVectors(b,a))
     }
   }
   api.jaw=min(.85,jaw);api.lid=sat(lid);api.crest=sat(.71*crest+.29*furl);api.throat=sat(throat)
   const bead=dead||lock||name==='spitWarn'||name==='strikeWarn'&&s.t<=.28||name==='sweepWarn'&&u>.82?0:sat(.18+(sweepTell?.82:0)+roar*.6)*sin(clock*39+flutter*3)
   api.bead=weight<1?mix(startBead,bead,weight):bead
   return api
 }
 let lastLength=0
 return api
}
