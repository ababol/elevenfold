// The musicians who are free sit with Sella and play along (core/rules/band.js, places.js). A level knows only its own: people/mate.glb with play() in view/mate.js.
// c.mates: {level: {make(): a promise of the figure, pose(seconds): how they play}}. c.seated(level) tells night.js that a figure is there.
export function guests(c, base, lights) {
  const here = new Map(), asked = new Set(); let open = true;
  c.seated = n => here.has(n);
  const V = new c.T.Vector3(), herLight = c.sella.lit;
  c.sella.lit = (camera, renderer, p, light) => { lights.music.draw(); herLight(camera, renderer, p, light); for (const a of here.values()) if (a.root.visible) a.lit(camera, renderer, V.copy(a.root.position).setY(a.root.position.y + 0.8), light); };
  const drop = a => { a.root.removeFromParent(); a.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.material.dispose(); } }); };
  return {here,
    /** song: seconds into the song, so that the hands fall on its beats */
    update(dt, song) {
      for (const n of c.joined()) if (c.mates?.[n] && !asked.has(n)) { asked.add(n); c.mates[n].make().then(a => { if (!a) return; if (!open) return drop(a); if (c.phone) a.root.traverse(o => { o.castShadow = false; }); a.root.visible = false; c.group.add(a.root); here.set(n, a); }).catch(() => {}); } // without the figure their lamp still burns
      for (const [n, a] of here) {
        const s = lights.seats[n - 1], on = !!s && lights.light[n - 1] > 0; if (!a.root.visible && on) a.rest(); a.root.visible = on; if (!on) continue;
        a.root.position.set(base + s.x, s.y, s.z); a.root.scale.setScalar(s.scale); a.update(dt, c.mates[n].pose(c.still ? 128 : 128 + song)); a.root.rotation.y = s.turn;
        lights.music.player(n,a);
      }
    },
    end() { open = false; c.sella.lit = herLight; for (const a of here.values()) drop(a); here.clear(); },
  };
}
