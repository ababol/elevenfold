// Everything the canvas draws. Order of one picture: floors, letters, what the instrument draws, musicians -> all of it copied once -> engraved or in colour -> Sella, cage, lock, arrow on top.
import * as T from 'three';
import {GLYPH, PICS, TONE} from './data.js';
const RINGS = ['#e07f3a', '#f7ad4e', '#ffdf98'], CREAM = '#ffedcc', INK = '#14171b';
const V = 'varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}';
const NOISE = `float h1(float x){return fract(sin(x*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}`;
/** where a picture lies: the css pixels of the screen -> its own 0..1 */
const PLACE = `uniform vec4 uRect;uniform vec4 uUv;uniform vec2 uPar;uniform sampler2D tDepth;
vec2 place(vec2 p){vec2 q=(p-uRect.xy)/uRect.zw;return uUv.xy+q*uUv.zw;}float deep(vec2 uv){return texture2D(tDepth,vec2(uv.x,1.-uv.y)).r;}`;
const quad = new T.PlaneGeometry(1, 1).translate(.5, .5, 0), grid = new T.PlaneGeometry(1, 1, 16, 12);
const mat = (vertexShader, fragmentShader, uniforms, o = {}) => new T.ShaderMaterial({vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...o});
const OVER = {transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor}; // colour over, the depth in alpha stays
const ONLYDEEP = {transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor};
const v2 = (x = 0, y = 0) => ({value: new T.Vector2(x, y)}), v4 = () => ({value: new T.Vector4()}), f1 = (x = 0) => ({value: x}), col = c => new T.Color().setStyle(c, T.LinearSRGBColorSpace);

const PICTURE = `${NOISE}${PLACE}varying vec2 vP;uniform sampler2D tMap;uniform float uMode,uEnv,uT,uB,uShow,uCap;uniform vec2 uFrom;float corner(vec2 p,vec2 z){vec2 q=vec2(uCap>0.?p.x:z.x-p.x,p.y);return smoothstep(1.2,.5,length(q/vec2(max(z.x*.47,430.),max(z.y*.42,300.))));}
void main(){vec2 p=vP;float shade=1.;
 if(uMode==1.){float w=uRect.z/14.,f=p.x/w,k=abs(fract(f*.5)*2.-1.),o=.5+.5*uEnv;p.y+=(k-.5)*22.*(1.2-o);shade=mix(1.,.80+.34*k,.75*(1.25-o));p.x=uRect.x+uRect.z*.5+(p.x-uRect.x-uRect.z*.5)*(1.06-.05*o);}
 if(uMode==4.){float d=distance(p,uFrom),r=fract(uT*.75)*900.;for(int i=0;i<2;i++){float q=d-r-float(i)*-420.;p+=normalize(p-uFrom+.01)*sin(q*.06)*exp(-q*q*.0004)*10.*(.3+uEnv);}}
 if(uMode==7.){p.x+=sin(p.y*.006+uT*1.4)*7.*(.4+uEnv);}
 if(uMode==9.){p.x+=sin(p.y*.012+uT*.9)*5.;}
 vec2 uv=place(p);float d=deep(uv);uv+=uPar*(d-.45);d=deep(uv);uv=clamp(uv,.002,.998);vec3 c=texture2D(tMap,vec2(uv.x,1.-uv.y)).rgb*shade;
 float y=(p.y-uRect.y)/uRect.w;c=mix(c,vec3(.016,.09,.2),max(.60*smoothstep(.42,-.05,y),.62*corner(vP-uRect.xy,uRect.zw)));
 gl_FragColor=vec4(c,.08+d*.72);}`;
