// A rod, its line and its float, for anyone who fishes. It only needs to know where the hand is and which way the rod points; the bend, the line, the splash and the fish follow.
//   const f = newFishing(T, {rod, float, fish});  scene.add(f.root);     // Object3D each: rod 1.9 m, grip at 0, tip along +y; fish optional, nose along +y or long along any side
//   f.cast(x, z);  f.bite();  f.lift(true);  f.lift(false);  f.drop();  f.reel(metres);   // throw the float there / it dips / pull it out, with a fish or without / let the fish go / how much line hangs from the tip
//   f.update(dt, hand, yaw, pitch, water, clock);                        // every picture: hand = Vector3 in the world, yaw 0 = +z, pitch 0 = level, water = its height
//   f.tip, f.end: where the tip and the float are now (Vector3).  f.end is a good place to look at.
// A rod with joints low, mid, top and end bends by them and its line starts at end; one without them bends in its shader. A float with a joint end is tied there.
// To change models later: f.wear({rod, float, fish}).
const clamp = v => Math.max(0, Math.min(1, v)), soft = v => { v = clamp(v); return v * v * (3 - 2 * v); };
export function newFishing(T, {rod, float, fish, length = 1.9, floatSize = 1.3, hang = .72} = {}) {
  const root = new T.Group(), pole = new T.Group(), bob = new T.Group(), prey = new T.Group(), bend = {value: 0}, own = []; root.add(pole, bob, prey); prey.visible = false;
  // the rod bends in its shader: towards its own +z, more and more towards the tip
  const supple = m => { m = m.clone(); const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.uniforms.uBend = bend; s.vertexShader = 'uniform float uBend;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{float h=max(0.,position.y)/${length.toFixed(3)};transformed.z+=uBend*h*h;transformed.y-=uBend*uBend*h*h*h*.35;}`); }; m.customProgramCacheKey = () => 'rod' + length; own.push(m); return m; };
  let joints = null, knot = null; const find = (o, n) => o?.getObjectByName(n), put = (box, o) => { if (o) { box.clear(); box.add(o); } };
  const wear = o => { put(pole, o.rod); put(bob, o.float); put(prey, o.fish); if (o.float) knot = find(o.float, 'end') || null; if (!o.rod) return; const j = ['low', 'mid', 'top', 'end'].map(n => find(o.rod, n)); joints = j.every(Boolean) ? j : null; if (!joints) o.rod.traverse(m => { if (m.isMesh) m.material = supple(m.material); }); };
  wear({rod, float, fish}); bob.scale.setScalar(floatSize);

  /* the line: a thin band that always has the same width on the screen */
  const N = 20, at = new Float32Array((N + 1) * 6), ix = []; for (let i = 0; i <= N; i++) { at[i * 6] = at[i * 6 + 3] = i / N; at[i * 6 + 1] = -1; at[i * 6 + 4] = 1; if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const band = new T.BufferGeometry(); band.setAttribute('position', new T.BufferAttribute(at, 3)); band.setIndex(ix); const tip = new T.Vector3(), end = new T.Vector3(), tied = new T.Vector3(), sag = {value: 0};
  const line = new T.Mesh(band, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {a: {value: tip}, b: {value: tied}, sag, tint: {value: new T.Color('#c9d6ee')}},
    vertexShader: `uniform vec3 a,b;uniform float sag;vec4 on(float t){vec3 p=mix(a,b,t);p.y-=sag*4.*t*(1.-t);return projectionMatrix*viewMatrix*vec4(p,1.);}
      void main(){vec4 p=on(position.x),q=on(position.x+.02);float w=projectionMatrix[1][1]/projectionMatrix[0][0];vec2 d=(q.xy/q.w-p.xy/p.w)*vec2(w,1.);d/=max(length(d),1e-5);p.xy+=vec2(-d.y/w,d.x)*position.y*.0017*p.w;gl_Position=p;}`,
    fragmentShader: 'uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.62);}'})); line.frustumCulled = false; root.add(line);
  // Continue the line below the float all the way to the fish's mouth.
  const trace = new T.Mesh(band,line.material.clone());
  trace.frustumCulled = trace.visible = false;
  trace.material.uniforms.a.value = end;
  trace.material.uniforms.b.value = prey.position;
  root.add(trace); own.push(trace.material);
  /* rings on the water */
  const ring = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {age: {value: 9}, k: {value: 1}},
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;uniform float age,k;void main(){float r=length(u),s=0.;for(int i=0;i<2;i++){float t=age-float(i)*.35;if(t<0.||t>2.)continue;s+=smoothstep(.055,0.,abs(r-t*.46-.04))*(1.-t*.5);}gl_FragColor=vec4(vec3(.42,.56,.8)*s*k*(1.-smoothstep(.8,1.,r)),1.);}'})); ring.layers.set(1); ring.renderOrder = 3; root.add(ring);
  own.push(band, line.material, ring.geometry, ring.material);

  const spot = new T.Vector3(), low = new T.Vector3(), was = new T.Vector3(), swing = new T.Vector3(), pull = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), X = new T.Vector3(), M = new T.Matrix4();
  let wantHang = hang, k = 0, to = 0, fast = 1, arc = 0, dip = 0, tug = 0, load = 0, first = true, calm = 3; const splash = p => { ring.position.set(p.x, 0, p.z); ring.material.uniforms.age.value = 0; ring.userData.on = true; };
  const api = {
    root, pole, bob, prey, tip, end, tied, wear, get out() { return k; },
    cast(x, z) { spot.set(x, 0, z); to = 1; fast = .85; arc = .55; prey.visible = false; bob.visible = true; },
    bite() { dip = 1.25; }, lift(withFish) { if (k > .5) splash(end); prey.visible = !!withFish; tug = withFish ? 1 : 0; to = 0; fast = .7; arc = .1; dip = 0; },
    reel(m) { wantHang = m; }, take() { prey.visible = false; tug = 0; }, // somebody took the fish off the line
    drop() { spot.set(end.x, 0, end.z); to = 1; fast = .8; arc = 0; tug = 0; },
    update(dt, hand, yaw, pitch, water, clock, free = 1, guide = null, caught = 0, leader = .17) {
      const s = Math.sin(yaw), c = Math.cos(yaw); Y.set(s * Math.cos(pitch), Math.sin(pitch), c * Math.cos(pitch)); X.set(c, 0, -s); Z.crossVectors(X, Y).normalize(); // +z of the rod looks down and out
      if (Z.y > 0) { X.negate(); Z.negate(); } M.makeBasis(X, Y, Z); pole.quaternion.setFromRotationMatrix(M); pole.position.copy(hand);
      // Roll the reel flat in the grass and stop the pendulum completely.
      if (free < 1) pole.rotateY((1-free)*Math.PI/2);
      dip = Math.max(0, dip - dt); const nibble = dip > 0 ? Math.max(0, Math.sin(dip * 13)) * (dip < .8 ? 1 : .45) : 0, want = to === 0 && tug ? .34 + .05 * Math.sin(clock * 11) * Math.min(1, tug) : nibble * .14 + .05; load += (want - load) * (1 - Math.exp(-dt * 10)); if (free < 1) load *= free; bend.value = load;
      if (joints) { [.2, .42, .62].forEach((v, i) => { joints[i].rotation.x = v * load * 1.7; }); pole.updateMatrixWorld(true); joints[3].getWorldPosition(tip); } else tip.copy(hand).addScaledVector(Y, length - load * load * .35).addScaledVector(Z, load);
      // the end of the line: hanging and swinging under the tip, or out on the water
      if (first) { was.copy(tip); first = false; } pull.copy(tip).sub(was).multiplyScalar(-1.1); was.copy(tip); if (pull.length() < .6) low.add(pull); swing.addScaledVector(low, -26 * dt); low.addScaledVector(swing, dt); swing.multiplyScalar(Math.exp(-1.5 * dt)); low.clampLength(0, .5); low.y = 0;
      if (free < 1) { low.multiplyScalar(free); swing.multiplyScalar(free); }
      const before = k; k = to ? Math.min(1, k + dt / fast) : Math.max(0, k - dt / fast); if (before < 1 && k === 1) { splash(spot); low.set(0, 0, 0); swing.set(0, 0, 0); if (prey.visible) prey.visible = false; }
      const e = soft(k), drop = hang += (wantHang - hang) * (1 - Math.exp(-dt * 4)); end.copy(tip).add(low); end.y -= drop - low.lengthSq() * .5; X.set(spot.x, water + .012 * Math.sin(clock * 1.9) - nibble * .09, spot.z); if (e > 0) end.lerp(X, e); end.y += Math.sin(Math.PI * k) * arc; sag.value = .16 * e * (1 - Math.min(1, dip * 3));
      if (guide && caught) end.lerp(X.copy(guide).addScaledVector(Y.set(0,1,0), leader), caught);
      if (free < 1) {
        end.lerp(X.copy(tip).setY(.044),1-free);
        end.y = Math.max(.044,end.y);
      }
      bob.position.copy(end); bob.rotation.set(low.z * .8 + .12 * e, 0, -low.x * .8 + .1 * e * Math.sin(clock * 1.3)); if (knot) { bob.updateMatrixWorld(true); knot.getWorldPosition(tied); } else tied.copy(end); prey.position.copy(end).add(X.set(0, -.07, 0)); if (prey.visible) prey.rotation.set(low.z, guide ? .52*Math.sin(clock*4) : clock * .9, -low.x + .24 * Math.sin(clock * 15) * (.4 + .6 * Math.max(0, Math.sin(clock * 2.3))));
      if (prey.visible && caught) prey.rotation.set(low.z*(1-caught), (.52*Math.sin(clock*4))*(1-caught), prey.rotation.z*(1-caught));
      // Keep the short leader tied from float to mouth as the catch turns.
      if (guide && prey.visible) prey.position.copy(end).add(X.set(0,-.07,0).applyQuaternion(prey.quaternion));
      trace.visible = prey.visible && !!guide;
      if (k === 1 && nibble > .9 && ring.material.uniforms.age.value > .5) splash(end); if (k === 1 && (calm -= dt) < 0) { calm = 4.5; splash(end); ring.material.uniforms.k.value = .45; } else if (ring.material.uniforms.age.value === 0) ring.material.uniforms.k.value = 1;
      ring.position.y = water + .012; const age = ring.material.uniforms.age; age.value += dt; ring.visible = age.value < 2.4;
    },
    dispose() { for (const o of own) o.dispose(); },
  }; return api;
}
