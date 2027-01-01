// The picture on its way to the screen: soft contact shadows, bloom around lights, and the final colours.
import {paintBlades} from './blades.js';
import * as T from 'three';
import {fit, joints, slightly} from './models.js';
import {doorPool, doors, haze, FINE, PHONE, WEBKIT, shared, scalar, rgb, style} from './mat.js';
// Bones go to the graphics chip before the picture, all at once. three.js sends each person's bones when it comes to draw them, and again for the mirror and the picture: each time Apple's graphics chips have to put the half-made picture aside
// (45 MB on an iPhone) and fetch it back, up to 25 times in one pass. That kept the phone so busy that it slowed itself down (recordings of 26 December 2026).
let picture = 0; const sent = new WeakMap(), updateBones = T.Skeleton.prototype.update; T.Skeleton.prototype.update = function () { if (picture && sent.get(this) === picture) return; updateBones.call(this); };
// Safari's engine on a computer: a texture that the picture before still uses can't be written, so the whole drawing waited there until the graphics chip was done with that picture, and the two never worked side by side. The same numbers sent through a buffer wait for nothing: the chip copies them itself when it comes to them.
const mail = {list: [], size: 0, all: new Float32Array(1 << 16), buffer: null}; // buffer: belongs to one chip start, see post
function later(r, t) { const own = r.properties.get(t); if (!own.__webglTexture || !own.__version) return false; /* new: three.js makes it */ if (own.__version !== t.version) { own.__version = t.version; mail.list.push(own.__webglTexture, t.image); mail.size += t.image.data.length; } return true; }
function post(r) {
  const gl = r.getContext(), {list} = mail; if (!list.length) return; if (mail.all.length < mail.size) mail.all = new Float32Array(mail.size * 2); let at = 0; for (let i = 1; i < list.length; i += 2) { mail.all.set(list[i].data, at); at += list[i].data.length; }
  if (!mail.buffer) { mail.buffer = gl.createBuffer(); gl.canvas.addEventListener('webglcontextlost', () => { mail.buffer = null; }, {once: true}); }
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, mail.buffer); gl.bufferData(gl.PIXEL_UNPACK_BUFFER, mail.all, gl.STREAM_DRAW, 0, at); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); at = 0;
  for (let i = 0; i < list.length; i += 2) { const {width, height, data} = list[i + 1]; r.state.bindTexture(gl.TEXTURE_2D, list[i]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, at * 4); at += data.length; }
  r.state.unbindTexture(); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); list.length = mail.size = 0;
}
let pictures = 0; function sendBones(r, scene) { picture = 0; const now = ++pictures; scene.traverseVisible(o => { const s = o.isSkinnedMesh && o.skeleton; if (!s || sent.get(s) === now) return; sent.set(s, now); s.update(); if (!s.boneTexture) s.computeBoneTexture(); if (!WEBKIT || !later(r, s.boneTexture)) r.initTexture(s.boneTexture); }); if (WEBKIT) post(r); picture = now; }
// What is hidden isn't worked out (two thirds of all things, mostly bones). It is marked instead, and catches up when it shows again.
let skip = false; T.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { if (this.matrixWorldAutoUpdate) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); } this.matrixWorldNeedsUpdate = false; force = true; }
  for (const c of this.children) if (c.visible || !skip) c.updateMatrixWorld(force); else if (force) c.matrixWorldNeedsUpdate = true;
};
// A surface used on single things, on crowds and on people in turn made three.js look up its drawing program again each time, about 30 times a picture. So each of these uses has its own copy, which reads everything from the surface itself.
let ids = 1e8; const uses = new WeakMap(), useOf = o => (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0) + (o.isSkinnedMesh ? 3 : 0);
function apart(r) { const draw = r.renderBufferDirect; r.renderBufferDirect = (camera, scene, geometry, m, o, group) => { let l = uses.get(m), k = useOf(o); if (!l) uses.set(m, l = {[k]: m}); draw.call(r, camera, scene, geometry, l[k] ||= Object.create(m, {id: {value: ids++}}), o, group); }; }
// Phones: what the graphics chip knows already isn't said again. In Safari each call goes to another program, which slows down with the phone: of 1566 calls in a picture about 500 only repeated something (upload settings, shadow matrices, colours that moved by less than anyone can see).
// Everything compares with what was really sent last, so small steps never add up to a visible one.
function quiet(gl) {
  const same = (a, b, n, e) => { for (let i = 0; i < n; i++) if (!(Math.abs(a[i] - b[i]) <= e)) return false; return true; }, own = name => gl[name].bind(gl);
  const pixel = own('pixelStorei'), stored = new Map(); gl.pixelStorei = (k, v) => { if (stored.get(k) !== v) { stored.set(k, v); pixel(k, v); } };
  const unit = own('activeTexture'), bind = own('bindTexture'), set = own('texParameteri'), bound = new Map(), known = new WeakMap(); let at = gl.TEXTURE0; // WebGL begins there
  gl.activeTexture = u => { at = u; unit(u); }; gl.bindTexture = (kind, t) => { bound.set(at * 1e5 + kind, t); bind(kind, t); };
  gl.texParameteri = (kind, k, v) => { const t = bound.get(at * 1e5 + kind); if (t) { let l = known.get(t); if (!l) known.set(t, l = new Map()); if (l.get(k) === v) return; l.set(k, v); } set(kind, k, v); };
  gl.canvas.addEventListener('webglcontextlost', () => { stored.clear(); bound.clear(); at = gl.TEXTURE0; }); // a chip that starts anew knows nothing
  const three = own('uniform3f'), v3 = new WeakMap(), now = [0, 0, 0]; gl.uniform3f = (p, x, y, z) => { if (p) { now[0] = x; now[1] = y; now[2] = z; const l = v3.get(p); if (!l) v3.set(p, [x, y, z]); else { if (same(l, now, 3, 2e-4)) return; l[0] = x; l[1] = y; l[2] = z; } } three(p, x, y, z); };
  const m4 = own('uniformMatrix4fv'), mats = new WeakMap(); gl.uniformMatrix4fv = (p, turn, a, ...more) => { if (p && !more.length) { const l = mats.get(p); if (!l || l.length !== a.length) mats.set(p, Float32Array.from(a)); else { if (same(l, a, a.length, 0)) return; l.set(a); } } m4(p, turn, a, ...more); };
}
// Phones: smooth edges for a few looks at the finished picture, after Timothy Lottes' FXAA: where the brightness jumps, the colours along the edge are mixed. Four samples for each point (as on a computer) cost a phone about a quarter of a picture.
export const EDGES = `float li(vec3 c){float l=dot(c,vec3(.3,.59,.11));return sqrt(l/(1.+l));}
      vec3 smoother(vec3 m,vec2 v){float a=li(texture2D(t,v+px*vec2(-1.,-1.)).rgb),b=li(texture2D(t,v+px*vec2(1.,-1.)).rgb),c=li(texture2D(t,v+px*vec2(-1.,1.)).rgb),d=li(texture2D(t,v+px).rgb),e=li(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.10))return m;
       vec2 w=vec2(-((a+b)-(c+d)),(a+c)-(b+d));w=clamp(w/(min(abs(w.x),abs(w.y))+max((a+b+c+d)*.03125,.0078125)),-6.,6.)*px;vec3 A=.5*(texture2D(t,v-w/6.).rgb+texture2D(t,v+w/6.).rgb),B=A*.5+.25*(texture2D(t,v-w*.5).rgb+texture2D(t,v+w*.5).rgb);float k=li(B);return k<lo||k>hi?A:B;}`;
