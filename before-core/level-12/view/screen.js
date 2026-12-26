// The picture on its way to the screen: soft contact shadows, bloom around lights, and the final colours.
import * as T from 'three';
import {warp} from './warp.js';
export class Screen {
  constructor(renderer) {
    this.r = renderer; this.samples = 4; const half = {type: T.HalfFloatType, depthBuffer: false};
    this.main = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: this.samples}); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.a = new T.WebGLRenderTarget(4, 4, half); this.b = new T.WebGLRenderTarget(4, 4, half); this.c = new T.WebGLRenderTarget(4, 4, half); this.d = new T.WebGLRenderTarget(4, 4, half);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.BufferGeometry()); this.quad.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad);
    const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fragmentShader});
    this.bright = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;vec3 a=texture2D(t,v+o).rgb;if(dot(a,vec3(1.))<1e6)c+=min(a,vec3(4.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.98,1.7,l),1.);}', {t: {value: null}, px: {value: new T.Vector2()}});
    this.blur = pass('uniform sampler2D t;uniform vec2 dir;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+dir*1.385).rgb+texture2D(t,v-dir*1.385).rgb)*.316;c+=(texture2D(t,v+dir*3.231).rgb+texture2D(t,v-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', {t: {value: null}, dir: {value: new T.Vector2()}});
    this.ao = pass(`uniform sampler2D depth;uniform vec2 px,cam;uniform float near,far;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      vec3 at(vec2 p){float d=lin(texture2D(depth,p).r);return vec3((p*2.-1.)*cam*d,-d);}
      void main(){vec3 c=at(v);if(-c.z>140.){gl_FragColor=vec4(1.);return;}vec3 dx=at(v+vec2(px.x,0.))-c,dx2=c-at(v-vec2(px.x,0.)),dy=at(v+vec2(0.,px.y))-c,dy2=c-at(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
        float R=.55-c.z*.008,rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,sum=0.;for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,a=rot+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*sqrt(k)*R/(-c.z)/cam*.5;vec3 q=at(v+o)-c;float l=length(q);sum+=max(0.,dot(q,n)/(l+.0001)-.13)*smoothstep(R*2.2,R*.2,l);}
        gl_FragColor=vec4(vec3(clamp(1.-sum*.2,0.,1.)),1.);}`, {depth: {value: null}, px: {value: new T.Vector2()}, cam: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}});
    this.last = pass(`uniform sampler2D t,depth,b1,b2,ao;uniform vec2 px,apx;uniform float near,far,white,sat,exposure,shade;uniform vec3 tint,air;uniform vec2 apart_;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=1.-.76,np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
      uniform vec2 fold;uniform vec3 lineC,skyC;vec2 w_;void main(){w_=v;float f_=fold.y,o_=0.;if(f_<.999){float y=(v.y-fold.x)/max(f_,.004);o_=step(1.-fold.x,y)+step(y,-fold.x);w_.y=clamp(y+fold.x,0.,1.);w_.x=mix(v.x,.5+(v.x-.5)*(1.-.10*(1.-f_)*abs(y)),1.);}vec3 c=texture2D(t,w_).rgb;if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,w_+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        if(shade>0.){float d=lin(texture2D(depth,w_).r),s=0.,w=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*apx*1.3;float e=lin(texture2D(depth,w_+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,w_+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.10,.13,.22),vec3(1.),s),shade);}
        if(apart_.y>0.){float d=lin(texture2D(depth,w_).r),k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y;float g=dot(c,vec3(.25,.65,.1));c=mix(mix(c,vec3(g),k*.42),air,k*.40);}
        c+=texture2D(b1,w_).rgb*.22+texture2D(b2,w_).rgb*.2;c*=tint*exposure;c=neutral(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
        vec2 q=w_-.5;c*=1.-dot(q,q)*.26;c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;if(f_<.999){float d=abs(v.y-fold.x),e=max(0.,d-f_*mix(1.-fold.x,fold.x,step(v.y,fold.x)));float r=.5+.5*sin(v.x*90.+sin(v.x*37.)*4.);vec3 l=mix(lineC,skyC,smoothstep(0.,.55,e+.12*r*e));c=mix(c,l,o_);c+=lineC*(exp(-d*mix(60.,9.,f_*f_))*(1.-f_)*1.3+exp(-e*70.)*o_*.7);}gl_FragColor=vec4(c,1.);}`,
      {t: {value: null}, depth: {value: null}, b1: {value: null}, b2: {value: null}, ao: {value: null}, px: {value: new T.Vector2()}, apx: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}, white: {value: 0}, sat: {value: 1.06}, exposure: {value: 1}, shade: {value: 1}, tint: {value: new T.Color(1, 1, 1)}, air: {value: new T.Color(1, 1, 1)}, apart_: {value: new T.Vector2()}, fold: {value: new T.Vector2(.3, 1)}, lineC: {value: new T.Color(1, .9, .6)}, skyC: {value: new T.Color(.1, .5, .65)}}); // fold: [height of the water on the screen, 1 = open .. 0 = flat]
    this.occ = new T.WebGLRenderTarget(4, 4, {depthBuffer: false}); this.exposure = 1; this.shade = 0.8;
  }
  // Seen from the side, everything behind the road steps back a little, so that people and enemies stand out. from = distance of the road, 0 = off
  apart(camera, from, now, much = 1) { const L = this.last.uniforms; L.apart_.value.set(from, from ? 0.55 * much : 0); L.air.value.copy(now.fog).multiplyScalar(0.62); }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.occ.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.c, 10], [this.d, 10]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }
  antialias(n) { if (n !== this.samples) { this.samples = this.main.samples = n; this.main.dispose(); } }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  // The curled road: shadows are drawn from the straight one, then the picture itself is bent.
  bent(scene, camera) { const r = this.r, sm = r.shadowMap, draw = sm.render; sm.render = (...a) => { warp.turn(false); draw.apply(sm, a); warp.turn(true); }; warp.turn(true); try { r.render(scene, camera); } finally { sm.render = draw; warp.turn(false); } }
  render(scene, camera) {
    const r = this.r, B = this.blur.uniforms, L = this.last.uniforms; const S = r.shadowMap; S.autoUpdate = false; S.needsUpdate = !this.sun?.shadow.map; const mirrored = this.before?.(camera); // true if it drew: the mirror in the water, with the shadows of the picture before
    // Where everything is was worked out for the mirror. The render clears by itself, after the shadows: cleared before, a graphics card like Apple's puts the empty picture aside and fetches it back.
    S.needsUpdate = !this.keepShadows; scene.matrixWorldAutoUpdate = !mirrored; r.autoClear = true; r.setRenderTarget(this.main); if (warp.k) this.bent(scene, camera); else r.render(scene, camera); r.autoClear = false; scene.matrixWorldAutoUpdate = true;
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a);
    const soften = (from, to) => { B.t.value = from.texture; B.dir.value.set(1 / from.width, 0); this.pass(this.blur, to); B.t.value = to.texture; B.dir.value.set(0, 1 / from.height); this.pass(this.blur, from); };
    soften(this.a, this.b); B.t.value = this.a.texture; B.dir.value.set(1 / this.c.width, 0); this.pass(this.blur, this.c); soften(this.c, this.d); soften(this.c, this.d);
    L.t.value = this.main.texture; L.depth.value = this.main.depthTexture; L.b1.value = this.a.texture; L.b2.value = this.c.texture; L.px.value.set(1 / this.w, 1 / this.h); L.near.value = camera.near; L.far.value = camera.far; L.exposure.value = this.exposure; L.shade.value = this.shade;
    if (this.shade > 0) { const A = this.ao.uniforms; A.depth.value = this.main.depthTexture; A.px.value.set(1 / this.w, 1 / this.h); A.near.value = camera.near; A.far.value = camera.far; const h = Math.tan(camera.fov * Math.PI / 360); A.cam.value.set(h * camera.aspect, h); this.pass(this.ao, this.occ); L.ao.value = this.occ.texture; L.apx.value.set(1 / this.occ.width, 1 / this.occ.height); } this.pass(this.last, null);
  }
}
