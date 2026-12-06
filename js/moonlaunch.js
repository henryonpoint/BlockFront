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
  // a wall panel each side with a glowing screen
  for (const sd of [-1, 1]) add(new THREE.PlaneGeometry(1.2, 0.45), M.holo, 1.7, 0.45, sd * (R0 - 0.12), 0, sd > 0 ? Math.PI : 0, 0);
  return c;
}

function lShuttle(R) {
  const g = new THREE.Group(), m = new THREE.Mesh(moonShuttleGeo(), VEH_MAT); m.scale.setScalar(1.5); m.castShadow = true; g.add(m);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(1.0, 7, 12), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); fl.rotation.z = Math.PI / 2; fl.position.x = -8.5; fl.visible = false; g.add(fl);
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
    if (k >= 1) {   // white out... and wake up somewhere on the Moon
      const W = lWarp(); W.m.visible = false; S.cab.visible = false; scene.remove(S.g); R.out.splice(R.out.indexOf(S), 1);
      player.launchRide = null; player.protUntil = simTime + 3;
      const w = lWakeSpot(); const gy = w.y !== undefined ? w.y : heightAt(w.x, w.z) + 0.1;
      player.pos.set(w.x, gy, w.z); player.velY = 0; vmHolder.visible = true;
      O.style.background = 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(230,245,255,1) 100%)'; O.style.opacity = '1';
      O.style.transition = 'opacity 2.2s ease-out'; requestAnimationFrame(() => { O.style.opacity = '0'; });
      setTimeout(() => { O.style.transition = ''; O.style.background = 'radial-gradient(circle at 50% 50%, rgba(220,245,255,0.0) 0%, rgba(120,190,255,0.25) 55%, rgba(10,20,60,0.85) 100%)'; }, 2400);
      showMessage(`...you wake up at ${w.name}. Where did the time go?`, 4);
    }
  }
}
