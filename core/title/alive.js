import {night} from './night.js';
import {guests} from './guests.js';
// The song is also the clock for hands, feet and the lights on the bank.
import {glove, workPose} from './pose.js';
import {NOTES, drumBeat, lips, hands} from './song.js';
import {props} from './props.js';
import {newBanjo} from './banjo.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const smooth = (t,a,b) => soft((t-a)/(b-a));
const span = (t,a,b,c,d) => smooth(t,a,b)*(1-smooth(t,c,d));
const drumNotes = NOTES.filter(n=>drumBeat(n[0]));
const sides = [-1,1], names = ['L','R'];
const EYES = [[[169, 451, 288, 451, 303, 466, 303, 512.5, 195, 512.5, 169, 501], 204], [[480, 451, 599, 451, 599, 501, 573, 512.5, 465, 512.5, 465, 466], 483]]; // the whites in her face picture (768 dots), and where each iris starts

// Her bow is part of her figure. This finds it: the pieces her left hand carries that reach further than her fist. Gives the triangles of the bow, and those of the rest.
function apart(g, bones) {
  const p = g.attributes.position, joint = g.attributes.skinIndex, ix = g.index.array, up = Array.from({length: p.count}, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), far = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); } for (let i = 0; i < ix.length; i += 3) { up[top(ix[i])] = top(ix[i + 1]); up[top(ix[i])] = top(ix[i + 2]); }
  for (let i = 0; i < p.count; i++) { const t = top(i), hers = /^(foreL|nock)$/.test(bones[joint.getX(i)].name); far.set(t, hers ? Math.max(far.get(t) ?? 0, Math.abs(p.getZ(i))) : NaN); }
  const bow = [], rest = []; for (let i = 0; i < ix.length; i += 3) (far.get(top(ix[i])) > 0.066 ? bow : rest).push(ix[i], ix[i + 1], ix[i + 2]); return bow.length ? {bow: new ix.constructor(bow), rest: new ix.constructor(rest)} : null;
}