const CASTLE = `${NOISE}varying vec2 vP;uniform sampler2D tMap;uniform vec4 uRect,uBox;uniform float uT,uB,uShow;
void main(){vec2 q=(vP-uBox.xy)/uBox.zw;vec3 paper=vec3(.93);vec4 m=vec4(0.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)m=texture2D(tMap,vec2(q.x,1.-q.y));m.a*=uShow;
 vec3 sky=mix(vec3(.02,.35,.38),vec3(.95,.74,.47),smoothstep(.2,.95,(vP.y-uRect.y)/uRect.w));
 float l=(vP.y-uRect.y)/uRect.w;gl_FragColor=vec4(mix(sky,m.rgb/max(m.a,.001)*step(.001,m.a),m.a),m.a>.5?.5:.0);}`;
const FLAT = `varying vec2 vP;uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol,.85);}`;
const LAST = `varying vec2 vP;uniform vec4 uRect,uMoon;uniform float uEnv;
void main(){vec2 p=vP;float y=(p.y-uRect.y)/uRect.w;vec3 c=mix(vec3(.004,.24,.29),vec3(.02,.44,.44),smoothstep(0.,.50,y));c=mix(c,vec3(.95,.72,.46),smoothstep(.50,.88,y));float a=0.;
 vec2 m=p-uMoon.xy;float k=1.+.03*uEnv,R=uMoon.z,e=1.2;vec3 A=vec3(.878,.498,.227),B=vec3(.969,.678,.306),C=vec3(1.,.875,.596);
 float r=length(m)-R*k;c=mix(c,A,smoothstep(e,-e,r));c=mix(c,B,smoothstep(e,-e,length(m-vec2(0.,R*.06))-R*.75*(1.+.05*uEnv)));c=mix(c,C,smoothstep(e,-e,length(m-vec2(0.,R*.12))-R*.48*(1.+.09*uEnv)));if(r<0.)a=.12;
 float s=(p.x-uRect.x)/uRect.z;for(int i=0;i<4;i++){float f=float(i),yy=.66+.07*f+.018*sin(f*2.1),side=mod(f,2.);float q=side<.5?s:1.-s;float th=.030*max(0.,1.-q/(.30+.07*f));float dy=y-yy-(.03*q);if(q<.30+.07*f&&dy>-th&&dy<th*.5)c=mix(c,f<2.?vec3(.95,.45,.32):vec3(.96,.62,.46),.92);}
 gl_FragColor=vec4(c,a);}`;
const HALL = `varying vec2 vP;uniform sampler2D tMap;uniform vec4 uBox;uniform float uShow;void main(){vec2 q=(vP-uBox.xy)/uBox.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;vec4 h=texture2D(tMap,vec2(q.x,1.-q.y));gl_FragColor=vec4(h.rgb/max(h.a,.001),h.a*uShow);}`;
// The letters stand in the land: whatever is nearer than uDeep covers them.
const LETTER_V = `uniform vec4 uAt;uniform vec4 uMove;uniform float uMode,uEnv,uT,uI,uPull;uniform vec2 uFrom;varying vec2 vUv,vP;
void main(){vec2 q=position.xy;vUv=q+.5;vec2 s=uAt.zw*(1.+uMove.w);
 if(uMode==1.){float k=mod(uI,2.)<.5?1.:-1.;q.y+=q.x*k*.16*(1.2-uEnv);}
 if(uMode==7.){q.x+=sin(q.y*3.1+uT*3.)*.10*(.3+uEnv);q.y*=1.+.08*uEnv;}
 if(uMode==9.){q.x+=q.y*.32*uEnv;}
 if(uMode==3.){q.y+=sin(q.x*2.6+uI*1.7-uT*3.2)*.075*(.5+uEnv);q.x+=sin(q.y*2.+uT*1.3+uI)*.02;}
 if(uMode==0.||uMode==6.)q.y+=sin(q.x*3.14+1.57)*sin(uT*34.+uI)*uPull*.10;else q.y+=q.x*sin(uT*22.)*uPull*.18;
 float c=cos(uMove.z),n=sin(uMove.z);q*=s;q=vec2(q.x*c-q.y*n,q.x*n+q.y*c)+uAt.xy+uMove.xy;
 if(uMode==4.){float d=distance(q,uFrom);q+=normalize(q-uFrom+.01)*sin(d*.022-uT*5.)*7.*(.25+uEnv);}
 vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,0.,1.);}`;
