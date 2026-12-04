// ===================== moon.js : Ocean of Storms, a mining base on the Moon =====================
// Two crews fight over a mining base in a wide crater field. Low gravity (see GRAV in core.js), no air, a black sky
// full of stars with the Earth hanging over the horizon. No planes; rovers and armour only. The base is domes joined
// by tubes, landing pads, solar fields, a drilling rig, and a launch rail that crosses half the map on pylons.
const MOONC = { craters: [], sites: [], earth: null };
const MNC = { white: 0xe8eaee, shade: 0xc4c8d0, grey: 0x8f959e, dark: 0x3a3e46, panel: 0x1c2f5c, gold: 0xc9a03a, glass: 0x244a5c, orange: 0xe07a2a, copper: 0xb5693a, lamp: 0xfff2b0, red: 0xd93a3a, rock: 0x77787c, rock2: 0x66676b };
// ---------- the ground ----------
const MOON_RIDGES = [[-520, -150, -140, 220, 7], [120, -620, 520, -120, 6], [-60, 330, 300, 480, 5], [-480, -480, -150, -360, 5]];
const MOON_MINES = [{ x: -120, z: 330, w: 120, d: 50 }, { x: 120, z: -330, w: 120, d: 50 }];   // the helium-3 strip mines, where the dozers scrape
const moonMineMask = (M, x, z) => smooth(M.w / 2 + 7, M.w / 2, Math.abs(x - M.x)) * smooth(M.d / 2 + 7, M.d / 2, Math.abs(z - M.z));
const MOON_MASSIFS = [{ x: -560, z: 340, r: 120, h: 62 }, { x: 560, z: -340, r: 120, h: 62 }];
(function () {   // the craters: the same on every computer
  if (!MOON) return;
  let seed = 1969; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const keep = [...POINTS_DEF, BASES.blue, BASES.red];
  // two great craters, in the open ground east and west of the middle: deep bowls with a peak standing in the centre, the way big craters on the real Moon look
  MOONC.craters.push({ x: -275, z: -12, r: 100, d: 28, peak: 1 }, { x: 280, z: 14, r: 82, d: 22, peak: 1 }, { x: 180, z: -430, r: 58, d: 15, peak: 1 }, { x: -190, z: 440, r: 54, d: 14, peak: 1 });
  for (let i = 0; i < 2000 && MOONC.craters.length < 220; i++) {
    const r = 4.5 + rnd() * rnd() * rnd() * 60, x = (rnd() * 2 - 1) * (RIM - 50), z = (rnd() * 2 - 1) * (RIM - 50);
    if (outside(x, z, 50 + r)) continue;
    if (keep.some(p => Math.hypot(p.x - x, p.z - z) < r * 1.6 + 34)) continue;
    if (pathDist(x, z) < r * 1.5 + 7 || Math.hypot(x, z) < 190 || moonRille(x, z) < r * 1.4 + 20) continue;
    if (Object.values(RUNWAYS).some(R => R && Math.abs(x - R.x) < R.len / 2 + r * 1.6 + 12 && Math.abs(z - R.z) < R.wid / 2 + r * 1.6 + 12)) continue;
    if (MOONC.craters.some(c => Math.hypot(c.x - x, c.z - z) < (c.r + r) * 1.25)) continue;
    if (MOON_MINES.some(M => Math.abs(x - M.x) < M.w / 2 + r * 1.6 + 12 && Math.abs(z - M.z) < M.d / 2 + r * 1.6 + 12)) continue;
    MOONC.craters.push({ x, z, r, d: Math.min(8, r * 0.22) });
  }
})();
// distance to the rilles: two winding channels, one on each side, running from out past the great craters to the crater wall
function moonRille(x, z) {
  let X = x, Z = z; if (x < 0) { X = -x; Z = -z; }   // the west one is the east one turned round
  if (X < 150 || X > 660) return 999;
  const zc = -150 - (X - 150) * 0.06 + Math.sin(X * 0.021) * 22 + Math.sin(X * 0.0067 + 1) * 14;
  return Math.abs(Z - zc) + (X < 190 ? (190 - X) * 1.5 : 0);   // (it starts narrow and shallow)
}
function moonHeight(x, z) {
  let h = 6 + (fbm(x, z) - 0.5) * 11 + (vnoise(x * 0.004 + 3, z * 0.004 - 2) - 0.5) * 10 + (vnoise(x * 0.05 + 9, z * 0.05 + 31) - 0.5) * 1.1;   // rolling plains of dust
  const dc = Math.hypot(x, z);
  h += dc < 120 ? lerp(-7, 4, smooth(58, 120, dc)) : 4 * smooth(180, 120, dc);   // the wide bowl in the middle, where the main base stands
  for (const c of MOONC.craters) {
    const dx = x - c.x, dz = z - c.z, R = c.r * 1.5; if (dx > R || dx < -R || dz > R || dz < -R) continue;
    const d = Math.hypot(dx, dz) / c.r; if (d < 1) h -= c.d * (c.peak ? 1 - d * d * d : 1 - d * d);   // (the great craters: a flat floor and steep walls) else if (d < 1.5) h += c.d * 0.3 * Math.sin((d - 1) * 2 * Math.PI);
    if (c.peak) { if (d < 0.32) h += c.d * 0.8 * Math.pow(1 - d / 0.32, 1.6) * (0.8 + 0.4 * vnoise(x * 0.06, z * 0.06)); if (d > 0.45 && d < 1) h += c.d * 0.14 * (vnoise(x * 0.045 + 3, z * 0.045 - 5) - 0.5) * Math.sin((d - 0.45) / 0.55 * Math.PI);   // the central peak, and rock slumped in heaps down the inner wall
      if (d > 1 && d < 1.5) h += c.d * 0.18 * (vnoise(x * 0.04 + 7, z * 0.04) - 0.3); }
  }
  // wrinkle ridges: long low humps snaking across the plains
  for (const R of MOON_RIDGES) { const d = distToSeg(x, z, R[0], R[1], R[2], R[3]); if (d < 45) h += R[4] * Math.pow(1 - d / 45, 2) * (0.75 + 0.5 * vnoise(x * 0.02 + R[0], z * 0.02)); }
  // the massifs: two big rounded mountains standing inside the crater, one on each side
  for (const M of MOON_MASSIFS) { const d = Math.hypot(x - M.x, z - M.z) / M.r; if (d < 1) h += M.h * Math.pow(1 - d * d, 1.6) * (0.8 + 0.4 * vnoise(x * 0.03 + M.x, z * 0.03)); }
  for (const M of MOON_MINES) { const m = moonMineMask(M, x, z); if (m > 0) h -= 2 * m; }   // the strip mines are scraped down into the dust
  // the rille: a winding channel cut in the plains, steep sided and flat bottomed
  const rd = moonRille(x, z); if (rd < 26) h -= 9 * smooth(26, 13, rd) * (pathDist(x, z) < 18 ? 0.3 : 1);   // (shallow where a track crosses it)
  // the wall of the giant crater all of this lies in: round, terraced, towering over everything
  const rr = Math.hypot(x, z);
  if (rr > RIM - 25) {
    const t = smooth(RIM - 25, RIM + 115, rr), n = vnoise(x * 0.01 + 4, z * 0.01 - 9);
    h += Math.pow(t, 1.45) * 150 * (0.72 + 0.4 * n) + Math.floor(t * 4) * 6 * t + t * 14 * (vnoise(x * 0.045 + 11, z * 0.045 - 3) - 0.5);
    if (rr > RIM + 115) h -= (rr - RIM - 115) * 0.22;   // and over the crest it falls away outside
  }
  return Math.max(h, -40);
}
function terrainColorMoon(x, z, h, slope) {
  const n = vnoise(x * 0.012 + 5, z * 0.012 - 7), nf = vnoise(x * 0.11, z * 0.11), c = new THREE.Color();
  let g = lerp(0.47, 0.6, n) * (0.93 + nf * 0.14);                                   // pale grey dust
  g *= lerp(1, 0.74, smooth(0.5, 0.62, vnoise(x * 0.0045 + 40, z * 0.0045 + 9)));    // the darker "sea" plains
  g *= 1 - clamp(slope * 0.55, 0, 0.34);                                              // crater walls in shadow
  for (const k of MOONC.craters) { const dx = x - k.x, dz = z - k.z, R = k.r * 1.7; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz) / k.r; if (d > 0.85 && d < 1.7) g = lerp(g, 0.66, smooth(1.7, 1.0, d) * smooth(0.85, 1.0, d) * 0.5); }   // bright dust thrown out round the rims
  if (pathDist(x, z) < 3.2) g *= 0.84;                                                // rover tracks
  for (const M of MOON_MINES) { const m = moonMineMask(M, x, z); if (m > 0) g = lerp(g, (Math.floor((z - M.z + 100) / 8) % 2 ? 0.3 : 0.4) * (0.92 + nf * 0.16), m); }   // scraped stripes, darker fresh dust
  return c.setRGB(g, g * 0.99, g * 0.965);
}
// ---------- the sky and the light ----------
function moonLook() {
  hemiLight.color.set(0x8c94a8); hemiLight.groundColor.set(0x505056); hemiLight.intensity = 0.36;   // only what the ground throws back: shadows are deep
  sunLight.color.set(0xffffff); sunLight.intensity = 1.22;
  renderer.setClearColor(0x000000);
  const E = new THREE.Vector3(-0.56, 0.4, -0.73).normalize();
  sky.material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 sun; varying vec3 vDir;
      float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir), col = vec3(0.0);
        for (int k = 0; k < 2; k++) {                                   // two layers of stars: a few bright, many faint
          vec3 q = d * (k == 0 ? 70.0 : 150.0), i = floor(q), f = fract(q) - 0.5; float r = h31(i + float(k) * 17.0);
          float on = step(k == 0 ? 0.988 : 0.975, r), b = (k == 0 ? 1.0 : 0.45) * (0.5 + 0.5 * h31(i + 3.1));
          col += vec3(0.92, 0.95, 1.0) * on * b * smoothstep(0.3, 0.05, length(f));
        }
        float band = exp(-pow(dot(d, normalize(vec3(0.35, 0.5, -0.8))) * 3.2, 2.0));   // a faint river of stars across the sky
        col += vec3(0.05, 0.055, 0.075) * band;
        float s = max(dot(d, sun), 0.0);
        col += vec3(1.0, 0.98, 0.93) * (pow(s, 3000.0) * 5.0 + pow(s, 260.0) * 0.3 + pow(s, 30.0) * 0.05);
        col *= smoothstep(-0.12, 0.0, d.y);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  // the Earth: blue seas, land, swirls of cloud, lit by the same sun, so it shows a phase
  const tex = canvasTex(512, 256, g => {
    g.fillStyle = '#1b4f9c'; g.fillRect(0, 0, 512, 256);
    let s = 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let k = 0; k < 7; k++) { const cx = r() * 512, cy = 50 + r() * 156; for (let i = 0; i < 26; i++) { g.fillStyle = ['#2f6b34', '#3d7a3c', '#7d7448', '#2a5e30'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(cx + (r() - 0.5) * 90, cy + (r() - 0.5) * 60, 5 + r() * 20, 4 + r() * 13, r() * 3, 0, 6.3); g.fill(); } }   // seven continents, each a cluster of patches
    g.fillStyle = '#eef3f7'; g.fillRect(0, 0, 512, 14); g.fillRect(0, 242, 512, 14);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * 512, r() * 256, 14 + r() * 50, 2 + r() * 7, (r() - 0.5) * 1.1, 0, 6.3); g.fill(); }
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), new THREE.ShaderMaterial({
    fog: false, depthWrite: false, uniforms: { map: { value: tex }, sun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vN, vV; varying vec2 vU; void main(){ vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec3 vN, vV; varying vec2 vU;
      void main(){ vec3 n = normalize(vN); float l = smoothstep(-0.08, 0.3, dot(n, sun)); vec3 t = texture2D(map, vU).rgb;
        float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.5);
        gl_FragColor = vec4(t * (0.03 + 1.05 * l) + vec3(0.25, 0.5, 1.0) * rim * (0.15 + 0.6 * l), 1.0); }`,
  }));
  earth.position.copy(E).multiplyScalar(1380); earth.rotation.set(0.4, 2.2, 0.2); earth.renderOrder = -9; earth.frustumCulled = false; earth.userData.kept = true; earth.userData.noFogCull = true; earth.raycast = () => { };
  sky.add(earth); MOONC.earth = earth;
}
// ---------- building pieces ----------
const MOON_MAT = typeof MOON !== 'undefined' && MOON ? new THREE.MeshLambertMaterial({ vertexColors: true }) : null;
const _mb = new THREE.Object3D(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// one piece of the base: everything build() draws becomes a single mesh; K has the drawing and collision helpers
function moonSite(build) {
  const P = new Part();
  const K = {
    P,
    box(x, y0, z, w, h, d, c, solid) {
      P.box(w, h, d, c, x, y0 + h / 2, z); if (solid === false) return;
      const bb = { kind: 'box', minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y0, maxY: y0 + h, los: true }; obstacles.push(bb); gridAdd(bb, bb.minX, bb.maxX, bb.minZ, bb.maxZ);
      const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y0 + h / 2, z); world.addBody(b);
    },
    circ(x, z, r, top, ball) { addCircle(x, z, r, top); if (ball) { const b = new CANNON.Body({ mass: 0, shape: new CANNON.Sphere(ball) }); b.position.set(x, top - ball, z); world.addBody(b); } },
    beam(a, b, t, c) { const g = new THREE.BoxGeometry(t, t, a.distanceTo(b)); _mb.position.copy(a).add(b).multiplyScalar(0.5); _mb.lookAt(b); _mb.updateMatrix(); g.applyMatrix4(_mb.matrix); P.add(g, c, 0, 0, 0); },
  };
  build(K);
  const m = new THREE.Mesh(P.build(), MOON_MAT); m.castShadow = true; m.receiveShadow = true; m.userData.kept = true; m.userData.settleSkip = true; scene.add(m); solidMeshes.push(m); return m;
}
// is there room for something r metres across here? (clear of the tracks, the points, the bases, the pads and each other)
function moonFree(x, z, r) {
  if (outside(x, z, 40 + r) || pathDist(x, z) < r + 5) return false;
  for (const p of POINTS_DEF) if (Math.hypot(p.x - x, p.z - z) < r + 22) return false;
  for (const t of TEAMS) { const B = BASES[t], s = teamSide(t); if (Math.hypot(B.x - x, B.z - z) < r + 13) return false; if (Math.abs(x - B.x) < 34 + r && (z - B.z) * -s > 26 - r && (z - B.z) * -s < 50 + r) return false; }
  for (const k of MOONC.sites) if (Math.hypot(k.x - x, k.z - z) < r + k.r + 2.5) return false;
  return true;
}
// the nearest free spot to where something is wanted (walks outwards in a spiral)
function moonSpot(x, z, r) {
  for (let ring = 0; ring < 40; ring++) for (let k = 0; k < Math.max(1, ring * 6); k++) {
    const a = k / Math.max(1, ring * 6) * Math.PI * 2 + ring * 0.7, px = x + Math.sin(a) * ring * 4, pz = z + Math.cos(a) * ring * 4;
    if (moonFree(px, pz, r)) { MOONC.sites.push({ x: px, z: pz, r }); return { x: px, z: pz }; }
  }
  return null;
}
function moonDome(K, x, z, r, band, door) {
  const y = heightAt(x, z) - 0.4, P = K.P;
  P.cyl(r + 0.5, r + 0.8, 1.2, MNC.grey, x, y + 0.6, z, 0, 0, 0, 1, 24);
  P.add(new THREE.SphereGeometry(r, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2), MNC.white, x, y + 1.0, z);
  const hb = r * 0.26, rb = Math.sqrt(r * r - hb * hb); P.cyl(rb * 0.99 + 0.05, rb + 0.08, r * 0.07, band, x, y + 1.0 + hb, z, 0, 0, 0, 1, 24);
  const nW = Math.max(6, Math.round(r * 1.1));
  for (let i = 0; i < nW; i++) { const a = (i + 0.5) / nW * Math.PI * 2, e = 0.62, g = new THREE.BoxGeometry(r * 0.26, r * 0.15, 0.14); g.rotateX(-e); P.add(g, MNC.glass, x + Math.sin(a) * (r * Math.cos(e) + 0.03), y + 1.0 + r * Math.sin(e), z + Math.cos(a) * (r * Math.cos(e) + 0.03), 0, a, 0); }
  P.cyl(0.7, 1.0, 0.5, MNC.grey, x, y + 1.0 + r, z); P.ball(0.28, MNC.lamp, x, y + 1.5 + r, z);
  K.circ(x, z, r + 0.4, y + 1.0 + r, r);
  if (door) {   // the airlock: a short square tunnel with a dark door and a light over it
    const [dx, dz] = door, cx = x + dx * (r + 1.3), cz = z + dz * (r + 1.3), w = dx ? 4.2 : 3.4, d = dx ? 3.4 : 4.2;
    K.box(cx, y + 0.4, cz, w, 3.1, d, MNC.shade); K.box(cx + dx * (w / 2 + 0.03), y + 0.5, cz + dz * (d / 2 + 0.03), dx ? 0.08 : 2.0, 2.4, dx ? 2.0 : 0.08, MNC.dark, false);
    K.box(cx + dx * (w / 2 + 0.05), y + 3.0, cz + dz * (d / 2 + 0.05), dx ? 0.1 : 2.4, 0.25, dx ? 2.4 : 0.1, band, false);
  }
}
function moonTube(K, a, b) {   // a pressurised walkway between two domes (ra, rb: the radius of the dome at each end)
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, t0 = a.r - 0.6, t1 = L - b.r + 0.6, len = t1 - t0; if (len < 3) return;
  for (let t = t0; t <= t1; t += 2) if (pathDist(a.x + ux * t, a.z + uz * t) < 4.5) return;   // never across a track
  const mx = a.x + ux * (t0 + t1) / 2, mz = a.z + uz * (t0 + t1) / 2, y = Math.max(heightAt(a.x, a.z), heightAt(b.x, b.z), heightAt(mx, mz)) + 2.0, yaw = Math.atan2(-dz, dx);
  const g = new THREE.CylinderGeometry(1.45, 1.45, len, 12); g.rotateZ(Math.PI / 2); K.P.add(g, MNC.white, mx, y, mz, 0, yaw, 0);
  for (let t = t0 + 1.5; t < t1; t += 4) { const r = new THREE.CylinderGeometry(1.6, 1.6, 0.5, 12); r.rotateZ(Math.PI / 2); K.P.add(r, MNC.grey, a.x + ux * t, y, a.z + uz * t, 0, yaw, 0); K.P.box(0.5, 2, 0.5, MNC.dark, a.x + ux * t, y - 1.6, a.z + uz * t); }
  for (let t = t0 + 1; t < t1; t += 2.2) K.circ(a.x + ux * t, a.z + uz * t, 1.5, y + 1.5);
}
function moonLander(K, x, z, yaw) {   // a supply lander standing on its pad
  const y = heightAt(x, z), P = K.P;
  P.cyl(2.5, 2.5, 1.5, MNC.gold, x, y + 2.4, z, 0, yaw, 0, 1, 8); P.cyl(0.55, 1.0, 1.0, MNC.dark, x, y + 1.3, z);
  for (let i = 0; i < 4; i++) { const a = yaw + Math.PI / 4 + i * Math.PI / 2, c = Math.sin(a), s = Math.cos(a); K.beam(V3(x + c * 2.2, y + 2.6, z + s * 2.2), V3(x + c * 4.3, y + 0.25, z + s * 4.3), 0.16, MNC.grey); K.beam(V3(x + c * 2.2, y + 1.7, z + s * 2.2), V3(x + c * 4.3, y + 0.25, z + s * 4.3), 0.1, MNC.grey); P.cyl(0.6, 0.6, 0.12, MNC.shade, x + c * 4.3, y + 0.1, z + s * 4.3); }
  P.cyl(1.5, 2.0, 1.9, MNC.shade, x, y + 4.1, z, 0, yaw, 0, 1, 8); P.cyl(0.9, 1.5, 0.6, MNC.white, x, y + 5.3, z, 0, yaw, 0, 1, 8);
  for (const s of [-1, 1]) P.box(0.7, 0.6, 0.1, MNC.glass, x + Math.sin(yaw) * 1.9 + Math.cos(yaw) * s * 0.6, y + 4.4, z + Math.cos(yaw) * 1.9 - Math.sin(yaw) * s * 0.6, 0, yaw, 0);
  P.cyl(0.02, 0.02, 2.2, MNC.dark, x + 0.9, y + 6.6, z - 0.6); const dish = new THREE.SphereGeometry(0.8, 10, 4, 0, Math.PI * 2, 0, 1.0); dish.rotateX(-2.2); P.add(dish, MNC.white, x - 0.9, y + 6.2, z + 0.4);
  K.circ(x, z, 3.0, y + 5.6, 2.6);
}
function moonPad(K, x, z, r) {   // a landing pad: a dark disc with a cross and four lamps
  const y = heightAt(x, z), P = K.P;
  P.cyl(r, r + 0.6, 0.16, MNC.dark, x, y + 0.06, z, 0, Math.PI / 8, 0, 1, 8);
  for (const a of [0, Math.PI / 2]) P.box(r * 1.3, 0.04, 0.7, MNC.orange, x, y + 0.16, z, 0, a + Math.PI / 4, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; P.box(0.3, 0.5, 0.3, MNC.grey, x + Math.sin(a) * (r + 0.2), y + 0.25, z + Math.cos(a) * (r + 0.2)); P.ball(0.16, i % 2 ? MNC.lamp : MNC.red, x + Math.sin(a) * (r + 0.2), y + 0.6, z + Math.cos(a) * (r + 0.2)); }
}
function moonSolar(K, x, z, n, alongX) {
  for (let i = 0; i < n; i++) {
    const px = x + (alongX ? (i - (n - 1) / 2) * 5.2 : 0), pz = z + (alongX ? 0 : (i - (n - 1) / 2) * 5.2), y = heightAt(px, pz);
    K.P.cyl(0.13, 0.16, 2.4, MNC.grey, px, y + 1.2, pz); const g = new THREE.BoxGeometry(4.6, 0.1, 2.8); g.rotateX(0.55); K.P.add(g, MNC.panel, px, y + 2.6, pz, 0, 0.96, 0);
    for (const o of [-1.15, 0, 1.15]) { const l = new THREE.BoxGeometry(0.05, 0.12, 2.8); l.translate(o, 0, 0); l.rotateX(0.55); K.P.add(l, 0x6f86b8, px, y + 2.6, pz, 0, 0.96, 0); }
    K.circ(px, pz, 0.4, y + 2.4);
  }
}
function moonMast(K, x, z, h, dish) {
  const y = heightAt(x, z) - 0.2;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.beam(V3(x + sx * 0.9, y, z + sz * 0.9), V3(x + sx * 0.18, y + h, z + sz * 0.18), 0.14, MNC.grey);
  for (let t = 0.12; t < 0.95; t += 0.17) { const w = lerp(0.9, 0.18, t), yy = y + h * t, c = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (let i = 0; i < 4; i++) { K.beam(V3(x + c[i][0], yy, z + c[i][1]), V3(x + c[(i + 1) % 4][0], yy, z + c[(i + 1) % 4][1]), 0.08, MNC.grey); K.beam(V3(x + c[i][0], yy, z + c[i][1]), V3(x + lerp(0.9, 0.18, t + 0.17) * Math.sign(c[(i + 1) % 4][0]), yy + h * 0.17, z + lerp(0.9, 0.18, t + 0.17) * Math.sign(c[(i + 1) % 4][1])), 0.06, MNC.shade); } }
  K.P.ball(0.3, MNC.red, x, y + h + 0.3, z);
  if (dish) { const g = new THREE.SphereGeometry(dish, 14, 5, 0, Math.PI * 2, 0, 1.05); g.rotateX(-2.3); K.P.add(g, MNC.white, x, y + h * 0.82, z + 0.9, 0, 0.9, 0); K.P.cyl(0.05, 0.05, dish * 0.9, MNC.dark, x + 0.7, y + h * 0.82 + 0.5, z + 1.3, 0.8, 0.9, 0); }
  K.circ(x, z, 1.2, y + h);
}
function moonTank(K, x, z, r) {
  const y = heightAt(x, z);
  K.P.add(new THREE.SphereGeometry(r, 14, 10), MNC.white, x, y + r + 0.9, z); K.P.cyl(r * 1.01, r * 1.01, r * 0.16, MNC.orange, x, y + r + 0.9, z, 0, 0, 0, 1, 14);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; K.beam(V3(x + Math.sin(a) * r * 0.7, y + r * 0.5 + 0.9, z + Math.cos(a) * r * 0.7), V3(x + Math.sin(a) * r * 0.95, y, z + Math.cos(a) * r * 0.95), 0.18, MNC.grey); }
  K.circ(x, z, r * 0.92, y + r * 2 + 0.9, r);
}
function moonCases(K, x, z, n, seedv) {   // stacks of supply cases: good cover
  let s = seedv; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 2.3, y = heightAt(px, z) - 0.1, c = [MNC.shade, MNC.orange, MNC.grey][Math.floor(r() * 3)]; K.box(px, y, z, 2, 1.25, 1.5, c); K.P.box(2.04, 0.12, 1.54, MNC.dark, px, y + 0.62, z); if (r() < 0.5) K.box(px, y + 1.25, z, 1.6, 1.0, 1.3, MNC.shade); }
}
// ---------- the bases and the rest of the map ----------
function buildMoonBase(team) {
  const B = BASES[team], s = teamSide(team), band = TEAM_COLOR[team];
  moonSite(K => {
    const hq = { x: B.x, z: B.z + s * 27, r: 10 }, m1 = { x: B.x - 26, z: B.z + s * 16, r: 6 }, m2 = { x: B.x + 26, z: B.z + s * 16, r: 6 };
    for (const d of [hq, m1, m2]) MOONC.sites.push(d);
    moonDome(K, hq.x, hq.z, hq.r, band, [0, -s]); moonDome(K, m1.x, m1.z, m1.r, band, [0, -s]); moonDome(K, m2.x, m2.z, m2.r, band, [0, -s]);
    moonTube(K, hq, m1); moonTube(K, hq, m2);
    for (const dx of [-24, -16, 16, 24]) moonCases(K, B.x + dx, B.z - s * 24, 1, 11 + dx);
    moonCases(K, B.x + 11, B.z + s * 10, 3, 5); moonCases(K, B.x - 11, B.z + s * 10, 2, 9);
    const fy = heightAt(B.x, B.z); K.P.cyl(0.1, 0.1, 9, MNC.grey, B.x, fy + 4.5, B.z); K.circ(B.x, B.z, 0.3, fy + 9);
    const mp = moonSpot(B.x - 44, B.z + s * 34, 3); if (mp) moonMast(K, mp.x, mp.z, 24, 2.2);
    const tp = moonSpot(B.x + 44, B.z + s * 30, 7); if (tp) { moonTank(K, tp.x - 3.2, tp.z, 2.6); moonTank(K, tp.x + 3.2, tp.z, 2.6); }
    const sp = moonSpot(B.x + Math.sign(B.x || 1) * -62, B.z + s * 8, 14); if (sp) { moonSolar(K, sp.x, sp.z - 4, 5, true); moonSolar(K, sp.x, sp.z + 4, 5, true); }
    const R = RUNWAYS[team]; if (R && !R.carrier) { const lz = R.z + Math.sign(R.z) * 28; moonPad(K, R.x - 40, lz, 11); moonPad(K, R.x + 40, lz, 11); moonLander(K, R.x - 40, lz, 0.5); MOONC.sites.push({ x: R.x - 40, z: lz, r: 6 }); }   // (beside the strip the starfighters take off from) }
  });
  // the flag: stiff, on a rod along its top edge, as there is no wind to fly it
  const fy = heightAt(B.x, B.z), fl = addMesh(new THREE.BoxGeometry(3.2, 2, 0.06), new THREE.MeshLambertMaterial({ color: band }), B.x + 1.7, fy + 7.9, B.z);
  fl.userData.static = false; baseFlags.push(fl);
}
function buildMoonExtras() {
  moonLook();
  player.stickies = Math.max(player.stickies || 0, 4);   // everyone starts with crater bombs here (X)
  // the main base, in the bowl in the middle: a big hub dome with three smaller ones round it, a tall mast, tanks and a pad
  moonSite(K => {
    const hub = moonSpot(-36, -44, 15); if (!hub) return; hub.r = 15; moonDome(K, hub.x, hub.z, 15, MNC.orange, [0, 1]);
    const want = [[-70, -20, 8], [-52, -84, 8], [6, -70, 9]], ds = [];
    for (const [x, z, r] of want) { const p = moonSpot(x, z, r); if (p) { p.r = r; ds.push(p); moonDome(K, p.x, p.z, r, r === 9 ? 0x58b06a : MNC.orange, null); moonTube(K, hub, p); } }
    const mp = moonSpot(44, -40, 3); if (mp) moonMast(K, mp.x, mp.z, 34, 3);
    const tp = moonSpot(-46, 36, 9); if (tp) { moonTank(K, tp.x - 4, tp.z - 2, 3.2); moonTank(K, tp.x + 4, tp.z - 2, 3.2); moonTank(K, tp.x, tp.z + 4.5, 3.2); }
    const pp = moonSpot(46, 34, 12); if (pp) { moonPad(K, pp.x, pp.z, 11); moonLander(K, pp.x, pp.z, 2.2); }
    // the rover garage: a tall open-ended hall, with cases stacked inside
    const gp = moonSpot(-6, 50, 13); if (gp) { const y = heightAt(gp.x, gp.z) - 0.3, H = 8.6; for (const sx of [-1, 1]) K.box(gp.x + sx * 8, y, gp.z, 0.9, H, 20, MNC.white); K.box(gp.x, y + H, gp.z, 17.8, 0.7, 20.6, MNC.shade); for (const sx of [-1, 1]) K.P.box(0.95, 0.9, 20.1, MNC.orange, gp.x + sx * 8, y + 5.2, gp.z); moonCases(K, gp.x - 3, gp.z - 4, 2, 21); moonCases(K, gp.x + 4, gp.z + 5, 2, 33); }
  });
  // the outposts at the other points
  const at = n => PD[n];
  moonSite(K => {   // A: the listening station, two big dishes on masts and a dome
    const A = at('A'), d = moonSpot(A.x - 30, A.z + 22, 7); if (d) moonDome(K, d.x, d.z, 7, MNC.orange, [1, 0]);
    for (const [ox, oz] of [[28, 24], [-26, -28]]) { const p = moonSpot(A.x + ox, A.z + oz, 3.5); if (p) moonMast(K, p.x, p.z, 16, 4.2); }
    moonCases(K, A.x + 9, A.z - 13, 3, 3);
  });
  moonSite(K => {   // B: the solar field
    const B = at('B'); for (const [ox, oz] of [[30, -26], [30, 26], [-34, 28]]) { const p = moonSpot(B.x + ox, B.z + oz, 15); if (p) for (const o of [-6, 0, 6]) moonSolar(K, p.x, p.z + o, 5, true); }
    moonCases(K, B.x - 10, B.z - 13, 3, 13);
  });
  moonSite(K => {   // D: the drilling rig, with heaps of dug rock beside it
    const D = at('D'), p = moonSpot(D.x - 30, D.z - 24, 8);
    if (p) { const y = heightAt(p.x, p.z) - 0.2; K.box(p.x, y, p.z, 9, 1.1, 9, MNC.shade); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.beam(V3(p.x + sx * 3.6, y + 1.1, p.z + sz * 3.6), V3(p.x + sx * 0.7, y + 27, p.z + sz * 0.7), 0.3, MNC.orange);
      for (let t = 0.1; t < 1; t += 0.15) { const w = lerp(3.6, 0.7, t), yy = y + 1.1 + 25.9 * t, c = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (let i = 0; i < 4; i++) K.beam(V3(p.x + c[i][0], yy, p.z + c[i][1]), V3(p.x + c[(i + 1) % 4][0], yy, p.z + c[(i + 1) % 4][1]), 0.14, MNC.grey); }
      K.P.cyl(0.35, 0.35, 26, MNC.dark, p.x, y + 14, p.z); K.P.box(2.2, 1.6, 2.2, MNC.grey, p.x, y + 27.6, p.z); K.P.ball(0.3, MNC.red, p.x, y + 28.8, p.z); K.circ(p.x, p.z, 1.0, y + 27); }
    for (const [ox, oz, r] of [[26, -26, 6], [34, 20, 5], [-28, 26, 7]]) { const q = moonSpot(D.x + ox, D.z + oz, r); if (q) { const y = heightAt(q.x, q.z); K.P.add(new THREE.ConeGeometry(r, r * 0.75, 9), MNC.rock2, q.x, y + r * 0.37 - 0.2, q.z); K.circ(q.x, q.z, r * 0.6, y + r * 0.6); } }
    moonCases(K, D.x + 10, D.z + 13, 3, 23);
  });
  moonSite(K => {   // E: the fuel depot
    const E = at('E'); for (const [ox, oz] of [[28, 22], [-30, -24], [30, -24]]) { const p = moonSpot(E.x + ox, E.z + oz, 8); if (p) { moonTank(K, p.x - 3.6, p.z, 3); moonTank(K, p.x + 3.6, p.z, 3); } }
    moonCases(K, E.x - 9, E.z + 13, 3, 43);
  });
  for (const n of ['F', 'G']) moonSite(K => {   // F and G: small outposts, a dome, a mast and a pad each
    const Q = at(n), sgn = Q.x < 0 ? 1 : -1, d = moonSpot(Q.x - sgn * 28, Q.z + 24, 7); if (d) moonDome(K, d.x, d.z, 7, MNC.orange, [sgn, 0]);
    const m = moonSpot(Q.x - sgn * 30, Q.z - 26, 3); if (m) moonMast(K, m.x, m.z, 20, 2.4);
    const p = moonSpot(Q.x + sgn * 34, Q.z - 6, 12); if (p) { moonPad(K, p.x, p.z, 10); if (n === 'G') moonLander(K, p.x, p.z, 1.1); }
    moonCases(K, Q.x + sgn * 9, Q.z + 13, 2, n === 'F' ? 53 : 63);
  });
  // the launch rail: cargo is shot into orbit along it. It climbs from a loading shed in the west to its muzzle high over the east
  moonSite(K => {
    const z0 = 128, x0 = -420, x1 = 420, yA = heightAt(x0, z0) + 6, yB = Math.max(heightAt(x1, z0), heightAt(0, z0)) + 44, yAt = x => lerp(yA, yB, (x - x0) / (x1 - x0));
    for (const o of [-1.3, 1.3]) K.beam(V3(x0, yA, z0 + o), V3(x1, yB, z0 + o), 0.5, MNC.shade);
    K.beam(V3(x0, yA - 0.9, z0), V3(x1, yB - 0.9, z0), 0.7, MNC.grey);
    for (let x = x0 + 9; x < x1; x += 13.2) { const y = yAt(x); for (const o of [-2.1, 2.1]) K.P.box(0.35, 4.2, 0.35, MNC.copper, x, y + 0.2, z0 + o); K.P.box(0.35, 0.35, 4.55, MNC.copper, x, y + 2.3, z0); K.P.box(0.35, 0.35, 4.55, MNC.copper, x, y - 1.9, z0); }
    for (let x = x0 + 30; x <= x1; x += 30) { const g = heightAt(x, z0), y = yAt(x); if (!moonFree(x, z0, 2.2)) continue; MOONC.sites.push({ x, z: z0, r: 2.2 }); K.beam(V3(x, g - 0.3, z0 - 2.4), V3(x, y - 1.2, z0 - 0.5), 0.45, MNC.grey); K.beam(V3(x, g - 0.3, z0 + 2.4), V3(x, y - 1.2, z0 + 0.5), 0.45, MNC.grey); K.P.box(1.2, 0.6, 6.4, MNC.dark, x, g, z0); K.circ(x, z0 - 2.2, 0.6, g + 5); K.circ(x, z0 + 2.2, 0.6, g + 5); }
    const sx = x0 + 60, sy = yAt(sx) + 0.5; K.P.cyl(1.0, 1.0, 5, MNC.orange, sx, sy + 0.6, z0, 0, 0, Math.PI / 2 - 0.066, 1, 10); K.P.cyl(0.1, 1.0, 1.6, MNC.white, sx + 3.2, sy + 0.82, z0, 0, 0, -Math.PI / 2 - 0.066, 1, 10);   // a cargo pod on its way up
    const sh = moonSpot(x0 - 10, z0, 11); if (sh) { const y = heightAt(sh.x, sh.z) - 0.3; K.box(sh.x, y, sh.z, 16, 9.5, 12, MNC.white); K.P.box(16.1, 1.0, 12.1, MNC.orange, sh.x, y + 7, sh.z); K.box(sh.x - 4, y + 9.5, sh.z, 5, 2.4, 6, MNC.shade); }
  });
  buildMoonMining();
  buildMoonVisitors(); buildMoonVents();
  // boulders scattered over the plains: the bigger ones are cover
  let seed = 4711; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let q = 0; q < 4; q++) moonSite(K => {
    const qx = q % 2 ? 1 : -1, qz = q < 2 ? 1 : -1;
    for (let i = 0; i < 110; i++) {
      const x = qx * rnd() * RIM, z = qz * rnd() * RIM, r = 0.5 + rnd() * rnd() * 2.6; if (!moonFree(x, z, r + 1)) continue;
      const y = heightAt(x, z), g = new THREE.DodecahedronGeometry(r, 0); K.P.add(g, rnd() < 0.5 ? MNC.rock : MNC.rock2, x, y + r * 0.45, z, rnd() * 3, rnd() * 3, 0, 1, 0.7 + rnd() * 0.3, 0.75 + rnd() * 0.5);
      if (r > 1.1) { K.circ(x, z, r * 0.85, y + r * 1.1); MOONC.sites.push({ x, z, r }); }
    }
  });
}
// rovers and armour at each base (no aircraft: there is no air to fly in)
function buildMoonVehicles() {
  buildMoonDozers();
  for (const t of TEAMS) {
    const B = BASES[t], s = teamSide(t), yaw = s > 0 ? 0 : Math.PI;
    makeGV('buggy', t, B.x - 21, B.z - s * 38, yaw); makeGV('apc', t, B.x - 8, B.z - s * 38, yaw);
    makeGV('tank', t, B.x + 8, B.z - s * 38, yaw); makeGV('buggy', t, B.x + 21, B.z - s * 38, yaw);
    makeGV('spacebike', t, B.x - 30, B.z - s * 32, yaw); makeGV('spacebike', t, B.x + 30, B.z - s * 32, yaw);   // the Moon's bikes float: no wheels (jet sleds only come from the cheat menu)
    for (const dx of [-42, -48, 42, 48]) makeGV('spacebike', t, B.x + dx, B.z - s * 22, yaw);   // space bikes with laser cannons
  }
}
// ---------- lasers and suit sleeves ----------
// Every bullet gun becomes a laser here: same slots and strength, new name, a beam in the team's colour and a laser sound.
const MOON_BUGGY_LIFT = 0.42;
if (typeof VTYPES !== 'undefined') VTYPES.dozer = {   // the mining dozers: slow, heavy, they scrape the strip mines all day (anyone can climb in and drive one)
  name: 'Mining dozer', hp: 900, maxSpeed: 9, accel: 5, turn: 0.8, radius: 2.9, len: 6.4, wid: 3.8, bulletMult: 0.25, expMult: 0.8, camDist: 12, work: true,
  seats: [{ p: [0, 2.75, 0.55], role: 'drive', pose: 'sit', exposed: false }],
};   // how far the moon buggy's body sits up on its big tyres
if (MOON && typeof WEAPONS !== 'undefined') {
  const NAMES = { pistol: 'Laser Pistol', rifle: 'Pulse Rifle', smg: 'Pulse SMG', shotgun: 'Scatter Laser', sniper: 'Beam Rifle', minigun: 'Plasma Repeater', m16: 'Burst Laser', fifty: 'Heavy Beam Rifle' };
  for (const w of WEAPONS) if (w.type === 'hit' && NAMES[w.id]) { w.name = NAMES[w.id]; w.laser = true; }
  const swap = (id, build) => { const w = WEAPONS.find(w => w.id === id); if (!w || !w.model || typeof BUILD === 'undefined' || !BUILD[build]) return; const m = vmMerge(BUILD[build]()); m.g.visible = false; vmHolder.add(m.g); w.model.g.visible = false; w.model = m; };
  swap('pistol', 'blaster'); swap('rifle', 'laser');   // the two you start with look the part in your hands
  if (typeof VM !== 'undefined') { VM.sleeve.color.setHex(0xe6e9ee); VM.glove.color.setHex(0x70777f); }   // your own arms are in a suit too
  // moon buggies sit up on big balloon tyres: the seats and the gun go up with the body
  if (VTYPES.buggy) { for (const S of VTYPES.buggy.seats) S.p = [S.p[0], S.p[1] + MOON_BUGGY_LIFT, S.p[2]]; VTYPES.buggy.camDist = 9; }
  for (const [k, n] of [['buggy', 'Moon buggy'], ['apc', 'Armoured rover'], ['bike', 'Moon bike'], ['hoverboard', 'Jet sled'], ['tank', 'Laser tank'], ['spacebike', 'Space bike']]) if (typeof VTYPES !== 'undefined' && VTYPES[k]) VTYPES[k].name = n;
}
// ===================== more for the Moon: space bikes, starfighters, gas vents, and old visitors =====================
// ---- the space bike: a hover bike with a laser cannon on the front (flies like the skateboard: Space up, Shift down) ----
if (typeof VTYPES !== 'undefined') VTYPES.spacebike = {
  name: 'Space bike', hp: 260, maxSpeed: 62, accel: 40, turn: 3.2, radius: 1.0, len: 2.6, wid: 0.9, bulletMult: 1, expMult: 1, camDist: 7, heli: true, agile: true,
  seats: [{ p: [0, 1.02, 0.15], role: 'drive', pose: 'bike', exposed: true }],
};
if (typeof makeVehicleModel === 'function') {
  const makeVehicleModelPreMoon = makeVehicleModel;
  makeVehicleModel = function (type, team) {
    if (type === 'buggy' && MOON) {   // big fat tyres, the body lifted up between them
      const o = makeVehicleModelPreMoon(type, team), L = MOON_BUGGY_LIFT, K = 1.85;
      o.body.position.y = 0; o.g.children.forEach(c => { if (c !== o.body) c.position.y += L; });
      for (const c of o.body.children) if (o.wheels.indexOf(c) < 0) c.position.y += L;
      for (const w of o.wheels) { const r = w.position.y; w.scale.setScalar(K); w.position.y = r * K; w.position.x += Math.sign(w.position.x) * 0.38; }
      if (o.mgBase) o.mgBase += L;
      return o;
    }
    if (type === 'dozer') return moonDozerModel(team);
    if (type !== 'spacebike') return makeVehicleModelPreMoon(type, team);
    const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    // shaped like a sport motorbike with no wheels, floating: a tank, a seat, an engine, exhausts that end in blue thrusters, and the laser cannon under the headlight
    const geo = vcached('spacebike4' + team, () => {
      const p = new Part(), W = 0xe6e9ee, D = 0x26292e, S = 0x8d949e, C = 0x4a4e55, T = P.team;
      // no wheels at all: it just floats, with a belly pan under the engine and hover emitters that glow underneath
      p.box(0.32, 0.06, 1.2, D, 0, 0.42, 0.1); p.box(0.2, 0.08, 0.3, D, 0, 0.7, -0.85);
      p.box(0.36, 0.38, 0.6, C, 0, 0.6, -0.1); for (let k = 0; k < 4; k++) p.box(0.42, 0.025, 0.5, S, 0, 0.47 + k * 0.08, -0.1);   // the engine, with cooling fins
      p.add(new THREE.SphereGeometry(0.3, 12, 8), T, 0, 0.98, -0.32, 0, 0, 0, 0.85, 0.62, 1.35);   // the fuel tank in the team colour
      p.box(0.3, 0.1, 0.62, D, 0, 1.0, 0.2, -0.06, 0, 0); p.box(0.28, 0.16, 0.4, T, 0, 1.03, 0.62, -0.2, 0, 0); p.box(0.14, 0.05, 0.03, 0xff3a2a, 0, 1.08, 0.83, -0.2);   // seat, tail and its red light
      p.add(new THREE.ConeGeometry(0.3, 0.55, 12), W, 0, 1.0, -0.86, -Math.PI / 2 - 0.25, 0, 0, 1.1, 1, 0.75); p.cyl(0.1, 0.1, 0.05, 0xfff2b0, 0, 1.0, -1.14, Math.PI / 2 - 0.25, 0, 0, 1, 12);   // the front fairing and the headlight
      p.box(0.34, 0.2, 0.03, 0x58e0ff, 0, 1.24, -0.74, -0.6);   // the windscreen
      p.box(0.78, 0.04, 0.05, D, 0, 1.18, -0.6); for (const sx of [-1, 1]) p.box(0.05, 0.06, 0.12, 0x111214, sx * 0.39, 1.18, -0.6);   // handlebars and grips
      for (const sx of [-1, 1]) { p.cyl(0.05, 0.06, 1.0, S, sx * 0.22, 0.42, 0.45, Math.PI / 2 - 0.1, 0, 0, 1, 8); p.cyl(0.08, 0.08, 0.2, D, sx * 0.22, 0.47, 0.98, Math.PI / 2, 0, 0, 1, 10); }   // the exhausts, ending in thrusters
      p.box(0.16, 0.14, 0.3, D, 0, 0.8, -1.0); p.cyl(0.055, 0.055, 0.45, D, 0, 0.8, -1.32, Math.PI / 2, 0, 0, 1, 8); for (const o of [0, 0.14]) p.cyl(0.08, 0.08, 0.04, 0x7af0ff, 0, 0.8, -1.3 - o, Math.PI / 2, 0, 0, 1, 10);   // the laser cannon, slung under the headlight
      for (const sx of [-1, 1]) p.box(0.04, 0.26, 0.5, T, sx * 0.2, 0.75, -0.55);   // side fairings
      return p;
    });
    const m = new THREE.Mesh(geo, VEH_MAT); m.castShadow = true; body.add(m);
    const gl = new Part(); for (const [z, y, w, l] of [[-0.85, 0.655, 0.16, 0.24], [-0.25, 0.385, 0.26, 0.5], [0.45, 0.385, 0.26, 0.5]]) gl.box(w, 0.02, l, 0x58c8ff, 0, y, z);   for (const sx of [-1, 1]) gl.cyl(0.06, 0.06, 0.02, 0x8fd0ff, sx * 0.22, 0.47, 1.09, Math.PI / 2, 0, 0, 1, 10);   // the hover emitters glowing underneath, and the thruster glows
    body.add(new THREE.Mesh(gl.build(), typeof VEH_GLOW !== 'undefined' ? VEH_GLOW : new THREE.MeshBasicMaterial({ vertexColors: true })));
    const out = { g, body, wheels: [], rotor: new THREE.Object3D(), tail: new THREE.Object3D(), pods: [new THREE.Object3D(), new THREE.Object3D()] };
    body.add(out.rotor, out.tail, ...out.pods); out.pods[0].position.set(-0.3, 0.75, -1.2); out.pods[1].position.set(0.3, 0.75, -1.2);
    g.traverse(o => { if (o.isMesh) o.userData.isVehiclePart = true; }); scene.add(g);
    return out;
  };
}
// ---- the Talon starfighter: a small fighter for space (an original design): an arrowhead body, two short wings swept
// forward with an engine pod and a laser cannon at each tip, a fin underneath, and blue thrusters ----
function starfighterModel(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), W = 0xdfe3e8, D = 0x2a2d32, S = 0x8d949e;
  const geo = vcached('talon' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.02, -5.4], [0.3, -4.8], [0.55, -3.6], [0.72, -2.0], [0.8, 0.0], [0.78, 2.4], [0.62, 3.6]], 1.25, 0.7, W, 6);
    p.ball(1, 0x1b3f5a, 0, 0.42, -2.0, 0.48, 0.34, 1.2); p.box(0.04, 0.04, 1.6, D, 0, 0.78, -2.0);
    K.flat(K.sym([[0.6, 1.4], [2.2, 0.0], [3.6, -1.2], [3.9, -0.6], [2.6, 1.6], [0.6, 2.6]]), -0.05, 0.12, W);   // forward-swept wings
    for (const sd of [-1, 1]) {
      p.cyl(0.34, 0.4, 2.8, S, 3.75 * sd, -0.05, -0.6, Math.PI / 2, 0, 0, 1, 12); p.cyl(0.28, 0.28, 0.06, 0x111214, 3.75 * sd, -0.05, 0.82, Math.PI / 2, 0, 0, 1, 12);   // wingtip engines
      p.cyl(0.06, 0.06, 1.6, D, 3.75 * sd, 0.32, -2.6, Math.PI / 2, 0, 0, 1, 8); for (const o of [0, 0.25]) p.cyl(0.09, 0.09, 0.05, 0x7af0ff, 3.75 * sd, 0.32, -3.2 - o, Math.PI / 2, 0, 0, 1, 10);   // laser cannons on top of them
      p.box(1.6, 0.03, 0.3, P.team, 2.4 * sd, 0.02, 0.6);
      p.box(0.5, 0.36, 0.06, D, 0.62 * sd, 0.1, -3.0);
    }
    K.fin([[1.6, -0.2], [3.3, -0.2], [3.6, -1.5], [2.6, -1.5]], 0, 0.1, P.team);
    p.cyl(0.42, 0.5, 0.6, D, 0, 0, 3.7, Math.PI / 2, 0, 0, 1.4, 12);
    p.box(0.2, 0.03, 2.4, P.team, 0, 0.58, 0.4);
    return p;
  });
  const m = p2Finish(g, geo, p2Gear(-3.4, 2.0, 0.9, 0x9a9ea2, S), null);
  // the thrusters: always faintly lit, a long blue flame on boost
  const ab = new THREE.Group(); ab.visible = false; g.add(ab);
  const bm = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), cm = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, y, z, k] of [[-3.75, -0.05, 0.9, 1], [3.75, -0.05, 0.9, 1], [0, 0, 4.0, 1.3]]) { const o = new THREE.Mesh(new THREE.ConeGeometry(0.3 * k, 3 * k, 10), bm); o.rotation.x = Math.PI / 2; o.position.set(x, y, z + 1.5 * k); ab.add(o); const i = new THREE.Mesh(new THREE.ConeGeometry(0.16 * k, 1.4 * k, 8), cm); i.rotation.x = Math.PI / 2; i.position.set(x, y, z + 0.7 * k); ab.add(i); }
  g.userData.ab = ab;
  return m;
}
if (typeof PLANE_KINDS !== 'undefined') {
  PLANE_KINDS.starfighter = { name: 'Talon starfighter', spd: 2.1, hp: 420, bombs: 2, regen: 12, model: team => starfighterModel(team) };
  const isFighterJetM = isFighterJet; isFighterJet = function (k) { return isFighterJetM(k) || k === 'starfighter'; };
}
// ---- the old visitors: where Apollo 12 landed in the Ocean of Storms in November 1969 (the lander's base, the flag,
// the experiments they left, and the Surveyor 3 probe they walked over to), and a Soviet lander that never went home ----
const MOON_SITES = [];
function buildMoonVisitors() {
  const gold = 0xc9a03a, foil = 0xb08a2e, black = 0x1d1e20, white = 0xe8eaee, grey = 0x8f959e;
  // the Apollo 12 descent stage
  moonSite(K => {
    const p = moonSpot(150, -230, 9); if (!p) return; const x = p.x, z = p.z, y = heightAt(x, z), P = K.P;
    P.cyl(2.1, 2.1, 1.6, gold, x, y + 1.9, z, 0, Math.PI / 8, 0, 1, 8); P.box(4.2, 0.2, 4.2, black, x, y + 2.75, z);   // the gold-foiled octagon, its dark top deck
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.sin(a), s = Math.cos(a); K.beam(V3(x + c * 1.8, y + 2.4, z + s * 1.8), V3(x + c * 3.6, y + 0.2, z + s * 3.6), 0.14, grey); K.beam(V3(x + c * 1.8, y + 1.3, z + s * 1.8), V3(x + c * 3.6, y + 0.2, z + s * 3.6), 0.08, grey); P.cyl(0.5, 0.5, 0.1, foil, x + c * 3.6, y + 0.08, z + s * 3.6, 0, 0, 0, 1, 12); }
    for (let k = 0; k < 7; k++) P.box(0.7, 0.04, 0.06, grey, x, y + 0.6 + k * 0.28, z - 2.95); for (const o of [-0.38, 0.38]) P.box(0.05, 2.2, 0.05, grey, x + o, y + 1.4, z - 2.95);   // the ladder down the front leg
    P.box(0.5, 0.35, 0.03, 0xdcdcd0, x, y + 1.2, z - 2.15);   // the plaque on the leg
    P.cyl(0.6, 0.9, 0.5, black, x, y + 0.95, z);
    K.circ(x, z, 2.3, y + 2.85, 2.1);
    // the flag (stiffened with a bar along its top, as there is no air to fly it), and the experiments they set up
    const fx = x + 7, fz = z + 3, fy = heightAt(fx, fz); P.cyl(0.04, 0.04, 2.6, white, fx, fy + 1.3, fz); P.box(1.4, 0.03, 0.03, white, fx + 0.7, fy + 2.55, fz);
    const tex = canvasTex(128, 64, gg => { for (let i = 0; i < 13; i++) { gg.fillStyle = i % 2 ? '#ffffff' : '#c8202a'; gg.fillRect(0, i * 64 / 13, 128, 64 / 13 + 1); } gg.fillStyle = '#1e3a8a'; gg.fillRect(0, 0, 56, 35); gg.fillStyle = '#fff'; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) gg.fillRect(4 + c * 9 + (r % 2) * 4, 4 + r * 6.5, 2, 2); });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); fl.position.set(fx + 0.7, fy + 2.1, fz); fl.rotation.y = -0.4; fl.userData.kept = true; scene.add(fl);
    const ex = x - 9, ez = z + 6, ey = heightAt(ex, ez);
    P.box(1.2, 0.5, 0.8, gold, ex, ey + 0.25, ez); P.box(1.4, 0.04, 1.0, white, ex, ey + 0.8, ez); P.cyl(0.03, 0.03, 0.6, grey, ex, ey + 0.55, ez);   // the experiment station
    P.cyl(0.15, 0.25, 0.5, grey, ex + 3, heightAt(ex + 3, ez - 2) + 0.25, ez - 2); P.box(0.8, 0.02, 0.8, foil, ex + 3, heightAt(ex + 3, ez - 2) + 0.55, ez - 2);   // the seismometer
    P.box(0.6, 0.6, 0.6, white, ex - 2.5, heightAt(ex - 2.5, ez + 1) + 0.3, ez + 1);
    for (let k = 0; k < 14; k++) { const t = k / 13, px = lerp(x - 2, ex, t) + Math.sin(k * 1.7) * 0.6, pz = lerp(z - 3, ez, t); P.box(0.3, 0.02, 0.14, 0x5a5a5e, px, heightAt(px, pz) + 0.02, pz, 0, 0.3, 0); }   // a trail of boot prints
    MOON_SITES.push({ x, z, r: 16, msg: 'Apollo 12 landed here in the Ocean of Storms, November 1969. Its lower half stays behind' });
    // the Surveyor 3 probe a little way off: a three-legged robot that landed two years before them
    const sp = moonSpot(x + 34, z - 18, 3); if (sp) { const sy = heightAt(sp.x, sp.z); P.cyl(0.25, 0.5, 1.1, grey, sp.x, sy + 1.3, sp.z, 0, 0, 0, 1, 3); P.box(1.0, 0.04, 0.7, 0x1c2f5c, sp.x + 0.4, sy + 2.1, sp.z, 0.4); P.cyl(0.04, 0.04, 1.6, grey, sp.x, sy + 2.1, sp.z);
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; K.beam(V3(sp.x, sy + 1.0, sp.z), V3(sp.x + Math.sin(a) * 1.6, sy + 0.1, sp.z + Math.cos(a) * 1.6), 0.08, grey); P.cyl(0.25, 0.25, 0.06, grey, sp.x + Math.sin(a) * 1.6, sy + 0.05, sp.z + Math.cos(a) * 1.6, 0, 0, 0, 1, 10); }
      MOON_SITES.push({ x: sp.x, z: sp.z, r: 7, msg: 'Surveyor 3: a robot probe that landed in 1967. The Apollo 12 crew walked over and brought its camera home' }); }
  });
  // the lost cosmonaut: a crashed Soviet lander on its side, and beside it a skeleton in a red-striped suit
  moonSite(K => {
    const p = moonSpot(-120, -330, 8); if (!p) return; const x = p.x, z = p.z, y = heightAt(x, z), P = K.P, rs = 0xc8302a, suit = 0xd8d4c8;
    const lx = x + 3, lz = z - 2, ly = heightAt(lx, lz);
    P.cyl(1.4, 1.4, 2.4, grey, lx, ly + 1.3, lz, 0, 0, 1.25, 1, 10); P.ball(1.2, 0x9aa0a8, lx - 1.6, ly + 1.0, lz, 1, 1, 1); P.box(1.6, 0.05, 1.0, 0x2a3a5a, lx + 1.0, ly + 0.4, lz + 1.5, 0.6, 0.3, 0.2);   // the lander tipped over, a solar panel snapped off
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.sin(a), s = Math.cos(a); K.beam(V3(lx + 0.6, ly + 1.2 + c * 0.6, lz + s * 0.9), V3(lx + 2.4, ly + 0.3 + c, lz + s * 2.2), 0.08, grey); }
    K.circ(lx, lz, 1.6, ly + 2.6);
    // the cosmonaut, lying on his back in the dust, facing the sky: the suit, the helmet with its visor broken, the skull inside
    const cx = x - 2, cz = z + 1.5, cy = heightAt(cx, cz) + 0.18;
    P.box(0.55, 0.28, 0.8, suit, cx, cy, cz); P.box(0.57, 0.05, 0.4, rs, cx, cy + 0.14, cz - 0.1);   // the chest, with a red band
    P.box(0.42, 0.26, 0.4, suit, cx, cy, cz + 0.55); for (const s of [-1, 1]) { P.box(0.16, 0.16, 0.85, suit, cx + s * 0.14, cy - 0.02, cz + 1.15); P.box(0.18, 0.2, 0.22, 0x6a6e74, cx + s * 0.14, cy + 0.04, cz + 1.62); }   // the legs and boots
    P.box(0.16, 0.16, 0.7, suit, cx - 0.42, cy - 0.02, cz - 0.05, 0, 0.5, 0); P.box(0.16, 0.16, 0.7, suit, cx + 0.45, cy - 0.02, cz + 0.2, 0, -0.9, 0);   // the arms flung out
    P.box(0.5, 0.36, 0.2, 0x8a8e94, cx, cy - 0.06, cz + 0.12);   // the life-support pack under him
    P.add(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 1.0, Math.PI - 1.0), suit, cx, cy + 0.08, cz - 0.62); P.cyl(0.236, 0.236, 0.03, 0x8a8e94, cx, cy + 0.235, cz - 0.62, 0, 0, 0, 1, 14);   // the helmet, its visor gone: open to the sky
    P.add(new THREE.SphereGeometry(0.19, 12, 9), 0xeae4d2, cx, cy + 0.12, cz - 0.6, 0, 0, 0, 0.9, 1, 1.12); P.box(0.15, 0.06, 0.1, 0xeae4d2, cx, cy + 0.06, cz - 0.42);   // the skull inside, and its jaw
    for (const s of [-1, 1]) P.ball(0.058, 0x101010, cx + s * 0.085, cy + 0.282, cz - 0.67, 1, 0.45, 1.15); P.box(0.035, 0.02, 0.05, 0x161616, cx, cy + 0.3, cz - 0.56); for (let k = -2; k <= 2; k++) P.box(0.018, 0.02, 0.03, k % 2 ? 0xf4f0e2 : 0x2a2a2a, cx + k * 0.022, cy + 0.27, cz - 0.47);   // eye sockets, nose, teeth
    const tex = canvasTex(64, 32, gg => { gg.fillStyle = '#d8d4c8'; gg.fillRect(0, 0, 64, 32); gg.fillStyle = '#c8302a'; gg.font = 'bold 22px Arial'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('CCCP', 32, 17); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshLambertMaterial({ map: tex })); lab.rotation.x = -Math.PI / 2; lab.position.set(cx, cy + 0.155, cz + 0.2); lab.userData.kept = true; scene.add(lab);   // the letters on his chest
    MOON_SITES.push({ x: cx, z: cz, r: 8, msg: 'A Soviet lander that crashed long ago, and its cosmonaut, who never went home' });
  });
}
// ---- the gas vents: holes in the ground that blast hot gas into the sky every so often; stand on one and it throws you up ----
const MOON_VENTS = [];
function buildMoonVents() {
  let seed = 314; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  moonSite(K => {
    for (const [x0, z0] of [[-320, 120], [330, -100], [-60, 250], [80, -300], [-380, -250], [260, 310], [-200, 380], [400, 180]]) {
      const p = moonSpot(x0, z0, 4); if (!p) continue; const y = heightAt(p.x, p.z);
      K.P.cyl(2.4, 3.2, 0.6, 0x5a5a5e, p.x, y + 0.1, p.z, 0, 0, 0, 1, 14); K.P.cyl(1.3, 1.3, 0.62, 0x18181a, p.x, y + 0.12, p.z, 0, 0, 0, 1, 14);   // a scorched rim round a dark hole
      for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, r = 2.8 + rnd() * 2; K.P.box(0.5 + rnd(), 0.3 + rnd() * 0.4, 0.5 + rnd(), 0x8a6a3a, p.x + Math.cos(a) * r, y + 0.15, p.z + Math.sin(a) * r, 0, rnd() * 3, 0); }   // crusts of yellow-brown deposits
      MOON_VENTS.push({ x: p.x, z: p.z, y, period: 9 + rnd() * 8, phase: rnd() * 20, t: 0, on: false });
    }
  });
}
function updateMoon(dt) {
  updateMoonRes(dt);
  updateMoonMining(dt);
  const t = simTime;
  for (const v of MOON_VENTS) {
    const c = ((t + v.phase) % v.period), on = c < 2.6, warn = c > v.period - 1.2;
    const near = camera.position.distanceToSquared(new THREE.Vector3(v.x, v.y, v.z)) < 400 * 400;
    if (warn && near && Math.random() < dt * 20) emit(poolSmoke, v.x + rand(-0.8, 0.8), v.y + 0.4, v.z + rand(-0.8, 0.8), { vy: 2, life: 0.8, s0: 0.4, s1: 1.2, color: 0xb8b0a0, a: 0.6 });   // a hiss of gas before it goes
    if (on && near) {
      for (let k = 0; k < 3; k++) emit(poolSmoke, v.x + rand(-0.6, 0.6), v.y + 0.5, v.z + rand(-0.6, 0.6), { vx: rand(-1.2, 1.2), vy: rand(22, 30), vz: rand(-1.2, 1.2), life: rand(1.3, 1.8), s0: 0.9, s1: 4.2, color: 0xe8e2d6, a: 0.75 });
      if (Math.random() < dt * 30) emit(poolGlow, v.x, v.y + 0.6, v.z, { vy: rand(14, 20), life: 0.5, s0: 0.9, s1: 0.2, color: 0xffc070, c1: 0xff6020 });
      if (!v.on && typeof playAt === 'function') playAt('rocket', new THREE.Vector3(v.x, v.y, v.z), 1.2);
    }
    v.on = on;
    if (!on) continue;
    // whoever stands on it is thrown up into the sky (the low gravity brings them down gently)
    if (player.alive && !player.vehicle && Math.hypot(player.pos.x - v.x, player.pos.z - v.z) < 2.6 && player.pos.y < v.y + 4) { player.velY = Math.max(player.velY, 17); player.onGround = false; player.pos.y += 0.2; if (!v.told) { v.told = true; showMessage('WHOOSH! The gas vent threw you into the sky', 2.5); } }
    for (const gv of gvehicles) if (gv.alive && !gv.T.heli && !gv.T.boat && Math.hypot(gv.pos.x - v.x, gv.pos.z - v.z) < 3.4 && gv.pos.y < v.y + 3) { gv.vy = Math.max(gv.vy || 0, 13); gv.pos.y += 0.2; gv.airborne = true; }
  }
  // the space bikes bob as they hover and lean into turns
  for (const b of gvehicles) if (b.type === 'spacebike' && b.alive && b.model.body) {
    b.model.body.position.y = 0.1 + Math.sin(t * 2.6 + b.idx) * 0.07;
    const yr = dt > 0 ? wrapAngle(b.yaw - (b._ly === undefined ? b.yaw : b._ly)) / dt : 0; b._ly = b.yaw; b.lean = lerp(b.lean || 0, clamp(yr * 0.35, -0.6, 0.6), Math.min(1, dt * 4)); b.model.body.rotation.z = b.lean;
  }
  // a note when you reach one of the old visitors
  if (player.alive) for (const s of MOON_SITES) { if (!s.told && Math.hypot(player.pos.x - s.x, player.pos.z - s.z) < s.r) { s.told = true; showMessage(s.msg, 6); } }
}
// ---- how a starfighter flies on the Moon: it floats. No wings needed, no stalling, no runway: Shift lifts it straight
// off and speeds it up, C slows it right down to a stop in mid air, the mouse (or W/S A/D) points it, Q/E slide it
// sideways, and it drifts on a little after you turn, like a ship in space. Set it down gently anywhere to land.
const _sfE = new THREE.Euler(), _sfR = new THREE.Vector3(), _sfT = new THREE.Vector3();
function starfighterFly(pl, dt) {
  const up = keys.ShiftLeft || keys.ShiftRight || keys.ArrowUp, down = keys.KeyC || keys.ArrowDown;
  const pitchIn = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), turnIn = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), side = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0);
  pl.throttle = clamp(pl.throttle + ((up ? 1 : 0) - (down ? 1 : 0)) * dt * 0.8, 0, 1);
  if (!pl.sv) pl.sv = new THREE.Vector3();
  const gh = planeGroundH(pl.pos.x, pl.pos.z) + 1.6;
  if (pl.onGround) {   // sitting on the ground: turn on the spot, and Shift (or pulling up) lifts it straight off
    if (pl.groundYaw === undefined) { _sfE.setFromQuaternion(pl.quat, 'YXZ'); pl.groundYaw = _sfE.y; }
    pl.groundYaw -= turnIn * 1.2 * dt; pl.aimYaw = pl.groundYaw;
    pl.quat.setFromEuler(new THREE.Euler(0, pl.groundYaw, 0, 'YXZ'));
    pl.sv.set(0, 0, 0); pl.speed = 0; pl.pos.y = gh;
    if (up || pitchIn > 0 || (mouseFly() && (pl.aimPitch || 0) > 0.12)) { pl.onGround = false; pl.liftT = 1.4; pl.sv.y = 5; pl.aimPitch = Math.max(0, Math.min(pl.aimPitch || 0, 0.3)); pl.pos.y += 0.3; }
    return true;
  }
  if (pl.aimYaw === undefined) { _sfE.setFromQuaternion(pl.quat, 'YXZ'); pl.aimYaw = _sfE.y; pl.aimPitch = _sfE.x; }
  pl.aimYaw -= turnIn * 1.5 * dt; pl.aimPitch = clamp((pl.aimPitch || 0) + pitchIn * 1.1 * dt, -1.35, 1.35);
  _sfE.setFromQuaternion(pl.quat, 'YXZ');
  const k = Math.min(1, dt * 3.5), dy = wrapAngle(pl.aimYaw - _sfE.y) * k, yaw = _sfE.y + dy, pitch = _sfE.x + (pl.aimPitch - _sfE.x) * k;
  pl.bank = lerp(pl.bank || 0, clamp(-dy / Math.max(dt, 1e-3) * 0.3 - side * 0.35, -0.8, 0.8), Math.min(1, dt * 4));
  pl.quat.setFromEuler(new THREE.Euler(pitch, yaw, pl.bank, 'YXZ'));
  const f = planeFwd(pl); _sfR.set(Math.cos(yaw), 0, -Math.sin(yaw));
  const max = 78 * (pl.spdMul || 1);
  _sfT.copy(f).multiplyScalar(pl.throttle * max).addScaledVector(_sfR, side * 16);
  if (pl.liftT > 0) { pl.liftT -= dt; _sfT.y += 7; }
  if (down && pl.throttle < 0.02) _sfT.y -= clamp((pl.pos.y - gh) * 0.3, 6, 22);   // stopped and still holding C: it sinks straight down to land
  pl.sv.lerp(_sfT, Math.min(1, dt * 0.9));   // it drifts: the push changes your speed, it doesn't snap it
  pl.pos.addScaledVector(pl.sv, dt);
  pl.speed = pl.sv.length();
  // the ground: touch down gently and you land; slam into it and you don't
  if (pl.pos.y < gh) {
    if (pl.sv.y < -24 || pl.speed > 55) { destroyPlane(pl, pl.lastAttacker); return false; }
    pl.pos.y = gh; pl.sv.y = Math.max(0, pl.sv.y);
    if (pl.speed < 9 && pl.throttle < 0.2) { pl.onGround = true; pl.groundYaw = yaw; pl.throttle = 0; pl.aimPitch = 0; }
  }
  for (const o of nearbyColliders(pl.pos.x, pl.pos.z)) {
    if (o.kind === 'box') {
      if (!(pl.pos.x > o.minX - 1 && pl.pos.x < o.maxX + 1 && pl.pos.z > o.minZ - 1 && pl.pos.z < o.maxZ + 1 && pl.pos.y - 1.5 < o.maxY && (o.minY === undefined || pl.pos.y + 1.5 > o.minY))) continue;
      if (pl.speed > 40) { destroyPlane(pl, pl.lastAttacker); return false; }
      if (pl.pos.y - 1.5 > o.maxY - 1.2) { pl.pos.y = o.maxY + 1.6; pl.sv.y = Math.max(0, pl.sv.y); }   // on top of it: rest there
      else { pl.pos.addScaledVector(pl.sv, -dt * 1.5); pl.sv.multiplyScalar(-0.3); }   // bump off the side
    } else if (Math.hypot(pl.pos.x - o.x, pl.pos.z - o.z) < o.r + 1.5 && pl.pos.y - 1 < o.top) { if (pl.speed > 40) { destroyPlane(pl, pl.lastAttacker); return false; } pl.pos.addScaledVector(pl.sv, -dt * 1.5); pl.sv.multiplyScalar(-0.3); }
  }
  if (pl.pos.y > 260) { pl.pos.y = 260; pl.sv.y = Math.min(0, pl.sv.y); }
  if (airOutside(pl.pos.x, pl.pos.z)) { pl.aimYaw = Math.atan2(pl.pos.x, pl.pos.z); showMessage('Return to the battlefield!', 0.5); }
  return true;
}
// ===================== crater bombs and the crystals they dig up =====================
// On the Moon, X throws a crater bomb instead of a sticky bomb. It blasts a deep crater, and the bottom of every crater
// is full of crystals: blue helium-3 (+$120 and a little health) and now and then a gold moonstone (+$400 and another
// crater bomb). Walk over them to pick them up. Every computer sees the bomb land, so every computer digs the same
// crater and the same crystals (their places come from where it landed), and a pickup tells everyone it is gone.
let _cbGeo = null;
function craterBombGeo() {
  if (_cbGeo) return _cbGeo;
  const p = new Part();
  p.cyl(0.17, 0.17, 0.2, 0x5a6068, 0, 0, 0, 0, 0, 0, 1, 12); p.cyl(0.18, 0.18, 0.05, 0xf0b020, 0, 0.06, 0, 0, 0, 0, 1, 12); p.cyl(0.18, 0.18, 0.05, 0xf0b020, 0, -0.06, 0, 0, 0, 0, 1, 12);   // a squat drum with hazard bands
  p.cyl(0.05, 0.07, 0.12, 0x2a2d32, 0, 0.15, 0, 0, 0, 0, 1, 8); for (let i = 0; i < 3; i++) p.box(0.04, 0.1, 0.06, 0x2a2d32, Math.cos(i * 2.09) * 0.15, -0.14, Math.sin(i * 2.09) * 0.15);   // the detonator and three spikes
  _cbGeo = p.build(); return _cbGeo;
}
const MOON_RES = [];
let _mrGeo = null, _mrMat = null, _mrGold = null;
function moonResGeo() {
  if (_mrGeo) return _mrGeo;
  const p = new Part();
  for (const [x, z, h, r, tx, tz] of [[0, 0, 0.9, 0.16, 0, 0], [0.18, 0.06, 0.6, 0.12, 0, -0.4], [-0.15, 0.1, 0.55, 0.11, 0.35, 0.2], [0.02, -0.17, 0.45, 0.1, -0.35, 0]]) {
    const g = new THREE.OctahedronGeometry(r, 0); g.scale(1, h / r / 2, 1); p.add(g, 0xffffff, x, h * 0.42, z, tx, 0, tz);   // a cluster of crystal spikes
  }
  _mrGeo = p.build(); return _mrGeo;
}
function moonResources(x, z) {
  if (!MOON) return;
  let sd = (Math.round(x * 10) * 73856093 ^ Math.round(z * 10) * 19349663) >>> 0;
  const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  if (!_mrMat) { _mrMat = new THREE.MeshBasicMaterial({ color: 0x6fe8ff }); _mrGold = new THREE.MeshBasicMaterial({ color: 0xffc83a }); }
  const n = 4 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * 5.5, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, gold = R() < 0.18;
    const id = Math.round(cx * 10) + ':' + Math.round(cz * 10);
    if (MOON_RES.some(r => r.id === id)) continue;
    const m = new THREE.Mesh(moonResGeo(), gold ? _mrGold : _mrMat); m.position.set(cx, heightAt(cx, cz) - 0.05, cz); m.rotation.y = R() * 6.283; m.scale.setScalar(gold ? 1.7 : 1.3 + R() * 0.6);
    m.userData.settleSkip = true; scene.add(m);
    MOON_RES.push({ id, x: cx, z: cz, m, gold, t: R() * 6 });
  }
  if (MOON_RES.length > 90) { const o = MOON_RES.shift(); scene.remove(o.m); }
}
function moonResGone(id) { const i = MOON_RES.findIndex(r => r.id === id); if (i >= 0) { scene.remove(MOON_RES[i].m); MOON_RES.splice(i, 1); } }
function updateMoonRes(dt) {
  for (let i = MOON_RES.length - 1; i >= 0; i--) {
    const r = MOON_RES[i]; r.t += dt;
    r.m.position.y = heightAt(r.x, r.z) - 0.05 + Math.sin(r.t * 2) * 0.04;   // (and it follows the ground if another blast moves it)
    if (!player.alive || player.vehicle || player.turret) continue;
    const dx = player.pos.x - r.x, dz = player.pos.z - r.z, gv = player.gv;
    if (dx * dx + dz * dz > (gv ? 9 : 3.2) || Math.abs(player.pos.y - r.m.position.y) > (gv ? 5 : 3)) continue;
    scene.remove(r.m); MOON_RES.splice(i, 1);
    if (typeof netFx === 'function') netFx(['mr', r.id]);
    if (r.gold) { addMoney(400, 'moonstone'); player.stickies = (player.stickies || 0) + 1; showMessage('Gold moonstone! +$400 and a crater bomb', 2); }
    else { addMoney(120, 'helium-3'); player.hp = Math.min(100, player.hp + 15); }
    if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', r.gold ? 1320 : 990, r.gold ? 1760 : 1320, 0.12, 0.12); }
  }
}
// ===================== the helium-3 mining operation =====================
// Two strip mines (MOON_MINES) where dozers scrape the dust back and forth into heaps, a refinery on each side that
// cooks the helium-3 out of it (tall distillation columns, round storage tanks, a hall, a hopper and a conveyor),
// lattice radio towers round the crater with blinking red lights, and floodlight masts over the mines.
function moonDozerModel(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const geo = vcached('dozer' + team, () => {
    const p = new Part(), Y = 0xe2a52a, D = 0x2a2c30, S = 0x80868e, G = MNC.glass, T = P.team;
    for (const sx of [-1, 1]) { p.box(0.9, 1.1, 5.2, D, sx * 1.45, 0.55, 0.3); for (let i = 0; i < 5; i++) p.cyl(0.42, 0.42, 0.95, S, sx * 1.45, 0.5, -1.6 + i * 0.95, 0, 0, Math.PI / 2, 1, 10); p.box(0.92, 0.12, 5.3, 0x1a1b1e, sx * 1.45, 1.12, 0.3); }   // the tracks
    p.box(2.2, 1.3, 4.6, Y, 0, 1.55, 0.4); p.box(2.0, 0.9, 2.2, Y, 0, 2.6, -0.9);   // the body and the engine hood
    p.box(0.3, 1.0, 0.3, D, 0.6, 3.4, -1.3); p.cyl(0.16, 0.16, 0.25, 0x111111, 0.6, 4.0, -1.3);   // exhaust
    p.box(2.0, 1.9, 2.0, Y, 0, 3.15, 1.0); p.box(1.85, 1.3, 2.05, G, 0, 3.3, 1.0); p.box(2.05, 1.3, 1.85, G, 0, 3.3, 1.0); p.box(2.15, 0.14, 2.15, Y, 0, 4.15, 1.0);   // the cab, glass all round
    p.box(2.22, 0.3, 4.62, T, 0, 2.2, 0.4);   // a team stripe
    // the blade: wide, curved, on two push arms
    const bl = new THREE.CylinderGeometry(2.6, 2.6, 4.6, 16, 1, true, -0.55, 1.1); bl.rotateZ(Math.PI / 2); bl.rotateY(Math.PI / 2); bl.scale(1, 0.6, 0.4);
    p.add(bl, Y, 0, 1.2, -2.6); p.box(4.6, 0.22, 0.3, S, 0, 0.12, -3.05); for (const sx of [-1, 1]) { p.box(0.25, 0.25, 2.2, D, sx * 1.6, 0.9, -1.8, 0.25, 0, 0); p.cyl(0.1, 0.1, 1.6, S, sx * 0.8, 1.9, -2.0, 1.0, 0, 0); }
    p.box(1.6, 0.25, 0.8, D, 0, 1.1, 3.0); for (const sx of [-0.55, 0, 0.55]) p.box(0.14, 1.1, 0.3, S, sx, 0.55, 3.3, -0.3, 0, 0);   // the rippers at the back
    for (const sx of [-0.7, 0.7]) p.box(0.3, 0.2, 0.1, MNC.lamp, sx, 3.95, -0.02);
    return p;
  });
  const m = new THREE.Mesh(geo, VEH_MAT); m.castShadow = true; body.add(m);
  const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa020 })); bcn.position.set(0, 4.35, 1.0); body.add(bcn);   // the amber beacon on the roof
  const out = { g, body, wheels: [], rotor: new THREE.Object3D(), tail: new THREE.Object3D(), pods: [], beacon: bcn };
  body.add(out.rotor, out.tail);
  g.traverse(o => { if (o.isMesh) o.userData.isVehiclePart = true; }); scene.add(g);
  return out;
}
const _zAxis = new THREE.Vector3(0, 0, 1), _mssv = new THREE.Vector3();
const MOON_BLINK = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), MOON_DOZERS = [], MOON_STARS = [];
function moonLatticeTower(K, x, z, h) {   // a tall radio tower: four legs leaning in, cross bracing, dishes, and a red light on top
  const y = heightAt(x, z) - 0.3, w = 3.2, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of legs) K.beam(V3(x + sx * w, y, z + sz * w), V3(x + sx * 0.5, y + h, z + sz * 0.5), 0.3, MNC.grey);
  for (let k = 0; k < 7; k++) {
    const t0 = k / 7, t1 = (k + 1) / 7, a = lerp(w, 0.5, t0), b = lerp(w, 0.5, t1), y0 = y + h * t0, y1 = y + h * t1;
    for (let i = 0; i < 4; i++) { const [ax, az] = legs[i], [bx, bz] = legs[(i + 1) % 4]; K.beam(V3(x + ax * a, y0, z + az * a), V3(x + bx * b, y1, z + bz * b), 0.12, MNC.shade); K.beam(V3(x + ax * b, y1, z + az * b), V3(x + bx * b, y1, z + bz * b), 0.12, MNC.shade); }
  }
  K.P.cyl(0.1, 0.1, 6, MNC.white, x, y + h + 3, z);
  for (const [a, e] of [[0.6, 0.62], [2.8, 0.5]]) { const d = new THREE.SphereGeometry(1.4, 12, 5, 0, Math.PI * 2, 0, 0.9); d.rotateX(-Math.PI / 2 + e); d.rotateY(a); K.P.add(d, MNC.white, x + Math.sin(a) * 1.2, y + h * 0.72, z + Math.cos(a) * 1.2); }
  K.circ(x, z, w * 0.8, y + h);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), MOON_BLINK); l.position.set(x, y + h + 6.2, z); l.userData.kept = true; scene.add(l);
}
function moonRefinery(K, x, z, s) {   // s: +1 faces south, -1 faces north (towards the middle)
  const y = heightAt(x, z) - 0.4, P = K.P;
  K.box(x, y, z, 30, 13, 16, MNC.white); P.box(30.1, 1.4, 16.1, MNC.orange, x, y + 10.5, z); K.box(x - 6, y + 13, z, 12, 3, 9, MNC.shade);   // the processing hall
  for (let i = -3; i <= 3; i++) P.box(2.6, 1.6, 0.12, MNC.glass, x + i * 4, y + 7.5, z + s * 8.06);
  P.box(5, 5.5, 0.12, MNC.dark, x + 9, y + 0.3 + 2.75, z + s * 8.07);   // the big door
  // the distillation columns
  for (const [dx, dz, h, r] of [[-11, -s * 15, 40, 2.4], [-4, -s * 16, 32, 2.1], [3, -s * 15, 26, 1.8]]) {
    const cx = x + dx, cz = z + dz; P.cyl(r, r, h, MNC.shade, cx, y + h / 2, cz, 0, 0, 0, 1, 14); K.circ(cx, cz, r + 0.2, y + h);
    for (let k = 1; k < h / 7; k++) { P.cyl(r + 0.9, r + 0.9, 0.18, MNC.grey, cx, y + k * 7, cz, 0, 0, 0, 1, 14); P.cyl(r + 0.95, r + 0.95, 0.9, MNC.grey, cx, y + k * 7 + 0.5, cz, 0, 0, 0, 1, 14); }   // walkways round it
    P.cyl(r * 0.9, r, 1.2, MNC.orange, cx, y + h + 0.6, cz, 0, 0, 0, 1, 14); P.ball(0.35, MNC.lamp, cx, y + h + 1.4, cz);
    K.beam(V3(cx, y + h * 0.6, cz), V3(x - 8, y + 12, z - s * 6), 0.5, MNC.copper);   // a pipe down into the hall
  }
  // the helium tanks: white balls on legs
  for (const [dx, dz] of [[12, -s * 13], [18, -s * 13], [12, -s * 19], [18, -s * 19]]) {
    const cx = x + dx, cz = z + dz; P.add(new THREE.SphereGeometry(2.6, 14, 10), MNC.white, cx, y + 5.4, cz); P.cyl(2.65, 2.65, 0.3, MNC.orange, cx, y + 5.4, cz, 0, 0, 0, 1, 14);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; K.beam(V3(cx + Math.sin(a) * 2.3, y, cz + Math.cos(a) * 2.3), V3(cx + Math.sin(a) * 1.9, y + 5, cz + Math.cos(a) * 1.9), 0.25, MNC.grey); }
    K.circ(cx, cz, 2.6, y + 8);
  }
  K.beam(V3(x + 12, y + 5.4, z - s * 13), V3(x + 18, y + 5.4, z - s * 19), 0.4, MNC.copper); K.beam(V3(x + 15, y + 5.4, z - s * 16), V3(x + 14, y + 9, z - s * 7.5), 0.45, MNC.copper);
  // the hopper the dust is tipped into, and the conveyor that climbs to the hall roof
  const hx = x - 24, hz = z + s * 4; P.cyl(4.2, 1.4, 4.5, MNC.grey, hx, y + 6.2, hz, 0, 0, 0, 1, 8); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.beam(V3(hx + a * 2.4, y, hz + b * 2.4), V3(hx + a * 2.4, y + 4.2, hz + b * 2.4), 0.3, MNC.dark);
  K.circ(hx, hz, 3.6, y + 8.5);
  K.beam(V3(hx + 2, y + 4.3, hz), V3(x - 15, y + 12.5, z), 1.1, MNC.dark); K.beam(V3(hx + 2, y + 4.9, hz), V3(x - 15, y + 13.1, z), 0.25, MNC.orange);
  // the vent stack, with a hot glow at the top
  const fx = x + 13, fz = z + s * 3; P.cyl(0.9, 1.3, 24, MNC.grey, fx, y + 12, fz, 0, 0, 0, 1, 10); P.cyl(1.0, 1.0, 1.2, MNC.red, fx, y + 22, fz, 0, 0, 0, 1, 10); K.circ(fx, fz, 1.3, y + 24);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffb060 })); glow.position.set(fx, y + 24.6, fz); glow.userData.kept = true; scene.add(glow);
}
function buildMoonMining() {
  // the strip mines: heaps of scraped dust at both ends, floodlight masts on the corners, and a refinery near each
  MOON_MINES.forEach((M, i) => {
    moonSite(K => {
      for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) { const hx = M.x + sx * (M.w / 2 + 6), hz = M.z + k * 15, y = heightAt(hx, hz); const r = 8 + (k === 0 ? 3 : 0); K.P.add(new THREE.ConeGeometry(r, r * 0.65, 9), 0x6c6c69, hx, y + r * 0.3, hz, 0, k, 0); K.circ(hx, hz, r * 0.75, y + r * 0.6); }
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const mx = M.x + sx * (M.w / 2 + 3), mz = M.z + sz * (M.d / 2 + 6); if (moonFree(mx, mz, 1.5)) moonMast(K, mx, mz, 16, 0); }
      const s = M.z > 0 ? 1 : -1, r = moonSpot(M.x - s * 120, M.z - s * 90, 30); if (r) { r.r = 30; moonRefinery(K, r.x, r.z, s); }
    });
    MOONC.sites.push({ x: M.x, z: M.z, r: Math.hypot(M.w, M.d) / 2 + 12 });
  });
  // radio towers round the crater
  moonSite(K => { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35, R = i % 2 ? 470 : 610, p = moonSpot(Math.sin(a) * R, Math.cos(a) * R, 4); if (p) moonLatticeTower(K, p.x, p.z, 38 + (i % 3) * 8); } });
}
function buildMoonDozers() {
  MOON_MINES.forEach((M, i) => {
    const team = M.z > 0 ? 'blue' : 'red';
    for (const [k, dz] of [[0, -12], [1, 12]]) {
      const x = M.x + (k ? 25 : -25), v = makeGV('dozer', team, x, M.z + dz, k ? -Math.PI / 2 : Math.PI / 2);
      v.mine = M; v.lane = M.z + dz; v.dozDir = k ? 1 : -1; MOON_DOZERS.push(v);
    }
  });
}
// the dozers drive themselves (on the host) when nobody is in them: push along the mine to the heap, back up, shift a lane, again
function moonDozerInput(v, dt) {
  const M = v.mine, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), endX = M.x + v.dozDir * (M.w / 2 - 4);
  if (v.backT > 0) { v.backT -= dt; if (v.backT <= 0) { v.lane = M.z + (Math.random() * 2 - 1) * (M.d / 2 - 6); } return { thr: -0.6, steer: 0, brake: false }; }
  if ((endX - v.pos.x) * v.dozDir < 2) { v.backT = 6 + Math.random() * 4; return { thr: -0.6, steer: 0, brake: false }; }
  const tx = endX, tz = v.lane, want = Math.atan2(-(tx - v.pos.x), -(tz - v.pos.z)), err = wrapAngle(want - v.yaw);
  return { thr: Math.abs(err) > 1.2 ? 0.25 : 0.45, steer: clamp(-err * 1.5, -1, 1), brake: false };
}
function updateMoonMining(dt) {
  const t = (MOONC.t = (MOONC.t || 0) + dt);
  MOON_BLINK.color.setHex(Math.floor(t * 1.2) % 2 ? 0xff2a1a : 0x3a0a06);
  for (const v of MOON_DOZERS) { if (v.model && v.model.beacon) v.model.beacon.material.color.setHex((t * 3 + v.lane) % 1 < 0.5 ? 0xffa020 : 0x553000); }
  // shooting stars: every few seconds one streaks across the black sky and burns out (just for looks, each computer its own)
  if (typeof sky !== 'undefined' && sky && Math.random() < dt * 0.35 && MOON_STARS.length < 3) {
    const a = Math.random() * 6.283, e = 0.35 + Math.random() * 0.6, dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 1), new THREE.MeshBasicMaterial({ color: 0xeaf4ff, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(dir).multiplyScalar(1250); const side = new THREE.Vector3(-Math.sin(a), -0.35 - Math.random() * 0.4, Math.cos(a)).normalize();
    m.renderOrder = -8; m.frustumCulled = false; m.userData.kept = true; sky.add(m);
    MOON_STARS.push({ m, v: side.multiplyScalar(500 + Math.random() * 400), life: 0.8 + Math.random() * 0.9, t: 0, len: 110 + Math.random() * 120 });
  }
  for (let i = MOON_STARS.length - 1; i >= 0; i--) {
    const S = MOON_STARS[i]; S.t += dt; const k = S.t / S.life;
    if (k >= 1) { sky.remove(S.m); S.m.geometry.dispose(); S.m.material.dispose(); MOON_STARS.splice(i, 1); continue; }
    S.m.position.addScaledVector(S.v, dt); S.m.quaternion.setFromUnitVectors(_zAxis, _mssv.copy(S.v).normalize()); S.m.scale.set(6, 6, S.len * Math.min(1, k * 4)); S.m.material.opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
  }
}