export async function alive(c, base, yaw0) {
  const {T, camera, group, still} = c, el = c.renderer.domElement, shut = new Image(), closed = async (n = 0) => { shut.src = new URL(`./blink.webp${n ? '?again=' + n : ''}`, import.meta.url); try { await shut.decode(); } catch (e) { if (n > 4) throw e; await new Promise(ok => setTimeout(ok, 500 << n)); return closed(n + 1); } }; /* asked for again if it gets lost */ const [things] = await Promise.all([props(T, c.sella.look.finish), closed(), c.load(['fire'])]);

  /* ---------- her face: the same drawing with the irises moved between the lids ---------- */
  const faces = []; c.sella.root.traverse(o => { if (o.isMesh && o.material.name === 'face') faces.push(o.material); });
  const open = faces[0].map, page = Object.assign(document.createElement('canvas'), {width: 768, height: 768}), pen = page.getContext('2d'), face = new T.CanvasTexture(page); Object.assign(face, {colorSpace: T.SRGBColorSpace, flipY: false, anisotropy: 8, wrapS: open.wrapS, wrapT: open.wrapT});
  let drawn = '';
  // her open mouth, in the same flat shapes as the rest of her face; it covers the closed one
  function shape(colour){
    pen.fillStyle=colour; pen.beginPath();
    for(let i=1;i<arguments.length;i+=2)pen.lineTo(arguments[i],arguments[i+1]);
    pen.fill();
  }
  function mouthOf(gap,wide){
    const h=9+gap*50, w=wide<0 ? 58+wide*27 : 58+wide*14;
    pen.fillStyle=skinColour; pen.fillRect(300, 622, 168, 54); const n = w * 0.62, low = w * 0.7;
    pen.save(); pen.translate(384,634-gap*7);
    shape('#964232', -w - 5, 1, -n, -7, n, -7, w + 5, 1, low + 5, h + 3, -low - 5, h + 3); shape('#e0906e', -low, h, low, h, low * 0.62, h + 11, -low * 0.62, h + 11); shape('#4a1c22', -w, 2, -n, -1, n, -1, w, 2, low, h - 1, -low, h - 1);
    if (h > 30) shape('#c4605a', -low * 0.6, h - 1, -low * 0.42, h - 10, low * 0.42, h - 10, low * 0.6, h - 1); if (wide > -0.5) { const t = Math.min(9, h * 0.32); shape('#f1e6d8', -w + 5, 1, -n, -1, n, -1, w - 5, 1, w - 9, t, -w + 9, t); } shape('#d5946f', -19, h + 17, 19, h + 17, 19, h + 22, -19, h + 22);
    pen.restore();
  }
  function draw(dx,dy,blink,gap=0,wide=0,smile=0,quiet=0,relax=0) {
    dx=Math.round(dx); dy=Math.round(dy);
    gap=Math.round(gap*24); wide=gap?Math.round(wide*6):0; smile=Math.round(smile*6);
    const lid=blink?10:Math.round(quiet*8);
    const brow=Math.round(6*relax);
    const key=brow*200000000+lid*10000000+smile*1000000+dx*12000+dy*512+gap*13+wide;
    if(key===drawn)return;
    drawn=key;
    pen.drawImage(lid?shut:open.image,0,0,768,768);
    if(lid && lid<10){
      // Narrow the strip of iris under the painted lid as she sings softly.
      const k=1-lid*.1;
      for(const [,x] of EYES)pen.drawImage(open.image,x-40,444,160,79,x-40,496-52*k,160,79*k);
    }
    if (!lid && (dx || dy)) for (const [white, x] of EYES) { pen.save(); pen.beginPath(); for (let i = 0; i < 12; i += 2) pen.lineTo(white[i], white[i + 1]); pen.clip(); pen.fillStyle = '#e6dccd'; pen.fillRect(160, 440, 450, 80); pen.drawImage(open.image, x, 452, 81, 68, x + dx, 452 + dy, 81, 68); pen.restore(); }
    if(brow){
      // Ease the inner ends up, keeping the taper of the original brows.
      pen.fillStyle=skinColour;
      pen.fillRect(129,370,201,48);pen.fillRect(438,370,201,48);
      for(const side of sides){
        pen.save();pen.translate(384,0);pen.scale(side,1);
        shape('#492f2c',59,386-3*brow,200,382-2*brow,244,403,244,410,191,408-2*brow,61,416-4*brow);
        pen.restore();
      }
    }
    if(gap) mouthOf(gap/24,wide/6);
    else if(smile){
      pen.fillStyle=skinColour;pen.fillRect(300,622,168,54);
      pen.strokeStyle='#803f34';pen.lineWidth=11;pen.lineCap='round';
      pen.beginPath();pen.moveTo(341-smile,639-2*smile);
      pen.quadraticCurveTo(384,646+smile*3,427+smile,639-2*smile);
      pen.stroke();
    }
    face.needsUpdate=true;
  }
  pen.drawImage(open.image, 0, 0, 768, 768); const skin = pen.getImageData(384, 700, 1, 1).data, skinColour=`rgb(${skin[0]},${skin[1]},${skin[2]})`; draw(0, 0); for (const m of faces) m.map = face;

  /* ---------- the campfire ---------- */
  const camp = new T.Group(), wood = c.model('fire'), heat = {value: 0}, own = !c.phone, glow = own ? new T.PointLight('#ff9340', 0, 9, 1.8) : c.lamps[2]; if (!own) { glow.color.set('#ff9340'); glow.intensity = 0; glow.distance = 9; glow.decay = 1.8; } /* phones: a fifth light would need every drawing program of the title once more, 3 s of waiting */ wood.scale.setScalar(0.62);
  const flames = new T.Mesh(new T.PlaneGeometry(0.92, 0.9), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {heat, t: c.shared.uTime},
    vertexShader: 'varying vec2 u;uniform float heat;void main(){u=uv;vec4 o=modelMatrix*vec4(0.,0.,0.,1.);vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*position.x*(.6+.4*heat)*(1.+.1*max(0.,heat-1.))+vec3(0.,(position.y+.45)*(.35+.65*heat),0.),1.);}',
    fragmentShader: `varying vec2 u;uniform float heat,t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 p=vec2(u.x*2.-1.,u.y);p.x+=(n(vec2(p.x*1.6,p.y*2.4-t*1.7))-.5)*.75*p.y;p.y/=.5+.3*n(vec2(p.x*2.6+7.,t*.9))+.14*(1.-abs(p.x));float w=.6*sqrt(max(0.,1.-p.y))*smoothstep(-.12,.2,p.y);if(p.y>1.)discard;float e=abs(p.x)/max(w,.001)+.55*(n(vec2(p.x*4.,p.y*3.5-t*2.6))-.5)+p.y*.32;
        float a=smoothstep(1.,.86,e),b=smoothstep(.72,.6,e),d=smoothstep(.42,.3,e+p.y*.25);vec3 k=mix(mix(vec3(1.25,.3,.05),vec3(1.89,.81,.14),b),vec3(2.84,2.18,.87),d);gl_FragColor=vec4(k*a*smoothstep(.0,.12,heat),1.);}`}));
  flames.position.y = 0.06; flames.frustumCulled = false; glow.position.y = 0.62; camp.add(wood, flames); if (own) camp.add(glow); group.add(camp);


  const banjo=newBanjo(T, things.banjo), drum=things.drum;
  const sticks=[drum.getObjectByName('left'),drum.getObjectByName('right')];
  group.add(banjo.root,drum);
  const lights=night(c,base,things.lamp,camp,banjo), friends=guests(c,base,lights);
  const herLight = c.sella.lit; c.sella.lit = (camera, renderer, p, light) => { herLight(camera, renderer, p, light); things.lit(camera, renderer, p, light); };

  /* ---------- her bow rests in the grass behind the flowers ---------- */
  const inHand = [], laid = new T.Group(); laid.visible = false; group.add(laid);
  c.sella.root.traverse(o => { if (!o.isSkinnedMesh || !['cloth', 'line'].includes(o.material.name)) return; const cut = apart(o.geometry, o.skeleton.bones); if (!cut) return; const own = o.geometry.userData; for (const g of new Set([own.fine || o.geometry, own.light || o.geometry])) { const c = apart(g, o.skeleton.bones); if (c) inHand.push([g, g.index, new T.BufferAttribute(c.rest, 1)]); } // phones: the body for far away too
    const g = new T.BufferGeometry(), m = o.material.clone(); for (const [n, a] of Object.entries(o.geometry.attributes)) if (!n.startsWith('skin')) g.setAttribute(n, a); g.setIndex(new T.BufferAttribute(cut.bow, 1)); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; const b = new T.Mesh(g, m); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; b.position.set(-0.185, -0.65, 0); laid.add(b); });
  // dress() replaces the cloth before the first layout. Remove the bow
  // from that copy too, including the outline which shares its index.
  const unstring=()=>c.sella.root.traverse(o=>{
    if(!o.isSkinnedMesh || !['cloth','line'].includes(o.material.name))return;
    const g=o.geometry, cut=apart(g,o.skeleton.bones);
    if(cut)inHand.push([g,g.index,new T.BufferAttribute(cut.rest,1)]);
  });
  const layDown = down => { if (laid.visible === down) return; laid.visible = down; for (const [g, all, rest] of inHand) g.setIndex(down ? rest : all); };

  /* ---------- the cursor ---------- */
  const cursor = {x: 0, y: 0, last: -99}, eye = new T.Vector3(), at = new T.Vector3(); let clock = 0;
  const move = e => { const r = el.getBoundingClientRect(); cursor.x = (e.clientX - r.left) / r.width * 2 - 1; cursor.y = 1 - (e.clientY - r.top) / r.height * 2; cursor.last = clock; }, leave = () => { cursor.last = Math.min(cursor.last, clock - 9); };
  addEventListener('pointermove', move, {passive: true}); document.documentElement.addEventListener('pointerleave', leave);


  const me={x:.9,z:2.44,yaw:yaw0,mode:'stand',home:1,play:0}, spot={side:-1};
  const h={}, mouth=[0,0], upAxis=new T.Vector3(0,1,0), dir=new T.Vector3();
  let begun=false, first=true, pulse=0, t=0, lit=0, run=0, audible=false;
  const pose=c.pose, head={x:-.3,y:0}, look={x:0,y:0}, kept=[], {J}=c.sella;
  const squat=workPose(T,J);
  const tails=[J.sway_scarfA,J.sway_scarfB];
  const seated = new T.Quaternion(), lower = new T.Quaternion(), legs = new T.Euler();
  let seat = 0, kneel = 0, blink = 0, next = 3, savedPose = false, previous = me.mode, settle = 1, duration = 1;
  // Save once per joint, including translations. In particular a deep
  // crouch must never become the starting pose of the following frame.
  for (const name of ['hips','chest','head','armL','armR','foreL','foreR','legL','legR','shinL','shinR','coatL','coatR','sway_scarfA','sway_scarfB'])
    kept.push({o:J[name], q:new T.Quaternion(), p:new T.Vector3(), fromQ:new T.Quaternion(), fromP:new T.Vector3(), shownQ:new T.Quaternion(), shownP:new T.Vector3()});
  const watch = window.KEEP ? {} : null;

  if (watch) {
    for(const [key,obj] of Object.entries({bow:laid,banjo:banjo.root,left:sticks[0],right:sticks[1],drum}))
      watch[key]={obj,left:new T.Vector3(),right:new T.Vector3()};
    window.evening=me.inspect={watch,me,base,J,glove,banjo,drum,camp,c,NOTES,lights,friends};
  }
  const watched=watch && Object.values(watch);
  function touch(key,n,point,k) {
    if (!k) return;
    const side = n>0 ? 'L' : 'R', yaw = c.sella.root.rotation.y, f = Math.sin(yaw), g = Math.cos(yaw);
    if (watch && key && k>=1) {
      const o = watch[key]; o[side] = true; (n>0 ? o.left : o.right).copy(point);
    }

    eye.set(n*g-.32*f,-.72,-n*f-.32*g);
    if(key==='banjo' && n===-spot.side) {
      eye.y+=1.17*h.twist;
      eye.z+=.48*h.twist;
    }
    banjo.reach(J,side,point,eye,k);
  }
  // The idle mallet waits just above the slit. Lift from the elbow
  // first, then open the wrist, letting it rebound after contact.
  function beaters(){
    const held=span(t,42.45,42.93,51.08,51.54);
    const lift=span(t,42.94,43.13,50.89,51.07);
    for(let i=0;i<2;i++){
      const o=sticks[i], n=2*i-1;
      let height=.16;
      for(let j=i;j<drumNotes.length;j+=2){
        const note=drumNotes[j], delta=t-note[0]/1.5;
        if(delta<-.64 || delta>.42)continue;
        const crest=.72+.28*note[1];
        height=delta<0 ? crest*soft(-delta/.225)-(crest-.16)*smooth(-delta,.225,.64)
          : .16*soft(delta/.25)+.27*crest*span(delta,0,.135,.135,.42);
      }
      // Rest both heads on the outer tongue. Swing out over the log,
      // keeping the mallets on the fire side of her cheek throughout.
      const s=spot.side, rise=height*lift;
      const dx=s*.031*(1-lift)-n*.068*lift+s*.057*rise;
      const dy=.012*(1-lift)-.035*lift+.165*rise;
      const dz=Math.sqrt(.233**2-dx*dx-dy*dy);
      const x=n*.079+s*(n===s?.12:.103)*rise;
      const z=.012*(1-lift)-.027*lift+.02*rise;
      o.position.set(x-dx,.322-dy+.337*rise,z-dz);
      o.quaternion.setFromUnitVectors(upAxis,dir.set(dx,dy,dz).normalize());
      touch(o.name,n,o.getWorldPosition(at),held);
    }
  }
  // Two short forked branches cradle the neck above the heel of the banjo.
  const rest=new T.Group(), bark=new T.MeshStandardMaterial({color:0x815438});
  const branch=new T.CylinderGeometry(.017,.027,1,7);
  for(const n of sides){
    const prop=new T.Mesh(branch,bark);
    prop.position.set(n*.042,.173,0);prop.scale.y=.35;prop.rotation.z=-n*.19;
    rest.add(prop);
  }
  const crossbar=new T.Mesh(branch,bark);
  crossbar.rotation.z=PI/2;crossbar.scale.set(.84,.158,.84);
  crossbar.position.set(0,.317,.016);rest.add(crossbar);
  group.add(rest);
  return {
    me, act(){begun=true;}, begin(){begun=true;},
    layout(cx,half,home){
      spot.x=home-base;
      const s=camera.aspect<=1.2 ? 1 : -1;
      if(spot.fire!=null && s===spot.side)return;
      spot.side=s;
      const fire=spot.fire=s<0 ? -2.3 : 3.75, x=spot.seat=fire-s*1.04;
      camp.position.set(base+fire+s*.38,0,2.42);
      laid.position.set(base+fire-s*.24,.068,1.03);
      laid.rotation.set(.055,PI/2-s*.25,PI/2,'YXZ');
      if(!laid.visible)unstring();
      layDown(true);
      banjo.lay(at.set(base+x-s*.49,.133,2.332),lower.setFromEuler(legs.set(-.36,s*.16,-s*.13,'YXZ')));
      rest.position.set(base+x-s*.454,0,2.216);
      drum.position.set(base+x+s*.455,0,2.63);
      drum.rotation.set(0,s*.86,0);
    },
    update(dt,playing) {
      clock+=dt;
      const beat=window.menuBeat?.();
      audible=beat!=null;
      const last=pulse;
      // The audio clock may stop while the camera leaves the bank.
      if(begun && !still) pulse=audible && !playing ? beat%192 : (pulse+1.5*dt)%192;
      if(last-pulse>96) first=false;
      t=pulse/1.5;
      const s=spot.side, dist=Math.abs(spot.seat-spot.x);
      const walk=first ? clamp((t-.05)/1.94,0,1) : 1;
      const travel=walk+(soft(walk)-walk)*.55;
      const seated=first ? smooth(t,3.09,4.59) : 1;
      // Transfer the neck between beats 62 and 64, then back between 78 and 80.
      const playDrum=span(t,42.17,43.12,51,51.79);
      const warm=t>120 ? smooth(t,123.3,125) : first ? 0 : 1-smooth(t,3,5);
      me.warm=warm;
      me.x=spot.x+(spot.seat-spot.x)*travel;
      me.z=2.44-.215*travel;
      me.home=1-smooth(travel,0,.13);
      me.mode=travel===0?'stand':travel<1?'run':!seated?'work':'sit';
      me.play=span(t,first?5.04:5.25,first?7.12:7.33,40.79,42.51)+span(t,51.53,53.23,121.2,123.25);
      const turn=s*(1.37-1.49*seated+.65*playDrum+1.02*warm);
      me.yaw+=(turn-me.yaw)*(1-Math.exp(-dt*6))*(begun?1:0);
      if(!first || t>2.65) lit=Math.min(1,lit+dt*1.35);
      heat.value=soft(lit)*(.94+.026*Math.cos(pulse*2*PI));
      flames.visible=lit>0;
      if(!own) glow.position.copy(camp.position).y+=.62;
      glow.intensity=heat.value*(12.4+1.1*Math.sin(clock*7.3)*Math.sin(clock*3.1));
      if(savedPose) for(const {o,q,p} of kept){o.quaternion.copy(q);o.position.copy(p);}
      c.at.set(base+me.x,-.016,me.z);
      pose.yaw=me.yaw; pose.mode=me.mode; pose.vy=pose.flip=0;
      pose.speed=39*Math.min(1,Math.abs(travel*dist-run)/Math.max(.0001,dt));
      run=travel*dist; pose.run=run/1.02*2*PI/.082; pose.wind=.6;
      return me;
    },
    after({J},dt){
      const s=spot.side, d=-s;
      if (!savedPose && J.footL) for (const o of [J.footL,J.footR])
        kept.push({o, q:new T.Quaternion(), p:new T.Vector3(), fromQ:new T.Quaternion(), fromP:new T.Vector3(), shownQ:new T.Quaternion(), shownP:new T.Vector3()});
      // Blend the whole base pose through sitting down and getting up.
      if (previous !== me.mode && savedPose) {
        duration = me.mode==='sit' ? 1.4 : previous==='sit' ? .38 : .28;
        settle = 0; previous = me.mode;
        for (const b of kept) {
          b.fromQ.copy(b.shownQ); b.fromP.copy(b.shownP);
        }
      }
      settle = Math.min(1,settle+dt/duration);
      for (const b of kept) {
        b.q.copy(b.o.quaternion); b.p.copy(b.o.position);
        if (settle < 1 && !b.o.name.startsWith('sway_')) {
          b.o.quaternion.slerp(b.fromQ,1-soft(settle)); b.o.position.lerp(b.fromP,1-soft(settle));
        }
        b.shownQ.copy(b.o.quaternion); b.shownP.copy(b.o.position);
      }
      savedPose = true;
      kneel += ((me.mode==='work' ? 1 : 0)-kneel)*(1-Math.exp(-dt*10));

      if(watch)for(const o of watched)o.L=o.R=false;
      hands(pulse,h);
      const tap=(.5+.5*Math.cos(pulse*2*PI))**3;
      const count=span(t,18.19,18.6,20.84,21.24);
      const hush=span(t,72.88,73.28,83.42,83.85), listen=span(t,73.28,75.2,82.33,83.75), quiet=span(t,63.6,65,72.7,74.2);
      const end=span(t,116.36,118.62,120.4,121.88);
      const tune=span(t,first?7.16:8.1,first?7.85:9.2,first?16.96:12.51,first?17.98:13.6);
      const phrase=first ? (t<12.5?t-1.42:t-6.02) : t-2.6;
      const ear=tune*span(phrase,6.81,7.55,9.78,10.8);
      h.peg=tune*span(phrase,7.45,8.33,9,9.7);
      h.twist=span(phrase,8.29,8.7,8.98,9.48)*h.peg;
      h.second=t>=12.5?1:0;
      h.sink=hush*.76+smooth(t,116.36,118.62);
      const pluck=span(phrase,6.53,6.87,9.57,9.91);
      h.strum+=(1.7*pluck-.85-h.strum)*tune;
      h.strum*=1-Math.max(hush,end,count*.48);
      h.neck+=(.48-h.neck)*Math.max(hush,end,tune);
      h.hit=h.hit*(1-hush)+tune*(Math.exp(-Math.abs(phrase-6.7)*7)+Math.exp(-Math.abs(phrase-9.74)*7));
      const rhythm=span(t,15.7,18,116,118)*(1-listen);
      const full=span(t,94,97,113.5,117);
      const sway=Math.sin(pulse*PI/4)*rhythm*(.83+.39*full-.55*quiet);
      h.strum*=1+.17*full;
      const tip=span(me.play,0,.32,.43,.98);
      const drumming=span(t,42.24,43.05,51,51.64);
      const hit=NOTES[h.index-1], ahead=NOTES[h.index];
      const accent=drumming*Math.max(hit?1-smooth(pulse-hit[0],.025,.4):0,
        ahead?1-smooth(ahead[0]-pulse,0,.24):0);
      const breath=listen*Math.sin((t-74)*PI/4.5);
      J.chest.rotation.z+=sway*.046-d*(.194*tip+.045*ear)+.071*breath;
      J.chest.rotation.y+=d*.21*tip;
      J.chest.rotation.x+=.014*tap*rhythm+(.18+.05*accent)*drumming+.17*me.warm-.122*listen-.041*breath;
      J.hips.rotation.z-=d*.047*tip+s*.121*drumming;
      J.hips.position.x+=d*.048*tip;
      const crouch=first ? span(t,1.9,2.58,3.12,4.47) : 0;
      squat(crouch,.395,.87,.088);
      // Take her weight on the outside palm as she folds her legs under.
      const brace=first?span(t,3.3,4.04,4.5,5.08):0;
      if(brace){
        J.hips.position.y+=(.169-J.hips.position.y)*brace;
        J.hips.rotation.z-=d*.29*brace;
        const shoulder=d>0?J.armL:J.armR;
        shoulder.getWorldPosition(at);
        at.y-=.036*brace;
        shoulder.position.copy(shoulder.parent.worldToLocal(at));
      }
      seat = clamp(seat + (me.mode==='sit' ? 1 : -1)*dt/1.39,0,1);
      const seatedWeight = soft(seat);
      // Split a stride between the two feet. Leave enough bend in the
      // supporting knee to let the other boot pass without digging in.
      const stride=first?span(t,.05,.33,1.71,2):0;
      const phase=run*2*PI/1.02;
      if(!seat) J.hips.position.y=Math.min(J.hips.position.y,.743-.035*stride*Math.sin(phase)**2);
      seated.copy(J.hips.quaternion).invert();
      for(const n of names){
        const leg=J['leg'+n], shin=J['shin'+n], foot=J['foot'+n];
        const yaw=-c.sella.root.rotation.y*seatedWeight+(n==='L'?1:-1)*(.16+((n==='L'?1:-1)===s?-.09:.16)*seatedWeight);
        // Keep the heel at the lip of the bank as the knee comes up.
        const hip=leg.getWorldPosition(at).y;
        const kick=(n==='R' ? d>0 : d<0) ? .135*rhythm*(1-tap) : 0;
        let shinAngle=-1.04, drop=hip-.122-kick*.061;
        if(seat<1){
          const sign=n==='L'?1:-1;
          const reach=sign*(.183*stride*Math.sin(phase)+me.home*.063)-.088*crouch;
          drop-=.011*stride*Math.max(0,sign*Math.cos(phase));
          const length=Math.hypot(reach,drop), angle=-Math.atan2(reach,drop);
          const step=angle+Math.acos(clamp((length*length+.255**2-.378**2)/(.51*length),-1,1));
          shinAngle+=(step-shinAngle)*(1-seatedWeight);
        }
        const thigh=-Math.acos(clamp((drop-.255*Math.cos(shinAngle))/.378,-1,1));
        leg.quaternion.copy(lower.setFromEuler(legs.set(thigh,yaw,0,'YXZ')).premultiply(seated));
        shin.rotation.set(shinAngle-thigh,0,0);
        foot.rotation.set(-shinAngle-kick,0,0);
      }
      // Keep the tails behind the shoulders as the torso folds forward.
      for(const tail of tails){
        tail.rotation.set(-.58-J.chest.rotation.x*.67,.12,.43+.025*Math.sin(clock*1.7));
      }
      J.hips.parent.updateMatrixWorld(true);
      if (seat) for (const n of sides) {
        const knee = J[n>0?'shinL':'shinR'];
        knee.getWorldPosition(at); at.y += .111;
        touch(null,n,at,seatedWeight);
      }

      if(kneel>.0001){
        at.copy(camp.position);at.x-=s*.205;at.y=.27;at.z-=.16;
        touch(null,s,at,kneel);
      }
      if(first && t>3 && t<4.96){
        at.set(base+me.x+d*.315,.051,2.37);
        touch(null,d,at,span(t,3.05,3.87,4.47,4.95));
      }
      if(me.warm)for(const n of sides){
        const wave=Math.sin(pulse*PI/3+n*.72);
        at.set(base+me.x+s*(.49+.035*wave),.55+n*.038+.044*wave,2.39-n*s*.105);
        touch(null,n,at,me.warm);
      }
      banjo.play(J,d,me.play,h,dt,touch);
      beaters();
      lights.update(dt,t,h);
      friends.update(dt,t);
      const body=me.yaw+J.hips.rotation.y+J.chest.rotation.y;
      let yaw=seat ? d*.16 : .62-body, up=seat?.08:.42;
      if(clock-cursor.last<9){
        J.head.getWorldPosition(at);at.y+=.12;
        eye.set(cursor.x,cursor.y,.5).unproject(camera).sub(camera.position);
        eye.multiplyScalar((at.z+1.7-camera.position.z)/eye.z).add(camera.position).sub(at);
        yaw=Math.atan2(eye.x,eye.z)-body;up=Math.atan2(eye.y,Math.hypot(eye.x,eye.z));
      }
      if(me.mode==='run'){
        yaw=0; up=-.22;
      }
      const down=Math.max(tip,tune,me.warm,kneel);
      const playing=span(t,20.9,21.5,40.44,40.8)+span(t,53.27,53.9,72.7,73)+span(t,83.8,84.4,115.7,116.36);
      const fingers=span(t,21.4,22.3,24,24.9)+span(t,57,58,59.1,60)+span(t,92,93,94.7,95.5)+span(t,110,111,112,113);
      const fire=span(t,25,26.2,27.7,29)+span(t,60.1,61,62,63.4)+span(t,86,87,88,89.3);
      const absent=span(t,29.3,30.2,31.7,32.7)+span(t,89.6,90.4,91,92)+span(t,104.8,105.6,106.7,107.5);
      const lift=hit && hit[1]>=.75 ? span(pulse-hit[0],.02,.29,.45,.95) : 0;
      if(clock-cursor.last>=9){
        yaw+=d*(.36*fingers-.95*fire+.82*absent);
        up-=.59*fingers+.39*fire+.31*absent;
        yaw+=(s*(.22-.39*lift)-yaw)*drumming;
        up+=(-.58+.78*lift-up)*drumming;
      }
      // Her glance sets off a little ahead of each instrument change.
      const glance=span(t,40.86,41.49,41.76,42.15)+span(t,50.94,51.54,52.17,53.28);
      yaw+=(d*.65-yaw)*glance;
      up+=(-.4-up)*glance;
      yaw+=(d*(tip*.84+ear*.54)-yaw)*down;
      up+=(-.43-up)*down;
      yaw+=(.78-yaw)*(listen+end);
      up+=(.92-up)*(listen+end);
      yaw = clamp(yaw, -1.35, 1.35); up = clamp(up, -0.6, .95); const slow = 1 - Math.exp(-dt * 6), quick = 1 - Math.exp(-dt * 16);
      head.y += (clamp(yaw * 0.78, -0.95, 0.95) - head.y) * slow; head.x += (clamp(-up * 0.8, -.72, 0.34) - head.x) * slow; look.x += (clamp((yaw - head.y) * 44, -18, 18) - look.x) * quick; look.y += (clamp(-(up + head.x) * 34, -5, 9) - look.y) * quick;

      const lean=J.chest.rotation.x+J.hips.rotation.x;
      J.head.rotation.set(head.x-lean*.8+.105*tune*span(phrase,10,10.32,10.34,10.81)+tap*(.21*count+.047*rhythm)+.35*kneel+.083*accent,head.y,
        -.09*me.home+sway*.062-d*.29*ear-.075*listen);
      if((next-=dt)<0){blink=.13;next=2.8+Math.random()*3.4;}
      blink-=dt;
      lips(audible && me.play===1 ? pulse:null,mouth);
      const slowBlink=span(t,27.35,27.49,27.6,27.79)+span(t,58.8,58.93,59,59.21)+span(t,90.9,91.04,91.13,91.35);
      const smile=playing*(.63-.48*absent)+drumming*(.74+.25*lift);
      draw(look.x,look.y,!still && (blink>0 || ear>.67),mouth[0],mouth[1],smile+span(t,75.38,76.61,82,83.5)+tune*span(phrase,9.98,10.34,10.6,11.1),Math.max(quiet,slowBlink*1.25),playing+drumming);
      for(const m of faces)m.map=face;
    },
    end() { if(watch)delete window.evening; removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); for (const m of faces) m.map = open; face.dispose(); friends.end(); c.sella.lit = herLight; layDown(false); laid.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); branch.dispose(); bark.dispose(); lights.end(); banjo.end(); things.dispose(); flames.geometry.dispose(); flames.material.dispose(); },
  };
}
