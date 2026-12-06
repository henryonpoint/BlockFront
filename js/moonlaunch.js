// ===================== moonlaunch.js : the launch rails (Leo's idea) =====================
// Each team's base has a launch station behind it, and from it a rail that runs out along the ground and then sweeps up
// into the sky, ending high over the crater on a tall tower ringed with glowing accelerator hoops. A shuttle waits at
// the station. Walk up to it and press E to climb in: you sit in the cabin looking out of the front, a countdown, and
// it shoots you up the rail and off the end into space... then the stars stretch into streaks as it jumps to light
// speed, everything goes white, and you wake up somewhere on the Moon (your base, an outpost, a fortress or a
// habitat, picked at random). Empty shuttles launch now and then on their own, just to watch.
// (Each computer flies its own shuttles; they are not sent online.)
const LRAILS = [];
let _lPrompt = null, _lOverlay = null, _warp = null;
function lrailAt(R, d) {   // the point and the direction along a rail, d metres from the station
  const pts = R.pts; d = clamp(d, 0, R.len);
  let i = 1; while (i < pts.length - 1 && pts[i].d < d) i++;
  const a = pts[i - 1], b = pts[i], t = (d - a.d) / ((b.d - a.d) || 1);
  const p = new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
  const dir = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
  return { p, dir };
}
function buildMoonLaunch() {
  for (const team of ['blue', 'red']) {
    const s = BASES[team].z > 0 ? 1 : -1, sx = s, z = s * 900, x0 = sx * 110, len = 520, H = 165;
    const y0 = heightAt(x0, z) + 1.6, pts = [];
    for (let i = 0; i <= 52; i++) {
      const d = len * i / 52, x = x0 + sx * d * Math.cos(0), k = d / len;
      pts.push({ d, x, z, y: Math.max(heightAt(x, z) + 1.6, y0 + d * 0.04) + H * Math.pow(k, 2.6) });
    }
    // the length along the curve (it climbs, so it is longer than it is wide)
    let acc = 0; pts[0].d = 0; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].d = acc; }
    const R = { team, pts, len: acc, sx, z, docked: null, out: [], dockT: 0, autoT: 20 + (team === 'red' ? 9 : 0) };
    LRAILS.push(R);
    moonSite(K => {
      // the track: two rails, a spine under them, and a glowing strip down the middle
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        for (const o of [-1.4, 1.4]) K.beam(V3(a.x, a.y, a.z + o), V3(b.x, b.y, b.z + o), 0.45, MNC.shade);
        K.beam(V3(a.x, a.y - 0.9, a.z), V3(b.x, b.y - 0.9, b.z), 0.8, MNC.white);
        MGLOW.add(new THREE.BoxGeometry(0.2, 0.06, 0.2).scale(Math.hypot(b.x - a.x, b.y - a.y) / 0.2, 1, 1).rotateZ(Math.atan2(b.y - a.y, b.x - a.x)), 0x5ad0ff, (a.x + b.x) / 2, (a.y + b.y) / 2 - 0.42, a.z);
      }
      // pylons down to the ground, thicker as the track climbs, and glowing accelerator hoops along it
      for (let i = 2; i < pts.length; i += 2) {
        const q = pts[i], g = heightAt(q.x, q.z), h = q.y - g, t = 0.5 + h * 0.012;
        if (h > 3) for (const o of [-2.6, 2.6]) K.beam(V3(q.x, g - 0.3, q.z + o * (1 + h * 0.01)), V3(q.x, q.y - 1.2, q.z + o * 0.4), t, MNC.white);
        if (h > 3) K.P.box(t * 1.6, 0.6, 7, MNC.shade, q.x, q.y - 1.3, q.z);
        if (i % 4 === 0) { const a = pts[i - 1], tg = Math.atan2(q.y - a.y, q.x - a.x), rg = new THREE.TorusGeometry(4.2, 0.18, 6, 24); rg.rotateY(Math.PI / 2); rg.rotateZ(tg); MGLOW.add(rg, 0x5ad0ff, q.x, q.y + 0.6, q.z); K.P.add(new THREE.TorusGeometry(4.5, 0.3, 6, 24).rotateY(Math.PI / 2).rotateZ(tg), MNC.white, q.x, q.y + 0.6, q.z); }
      }
      // the tower under the end, and a big ring at the muzzle
      const E = pts[pts.length - 1], gE = heightAt(E.x, E.z);
      K.P.cyl(2.2, 4.5, E.y - gE, MNC.white, E.x - sx * 3, gE + (E.y - gE) / 2, E.z, 0, 0, 0, 1, 10); K.circ(E.x - sx * 3, E.z, 4.5, E.y);
      for (let k = 1; k < 6; k++) MGLOW.cyl(2.2 + (4.5 - 2.2) * (1 - k / 6) + 0.1, 2.2 + (4.5 - 2.2) * (1 - k / 6) + 0.1, 0.4, 0x5ad0ff, E.x - sx * 3, gE + (E.y - gE) * k / 6, E.z, 0, 0, 0, 1, 10);
      { const a = pts[pts.length - 2], tg = Math.atan2(E.y - a.y, E.x - a.x); K.P.add(new THREE.TorusGeometry(6, 0.7, 8, 28).rotateY(Math.PI / 2).rotateZ(tg), MNC.white, E.x, E.y + 0.6, E.z); MGLOW.add(new THREE.TorusGeometry(5.5, 0.3, 8, 28).rotateY(Math.PI / 2).rotateZ(tg), 0x7af0ff, E.x, E.y + 0.6, E.z); }
      // the launch station: a white terminal with a glass front, an orange band, a gantry over the waiting shuttle
      const S0 = pts[0], tx = S0.x - sx * 4, tz = S0.z + s * 14, ty = heightAt(tx, tz) - 0.3;
      K.box(tx, ty, tz, 26, 9, 12, MNC.white); K.P.box(26.1, 1.0, 12.1, MNC.orange, tx, ty + 7.5, tz); K.P.box(22, 3, 0.12, MNC.glass, tx, ty + 3.5, tz - s * 6.05);
      MGLOW.box(22, 0.15, 0.14, 0x5ad0ff, tx, ty + 5.2, tz - s * 6.1);
      for (const o of [-6, 6]) K.beam(V3(S0.x + sx * o, heightAt(S0.x + sx * o, S0.z - 3) - 0.3, S0.z - 3.5), V3(S0.x + sx * o, S0.y + 5, S0.z - 3.5), 0.5, MNC.white);
      for (const o of [-6, 6]) K.beam(V3(S0.x + sx * o, heightAt(S0.x + sx * o, S0.z + 3) - 0.3, S0.z + 3.5), V3(S0.x + sx * o, S0.y + 5, S0.z + 3.5), 0.5, MNC.white);
      K.P.box(14, 0.6, 8, MNC.white, S0.x + sx * 0, S0.y + 5.2, S0.z); MGLOW.box(13, 0.1, 0.4, 0xffc040, S0.x, S0.y + 4.85, S0.z);
      // the boarding platform beside it: solid, level with the shuttle's door, with wide steps up from the ground at both ends and the side
      { const pz = S0.z + s * 4.6, top = S0.y + 0.9, px = S0.x;
        K.box(px, Math.min(heightAt(px - 9, pz), heightAt(px + 9, pz)) - 1, pz, 20, top - Math.min(heightAt(px - 9, pz), heightAt(px + 9, pz)) + 1, 4.4, MNC.shade);
        MGLOW.box(20, 0.08, 0.14, 0xffc040, px, top + 0.04, pz - s * 2.1);   // a yellow line along the edge by the shuttle
        // (an even 0.45 m rise per step, all the way down to wherever the ground is)
        for (const e of [-1, 1]) for (let k = 1; k <= 30; k++) {   // steps down from each end
          const sxp = px + e * (10 + k * 0.8 - 0.4), g = heightAt(sxp, pz), sh = top - k * 0.45; if (sh <= g + 0.08) break;
          K.box(sxp, g - 0.5, pz, 0.82, sh - g + 0.5, 4.4, MNC.white);
        }
        for (let k = 1; k <= 30; k++) {   // and down the side away from the shuttle
          const szp = pz + s * (2.2 + k * 0.8 - 0.4), g = heightAt(px, szp), sh = top - k * 0.45; if (sh <= g + 0.08) break;
          K.box(px, g - 0.5, szp, 12, sh - g + 0.5, 0.82, MNC.white);
        }
        R.pad = { x: px, z: pz, y: top }; }
      MOONC.sites.push({ x: tx, z: tz, r: 16 }, { x: S0.x, z: S0.z, r: 10 });
    });
  }
}
// a shuttle: the white capsule (bigger than the old cargo pods), with a cabin inside that shows only when you ride
// the inside of the shuttle, built once per shuttle from shared materials
let _lCabMats = null;
function lCabMats() {
  if (_lCabMats) return _lCabMats;
  const shell = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.35, metalness: 0.1, emissive: 0x5a626c, side: THREE.BackSide });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.3, metalness: 0.15, emissive: 0x4a525c });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.25, metalness: 0.6, emissive: 0x0a0e14 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x5ad0ff });
  const glow2 = new THREE.MeshBasicMaterial({ color: 0x9ff4ff });
  const holo = new THREE.MeshBasicMaterial({ color: 0x5ad0ff, transparent: true, opacity: 0.38, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const glass = new THREE.MeshBasicMaterial({ color: 0x7fc8ff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
  return (_lCabMats = { shell, white, dark, glow, glow2, holo, glass });
}
let _lStars = null;
function lStarMat() {   // a patch of starry sky for the windows; its texture slides along while you fly
  if (_lStars) return _lStars;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#020409'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.65})`; const s = Math.random() < 0.12 ? 2 : 1; x.fillRect(Math.random() * 256, Math.random() * 256, s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (_lStars = new THREE.MeshBasicMaterial({ map: t }));
}
function lCabin() {
  const M = lCabMats(), c = new THREE.Group(), R0 = 1.4, cy = 0.2;
  const add = (geo, mat, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); c.add(o); return o; };
  // the hull: a tube along the shuttle, closed at the back by a dome
  add(new THREE.CylinderGeometry(R0, R0, 6.2, 32, 1, true), M.shell, 0.6, cy, 0, 0, 0, Math.PI / 2);
  add(new THREE.SphereGeometry(R0, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.shell, -2.5, cy, 0, 0, 0, Math.PI / 2);
  // glowing ribs every metre, and light lines running along the ceiling and floor edges
  const rib = new THREE.TorusGeometry(R0 - 0.03, 0.016, 6, 48);
  for (let x = -2.2; x <= 3.0; x += 1.04) add(rib, M.glow, x, cy, 0, 0, Math.PI / 2, 0);
  for (const a of [Math.PI / 2, Math.PI * 0.18, Math.PI * 0.82]) add(new THREE.BoxGeometry(5.6, 0.012, 0.012), M.glow2, 0.4, cy + Math.sin(a) * (R0 - 0.05), Math.cos(a) * (R0 - 0.05));
  // the floor: a flat white deck with a glowing centre strip
  add(new THREE.BoxGeometry(6.4, 0.08, 2.1), M.white, 0.55, -0.72, 0);
  add(new THREE.BoxGeometry(6.0, 0.01, 0.05), M.glow, 0.55, -0.675, 0);
  // the round front window: a thick white ring with a glowing inner edge and faint glass
  add(new THREE.TorusGeometry(R0 - 0.08, 0.14, 12, 48), M.white, 3.7, cy, 0, 0, Math.PI / 2, 0);
  add(new THREE.TorusGeometry(R0 - 0.24, 0.025, 6, 48), M.glow2, 3.66, cy, 0, 0, Math.PI / 2, 0);
  add(new THREE.CircleGeometry(R0 - 0.2, 40), M.glass, 3.72, cy, 0, 0, Math.PI / 2, 0);
  // the console: a curved black desk under the window, three floating holo screens and a spinning holo ring
  add(new THREE.CylinderGeometry(0.32, 0.32, 1.9, 24), M.dark, 3.2, -0.6, 0, Math.PI / 2, 0, 0);
  add(new THREE.BoxGeometry(0.03, 0.015, 1.7), M.glow, 2.9, -0.34, 0);
  for (const [z, ry] of [[-0.6, 0.45], [0, 0], [0.6, -0.45]]) {
    const sc = add(new THREE.PlaneGeometry(0.42, 0.22), M.holo, 3.1, -0.2, z, 0, Math.PI / 2 + ry, 0); sc.rotation.order = 'YXZ'; sc.rotation.x = -0.35;
    add(new THREE.PlaneGeometry(0.36, 0.015), M.glow2, 3.09, -0.085, z, 0, Math.PI / 2 + ry, 0);
  }
  const hr = add(new THREE.TorusGeometry(0.06, 0.008, 6, 24), M.glow2, 2.85, -0.2, 0.32, Math.PI / 2, 0, 0); c.userData.spin = hr;
  // two pod seats behind you, rounded and white with a glowing trim
  for (const z of [-0.55, 0.55]) {
    const seat = add(new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), M.white, 0.1, -0.3, z, 0, 0, Math.PI / 2 - 0.25); seat.scale.set(1, 1.25, 0.9);
    add(new THREE.TorusGeometry(0.4, 0.02, 6, 24), M.glow, 0.06, -0.25, z, 0, Math.PI / 2, 0);
  }
  // round windows down both walls, looking out at the stars (the stars stream past once you are moving)
  const ring = new THREE.TorusGeometry(0.3, 0.05, 8, 24), disc = new THREE.CircleGeometry(0.29, 24);
  for (const sd of [-1, 1]) for (const a of [0.22, -0.42]) for (let i = 0; i < 5; i++) {
    const x = -1.6 + i * 0.95, y = cy + Math.sin(a) * (R0 - 0.06), z = sd * Math.cos(a) * (R0 - 0.06);
    const w = add(disc, lStarMat(), x, y, z); w.lookAt(x, cy, 0); const r = add(ring, M.white, x, y, z); r.lookAt(x, cy, 0); const r2 = add(new THREE.TorusGeometry(0.255, 0.012, 6, 24), M.glow, x, y, z); r2.lookAt(x, cy, 0);
  }
  return c;
}

// the escape pod: a white and orange capsule with a big glass dome at the front and two rows of round windows down
// each side (glowing a little from the cabin lights), a thruster ring at the back and small fins. Built along +x.
let _podGeo = null, _podGlow = null;
function escapePodGeo() {
  if (_podGeo) return _podGeo;
  const P = new Part(), G = new Part(), RZ = Math.PI / 2, WH = 0xf2f4f7, OR = 0xf07a22, DK = 0x22262c;
  P.cyl(1.65, 1.65, 6.2, WH, -0.1, 0, 0, 0, 0, RZ, 1, 28);                                                  // the hull
  P.cyl(1.68, 1.68, 0.7, OR, -2.4, 0, 0, 0, 0, RZ, 1, 28); P.cyl(1.68, 1.68, 0.35, OR, 1.9, 0, 0, 0, 0, RZ, 1, 28);   // orange bands
  P.add(new THREE.SphereGeometry(1.65, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0x1d3a52, 3.0, 0, 0, 0, 0, -RZ);   // the glass dome at the front
  P.cyl(1.72, 1.72, 0.3, WH, 3.0, 0, 0, 0, 0, RZ, 1, 28);                                                   // its white frame ring
  for (const a of [0.55, 1.57, 2.6]) P.box(1.7, 0.14, 0.14, WH, 3.7, Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0, 0, 0);   // frame ribs over the dome
  P.cyl(1.65, 1.05, 1.3, WH, -3.85, 0, 0, 0, 0, RZ, 1, 28);                                                 // the tapered back
  P.cyl(0.95, 1.25, 0.9, DK, -4.9, 0, 0, 0, 0, RZ, 1, 20); G.cyl(0.8, 0.8, 0.05, 0x8fd8ff, -5.36, 0, 0, 0, 0, RZ, 1, 20);   // the thruster ring
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; P.box(1.6, 0.12, 0.9, OR, -3.6, Math.cos(a) * 1.75, Math.sin(a) * 1.75, a, 0, 0); }   // fins
  // two rows of round windows down each side, each with a white rim and a faint cabin glow
  for (const sd of [-1, 1]) for (const a of [0.22, -0.42]) for (let i = 0; i < 5; i++) {
    const x = -1.6 + i * 0.95, y = Math.sin(a) * 1.66, z = sd * Math.cos(a) * 1.66, rx = sd * (Math.PI / 2 - a);
    P.cyl(0.36, 0.36, 0.1, WH, x, y, z, rx, 0, 0, 1, 16); G.cyl(0.27, 0.27, 0.11, 0x6ac8ff, x, y * 1.006, z * 1.006, rx, 0, 0, 1, 16);
  }
  for (const sd of [-1, 1]) { P.box(2.2, 0.1, 0.1, 0xc0c4ca, 0.4, 1.7, sd * 0.5); P.box(0.4, 0.4, 0.4, DK, -1.0, sd * 1.6, 0); }   // a grab rail, thruster quads
  _podGlow = G.build(); return (_podGeo = P.build());
}
function lShuttle(R) {
  const g = new THREE.Group(), m = new THREE.Mesh(escapePodGeo(), VEH_MAT); m.castShadow = true; g.add(m); m.add(new THREE.Mesh(_podGlow, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const fl = new THREE.Mesh(new THREE.ConeGeometry(1.0, 7, 12), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.z = Math.PI / 2; fl.position.x = -8.8; fl.visible = false; g.add(fl);
  // the cabin: a rounded white capsule with glowing rings, a round front window, holo screens and pod seats
  const cab = lCabin(); cab.visible = false; g.add(cab);
  g.userData.kept = true; scene.add(g);
  const S = { R, g, m, fl, cab, d: 0, v: 0, phase: 'dock', t: 0, rider: false };
  lPlace(S); return S;
}
function lPlace(S) {
  let p, dir;
  if (S.phase === 'fly') { p = S.fp; dir = S.fdir; } else { const a = lrailAt(S.R, S.d); p = a.p; dir = a.dir; }
  S.g.position.set(p.x, p.y + 1.6, p.z); S.g.quaternion.setFromUnitVectors(_lx, dir);
}
const _lx = new THREE.Vector3(1, 0, 0);
function lBoard() {
  for (const R of LRAILS) {
    const S = R.docked; if (!S) continue;   // (anyone may ride: it is a way to travel, not a weapon)
    const d = Math.hypot(player.pos.x - S.g.position.x, player.pos.z - S.g.position.z);
    if (d < 13 && Math.abs(player.pos.y - S.g.position.y) < 9) return S;
  }
  return null;
}
function lKey(e) {
  if (!MOON || e.code !== 'KeyE' || e.repeat || !playing || player.launchRide || player.fortSt) return;
  if (!player.alive || player.gv || player.vehicle) return;
  const S = lBoard(); if (!S) return;
  e.stopImmediatePropagation();
  S.rider = true; S.cab.visible = true; S.m.visible = false; S.countT = 3.2; S.R.docked = null; S.phase = 'count'; S.R.out.push(S); S.R.dockT = 5;
  player.launchRide = S; player.protUntil = simTime + 999;
  showMessage('Strap in! Launching in 3...', 1.2);
}
function lOverlay() {
  if (!_lOverlay) { _lOverlay = document.createElement('div'); _lOverlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:7;opacity:0;background:radial-gradient(circle at 50% 50%, rgba(220,245,255,0.0) 0%, rgba(120,190,255,0.25) 55%, rgba(10,20,60,0.85) 100%)'; document.body.appendChild(_lOverlay); }
  return _lOverlay;
}
// the light-speed streaks: lines in a tube round the camera, rushing past
function lWarp() {
  if (_warp) return _warp;
  const N = 500, pos = new Float32Array(N * 6), sp = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 40, z = -Math.random() * 600; sp.push({ a, r, z }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 10; m.userData.kept = true; scene.add(m);
  _warp = { m, sp, pos, k: 0 }; return _warp;
}
function lWarpStep(dt, k) {   // k: 0..1, how far into the jump (the streaks get longer and faster)
  const W = lWarp(), speed = 200 + k * 2600, L = 2 + k * 90;
  W.m.visible = true; W.m.position.copy(camera.position); W.m.quaternion.copy(camera.quaternion);
  for (let i = 0; i < W.sp.length; i++) {
    const s = W.sp[i]; s.z += speed * dt; if (s.z > 5) { s.z -= 600; s.a = Math.random() * 6.283; s.r = 3 + Math.random() * 40; }
    const x = Math.cos(s.a) * s.r, y = Math.sin(s.a) * s.r, o = i * 6;
    W.pos[o] = x; W.pos[o + 1] = y; W.pos[o + 2] = s.z; W.pos[o + 3] = x; W.pos[o + 4] = y; W.pos[o + 5] = s.z - L;
  }
  W.m.geometry.attributes.position.needsUpdate = true;
}
function lWakeSpot() {   // somewhere friendly, at random
  const spots = [];
  for (const f of (typeof FORTS !== 'undefined' ? FORTS : [])) if (f.alive && (f.team === player.team || f.kind === 'hab')) { const p = fortWorld(f, f.spawn.u, f.spawn.v); spots.push({ x: p.x, z: p.z, y: f.baseY + f.spawn.y + 0.1, name: f.label }); }
  const B = BASES[player.team]; if (B) for (let i = 0; i < 2; i++) spots.push({ x: B.x + rand(-30, 30), z: B.z + rand(-30, 30), name: 'the base' });
  return spots[Math.floor(Math.random() * spots.length)];
}
function updateMoonLaunch(dt) {
  updateSpaceFloat(dt);
  if (!LRAILS.length) return;
  if (!_lPrompt) { _lPrompt = document.createElement('div'); _lPrompt.style.cssText = 'position:fixed;left:50%;bottom:28%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,14,22,.78);color:#bfefff;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(90,208,255,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(_lPrompt); addEventListener('keydown', lKey, true); }
  const near = !player.launchRide && playing && player.alive && !player.gv && !player.vehicle ? lBoard() : null;
  let msg = near ? 'Press E: ride the shuttle into space' : '';
  if (!near && !player.launchRide && playing && player.alive && !player.vehicle) for (const R of LRAILS) if (!R.docked && R.pad && Math.hypot(player.pos.x - R.pad.x, player.pos.z - R.pad.z) < 24) msg = `The next shuttle docks in ${Math.max(1, Math.ceil(R.dockT))} s`;
  _lPrompt.style.display = msg ? 'block' : 'none'; if (msg) _lPrompt.textContent = msg;
  for (const R of LRAILS) {
    if (!R.docked) { R.dockT -= dt; if (R.dockT <= 0) R.docked = lShuttle(R); }
    else if ((R.autoT -= dt) <= 0) {   // an empty one goes up now and then, but never while anyone is close enough to want it
      const busy = R.pad && (Math.hypot(player.pos.x - R.pad.x, player.pos.z - R.pad.z) < 70 || chars.some(c => c.alive && Math.hypot(c.pos.x - R.pad.x, c.pos.z - R.pad.z) < 30));
      if (busy) R.autoT = 8; else { R.autoT = 30 + Math.random() * 25; const S = R.docked; R.docked = null; R.dockT = 4; S.phase = 'rail'; R.out.push(S); }
    }
    for (let i = R.out.length - 1; i >= 0; i--) {
      const S = R.out[i]; S.t += dt;
      if (S.phase === 'count') {
        const was = Math.ceil(S.countT); S.countT -= dt; const now = Math.ceil(S.countT);
        if (now !== was && now > 0) showMessage(`Launching in ${now}...`, 0.9);
        if (S.countT <= 0) { S.phase = 'rail'; showMessage('LAUNCH!', 1.2); camShake = Math.max(camShake, 0.12); }
      } else if (S.phase === 'rail') {
        S.v = Math.min(320, S.v + dt * 70); S.d += S.v * dt; S.fl.visible = true; S.fl.scale.set(1, 0.6 + S.v / 140, 1);
        if (S.d >= R.len) { const a = lrailAt(R, R.len); S.phase = 'fly'; S.fp = a.p.clone(); S.fdir = a.dir.clone(); S.ft = 0; }
      } else if (S.phase === 'fly') {   // off the end: on up into space, steepening
        S.ft += dt; S.v = Math.min(900, S.v + dt * 200); S.fdir.y = Math.min(0.97, S.fdir.y + dt * 0.08); S.fdir.normalize(); S.fp.addScaledVector(S.fdir, S.v * dt);
        if (!S.rider && S.ft > 6) { scene.remove(S.g); R.out.splice(i, 1); continue; }
      }
      if (S.phase !== 'count' || S.t < 0.05) lPlace(S);
      if (S.rider) lRide(S, dt);
    }
  }
}
// riding: you sit in the cabin looking out of the front window; then the jump, and you wake up somewhere else
function lRide(S, dt) {
  const R = S.R;
  if (S.cab.userData.spin) S.cab.userData.spin.rotation.y += dt * 2.5;
  if (_lStars) _lStars.map.offset.x -= dt * Math.min(3, S.v / 120);
  vmHolder.visible = false;
  const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(S.g.quaternion), eye = new THREE.Vector3(1.7, 0.3, 0).applyQuaternion(S.g.quaternion).add(S.g.position);
  player.pos.set(eye.x, eye.y - 1.6, eye.z); player.velY = 0;
  camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(eye.clone().add(fwd));
  const O = lOverlay();
  if (S.phase === 'fly') {
    // after a couple of seconds climbing, the jump to light speed
    const k = clamp((S.ft - 2.2) / 4.2, 0, 1);
    if (k > 0) {
      lWarpStep(dt, k);
      if (!S.warned) { S.warned = true; showMessage('Jumping to light speed!', 2); if (typeof tn === 'function') tn('sawtooth', 120, 1600, 2.5, 0.06); }
      O.style.opacity = String(k < 0.8 ? k * 0.9 : 0.72 + (k - 0.8) * 1.4);
      O.style.background = k < 0.85 ? O.style.background : 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(230,245,255,1) 100%)';
      camShake = Math.max(camShake, 0.03 + k * 0.05);
    }
    if (k >= 1) {   // white out... and you are floating alone in deep space for a while
      const W = lWarp(); W.m.visible = false; S.cab.visible = false; scene.remove(S.g); R.out.splice(R.out.indexOf(S), 1);
      player.launchRide = null; spaceFloatStart(); return;
    }
  }
}
function lWakeUp() {   // ...and wake up somewhere on the Moon
      const O = lOverlay(); player.protUntil = simTime + 3;
      const w = lWakeSpot(); const gy = w.y !== undefined ? w.y : heightAt(w.x, w.z) + 0.1;
      player.pos.set(w.x, gy, w.z); player.velY = 0; vmHolder.visible = true;
      O.style.background = 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(230,245,255,1) 100%)'; O.style.opacity = '1';
      O.style.transition = 'opacity 2.2s ease-out'; setTimeout(() => { O.style.opacity = '0'; }, 40);
      setTimeout(() => { O.style.transition = ''; O.style.background = 'radial-gradient(circle at 50% 50%, rgba(220,245,255,0.0) 0%, rgba(120,190,255,0.25) 55%, rgba(10,20,60,0.85) 100%)'; }, 2400);
      showMessage(`...you wake up at ${w.name}. Where did the time go?`, 4);
}

// ---------- floating in deep space ----------
// After the jump you drift alone in black space for 60 seconds (or press E to wake up straight away), seen from just
// behind your astronaut (V for your own eyes): stars all round, the Earth and the Moon far away, the
// empty escape pod tumbling off into the dark, a few rocks drifting by. You can't do anything but look round and drift
// (W/A/S/D to push yourself along, Space and C up and down, the mouse to look). Then the white-out, and you wake up
// somewhere on the Moon. (Nobody can hurt you out here, and you are not on the battlefield.)
const SPACEF = { on: false, t: 0, scene: null, pos: new THREE.Vector3(), vel: new THREE.Vector3(), pod: null, rocks: [], hud: null };
const SPACE_FLOAT_TIME = 60;
function spaceScene() {
  if (SPACEF.scene) return SPACEF.scene;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x000000);
  sc.add(new THREE.AmbientLight(0x404650, 0.9)); const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(400, 200, 300); sc.add(sun);
  // stars: thousands of points on a huge sphere, a few brighter ones, and the glow of the Milky Way as a band
  const N = 4000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, band = Math.random() < 0.35, r = 1800, y = band ? (Math.random() - 0.5) * 0.25 : u, q = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * q * r, y * r, Math.sin(a) * q * r], i * 3); const b = 0.5 + Math.random() * 0.5, tint = Math.random(); col.set([b * (tint > 0.85 ? 1 : 0.9), b * 0.95, b * (tint < 0.15 ? 1 : 0.92)], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })); stars.frustumCulled = false; sc.add(stars); SPACEF.stars = stars;
  // the Earth: blue oceans, green and brown land, white cloud swirls; lit from one side
  const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256; const ex = ec.getContext('2d');
  ex.fillStyle = '#1d4f9a'; ex.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 18; i++) { ex.fillStyle = i % 3 ? '#3f7d3a' : '#8a7a4a'; ex.beginPath(); ex.ellipse(Math.random() * 512, 40 + Math.random() * 176, 20 + Math.random() * 50, 12 + Math.random() * 30, Math.random() * 3, 0, Math.PI * 2); ex.fill(); }
  ex.fillStyle = '#f2f6fa'; ex.fillRect(0, 0, 512, 16); ex.fillRect(0, 240, 512, 16);
  for (let i = 0; i < 40; i++) { ex.fillStyle = 'rgba(255,255,255,0.55)'; ex.beginPath(); ex.ellipse(Math.random() * 512, Math.random() * 256, 16 + Math.random() * 40, 4 + Math.random() * 8, Math.random() * 3, 0, Math.PI * 2); ex.fill(); }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(140, 40, 24), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(ec) })); earth.position.set(-500, 180, -900); sc.add(earth); SPACEF.earth = earth;
  const atm = new THREE.Mesh(new THREE.SphereGeometry(148, 40, 24), new THREE.MeshBasicMaterial({ color: 0x6ab4ff, transparent: true, opacity: 0.18, side: THREE.BackSide })); atm.position.copy(earth.position); sc.add(atm);
  // the Moon: big and grey below and behind you, with dark seas and craters
  const mc = document.createElement('canvas'); mc.width = 512; mc.height = 256; const mx = mc.getContext('2d');
  mx.fillStyle = '#a8a8a4'; mx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 14; i++) { mx.fillStyle = 'rgba(70,72,76,0.45)'; mx.beginPath(); mx.ellipse(Math.random() * 512, Math.random() * 256, 20 + Math.random() * 60, 14 + Math.random() * 40, Math.random() * 3, 0, Math.PI * 2); mx.fill(); }
  for (let i = 0; i < 220; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = 1 + Math.random() * 7; mx.strokeStyle = 'rgba(60,60,60,0.5)'; mx.lineWidth = 1; mx.beginPath(); mx.arc(x, y, r, 0, Math.PI * 2); mx.stroke(); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 28), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(mc) })); moon.position.set(300, -700, 500); sc.add(moon); SPACEF.moon = moon;
  // the Sun: a white-hot disc with a glow
  const sunG = new THREE.Mesh(new THREE.SphereGeometry(30, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfffbe8 })); sunG.position.set(1200, 600, 900); sc.add(sunG);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(70, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.18 })); halo.position.copy(sunG.position); sc.add(halo);
  // the empty escape pod, drifting off and tumbling slowly
  SPACEF.astro = spaceAstronaut(); sc.add(SPACEF.astro.g);
  const pod = new THREE.Group(); const pm = new THREE.Mesh(escapePodGeo(), VEH_MAT); pod.add(pm); pm.add(new THREE.Mesh(_podGlow, new THREE.MeshBasicMaterial({ vertexColors: true }))); sc.add(pod); SPACEF.pod = pod;
  // a few rocks drifting nearby, so you can see yourself move
  const rg = new THREE.DodecahedronGeometry(1, 0), rm = new THREE.MeshLambertMaterial({ color: 0x8a8680 });
  for (let i = 0; i < 26; i++) { const r = new THREE.Mesh(rg, rm); r.scale.set(0.4 + Math.random() * 1.8, 0.3 + Math.random() * 1.4, 0.4 + Math.random() * 1.6); r.position.set((Math.random() - 0.5) * 120, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 120); r.userData.spin = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.4); r.userData.v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.6); sc.add(r); SPACEF.rocks.push(r); }
  return (SPACEF.scene = sc);
}
function spaceFloatStart() {
  spaceScene(); SPACEF.moon.position.set(300, -700, 500); SPACEF.moon.scale.setScalar(1); SPACEF.earth.position.set(-500, 180, -900); SPACEF.pod.visible = true; SPACEF.astro.yaw = player.yaw; SPACEF.eyes = false; SPACEF.on = true; SPACEF.t = SPACE_FLOAT_TIME; SPACEF.pos.set(0, 0, 0); SPACEF.vel.set(0.4, 0.05, -0.2);
  SPACEF.pod.position.set(6, -1, -10); SPACEF.pod.rotation.set(0.3, 0.6, 0.1); SPACEF.podV = new THREE.Vector3(1.2, -0.25, -2.0);
  player.protUntil = simTime + 999; vmHolder.visible = false;
  const O = lOverlay(); O.style.transition = 'opacity 2.5s ease-out'; O.style.background = 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(230,245,255,1) 100%)'; O.style.opacity = '1'; setTimeout(() => { O.style.opacity = '0'; }, 40);
  setTimeout(() => { O.style.transition = ''; O.style.background = 'radial-gradient(circle at 50% 50%, rgba(220,245,255,0.0) 0%, rgba(120,190,255,0.25) 55%, rgba(10,20,60,0.85) 100%)'; }, 2600);
  showMessage('...the escape pod is gone. You are floating alone in deep space', 5);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) tn('sine', 55, 52, 6, 0.05);
}
function updateSpaceFloat(dt) {
  if (!SPACEF.on) return;
  if (!player.alive || !started) { spaceFloatEnd(false); return; }
  SPACEF.t -= dt;
  // drifting: the keys give gentle pushes, and you keep moving (there is nothing to stop you out here)
  const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const push = new THREE.Vector3().addScaledVector(f, (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)).addScaledVector(r, (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)); push.y = (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0);
  SPACEF.vel.addScaledVector(push, dt * 1.6); if (SPACEF.vel.length() > 6) SPACEF.vel.setLength(6);
  SPACEF.pos.addScaledVector(SPACEF.vel, dt);
  if (SPACEF.pos.length() > 90) SPACEF.vel.addScaledVector(SPACEF.pos, -dt * 0.02);   // (a very gentle pull back, so you stay among the rocks)
  SPACEF.pod.position.addScaledVector(SPACEF.podV, dt); SPACEF.pod.rotation.x += dt * 0.12; SPACEF.pod.rotation.z += dt * 0.07;
  for (const k of SPACEF.rocks) { k.position.addScaledVector(k.userData.v, dt); k.rotation.x += k.userData.spin.x * dt; k.rotation.y += k.userData.spin.y * dt; k.rotation.z += k.userData.spin.z * dt; }
  SPACEF.earth.rotation.y += dt * 0.01; SPACEF.moon.rotation.y += dt * 0.003;
  // your body stays out of the battle: tucked away high above the map while you are gone
  player.pos.set(0, 4000, 0); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0); vmHolder.visible = false;
  // the slow tumble of floating free: the view rolls a little
  SPACEF.roll = Math.sin((SPACE_FLOAT_TIME - SPACEF.t) * 0.23) * 0.12;
  if (!SPACEF.hud) {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(0,0,0,.45);color:#dfefff;font:500 15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;pointer-events:none;z-index:6;text-align:center'; document.body.appendChild(d); SPACEF.hud = d;
    const b = document.createElement('div'); b.textContent = 'Wake up now (E)'; b.style.cssText = 'position:fixed;left:50%;bottom:16%;transform:translateX(-50%);padding:12px 26px;border-radius:12px;background:rgba(90,170,255,.28);border:1px solid rgba(160,210,255,.7);color:#eef6ff;font:600 17px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;z-index:7;user-select:none';
    const go = e => { e.preventDefault(); e.stopPropagation(); if (SPACEF.on) spaceFloatEnd(true); }; b.addEventListener('pointerdown', go); b.addEventListener('touchstart', go, { passive: false }); document.body.appendChild(b); SPACEF.btn = b;
  }
  SPACEF.hud.style.display = 'block'; SPACEF.btn.style.display = 'block';
  SPACEF.hud.innerHTML = `Floating in deep space &nbsp; <b>${Math.max(0, Math.ceil(SPACEF.t))} s</b><br><span style="opacity:.75;font-size:13px">W A S D to drift, Space and C up and down, the mouse to look around, V for your own eyes</span>`;
  // your astronaut: drifts where you drift, turns slowly the way you look, arms and legs floating loose
  const A = SPACEF.astro, tt = SPACE_FLOAT_TIME - SPACEF.t; A.g.position.copy(SPACEF.pos);
  A.yaw += wrapAngle(player.yaw - A.yaw) * Math.min(1, dt * 0.6);
  A.g.rotation.set(0.25 + Math.sin(tt * 0.31) * 0.15, A.yaw, Math.sin(tt * 0.23) * 0.25, 'YXZ');
  for (const [k, L] of A.limbs.entries()) { L.rotation.x = L.userData.x0 + Math.sin(tt * (0.6 + k * 0.13) + k) * 0.35; L.rotation.z = L.userData.z0 + Math.sin(tt * (0.45 + k * 0.1) + k * 2) * 0.2; }
  A.g.visible = !SPACEF.eyes;
  if (SPACEF.t <= 0) spaceFloatEnd(true);
}
function spaceFloatCamera() {   // called just before drawing: just behind your astronaut, or through your own visor
  camera.rotation.set(player.pitch, player.yaw, SPACEF.eyes ? SPACEF.roll || 0 : 0);
  if (SPACEF.eyes) camera.position.copy(SPACEF.pos).add(_sfUp.set(0, 0.7, 0));
  else { const back = new THREE.Vector3(0, 0.5, 4.3).applyEuler(camera.rotation); camera.position.copy(SPACEF.pos).add(back); }
  SPACEF.stars.position.copy(camera.position);
  const fov = SET.fov || 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function spaceFloatEnd(wake) {
  SPACEF.on = false; if (SPACEF.hud) SPACEF.hud.style.display = 'none'; if (SPACEF.btn) SPACEF.btn.style.display = 'none';
  if (wake) lWakeUp(); else { player.protUntil = simTime + 3; vmHolder.visible = true; }
}

const _sfUp = new THREE.Vector3();
// E wakes you up early; V swaps between watching your astronaut and looking out of your own visor
addEventListener('keydown', e => {
  if (!SPACEF.on || e.repeat) return;
  if (e.code === 'KeyE') { e.stopImmediatePropagation(); spaceFloatEnd(true); }
  else if (e.code === 'KeyV') { e.stopImmediatePropagation(); SPACEF.eyes = !SPACEF.eyes; }
}, true);
// the astronaut: a white space suit with a gold visor, a backpack, a team patch; arms and legs on their own joints
function spaceAstronaut() {
  const g = new THREE.Group(), WH = 0xf0f1ee, GR = 0xc8ccd0, team = TEAM_COLOR[(typeof player !== 'undefined' && player.team) || 'blue'] || 0x3a6ad8;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2c30 });
  const body = new Part();
  body.cyl(0.3, 0.27, 0.62, WH, 0, 0.1, 0, 0, 0, 0, 0.8, 14);                                          // the torso
  body.cyl(0.26, 0.24, 0.24, WH, 0, -0.32, 0, 0, 0, 0, 0.85, 14);                                      // the waist
  body.box(0.5, 0.62, 0.26, GR, 0, 0.12, 0.3); body.box(0.42, 0.16, 0.22, 0xe0e2e4, 0, 0.5, 0.3);       // the backpack
  body.box(0.26, 0.16, 0.06, 0x3a3e44, 0, 0.12, -0.26); for (let i = 0; i < 3; i++) body.box(0.04, 0.04, 0.03, [0xff3a2a, 0x3aff6a, 0xffc040][i], -0.07 + i * 0.07, 0.12, -0.3);   // the chest controls
  body.box(0.02, 0.12, 0.12, team, -0.3, 0.26, 0); body.box(0.02, 0.12, 0.12, team, 0.3, 0.26, 0);     // team patches
  body.cyl(0.16, 0.18, 0.08, GR, 0, 0.44, 0, 0, 0, 0, 1, 14);                                           // the neck ring
  body.ball(0.24, WH, 0, 0.66, 0, 1, 1.02, 1);                                                          // the helmet
  body.add(new THREE.SphereGeometry(0.2, 16, 10, -Math.PI * 0.82, Math.PI * 0.64, Math.PI * 0.28, Math.PI * 0.42), 0xc89a3a, 0, 0.67, -0.06, 0, 0, 0, 1.07, 1.07, 1.07);   // the gold visor
  body.box(0.06, 0.05, 0.05, 0x222222, 0.2, 0.74, -0.05);                                               // a helmet lamp
  g.add(new THREE.Mesh(body.build(), mat));
  const limbs = [];
  const limb = (x, y, z, len, r, x0, z0, glove) => {
    const L = new THREE.Group(); L.position.set(x, y, z); L.rotation.set(x0, 0, z0); L.userData.x0 = x0; L.userData.z0 = z0;
    const P = new Part(); P.cyl(r, r * 0.9, len * 0.5, WH, 0, -len * 0.25, 0, 0, 0, 0, 1, 10); P.ball(r * 1.05, GR, 0, -len * 0.5, 0); P.cyl(r * 0.9, r * 0.8, len * 0.5, WH, 0, -len * 0.75, 0, 0, 0, 0, 1, 10);
    if (glove) P.ball(r * 1.1, 0xd8dadc, 0, -len - 0.04, 0); else P.box(r * 2.2, r * 1.4, r * 3.2, 0xd8dadc, 0, -len - 0.04, -r * 0.6);
    L.add(new THREE.Mesh(P.build(), mat)); g.add(L); limbs.push(L);
  };
  limb(-0.34, 0.32, 0, 0.62, 0.085, -0.5, -0.5, true); limb(0.34, 0.32, 0, 0.62, 0.085, 0.3, 0.6, true);   // arms, floating out
  limb(-0.13, -0.42, 0, 0.78, 0.1, 0.4, -0.15, false); limb(0.13, -0.42, 0, 0.78, 0.1, -0.2, 0.15, false);   // legs
  return { g, limbs, yaw: 0 };
}