// Phones and Safari's engine on a computer: whole surfaces first, then what is cut out of a picture (leaves), as Apple asks for: its chips leave out what is covered, but only by whole surfaces. Whole ones go by their surface, so that it changes less often, cut out ones from near to far.
const order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.material.alphaTest > 0) - (b.material.alphaTest > 0) || (a.material.alphaTest > 0 ? a.z - b.z : a.material.id - b.material.id || a.z - b.z) || a.id - b.id;
// Phones: the scene with fewer points than the canvas has. Each point of the canvas looks at the 4 x 4 around it (in five looks), with weights that keep edges crisp (a cubic after Robert Keys, a = -.75), and never leaves the range of what it saw.
export const FINER = `vec3 known(vec3 c,vec3 d){return dot(c,vec3(1.))<1e6?min(c,vec3(6.)):d;} // a point without a number (NaN) takes the colour of its neighbour
      vec3 larger(vec2 px,vec2 v){vec2 p=v/px,a=floor(p-.5)+.5,f=p-a;const float A=-.75;vec2 g=f*f,h=g*f,w0=A*(h-2.*g+f),w3=A*(g-h),w1=(A+2.)*h-(A+3.)*g+1.,w=1.-w0-w3,o=(a+(w-w1)/w)*px,l=(a-1.)*px,n=(a+2.)*px;
       vec3 c=texture2D(t,o).rgb;if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb;if(!(dot(c,vec3(1.))<1e6))return c;c=min(c,vec3(6.));
       vec3 x0=known(texture2D(t,vec2(l.x,o.y)).rgb,c),x1=known(texture2D(t,vec2(n.x,o.y)).rgb,c),y0=known(texture2D(t,vec2(o.x,l.y)).rgb,c),y1=known(texture2D(t,vec2(o.x,n.y)).rgb,c);vec4 k=vec4(w0.x*w.y,w3.x*w.y,w.x*w0.y,w.x*w3.y);float e=w.x*w.y;
       vec3 lo=min(c,min(min(x0,x1),min(y0,y1))),hi=max(c,max(max(x0,x1),max(y0,y1)));return clamp((c*e+x0*k.x+x1*k.y+y0*k.z+y1*k.w)/(e+k.x+k.y+k.z+k.w),lo,hi);}`;
