// ===================== moonhole.js : the MEGA BLACK HOLE (a cheat, on the Moon only) =====================
// From the console: pick a spot from above and a gigantic black hole opens high in the sky over it. A pitch-black
// core inside a burning, swirling disc hundreds of metres across. It stays for the rest of the battle, roaming slowly
// back and forth across the middle of the Moon (never over the bases), and drags in everything near it: soldiers
// (you too!), vehicles, starfighters and huge chunks torn out of the Moon, leaving it pitted with holes. Far out you
// can run against the pull; closer in it lifts you off your feet and swallows you. The more it eats, the bigger it
// grows and the further it reaches. It grinds away at any Mega Dozer or fortress that comes close.
// The console has a button to close it again. (It happens on your own screen when playing online.)
const BHOLES = [];
const BH_MAXR = 90;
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
  const T = bhTextures(), g = new THREE.Group(), gy = heightAt(at.x, at.z);
  const x = clamp(at.x, -HALF + 250, HALF - 250), z = clamp(at.z, -300, 300);   // (kept to the middle band of the map, clear of the bases)
  g.position.set(x, gy + 200, z); g.userData.kept = true; scene.add(g);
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
  const H = { g, core, ring, discs, halo, pts, sp, t: 0, at: g.position, gy, owner, chunks: [], chunkT: 0, craterT: 0, eaten: 0, said: 0, size: 25, goal: null };
  BHOLES.push(H);
  showMessage('MEGA BLACK HOLE! It will roam the middle of the Moon for the rest of the battle. Keep away from it!', 6);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 90, 30, 4, 0.3); tn('sawtooth', 50, 25, 5, 0.12); }
  return H;
}
function closeBlackHoles() {   // the console's "close it" button: it collapses in a blinding flash and leaves a giant crater
  for (const H of BHOLES.slice()) {
    const g0 = new THREE.Vector3(H.at.x, heightAt(H.at.x, H.at.z), H.at.z);
    explosion(g0, 40 + H.size * 0.6, 120, H.owner, 900); if (typeof fxExplosion === 'function') { fxExplosion(H.at.clone(), 30); fxExplosion(g0, 24); }
    if (typeof makeCrater === 'function') makeCrater(g0, 0, { r: Math.min(160, 50 + H.size * 1.5), d: 12 + H.size * 0.2 });
    for (const C of H.chunks) scene.remove(C.m); scene.remove(H.g);
  }
  BHOLES.length = 0;
  const fl = document.createElement('div'); fl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;background:#fff;opacity:1;transition:opacity 2.2s'; document.body.appendChild(fl); setTimeout(() => { fl.style.opacity = '0'; }, 60); setTimeout(() => fl.remove(), 2400);
  camShake = Math.max(camShake, 0.3); showMessage('The black hole collapsed!', 3);
}
function bhChunk(H) {   // a lump of the Moon torn out of the ground under it, leaving a hole
  if (H.chunks.length > 70) return;
  const R = H.size, a = Math.random() * 6.28, r = R + Math.random() * (R * 3 + 80), x = H.at.x + Math.cos(a) * r, z = H.at.z + Math.sin(a) * r;
  if (outside(x, z, 20)) return;
  const gy = heightAt(x, z);
  if (typeof makeCrater === 'function' && H.craterT <= 0) { H.craterT = 2.5; makeCrater(new THREE.Vector3(x, gy, z), 0, { r: 6 + Math.random() * 8, d: 2.5 + Math.random() * 3 }); }
  if (!_bhRock) _bhRock = { g: new THREE.DodecahedronGeometry(1, 0), m: [0x8c8a86, 0x6f6d6a, 0xa8a6a2].map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: true })) };
  const s = (1.5 + Math.random() * 5) * (1 + R / 40), m = new THREE.Mesh(_bhRock.g, _bhRock.m[Math.floor(Math.random() * 3)]);
  m.scale.set(s, s * (0.6 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.5)); m.position.set(x, gy, z); m.userData.kept = true; m.castShadow = true; scene.add(m);
  H.chunks.push({ m, r, a, y: gy, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(2) });
  smokePuff(new THREE.Vector3(x, gy + 1, z), 0x9a9a96, 4 + s, 3, 3);
}
function updateBlackHoles(dt) {
  if (!BHOLES.length) { if (_bhVig) _bhVig.style.opacity = '0'; return; }
  let nearest = 1e9;
  for (const H of BHOLES) {
    H.t += dt; H.craterT -= dt;
    const R = H.size = Math.min(BH_MAXR, 25 * Math.min(1, 0.3 + H.t / 6) + 3 * Math.sqrt(H.eaten));   // starts huge, grows with everything it eats
    const PULL = Math.min(420, R * 5 + 150), CAP = R * 2.5 + 30;   // how far it drags you; how close before it lifts you up and swallows you
    if (R > 40 && H.said < 1) { H.said = 1; showMessage('The black hole is growing as it eats!', 2.5); } else if (R > 60 && H.said < 2) { H.said = 2; showMessage('It\'s getting even BIGGER!', 2.5); } else if (R > 80 && H.said < 3) { H.said = 3; showMessage('It\'s swallowing everything!', 2.5); }
    // roaming: it drifts slowly between spots across the middle of the map, staying high in the sky
    if (!H.goal || Math.hypot(H.goal.x - H.at.x, H.goal.z - H.at.z) < 20) H.goal = { x: rand(-HALF + 300, HALF - 300), z: rand(-300, 300) };
    const gx = H.goal.x - H.at.x, gz = H.goal.z - H.at.z, gd = Math.hypot(gx, gz) || 1; H.at.x += gx / gd * 4 * dt; H.at.z += gz / gd * 4 * dt;
    const gyNow = heightAt(H.at.x, H.at.z); H.gy = gyNow; H.at.y += (gyNow + 150 + R * 1.6 - H.at.y) * Math.min(1, dt * 0.5);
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
      if (d > CAP && !c._bh) { const v = Math.min(14, 1500 / Math.max(30, d - R)); c.pos.x += dx / d * v * dt; c.pos.z += dz / d * v * dt; continue; }
      if (!c._bh) { c._bh = c.pos.clone(); if (c.isPlayer) showMessage('The black hole has got you!', 2); }
      const b = c._bh, ex = H.at.x - b.x, ey = H.at.y - b.y, ez = H.at.z - b.z, e = Math.hypot(ex, ey, ez), sp = (12 + 4000 / Math.max(15, e - R)) * dt, k2 = Math.min(1, sp / e);
      b.x += ex * k2; b.y += ey * k2; b.z += ez * k2; c.pos.copy(b); c.velY = 0; if (c.isPlayer && player.vel) player.vel.set(0, 0, 0);
      if (e < R + 4) {
        c._bh = null; H.eaten += 1;
        if (c.isPlayer && typeof godOn === 'function' && godOn()) {   // god mode: it spits you out somewhere else instead
          const a = Math.random() * 6.28, rx = H.at.x + Math.cos(a) * (PULL + 80), rz = clamp(H.at.z + Math.sin(a) * (PULL + 80), -HALF + 40, HALF - 40); c.pos.set(rx, heightAt(rx, rz) + 30, rz); showMessage('The black hole spat you out!', 2.5);
        } else kill(c, H.owner && H.owner.team !== c.team && H.owner !== c ? H.owner : null, new THREE.Vector3(0, 1, 0), 0);
      }
    }
    for (const v of gvehicles) { if (!v.alive) continue; const dx = H.at.x - v.pos.x, dz = H.at.z - v.pos.z, d = Math.hypot(dx, dz); if (d > PULL) continue;
      if (d > CAP) { const sp = Math.min(16, 1800 / Math.max(30, d - R)); v.pos.x += dx / d * sp * dt; v.pos.z += dz / d * sp * dt; continue; }
      const e = v.pos.distanceTo(H.at), k2 = Math.min(1, (10 + 3000 / Math.max(15, e - R)) * dt / e); v.pos.lerp(H.at, k2); v.speed *= 0.9; if (e < R + 6) { damageVehicle(v, 99999, H.owner); H.eaten += 5; } }
    for (const pl of planes) { if (!pl.alive || pl.orbit) continue; const e = pl.pos.distanceTo(H.at); if (e > PULL) continue; pl.pos.lerp(H.at, Math.min(1, (6 + 4000 / Math.max(20, e - R)) * dt / e)); if (e < R + 8) { destroyPlane(pl, H.owner); H.eaten += 4; } }
    if (typeof FORTS !== 'undefined') for (const f of FORTS) if (f.alive && !f.nodmg && Math.hypot(f.x - H.at.x, f.z - H.at.z) < R * 2 + 120) { fortDamage(f, dt * 220); H.eaten += dt * 0.8; }   // too big to swallow: it tears at them instead
    // chunks of the Moon flying up and spiralling in
    H.chunkT -= dt; if (H.chunkT <= 0) { H.chunkT = 0.25; bhChunk(H); }
    for (let k = H.chunks.length - 1; k >= 0; k--) {
      const C = H.chunks[k]; C.a += dt * (40 / Math.max(8, C.r)); C.r -= dt * (6 + 900 / Math.max(8, C.r)); C.y += (H.at.y - C.y) * Math.min(1, dt * (0.4 + 30 / Math.max(8, C.r)));
      C.m.position.set(H.at.x + Math.cos(C.a) * C.r, C.y, H.at.z + Math.sin(C.a) * C.r); C.m.rotation.x += C.spin.x * dt; C.m.rotation.y += C.spin.y * dt;
      if (C.r < R * 1.1) { scene.remove(C.m); H.chunks.splice(k, 1); H.eaten += 0.15; }
    }
    if (Math.random() < dt * 4) { const a = Math.random() * 6.28, r = R + Math.random() * R * 3; const px = H.at.x + Math.cos(a) * r, pz = H.at.z + Math.sin(a) * r; smokePuff(new THREE.Vector3(px, heightAt(px, pz) + 1, pz), 0x9a9a96, 6, 4, 4); }   // dust ripped off the ground
    const cd = Math.hypot(camera.position.x - H.at.x, camera.position.z - H.at.z); nearest = Math.min(nearest, cd - PULL); camShake = Math.max(camShake, clamp(0.05 - (cd - PULL) / 3000, 0, 0.05));
  }
  if (!_bhVig) { _bhVig = document.createElement('div'); _bhVig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(circle, rgba(0,0,0,0) 50%, rgba(80,0,140,.55) 100%)'; document.body.appendChild(_bhVig); }
  _bhVig.style.opacity = String(clamp(1 - nearest / 150, 0, 1));
}