const LETTER_F = `${NOISE}${PLACE}varying vec2 vUv,vP;uniform sampler2D tMap;uniform float uMode,uEnv,uT,uB,uDeep,uGlow,uPull,uI,uShow;
void main(){vec2 u=vUv;if(uMode==6.){float s=floor(u.y*9.);u.x+=(h1(s+floor(uB)*3.)-.5)*.34*uEnv*uEnv+sin(s*1.3+uT*30.)*.03*uPull;}
 if(u.x<0.||u.x>1.)discard;vec4 m=texture2D(tMap,vec2(u.x,1.-u.y));float d=deep(clamp(place(vP),0.,1.));float cover=smoothstep(uDeep+.015,uDeep-.015,d);
 vec3 c=m.rgb/max(m.a,.01);c=mix(c*vec3(.30,.47,.62),c,uGlow);gl_FragColor=vec4(c,m.a*cover*uShow);}`;
const HEAD_F = `varying vec2 vUv,vP;uniform sampler2D tMap;uniform float uShow,uLit;void main(){vec4 m=texture2D(tMap,vec2(vUv.x,1.-vUv.y));vec3 c=m.rgb/max(m.a,.01);gl_FragColor=vec4(c,m.a*uShow);}`;
// What each instrument draws in the air, in cream lines.
const TRACE = `${NOISE}varying vec2 vP;uniform vec4 uRect;uniform float uMode,uEnv,uT,uB,uShow,uCap;uniform vec2 uFrom;uniform float uPl[7];float corner(vec2 p,vec2 z){vec2 q=vec2(uCap>0.?p.x:z.x-p.x,p.y);return smoothstep(1.2,.5,length(q/vec2(max(z.x*.47,430.),max(z.y*.42,300.))));}
float ln(float d,float w){return smoothstep(w+.75,w-.75,abs(d));}
void main(){vec2 p=vP-uRect.xy;vec2 z=uRect.zw;float a=0.,W=z.x,H=z.y;vec3 c=vec3(1.,.929,.8);vec2 f=uFrom-uRect.xy;float bf=fract(uB);
 if(uMode==0.){for(int i=0;i<6;i++){float k=float(i),A=(uPl[i]*13.+uEnv*3.2*h1(k+floor(uB*2.)));float y=H*(.36+.066*k)+(p.x-W*.5)*-.02;y+=A*sin(3.14159*p.x/W)*sin(uT*(70.-k*6.))+A*.4*sin(6.2831*p.x/W)*sin(uT*91.);a=max(a,ln(p.y-y,.7+k*.32)*(.62+.38*min(1.,A)));}}
 if(uMode==2.){for(int i=0;i<4;i++){float t=mod(uB+float(i),4.);float r=t*230.;vec2 q=(p-vec2(f.x,H-4.))*vec2(1.,3.4);a=max(a,ln(length(q)-r,2.6*(1.-t/4.))*(1.-t/4.)*.9);}}
 if(uMode==3.){for(int i=0;i<9;i++){float k=float(i),y=H*(.16+.075*k)+sin(p.x*.0045+k*1.9+uT*.7)*26.+sin(p.x*.011+k)*7.;float s=fract(p.x/W*.6+h1(k)*7.-uT*(.10+.05*h1(k+3.)));float m=smoothstep(0.,.25,s)*smoothstep(.62,.30,s);a=max(a,ln(p.y-y,.9+.8*m)*m*.85);}}
 if(uMode==4.){float d=distance(p,f);for(int i=0;i<4;i++){float t=mod(uB*.5+float(i),4.);a=max(a,ln(d-t*260.-20.,1.9)*(1.-t/4.));}}
 if(uMode==5.){float t=mod(uB,8.);float b=exp(-max(0.,t-.05)*.9)*step(.0,t);vec2 q=p-f;float an=atan(q.y,q.x),d=length(q),r=t*620.;float n=floor(an*9.),lw=abs(fract(an*9.)-.5);float seg=smoothstep(r,r-60.,d)*smoothstep(r-330.,r-200.,d);a=step(lw*d*.111,1.6)*seg*b*(.4+.6*h1(n));}
 if(uMode==6.){for(int i=0;i<13;i++){float k=float(i);float x=W*(-.18+.105*k)+p.y*.34;float A=uPl[int(mod(k,7.))]*9.+uEnv*3.*step(.66,h1(k+floor(uB*2.)*1.7));x+=A*sin(3.14159*p.y/H)*sin(uT*64.+k);a=max(a,ln((p.x-x)*.947,.75)*(.42+.4*min(1.,A)));}}
 if(uMode==7.){float A=H*.10*(.25+uEnv);float y=H*.30+A*sin(3.14159*p.x/W*2.)*cos(uT*9.4);a=ln(p.y-y,3.4)*.95;y=H*.30+A*sin(3.14159*p.x/W*2.)*cos(uT*9.4-.5);a=max(a,ln(p.y-y,1.)*.4);}
 if(uMode==8.){vec2 q=p-f;float d=length(q),an=atan(q.y,q.x);for(int i=0;i<5;i++){float t=mod(uB*.5+float(i),5.);float r=60.+t*t*52.;a=max(a,ln(d-r,1.+5.*(1.-t/5.)*(.4+uEnv))*(1.-t/5.)*.85);}}
 if(uMode==9.){for(int i=0;i<6;i++){float k=float(i);float yy=f.y+H*(-.30+.045*k)+sin(p.x*.0035+uT*1.1+k*.5)*(18.+20.*uEnv);a=max(a,ln(p.y-yy,.6+.9*uEnv)*.6);}}
 if(uMode==10.){vec2 g=vec2(46.,46.),id=floor(p/g);float r=h2(id);if(r>.72){vec2 q=(fract(p/g)-.5-(vec2(h2(id+3.),h2(id+9.))-.5)*.6)*g;float tw=exp(-6.*fract(uB*.5+h2(id+5.)))*(.35+.65*uEnv);float s=4.+13.*tw;float d=min(abs(q.x)*(1.+abs(q.y)*.9),abs(q.y)*(1.+abs(q.x)*.9));a=smoothstep(s,0.,length(q))*smoothstep(1.8,.2,d)*(.4+tw)+smoothstep(1.6,.4,length(q))*.6;a*=smoothstep(H*.80,H*.45,p.y);}}
 gl_FragColor=vec4(c,a*uShow*(1.-.94*corner(p,z)));}`;
