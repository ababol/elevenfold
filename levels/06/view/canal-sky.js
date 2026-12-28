// The scroll carries cloud coverage and light. The peak moves independently
// of the wind, with the same parallax in the sky and its reflection.
import * as T from 'three';

// Twice the scroll resolution, just for the summit and its foothills.
// RGBA8 including mipmaps takes 1.33 MB. Bake the folds once, then let
// the moving sun pick out the east or west side in the shader.
function fuji() {
  const width=1152, height=216, data=new Uint8ClampedArray(width*height*4);
  const {sin,cos,abs,max}=Math;
  const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  for(let i=0;i<width;i++){
    const x=(i+.5)*.5-288;
    const run=max(0,abs(x)-10);
    const rim=.49*run-.00069*run*run;
    const top=152+rim+.43*sin(x*.32)+.24*sin(x*.73)+.35*sin(x*.13);
    for(let j=0;j<height;j++){
      const y=144+(j+.5)*.5;
      if(y<top-4) continue; // pad the filtered edge with the same paint
      const k=4*((height-1-j)*width+i);
      const h=max(0,y-152);
      // The ravines fan out from the crater and bend on the lower slopes.
      const u=(x+.036*h+.56*sin(h*.135))/(11+h*(1.93+.009*h));
      const a=24*u+.42*sin(11*u+h*.08)+.19*sin(33*u-h*.12);
      const fold=.55*cos(a)+.31*sin(2.4*a+.1*h)+.14*cos(4.7*a);
      const ridge=sin(a)+.36*sin(2.4*a+.1*h);
      // Narrow tongues of snow collect in alternating troughs. Separate
      // their tips before fading them into the blue of the rock.
      const flute=.5+.5*cos(31*u+sin(7*u)+.31*sin(.32*h+12*u)+.025*h);
      const reach=18+7*u*u+3*sin(9*u)+2*cos(16*u);
      const snowline=reach+(11+3*cos(19*u))*flute*flute+1.6*fold;
      const snow=1-smooth(snowline-3.1,snowline+3.1,h);
      const facing=.69*(2*smooth(-.15,.18,u)-1)+.27*ridge+.09*cos(81*u+.12*h);
      data[k]=255*smooth(-.52,.52,y-top)*(1-smooth(213,246,y))*(1-smooth(230,286,abs(x)));
      data[k+1]=255*snow;
      data[k+2]=128+125*facing;
      data[k+3]=128+123*fold;
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),width,height);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const mountain = `
  uniform sampler2D summit;
  vec4 fuji(vec2 p){
    vec2 uv=vec2(.5+p.x/1.5+cameraPosition.x*.00048,p.y/.28125);
    return texture2D(summit,(uv*vec2(2048.,384.)-vec2(848.,132.))/vec2(576.,108.));
  }`;

function scroll() {
  const page = document.createElement('canvas');
  page.width = 2048;
  page.height = 384;
  const g = page.getContext('2d', {willReadFrequently: true});
  g.fillStyle = '#000';
  g.fillRect(0, 0, page.width, page.height);
  // Paint from the back forward. Each curl turns from a warm sunward
  // edge into the blue undersurface, with tapered strokes following it.
  function billow(x, y, scale, flip, curl) {
    g.save();
    g.translate(x, y);
    g.scale(flip * scale, scale*(.92+.108*Math.cos(x*.17)));
    // Let the heads of successive clouds lean into the breeze.
    g.transform(1, .045*Math.cos(x*.17), .22*Math.sin(y), 1, 0, 0);
    const paint = (path, ink) => {
      g.fillStyle = ink;
      g.fill(new Path2D(path));
    };
    const light = g.createRadialGradient(-18,10,8, -14,5,96);
    light.addColorStop(0, '#ff290014');
    light.addColorStop(.25, '#ff4500a6');
    const foothill=x>900 && x<1320;
    light.addColorStop(.63, foothill ? '#ff7300' : '#ff8b00');
    light.addColorStop(.84, foothill ? '#ffb600' : '#ffe600');
    light.addColorStop(.97, '#ffff00');
    light.addColorStop(1, '#ffda00');
    paint(`M-131 6 Q-103 1 -86 -28 Q-71 -52 -55 -50 Q-51 -56 -44 -57
      C-8 -98 70 -79 69 -34 C68 -9 54 -4 37 2 Q59 -9 57 -25 Q42 0 -18 -4 Q-14 -7 -12 -12 Q-35 3 -90 10 Q-60 2 -51 -14 Q-98 9 -131 6`, light);
    paint('M-108 -12 Q-70 -55 -46 -45 Q-22 -62 -7 -50 Q-34 -57 -52 -32 Q-54 -38 -48 -42 Q-77 -37 -108 -12', '#fff80066');
    paint('M-72 -33 Q-36 -61 -13 -38 Q-30 -54 -72 -33 M-32 -58 Q-15 -74 11 -72 Q-9 -71 -32 -58', '#fff800bb');
    paint('M-98 -1 C-64 -15 -63 -37 -35 -32 Q-57 -32 -67 -12 Q-61 -17 -49 -18 Q-77 -2 -98 -1', '#ffed0055');
    paint('M-80 -34 Q-43 -72 -17 -49 Q-44 -58 -80 -34 M-52 -40 Q-20 -66 -3 -48 Q-22 -56 -52 -40', '#ffff0060');
    paint('M-47 -53 C-24 -89 36 -82 56 -58 Q12 -85 -14 -64 Q-6 -71 15 -72 Q-22 -68 -47 -53', '#ffff0090');
    paint('M-121 2 Q-88 -10 -73 -31 Q-85 -10 -121 2 M-91 -5 Q-59 -43 -31 -37 Q-59 -37 -91 -5', '#ffff0060');
    paint('M-42 -52 C-7 -91 52 -74 61 -49 Q29 -79 -16 -58 Q-1 -70 19 -71 Q-18 -70 -42 -52', '#ffff00a8');
    paint('M-102 -14 C-82 -39 -57 -52 -32 -51 Q-73 -43 -102 -14 M-60 -29 Q-38 -53 -26 -45 Q-41 -45 -60 -29', '#ffff0096');
    // Twisting undercurrents break up the lower bank.
    paint('M-108 4 Q-68 -11 -50 -9 Q-85 0 -108 4 M-68 1 Q-53 -1 -43 -12 Q-47 -4 -68 1 M-34 -12 Q-20 -17 -20 -27 Q-13 -21 -34 -12', '#ffed00a0');
    if (!curl) {
      paint('M-63 -15 C-27 -70 40 -68 61 -37 Q30 -60 -3 -42 Q10 -51 24 -51 Q-24 -50 -63 -15 M-26 -21 Q-4 -46 23 -39 Q-1 -39 -26 -21', '#ffff0094');
      paint('M-10 -10 Q25 -55 65 -24 Q34 -40 -10 -10', '#ff320052');
    }
    if (curl) {
      // A cool pocket under the rolled lip.
      const pocket = g.createRadialGradient(36,-31,1,29,-25,40);
      pocket.addColorStop(0,'#ff2600');
      pocket.addColorStop(.52,'#ff5a00dc');
      pocket.addColorStop(1,'#ff880000');
      g.fillStyle=pocket;
      g.beginPath();
      g.ellipse(26,-25,40,32,0,0,Math.PI*2);
      g.fill();
      const wind = g.createLinearGradient(22, -69, 34, -12);
      wind.addColorStop(0, '#ffff00');
      wind.addColorStop(.52, '#ffef00');
      wind.addColorStop(1, '#ff6800');
      paint(`M-37 -4 C-11 -7 -1 -26 -7 -39 C-22 -77 69 -83 68 -38
        C67 -9 18 -5 14 -33 C11 -53 46 -58 48 -37 C49 -28 32 -25 31 -36
        C34 -30 42 -35 39 -39 C32 -47 19 -38 25 -30 C36 -17 59 -30 53 -44
        C47 -60 3 -56 6 -37 Q13 -7 -37 -4`, wind);
      paint('M-10 -52 C-1 -76 59 -76 66 -42 C58 -67 18 -66 -2 -51 Q8 -60 21 -62 Q-2 -60 -10 -52 M17 -40 C23 -55 46 -51 47 -38 Q36 -55 17 -40', '#ffff00ab');
      paint('M-55 0 Q-6 -17 -16 -37 Q1 -15 -55 0 M-46 6 Q11 -8 12 -23 Q12 0 -46 6', '#ffff0066');
    }
    g.restore();
  }
  // Coordinates wrap with the wind, leaving an open bay for the peak.
  const banks = [
    [45,226,.63,1], [100,207,.61,1], [171,179,.80,-1], [219,186,1.02,1,1],
    [110,218,.90,1], [223,226,.71,-1], [315,211,.63,1,1], [420,217,.56,1],
    [501,222,.55,-1], [568,227,.70,1,1], [712,224,.54,1],
    [732,227,.52,-1], [817,210,.69,-1,1], [922,226,.56,1], [997,235,.41,1,1],
    [1258,218,.63,1], [1375,216,.7,1,1], [1476,201,.86,-1,1],
    [1600,208,.72,1], [1694,190,1.00,1,1], [1879,195,.84,-1],
    [1699,228,.87,-1], [1848,223,.46,1], [1940,217,.73,1,1]
  ];
  for (const shift of [-2048,0,2048]) for (const [x,y,size,flip,curl] of banks) {
    if (x + shift > -200 && x + shift < 2248) billow(x + shift, y, size, flip, curl);
  }
  // Small, overlapping rolls also drift past the openings in the arcade.
  for (let i=0;i<38;i++) {
    const x=i*2048/38, size=.19+.245*(.5+.5*Math.sin(i*37));
    for (const shift of [-2048,0,2048]) if(x+shift>-100 && x+shift<2148) {
      billow(x+shift,235+8*Math.cos(i*2),size,i%3 ? 1 : -1,i%4===0);
      billow(x+shift,302+13*Math.sin(i),size*1.66,i%2 ? 1 : -1,i%5===1);
    }
  }
  // The nearer bank hides the ends of the slopes. Group the domes
  // asymmetrically, keeping a low saddle in front of the summit.
  function roll(x,y,w,h,flip,curl) {
    g.save();
    g.translate(x,y);
    g.scale(w*flip,h);
    const body = new Path2D(`M-1 0 C-.73 -.1 -.61 -.56 -.38 -.59
      C-.19 -1.08 .37 -1.17 .55 -.65 Q.79 -.57 1 0 Q.24 .36 -1 0Z`);
    const shade=g.createLinearGradient(-.12,-1,.16,0);
    shade.addColorStop(0,'#ffff00');
    shade.addColorStop(.24,'#ffd700');
    shade.addColorStop(.62,'#ff6e00');
    shade.addColorStop(1,'#ff3000');
    g.fillStyle=shade;
    g.fill(body);
    g.clip(body);
    g.fillStyle='#ff470064';
    g.fill(new Path2D('M-.73 0 Q-.17 -.27 -.24 -.77 Q-.08 -.62 -.18 -.36 Q.37 -.77 .69 -.47 L1 0Z'));
    g.fillStyle='#fffe0080';
    g.fill(new Path2D('M-.94 0 Q-.56 -.76 -.22 -.5 Q-.52 -.54 -.6 -.2 Q-.63 -.36 -.94 0 M-.29 -.67 Q.05 -1.22 .49 -.77 Q.08 -1.08 -.29 -.67'));
    g.restore();
    if(curl) billow(x+w*.28*flip,y-h*.07,h*.0115,flip,true);
  }
  roll(927,218,59,38,1,true);
  roll(964,224,40,25,-1,false);
  roll(1001,226,52,22,1,false);
  roll(1085,229,33,12,-1,false);
  roll(1112,229,34,17,1,false);
  roll(1139,230,31,11,-1,false);
  roll(1264,222,68,43,1,true);
  roll(1225,225,47,24,1,false);
  roll(1194,228,35,15,-1,false);
  const clouds = g.getImageData(0,0,page.width,page.height);
  // A light grain in the paint keeps large gradients from banding.
  let grain=97;
  for (let i=2; i<clouds.data.length; i+=4) {
    if (clouds.data[i-2]) {
      grain = (Math.imul(grain,1664525)+1013904223)>>>0;
      clouds.data[i-1]+=(grain>>>28)-7;
    }
  }
  g.putImageData(clouds,0,0);
  const map = new T.CanvasTexture(page);
  map.wrapS = T.RepeatWrapping;
  return map;
}

export function paintDay(material, painted, canal, day, hour) {
  material.name = 'Canal sky';
  canal.name = 'Canal mirror';
  material.uniforms.canalDay = painted;
  material.uniforms.uCanalHour = canal.uniforms.uCanalHour = hour;
  material.uniforms.scrollMap = {value: scroll()};
  material.uniforms.summit = canal.uniforms.summit = {value: fuji()};
  canal.uniforms.scrollMap = material.uniforms.scrollMap;
  canal.uniforms.skyTime = material.uniforms.t;
  canal.uniforms.uTownDay = day;
  canal.uniforms.uPrintSun = material.uniforms.daySun;
  sharpenCanal(canal);
  // Skip the shared cloud noise in full daylight.
  // Replace only the distant wash under the stars, before the moon and
  // its halo are drawn. Keep the environment probe on its original path.
  material.fragmentShader = 'uniform vec3 uCanalHour;\n' + material.fragmentShader
    .replace('pow(lunar,55.)+.9*pow(lunar,290.)',
      'mix(pow(lunar,55.)+.9*pow(lunar,290.),.16*pow(lunar,705.),uCanalHour.y)')
    .replace('step(mix(.9955,.989,uFine),r)', 'step(mix(.9955,.989,uFine)-.005*uCanalHour.y,r)')
    .replace('if(detail>.5&&night>.01)', `
      // The last light persists in the cirrus after the painted clouds disappear.
      if(detail>.5 && uCanalHour.x>0.){
        vec3 gloaming=mix(vec3(1.02,.37,.354),vec3(.21,.223,.702),smoothstep(.093,.202,y));
        c=mix(c,gloaming+vec3(.56,.126,.024)*k,.87*uCanalHour.x);
      }
      if(detail>.5&&night>.01)`)
    .replace('vec3 g=q*150.;', `
      float coast=1.-smoothstep(.043,.192,y);
      vec3 deep=mix(vec3(.0,.019,.149),vec3(.006,.161,.66),coast*coast);
      vec3 lastLight=mix(vec3(.002,.064,.257),vec3(.94,.274,.32),coast*coast);
      vec3 sea=mix(lastLight,deep,smoothstep(.43,.88,night));
      c=mix(c,sea+vec3(.013,.083,.24)*pow(s,1100.),uCanalHour.y);
      vec3 g=q*150.;`)
    // The white disc and its coverage must vanish together at sundown.
    .replace('sunFace=face;', 'sunFace=face*(1.-uCanalHour.x-uCanalHour.y);')
    .replace('c=sky;', 'c=mix(sky,c,uCanalHour.x+uCanalHour.y);')
    .replace('pow(s,600.)*.5','pow(s,600.+1400.*uCanalHour.y)*.5')
    .replace('void main(){', `
    ${mountain}
    uniform sampler2D scrollMap;
    uniform float canalDay;
    vec3 festival(vec2 p){
      vec2 uv=vec2(.5+p.x/1.5,p.y/.28125);
      vec2 cloud=texture2D(scrollMap,uv-vec2(.0013*t,0.)).rg;
      vec4 hill=fuji(p);
      vec3 blue=mix(vec3(.075,.388,.958),vec3(.001,.117,.476),smoothstep(.062,.268,p.y));
      float sunset=uCanalHour.x;
      vec3 amber=mix(vec3(1.12,.339,.267),vec3(.296,.21,.69),smoothstep(.081,.225,p.y));
      blue=mix(blue,amber,sunset);
      vec2 v=(p-daySun.xy)/.048;
      float r=length(v);
      float halo=1.-smoothstep(.74,1.69,r);
      blue+=vec3(.78,.087,.118)*halo*halo;
      blue+=vec3(.41,.058,.018)*sunset/(1.+r*r*.55);
      vec3 vermilion=mix(vec3(1.81,.12,.038),vec3(.89,.021,.036),smoothstep(-1.,.51,v.y));
      vermilion+=vec3(.65,.23,.041)*smoothstep(.74,1.06,r)*(.52+.28*v.y);
      vec3 c=mix(blue,vermilion,1.-smoothstep(.92,1.066,r));
      vec3 paper=mix(vec3(.099,.261,.569),vec3(1.56,1.21,.955),cloud.g*cloud.g);
      // Rose undersides and a last narrow line of honey on the crests.
      paper=mix(paper,mix(vec3(.59,.185,.366),vec3(1.45,.64,.34),cloud.g*cloud.g),sunset);
      float high=smoothstep(.103,.171,p.y);
      float side=smoothstep(-.2,.2,daySun.x-p.x)*2.-1.;
      float lit=clamp(.53+side*(hill.b-.5)+.22*(hill.a-.5),0.,1.);
      vec3 slope=mix(vec3(.19,.364,.77),vec3(.043,.165,.49),high);
      slope+=vec3(.031,.055,.116)*(lit-.5)+vec3(.025,.038,.057)*(hill.a-.5);
      vec3 snow=mix(vec3(.133,.335,.713),vec3(1.22,1.048,.928),lit*lit);
      vec3 peak=mix(slope,snow,hill.g);
      peak+=vec3(.024,.031,.044)*high*(hill.a-.5);
      vec3 violet=mix(vec3(.479,.265,.524),vec3(.163,.129,.403),high);
      vec3 rose=mix(vec3(.472,.28,.59),vec3(1.08,.617,.683),lit);
      peak=mix(peak,mix(violet,rose,hill.g),sunset);
      c=mix(c,peak,hill.r);
      paper+=vec3(.078,.012,.026)*cloud.g*(1.-cloud.g)*3.+vec3(.29,.015,.006)*halo;
      float veil=smoothstep(-.58,-.06,v.y)*(1.-smoothstep(.93,1.12,r));
      return mix(c,paper,cloud.r*(1.-.5*sunset)*(1.-veil*(1.-hill.r)));
    }
    void main(){`).replace('vec3 c=skyAt(q,1.-flat_);', `
      float festivalDay=canalDay*(1.-flat_);
      vec3 painted=vec3(0.);
      if(festivalDay>0.){
        painted=festival(q.xy/max(.01,-q.z));
        if(festivalDay>=1.){gl_FragColor=vec4(painted,0.);return;}
      }
      vec3 c=skyAt(q,1.-flat_);`).replace('gl_FragColor=vec4(c,', 'gl_FragColor=vec4(mix(c,painted,festivalDay),');
}

// Keep the existing oblique mirror, including the low quality fallback.
// Tighten its footprint in daylight, then catch the sky in the wave faces.
function sharpenCanal(canal) {
  canal.fragmentShader = `${mountain}
    uniform sampler2D scrollMap;
    uniform float skyTime,uTownDay;
    uniform vec3 uPrintSun,uCanalHour;
    ` + canal.fragmentShader
    .replace('vec3 mirrored=.56*texture2D(reflection,uv).rgb+.22*(texture2D(reflection,uv-blur).rgb+texture2D(reflection,uv+blur).rgb);', `
      vec3 mirrored=texture2D(reflection,uv).rgb;
      float clearWater=uTownDay+dot(uCanalHour,vec3(.78,.84,.83));
      if(clearWater<1.){
        vec3 soft=.56*mirrored+.22*(texture2D(reflection,uv-blur).rgb+texture2D(reflection,uv+blur).rgb);
        mirrored=mix(soft,mirrored,clearWater);
      }`)
    .replace('(.63+.65*nearBank)','(.63+.65*nearBank)*(1.-.45*uTownDay-dot(uCanalHour,vec3(.25,.32,.32)))')
    .replace('style.x*fresnel*(1.-.32*nearBank)','mix(style.x*fresnel*(1.-.32*nearBank),.727+.13*fresnel,uTownDay+dot(uCanalHour,vec3(.38,.47,.47)))')
    .replace('gl_FragColor=vec4(colour,1.);', `
      if(uTownDay>0.){
        vec2 ray=vec2(-eye.x,eye.y)/max(.1,eye.z);
        vec2 plane=ray+vec2(.016,.008)*slope-vec2(0.,.157);
        vec2 uv=vec2(.5+plane.x/1.5-.0013*skyTime,(plane.y-.026)/.28125);
        vec2 cloud=texture2D(scrollMap,uv).rg;
        float shade=1.-smoothstep(.035,.22,colour.r);
        vec3 gloss=colour*vec3(1.12-.46*shade,1.028,.931);
        gloss+=shade*vec3(.001,.033,.049);
        float sky=shade*smoothstep(.277,.364,ray.y);
        gloss+=sky*mix(vec3(.002,.042,.076),vec3(.355,.235,.133),cloud.r*cloud.g*cloud.g);
        // Foreshortened disc and a few thin flecks of reflected light.
        vec2 delta=(plane-uPrintSun.xy)*vec2(1.,1.15);
        float r=length(delta);
        float face=1.-smoothstep(.031,.039,r);
        float streak=(1.-smoothstep(.006,.045,abs(delta.x+.066*slope.x)))*smoothstep(.19,.39,wave);
        vec3 red=vec3(.71,.059,.028)+vec3(.26,.073,.02)*wave;
        // The extra glint follows the same occlusion as the disc above.
        float openSky=1.-fuji(plane).r;
        gloss=mix(gloss,red,face*.84*openSky);
        gloss+=vec3(.125,.013,.008)*openSky/(1.+650.*r*r);
        gloss+=vec3(.36,.086,.024)*openSky*streak*smoothstep(.244,.319,ray.y);
        colour=mix(colour,gloss,uTownDay);
      }
      // Blue and plum in the troughs. Keep the reflected lamp cores warm.
      float dim=1.-smoothstep(.085,.42,colour.r);
      colour+=max(colour-.073,0.)*(uCanalHour.y*.55+uCanalHour.z*.37+uCanalHour.x*.28);
      colour*=1.+dim*(uCanalHour.y*vec3(-.24,-.095,.27)
                      +uCanalHour.z*vec3(-.21,-.012,.56));
      colour+=dim*(vec3(.0,.004,.014)*uCanalHour.y+vec3(.003,.018,.072)*uCanalHour.x);
      gl_FragColor=vec4(colour,1.);`);
}
