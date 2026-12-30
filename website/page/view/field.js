import * as T from 'three';
import { shared, PHONE } from './mat.js';
import { bladeSheet, bunch } from './blades.js';
import { rnd } from './kit.js';
export const today = new URLSearchParams(location.search).get('field') === 'today';
export const crossing = [[36, 54], [62, 85], [140, 163], [188, 206]];
const campGap = [crossing[0][1], crossing[1][0]];
const banks = [[crossing[0][0], crossing[1][1]], ...crossing.slice(2)];
function distanceInside(x, list) {
    let d = -Infinity;
    for (const [a, b] of list)
        d = Math.max(d, Math.min(x - a, b - x));
    return d;
}
export const margin = x => distanceInside(x, crossing), cover = x => distanceInside(x, banks);
const insideGL = (list, p = 'q.x') => list.map(([a, b]) => 'min(' + p + '-' + a.toFixed(2) + ',' + b.toFixed(2) + '-' + p + ')').reduce((l, r) => 'max(' + l + ',' + r + ')');
const boundary = insideGL(crossing);
let ears, litter, woods;
export async function loadField() {
    if (today)
        return;
    const picture = async (f) => {
        const r = await fetch(f);
        if (!r.ok)
            throw Error(`${f}: ${r.status}`);
        const t = new T.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
        t.flipY = false;
        t.needsUpdate = true;
        return t;
    };
    [ears, litter, woods] = await Promise.all(['ears', 'straw', 'woods'].map(n => picture('plain/' + n + '.webp')));
    litter.wrapS = litter.wrapT = T.RepeatWrapping;
}
const storm = { value: 0 }, lift = { value: 0 };
const trackWidth = PHONE ? 40 : 64, cells = PHONE ? 3 : 4;
const vary = 'varying float stemShade_; varying vec3 tip, foot; varying vec4 culm_; varying vec2 sheaf_; varying vec4 sunlight_; varying vec2 bounce_; varying vec2 grain; varying float height_, bias_, rootMat, mist_, blueFloor_, facets_;';
const wind = `
float windPhase(vec2 q){
  // A crest travels about five metres a second. A smaller recoil follows.
  return q.x*.295+q.y*.165-uTime*1.276+1.3*sin(q.y*.252+q.x*.065-uTime*.23);
}
float breeze(vec2 q){
  float a=windPhase(q);
  float surge=smoothstep(-.32,1.,sin(a));
  float wake=smoothstep(.03,1.,sin(a+1.95));
  return (surge*(.84+.13*sin(q.x*.13+q.y*.17))-.48*wake)*uWind*2.22;
}
`;
function crop(scene, atlas, common) {
    const centre = 'spot.w>1.?spot.x+uStageX:spot.w<0.&&spot.w>=-1.?spot.x:floor((uCam-spot.x)/span+.5)*span+spot.x';
    const base = `
    uniform float uTime,uWind,uCam,uTownL,uTownR,uStageX;
    ${common}
    float spanAt(float z){return z < -28.?240.:z < -12.?144.:84.;}
    vec2 root(){float span=spanAt(spot.y);return vec2(${centre},spot.y);}
    float floorAt(float z){return z>1.95?-.32:-.057-1.5*smoothstep(30.,90.,-z);}
  `;
    const sheet = bladeSheet({ scene, uniforms: shared, faces: [0, .9, .42],
        lit: new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: .35 }),
        head: base, body: `vec2 q=root(); hue=vec3(1.);held=1.;at=vec3(q.x,floorAt(q.y)+.72*spot.z,q.y);` });
    const material = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, alphaToCoverage: !PHONE, userData: { blades: true } });
    material.customProgramCacheKey = () => 'ears';
    function compile(s, fixed) {
        Object.assign(s.uniforms, shared, sheet.uniforms, atlas);
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float harvest, feast, advance, gust, sunrise; uniform vec4 gait,burst,impactShade; uniform float recovery,redMoon, contactShade; uniform vec2 airLine; attribute vec4 spot; attribute vec2 card;
      uniform sampler2D tracks,clearings; uniform float storm; uniform vec3 uPlayer; uniform float trackCentre; uniform vec3 uSunCol,uSunDir; uniform float uNight;
      ${vary} ${sheet.vertex} ${base} ${wind}`)
            .replace('#include <begin_vertex>', `
      vec2 q=root();
      float z=q.y, k=fract(spot.w), y=position.y;
      // Reject whole clumps before fetching their light and footprints, also in the portal view.
      vec4 eye=modelViewMatrix*vec4(q.x,0.,z,1.);
      // Each phone backdrop strip has its own off-centre projection.
      float scale=projectionMatrix[0][0], offset=projectionMatrix[2][0];
      if(isPerspectiveMatrix(projectionMatrix) &&
          abs(eye.x*scale+eye.z*offset)>4.*scale+3.*(1.+abs(offset))-eye.z){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      // Compensate for the shared depth veil on the grain alone, including
      // phone backdrop strips. Use eye depth so this follows the turning field.
      mist_=airLine.y*smoothstep(4.2,7.5,-eye.z-airLine.x);
      // The leading tips of a cached row can project ahead of the
      // phone backdrop. They have not yet passed through the depth veil.
      ${PHONE ? 'mist_*=1.-.81*step(12.,-z)*(1.-smoothstep(12.4,13.1,-z));' : ''}
      float far_=smoothstep(5.,33.,-z);
      float edge=mownAt(q.x+.52*sin(z*2.)+.5-k)*smoothstep(10.,17.,-z)*(1.-smoothstep(17.,20.,-z))*step(z,-1.96);
      float cut=step(.24+.54*k,edge);
      // Cut from the town towards the new wall. Stagger the last 1.5 m
      // by root, keeping the entire inside of the road clear.
      float reaped=spot.w<1.&&q.x>=uTownL?1.-smoothstep(0.,.85,q.x-harvest-.65*k):0.;
      // Reap a second small patch around the musicians and their fire.
      if(feast>0. && z>-1.96 && spot.w<1.){
        float reach=length(vec2(q.x-64.,1.45*z));
        reaped=max(reaped,1.-smoothstep(0.,.85,reach-11.*feast+.65*k));
      }
      // Tread down a lane as the guard advances. Keep the uncut
      // foreground banks, bending only the ears that hide the boots.
      if(advance>0. && z>-1.96){
        float lead=1.-smoothstep(3.9,5.6,q.x-uPlayer.x);
        float lane=smoothstep(42.,44.,q.x)*lead;
        float nearRoad=1.-smoothstep(1.95,3.8,z);
        reaped=max(reaped,advance*lane*nearRoad);
      }
      float town=reaped*step(-13.,z)*step(z,-1.96);
      if(town>=1.){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float h=spot.z*(.78+.36*vn(q*.68)+.072*sin(q.x*1.75+z));
      // Include the few centimetres buried below the soil in the drill height.
      h=mix(h,.154+.032*k,cut);
      float tile=mix(card.y,8.+mod(card.y,2.),cut);
      float shortRow=tile==8.||tile==9.?1.:0.;
      grain=(vec2(mod(tile,4.),2.-floor(tile*.25))+vec2(.5+position.x*sign(k-.5),y*mix(1.,.15,shortRow))*.96+.02)*vec2(.25,1./3.);
      // A dense stem bed at the planks, absent on the irregular overhanging lip.
      rootMat=((tile>=2.&&tile<4.)||tile>=10.)&&z< -1.96?
        (1.-y*(2.85+1.75*k))*smoothstep(4.5,8.,-z):0.;
      if(tile>=12.){
        grain=vec2((tile-12.+.5+position.x*sign(k-.5)*.96)*.125,(78.+237.*y)/960.);
        rootMat=0.;
      }
      height_=y;
      stemShade_=0.; culm_=vec4(0.); sheaf_=vec2(0.); facets_=0.; sunlight_=vec4(0.); bounce_=vec2(0.);
      bias_=${PHONE ? 'mix(.06,.19,smoothstep(2.,16.,-z))' : '-.07'};
      float bankEdge=z>1.95?${insideGL(banks)}:${boundary};
      bool stand=${fixed};
      // Outside the harvested crossings the canal banks keep a low row of ears.
      if(!stand && spot.w<1. && z>1.96){
        float bank=smoothstep(.15,1.35,-bankEdge);
        if(bank*reaped>.5 && tile<4.)grain.y-=2./3.;
        h*=1.-.29*bank*reaped;
        reaped*=1.-bank;
      }
      if(spot.w< -1.){
        h*=smoothstep(.078,.213,modelViewMatrix[1].z);
        if(h<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
      }
      if(!stand&&z>2.&&z<8.&&bankEdge>.15){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      if(spot.w>=0. && spot.w<1. && z< -2.)
        h*=1.-.27*smoothstep(-3.,.1,bankEdge)*(1.-smoothstep(3.,6.6,-z));
      // Both sides of a passing wave show the pale face of the ear.
      float roll=-cos(2.*windPhase(q))*min(1.,uWind*2.22);
      float g=breeze(q)*(z>2.&&!stand?.132:1.)*(1.-.36*far_), wave=max(g,0.);
      // Short straw in the hollow is sheltered by the standing rows.
      float shelter=smoothstep(-2.,.65,z)*(1.-step(1.96,z));
      float lean=.10+.104*g*(1.-.81*shelter)+(k-.5)*.52;
      vec4 track=vec4(0.);
      if(abs(z)<5.9 && abs(q.x-trackCentre)<${trackWidth / 2 - .15})
        track=texture2D(tracks,vec2((q.x-trackCentre)/${trackWidth}.,z/12.)+.5);
      float road=stand?1.:0., press=track.r*track.r, fringe=track.a;
      float bodyShade=track.a*step(z,-1.96)*(1.-smoothstep(-10.,-6.,bankEdge));
      float ragged=stand?vn(q*2.7)-.5:0.;
      float clear=0.;
      if(z<1.96 && z>-38. && spot.w<1.)
        clear=texture2D(clearings,vec2((q.x+96.)/384.,(z+38.)/40.)).r;
      // Pair the open crossing bunches across each exposed drill. Keep
      // the solid root mat further back where it fills gaps in the canopy.
      bool openDrill=!stand && spot.w<1. && bankEdge<0. && ((z< -1.96 && (z> -5.3 || (clear>0. && z> -11.))) || (z>3.1 && z<4.2));
      if(openDrill)rootMat=0.;
      if(openDrill && tile>=2. && tile<4.){
        float base=mix(.24,.48,k);
        grain=vec2((tile-1.5+position.x*sign(k-.5)*.98)*.25,(78.+237.*mix(base,1.,y))/960.);
      }
      float speed=min(1.,abs(gait.y));
      float follow=0., rock=0., pocket=0., bay=0., wall=0., niche=0., flash=0., sweep=0., depth=0.;
      if(reaped>=1. && z> -1.96){
        // Keep only short grass on the verge and scattered ears. The
        // narrow central path stays bare after cutting.
        if(abs(z)<1.35+.37*k||k<.24){gl_Position=vec4(2.,2.,2.,1.);return;}
        float ground=z<1.95?-.045:mix(-.32,-.16,smoothstep(-1.45,.31,bankEdge));
        float stalk=.10+.13*fract(17.*k)+.07*step(.94,k);
        // Bend each cut row around the same soft ridges as the soil.
        float x=q.x+position.x*card.x;
        float furrow=.21*sin(1.38*x+.39*z)+.12*sin(.7*x-1.42*z);
        furrow+=.24*(vn(q*vec2(.72,1.35))-.5);
        float wheel=abs(abs(mod(x-.71*z+.14*furrow,9.7)-4.85)-.62);
        stalk*=mix(.22,1.,smoothstep(.06,.22,wheel));
        float drift=.38*(fract(k*43.)-.5)+furrow+position.x*(k-.5)*.51;
        vec3 p=vec3(x+y*(.08*g+.09*(k-.5)),ground-.016+y*stalk,z+drift);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        vec3 light=bladeOf().rgb;
        foot=light*vec3(.132,.065,.016);
        tip=light*mix(vec3(.29,.215,.059),vec3(.82,.53,.144),k);
        rootMat=0.; blueFloor_=0.; bias_=.15;
        if(k<.94)grain=vec2((mod(tile,2.)+.5+position.x*.96)*.25,(.02+.14*y)/3.);
        return;
      }
      if(stand){
        // Displace from the roots, bending away on each side of the wake.
        float edgeGrow=smoothstep(-1.6,2.1,bankEdge+ragged*1.6+.47*sin(z*1.61));
        if(z>4.1&&z<8.9)edgeGrow=smoothstep(-1.4,.74,bankEdge+.44*ragged+.23*sin(z*1.58));
        // A continuous back rank behind the camp, even over the dry link.
        if(z< -2.){
          float verge=.68+.28*ragged+.19*sin(3.2*q.x+z);
          edgeGrow=max(edgeGrow,mix(verge,1.,smoothstep(-2.,.4,${insideGL(banks)})));
        }
        if(z<4.2)edgeGrow=max(edgeGrow,smoothstep(-2.16,.85,bankEdge+.89*sin(z*2.6+q.x)+ragged));

        vec2 d=q-uPlayer.xz;
        d.x-=gait.x*.245;
        float contact=(1.-smoothstep(.10,.99,uPlayer.y))*gait.w;
        float radius=length((d+vec2(0.,.26))*vec2(.88,1.04));
        float part=contact*(1.-smoothstep(.46,1.46,radius));
        // Shade follows the arch of the standing stems. A folded head
        // near the centre sees much less sky than one hanging over the lip.
        // At speed the shoulders split farther apart and the rear rank
        // is exposed higher on the stem before it rebounds.
        vec2 arc=(d+vec2(.14*gait.x,1.19+.27*speed))*vec2(.8,.65-.11*speed);
        pocket=contact*(1.-smoothstep(.66,1.34,length(arc)+.22*ragged+.08*max(0.,z+1.)));
        // Maxima across the party give one continuous pocket. The side
        // facing the camera stays up until the last person has passed.
        float friends=max(0.,(track.b*255.-128.)/127.)*(1.-smoothstep(1.52,1.83,abs(z)));
        bay=max(friends*.94,fringe*.29)*(1.-smoothstep(-.55,.61,z));
        wall=max(pocket,bay);
        float front=contact*(1.-smoothstep(.61,1.72,abs(d.x+.38*gait.x)))*
          smoothstep(-.63,-.16,d.y)*(1.-smoothstep(2.,3.1,d.y));
        niche=contact*(1.-smoothstep(1.05,2.07,radius));
        // G carries signed deflection from the travelling springs. R holds
        // the narrow crease long after the shoulders have sprung back.
        float wake=smoothstep(.70,.97,track.r);
        rock=track.g>0.?(track.g*255.-128.)/110.:0.;
        float bowWave=contact*smoothstep(-.4,.63,d.x*gait.x)*
          (1.-smoothstep(.65,1.66,d.x*gait.x))*(1.-smoothstep(.37,1.41,abs(d.y)));
        vec2 delta=q-burst.xy;
        float t=burst.z, along=delta.x*burst.w;
        float dist=length(delta);
        float fan=(1.-smoothstep(.22,1.,abs(delta.y)/(1.11+.53*max(0.,along))))*
          smoothstep(-.75,.4,along)*(1.-smoothstep(3.,4.7,along));
        float ring=1.-smoothstep(.22,.96,abs(dist-2.6*min(t*2.4,1.)));
        flash=(abs(burst.w)>.5?fan:ring)*smoothstep(0.,.09,t)*(1.-smoothstep(.36,.85,t));
        flash*=1.-wall;
        flash*=1.-.85*front;
        // Spray clears the bow even when the landing ring crosses the rear of the pocket.
        flash*=1.-niche*(1.-smoothstep(.75,1.36,abs(d.x+.53*gait.x)));
        float crease=wake*(.71+.14*k);
        press=max(max(crease,part),max(fringe,flash));
        float outer=smoothstep(.33,3.,z);
        // Keep the wind shared, but vary pitch and length from root to root.
        // About one tuft in eight has lodged against its neighbours.
        float slant=fract(37.*k)-.5;
        float lodged=step(.875,fract(11.*k));
        h*=1.+outer*.4*(fract(19.*k)-.5);
        lean=(.16+.13*outer+(.033-.019*outer)*g+(k-.5)*.18)*(1.-.92*wall);
        lean+=outer*(.42*slant-.55*lodged);
        float backRow=smoothstep(.15,1.8,-z)*(1.-wall);
        // The elevated ranks already carry the full gust in their lighting.
        // Small rotations suffice at this depth, especially for subpixel awns.
        lean+=backRow*(${PHONE ? '.106+.032*g' : '.11-.021*g'}+.23*ragged);
        sweep=rock*(.60+.135*k+.33*wake*(1.-niche))+bowWave*(.32+.34*speed)*gait.x;
        depth=.42*abs(rock)*clamp(z*2.,-1.,1.)+.1*(k-.5);
        // Fan the middle outwards. A few longer outside ears curl inwards.
        sweep+=pocket*.22*d.x+wall*.18*(k-.5)-.58*niche*(1.-wall)*d.x*k;
        depth+=.28*niche*(1.-wall)*k;
        h*=1.-.16*niche*(1.-wall)*k;
        // Only the back ranks show their entire length. Let occasional
        // bright neighbouring heads reach over the lowered shoulders.
        h*=1.+(.10*speed-.05)*wall;
        float lip=niche*(1.-wall)*smoothstep(.52,.96,k);
        sweep-=.41*lip*clamp(d.x,-1.,1.);
        h+=.24*lip;
        // Beyond the bow, interleave a few tall upright stalks with heads
        // leaning into the bowl. Arch the rim back around the near side.
        float rim=niche*smoothstep(.44,1.22,abs(d.x))*(1.-smoothstep(-.73,.27,z));
        h*=1.+rim*(.23*k-.12);
        lean=mix(lean,.065*d.x*k,rim);
        sweep=mix(sweep,.08*d.x*k,rim*.72);
        sweep+=flash*(burst.w+delta.x/(dist+.01))*.88;
        depth+=flash*delta.y/(dist+.01);
        // Keep the outside shoulders up. No changes of tile or of opacity.
        h*=1.-.62*press;
        h+=fringe*(1.-part)*(.025+.065*k);
        h+=flash*(.24+.52*k);
        sweep+=flash*burst.w*(.14+.68*k);
        h*=1.-.21*rock*rock-.19*bowWave;
        // The roots at the near shoulder bow too. Follow the slowly
        // releasing centre of the track, while their tips swing freely.
        float trail=0.;
        if(z>-2.25&&z<5.4&&abs(q.x-trackCentre)<${trackWidth / 2 - .75}){
          // The shoulder gives over a stem length. Avoid dropping a whole
          // row as the first foot crosses the centre of one track cell.
          vec2 uv=vec2(.5+(q.x-trackCentre)/${trackWidth}.,.5);
          vec2 reach=vec2(.52/${trackWidth}.,0.);
          trail=.5*texture2D(tracks,uv).r+.25*(texture2D(tracks,uv-reach).r+texture2D(tracks,uv+reach).r);
        }
        follow=smoothstep(.68,.95,trail);
        float shoulder=smoothstep(.65,.94,trail)*smoothstep(-.18,.54,z)*
          (1.-smoothstep(3.41,5.4,z))*(1.-flash);
        h=mix(h,min(h,.29+.215*z+.23*k),shoulder);
        float hem=smoothstep(-.34,.31,z)*max(smoothstep(.01,.37,friends),front)*(1.-flash);
        float knees=.855+.164*max(0.,z)+.36*k*k;
        h=mix(h,knees,hem);
        h=mix(h,max(h,.64+.165*z+.19*k),shoulder*(1.-flash)*(1.-fringe));
        sweep+=front*(.32*clamp(d.x*2.,-1.,1.)+.12*gait.z);
        depth+=front*.16;
        // Merchandise stands behind the player. Keep only the heads below
        // the shelf line, and let the stems fill the foreground beyond it.
        float shop=abs(q.x-${MERCHANT.x / 20})+.64*ragged+.18*sin(z*3.);
        float stall=(1.-smoothstep(1.93,3.58,shop))*
          (1.-smoothstep(2.3,4.58,z));
        float campEnd=1.-smoothstep(7.75,8.74,abs(q.x-${CAMP / 20}.)+.44*ragged);
        stall=max(stall,campEnd*(1.-smoothstep(5.5,8.4,z)));
        stall*=smoothstep(-4.25,-2.14,z);
        h=mix(h,min(h,.17+.138*max(z,0.)+.15*k),stall);
        // Keep the full sight line down to ground loot, including across
        // the nearer rows when approaching from either side of the road.
        float box=abs(q.x-${CHESTS[0].x / 20});
        float opening=(1.-smoothstep(.72,1.38,box-.225*max(z,0.)))*
          smoothstep(-1.6,-.87,z)*(1.-smoothstep(4.5,6.6,z));
        // Lamps only stand on harvested ground. Leave a small notch in
        // the wild back rows so a new farm can be seen from either side.
        float plot=min(abs(q.x-${FARMS[3] / 20}.),abs(q.x-${FARMS[4] / 20}));
        opening=max(opening,(1.-smoothstep(.55,1.42,plot+.28*ragged))
          *smoothstep(-4.7,-3.3,z)*(1.-smoothstep(-1.85,-.6,z)));
        h=mix(h,min(h,.155+.15*max(z,0.)+.055*k),opening);
        h*=1.-.49*fringe*smoothstep(-.8,.4,z)*(1.-hem);
        sweep*=1.-stall;
        depth*=1.-stall;
        h*=edgeGrow;
        if(shortRow>.5)h=(.14+.15*k)*(1.-press);
        // Filter thin stems at rest, retain the detail of exposed ears.
        bias_=mix(${PHONE ? ".59" : ".38"}-.38*outer,-.54,max(wall,.88*abs(rock)));
      }else{
        if(z>1.96)press*=.13;
        lean=mix(lean,(track.g-.5)*1.75,press);
        h*=1.-.86*smoothstep(.53,1.,press);
      }
      // Cut rows continue under sheaves and carts.
      if(stand && abs(q.x-${MERCHANT.x / 20})<4.)clear*=.8+.4*k;
      // The low fringe can grow right to a portal's sill.
      if(stand && spot.z<.68 && z< -1.96)clear=0.;
      clear*=1.-cut;
      // Bury the whole bundle at the edge instead of leaving a cut-off yellow crown.
      h*=1.-mix(.73,1.79,road)*clear;
      if(clear>=.47){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      ${fixed && !PHONE ? `
      // The desktop card has a joint halfway up. Fold the buried lower
      // quad onto it in dense ranks. Keep full stems at openings and
      // ease the roots back into view before the moving hollow arrives.
      if(y==0. && tile>=12. && z<6.6){
        float buried=smoothstep(.72,2.2,bankEdge)*(1.-reaped);
        buried*=1.-smoothstep(.0,.13,max(press,wall));
        // Retain full coverage along the exposed front lip.
        buried*=1.-smoothstep(3.2,6.6,z);
        buried*=1.-smoothstep(.21,.41,modelViewMatrix[1].z);
        y=.5*buried;
        grain.y=(78.+237.*y)/960.;
        height_=y;
      }` : ''}
      lean+=.008*roll*(1.-wall)*(1.-press)*(1.-far_)*(1.-step(1.,spot.w));
      lean*=1.-.91*cut;
      // Keep short folded heads in the shade and taper their breadth with their height.
      float folded=(1.-cut)*(1.-smoothstep(.12,.56,h*(1.-.79*press)));
      if(stand) folded=0.;
      float bow=y*(.45+.55*y);
      // The outside roots overhang the slope by different amounts.
      vec3 transformed=vec3(q.x,floorAt(z)-town*.8-press*.045-clear*.21,z);
      if(!stand&&z>3.32 && z<4.24){
        lean+=.27*sin(q.x*3.4);
        float lip=vn(vec2(q.x*2.7,z));
        transformed.z+=.046+.082*lip;
        transformed.y+=.024*sin(position.x*3.1+k*17.)*(1.-y)-.009-.025*lip*lip;
      }
      transformed+=vec3(bow*h*lean,h*y*(1.-.27*lean*lean)*(stand?1.:1.-.79*press),h*bow*(.08*sin(k*77.)+(stand?0.:press*(track.b-.5))));
      // Keep the sheaves broadside even at a quarter turn.
      vec2 across=vec2(modelViewMatrix[0].x,modelViewMatrix[2].x);
      transformed.xz+=position.x*card.x*(1.-.42*folded)*across;
      if(stand){
        transformed.y+=z>1.95?.205:0.;
        transformed.xz+=bow*vec2(sweep,depth);
        float turn=smoothstep(.65,.94,fract(29.*k))*smoothstep(.38,2.4,z);
        transformed.xz-=position.x*card.x*.39*turn*across;
        transformed.z+=position.x*(k-.5)*(.32+turn);
        transformed.y+=.14*(k-.5)*position.x;
      }
      bool rearRank=z<-.12 && z> -10. && abs(q.x-uPlayer.x)<4. && spot.w<1. && gait.w>0.;
      if(stand || rearRank){
        // Project height onto the visible face of the rear rank. A common
        // profile joins overlapping cards, including the bent stems below.
        culm_=vec4(transformed.y-.18*transformed.z,
          q.x+position.x*card.x+.035*y*(k-.5),transformed.x-uPlayer.x
          +(transformed.z-uPlayer.z)*(uPlayer.x-cameraPosition.x)/max(4.,cameraPosition.z-uPlayer.z),bay);
      }
      if(reaped>0. && z> -1.96){
        transformed.y=mix(transformed.y,(z<1.95?-.045:-.16)+y*.17,reaped);
        transformed.xz=mix(transformed.xz,q+vec2(position.x*card.x,0.),reaped);
      }
      if(spot.w>1.){
        // Expose the painted root ends around the stone. Fan out the outer stalks.
        rootMat=0.;
        transformed.xz+=vec2(across.y,-across.x)*((k-.5)*position.x*2.7+y*.47);
        transformed.y+=(1.-y)*(-.155+position.x*(k-.5)*.23);
        height_=y;
      }
      if(z>1.92){
        float gap=advance*smoothstep(40.,44.,q.x)*(1.-smoothstep(4.,6.,q.x-uPlayer.x));
        transformed.y-=.65*gap*max(0.,transformed.y-.09);
      }
      // A single wave travels out from the giant, then the stalks spring back.
      if(sunrise>0. && z>1.92){
        // Keep the edge of the road low enough to see the party brace.
        float verge=smoothstep(214.25,220.25,q.x)*(1.-smoothstep(227.25,231.25,q.x));
        transformed.y-=.40*sunrise*verge*max(0.,transformed.y);
      }
      float blast=0.;
      if(gust>0. && gust<1. && z>-11.){
        vec2 delta=q-vec2(232.25,0.);
        float front=length(delta)-gust*20.;
        blast=(1.-smoothstep(.25,front>0.?1.85:5.,abs(front)))*smoothstep(0.,.11,gust)
          *(1.-smoothstep(.68,1.,gust));
        float bend=blast*max(0.,transformed.y+.14);
        transformed.xz+=normalize(delta+vec2(-1.6,.01))*bend*1.14;
        transformed.y-=bend*.78;
      }
      vec3 light=bladeOf().rgb;
      // Soften the projected shade over neighbouring sheaves in the same row.
      if(z< -4. && z> -36. && spot.w<1.){
        int l=max(0,int(nr)-1),r=int(nr)+1;
        light=.5*light+.25*(texelFetch(uBlades,ivec2(l%512,l/512),0).rgb+
                              texelFetch(uBlades,ivec2(r%512,r/512),0).rgb);
      }
      // Warm skylight on the shadow side of each tuft. The heavy kernels stay darker below.
      float cloud=smoothstep(.18,.85,vn(q*vec2(.032,.042)-vec2(uTime*.021,0.)));
      float side=wave*wave*(.75-.32*uSunDir.x);
      // Share the gust across overlapping stems at the plank edges.
      vec2 sampleRoot=q;
      if(openDrill){
        sampleRoot.x+=position.x*card.x;
        roll=-cos(2.*windPhase(sampleRoot))*min(1.,uWind*2.22);
        transformed.y-=(.10+.12*k)*(1.-y);
        stemShade_=(1.-y)*(1.-y)*(z<0.?.24:.92);
      }
      float crest=vn(sampleRoot*.81);
      // Bright and shaded faces remain together on each rooted tuft.
      float standing=(1.-smoothstep(.03,.44,max(wall,fringe)))*(1.-step(1.,spot.w))*(1.-cut);
      float middle=1.-smoothstep(6.6,10.2,abs(z));
      // Some clumps turn away even at a bright crest. Shade their
      // whole face so the narrow awns need only move a little.
      float turnAway=smoothstep(.14,.37,ragged);
      float group=(mix(crest,k,.20*middle)-.5)*(1.+.52*middle);
      if(openDrill)group*=.71;
      group+=(.135-turnAway)*.52*smoothstep(.85,2.4,z);
      sheaf_=vec2(.194*roll+.585*group,1.-.65*far_)*standing;
      // One broad wave carries from the front bank to the skyline.
      sunlight_=vec4((1.-smoothstep(.0,.8,uNight))*(1.-step(1.,spot.w)),
        smoothstep(4.,14.,-z),1.+.13*g+.22*(cloud-.5)
          -.33*smoothstep(2.6,4.6,-z)*(1.-smoothstep(7.,10.,-z))
          +.152*smoothstep(.45,1.9,z)
          -.16*smoothstep(-.8,.12,z)*(1.-smoothstep(.2,1.45,z)),max(pocket*recovery,.08*bay)*(1.-smoothstep(.02,.77,z)));
      // Catch the next rank when the wind opens gaps in the first.
      if(rearRank){
        float reach=gait.w*recovery*(1.-smoothstep(.10,.99,uPlayer.y))*(1.-smoothstep(.86,2.1,abs(culm_.z)));
        sunlight_.w=max(sunlight_.w,reach*.42);
      }
      // At the low angle, moving companions cast a little shade across the
      // rear ears. Only the escort channel carries their silhouette.
      if(stand && gait.w<.94 && z<2.8 && z> -5.){
        float x=transformed.x+transformed.z*(transformed.x-cameraPosition.x)/max(4.,cameraPosition.z-transformed.z);
        float shadeLine=texture2D(tracks,vec2(.5+(x-trackCentre)/${trackWidth}.,0.)).b;
        stemShade_=(1.-smoothstep(.24,.94,gait.w))*smoothstep(.50,.82,shadeLine)
          *(1.-smoothstep(1.93,2.68,h*y-.18*z));
      }
      float shoulderLight=smoothstep(-3.,-1.6,z)*(1.-smoothstep(-.4,.4,z))*(1.-wall);
      float rearFill=smoothstep(-5.4,-2.35,z)*(1.-smoothstep(-.4,.48,z));
      float escortLight=smoothstep(.01,.26,max(track.a,wall))*(1.-pocket)*rearFill;
      sheaf_*=1.-smoothstep(.01,.31,escortLight);
      // The forward rim reflects light back under the standing grain.
      if(z<-.35 && z> -5.8 && abs(q.x-trackCentre)<${trackWidth / 2 - .15}){
        float atFoot=texture2D(tracks,vec2(.5+(q.x-trackCentre)/${trackWidth}.,.59)).a;
        float contact=atFoot*(1.-pocket)*smoothstep(.45,1.74,-z);
        escortLight=max(escortLight,contact);
        sheaf_*=1.-.86*contact;
      }
      float apron=smoothstep(${ARENA / 20 - 9}.,${ARENA / 20}.,q.x)*smoothstep(1.9,3.,-z)
        *(1.-smoothstep(8.,17.,-z))*(1.-step(1.,spot.w));
      // Light reflected from the camp and the dry road under the grove.
      float campLight=.97*smoothstep(51.,55.,q.x)*(1.-smoothstep(68.,75.,q.x));
      if(stand)stemShade_*=1.-campLight;
      float grove=.38*smoothstep(182.,190.,q.x)*(1.-smoothstep(205.,210.,q.x));
      float lane=smoothstep(160.,165.,q.x)*(1.-smoothstep(191.,196.,q.x));
      // Less light reaches the planks under the trees.
      lane*=mix(1.42,.39,smoothstep(177.,184.,q.x));
      float reflected=max(max(campLight,grove)*smoothstep(.85,2.1,-z),lane*smoothstep(1.65,2.4,-z));
      apron=max(apron,reflected*(1.-smoothstep(6.,10.,-z))*(1.-step(1.,spot.w))*(1.-pocket));
      bounce_=vec2(max(rearFill,apron),max(${PHONE ? '1.92*' : ''}escortLight,1.25*apron));
      bounce_.y=min(2.35,bounce_.y+1.19*escortLight);
      // Straw under the edge of a tent gets a second, warmer reflection.
      bounce_.y+=.77*campLight*rearFill*(1.-pocket);
      vec3 sun=uSunCol*(1.-.84*uNight);
      // Use the same illumination right back to the woods. The blue sky in cast
      // shade would otherwise turn the amber husks green at midday.
      light=light*vec3(.82,.83,.96)*(.62+.38*cloud)+sun*vec3(.25,.187,.1);
      float shade=1.-smoothstep(.25,1.08,light.r);
      light+=sun*vec3(.568,.36,.15)*shade;
      light.gb=mix(light.gb,min(light.gb,light.rr*vec2(.93,.97)),1.-uNight);
      tip=mix(vec3(.92,.618,.166),vec3(1.,.828,.292),.55*k+.23*side)
          *(light+sun*(.04+.16*side))*(.806+.40*crest);
      foot=vec3(.57,.243,.094)*light;
      tip=mix(tip,vec3(1.,.75,.28)*light,cut);
      float exposure=(1.-.30*far_)*(1.-press)*(1.-cut);
      height_*=(1.-.65*press)*(1.-.81*folded);
      // Sunlight through the thinner stems above the root mat.
      height_+=.22*(1.-cut)*(1.-press)*(1.-folded)*smoothstep(-1.,1.,-z);
      foot*=1.-.55*folded;
      // Thin stems at the uncut edge transmit the sun.
      foot+=sun*vec3(.25,.171,.055)*(1.-folded)*(1.-press)*(1.-cut);
      tip*=1.-.37*folded;
      foot*=mix(vec3(1.),vec3(.29,.27,.25),press);
      tip*=min(1.,1.14/max(.01,tip.r));
      tip*=1.+exposure*(.26*wave+.60*min(g,0.)-.068);
      foot*=1.+exposure*(.16*wave+.56*min(g,0.)-.08);
      foot=mix(foot,tip,.43*far_+.48*cut);
      if(z>-.46&&z<2.)tip*=.94;
      if(z>1.96){
        foot*=.6;
        height_*=.67;
      }

      if(sunrise>0.){
        // His shadow fans out along the rows, towards the camera.
        float reach=smoothstep(.35,4.,z)*(1.-smoothstep(11.,17.,z));
        float shadow=reach*(1.-smoothstep(3.,5.4,abs(q.x+.69*z-235.25+.4*group)));
        vec3 amber=mix(vec3(1.03,.86,.72),vec3(.29,.215,.38),shadow);
        tip*=mix(vec3(1.),amber,sunrise)*(1.+.64*blast);
        foot*=mix(vec3(1.),amber*.78,sunrise)*(1.-.49*blast);
      }
      // Warm penumbra over the first row when the herd blocks the sky.
      tip*=mix(vec3(1.),vec3(.156,.136,.14),bodyShade);
      foot*=1.-.85*bodyShade;
      if(spot.w>1.){
        // Far rows on the turning plain pick up more sky through their upper leaves.
        float rim=smoothstep(26.,49.,length(vec2(spot.x,z+16.)));
        tip+=sun*vec3(.12,.078,.031)*rim*(1.-storm);
        tip*=mix(vec3(1.055),vec3(.78,.69,.66),rim*storm);
        height_=max(0.,y-.08)*.82;
        foot=mix(foot,tip,rim*.71)*vec3(.47,.415,.68);
      }
      // Let the tips catch the light while the far mass sits lower in value.
      float closeLight=(1.-smoothstep(3.,10.,-z))*step(z,1.96)*(1.-cut)*(1.-folded)*(1.-uNight);
      // Grazing light on the near straw, and a band of deep ochre following the crest.
      float back=smoothstep(2.2,12.,-z);
      float openLane=stand?.20:0.;
      float band=1.+back*(.14*wave+.79*min(g,0.));
      tip*=(1.-.39*far_)*band*(1.+(vec3(.14,.213,.16)+vec3(.56,.657,.69)*openLane)*closeLight);
      foot*=(1.-.31*far_)*band*(1.+(vec3(.31,.41,.38)+vec3(.91,1.23,1.19)*openLane)*closeLight);
      // A little warm bounce in the unlit channels of the straw.
      tip=mix(tip,vec3(dot(tip,vec3(.28,.61,.11))),.166+.073*storm+.275*redMoon+.075*step(1.,spot.w));
      foot=mix(foot,vec3(dot(foot,vec3(.28,.61,.11))),.245+.068*storm+.335*redMoon+.075*step(1.,spot.w));
      // Warm the glancing light on the verge. The bank catches the blue canal reflection.
      blueFloor_=.041*redMoon;
      float moon=smoothstep(.48,1.,uNight);
      float verge=step(1.96,z), bank=step(6.,z);
      vec3 olive=mix(vec3(1.285,1.174,.83),vec3(1.16,1.055,.946),far_);
      olive=mix(olive,vec3(1.37,1.24,1.047),verge);
      olive=mix(olive,vec3(${PHONE ? "1.43,.822,.353" : "1.14,.783,.37"}),bank);
      vec3 coal=mix(vec3(1.235,.76,.463),vec3(1.56,.916,.529),verge);
      // The simpler phone presets omit contact shadows.
      float unshaded=1.-smoothstep(0.,.8,contactShade);
      coal*=1.-.112*unshaded*verge;
      vec3 tint=mix(olive,coal,redMoon);
      if(spot.w>1.){
        // The turning field recedes from the road in world space.
        float distance_=smoothstep(10.,45.,-(modelMatrix*vec4(q.x,0.,z,1.)).z);
        blueFloor_=mix(.055,mix(.060,.041,distance_),storm);
        vec3 gold=mix(vec3(${PHONE ? ".636,.689,.398" : ".69,.745,.431"}),vec3(1.036,1.093,.924),distance_);
        vec3 ember=mix(vec3(.54,.51,.21),vec3(.608,.66,.57),distance_);
        vec3 sunset=mix(gold,ember,storm)*(1.-.046*unshaded*(1.-distance_));
        // Direct light over the back of the threshing floor.
        float backSun=smoothstep(-3.,9.,-(modelMatrix*vec4(q.x,0.,z,1.)).z)*(1.-storm);
        tip=tip*sunset+vec3(.86,.64,.211)*backSun;
        foot=foot*sunset+vec3(.49,.32,.11)*backSun;
      }
      // Diffuse sky on the back of the husks preserves detail under the red moon.
      tip+=vec3(.006,.016,.018)*uNight;
      foot+=vec3(.008,.015,.029)*uNight;
      // The pale side of a turning ear can otherwise flare pink in the red light.
      tip*=1.-redMoon*.31*smoothstep(.22,.62,tip.r);
      tip*=mix(vec3(1.),tint,moon);
      foot*=mix(vec3(1.),tint,moon);
      // Sheltered grain behind town stays in the shadow of the roofs.
      float roofs=redMoon*smoothstep(-1.,1.,min(q.x-uTownL,uTownR-q.x))*smoothstep(4.,12.,-z);
      tip*=1.-.69*roofs;
      foot*=1.-.72*roofs;
      if(z< -6.){
        float slope=spot.w<1.?smoothstep(.08,.26,modelViewMatrix[1].z):0.;
        foot=mix(foot,tip,.8*slope);
      }
      // Taper the dense understorey under the taller, open rows of ears.
      float rear=(1.-smoothstep(-1.26,.1,z))*(1.-smoothstep(4.,8.,-z))
        *smoothstep(-4.,-.4,bankEdge)*(1.-cut);
      if(!stand){
        height_-=.37*rear;
        foot*=1.-.49*rear;
        // The short ranks standing at the verge take direct sun on their outer heads.
        float rimLight=(1.-smoothstep(5.,9.,-z))*smoothstep(1.9,2.4,-z)
          *smoothstep(-10.,-5.,bankEdge)*(1.-.34*cut)*(1.-.66*bodyShade);
        // Expose the grain of the adjoining rows as the tall stems thin out.
        rimLight*=.77+.23*smoothstep(-6.,-1.,bankEdge);
        tip+=sun*vec3(.39,.34,.16)*rimLight;
        foot+=sun*vec3(.4,.278,.119)*rimLight;
        height_-=.28*rimLight*(1.-rear);
        // Where the bank opens to the road, low sun reaches under
        // the heads, even in the trough of a gust.
        float vergeSun=smoothstep(.5,3.8,-bankEdge)*(1.-smoothstep(8.,13.,-bankEdge))
          *smoothstep(1.9,2.4,-z)*(1.-smoothstep(5.,10.,-z))*(1.-cut);
        foot+=sun*vec3(.83,.56,.27)*vergeSun;
        tip+=sun*vec3(.63,.53,.44)*vergeSun;
        height_+=.135*vergeSun;
        facets_=(1.-rear)*rimLight*(1.-uNight);
      }
      if(stand){
        // Position on the bent stem matters as well as root depth. Let the
        // hanging ears catch direct light across the shoulder of the bowl.
        float shadeIn=max(wall,.62*press*(1.-.48*fringe))*(1.-smoothstep(.15,.83,z));
        float crown=smoothstep(.57,.98,y);
        // Keep the shaded centre behind the shoulders as the runner
        // pushes through, with gold at the rim and at the ends of the awns.
        float shelterCore=smoothstep(.65,.97,pocket)*(1.-smoothstep(.72,.97,y));
        shadeIn*=1.-crown*(.25+.41*(1.-wall)+.09*k);
        // As the body leaves, the shadow under its lip remains on the
        // lower blades. Rebounding grain catches sun against those stems.
        float wakeSide=follow*(1.-wall)*(1.-smoothstep(.88,2.36,abs(z)))*(1.-fringe);
        shadeIn=max(shadeIn,wakeSide*(.48-.24*crown));
        float glint=rock*rock*(1.-flash)*(1.-shadeIn);
        // Stem and head retain the local light and the grain of the painting.
        // Skylight reaches the grain even when its stem is sheltered.
        // Keep the stalk warm in shade, with the darkest part down at soil level.
        vec3 amber=vec3(.115,.062,.047)*light*(.8+.38*k);
        float rootShade=smoothstep(.35,.9,wall)*(1.-smoothstep(.02,.58,y));
        foot=mix(foot,amber*(1.-.84*rootShade),sqrt(shadeIn));
        tip=mix(tip,vec3(.94,.63,.268)*(light+.23*sun),shadeIn);
        foot*=1.-.73*speed*shelterCore;
        tip*=1.-.65*speed*shelterCore;
        tip+=sun*vec3(.68,.42,.11)*glint;

        // A newly exposed kernel reflects the sky on its top facet.
        float open=(1.-.82*rear)*smoothstep(.34,.85,y)*(1.-shadeIn)*(1.-smoothstep(.3,1.55,z));
        tip+=sun*vec3(.32,.33,.32)*open;
        float nearHeads=smoothstep(.28,2.2,z)*(1.-shadeIn);
        tip*=1.+nearHeads*(.27*wave+.32*min(g,0.)+.65*(crest-.5)-.084);
        tip*=mix(vec3(1.),vec3(1.02,1.,.91),nearHeads*(1.-uNight));
        // Deeper gaps in the close sheaves. A bright seam down each
        // rachis separates the kernels without whitening their tips.
        foot*=1.-.30*nearHeads;
        tip*=1.+.21*nearHeads;
        height_=y-.139-(.192+.11*(.5-crest))*nearHeads-.084*(1.-k);
        height_=mix(height_,y*.845-.525+.042*(k-.5),smoothstep(.14,.86,shadeIn));
        float stalk=rear*(1.-shadeIn);
        foot*=1.-.54*stalk;
        tip*=1.+stalk*(.42*wave+.24*min(g,0.)+.01);
        tip+=sun*vec3(.39,.29,.12)*stalk*crown;
        height_-=stalk*(.19+.12*(1.-crest));
        bias_=mix(bias_,${PHONE ? '.31' : '.05'},stalk);
        // Light on the raised shoulders belongs to the grain, never to the stems.
        float shoulderSun=smoothstep(-3.85,-1.7,z)*(1.-smoothstep(-.6,.04,z))
          *(1.-smoothstep(.15,.83,shadeIn));
        tip+=sun*vec3(.75,.64,.26)*shoulderSun;
        height_+=.028*shoulderSun;
        facets_=max(shoulderSun,stalk)*(1.-uNight);
        bias_=mix(bias_,${PHONE ? '.27' : '-.12'},facets_);
        bias_+=.27*(1.-wall)*smoothstep(.3,.85,y)*(1.-smoothstep(1.6,3.8,z));
        foot+=sun*vec3(.19,.132,.064)*shoulderLight;
        height_+=.015*shoulderLight;
        height_+=.12*glint+.19*max(0.,-rock)*wakeSide;
        float rolling=smoothstep(.018,.32,abs(rock))*(1.-wall);
        foot*=1.-.41*rolling;
        height_-=.29*rolling*(1.-shadeIn);
        tip+=sun*vec3(.55,.53,.36)*rolling*crown*(1.-wall);
        // Overlapping grain on the return stroke reflects the neighbouring
        // ears into the gaps. Keep the standing rim darker than this trail.
        foot=mix(foot,light*vec3(.39,.21,.076),wakeSide);
        height_+=flash*.42;
        height_+=.02*crown;
        tip=mix(tip,vec3(1.55,1.34,.74)*light,flash*(.64+.35*k));
        // Turn the width of streaming sheaves across their new direction.
        transformed.y+=position.x*flash*(k-.5)*.81;
        // A flung head can travel further than its root. Bend it below the
        // bow as it passes in front, even on the opposite side of the ring.
        vec3 local=transformed-uPlayer;
        float brush=gait.w*(1.-smoothstep(.72,1.22,abs(local.x)))*smoothstep(-.4,-.08,local.z);
        transformed.y-=brush*max(0.,local.y-(.74+.165*local.z+.19*k));
      }
      if(spot.w<1. && z<.18 && impactShade.z+impactShade.w>.01){
        // Freshly knocked stalks show their dark undersides at a hit.
        vec2 struck=impactShade.zw*(1.-smoothstep(vec2(1.13),vec2(2.45),abs(q.xx-impactShade.xy)));
        float knocked=max(struck.x,struck.y)*(1.-smoothstep(-.55,.18,z));
        // Suppress reflected fill when the underside turns toward the camera.
        bounce_*=1.-knocked;
        tip*=1.-.82*knocked;
        foot*=1.-.915*knocked;
      }
    `);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${vary} uniform sampler2D ears; uniform vec3 airLight; uniform float uNight;`)
            .replace('#include <color_fragment>', `
      vec4 texel=texture2D(ears,grain,bias_);
      float bed=smoothstep(.035,.955,rootMat);
      if(grain.y>.6667) texel.ra=mix(texel.ra,vec2(.23,1.),min(1.,bed*2.)*(1.-texel.a));
      if(texel.a<${PHONE ? '.34' : '.18'}) discard;
      float tone=texel.r/texel.a;
      if(grain.y>.08 && grain.y<.333 && grain.x<.5)
        tone=clamp(1.28*tone-.16,.08,1.1);
      diffuseColor.rgb=mix(foot,tip,smoothstep(.02,.414,height_))*(.087+tone*(1.38+.22*tone))*(.86+.20*texel.a);

      diffuseColor.rgb*=mix(vec3(1.),vec3(.415,.325,.41),bed);
      // Let bright, individual awns keep a warm highlight without bleaching the whole tuft.
      float excess=max(0.,diffuseColor.r-.69);
      diffuseColor.rgb*=(1.-excess/(.69+excess)*excess/(.454+excess));
      // Preserve kernel relief in full sun after compressing highlights.
      diffuseColor.rgb*=1.+facets_*(1.12*smoothstep(.28,.65,tone)-.18);
      // Preserve gold highlight detail below the glow threshold.
      diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.19,.938,.487));
      // Keep variation within the shared golden range. Lift the shaded
      // rear drills and roll the bright side of the husks into the sun.
      float key=diffuseColor.r;
      float gold=(key*(.85+.195*sunlight_.y)+.092+.136*sunlight_.y)*sunlight_.z;
      gold=mix(gold,.87,(.36+.14*facets_)*bounce_.x+.37*bounce_.y);
      gold*=1.-.016*sunlight_.y;
      float cap=.721+.18*min(1.,tone)-.035*bounce_.x-.049*sunlight_.y;
      // Even where many ears overlap the kernels break up the surface.
      cap-=.024*facets_*(1.-bounce_.y)*(1.-smoothstep(.42,.91,tone));
      gold=min(gold,cap-.132*facets_*(1.-bounce_.x));
      gold*=1.-.017*bounce_.x*(1.-bounce_.y);
      float sway=sheaf_.x;
      float face=clamp(.722+.592*(gold-.65)+sway+.055*(tone-.56),.20,.921);
      // Even the brightest turn of the wave keeps the ear's relief.
      face-=.185*smoothstep(.72,.93,face)*(1.-smoothstep(.17,.61,tone));
      gold=mix(gold,face,sheaf_.y);
      float tint_=smoothstep(.30,.91,gold);
      vec3 strawLight=gold*vec3(1.,.42+.288*tint_,.146+.102*tint_);
      diffuseColor.rgb*=1.+clamp(sway*1.14,-.64,.65)*uNight;
      strawLight+=bounce_.y*vec3(.205,.15,.07);
      // The lit side of a clearing frames dark clothing, even in a trough.
      strawLight+=vec3(.10,.076,.029)*smoothstep(.26,.88,bounce_.y);
      strawLight=min(strawLight,vec3(.99,.709,.25));
      // Even at the edge of a clearing, keep the relief of the grains.
      strawLight*=1.-.25*smoothstep(.22,.62,bounce_.y)*(1.-smoothstep(.13,.5,tone));
      strawLight+=smoothstep(.95,1.26,bounce_.y)*vec3(.069,.051,.035);
      strawLight+=smoothstep(1.76,2.1,bounce_.y)*vec3(.192,.212,.13);
      strawLight=mix(strawLight,strawLight*.058+vec3(.302,.143,.037)*(.77+.38*tone),stemShade_);
      if(sunlight_.w>.01){
        float rise=smoothstep(.58,1.95,culm_.x);
        float edge=length(vec2(culm_.z*.65,(culm_.x-1.10)*.88));
        float shade=smoothstep(.01,.31,sunlight_.w)*(1.-smoothstep(1.67,2.1,culm_.x+.13*edge+.18*(.5-tone)));
        shade*=max(1.-smoothstep(.56,1.,edge),.72*culm_.w);
        // A stalk in the shelter of the rear rank stays warm from
        // foot to ear. Neighbouring bodies share one shadow.
        float shelter=1.-smoothstep(.13,.56,abs(culm_.z+.05));
        // Light along the length of the stem, independent of atlas mip.
        float rib=sin(culm_.y*104.)*.22+sin(culm_.y*67.)*.14;
        vec3 reed=mix(vec3(.151,.057,.024),vec3(.59,.29,.097),rise);
        reed=mix(reed,vec3(.085,.028,.012)*(1.+.30*rise),shelter*.96);
        reed*=1.+rib+.12*(tone-.5);
        reed=max(reed,vec3(.077,.025,.011));
        strawLight=mix(strawLight,reed,shade);
        // Keep the same stem coverage when moonlight replaces the day grade.
        diffuseColor.rgb=mix(diffuseColor.rgb,reed*vec3(.33,.41,.62),.93*shade*uNight);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,strawLight,.94*sunlight_.x);
      // Warm the sunlit husks. Keep the brown troughs and recover the atlas
      // relief where reflected light would wash out a whole bank of ears.
      float crest=smoothstep(.35,.86,diffuseColor.r);
      vec3 amber=diffuseColor.rgb*mix(vec3(1.),vec3(1.,.882-.018*sunlight_.y,.85-.14*sunlight_.y),crest);
      amber*=.84+.16*smoothstep(.27,.64,diffuseColor.r);
      float kernel=smoothstep(.16,.68,tone);
      amber=min(amber,vec3(.92,.566,.195)*(.73+.27*kernel));
      // Retain the local bounce behind dark clothes, still tinted by the husk.
      amber+=smoothstep(1.25,1.64,bounce_.y)*crest*vec3(.19,.16,.047);
      vec3 moon=diffuseColor.rgb*vec3(1.18,.98,.79);
      diffuseColor.rgb=mix(amber,moon,smoothstep(.0,.8,uNight));
      // Even at night a sliver of reflected light reaches the lower leaves.
      diffuseColor.rgb+=vec3(.008,.013,.013)*uNight;
      // Keep reflected light in the darkest husks through the display curve.
      diffuseColor.b=max(diffuseColor.b,blueFloor_);
      // Leave a little sky in the distance. Undo the air mix before its grey component.
      if(mist_>0.){
        vec3 straw=(diffuseColor.rgb-airLight*(.375*mist_))/(1.-.4*mist_);
        diffuseColor.rgb=mix(straw,vec3(dot(straw,vec3(.25,.65,.1))),-.48*mist_);
        // A partially covered edge can share depth with a nearer ear.
        // Ease the inverse haze only on the brightest thin tips.
        ${PHONE ? '' : 'diffuseColor.b+=.045*(1.-smoothstep(.2,.48,texel.a))*smoothstep(.7,1.,diffuseColor.r)*sunlight_.x;'}

      }
    `).replace('#include <dithering_fragment>', `
      ${PHONE ? '' : 'gl_FragColor.a=smoothstep(.15,.55,texel.a);'}
    `);
    }
    material.onBeforeCompile = s => compile(s, false);
    const fixedMaterial = material.clone();
    fixedMaterial.onBeforeCompile = s => compile(s, true);
    fixedMaterial.customProgramCacheKey = () => 'ears-fixed';
    const group = new T.Group();
    Object.defineProperty(group, 'material', { get: () => material, set: m => {
            for (const o of group.children)
                o.material = m === material && o.userData.fixed ? fixedMaterial : m;
        } });
    function add(rows, span3, fixed = false) {
        rows.sort((a, b) => a[6] - b[6] || b[1] - a[1]);
        let g = new T.InstancedBufferGeometry();
        const points = [], indices = [];
        const segments = PHONE ? 1 : 2;
        for (let i = 0; i <= segments; i++) {
            points.push(-.5, i / segments, 0, .5, i / segments, 0);
            const n = i * 2;
            if (i)
                indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
        }
        const spots = rows.flatMap(a => a.slice(0, 4));
        g.setIndex(indices);
        g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
        if (PHONE) {
            g.setAttribute('normal', new T.BufferAttribute(new Float32Array(points.length), 3));
            g = bunch(g, spots);
            g.deleteAttribute('normal');
            const n = g.userData.corners, cards = new Float32Array(n * rows.length * 2);
            rows.forEach((r, i) => {
                for (let j = i * n; j < (i + 1) * n; j++) {
                    cards[j * 2] = r[4];
                    cards[j * 2 + 1] = r[5];
                }
            });
            g.setAttribute('card', new T.BufferAttribute(cards, 2));
        }
        else {
            g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(spots), 4));
            g.setAttribute('card', new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(a => a.slice(4, 6))), 2));
        }
        const o = new T.Mesh(g, fixed ? fixedMaterial : material);
        o.userData = { fixed, all: rows.length, span3, base: rows.filter(a => !a[6]).length, sprays: rows.filter(a => a[6] === 1).length };
        g.instanceCount = rows.length;
        o.layers.set(1);
        o.renderOrder = (fixed || PHONE) ? 1 : 2;
        o.frustumCulled = false;
        sheet.part(o, spots);
        group.add(o);
        return o;
    }
    return { group, add };
}
function clearings(W) {
    const w = 1536, h = 160, pixels = new Uint8Array(w * h);
    const texture = new T.DataTexture(pixels, w, h, T.RedFormat);
    texture.magFilter = texture.minFilter = T.LinearFilter;
    function clear(x, z, rx, rz) {
        x = (x + 96) * 4 - .5;
        z = (z + 38) * 4 - .5;
        for (let j = Math.max(0, Math.floor(z - rz * 4 - 3)); j <= Math.min(h - 1, z + rz * 4 + 3); j++) {
            for (let i = Math.max(0, Math.floor(x - rx * 4 - 3)); i <= Math.min(w - 1, x + rx * 4 + 3); i++) {
                const d = Math.hypot(Math.max(0, Math.abs(i - x) - rx * 4), Math.max(0, Math.abs(j - z) - rz * 4));
                pixels[j * w + i] = Math.max(pixels[j * w + i], 255 * (1 - T.MathUtils.smoothstep(d, .3, 3)));
            }
        }
    }
    clear(CAMP / 20 + 1.65, -2.16, 4.92, 2.52);
    clear(MERCHANT.x / 20, -2.18, 2.08, 1.57);
    for (const x of FARMS)
        if (margin(x / 20) > -3)
            clear(x / 20, -4.4, 1.53, .81);
    for (const x of TOWERS)
        if (margin(x / 20) > -2)
            clear(x / 20, -3.3, .96, .75);
    for (const x of RIFTS)
        clear(x / 20, -1.14, 2.28, 1.24);
    for (const [x] of COTTAGES)
        clear(x / 20, -5.2, 3.4, 3);
    W.clearCrop = (name, x, z) => {
        const size = { 'l2-cart': [2.74, 2.5], 'l2-sheaf': [.74, 1.15], 'l2-tent': [5.2, 4.7],
            'l2-tent-small': [3.55, 3.18], 'l2-mill': [4, 4], 'l2-mill-small': [3, 3] }[name];
        if (size)
            clear(x, z, ...size);
    };
    texture.needsUpdate = true;
    return texture;
}
export function plant(W, scene, common) {
    const atlas = { storm, ears: { value: ears }, clearings: { value: clearings(W) } };
    W.fieldAir = ({ apart_, air, shade }, redMoon) => Object.assign(atlas, { contactShade: shade, airLine: apart_, airLight: air, redMoon });
    const harvest = atlas.harvest = { value: 0 };
    atlas.feast = { value: 0 };
    atlas.advance = { value: 0 };
    atlas.gust = { value: 0 };
    atlas.sunrise = { value: 0 };
    const trace = tracks(atlas, W);
    W.tracks = (dt, actors) => {
        const edge = shared.uTownR.value;
        const wall = town.walls.find(w => w.x === edge * 20);
        const start = wall?.line ? LINES[wall.line - 1] / 20 : edge;
        harvest.value = start + (edge - start) * Math.min(1, (wall?.age ?? 99) / 1.55);
        harvest.value += window.FILM?.apron || 0;
        atlas.feast.value = window.FILM?.feast || 0;
        atlas.advance.value = window.FILM?.advance || 0;
        atlas.gust.value = (window.FILM?.gust || 0) * FILM.w;
        atlas.sunrise.value = (window.FILM?.openSky || 0) * FILM.s;
        W.bundles(harvest.value);
        trace(dt, actors);
    };
    Object.assign(soilTracks, { tracks: atlas.tracks, trackCentre: atlas.trackCentre });
    const { group, add } = crop(scene, atlas, common);
    let seed = 1;
    const batches = [];
    for (const [lo, hi] of PHONE ? [[-12, 20], [-72, -12]] : [[-72, 20]]) {
        const rows = [];
        let band = 0;
        function row(z, height, width, tile, extra = 0) {
            const span = z < -28 ? 240 : z < -12 ? 144 : 84;
            const n = Math.ceil(span / (width * (extra ? .85 : z > 3.9 && z < 4.2 ? .51 : PHONE ? .71 : .64)));
            const fill = !extra && band++ % 2;
            if (fill && (z < 2 || z > 4.2))
                extra = 2;
            if (PHONE && extra === 2 && (z > 4.2 || z < -3))
                return;
            if (PHONE && !extra && ((z > 2.6 && z < 3.1) || z > 10 || (z < -17 && band % 6 === 3))) {
                seed += n;
                return;
            }
            for (let j = 0; j < n; j++) {
                const i = seed++, x = (j + rnd(i, 1) * .52 + rnd(seed - j, 8)) * span / n;
                if ((tile === 6 || tile === 10) && rnd(i, 6) < .21)
                    continue;
                const verge = z > 2 && z < 4.2;
                const size = tile === 6 ? .79 + .43 * rnd(i, 7) : verge ? .8 + .37 * rnd(i, 7) : 1;
                const loose = verge && tile === 0;
                const far = tile === 2 && rnd(i, 13) < T.MathUtils.smoothstep(-z, 8, 27);
                if (tile === 10 && z < 0 && rnd(i, 14) < T.MathUtils.smoothstep(-z, 3, PHONE ? 9 : 17))
                    continue;
                const cell = loose ? 10 : tile === 6 && rnd(i, 11) < .33 ? 0 : far ? 4 : tile;
                rows.push([x, z + (rnd(i, 2) - .5) * .25, height * size * (.84 + .32 * rnd(i, 3)), rnd(i, 4), width * (verge ? Math.max(.96, size) : size), cell + i % 2, extra]);
            }
        }
        if (hi > 0) {
            for (let z = 8.95; z < (PHONE ? 10.3 : 12.4); z += .64)
                row(z, .52, 1.04, 2);
            row(9.47, 1.09, 1.38, 6, 1);
            row(9.78, .86, 1.54, 10, 1);
            for (let z = 2.28; z < 4.2; z += .55)
                row(z, PHONE ? .59 : .65, .87, 2);
            row(3.75, PHONE ? .81 : .86, 1.14, 0, 1);
            row(2.9, PHONE ? .65 : .7, 1.38, 0, 1);
            seed += 54 * (PHONE ? 5 : 9);
            let id = 70000;
            {
                const [left, right] = campGap;
                let serial = 210000;
                for (let z = -2.4; z > -8; z -= PHONE ? .57 : .42) {
                    for (let x = left + 1.6; x < right - 1.6; x += PHONE ? .55 : .39) {
                        const i = serial++;
                        rows.push([x + .39 * rnd(i, 1), z - .39 * rnd(i, 2), 1.46 + .33 * rnd(i, 3),
                            rnd(i, 4) - 1, PHONE ? .88 : .76, 12 + Math.floor(4 * rnd(i, 5)), 0]);
                    }
                }
                for (let j = 0; j < 90; j++) {
                    const i = serial++;
                    rows.push([left + 12 * rnd(i, 1), 1.25 + .68 * rnd(i, 2), .2,
                        rnd(i, 4) - 1, .22 + .38 * rnd(i, 3), 8 + j % 2, 0]);
                }
                serial = 200000;
                for (let z = 2.04; z < 9.36; z += PHONE ? .54 : .41) {
                    for (let x = left + 1.55; x < right - 1.6; x += PHONE ? .6 : .44) {
                        const i = serial++, size = .9 + .2 * rnd(i, 3);
                        rows.push([x + .42 * rnd(i, 1), z + .41 * rnd(i, 2), 1.63 * size, rnd(i, 4) - 1,
                            (PHONE ? .96 : .77) * size, 12 + Math.floor(4 * rnd(i, 5)), 0]);
                    }
                }
            }
            for (const [a, b] of crossing) {
                for (const [x, dir] of [[a, -1], [b, 1]]) {
                    for (let j = 0; j < (PHONE ? 41 : 72); j++) {
                        const i = 60000 + x * 101 + j;
                        rows.push([x + dir * rnd(i, 1) * 2.12, rnd(i, 2) * 4.12 - 2.03, .22,
                            rnd(i, 4) - 1, .56 + .42 * rnd(i, 6), 8 + j % 2, 0]);
                    }
                }
                if (a === campGap[1]) {
                    for (let j = 0; j < 90; j++) {
                        const i = 80000 + j, sign = j % 2 ? 1 : -1;
                        rows.push([MERCHANT.x / 20 + sign * (1.9 + rnd(i, 1) * 1.32), -3.6 + 4.4 * rnd(i, 2),
                            .21 + .57 * rnd(i, 3), rnd(i, 4) - 1, .56, 8 + j % 2, 0]);
                    }
                }
                let rearId = 120000 + a * 271;
                for (let z = -2.14; z > -6.8; z -= PHONE ? .55 : .39) {
                    const dx = PHONE ? .52 : .39;
                    for (let x = a - 1.6; x < b + 1.6; x += dx) {
                        const i = rearId++, size = .85 + .3 * rnd(i, 3);
                        rows.push([x + dx * rnd(i, 1), z - dx * rnd(i, 2),
                            (1.84 - .065 * (-z - 2)) * size, rnd(i, 4) - 1,
                            (PHONE ? .94 : .75) * size, 12 + Math.floor(4 * rnd(i, 5)), 0]);
                    }
                }
                for (const side of [-1, 1]) {
                    const end = side < 0 ? a : b;
                    if (campGap.includes(end))
                        continue;
                    for (let j = 0; j < 46; j++) {
                        const i = 360000 + end * 100 + j;
                        rows.push([end + side * (.4 + j * .102), -2.02 - .57 * rnd(i, 2),
                            .31 + .35 * rnd(i, 3), rnd(i, 4) - 1, .59, 12 + j % 4, 0]);
                    }
                    for (let j = 0; j < 90; j++) {
                        const i = 350000 + end * 100 + j;
                        const x = end + side * (1.34 + 3.85 * rnd(i, 1));
                        const z = -2.04 - 3.23 * rnd(i, 2);
                        rows.push([x, z, 1.34 + .56 * rnd(i, 3), rnd(i, 4) - 1,
                            .77, 12 + Math.floor(4 * rnd(i, 5)), 0]);
                    }
                }
                for (let x = a - .6; x < b + .6; x += PHONE ? .46 : .34) {
                    const i = 10000 + Math.floor(x * 113);
                    rows.push([x, 8.48 + 1.25 * rnd(i, 2), .73 + .61 * rnd(i, 3),
                        rnd(i, 4) - 1, 1.24, 2 + i % 2, 0]);
                }
                for (let z = -2.12; z < 9.3;) {
                    const stems = z < 2.35;
                    const step = stems ? (PHONE ? .33 : .24) : (PHONE ? .61 : .46);
                    for (let x = a - 1.6; x < b + 1.6; x += step) {
                        const i = id++, size = .9 + .2 * rnd(i, 3);
                        rows.push([x + .91 * step * rnd(i, 1), z + .9 * step * rnd(i, 2),
                            (stems ? 1.83 : 1.63) * size, rnd(i, 4) - 1,
                            (stems ? (PHONE ? .59 : .46) : (PHONE ? .96 : .77)) * size,
                            12 + Math.floor(4 * rnd(i, 5)), 0]);
                    }
                    z += stems ? (PHONE ? .34 : .27) : (PHONE ? .55 : .41);
                }
            }
        }
        for (let z = -2.3; z > -72; z -= Math.min(4, .54 - z * .058)) {
            if (z < lo || z >= hi)
                continue;
            row(z, 1.48, 1.46 - z * .023, 2);
            if (z > (PHONE ? -6 : -17))
                row(z + .2, 1.64, 1.74, 10, 1);
        }
        if (PHONE) {
            let i = 110000, rank = 0;
            for (let z = -5; z > -53; z -= 1.12 - .024 * z) {
                if (z < lo || z >= hi)
                    continue;
                const span = z < -28 ? 240 : z < -12 ? 144 : 84;
                const width = 1.96 - .034 * z, n = Math.ceil(span / (width * .72));
                const fill = z < -12 && rank++ % 2 ? 2 : 0;
                for (let j = 0; j < n; j++, i++)
                    rows.push([(j + rnd(i, 1) * .86) * span / n, z - .95 * rnd(i, 2), 1.58 + .46 * rnd(i, 3), -2 + rnd(i, 4), width, 2 + i % 2, fill]);
            }
        }
        if (hi > 0) {
            const fixed = rows.filter(r => r[3] >= -1 && r[3] < 0);
            crossing.forEach(([a, b], j) => {
                const left = j === 1 ? campGap[0] + 2.5 : a - 5.2;
                const right = j === 0 ? campGap[0] + 2.5 : b + 5.2;
                const mesh = add(fixed.filter(r => r[0] >= left && r[0] < right), [lo, hi], true);
                batches.push({ mesh, left, right });
            });
            add(rows.filter(r => r[3] < -1 || r[3] >= 0), [lo, hi]);
        }
        else
            add(rows, [lo, hi]);
    }
    scene.add(W.grass = group);
    W.thick = k => {
        for (const m of group.children) {
            const { all, base, sprays } = m.userData;
            const density = PHONE ? k / .667 : k;
            m.geometry.instanceCount = Math.min(all, Math.round(base + sprays * Math.min(1, density * 1.6)
                + (all - base - sprays) * T.MathUtils.smoothstep(density, .48, 1)));
        }
    };
    W.graze = (x, near = 99) => {
        for (const { mesh, left, right } of batches)
            mesh.visible = x + near + 3 > left && x - near - 3 < right;
    };
    W.roundField = middle => {
        const ring = crop(scene, atlas, common), rows = [];
        let i = 0;
        for (let z = 74; z > middle - 93; z -= 1.07) {
            for (let x = -93; x < 93; x += 1.36) {
                i++;
                const a = x + rnd(i, 12) * 1.12, b = z + rnd(i, 11) * .85 + .46 * Math.sin(x * .52);
                const r = Math.hypot(a, b - middle);
                if (r < 22.5 || r > 92 || (b > -2.25 && b < 8.9))
                    continue;
                const size = .85 + .36 * rnd(i, 22);
                const hem = r < 25 || b > -4.3 && b < 11;
                const thin = PHONE && r > 48 && !hem;
                if (thin && rnd(i, 31) < .45)
                    continue;
                rows.push([a, b, (1.13 + .39 * rnd(i, 15)) * size, 2 + rnd(i, 14), (thin ? 2.75 : 2.13) * size, hem ? i % 2 : 2 + i % 2, 0]);
                if (hem)
                    rows.push([a - .48, b + .25, .82 * size, 2 + rnd(i, 17), 1.38 * size, 10 + i % 2, 0]);
            }
        }
        if (!PHONE) {
            ring.add(rows);
            ring.group.userData.turn = () => { };
            return ring.group;
        }
        const PIES = 12, pieces = Array.from({ length: PIES * 2 }, () => []);
        for (const r of rows) {
            const x = r[0], z = r[1] - middle, pie = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * PIES) % PIES;
            pieces[pie + (Math.hypot(x, z) > 48 ? PIES : 0)].push(r);
        }
        const homes = [];
        for (const piece of pieces)
            if (piece.length) {
                const o = ring.add(piece), box = new T.Box3();
                for (const [x, z, h] of piece) {
                    box.expandByPoint(new T.Vector3(x, -2, z));
                    box.expandByPoint(new T.Vector3(x, h * 1.3, z));
                }
                const ball = o.geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
                ball.radius += 3;
                homes.push([ball.center, ball.center.x]);
                o.frustumCulled = true;
            }
        ring.group.userData.turn = () => { for (const [c, x] of homes)
            c.x = x + shared.uStageX.value; };
        return ring.group;
    };
}
const soilTracks = {};
export function soil(s, common) {
    s.uniforms.straw = { value: litter };
    Object.assign(s.uniforms, soilTracks, { lift });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vW;uniform sampler2D straw,tracks;uniform float trackCentre;
    uniform float uTownL,uTownR,uTime,uNight,uWind,lift,uStageX;
    ${common} ${wind}`)
        .replace('#include <color_fragment>', `
      vec2 q=vW.xz;
      // Hide the distant plain under the outer rows before it crosses the woods.
      if(lift>.02 && length(q-vec2(uStageX,-16.))>82.)discard;
      float z=abs(q.y);
      float n=vn(q*vec2(.31,.52));
      float v=texture2D(straw,q*vec2(.17,.24)).r;
      float way=(1.-smoothstep(1.79,3.18,z))*
        smoothstep(-2.3,.3,${boundary}+.64*(v-.5));
      float cut=mownAt(q.x)*smoothstep(10.,17.,z)*(1.-smoothstep(17.,20.,z))*step(q.y,-1.96);
      float town=smoothstep(-3.,2.,min(q.x-uTownL,uTownR-q.x)+n*1.8)
        *smoothstep(-15.,-10.,q.y)*(1.-smoothstep(-4.,.25,q.y));
      float stone=smoothstep(-.42,.42,${insideGL(STONES.map(pair => pair.map(v => v / 20)))}+n*.38)*way;
      vec3 dirt=mix(vec3(.172,.073,.028),vec3(.38,.206,.078),n);
      dirt=mix(dirt,vec3(.18,.168,.135)*(.78+.36*n),stone);
      // Sun-dried chaff around the camp, dark soil between the standing rows.
      float camp=smoothstep(53.,56.,q.x)*(1.-smoothstep(69.,72.,q.x))
        *(1.-smoothstep(3.2,5.6,z))*(1.-smoothstep(2.,3.3,q.y));
      dirt+=max(way,camp)*vec3(.34,.26,.12);
      float pressed=0.;
      if(way>0. && abs(q.x-trackCentre)<${trackWidth / 2 - .5}){
        vec4 mark=texture2D(tracks,vec2((q.x-trackCentre)/${trackWidth}.,q.y/12.)+.5);
        pressed=max(mark.r,mark.a)*way*(1.-camp)*(1.-inTown(q.x));
        dirt=mix(dirt,vec3(.211,.099,.034)*(.79+n),pressed);
      }
      vec3 earth=dirt+vec3(.85,.51,.20)*v*v*mix(.68,2.7,way);
      earth+=vec3(.32,.23,.112)*(1.-smoothstep(2.,5.,z))*(1.-way);
      float scuff=0.;
      if(camp>0.){
        // Worn earth between the tents, heel and toe impressions offset
        // to either side of a wandering line. Straw collects at the rim.
        float grit=vn(q*6.4);
        float rim=smoothstep(.82,2.65,z+.54*(grit-.5));
        float stepId=floor(q.x*1.72);
        vec2 boot=vec2(fract(q.x*1.72)-.5,q.y-.24*sin(q.x*1.84)
          -.32*mod(stepId,2.)-.13*h21(vec2(stepId,5.)));
        boot.y+=boot.x*(mod(stepId,2.)-.5)*.24;
        float printD=min(length((boot-vec2(.084,0.))*vec2(4.5,10.)),
          length((boot+vec2(.19,0.))*vec2(9.,13.)));
        float tread=(1.-smoothstep(.64,1.34,printD+.38*(grit-.5)))*(.23+.32*n);
        float strawBits=smoothstep(.21,.64,v);
        scuff=camp*(.56*tread+.09*rim*rim)*(1.-.6*strawBits);
        earth=mix(earth,vec3(.977,.642,.279)*(.73+.32*n+.34*grit)
          *(1.-.30*rim-tread)+vec3(.93,.68,.31)*strawBits*(.55+rim),camp);
      }
      if(cut>0.){
        float row=texture2D(straw,q*vec2(.19,.28),-.5).b;
        earth=mix(earth,vec3(.327,.166,.068)*(.72+.6*n)+vec3(.96,.65,.23)*(row+.52*v*v),cut);
      }
      float covered=smoothstep(-1.3,.28,${insideGL(banks)}+.48*(n-.5));
      if(q.y>1.15 && covered>0.){
        float bend=.21*sin(1.38*q.x+.39*q.y)+.12*sin(.7*q.x-1.42*q.y);
        vec2 row=vec2(q.x+.23*q.y,q.y-bend);
        float bits=texture2D(straw,row*vec2(.16,.29)).b;
        float rim=smoothstep(1.44,2.77,q.y-bend+.65*(n-.5));
        // A pair of narrow, broken wheel ruts crosses the drills obliquely.
        float wheel=abs(abs(mod(q.x-.71*q.y+.14*bend,9.7)-4.85)-.62);
        float rut=(1.-smoothstep(.034,.145,wheel))*(.24+.27*n);
        vec3 soil=vec3(.435,.24,.093)*(.71+.51*n+.57*v);
        soil+=vec3(.68,.46,.17)*(bits+.52*v*v);
        earth=mix(earth,soil*(1.-rut),covered*rim*inTown(q.x));
      }
      earth=mix(earth,vec3(.745,.51,.212)*(.64+n*.45+v),town);
      float g=breeze(q);
      vec3 gold=mix(vec3(.73,.377,.067),vec3(.99,.647,.18),.44*n+.36*g+.18+v*.45);
      vec3 field=mix(earth,gold,smoothstep(12.,34.,z)*(1.-cut));
      field=mix(field,vec3(.24,.325,.075)*(.74+.4*n),smoothstep(67.,90.,z));
      // Shade falls from the root mat onto a quiet, crumbling bank.
      if(q.y>3.3&&q.y<5.){
        float slope=clamp((-vW.y-.31)*2.65,0.,1.);
        float bank=textureLod(straw,vec2(q.x*.135,.99-.84*slope),1.15).g;
        float edge=smoothstep(.03,.41,slope+.18*vn(vec2(q.x*3.7,slope)));
        vec3 face=mix(vec3(.091,.036,.012),vec3(.296,.15,.062),edge)*(.78+.36*n)*(.07+bank*1.82);
        field=mix(face,field,covered);
      }
      field*=mix(vec3(.86,.78,.79),vec3(1.02,1.,.94),pool(q));
      diffuseColor.rgb=field;`).replace('#include <opaque_fragment>', `
        // A little reflected straw light between the drills, including in cast shade.
        outgoingLight=mix(outgoingLight,max(outgoingLight,earth*mix(vec3(.72,.6,.51),vec3(1.13,1.04,.89),camp)),max(cut,.81*camp)*(1.-uNight));
        // The trodden path catches bounced gold under the shade of the trees.
        outgoingLight=max(outgoingLight,vec3(.485,.324,.178)*way*(1.-camp)*(1.-uNight)*(.46+.55*n+.58*v+.33*min(1.,outgoingLight.r*3.)));
        outgoingLight*=mix(vec3(1.),vec3(.53,.44,.32),pressed*(1.-uNight));
        // Retain the fine straw pattern even where sun and bounce reach the cap.
        outgoingLight=min(outgoingLight,vec3(1.,.76,.36)*(1.+camp*(.4*v+.12*n-.13)));
        outgoingLight*=1.-scuff;
        #include <opaque_fragment>`);
}
function tracks(uniforms, W) {
    const hit = new WeakSet(), next = new WeakMap();
    let airborne = false, dodging = false;
    const gait = new T.Vector4(1, 0, 0, 0), burst = new T.Vector4(0, 0, 9, 0);
    uniforms.gait = { value: gait };
    uniforms.burst = { value: burst };
    const impacts = new T.Vector4(0, 0, 0, 0);
    uniforms.impactShade = { value: impacts };
    const recovery = uniforms.recovery = { value: 1 };
    function impact(a, z) {
        if (hit.has(a))
            return;
        hit.add(a);
        if (a.y > 295)
            W.throwStraw(a.x / 20, z, 4, 0);
    }
    const width = trackWidth * cells, height = 12 * cells, data = new Uint8Array(width * height * 4);
    const texture = new T.DataTexture(data, width, height);
    texture.magFilter = texture.minFilter = T.LinearFilter;
    texture.needsUpdate = true;
    const centre = uniforms.trackCentre = { value: 0 };
    uniforms.tracks = { value: texture };
    const pixels = new Uint32Array(data.buffer), last = PHONE ? new Uint32Array(pixels.length) : null;
    const neutral = new Uint32Array(new Uint8Array([0, 128, 128, 0]).buffer)[0];
    pixels.fill(neutral);
    const angle = new Float32Array(pixels.length), velocity = new Float32Array(pixels.length);
    const lay = new Float32Array(pixels.length);
    const drive = new Float32Array(pixels.length), prior = new Float32Array(pixels.length);
    const modes = Array.from({ length: 23 }, (_, i) => ({ w: 11.7 / (1 + .15 * Math.cos(i * 2 * Math.PI / 23)) }));
    const lo = (height / 2 - 2 * cells) * width, hi = (height / 2 + 2 * cells) * width;
    function reachAt(x) {
        if (x <= uniforms.harvest.value)
            return 0;
        return T.MathUtils.smoothstep(Math.min(margin(x) + .75, Math.abs(x - MERCHANT.x / 20) - 1.96, Math.abs(x - CAMP / 20) - 7.35, Math.abs(x - CHESTS[0].x / 20) - .54), 0, .74);
    }
    function escort(x, z, contact, face) {
        const mid = (x - centre.value) * cells + width / 2 - .5, radius = 3.45 * cells;
        for (let i = Math.max(0, Math.ceil(mid - radius)); i <= Math.min(width - 1, mid + radius); i++) {
            const d = (i - mid) / radius, b = 4 * i + 2;
            data[b] = Math.max(data[b], 128 + Math.round(127 * contact * (1 - d * d)));
        }
        const u = mid + .81 * face * cells, v = z * cells + height / 2 - .5;
        const rx = 1.28 * cells, rz = 2.81 * cells;
        for (let j = lo / width; j < hi / width; j++) {
            const dz = (j - v) / rz;
            for (let i = Math.max(0, Math.ceil(u - rx)); i <= Math.min(width - 1, u + rx); i++) {
                const dx = (i - u) / rx, t = Math.min(1, 1.21 * (1 - dx * dx - dz * dz));
                if (t <= 0)
                    continue;
                const b = 4 * (i + j * width) + 2;
                data[b] = Math.max(data[b], 128 + Math.round(127 * contact * t * t * (3 - 2 * t)));
            }
        }
    }
    let stride = 0;
    let decay = 0, elapsed = 0, empty = true, swinging = false;
    function stamp(x, z, rx, rz, force, dir = 0, live = false, falloff = 1.56) {
        if (!force || x + rx <= uniforms.harvest.value && x - rx >= shared.uTownL.value)
            return;
        if (Math.abs(x - centre.value) > trackWidth / 2 + rx || Math.abs(z) > 6 + rz)
            return;
        x = (x - centre.value) * cells + width / 2 - .5;
        z = z * cells + height / 2 - .5;
        rx *= cells;
        rz *= cells;
        for (let j = Math.max(0, Math.ceil(z - rz)); j <= Math.min(height - 1, z + rz); j++) {
            const dz = (j - z) / rz, edge = rx * Math.sqrt(Math.max(0, 1 - dz * dz));
            const end = Math.min(width - 1, x + edge);
            for (let i = Math.max(0, Math.ceil(x - edge)); i <= end; i++) {
                const dx = (i - x) / rx, a = 4 * (i + j * width);
                const t = Math.min(1, (1 - dx * dx - dz * dz) * falloff);
                if (t <= 0)
                    continue;
                const v = Math.round(255 * force * t * t * (3 - 2 * t));
                const cell = a >> 2;
                const bend = dir * v / 255;
                if (Math.abs(bend) > Math.abs(drive[cell])) {
                    drive[cell] = bend;
                    swinging = true;
                }
                if (live)
                    data[a + 3] = Math.max(data[a + 3], v);
                if (v > 0 && v >= data[a]) {
                    empty = false;
                    data[a] = v;
                    if (cell >= lo && cell < hi && v > 165 && dir)
                        lay[cell] = Math.sign(dir);
                    if (cell < lo || cell >= hi)
                        data[a + 2] = 128 + Math.max(-125, Math.min(125, dz * 220));
                }
            }
        }
    }
    return (dt, actors) => {
        const left = shared.uCam.value - trackWidth / 2 - 1;
        const sheltered = left >= shared.uTownL.value && left + trackWidth + 2 <= uniforms.harvest.value;
        if ((stage.on && stage.lift > .02) || sheltered) {
            if (centre.value !== -1024) {
                centre.value = -1024;
                pixels.fill(neutral);
                angle.fill(0);
                velocity.fill(0);
                prior.fill(0);
                lay.fill(0);
                last?.fill(0);
                drive.fill(0);
                swinging = false;
                gait.w = 0;
                impacts.set(0, 0, 0, 0);
                burst.z = 9;
                empty = true;
                texture.needsUpdate = true;
            }
            W.airborne();
            return;
        }
        elapsed += dt;
        if (PHONE && margin(shared.uCam.value) < -16 && elapsed < 1 / 26 && Math.abs(shared.uCam.value - centre.value) < .6) {
            W.airborne();
            return;
        }
        dt = elapsed;
        elapsed = 0;
        const dx = Math.round((shared.uCam.value - centre.value) * cells);
        centre.value += dx / cells;
        if (dx && !empty) {
            for (const row of [pixels, angle, velocity, prior, lay]) {
                const blank = row === pixels ? neutral : 0;
                if (Math.abs(dx) >= width)
                    row.fill(blank);
                else
                    for (let j = 0; j < height; j++) {
                        const a = j * width, b = a + width;
                        if (dx > 0) {
                            row.copyWithin(a, a + dx, b);
                            row.fill(blank, b - dx, b);
                        }
                        else {
                            row.copyWithin(a - dx, a, b + dx);
                            row.fill(blank, a, a - dx);
                        }
                    }
            }
            if (Math.abs(dx) >= width)
                empty = true;
        }
        if (swinging)
            drive.fill(0);
        decay += dt * 34;
        const drop = Math.floor(decay);
        decay -= drop;
        if (!empty && drop)
            for (let i = 0; i < data.length; i += 4) {
                if (data[i])
                    data[i] = Math.max(0, data[i] - drop);
            }
        const nearby = margin(centre.value) > -trackWidth / 2 - 6;
        if (!empty)
            for (let i = 3; i < data.length; i += 4)
                data[i] = Math.max(0, data[i] - Math.ceil(dt * 1080));
        if (!empty)
            for (let i = 2; i < width * 4; i += 4)
                data[i] = Math.max(128, data[i] - Math.ceil(dt * 160));
        if (!empty)
            for (let i = lo * 4 + 2; i < hi * 4; i += 4)
                data[i] = Math.max(128, data[i] - Math.ceil(dt * 1200));
        const hero = shared.uPlayer.value;
        const ease = 1 - Math.exp(-dt * 8);
        gait.x += (p.face - gait.x) * ease;
        gait.y += (p.vx / 235 - gait.y) * ease;
        gait.z = Math.sin(p.run * .164) * gait.y;
        const reach = reachAt(hero.x);
        recovery.value += ((p.hurt > 0 ? .09 : 1) - recovery.value) * ease;
        gait.w = reach * (.94 + .06 * Math.min(1, Math.abs(gait.y) * 3));
        burst.z += dt;
        if ((p.dodge > 0 && !dodging && hero.y < .5) || (airborne && p.ground && hero.y < .5)) {
            const dir = p.dodge > 0 ? p.dodgeDir : 0;
            if (margin(hero.x) > -1)
                burst.set(hero.x, hero.z, 0, dir);
            W.throwStraw(hero.x, hero.z, margin(hero.x) > -1 ? 22 : 8, dir);
        }
        airborne = !p.ground;
        dodging = p.dodge > 0;
        if (nearby && margin(hero.x) > -2 && hero.y < .52) {
            const speed = Math.min(1, Math.abs(gait.y));
            const touch = reach * (1 - T.MathUtils.smoothstep(hero.y, 0, .52));
            const push = gait.x * (.74 + .22 * speed) * Math.min(1, speed * 6) + .07 * gait.z;
            stamp(hero.x + .29 * gait.x, hero.z - .12, 1.05, 1.08, (.94 + .06 * speed) * touch, .23 * push);
            const shoulder = gait.x * Math.min(1, speed * 6) * (.74 + .22 * speed);
            stamp(hero.x + .06 * gait.x, hero.z, .65, 4.24, .16 * touch, shoulder * 6.25, false, 1.32);
            if (p.ground) {
                stride += dt * Math.abs(p.vx) / 20;
                if (stride >= 3.55) {
                    stride -= 3.55;
                    W.throwStraw(hero.x, hero.z, speed > .82 ? 6 : 3, -gait.x * .57);
                }
            }
        }
        impacts.z *= Math.exp(-dt * 12);
        impacts.w *= Math.exp(-dt * 12);
        const overhead = T.MathUtils.smoothstep(margin(hero.x), 0, 6);
        let blows = 0;
        for (const [who, a] of actors) {
            const heavy = who.kind === 'redmane' || who.kind === 'drumox', calf = who.kind === 'yearling';
            const { x, y, z } = a.root.position;
            if (heavy && who.mode === 'act' && (next.get(who) || 0) < shared.uTime.value) {
                W.throwStraw(x - who.face, z, 5, who.face);
                next.set(who, shared.uTime.value + .095);
            }
            if (!nearby || x + 10 < uniforms.harvest.value || margin(x) < (heavy ? -9 : -3) || y > .64)
                continue;
            if ((heavy || calf) && who.flash > 0 && blows < 2) {
                impacts.setComponent(blows, x);
                impacts.setComponent(blows + 2, Math.min(1, a.flash.w * 1.7));
                blows++;
            }
            if (heavy) {
                const end = who.held ? who.held.x / 20 : x - who.face * MOBS[who.kind].rein / 20;
                for (let l = 1; l < Math.abs(end - x) + .65; l += 1.2)
                    stamp(x + Math.sign(end - x) * l, .81, 1.67, 1.98, 1, 0, true);
            }
            if (heavy || calf)
                stamp(x, z + .46, heavy ? 3.5 : 2.13, heavy ? 3.43 : 2.7, 1, who.face || 0, true);
            else {
                const contact = reachAt(x);
                if (!contact)
                    continue;
                escort(x, -.42, contact, who.face || 0);
                stamp(x, z + 1.02 - .47 * overhead, 2.1, 1.36 + .44 * overhead, contact * (.83 + .11 * overhead), (.16 + .38 * overhead) * (who.face || 0), true, 1.08);
            }
            if (!heavy && margin(x) > -1)
                stamp(x, 1.42 - .14 * overhead, calf ? 1.81 : 2.06, calf ? 2.36 : 1.78, calf ? .97 : .82 * reachAt(x), (calf ? 1 : .23) * (who.face || 0), true, calf ? 1.56 : 1.08);
            if (calf)
                stamp(x + who.face * 1.35, z, .88, 1.18, .67 + .14 * Math.sin(shared.uTime.value * 22), who.face);
        }
        if (boss.mode !== 'fallen' && !stage.on && margin(boss.x / 20) > 0)
            stamp(boss.x / 20, 0, 4.6, 6, 1, boss.face || 0, true);
        if (!stage.on && nearby && boss.mode !== 'fallen')
            for (const zone of dangerZones()) {
                for (let x = (zone.x - zone.w) / 20; x <= (zone.x + zone.w) / 20 + .9; x += 1)
                    if (margin(x) > -1)
                        stamp(x, .45, 1.75, 3.8, 1, 0, true);
            }
        for (const c of coins)
            stamp(c.x / 20, .94, 1.25, 2.6, 1, 0, true);
        for (const c of chests)
            if (c.y >= 300 && margin(c.x / 20) < 0)
                stamp(c.x / 20, 0, 1.76, 3.8, 1, 0, true);
        for (const a of arrows)
            if (a.mode === 'fly' && a.y > 265 && margin(a.x / 20) > 0)
                stamp(a.x / 20, 0, .92, .46, .51, Math.sign(a.vx));
            else if (a.mode === 'planted' || a.mode === 'stuck' && a.rests) {
                stamp(a.x / 20, .9, 1.42, 2.8, 1, 0, true);
                impact(a, .9);
            }
        for (const a of fallen) {
            stamp(a.x / 20, 0, 1, 3, 1);
            impact(a, 0);
        }
        if (swinging) {
            swinging = false;
            const load = 1 - Math.exp(-dt * 44), loss = 1.20, e = Math.exp(-loss * dt);
            for (const mode of modes) {
                mode.cs = e * Math.cos(mode.w * dt);
                mode.sn = e * Math.sin(mode.w * dt) / mode.w;
            }
            for (let j = 0; j < angle.length; j++) {
                const a = angle[j], v = velocity[j], d = drive[j], prev = prior[j];
                prior[j] = d;
                if (!(a || v || d || lay[j]))
                    continue;
                if (d && (d * prev <= 0 || Math.abs(d) >= Math.abs(prev))) {
                    angle[j] = a + (d - a) * load;
                    velocity[j] = 0;
                }
                else {
                    const seed = (j % width + Math.round(centre.value * cells)) * 2 + Math.floor(j / width) * 3;
                    const { w, cs, sn } = modes[Math.abs(seed) % modes.length];
                    angle[j] = a * cs + (v + loss * a) * sn;
                    velocity[j] = v * cs - ((w * w + loss * loss) * a + loss * v) * sn;
                    if (Math.abs(a) + Math.abs(v) * .1 < .003 && !d)
                        angle[j] = velocity[j] = 0;
                }
                if (angle[j] || velocity[j] || d)
                    swinging = true;
                const held = T.MathUtils.smoothstep(data[j * 4], 176, 251);
                if (!held)
                    lay[j] = 0;
                if (lay[j])
                    swinging = true;
                const shift = held * lay[j] * (37 - 33 * Math.abs(angle[j]));
                data[j * 4 + 1] = Math.max(1, Math.min(255, Math.round(128 + 110 * angle[j] + shift)));
            }
        }
        if (empty && Math.abs(dx) < width) {
            W.airborne();
            return;
        }
        if (!last)
            texture.needsUpdate = true;
        else
            for (let i = 0; i < pixels.length; i++) {
                if (pixels[i] === last[i])
                    continue;
                last.set(pixels);
                texture.needsUpdate = true;
                break;
            }
        W.airborne();
    };
}
export function chaff(W, scene) {
    const count = 48, starts = new Float32Array(count * 3), toss = new Float32Array(count * 4);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(starts, 3));
    g.setAttribute('toss', new T.BufferAttribute(toss, 4));
    const mat = new T.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { ...shared, high: { value: 720 } },
        vertexShader: `
      uniform float high,uTime; attribute vec4 toss; varying vec3 spin;
      void main(){
        float t=uTime-toss.w,k=toss.z;
        vec3 p=position+vec3(toss.x,toss.y-4.1*t,k-.5)*t;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float a=k*47.+t*(7.+5.*k);
        spin=vec3(cos(a),sin(a),k);
        gl_PointSize=high*(.092+.24*k)*projectionMatrix[1][1]*.5/max(1.,-v.z);
        if(k==0.||t<0.||t>1.48||p.y<.03)gl_Position=vec4(2.,2.,2.,1.);
      }`,
        fragmentShader: `
      uniform vec3 uSunCol;uniform float uNight;varying vec3 spin;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float x=dot(p,spin.xy),y=dot(p,vec2(-spin.y,spin.x));
        float w=spin.z>.79?.117+.03*cos(42.*x):.055;
        float a=1.-smoothstep(.72,1.,abs(x)*1.95+y*y/(w*w));
        gl_FragColor=vec4(vec3(.35,.22,.07)+uSunCol*vec3(1.13,.91,.44),a*(.94-uNight*.38));
      }`
    });
    const mesh = W.motes = new T.Points(g, mat);
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    scene.add(mesh);
    let seed = 0;
    mesh.visible = false;
    let last = -Infinity;
    W.airborne = () => { mesh.visible = shared.uTime.value >= last && shared.uTime.value - last < 1.5; };
    W.throwStraw = (x, z, n, dir) => {
        if (x >= shared.uTownL.value && x <= shared.uTownR.value)
            return;
        last = shared.uTime.value;
        for (let i = 0; i < n; i++) {
            const j = seed++ % count;
            starts.set([x + rnd(seed, 4) * .52 - .26, .61, z + .28], 3 * j);
            toss.set([6 * rnd(seed, 1) - 3 + dir * 1.82, 4.35 + 1.78 * rnd(seed, 2), rnd(seed, 3), shared.uTime.value], 4 * j);
        }
        g.attributes.position.needsUpdate = g.attributes.toss.needsUpdate = true;
    };
}
export function distance(scene, sky, vault, W) {
    const vertices = [], uv = [], indices = [];
    for (const [i, z] of [91, 153, 206].entries()) {
        const n = vertices.length / 3, h = [24, 35, 36][i], y = -2.7;
        for (const dy of [-1, 0, 1])
            for (const x of [-520, 780]) {
                vertices.push(x, y + h * dy, -z);
                uv.push(x / [286, 340, 355][i] + .19 * i, (2 - i + .015 + Math.max(0, dy) * .97) / 3);
            }
        indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3, n + 2, n + 3, n + 4, n + 4, n + 3, n + 5);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    woods.wrapS = T.RepeatWrapping;
    woods.colorSpace = T.SRGBColorSpace;
    const mat = new T.ShaderMaterial({ alphaToCoverage: !PHONE, uniforms: { ...shared, lift, storm, horizon: sky.u.low, trees: { value: woods }, air: vault.haze },
        vertexShader: `varying vec2 v;varying float mist;uniform float lift;
      void main(){
        v=uv;mist=mix(smoothstep(42.,213.,-position.z),1.,lift*.68);
        // Keep the nearest bank in front of the far edge of the rotating plain.
        float drop=mix(3.2,6.,smoothstep(91.,178.,-position.z));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position-vec3(0.,drop,-17.*step(-92.,position.z))*lift,1.);
      }`,
        fragmentShader: `uniform sampler2D trees;uniform vec3 air,uSunCol,horizon;uniform float storm;
      uniform float uNight;varying float mist;varying vec2 v;
      void main(){
        vec4 tree=texture2D(trees,v);
        if(tree.a<${PHONE ? '.43' : '.19'}) discard;
        vec3 c=tree.rgb*(mix(vec3(.32,.44,.55),vec3(.08,.14,.21),uNight)+.55*uSunCol);
        float value=dot(tree.rgb,vec3(.27,.58,.15));
        vec3 dusk=air*(.39+value)+horizon*(.06+.36*mist)*value;
        c=mix(c,dusk,uNight);
        c=mix(mix(c,air,.09+.56*mist),mix(air,horizon,.11+value*.76)*(.53+.45*mist),storm);
        gl_FragColor=vec4(c,smoothstep(.17,.61,tree.a));
      }`
    });
    const m = new T.Mesh(geo, mat);
    m.userData.rear3 = true;
    m.layers.set(1);
    scene.add(W.woods = m);
    vault.amount.value.set(.78, .97);
    vault.group.scale.y = .48;
    slimRoof(vault.group);
    const day = { value: 1 }, airDay = { value: 1 };
    const skyMat = sky.mesh.material = sky.mesh.material.clone();
    skyMat.uniforms = sky.u;
    skyMat.uniforms.plainDay = day;
    skyMat.uniforms.airDay = airDay;
    skyMat.fragmentShader = 'uniform float plainDay,airDay;\n' + skyMat.fragmentShader.replace('if(q.y>0.){', `
    if(plainDay>.001){
      vec2 uv=q.xz/(y+.32)*2.34+vec2(.002*t,1.);
      float n=fb(uv+fb(uv*1.6)*.51);
      float bank=smoothstep(.51,.589,n)*smoothstep(.035,.13,y);
      vec3 blue=mix(vec3(.40,.647,.87),vec3(.115,.357,.74),smoothstep(.02,.4,y));
      vec3 billow=mix(vec3(.51,.647,.825),vec3(1.,.98,.91),smoothstep(.53,.73,n+.04));
      c=mix(c,mix(blue,billow,.97*bank),plainDay);
    }
    if(q.y>0. && plainDay<1.){`).replace('c=mix(c,cc,k*', 'c=mix(c,cc,(1.-plainDay)*k*')
        .replace('return c;}', 'return mix(c,low,.51*airDay*smoothstep(.025,.316,y));}');
    const blue = new T.Color('#93bbe2');
    return L => {
        lift.value = stage.on ? stage.lift : 0;
        storm.value = stage.on ? stage.storm : 0;
        airDay.value = (1 - storm.value) * (1 - T.MathUtils.smoothstep(L, 0, 1));
        day.value = airDay.value * T.MathUtils.smoothstep(sky.u.sunD.value.y, .086, .16);
        vault.top.value.lerp(blue, day.value * .8);
        vault.haze.value.lerp(blue, day.value * .58);
    };
}
function slimRoof(group) {
    const done = new Set();
    group.traverse(o => {
        if (!o.isMesh)
            return;
        const pos = o.geometry.attributes.position;
        if (done.has(pos))
            return;
        done.add(pos);
        if (pos.getY(0) * 784 < 130)
            return;
        for (let i = 1; i < pos.count; i++)
            if (pos.getY(i) * 784 < 130)
                return;
        const step = Math.PI / 18;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i) - .5, z = pos.getZ(i) - .5, y = pos.getY(i) * 784;
            const a = Math.atan2(x, z), r = Math.hypot(x, z) * 784;
            const mid = (Math.floor(a / step) + .5) * step;
            const hoop = Math.abs(Math.sin(36 * a)) < .01;
            const u = hoop ? a : mid + .53 * (a - mid);
            const [radius, h] = r > 345 ? [373, 134] : r > 270 ? [320, 172] : r > 190 ? [230, 200] : [150, 208];
            const width = (radius + (r - radius) * .61) / 784;
            pos.setXYZ(i, .5 + Math.sin(u) * width, (h + (y - h) * .61) / 784, .5 + Math.cos(u) * width);
        }
        pos.needsUpdate = true;
    });
}
