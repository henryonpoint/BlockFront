// ===================== moonhole.js : the MEGA BLACK HOLE (a cheat, on the Moon only) =====================
// From the console: pick a spot from above and a black hole opens in the sky over it. A pitch-black core inside a
// burning, swirling disc, growing for twenty seconds. It drags in everything near it: soldiers, vehicles, starfighters
// and chunks torn out of the Moon itself (leaving holes in the ground), and grinds away at the Mega Dozers and
// fortresses. The more it eats, the bigger it gets (and the further it reaches).
// fortresses. Then it collapses in a blinding flash and leaves a giant crater. You (the one who opened it) are spared.
// (It happens on your own screen when playing online.)
const BHOLES = [];
const BH_LIFE = 22, BH_PULL = 280;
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
function openBlackHole(at, owner) {
  const T = bhTextures(), g = new THREE.Group(), gy = heightAt(at.x, at.z), y = gy + 45;
  g.position.set(at.x, y, at.z); g.userData.kept = true; scene.add(g);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.04, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffe6b0, fog: false }));
  const discs = [];
  for (const [inner, outer, tilt, op] of [[1.25, 5.5, 0.38, 0.95], [1.4, 7.5, 0.3, 0.55]]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96, 1), new THREE.MeshBasicMaterial({ map: T.disc, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const pivot = new THREE.Group(); pivot.rotation.x = -Math.PI / 2 + tilt; pivot.add(m); g.add(pivot); discs.push(m);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(26);
  g.add(halo, core, ring);
  // dust and light spiralling in
  const N = 700, pos = new Float32Array(N * 3), sp = [];
  for (let i = 0; i < N; i++) sp.push({ r: 8 + Math.random() * 90, a: Math.random() * 6.28, y: (Math.random() - 0.5) * 18 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffc890, size: 0.9, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pts.frustumCulled = false; g.add(pts);
  const H = { g, core, ring, discs, halo, pts, sp, t: 0, at: new THREE.Vector3(at.x, y, at.z), gy, owner, chunks: [], chunkT: 0, craterT: 0, eaten: 0, said: 0, size: 1 };
  BHOLES.push(H);
  showMessage('MEGA BLACK HOLE! Everything near it is getting pulled in!', 5);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 90, 30, 4, 0.3); tn('sawtooth', 50, 25, 5, 0.12); }
  return H;
}
function bhChunk(H) {   // a lump of the Moon torn out of the ground, leaving a hole
  const a = Math.random() * 6.28, r = 30 + Math.random() * (60 + H.t * 6), x = H.at.x + Math.cos(a) * r, z = H.at.z + Math.sin(a) * r, gy = heightAt(x, z);
  if (typeof makeCrater === 'function' && H.craterT <= 0) { H.craterT = 1.4; makeCrater(new THREE.Vector3(x, gy, z), 0, { r: 5 + Math.random() * 5, d: 2 + Math.random() * 2.5 }); }   // (a hole torn in the ground now and then: reshaping the ground is slow work)
  if (!_bhRock) _bhRock = { g: new THREE.DodecahedronGeometry(1, 0), m: [0x8c8a86, 0x6f6d6a, 0xa8a6a2].map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: true })) };
  const s = 0.8 + Math.random() * 3.5 * (1 + H.size / 30), m = new THREE.Mesh(_bhRock.g, _bhRock.m[Math.floor(Math.random() * 3)]);
  m.scale.set(s, s * (0.6 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.5)); m.position.set(x, gy, z); m.userData.kept = true; m.castShadow = true; scene.add(m);
  H.chunks.push({ m, r, a, y: gy, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(3) });
  smokePuff(new THREE.Vector3(x, gy + 1, z), 0x9a9a96, 3 + s, 2, 2);
}
function updateBlackHoles(dt) {
  if (!BHOLES.length) { if (_bhVig) _bhVig.style.opacity = '0'; return; }
  let nearest = 1e9;
  for (let i = BHOLES.length - 1; i >= 0; i--) {
    const H = BHOLES[i]; H.t += dt; H.craterT -= dt;
    const R = Math.min(60, 5 * Math.min(1, H.t / 4) * (1 + H.t / BH_LIFE * 0.6) + 2.2 * Math.sqrt(H.eaten)), PULL = BH_PULL + R * 6;   // it grows a little with time, and a lot with everything it eats
    if (R > 15 && H.said < 1) { H.said = 1; showMessage('The black hole is growing as it eats!', 2.5); } else if (R > 30 && H.said < 2) { H.said = 2; showMessage('It\'s getting HUGE!', 2.5); } else if (R > 45 && H.said < 3) { H.said = 3; showMessage('RUN! It\'s swallowing everything!', 2.5); }
    H.size = R; H.core.scale.setScalar(R); H.ring.scale.setScalar(R); H.halo.scale.setScalar(R * 7 + Math.sin(H.t * 9) * 2);
    H.discs.forEach((d, k) => { d.scale.setScalar(R); d.rotation.z += dt * (k ? 0.6 : 1.4); });
    // the swirl of dust
    const P = H.pts.geometry.attributes.position.array;
    const SPR = Math.max(1, R / 5);
    for (let k = 0; k < H.sp.length; k++) { const s = H.sp[k]; s.a += dt * (40 / Math.max(4, s.r)); s.r -= dt * (6 + 260 / Math.max(3, s.r)); s.y *= Math.exp(-dt * 1.2); if (s.r < R * 1.1) { s.r = (40 + Math.random() * 80) * SPR; s.a = Math.random() * 6.28; s.y = (Math.random() - 0.5) * 20; } P[k * 3] = Math.cos(s.a) * s.r; P[k * 3 + 1] = s.y; P[k * 3 + 2] = Math.sin(s.a) * s.r; }
    H.pts.geometry.attributes.position.needsUpdate = true;
    // pulling things in: the closer they get, the faster they go
    if (H.g.position.y < H.gy + R + 15) H.g.position.y = H.at.y = H.gy + R + 15;   // (it rises as it swells, so it stays in the sky)
    const pull = (pos, mass) => { const dx = H.at.x - pos.x, dy = H.at.y - pos.y, dz = H.at.z - pos.z, d = Math.hypot(dx, dy, dz); if (d > PULL) return d; const sp = (8 + 2600 / Math.max(10, d)) / mass * dt; const k = Math.min(1, sp / d); pos.x += dx * k; pos.y += dy * k + Math.min(1, 30 / d) * dt * 6; pos.z += dz * k; return d; };
    for (const c of chars) {
      if (!c.alive || c === H.owner || c.gv || c.vehicle || (c.isPlayer && typeof godOn === 'function' && godOn())) continue;
      const d = Math.hypot(c.pos.x - H.at.x, c.pos.z - H.at.z); if (d > PULL) continue;
      if (d < 140 || H.t > 6) { if (!c._bh) c._bh = c.pos.clone(); const dd = pull(c._bh, 1); c.pos.copy(c._bh); c.velY = 0; if (c.isPlayer && player.vel) player.vel.set(0, 0, 0); if (dd < R + 3) { c._bh = null; H.eaten += 1; kill(c, H.owner && H.owner.team !== c.team ? H.owner : null, new THREE.Vector3(0, 1, 0), 0);} }
    }
    for (const v of gvehicles) { if (!v.alive || (H.owner && v === H.owner.gv)) continue; const d = Math.hypot(v.pos.x - H.at.x, v.pos.z - H.at.z); if (d > PULL || (d > 160 && H.t < 8)) continue; const dd = pull(v.pos, 2.2); v.speed *= 0.9; if (dd < R + 4) { damageVehicle(v, 99999, H.owner); H.eaten += 5; } }
    for (const pl of planes) { if (!pl.alive || pl.orbit || (H.owner && pl.pilot === H.owner)) continue; const dd = pull(pl.pos, 1.6); if (dd < R + 5) { destroyPlane(pl, H.owner); H.eaten += 4; } }
    if (typeof FORTS !== 'undefined') for (const f of FORTS) if (f.alive && !f.nodmg && Math.hypot(f.x - H.at.x, f.z - H.at.z) < 140 + R * 2) { fortDamage(f, dt * 260); H.eaten += dt * 1.5; }   // too big to swallow: it tears at them instead
    // chunks of the Moon flying up and spiralling in
    H.chunkT -= dt; if (H.chunkT <= 0 && H.t < BH_LIFE - 1) { H.chunkT = 0.12; bhChunk(H); if (H.t > 8) bhChunk(H); }
    for (let k = H.chunks.length - 1; k >= 0; k--) {
      const C = H.chunks[k]; C.a += dt * (30 / Math.max(5, C.r)); C.r -= dt * (5 + 400 / Math.max(5, C.r)); C.y += (H.at.y - C.y) * Math.min(1, dt * (0.8 + 20 / Math.max(5, C.r)));
      C.m.position.set(H.at.x + Math.cos(C.a) * C.r, C.y, H.at.z + Math.sin(C.a) * C.r); C.m.rotation.x += C.spin.x * dt; C.m.rotation.y += C.spin.y * dt;
      if (C.r < R * 1.2) { scene.remove(C.m); H.chunks.splice(k, 1); H.eaten += 0.35; }
    }
    if (Math.random() < dt * 3) { const a = Math.random() * 6.28, r = 20 + Math.random() * 80; smokePuff(new THREE.Vector3(H.at.x + Math.cos(a) * r, heightAt(H.at.x + Math.cos(a) * r, H.at.z + Math.sin(a) * r) + 1, H.at.z + Math.sin(a) * r), 0x9a9a96, 4, 3, 3); }   // dust ripped off the ground
    const cd = camera.position.distanceTo(H.at); nearest = Math.min(nearest, cd); camShake = Math.max(camShake, clamp(0.08 - cd / 4000, 0, 0.08));
    // the end: it collapses in a blinding flash and leaves a giant crater
    if (H.t >= BH_LIFE) {
      const g0 = new THREE.Vector3(H.at.x, H.gy, H.at.z);
      explosion(g0, 40 + R, 120, H.owner, 900); if (typeof fxExplosion === 'function') { fxExplosion(H.at, 30); fxExplosion(g0, 24); }
      if (typeof makeCrater === 'function') makeCrater(g0, 0, { r: 50 + R * 2, d: 12 + R * 0.3 });
      for (const C of H.chunks) scene.remove(C.m);
      scene.remove(H.g); BHOLES.splice(i, 1);
      const fl = document.createElement('div'); fl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;background:#fff;opacity:1;transition:opacity 2.2s'; document.body.appendChild(fl); setTimeout(() => { fl.style.opacity = '0'; }, 60); setTimeout(() => fl.remove(), 2400);
      camShake = Math.max(camShake, 0.3); showMessage('The black hole collapsed! Look at the size of that crater', 4);
      if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) tn('sine', 40, 20, 3, 0.4);
    }
  }
  // a purple shimmer round the edges of the screen when you are close
  if (!_bhVig) { _bhVig = document.createElement('div'); _bhVig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(circle, rgba(0,0,0,0) 50%, rgba(80,0,140,.55) 100%)'; document.body.appendChild(_bhVig); }
  _bhVig.style.opacity = String(clamp(1 - nearest / 300, 0, 1));
}