// Engraved, or in colour. The lines of the engraving are strings at rest; the colour runs along them.
const POST = `precision highp float;${NOISE}varying vec2 vP;uniform sampler2D tPic;uniform vec2 uSize;uniform float uDpr,uT,uWave,uSplit,uLine,uAmp,uCalm;uniform vec4 uF[2];uniform vec4 uTone[2];uniform vec3 uFill,uEdge,uPaper,uInk;uniform vec2 uTop;
vec4 pic(vec2 p){return texture2D(tPic,vec2(p.x/uSize.x,1.-p.y/uSize.y));}float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 engrave(vec2 p,vec4 tone,float stir,float top){vec2 o=vec2(1.1,0.);vec4 c=pic(p),l=pic(p-o),r=pic(p+o),u=pic(p-o.yx),d=pic(p+o.yx);
 if(abs(c.a-.85)<.012)return uInk;float who=step(.9,c.a),L=lum(c.rgb)*.4+(lum(l.rgb)+lum(r.rgb)+lum(u.rgb)+lum(d.rgb))*.15;
 float n=clamp((L-tone.x)/(tone.z-tone.x),0.,1.);n=pow(n,tone.y);if(who>.5)n=clamp((L-.05)/.62,0.,1.);n=.10+.90*n;if(c.a<.01)n=1.;vec2 z=vec2(tone.w>0.?p.x:uSize.x-p.x,p.y-top);float clear=max(.45*smoothstep(uSize.y*.42,0.,z.y),smoothstep(1.2,.62,length(z/vec2(max(uSize.x*.47,430.),uSize.y*.37))));n=mix(n,1.,(1.-who)*clear*min(1.,abs(tone.w)*4.));
 float per=who>.5?4.:5.2,y=who>.5?p.x*.62+p.y*.78:p.y+c.a*34.+sin(p.x*.007+c.a*9.)*3.;y+=stir;float v=abs(fract(y/per)-.5)*2.,aa=2.2/(per*uDpr);float w=pow(1.-n,1.15)*.86;float ink=smoothstep(w+aa,w-aa,v)*smoothstep(.02,.10,w);
 float x2=(p.x*.80-p.y*.60)/(per*1.1),v2=abs(fract(x2)-.5)*2.,w2=(.40-n)*1.5;ink=max(ink,smoothstep(w2+aa,w2-aa,v2)*step(0.01,w2));
 float g=abs(lum(l.rgb)-lum(r.rgb))+abs(lum(u.rgb)-lum(d.rgb));float ga=abs(l.a-r.a)+abs(u.a-d.a);ink=max(ink,smoothstep(.16,.42,g)*.85);ink=max(ink,smoothstep(.05,.16,ga)*.9);
 return mix(uPaper,uInk,ink*.92*(1.-.9*(1.-who)*min(1.,clear*min(1.,abs(tone.w)*4.)*1.15)));}
float reach(vec2 p,vec4 f){float ln=floor(p.y/5.2);float j=(n1(ln*.23)-.5)*.16+(h1(ln)-.5)*.10;return distance(p,f.xy)*(1.+j);}
void main(){vec2 p=vP;float wv=0.;{float s=p.x/uSize.x;wv=uAmp*(sin(p.x*.045+uT*9.)*.5+sin(p.x*.021-uT*6.)*.6+sin(p.x*.09+uT*17.)*.25)*sin(3.14159*s);}
 if(p.y>uLine+wv+1.2){gl_FragColor=vec4(uFill,1.);return;}
 bool up=p.y<uSplit;vec4 f=up?uF[1]:uF[0],tone=up?uTone[1]:uTone[0];float top=up?uTop.y:uTop.x;vec3 c;
 float R=f.z,D=reach(p,f),q=R-D,bw=clamp(R*.05,0.,34.);
 if(f.w<0.){ /* a wave of colour that does not stay */ float back=-f.w-1.,e=back-D;float m=smoothstep(0.,1.,step(0.,q))*(1.-smoothstep(-260.,40.,e));vec3 g=engrave(p,tone,q>-90.&&q<0.?sin(D*.12-uT*20.)*3.:0.,top);c=mix(g,pic(p).rgb,m);}
 else if(q>bw*4.&&f.w>.995)c=pic(p).rgb;
 else{float near=exp(-max(0.,-q)/80.)*step(1.,R)*(1.-uCalm);vec3 g=engrave(p,tone,near*sin(D*.10-uT*26.)*4.,top);c=q>bw*4.?mix(g,pic(p).rgb,f.w):g;}
 if(q>0.&&q<bw*4.&&uCalm<.5){float b=q/bw;c=b<1.?vec3(1.,.929,.8):b<2.?vec3(.878,.498,.227):b<3.?vec3(.969,.678,.306):vec3(1.,.875,.596);}
 float e=abs(p.y-uLine-wv);c=mix(uEdge,c,smoothstep(.7,1.7,e));
 gl_FragColor=vec4(c,1.);}`;

