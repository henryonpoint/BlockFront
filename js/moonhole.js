// ===================== moonhole.js : the MEGA BLACK HOLE (a cheat, on the Moon only) =====================
// From the console: pick a spot from above and a gigantic black hole opens high in the sky over it. A pitch-black
// core inside a burning, swirling disc hundreds of metres across. It stays for the rest of the battle, roaming slowly
// back and forth across the middle of the Moon (never over the bases), and drags in everything near it: soldiers
// (you too!), vehicles, starfighters and huge chunks torn out of the Moon, leaving it pitted with holes. Far out you
// can run against the pull; closer in it lifts you off your feet and swallows you. The more it eats, the bigger it
// grows and the further it reaches (there is no limit). It grinds away at any Mega Dozer or fortress that comes close.
// The console has a button to close it again. Online, everyone in the game sees it: the one who opened it keeps
// everyone's copy in the same place and at the same size.
const BHOLES = [];
const BH_SYNC = 2;   // seconds between the opener's position updates for everyone else
let _bhTex = null, _bhVig = null, _bhRock = null;
function bhTextures() {
  if (_bhTex) return _bhTex;
  const disc = document.createElement('canvas'); disc.width = disc.height = 512; const d = disc.getContext('2d');
  const g = d.createRadialGradient(256, 256, 60, 256, 256, 256);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.28, 'rgba(255,214,140,1)'); g.addColorStop(0.5, 'rgba(255,120,40,0.9)'); g.addColorStop(0.75, 'rgba(170,40,160,0.55)'); g.addColorStop(1, 'rgba(40,0,80,0)');
  d.fillStyle = g; d.fillRect(0, 0, 512, 512);
  d.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { d.strokeStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.35})`; d.lineWidth = 2 + Math.random() * 6; const r = 90 + Math.random() * 160, a = Math.random() * 6.28; d.beginPath(); d.arc(256, 256, r, a, a + 0.6 + Math.random() * 1.6); d.stroke(); }   // swirling streaks
  const halo = document.createElement('canvas'); halo.width = halo.height = 256; const h = halo.getContext('2d');
  const hg = h.createRadialGradient(128, 128, 20, 128, 128, 128); hg.addColorStop(0, 'rgba(180,120,255,0.6)'); hg.addColorStop(0.5, 'rgba(120,40,200,0.25)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = hg; h.fillRect(0, 0, 256, 256);
  return (_bhTex = { disc: new THREE.CanvasTexture(disc), halo: new THREE.CanvasTexture(halo) });
}
function openBlackHole(at, owner, fromNet) {
  const T = bhTextures(), g = new THREE.Group(), gy = heightAt(at.x, at.z);
  const x = clamp(at.x, -HALF + 250, HALF - 250), z = clamp(at.z, -300, 300);   // (kept to the middle band of the map, clear of the bases)
  g.position.set(x, gy + 450, z); g.userData.kept = true; scene.add(g);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.04, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false }));
  const discs = [];
  for (const [inner, outer, tilt, op] of [[1.25, 5.5, 0.38, 0.95], [1.4, 7.5, 0.3, 0.55]]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 128, 1), new THREE.MeshBasicMaterial({ map: T.disc, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const pivot = new THREE.Group(); pivot.rotation.x = -Math.PI / 2 + tilt; pivot.add(m); g.add(pivot); discs.push(m);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  g.add(halo, core, ring);
  const N = 900, pos = new Float32Array(N * 3), sp = [];
  for (let i = 0; i < N; i++) sp.push({ r: 30 + Math.random() * 300, a: Math.random() * 6.28, y: (Math.random() - 0.5) * 40 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffc890, size: 1.6, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pts.frustumCulled = false; g.add(pts);
  const H = { g, core, ring, discs, halo, pts, sp, t: 0, at: g.position, gy, owner, chunks: [], chunkT: 0, craterT: 0, eaten: 0, said: 0, size: 25, goal: null, remote: !!fromNet, syncT: 0, sync: null };
  if (!fromNet && net.active && typeof netFx === 'function') netFx(['bh', +x.toFixed(1), +z.toFixed(1)]);   // everyone in the game gets it too
  BHOLES.push(H);
  showMessage('MEGA BLACK HOLE! It will roam the middle of the Moon for the rest of the battle. Keep away from it!', 6);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 90, 30, 4, 0.3); tn('sawtooth', 50, 25, 5, 0.12); }
  return H;
}
function closeBlackHoles(fromNet) {   // the console's "close it" button: it collapses in a blinding flash and leaves a giant crater
  if (!fromNet && net.active && typeof netFx === 'function') netFx(['bc']);
  for (const H of BHOLES.slice()) {
    const g0 = new THREE.Vector3(H.at.x, heightAt(H.at.x, H.at.z), H.at.z);
    explosion(g0, 40 + H.size * 0.6, 120, H.owner, 900, !!fromNet); if (typeof fxExplosion === 'function') { fxExplosion(H.at.clone(), 30); fxExplosion(g0, 24); }
    if (typeof makeCrater === 'function') makeCrater(g0, 0, { r: Math.min(160, 50 + H.size * 1.5), d: 12 + H.size * 0.2 });
    for (const C of H.chunks) scene.remove(C.m); scene.remove(H.g);
  }
  BHOLES.length = 0;
  const fl = document.createElement('div'); fl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;background:#fff;opacity:1;transition:opacity 2.2s'; document.body.appendChild(fl); setTimeout(() => { fl.style.opacity = '0'; }, 60); setTimeout(() => fl.remove(), 2400);
  camShake = Math.max(camShake, 0.3); showMessage('The black hole collapsed!', 3);
}
function bhChunk(H) {   // a slab of the Moon's ground torn up and pulled into the sky, leaving a hole where it was
  if (H.chunks.length > 70) return;
  const R = H.size, a = Math.random() * 6.28, r = R * 0.6 + Math.random() * (R * 2.5 + 90), x = H.at.x + Math.cos(a) * r, z = H.at.z + Math.sin(a) * r;
  if (outside(x, z, 20) || (typeof BASES !== 'undefined' && Object.values(BASES).some(B => Math.hypot(B.x - x, B.z - z) < 160))) return;
  const gy = heightAt(x, z), s = (1.5 + Math.random() * 5) * (1 + R / 50);
  bhDig(x, z, s * 1.15, s * 0.7);
  if (!_bhRock) _bhRock = { g: new THREE.DodecahedronGeometry(1, 0), m: [0x8c8a86, 0x6f6d6a, 0xa8a6a2, 0x9a9894].map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: true })) };
  const m = new THREE.Mesh(_bhRock.g, _bhRock.m[Math.floor(Math.random() * 4)]);
  m.scale.set(s, s * 0.5, s * (0.8 + Math.random() * 0.4)); m.position.set(x, gy - s * 0.2, z); m.userData.kept = true; m.castShadow = true; scene.add(m);   // (a flat clod of ground, not just a rock)
  H.chunks.push({ m, r, a, y: gy, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.5) });
  for (let k = 0; k < 2; k++) { const q = new THREE.Mesh(_bhRock.g, _bhRock.m[k]); const qs = s * 0.25; q.scale.set(qs, qs, qs); q.position.set(x + rand(-s, s), gy, z + rand(-s, s)); q.userData.kept = true; scene.add(q); H.chunks.push({ m: q, r: Math.hypot(q.position.x - H.at.x, q.position.z - H.at.z), a: Math.atan2(q.position.z - H.at.z, q.position.x - H.at.x), y: gy, spin: new THREE.Vector3(3, 2, 1) }); }
  smokePuff(new THREE.Vector3(x, gy + 1, z), 0x9a9a96, 4 + s, 3, 3);
}
// digging a hole in the ground where a chunk came out: changes just that patch, and sends the GPU only the rows that changed
const _dig = { lo: Infinity, hi: -1 };
function bhDig(x, z, r, d) {
  if (!terrainMesh) return;
  const geo = terrainMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color, nor = geo.attributes.normal;
  const i0 = Math.max(1, Math.floor((x - r * 1.3 + HALF) / CELL)), i1 = Math.min(GRID - 1, Math.ceil((x + r * 1.3 + HALF) / CELL));
  const j0 = Math.max(1, Math.floor((z - r * 1.3 + HALF) / CELL)), j1 = Math.min(GRID - 1, Math.ceil((z + r * 1.3 + HALF) / CELL));
  for (let iz = j0; iz <= j1; iz++) for (let ix = i0; ix <= i1; ix++) {
    const q = Math.hypot(-HALF + ix * CELL - x, -HALF + iz * CELL - z) / r; if (q >= 1) continue;
    const k = iz * W1 + ix; HGRID[k] -= d * (1 - q * q); pos.setY(k, HGRID[k]);
    col.setXYZ(k, col.getX(k) * 0.9, col.getY(k) * 0.9, col.getZ(k) * 0.88);
    if (typeof TERRAIN_HF !== 'undefined' && TERRAIN_HF) TERRAIN_HF.data[ix][GRID - iz] = HGRID[k];
  }
  for (let iz = j0 - 1; iz <= j1 + 1; iz++) for (let ix = i0 - 1; ix <= i1 + 1; ix++) {
    if (ix < 1 || iz < 1 || ix >= GRID || iz >= GRID) continue;
    const hx = HGRID[iz * W1 + ix + 1] - HGRID[iz * W1 + ix - 1], hz = HGRID[(iz + 1) * W1 + ix] - HGRID[(iz - 1) * W1 + ix], nx = -hx, ny = 2 * CELL, nz = -hz, l = Math.hypot(nx, ny, nz);
    nor.setXYZ(iz * W1 + ix, nx / l, ny / l, nz / l);
  }
  _dig.lo = Math.min(_dig.lo, Math.max(0, (j0 - 1) * W1)); _dig.hi = Math.max(_dig.hi, (j1 + 2) * W1);
}
function bhDigFlush() {
  if (_dig.hi < 0 || !terrainMesh) return;
  const geo = terrainMesh.geometry;
  for (const n of ['position', 'normal', 'color']) { const at = geo.attributes[n]; at.updateRange.offset = _dig.lo * at.itemSize; at.updateRange.count = (Math.min(_dig.hi, at.count) - _dig.lo) * at.itemSize; at.needsUpdate = true; }
  if (typeof TERRAIN_HF !== 'undefined' && TERRAIN_HF) try { TERRAIN_HF._cachedPillars = {}; } catch (e) { }
  _dig.lo = Infinity; _dig.hi = -1;
}
function updateBlackHoles(dt) {
  if (!BHOLES.length) { if (_bhVig) _bhVig.style.opacity = '0'; return; }
  let nearest = 1e9;
  for (const H of BHOLES) {
    H.t += dt; H.craterT -= dt;
    let R = 25 * Math.min(1, 0.3 + H.t / 6) + 3.5 * Math.sqrt(H.eaten);   // starts huge, grows with everything it eats, with no limit
    if (H.remote && H.sync) R = Math.max(R * 0.5, H.size + (H.sync.r - H.size) * Math.min(1, dt * 0.8));   // (online: the opener's size)
    H.size = R;
    const PULL = Math.min(380, R * 2 + 90), CAP = R * 0.7 + 18;   // how far out it drags you along the ground (you can run away); how close underneath before it lifts you up
    if (R > 40 && H.said < 1) { H.said = 1; showMessage('The black hole is growing as it eats!', 2.5); } else if (R > 70 && H.said < 2) { H.said = 2; showMessage('It\'s getting even BIGGER!', 2.5); } else if (R > 110 && H.said < 3) { H.said = 3; showMessage('It just keeps growing!', 2.5); }
    // roaming: it drifts slowly between spots across the middle of the map, staying high in the sky
    if (H.remote && H.sync) { H.at.x += (H.sync.x - H.at.x) * Math.min(1, dt * 0.8); H.at.z += (H.sync.z - H.at.z) * Math.min(1, dt * 0.8); }   // online: follow the opener's black hole
    else {
      if (!H.goal || Math.hypot(H.goal.x - H.at.x, H.goal.z - H.at.z) < 20) H.goal = { x: rand(-HALF + 300, HALF - 300), z: rand(-300, 300) };
      const gx = H.goal.x - H.at.x, gz = H.goal.z - H.at.z, gd = Math.hypot(gx, gz) || 1; H.at.x += gx / gd * 4 * dt; H.at.z += gz / gd * 4 * dt;
      if (!H.remote && net.active && (H.syncT -= dt) <= 0 && typeof netFx === 'function') { H.syncT = BH_SYNC; netFx(['bs', BHOLES.indexOf(H), +H.at.x.toFixed(1), +H.at.z.toFixed(1), Math.round(R * 10)]); }
    }
    const gyNow = heightAt(H.at.x, H.at.z); H.gy = gyNow; H.at.y += (gyNow + 400 + R * 2 - H.at.y) * Math.min(1, dt * 0.5);   // high up in the sky, and higher still as it grows
    H.core.scale.setScalar(R); H.ring.scale.setScalar(R); H.halo.scale.setScalar(R * 7 + Math.sin(H.t * 9) * 3);
    H.discs.forEach((d, k) => { d.scale.setScalar(R); d.rotation.z += dt * (k ? 0.35 : 0.8); });
    const P = H.pts.geometry.attributes.position.array, SPR = R / 25;
    for (let k = 0; k < H.sp.length; k++) { const s = H.sp[k]; s.a += dt * (60 / Math.max(6, s.r)); s.r -= dt * (10 + 900 / Math.max(5, s.r)); s.y *= Math.exp(-dt * 1.0); if (s.r < R * 1.1) { s.r = (90 + Math.random() * 220) * SPR; s.a = Math.random() * 6.28; s.y = (Math.random() - 0.5) * 40 * SPR; } P[k * 3] = Math.cos(s.a) * s.r; P[k * 3 + 1] = s.y; P[k * 3 + 2] = Math.sin(s.a) * s.r; }
    H.pts.geometry.attributes.position.needsUpdate = true;
    // soldiers: far out they are dragged along the ground (you can run against it); close in they fly up and in
    for (const c of chars) {
      if (!c.alive || c.gv || c.vehicle) continue;
      const dx = H.at.x - c.pos.x, dz = H.at.z - c.pos.z, d = Math.hypot(dx, dz); if (d > PULL) { c._bh = null; continue; }
      if (c.isPlayer && (player.fortSt || SPACEF.on || (typeof ORB !== 'undefined' && ORB.on))) continue;
      if (d > CAP && !c._bh) { const v = Math.min(5, 500 / Math.max(25, d - R * 0.5)); c.pos.x += dx / d * v * dt; c.pos.z += dz / d * v * dt; continue; }   // (slower than you can run: you can get away)
      if (!c._bh) { c._bh = c.pos.clone(); if (c.isPlayer) showMessage('The black hole has got you!', 2); }
      const b = c._bh, ex = H.at.x - b.x, ey = H.at.y - b.y, ez = H.at.z - b.z, e = Math.hypot(ex, ey, ez), sp = (6 + 2500 / Math.max(15, e - R)) * dt, k2 = Math.min(1, sp / e);
      b.x += ex * k2; b.y += ey * k2; b.z += ez * k2; c.pos.copy(b); c.velY = 0; if (c.isPlayer && player.vel) player.vel.set(0, 0, 0);
      if (e < R + 4) {
        c._bh = null; H.eaten += 1;
        if (c.isPlayer && typeof godOn === 'function' && godOn()) {   // god mode: it spits you out somewhere else instead
          const a = Math.random() * 6.28, rx = H.at.x + Math.cos(a) * (PULL + 80), rz = clamp(H.at.z + Math.sin(a) * (PULL + 80), -HALF + 40, HALF - 40); c.pos.set(rx, heightAt(rx, rz) + 30, rz); showMessage('The black hole spat you out!', 2.5);
        } else kill(c, H.owner && H.owner.team !== c.team && H.owner !== c ? H.owner : null, new THREE.Vector3(0, 1, 0), 0);
      }
    }
    for (const v of gvehicles) { if (!v.alive) continue; const dx = H.at.x - v.pos.x, dz = H.at.z - v.pos.z, d = Math.hypot(dx, dz); if (d > PULL) continue;
      if (d > CAP) { const sp = Math.min(6, 600 / Math.max(25, d - R * 0.5)); v.pos.x += dx / d * sp * dt; v.pos.z += dz / d * sp * dt; continue; }
      const e = v.pos.distanceTo(H.at), k2 = Math.min(1, (6 + 2500 / Math.max(15, e - R)) * dt / e); v.pos.lerp(H.at, k2); v.speed *= 0.9; if (e < R + 6) { damageVehicle(v, 99999, H.owner); H.eaten += 5; } }
    for (const pl of planes) { if (!pl.alive || pl.orbit) continue; const e = pl.pos.distanceTo(H.at); if (e > R * 3 + 60) continue; pl.pos.lerp(H.at, Math.min(1, (4 + 2500 / Math.max(20, e - R)) * dt / e)); if (e < R + 8) { destroyPlane(pl, H.owner); H.eaten += 4; } }
    if (typeof FORTS !== 'undefined') for (const f of FORTS) if (f.alive && !f.nodmg && Math.hypot(f.x - H.at.x, f.z - H.at.z) < R * 2 + 120) { fortDamage(f, dt * 220); H.eaten += dt * 0.8; }   // too big to swallow: it tears at them instead
    // chunks of the Moon flying up and spiralling in
    H.chunkT -= dt; if (H.chunkT <= 0) { H.chunkT = 0.3; bhChunk(H); }
    for (let k = H.chunks.length - 1; k >= 0; k--) {
      const C = H.chunks[k]; C.a += dt * (40 / Math.max(8, C.r)); C.r -= dt * (6 + 900 / Math.max(8, C.r)); C.y += (H.at.y - C.y) * Math.min(1, dt * (0.25 + 30 / Math.max(8, C.r)));
      C.m.position.set(H.at.x + Math.cos(C.a) * C.r, C.y, H.at.z + Math.sin(C.a) * C.r); C.m.rotation.x += C.spin.x * dt; C.m.rotation.y += C.spin.y * dt;
      if (C.r < R * 1.1) { scene.remove(C.m); H.chunks.splice(k, 1); H.eaten += 0.15; }
    }
    if (Math.random() < dt * 4) { const a = Math.random() * 6.28, r = R + Math.random() * R * 3; const px = H.at.x + Math.cos(a) * r, pz = H.at.z + Math.sin(a) * r; smokePuff(new THREE.Vector3(px, heightAt(px, pz) + 1, pz), 0x9a9a96, 6, 4, 4); }   // dust ripped off the ground
    const cd = Math.hypot(camera.position.x - H.at.x, camera.position.z - H.at.z); nearest = Math.min(nearest, cd - PULL); camShake = Math.max(camShake, clamp(0.05 - (cd - PULL) / 3000, 0, 0.05));
  }
  bhDigFlush();
  if (!_bhVig) { _bhVig = document.createElement('div'); _bhVig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(circle, rgba(0,0,0,0) 50%, rgba(80,0,140,.55) 100%)'; document.body.appendChild(_bhVig); }
  _bhVig.style.opacity = String(clamp(1 - nearest / 150, 0, 1));
}