// Both recipes share the same target. Only a crossing evaluates both.
function transition(pass, recipe, uniforms) {
  Object.assign(pass.uniforms, uniforms, {uFine:shared.uFine});
  // Let levels finish patching the ordinary pass before we wrap its main().
  // Their boss effects depend on the original function and its local variables.
  pass.onBeforeCompile = shader => {
    shader.fragmentShader='uniform float uFine;\n'+shader.fragmentShader.replace('void main()', 'void ordinary()') + (typeof recipe==='function' ? recipe() : recipe) + `
    void main(){
      if(uFine<=0.){ordinary();return;}
      if(uFine>=1.){evening();return;}
      ordinary();vec4 day=gl_FragColor;
      evening();gl_FragColor=mix(day,gl_FragColor,uFine);
    }`;
  };
}
// Safari's engine on a computer: the scene is drawn with four samples for each point and then put together into a plain picture. After that nobody reads the four samples again, the next picture begins with an empty one, and the graphics chip is told so. Otherwise an Apple chip writes all of them into memory (over 100 MB on a MacBook's screen). three.js says it to one other browser only.
function forgetful(gl) { const blit = gl.blitFramebuffer.bind(gl), gone = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]; let on = false; gl.blitFramebuffer = (...a) => { blit(...a); if (on) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, gone); }; return yes => { on = yes; }; }
// Safari's engine on a computer: the graphics chip began a picture only when all of it had been handed over. Now it gets the mirror, the shadows and the world as soon as each is complete, and works on them while the rest is still being prepared.
function early(r) { const gl = r.getContext(), S = r.shadowMap, shade = S.render, go = () => gl.flush(); S.render = function (...a) { const due = S.needsUpdate; shade.apply(S, a); if (due) go(); }; return go; }
export class Screen {
  constructor(renderer) {
    this.r = renderer; this.samples = 4; apart(renderer); if (PHONE || WEBKIT) renderer.setOpaqueSort(order); if (PHONE) quiet(renderer.getContext()); this.forget = WEBKIT ? forgetful(renderer.getContext()) : () => {}; this.go = WEBKIT ? early(renderer) : () => {}; const half = {type: T.HalfFloatType, depthBuffer: false};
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
    this.last = pass(`uniform sampler2D t,depth,b1,b2,ao;uniform vec2 px,apx;uniform float near,far,white,sat,exposure,shade,rest;uniform vec3 tint,air;uniform vec2 apart_;uniform float edges,finer;
      float lin(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      ${EDGES}
      ${FINER}
      vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=1.-.76,np=1.-d*d/(p+d-.76);c*=np/p;float g=1.-1./(.15*(p-np)+1.);return mix(c,vec3(np),g);}
      void main(){vec3 c=texture2D(t,v).rgb;if(finer>0.)c=larger(px,v);if(edges>0.)c=smoother(c,v);if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        if(shade>0.){float d=lin(texture2D(depth,v).r),s=0.,w=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*apx*1.3;float e=lin(texture2D(depth,v+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,v+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.10,.13,.22),vec3(1.),s),shade);}
        if(apart_.y>0.&&(rest<.5||texture2D(depth,v).r<.99999)){float d=lin(texture2D(depth,v).r),k=smoothstep(apart_.x+4.2,apart_.x+7.5,d)*smoothstep(500.,120.,d)*apart_.y;float g=dot(c,vec3(.25,.65,.1));c=mix(mix(c,vec3(g),k*.42),air,k*.40);}
        c+=texture2D(b1,v).rgb*.22+texture2D(b2,v).rgb*.2;c*=tint*exposure;c=neutral(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
        vec2 q=v-.5;c*=1.-dot(q,q)*.26;c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,
      {t: {value: null}, depth: {value: null}, b1: {value: null}, b2: {value: null}, ao: {value: null}, px: {value: new T.Vector2()}, apx: {value: new T.Vector2()}, near: {value: 1}, far: {value: 1}, white: {value: 0}, finer: {value: 0} /* 1: the scene is drawn with fewer points than the screen gets (phones), see FINER */, edges: {value: 0} /* 1: steps at edges are smoothed here (phones), see EDGES */, rest: {value: 0} /* 1: the far land comes from view/backdrop.js, which has done this already */, sat: {value: 1.06}, exposure: {value: 1}, shade: {value: 1}, tint: {value: new T.Color(1, 1, 1)}, air: {value: new T.Color(1, 1, 1)}, apart_: {value: new T.Vector2()}});
    if(FINE){
      const curve = style.curve ?? {};
      if (curve.threshold || curve.source) {
        this.bright.uniforms.uFine = shared.uFine;
        this.bright.fragmentShader='uniform float uFine;\n'+this.bright.fragmentShader.replace('smoothstep(.98,1.7,l)',
          `mix(vec3(smoothstep(.98,1.7,l)),smoothstep(.98,1.7,l/${scalar(curve.threshold ?? 1)})*${rgb(curve.source ?? [1,1,1])},uFine)`);
      }
      // The portal and flames have their own shaders. Pick up their hot cores too.
      const source = `
      float lampShare(vec4 pixel){
        float hot=smoothstep(1.16,1.9,pixel.r)*smoothstep(.2,.7,pixel.r-pixel.b)*smoothstep(.2,.8,abs(pixel.a));
        return max(clamp(pixel.a-1.,0.,1.),hot);
      }`;
      // Carry the share of light from windows through both existing blurs.
      this.bright.onBeforeCompile = shader => {
        if(!shared.uCanal) return;
        shader.uniforms.uFine = shared.uFine;
        shader.fragmentShader=`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float uFine;
          ${source}
          void main(){
            vec3 c=vec3(0.); float lamp=0.;
            for(int i=0;i<4;i++){
              vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;
              vec4 tap=texture2D(t,v+o);
              if(dot(tap.rgb,vec3(1.))<1e6){
                c+=min(tap.rgb,vec3(4.));
                lamp+=lampShare(tap)*min(tap.r,4.);
              }
            }
            c*=.25;
            float l=max(c.r,max(c.g,c.b)),share=clamp(.25*lamp/max(c.r,.001),0.,1.);
            vec3 colour=c*mix(vec3(smoothstep(.98,1.7,l)),smoothstep(.98,1.7,l/${scalar(curve.threshold ?? 1)})*${rgb(curve.source ?? [1,1,1])},uFine*(1.-share));
            gl_FragColor=vec4(colour,colour.r*share);
          }`;
      };
      this.blur.onBeforeCompile = shader => {
        if(shared.uCanal) shader.fragmentShader=shader.fragmentShader
          .replace('vec3 c=', 'vec4 c=').replaceAll('.rgb','').replace('vec4(c,1.)','c');
      };
      const sunUV={value:new T.Vector3()};
      transition(this.ao, `uniform vec3 sunUV;
      // Snap both the depth lookup and its view ray to the same full-size texel.
      vec3 sampleAt(vec2 p){ivec2 cell=clamp(ivec2(p/px),ivec2(0),textureSize(depth,0)-1);
        p=(vec2(cell)+.5)*px;float d=lin(texelFetch(depth,cell,0).r);return vec3((p*2.-1.)*cam*d,-d);}
      void evening(){vec2 centre=(floor(v/px+.25)+.5)*px;vec3 c=sampleAt(centre);if(-c.z>140.){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 dx=sampleAt(centre+vec2(px.x,0.))-c,dx2=c-sampleAt(centre-vec2(px.x,0.)),dy=sampleAt(centre+vec2(0.,px.y))-c,dy2=c-sampleAt(centre-vec2(0.,px.y));vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
        float R=.64-c.z*.009,rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,sum=0.;for(int i=0;i<${PHONE?6:8};i++){float k=(float(i)+.5)/${PHONE?6:8}.,a=rot+float(i)*2.39996;vec2 o=vec2(cos(a),sin(a))*(.09+k*k)*R/(-c.z)/cam*.5;vec3 q=sampleAt(centre+o)-c;float l=length(q);sum+=max(0.,dot(q,n)/(l+.0001)-.085)*(1.-smoothstep(R*.14,R*1.65,l));}
        float ray=0.;
        ${PHONE?'':`if(sunUV.z>0. && -c.z>12.) {
          vec2 dir=sunUV.xy-v;
          for(int i=0;i<7;i++){
            vec2 s=v+dir*(float(i)+rot*.159)*.079;
            ray+=smoothstep(70.,210.,lin(texture2D(depth,s).x));
          }
          ray*=.143*sunUV.z*exp(-dot(dir,dir)*3.7);
        }`}
        gl_FragColor=vec4(clamp(1.-sum*${PHONE?'.43':'.36'},0.,1.),ray,0.,1.);}`,{sunUV});
      const glow = `${scalar(curve.glow ?? 1)}*bloom*(small.rgb*${PHONE?'.055':'.144'}+large.rgb*${PHONE?'.19':'.16'})`;
      // On distant walls only the glow uses the lamp's strength. Keep the surface's own haze and curve.
      const litBloom = style.lamps?.farGlow && !PHONE ? `
        float distant=smoothstep(road+6.,road+10.,d);
        float share=clamp(light/max(.001,small.r+large.r),0.,1.);
        local=mix(local,pane,distant);
        // Let the narrow blur light the frame without spreading a patch over the roof.
        vec3 rim=vec3(.16,.122,.114)*small.a/(.58+small.a);
        c+=mix(${glow},small.rgb*.22+large.rgb*.20+rim,distant*share*surround);` : `c+=${glow};`;
      // Work along lines of constant Lab hue. Only the toe changes lightness.
      const finish = () => `
      vec3 labRoot(vec3 v){
        return mix(7.787*v+16./116.,pow(max(v,0.),vec3(1./3.)),step(.008856,v));
      }
      vec3 refine(vec3 rgb,float redSky,float blood){
        vec3 xyz=mat3(.43395,.21267,.01776, .37621,.71515,.10947, .18984,.07218,.87277)*rgb;
        vec3 lab=labRoot(xyz);
        vec2 ab=lab.xz-lab.yy;
        float chroma=length(ab*vec2(500.,200.));
        float calm=${scalar(style.calm ?? (shared.uCanal ? .15 : 0))};
        float shadows=${scalar(style.shadows ?? (shared.uCanal ? .48 : 0))};
        // With stronger lifts protect weak colours in the dark and cap added
        // light above the deepest shadows so nearby tones stay distinct.
        float recovery=smoothstep(.25,.48,shadows);
        float colour=(.30+.83*smoothstep(8.,50.,chroma))*(.65+.35*smoothstep(.005,.09,xyz.y));
        float soften=calm*mix(.54+.66*smoothstep(4.,47.,chroma),colour,recovery);
        if(redSky>0.){
          // The film toe suppresses blue most in the dark crimson sky.
          // Restore its hue before scaling both Lab components together.
          float crimson=smoothstep(-.04,.015,-ab.y)*smoothstep(.01,.06,ab.x);
          float turn=redSky*crimson*(.029+.153*(1.-smoothstep(.015,.095,xyz.y)));
          ab=mat2(1.,2.5*turn,-.4*turn,1.)*ab*inversesqrt(1.+turn*turn);
          soften*=1.-.65*redSky;
        }
        float toe=(.80+.30*blood)*min(1.,.006/max(.001,xyz.y))*(1.-smoothstep(.006,.035,xyz.y));
        float lift=shadows*mix(1.-smoothstep(.003,.035,xyz.y),toe,recovery);
        float y=xyz.y*(1.+lift);
        float root=y>.008856 ? pow(y,1./3.) : 7.787*y+16./116.;
        vec3 v=root+vec3(ab.x,0.,ab.y)*(1.-soften)*(1.+mix(.105,.26,recovery)*lift);
        v=mix((v-16./116.)/7.787,v*v*v,step(6./29.,v));
        vec3 result=max(vec3(0.),mat3(3.07995,-.921247,.052876, -1.537141,1.876013,-.204026, -.542808,.045234,1.151149)*v);
        return result;
      }`;
      transition(this.last, () => `${shared.uCanal ? source+doorPool+finish()+'uniform float road,uBlood;uniform vec3 sunUV;' : style.calm || style.shadows ? finish() : ''}uniform vec3 scatter,altitude;uniform vec4 canopy;uniform float daylight,openNight,uCool,uPale;
      vec3 film(vec3 c){
        // Compress peak luminance as a unit so the shoulder preserves flower colours.
        c=max(c,vec3(0.)); c*= (c+.007)/(c+.062);
        float p=max(.00001,max(c.r,max(c.g,c.b)));
        float h=max(p-.55,0.), roll=.55+.45*h/(h+.57);
        return mix(c*min(1.,roll/p),vec3(roll),.10*h/(h+3.));
      }
      void evening(){${shared.uCanal?'vec4 sampleLight=texture2D(t,v);vec3 c=sampleLight.rgb;':'vec3 c=texture2D(t,v).rgb;'}if(finer>0.)c=larger(px,v);if(edges>0.)c=smoother(c,v);if(!(dot(c,vec3(1.))<1e6))c=texture2D(t,v+px*vec2(0.,2.)).rgb; // a pixel without a number (NaN) would be a black dot with a glow around it
        float sceneZ=texture2D(depth,v).r;float d=lin(sceneZ);
        float elevation=altitude.x+d*(altitude.y+altitude.z*(v.y-.5));
        ${style.glsl?.contact ?? 'float contact=shade*(1.-.94*smoothstep(24.,45.,d));'}
        if(shade>0.){float s=0.,w=0.;for(int i=0;i<${PHONE?2:4};i++){vec2 o=${PHONE?'vec2(0.,float(i)-.5)*apx':'(vec2(i%2,i/2)-.5)*apx*1.32'};float e=lin(texture2D(depth,v+o).r),k=1./(1.+abs(e-d)*8.);s+=texture2D(ao,v+o).r*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(.055,.078,.15),vec3(1.),s),contact);}
        if(apart_.y>0.&&(rest<.5||sceneZ<.99999)){float k=smoothstep(apart_.x+4.2,apart_.x+7.5,d-3.*canopy.w)*smoothstep(500.,120.,d)*apart_.y;
          ${haze('elevation')}
          vec3 original=mix(mix(c,vec3(dot(c,vec3(.25,.65,.1))),k*.30),air,k*.40);
          c=mix(mix(c,air,extinction),original,daylight);
          ${PHONE?'':'if(shade>0.)c+=scatter*texture2D(ao,v).g*(1.-smoothstep(24.,46.,d))*smoothstep(apart_.x+4.,apart_.x+14.,d)*smoothstep(.2,2.6,elevation)*(1.-.92*daylight);'}}
        // The phone backdrop has no depth. Evaluate the beam on a plane
        // just beyond the path so cached and live foliage share the light.
        if(canopy.w>.01 && apart_.y>0. && d>apart_.x+2.){
          float plane=apart_.x+4.;
          float y=altitude.x+plane*(altitude.y+altitude.z*(v.y-.5));
          float x=canopy.x+(v.x-.5)*canopy.y*plane-y*canopy.z;
          float gap=sin(x*.89)+.53*sin(x*2.15+.3)+.23*sin(x*4.85+.22*y);
          float ray=smoothstep(.12,1.75,gap)*canopy.w*smoothstep(1.2,3.8,y)
                   *smoothstep(apart_.x+5.,apart_.x+9.,d);
          c+=scatter*vec3(.19,.132,.052)*ray;
        }
        // Keep glow off the playing plane, including dark outlines.
        float bloom=apart_.x>0.?smoothstep(apart_.x+4.,apart_.x+8.,d):.65;
        ${shared.uCanal ? `vec4 small=texture2D(b1,v),large=texture2D(b2,v);
        float sky=step(.999999,sceneZ);
        // A filtered portal edge can also have negative alpha over sky.
        // Reject it away from the sun. Coverage itself comes from the sky shader.
        float disc=0.;
        if(sky>0. && sampleLight.a<0. && sampleLight.a>=-.181 &&
           length((v-sunUV.xy)*vec2(canopy.y,altitude.z))<(uBlood>0.?.17:.105))
          disc=min(1.,-sampleLight.a/.18);
        if(disc>0.)sampleLight.a=0.;
        float light=(small.a+large.a)*(1.-sky);
        float pane=lampShare(sampleLight)*(1.-sky);
        // Use the existing depth for decks with a material of their own.
        float pool=doorway(vec3(canopy.x+(v.x-.5)*canopy.y*d,elevation,road-d));
        float gate=clamp(-sampleLight.a,0.,1.);
        float actor=1.-smoothstep(.01,.12,abs(sampleLight.a-.5));
        gate=max(gate,pool*(1.-actor));
        float surround=clamp(1.-sampleLight.a,0.,1.)*(1.-actor);
        surround=max(surround,smoothstep(road+1.,road+2.6,d)*smoothstep(.2,.65,elevation));
        float local=max(pane,surround*smoothstep(.002,.09,light));
        vec3 ordinaryLight=c+small.rgb*.22+large.rgb*.20;${style.lamps?.haloNight!=null ? `
        // Trim the light on polished surrounds without dimming the pane.
        float trim=openNight*(1.-pane)*${scalar(1-style.lamps.haloNight)};
        // The red moon already dims the ambient light on the wood.
        ordinaryLight-=trim*(c*.64*(1.-smoothstep(0.,.55,uBlood))+small.rgb*.22+large.rgb*.20);` : ''}
        ${litBloom}` : `c+=${scalar(curve.glow ?? 1)}*bloom*(texture2D(b1,v).rgb*${PHONE?'.055':'.144'}+texture2D(b2,v).rgb*${PHONE?'.19':'.16'});`}
        ${shared.uCanal ? 'float redSky=sky*smoothstep(0.,.6,uBlood);vec3 skyBeforeGrade=c;' : ''}
        ${style.glsl?.grade ?? ''}
        ${shared.uCanal ? `if(redSky>0.){
          vec3 eased=mix(c,skyBeforeGrade,.76*redSky);
          vec3 weights=vec3(.2126,.7152,.0722);
          c=eased*(dot(c,weights)/max(.000001,dot(eased,weights)));
        }` : ''}
        c*=tint*exposure*${scalar(curve.exposure ?? 1)};c=film(c);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,(sat+.06*daylight)*${scalar(curve.saturation ?? 1)}),0.);
        // Preserve dark chroma and lift the centre of the playing lane.
        ${curve.contrast != null ? `c=max(vec3(0.),(c-.18)*${scalar(curve.contrast)}+.18);` : ''}
        c*=.93+.16*smoothstep(.04,.44,l);
        vec2 q=v-vec2(.5,.46);c*=${scalar(1+.048*(curve.vignette ?? 1))}-dot(q,q)*${scalar(.49*(curve.vignette ?? 1))};${shared.uCanal ? `
        // Keep the rim on the frame and wall, including the faint end of the glow.
        float warmRim=smoothstep(.0001,.015,light);
        c=mix(refine(c,redSky,uBlood),c,max(actor,warmRim));
        // Only the visible face uses the ordinary tone curve, never its halo.
        if(disc>0.){
          vec3 face=neutral((sampleLight.rgb+small.rgb*.22+large.rgb*.20)*tint*exposure/(1.-.09*uBlood));
          face=max(mix(vec3(dot(face,vec3(.2126,.7152,.0722))),face,sat),0.);
          c=mix(c,face*(1.-dot(v-.5,v-.5)*.26),disc);
        }
        // Keep the doorway, the live view and its pool on the original shoulder.
        ordinaryLight=mix(ordinaryLight,sampleLight.rgb+small.rgb*.22+large.rgb*.20,gate);
        local=max(local,gate);
        if(local>0.){
          // The red grade has already taken blue out of the ambient light.
          vec3 warm=neutral(ordinaryLight*tint*exposure*(1.+.045*uBlood*gate));
          float value=dot(warm,vec3(.2126,.7152,.0722));
          // The pool washes out on dark decks but adds too much gold on bright stone.
          float paving=pool*mix(.10,-.033,smoothstep(.12,.36,value));
          warm=max(mix(vec3(value),warm,sat-gate*(.022+.058*uBlood)+paving),0.);
          vec2 offset=v-.5;
          c=mix(c,warm*(1.-dot(offset,offset)*.26),local);
        }` : style.calm || style.shadows ? 'c=refine(c,0.,0.);' : ''}c=mix(c,vec3(1.,.97,.88),white);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        gl_FragColor=vec4(c,1.);}`,{sunUV,uDoors:doors,road:{value:0},uBlood:shared.uBlood,uCool:shared.uCool,uPale:shared.uPale, daylight:{value:0}, openNight:{value:0}, canopy:{value:new T.Vector4()}, scatter:{value:new T.Color()}, altitude:{value:new T.Vector3()}});
    }
    this.occ = new T.WebGLRenderTarget(4, 4, {depthBuffer: false}); this.exposure = 1; this.shade = 0.8; this.turns = 1; this.turn = 0; this.waits = {mirror: 0, shadows: 0}; this.less = false; this.fresh = true; // turns: 1 = mirror and shadows in every picture, 2 = in turns, more = in turns, and other pictures neither. backdrop: view/backdrop.js. fresh: both in the next one
  }
  // Seen from the side, everything behind the road steps back a little, so that people and enemies stand out. from = distance of the road, 0 = off
  apart(camera, from, now, much = 1) { const L = this.last.uniforms; L.apart_.value.set(from, from ? 0.55 * much : 0); L.air.value.copy(now.fog).multiplyScalar(0.62);
    if(!FINE || !shared.uFine.value)return;
    L.openNight.value=now.night*(1-Math.max(shared.uCool.value,shared.uPale.value));
    L.air.value.lerp(L.scatter.value.copy(now.fog).lerp(now.hemi[0],.48).multiplyScalar(.53),shared.uFine.value);
    if (style.air?.colour) L.air.value.lerp(L.scatter.value.set(style.air.colour),shared.uFine.value);
    const e=camera.matrixWorld.elements;
    L.canopy.value.set(camera.position.x,2/camera.projectionMatrix.elements[0],now.light.x/Math.max(.4,now.light.y),now.canopy||0);
    L.road.value=camera.position.z;
    L.altitude.value.set(camera.position.y,-e[9],2*e[5]/camera.projectionMatrix.elements[5]);
    const d=L.sunUV.value.copy(now.dir).transformDirection(camera.matrixWorldInverse);
    const facing=-d.z;
    d.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5);
    d.z=from && facing>.5 ? 1 : 0;
    L.scatter.value.copy(now.sun).multiplyScalar(.081*now.strength*(style.air?.strength ?? 1));
  }
  size(w, h, less = this.less) { this.w = w; this.h = h; this.less = less; /* fewer points than the canvas has */ this.main.setSize(w, h); this.occ.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.c, 10], [this.d, 10]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }
  antialias(n) { if (n !== this.samples) { this.samples = this.main.samples = n; this.main.dispose(); } }
  // Orders the programs of the passes, so that the first picture finds them ready. Answers true once they are.
  ready() { const r = this.r, was = r.getRenderTarget(), all = [[this.bright, this.a], [this.blur, this.a], [this.ao, this.occ], [this.last, null]], has = m => r.properties.get(m).currentProgram; for (const [m, to] of all) if (!has(m)) { this.quad.material = m; r.setRenderTarget(to); r.compile(this.scene, this.cam); } r.setRenderTarget(was); return all.every(([m]) => has(m).isReady()); }
  bones = scene => sendBones(this.r, scene);
  get heavy() { const t = this.turn % this.turns, w = this.waits; return PHONE && !this.fresh && this.turns > 2 && (t === 0 || t === this.turns >> 1 || w.mirror > 0 || w.shadows > 0); } // will the next picture have the mirror or the shadows to draw?
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, B = this.blur.uniforms, L = this.last.uniforms; const S = r.shadowMap, all = this.fresh || this.turns < 2 || !this.sun?.shadow.map, turn = this.turn++ % this.turns, back = this.backdrop; let due = !!this.before && (all || turn === 0), shadows = all || turn === (this.turns >> 1); skip = true; scene.updateMatrixWorld(); skip = false; scene.matrixWorldAutoUpdate = false; if (PHONE && this.turn & 1) fit(camera, this.h); if (!this.late) sendBones(r, scene); /* late: as three.js does it, for tests/cost.js */ S.autoUpdate = false; S.needsUpdate = !this.sun?.shadow.map; paintBlades(r, camera); const w = this.waits, spare = PHONE && this.spare, busy = back?.begin(camera, PHONE && !all && (spare || due || shadows || w.mirror || w.shadows)) || spare; this.fresh = this.spare = false; /* spare: this picture had a big job before it came here */ if (PHONE && !all) { // one big job in a picture: a strip of the far land, the mirror or the shadows. What finds the place taken waits, three pictures at most. A strip never takes it, unless all of the far land has to be new
      w.mirror = due || w.mirror ? w.mirror + 1 : 0; w.shadows = shadows || w.shadows ? w.shadows + 1 : 0; due = w.mirror > (busy ? 3 : 0); shadows = !due && w.shadows > (busy ? 3 : 0); if (due) w.mirror = 0; if (shadows) w.shadows = 0; } if (due) { slightly(scene, 0, () => this.before(camera)); this.go(); } // the mirror in the water, with the shadows of the picture before
    // The render clears by itself, after the shadows: cleared before, a graphics card like Apple's puts the empty picture aside and fetches it back.
    S.needsUpdate = shadows && !this.keepShadows; r.autoClear = true; r.setRenderTarget(this.main); slightly(scene, camera.projectionMatrix.elements[5] * this.h / 2 / Math.max(1, camera.position.z) /* on the road */, () => { back?.cut(camera, S.needsUpdate); joints.on = true; this.forget(true); try { r.render(scene, camera); } finally { this.forget(false); } joints.on = false; back?.uncut(); }); this.go(); r.autoClear = false; scene.matrixWorldAutoUpdate = true; picture = 0;
    if (all || !PHONE || this.turn & 1) { /* phones: the glow of the picture before does as well */ this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.a);
    const soften = (from, to) => { B.t.value = from.texture; B.dir.value.set(1 / from.width, 0); this.pass(this.blur, to); B.t.value = to.texture; B.dir.value.set(0, 1 / from.height); this.pass(this.blur, from); };
    soften(this.a, this.b); B.t.value = this.a.texture; B.dir.value.set(1 / this.c.width, 0); this.pass(this.blur, this.c); soften(this.c, this.d); soften(this.c, this.d); }
    L.t.value = this.main.texture; L.depth.value = this.main.depthTexture; L.b1.value = this.a.texture; L.b2.value = this.c.texture; L.px.value.set(1 / this.w, 1 / this.h); L.near.value = camera.near; L.far.value = camera.far; L.exposure.value = this.exposure; if (L.finer) L.finer.value = this.less ? 1 : 0; L.shade.value = this.shade;
    if (this.shade > 0) { const A = this.ao.uniforms; A.depth.value = this.main.depthTexture; A.px.value.set(1 / this.w, 1 / this.h); A.near.value = camera.near; A.far.value = camera.far; const h = Math.tan(camera.fov * Math.PI / 360); A.cam.value.set(h * camera.aspect, h); this.pass(this.ao, this.occ); L.ao.value = this.occ.texture; L.apx.value.set(1 / this.occ.width, 1 / this.occ.height); } L.rest.value = back?.on ? 1 : 0; this.pass(this.last, null); back?.end();
  }
}
