// The picture on its way to the screen: soft contact shadows, bloom around lights, and the final colours.
import * as T from 'three';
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
    this.last = pass(`uniform sampler2D t,depth,b1,b2,ao;uniform vec2 px,apx;uniform float near,far,white,sat,exposure,shade;uniform vec3 tint,air;uniform vec2 apart_;uniform vec4 print_;uniform vec3 disc;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=1.-.76,np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
      // The world as an old woodblock print: flat tones, thick ink lines, paper with fibres, a red moon. print_ = how far it has spread, from where (x, y), height / width. disc = the moon (x, y, size)
      float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      float tone(vec2 q){vec3 c=min(texture2D(t,q).rgb,vec3(2.));return sqrt(dot(c,vec3(.3,.55,.15))*exposure);}
      vec3 print(vec3 c,vec2 q){float d=lin(texture2D(depth,q).r);float fine=smoothstep(40.,18.,d);vec2 o=px*mix(1.35,1.,fine);float e=0.,g=0.;for(int i=0;i<4;i++){vec2 k=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(1,1):vec2(1,-1);float a=lin(texture2D(depth,q+k*o).r),b=lin(texture2D(depth,q-k*o).r);e=max(e,abs(a+b-2.*d)/d);g=max(g,abs(tone(q+k*o)-tone(q-k*o)));}
        float line=max(smoothstep(.012,.04,e)*smoothstep(260.,60.,d),smoothstep(mix(.16,.34,fine),mix(.42,.7,fine),g)*.8),fib=nn(q*vec2(900.,60.)*vec2(1.,print_.w))*.5+nn(q*vec2(70.,1100.)*vec2(1.,print_.w))*.5;
        vec3 cream=vec3(.90,.82,.66),ink=vec3(.075,.07,.11),r;
        if(d>250.){float y=q.y;r=mix(vec3(.86,.55,.38),cream,smoothstep(.34,.56,y));r=mix(r,vec3(.47,.58,.62),smoothstep(.62,.80,y+.03*nn(q*vec2(5.,2.))));r=mix(r,vec3(.13,.19,.36),smoothstep(.80,.97,y+.05*nn(q*vec2(4.,1.)+3.)));float m=length((q-disc.xy)*vec2(1.,print_.w))-disc.z;r=mix(r,vec3(.74,.17,.12)*(1.-.12*fib),smoothstep(.0015,-.0015,m));line=0.;}
        else{float l=dot(c,vec3(.3,.55,.15)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),s=(mx-mn)/(mx+.02),b=floor(clamp(l*1.45+.04*(fib-.5),0.,.999)*5.)/4.;vec3 cold=b<.2?mix(vec3(.05,.05,.085),vec3(.13,.17,.30),smoothstep(.028,.06,l)):b<.45?vec3(.23,.34,.50):b<.7?vec3(.45,.58,.62):b<.9?vec3(.72,.74,.64):cream,hue=c/(mx+.001);
          vec3 warm=mix(vec3(.62,.16,.11),vec3(.93,.66,.30),smoothstep(.35,.8,hue.g))*(.55+.5*min(1.,b+.25));float w=smoothstep(.02,.22,c.r-c.b)*smoothstep(.25,.5,s);r=mix(cold,warm,w);r=mix(r,r*.6+cream*.32,smoothstep(30.,120.,d)*.75);}
        r*=.93+.1*fib;return mix(r,ink,clamp(line,0.,1.));}
      void main(){vec3 c=texture2D(t,v).rgb;if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        if(shade>0.){float d=lin(texture2D(depth,v).r),s=0.,w=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*apx*1.3;float e=lin(texture2D(depth,v+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,v+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.10,.13,.22),vec3(1.),s),shade);}
        if(apart_.y>0.){float d=lin(texture2D(depth,v).r),k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y;float g=dot(c,vec3(.25,.65,.1));c=mix(mix(c,vec3(g),k*.42),air,k*.40);}
        c+=texture2D(b1,v).rgb*.22+texture2D(b2,v).rgb*.2;c*=tint*exposure;c=neutral(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
        vec2 q=v-.5;c*=1.-dot(q,q)*.26;c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        if(print_.x>0.){vec2 g=(v-print_.yz)*vec2(1.,print_.w);float n=nn(v*vec2(9.,9.*print_.w))*.5+nn(v*vec2(31.,31.*print_.w))*.2,f=print_.x*1.75-length(g)-n*.32*min(1.,print_.x*4.);if(print_.x>=1.)f=1.;vec3 k=f>0.?print(c,v):c;float wet=smoothstep(-.022,-.004,f)*smoothstep(.075+.05*n,.02,f);c=mix(k,vec3(.06,.055,.09),wet);}
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,
      {t: {value: null}, depth: {value: null}, b1: {value: null}, b2: {value: null}, ao: {value: null}, px: {value: new T.Vector2()}, apx: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}, white: {value: 0}, sat: {value: 1.06}, exposure: {value: 1}, shade: {value: 1}, tint: {value: new T.Color(1, 1, 1)}, air: {value: new T.Color(1, 1, 1)}, apart_: {value: new T.Vector2()}, print_: {value: new T.Vector4(0, 0.5, 0.4, 0.6)}, disc: {value: new T.Vector3(0.7, 0.75, 0.05)}});
    this.occ = new T.WebGLRenderTarget(4, 4, {depthBuffer: false}); this.exposure = 1; this.shade = 0.8;
  }
  // Seen from the side, everything behind the road steps back a little, so that people and enemies stand out. from = distance of the road, 0 = off
  apart(camera, from, now, much = 1) { const L = this.last.uniforms; L.apart_.value.set(from, from ? 0.55 * much : 0); L.air.value.copy(now.fog).multiplyScalar(0.62); }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.occ.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.c, 10], [this.d, 10]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }
  antialias(n) { if (n !== this.samples) { this.samples = this.main.samples = n; this.main.dispose(); } }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, B = this.blur.uniforms, L = this.last.uniforms; const S = r.shadowMap; S.autoUpdate = false; S.needsUpdate = !this.sun?.shadow.map; const mirrored = this.before?.(camera); // true if it drew: the mirror in the water, with the shadows of the picture before
    // Where everything is was worked out for the mirror. The render clears by itself, after the shadows: cleared before, a graphics card like Apple's puts the empty picture aside and fetches it back.
    S.needsUpdate = !this.keepShadows; scene.matrixWorldAutoUpdate = !mirrored; r.autoClear = true; r.setRenderTarget(this.main); r.render(scene, camera); r.autoClear = false; scene.matrixWorldAutoUpdate = true;
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a);
    const soften = (from, to) => { B.t.value = from.texture; B.dir.value.set(1 / from.width, 0); this.pass(this.blur, to); B.t.value = to.texture; B.dir.value.set(0, 1 / from.height); this.pass(this.blur, from); };
    soften(this.a, this.b); B.t.value = this.a.texture; B.dir.value.set(1 / this.c.width, 0); this.pass(this.blur, this.c); soften(this.c, this.d); soften(this.c, this.d);
    L.t.value = this.main.texture; L.depth.value = this.main.depthTexture; L.b1.value = this.a.texture; L.b2.value = this.c.texture; L.px.value.set(1 / this.w, 1 / this.h); L.near.value = camera.near; L.far.value = camera.far; L.exposure.value = this.exposure; L.shade.value = this.shade;
    if (this.shade > 0) { const A = this.ao.uniforms; A.depth.value = this.main.depthTexture; A.px.value.set(1 / this.w, 1 / this.h); A.near.value = camera.near; A.far.value = camera.far; const h = Math.tan(camera.fov * Math.PI / 360); A.cam.value.set(h * camera.aspect, h); this.pass(this.ao, this.occ); L.ao.value = this.occ.texture; L.apx.value.set(1 / this.occ.width, 1 / this.occ.height); } this.pass(this.last, null);
  }
}