function glyph(ch, cache, ink) {
  const as = ink ? ink + ch : ch; if (cache[as]) return cache[as]; const [w, parts] = GLYPH[ch], S = 4.6, M = 14, c = document.createElement('canvas'); c.width = Math.round((w + 2 * M) * S); c.height = Math.round((100 + 2 * M) * S); const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, M * S, M * S); g.lineJoin = 'round';
  const C = ink ? INK : CREAM; if (!ink) for (const [d, fill, sw] of parts) { const p = new Path2D(d); g.strokeStyle = '#0b1c3c'; g.lineWidth = (sw || 0) + 5; g.stroke(p); }
  for (const [d, fill, sw] of parts) { const p = new Path2D(d); if (sw) { g.strokeStyle = C; g.lineWidth = sw; g.stroke(p); } else { g.fillStyle = fill === '{c}' ? C : fill; g.fill(p, 'evenodd'); } }
  if (ink === 'lock') { g.fillStyle = INK; g.beginPath(); g.arc(51.5, 52, 5.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(48.8, 53); g.lineTo(54.2, 53); g.lineTo(56.6, 67); g.lineTo(46.4, 67); g.fill(); }
  const t = new T.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = true; return cache[as] = {t, w, k: [(w + 2 * M) / 100, (100 + 2 * M) / 100]};
}
export function lockPicture() { // the O of the title, with a keyhole
  const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'), d = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; g.translate(160, 160);
  d(0, 0, 154, INK); d(0, 0, 143, CREAM); d(0, 0, 100, INK); d(0, 0, 97, RINGS[0]); d(0, 9, 70, RINGS[1]); d(0, 18, 44, RINGS[2]); g.fillStyle = INK; g.beginPath(); g.arc(0, 8, 14, 0, 7); g.fill(); g.beginPath(); g.moveTo(-7, 10); g.lineTo(7, 10); g.lineTo(13, 46); g.lineTo(-13, 46); g.fill(); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return t;
}
export function createWorld(st, base) {
  const R = st.renderer, back = new T.Scene(), front = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, 1, -10, 10), cache = {}, loader = new T.TextureLoader(), blank = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); blank.needsUpdate = true; R.autoClear = false;
  const load = u => new Promise((ok, no) => loader.load(u, t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; ok(t); }, undefined, no));
  const add = (m, z, scene = back) => { m.frustumCulled = false; m.renderOrder = z; scene.add(m); return m; };
  const W = {size: [1, 1], dpr: 1, cam, storeys: [], load, T, st};
  let shot; const post = add(new T.Mesh(quad, mat(V, POST, {tPic: {value: null}, uSize: v2(), uDpr: f1(1), uT: f1(), uWave: f1(), uSplit: f1(-1), uLine: f1(), uAmp: f1(), uCalm: f1(), uF: {value: [new T.Vector4(), new T.Vector4()]}, uTone: {value: [new T.Vector4(0, 1, 1, 0), new T.Vector4(0, 1, 1, 0)]}, uTop: v2(), uFill: {value: col('#dfdfdb')}, uEdge: {value: col(INK)}, uPaper: {value: col('#dfdfdb')}, uInk: {value: col(INK)}}, {blending: T.NoBlending})), 0, front); W.post = post.material.uniforms;
  W.resize = (w, h, dpr) => { W.size = [w, h]; W.dpr = dpr; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.right = w; cam.bottom = h; cam.top = 0; cam.updateProjectionMatrix(); post.scale.set(w, h, 1); W.post.uSize.value.set(w, h); W.post.uDpr.value = dpr; const d = R.getDrawingBufferSize(new T.Vector2()); shot?.dispose(); shot = new T.FramebufferTexture(d.x, d.y); shot.minFilter = shot.magFilter = T.LinearFilter; shot.colorSpace = T.NoColorSpace; W.post.tPic.value = shot; };
  /** the headline: the same letters in ink, each where the page has it */
  W.head = ch => { const g = glyph(ch, cache, 'ink'), u = {tMap: {value: g.t}, uAt: v4(), uMove: v4(), uMode: f1(-1), uEnv: f1(), uT: f1(), uI: f1(), uPull: f1(), uFrom: v2(), uShow: f1(0), uLit: f1()}, m = add(new T.Mesh(grid, mat(LETTER_V, HEAD_F, u, {transparent: true})), 2, front); m.visible = false; return {m, g, u, lock(on) { u.tMap.value = glyph(ch, cache, on ? 'lock' : 'ink').t; }}; };
  /** the title behind the hall */
  W.title = ch => { const g = glyph(ch, cache), u = {uRect: v4(), uUv: v4(), uPar: v2(), tDepth: {value: blank}, uEnv: f1(), uT: f1(), uB: f1(), uShow: f1(1), uFrom: v2(), uMode: f1(-1), tMap: {value: g.t}, uAt: v4(), uMove: v4(), uI: f1(), uPull: f1(), uGlow: f1(1), uDeep: f1(9)}, m = add(new T.Mesh(grid, mat(LETTER_V, LETTER_F, u, OVER)), 2); m.add(Object.assign(new T.Mesh(grid, mat(LETTER_V, LETTER_F.replace(/gl_FragColor=.*;}/, 'if(m.a*cover<.5)discard;gl_FragColor=vec4(0.,0.,0.,.42);}'), u, ONLYDEEP)), {frustumCulled: false, renderOrder: 2.5})); m.visible = false; return {ch, m, g, u}; };
  /** a floor with its picture, letters and trace. rect: css pixels; uv: which part of the picture */
  W.floor = (n, name, {deep = .5} = {}) => {
    const place = {uRect: v4(), uUv: v4(), uPar: v2(), tDepth: {value: blank}}, now = {uEnv: f1(), uT: f1(), uB: f1(), uShow: f1(0), uFrom: v2(), uMode: f1(-1), uCap: f1(1)};
    const pic = add(new T.Mesh(quad, mat(V, PICTURE, {...place, ...now, tMap: {value: blank}}, {blending: T.NoBlending})), 0), slab = add(new T.Mesh(quad, mat(V, FLAT, {uCol: {value: col('#081a30')}}, {blending: T.NoBlending})), 1);
    const letters = [...name].filter(c => c !== ' ').map((ch, i) => { const g = glyph(ch, cache), u = {...place, ...now, tMap: {value: g.t}, uAt: v4(), uMove: v4(), uI: f1(i), uPull: f1(), uGlow: f1(1), uDeep: f1(deep)}, m = add(new T.Mesh(grid, mat(LETTER_V, LETTER_F, u, OVER)), 2); m.add(Object.assign(new T.Mesh(grid, mat(LETTER_V, LETTER_F.replace(/gl_FragColor=.*;}/, 'if(m.a*cover<.5)discard;gl_FragColor=vec4(0.,0.,0.,.42);}'), u, ONLYDEEP)), {frustumCulled: false, renderOrder: 2.5})); return {ch, m, g, u: m.material.uniforms, i, pull: 0, box: [0, 0, 0, 0]}; });
    const pulls = {value: new Array(7).fill(0)}, trace = add(new T.Mesh(quad, mat(V, TRACE, {uRect: place.uRect, ...now, uShow: f1(0), uPl: pulls}, OVER)), 3); let got = 0;
    const s = {n, pic, slab, letters, trace, u: {...place, ...now, map: pic.material.uniforms.tMap}, sing: trace.material.uniforms.uShow, pulls: pulls.value, tone: TONE[n], ready: false,
      show(on) { pic.visible = slab.visible = trace.visible = on; for (const l of letters) l.m.visible = on; },
      fetch() { if (got) return; got = 1; const p = `${base}floors/${PICS[n]}`; Promise.all([load(p + '.webp'), load(p + '-depth.png')]).then(([a, b]) => { b.generateMipmaps = false; b.minFilter = T.LinearFilter; if (got !== 1) { a.dispose(); b.dispose(); return; } s.u.map.value = a; s.u.tDepth.value = b; R.initTexture(a); R.initTexture(b); s.ready = true; got = 2; }).catch(() => { got = 0; }); },
      drop() { if (got !== 2) return; got = 0; s.ready = false; s.u.map.value.dispose(); s.u.tDepth.value.dispose(); s.u.map.value = s.u.tDepth.value = blank; }};
    s.show(false); return s;
  };
  /** a piece cut out of a picture, before the letters: rect in css pixels */
  W.cut = url => { const u = {tMap: {value: blank}, uBox: v4(), uShow: f1(0)}, f = mat(V, HALL, u, OVER), g = mat(V, HALL.replace('gl_FragColor=vec4(h.rgb/max(h.a,.001),h.a*uShow);', 'if(h.a*uShow<.5)discard;gl_FragColor=vec4(0.,0.,0.,.62);'), u, ONLYDEEP), m = add(new T.Mesh(quad, f), 4); m.add(Object.assign(new T.Mesh(quad, g), {frustumCulled: false, renderOrder: 4.5})); m.visible = false; let got = false; return {m, u, fetch() { if (got) return; got = true; loader.load(url, t => { t.premultiplyAlpha = true; t.colorSpace = T.NoColorSpace; u.tMap.value = t; u.uShow.value = 1; }); }, at(x, y, w, h) { u.uBox.value.set(x, y, w, h); m.position.set(x, y, 0); m.scale.set(w, h, 1); }}; };
  W.flat = color => { const m = add(new T.Mesh(quad, mat(V, FLAT, {uCol: {value: col(color)}}, {blending: T.NoBlending})), 0); m.visible = false; return m; };
  W.special = (kind, url) => { const u = {tMap: {value: blank}, uRect: v4(), uBox: v4(), uMoon: v4(), uT: f1(), uB: f1(), uShow: f1(), uEnv: f1()}, m = add(new T.Mesh(quad, mat(V, kind === 'castle' ? CASTLE : LAST, u, {blending: T.NoBlending})), 0); let got = false; if (kind !== 'castle') { const f = mat(V, HALL, u, OVER), g = mat(V, HALL.replace('gl_FragColor=vec4(h.rgb/max(h.a,.001),h.a*uShow);', 'if(h.a*uShow<.5)discard;gl_FragColor=vec4(0.,0.,0.,.5);'), u, ONLYDEEP); for (const [k, z] of [[f, 4], [g, 4.5]]) m.add(Object.assign(new T.Mesh(quad, k), {frustumCulled: false, renderOrder: z})); } m.visible = false; return {m, u, ready: false, fetch() { if (got) return; got = true; loader.load(url, t => { t.premultiplyAlpha = true; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; u.tMap.value = t; R.initTexture(t); this.ready = true; }); }}; };
  /** a: what stands behind the copy (musicians), b: what stands before it (Sella and her things) */
  W.draw = (dt, a, b) => { R.setRenderTarget(null); R.setClearColor(0xe6e6e2, 0); R.clear(); R.render(back, cam); a(); st.render(dt); R.copyFramebufferToTexture(shot); R.clearDepth(); R.render(front, cam); b(); st.render(0); };
  /** the figures' camera: a point (x, y) of the page in pixels <-> metres, seen from 40 m */
  W.look = (cx, cy, focal, y = 0) => { const c = st.camera, n = c.near, [w, h] = W.size; c.position.set(0, y, 40); c.rotation.set(0, 0, 0); c.projectionMatrix.makePerspective(-cx / focal * n, (w - cx) / focal * n, cy / focal * n, -(h - cy) / focal * n, n, c.far, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.fov = Math.atan(h / 2 / focal) * 360 / Math.PI; };
  return W;
}
