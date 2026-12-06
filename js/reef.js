// ===================== reef.js : Iron Reef =====================
// A storm at sea. Each team's base is an aircraft carrier; between them stands a cluster of seven oil platforms joined by
// piers. Everything you can walk on is a deck or a pier, 12 m above the water: step off the edge and you are swimming.
// Jets and helicopters fly from the carriers, boats wait at a floating dock off each one, and a destroyer and a submarine
// lie further out. Rain, a dark sky, and lightning.
// Every platform stands on tall steel legs with cross bracing, its deck a slab you can see under, and the piers run on
// trestles over open water. A tall tower (the Spire) rises from the middle platform and a lift tower stands on each
// carrier: ride a lift up and zip line down to the other platforms. Jet skis and jet boats wait by the docks.
const REEFC = { flames: [], rain: null, flashT: 6, flash: 0, thunderT: -1, base: null };
const REEF_RECTS = REEF ? [
  { x: 0, z: 330, hw: 100, hd: 23.34, carrier: 'blue' }, { x: 0, z: -330, hw: 100, hd: 23.34, carrier: 'red' },
  ...['A', 'B', 'D', 'E'].map(n => ({ x: PD[n].x, z: PD[n].z, hw: 26.67, hd: 26.67, n })), { x: 0, z: 0, hw: 33.34, hd: 33.34, n: 'C' },
  { x: PD.F.x, z: 0, hw: 23.34, hd: 23.34, n: 'F' }, { x: PD.G.x, z: 0, hw: 23.34, hd: 23.34, n: 'G' },
] : [];
// ramps: one off the end of each carrier, one into each of the two harbours inside the piers, one each at the outer platforms F and G
const REEF_RAMPS = [{ x: 100, z: 320, dx: 1, dz: 0 }, { x: -100, z: -320, dx: -1, dz: 0 }, { x: -40, z: 6.67, dx: 0, dz: 1 }, { x: 40, z: -6.67, dx: 0, dz: -1 }, { x: -240, z: 23.34, dx: 0, dz: 1 }, { x: 240, z: -23.34, dx: 0, dz: -1 }];
const reefRect = (x, z) => { for (const r of REEF_RECTS) if (Math.abs(x - r.x) <= r.hw + 0.02 && Math.abs(z - r.z) <= r.hd + 0.02) return r; return null; };
function reefHeight(x, z) {
  if (reefRect(x, z) || pathDist(x, z) <= 6.69) return REEF_Y;
  for (const R of REEF_RAMPS) {   // a ramp down to a floating dock: the way back up for anyone in the water, and where the boats are
    const u = (x - R.x) * R.dx + (z - R.z) * R.dz, v = Math.abs((x - R.x) * R.dz - (z - R.z) * R.dx);
    if (u >= 0 && u < 46 && v < 5.1) return lerp(REEF_Y, 0.5, u / 46);
    if (u >= 46 && u < 74 && v < 13.4) return 0.45;
  }
  return -14 + vnoise(x * 0.01, z * 0.01) * 3;
}
function terrainColorReef(x, z, h, slope) {
  const n = vnoise(x * 0.09 + 3, z * 0.09 - 5), n2 = vnoise(x * 0.013 + 9, z * 0.013 + 4), c = new THREE.Color();
  if (h > REEF_Y - 0.1) {
    const r = reefRect(x, z);
    if (r && r.carrier) c.setRGB(0.25, 0.27, 0.29).multiplyScalar(0.9 + n * 0.2);                                    // the flight deck: dark, non-slip
    else if (r) { c.setRGB(0.47, 0.49, 0.5).multiplyScalar(0.88 + n * 0.22); if (n2 > 0.6) c.lerp(new THREE.Color(0.46, 0.31, 0.22), 0.5); if (Math.max(Math.abs(x - r.x) - r.hw, Math.abs(z - r.z) - r.hd) > -1) c.setRGB(0.27, 0.29, 0.31); }   // a platform: steel plate and rust, with a dark concrete rim (its walls take the same colour)
    else { c.setRGB(0.4, 0.42, 0.44).multiplyScalar(0.9 + n * 0.2); if (pathDist(x, z) > 5) c.setRGB(0.27, 0.29, 0.31); }   // a pier, with a dark rim
  } else if (h > 0.2 && h < 1) c.setRGB(0.42, 0.36, 0.28);                                                           // the floating docks
  else if (h > -3) { c.setRGB(0.3, 0.32, 0.34).multiplyScalar(0.85 + n * 0.25); if (h < 2.5) c.lerp(new THREE.Color(0.2, 0.3, 0.2), 0.6); }   // concrete legs and walls, green at the waterline
  else c.setRGB(0.13, 0.17, 0.19);
  return c;
}
// a storm sea: dark grey-green water, steeper waves, foam on the crests
if (REEF && typeof waterMat !== 'undefined') {
  waterMat.fragmentShader = waterMat.fragmentShader.replace('vec3(0.05, 0.27, 0.42), shallow = vec3(0.16, 0.52, 0.66), skyc = vec3(0.72, 0.87, 0.98)', 'vec3(0.04, 0.09, 0.12), shallow = vec3(0.11, 0.19, 0.22), skyc = vec3(0.4, 0.45, 0.5)')
    .replace('-dx * 0.16, 1.0, -dz * 0.16', '-dx * 0.3, 1.0, -dz * 0.3').replace('c += vec3(1.0, 0.95, 0.8) * spec * 1.6;', 'c += vec3(0.8) * spec * 0.35; c += vec3(0.72, 0.78, 0.8) * smoothstep(1.1, 1.5, dx) * 0.4;');
  waterMat.needsUpdate = true;
}
// ---------- steelwork ----------
const REEF_MAT = REEF ? new THREE.MeshLambertMaterial({ vertexColors: true }) : null;
const RC = { white: 0xd9dde0, grey: 0x7d858d, dark: 0x30353b, steel: 0x59626b, yellow: 0xd9a81e, orange: 0xe0641e, red: 0xc23a2a, blue: 0x2f5f9a, green: 0x3f7a52, rust: 0x8a5234, glass: 0x1d3442, flame: 0xffb23a };
const _rb = new THREE.Object3D();
function reefSite(build) {   // everything build() draws becomes one mesh; K has the drawing and collision helpers
  const P = new Part();
  const K = {
    P,
    box(x, y0, z, w, h, d, c, solid) {
      P.box(w, h, d, c, x, y0 + h / 2, z); if (solid === false) return;
      const bb = { kind: 'box', minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y0, maxY: y0 + h, los: true }; obstacles.push(bb); gridAdd(bb, bb.minX, bb.maxX, bb.minZ, bb.maxZ);
      const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y0 + h / 2, z); world.addBody(b);
    },
    circ(x, z, r, top) { addCircle(x, z, r, top); },
    beam(a, b, t, c) { const g = new THREE.BoxGeometry(t, t, a.distanceTo(b)); _rb.position.copy(a).add(b).multiplyScalar(0.5); _rb.lookAt(b); _rb.updateMatrix(); g.applyMatrix4(_rb.matrix); P.add(g, c, 0, 0, 0); },
  };
  build(K);
  const m = new THREE.Mesh(P.build(), REEF_MAT); m.castShadow = true; m.receiveShadow = true; m.userData.kept = true; m.userData.settleSkip = true; scene.add(m); solidMeshes.push(m); return m;
}
const RV = (x, y, z) => new THREE.Vector3(x, y, z), RY = REEF_Y;
function rigTower(K, x, z, w, h, c, y0 = RY) {   // a lattice tower: four legs leaning in, rings and braces
  const top = w * 0.22, cs = t => { const q = lerp(w / 2, top / 2, t); return [[-q, -q], [q, -q], [q, q], [-q, q]]; };
  for (let i = 0; i < 4; i++) { const a = cs(0)[i], b = cs(1)[i]; K.beam(RV(x + a[0], y0, z + a[1]), RV(x + b[0], y0 + h, z + b[1]), 0.32, c); }
  const N = Math.max(3, Math.round(h / 6));
  for (let k = 1; k <= N; k++) { const A = cs((k - 1) / N), B = cs(k / N), ya = y0 + h * (k - 1) / N, yb = y0 + h * k / N; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.beam(RV(x + B[i][0], yb, z + B[i][1]), RV(x + B[j][0], yb, z + B[j][1]), 0.16, c); K.beam(RV(x + A[i][0], ya, z + A[i][1]), RV(x + B[j][0], yb, z + B[j][1]), 0.12, c); } }
}
function rigModule(K, x, z, w, d, h, c) {   // a crew block: solid, with rows of windows and a rail round the roof
  K.box(x, RY, z, w, h, d, c); K.P.box(w + 0.3, 0.35, d + 0.3, RC.grey, x, RY + h + 0.17, z);
  for (let f = 0; f * 3.1 + 2.2 < h; f++) { const y = RY + 1.9 + f * 3.1; for (let u = -w / 2 + 1.6; u < w / 2 - 1; u += 2.6) for (const s of [-1, 1]) K.P.box(1.4, 1.0, 0.1, RC.glass, x + u, y, z + s * (d / 2 + 0.03)); for (let v = -d / 2 + 1.6; v < d / 2 - 1; v += 2.6) for (const s of [-1, 1]) K.P.box(0.1, 1.0, 1.4, RC.glass, x + s * (w / 2 + 0.03), y, z + v); }
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.P.box(0.1, 1.0, 0.1, RC.yellow, x + sx * w / 2, RY + h + 0.8, z + sz * d / 2);
  for (const s of [-1, 1]) { K.P.box(w, 0.08, 0.08, RC.yellow, x, RY + h + 1.25, z + s * d / 2); K.P.box(0.08, 0.08, d, RC.yellow, x + s * w / 2, RY + h + 1.25, z); }
}
function rigCrane(K, x, z, yaw, h, reach) {
  K.P.cyl(1.1, 1.3, h, RC.yellow, x, RY + h / 2, z, 0, 0, 0, 1, 10); K.circ(x, z, 1.3, RY + h); K.P.box(3, 2.4, 3.4, RC.white, x, RY + h + 1.2, z, 0, yaw, 0); K.P.box(2.2, 1.0, 0.1, RC.glass, x + Math.sin(yaw) * 1.72, RY + h + 1.5, z + Math.cos(yaw) * 1.72, 0, yaw, 0);
  const tip = RV(x + Math.sin(yaw) * reach, RY + h + 2 + reach * 0.55, z + Math.cos(yaw) * reach), root = RV(x + Math.sin(yaw) * 1.4, RY + h + 2, z + Math.cos(yaw) * 1.4);
  for (const o of [-0.5, 0.5]) K.beam(root.clone().add(RV(Math.cos(yaw) * o, 0, -Math.sin(yaw) * o)), tip, 0.26, RC.yellow); K.beam(root.clone().add(RV(0, 1.6, 0)), tip, 0.2, RC.yellow);
  K.P.cyl(0.03, 0.03, reach * 0.4, RC.dark, tip.x, tip.y - reach * 0.2, tip.z); K.P.box(0.5, 0.6, 0.5, RC.red, tip.x, tip.y - reach * 0.4 - 0.3, tip.z);
}
function rigBoxes(K, x, z, n, alongX, seedv) {   // shipping containers: cover you can climb on
  let s = seedv; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, cols = [RC.blue, RC.red, RC.green, RC.rust, RC.orange, RC.grey];
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 3.0, px = x + (alongX ? 0 : o), pz = z + (alongX ? o : 0), w = alongX ? 6.1 : 2.5, d = alongX ? 2.5 : 6.1; K.box(px, RY, pz, w, 2.6, d, cols[Math.floor(r() * cols.length)]); if (r() < 0.45) K.box(px, RY + 2.6, pz, w, 2.6, d, cols[Math.floor(r() * cols.length)]); }
}
function rigPipes(K, x, z, len, alongX) {   // a pipe rack: low cover
  K.box(x, RY, z, alongX ? len : 2.4, 0.5, alongX ? 2.4 : len, RC.steel);
  for (const o of [-0.75, 0, 0.75]) { const g = new THREE.CylinderGeometry(0.32, 0.32, len, 8); if (alongX) g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2); K.P.add(g, o ? RC.rust : RC.yellow, x + (alongX ? 0 : o), RY + 0.85, z + (alongX ? o : 0)); }
  K.box(x, RY + 0.5, z, alongX ? len : 2.2, 0.7, alongX ? 2.2 : len, RC.rust, true);
}
function rigStair(K, x, z, dx, dz, n, w) {   // n solid steps rising in the direction (dx, dz), each 0.55 high
  for (let j = 0; j < n; j++) K.box(x + dx * (j + 0.5) * 0.9, RY, z + dz * (j + 0.5) * 0.9, dx ? 0.9 : w, (j + 1) * 0.55, dx ? w : 0.9, RC.steel);
}
function rigDeck(K, x, z, w, d, h, c) {   // a raised deck on four legs, open underneath, with a rail
  K.box(x, RY + h - 0.5, z, w, 0.5, d, c || RC.grey);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { K.P.box(0.5, h - 0.5, 0.5, RC.steel, x + sx * (w / 2 - 0.4), RY + (h - 0.5) / 2, z + sz * (d / 2 - 0.4)); K.circ(x + sx * (w / 2 - 0.4), z + sz * (d / 2 - 0.4), 0.4, RY + h - 0.5); }
  for (const s of [-1, 1]) { K.P.box(w, 0.08, 0.08, RC.yellow, x, RY + h + 1.05, z + s * d / 2); K.P.box(0.08, 0.08, d, RC.yellow, x + s * w / 2, RY + h + 1.05, z); }
}
function rigPad(K, x, y, z, r) {   // helicopter landing marks
  K.P.cyl(r, r, 0.06, RC.green, x, y + 0.04, z, 0, Math.PI / 8, 0, 1, 8); K.P.cyl(r * 0.8, r * 0.8, 0.07, RC.dark, x, y + 0.05, z, 0, Math.PI / 8, 0, 1, 8);
  for (const o of [-1, 1]) K.P.box(0.5, 0.05, r * 0.9, RC.white, x + o * r * 0.3, y + 0.1, z); K.P.box(r * 0.6, 0.05, 0.5, RC.white, x, y + 0.1, z);
}
function rigFlare(K, x, z, dx, dz) {   // the flare boom: a lattice arm out over the sea with waste gas burning at its tip
  const tip = RV(x + dx * 24, RY + 20, z + dz * 24), px = -dz, pz = dx;
  for (const o of [-0.9, 0.9]) K.beam(RV(x + px * o, RY, z + pz * o), tip, 0.28, RC.steel); K.beam(RV(x, RY + 3.4, z), tip, 0.22, RC.steel);
  for (let t = 0.15; t < 1; t += 0.14) { const a = RV(x + px * 0.9 * (1 - t), RY + 20 * t, z + pz * 0.9 * (1 - t)).add(RV(dx * 24 * t, 0, dz * 24 * t)), b = RV(x - px * 0.9 * (1 - t), RY + 20 * t, z - pz * 0.9 * (1 - t)).add(RV(dx * 24 * t, 0, dz * 24 * t)); K.beam(a, b, 0.12, RC.steel); }
  K.P.cyl(0.35, 0.25, 2.2, RC.dark, tip.x, tip.y + 1.1, tip.z);
  const f = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.5, 9), new THREE.MeshBasicMaterial({ color: RC.flame, transparent: true, opacity: 0.9, fog: false })); f.position.set(tip.x, tip.y + 5.2, tip.z); f.userData.kept = true; f.userData.noFogCull = true; scene.add(f); REEFC.flames.push(f);
  const g = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c0, fog: false })); g.position.set(tip.x, tip.y + 4.2, tip.z); g.userData.kept = true; g.userData.noFogCull = true; scene.add(g); REEFC.flames.push(g);
}
// one of the four platforms on the long piers. The pier runs north to south through the middle, so the crew block stands on
// the outer side (mx: -1 west, 1 east) and a raised helicopter deck on the inner side
function rigSide(K, P0, mx, seedv, flare) {
  const x = P0.x, z = P0.z;
  rigModule(K, x + mx * 18.5, z + 4, 11, 22, 9.4, RC.white); rigCrane(K, x + mx * 20, z - 19, mx > 0 ? 2.2 : -2.2, 9, 12);
  rigDeck(K, x - mx * 17.5, z - 9, 13, 16, 5.5, RC.grey); rigStair(K, x - mx * 17.5, z + 8, 0, -1, 10, 3); rigPad(K, x - mx * 17.5, RY + 5.5, z - 9, 5.6);
  rigBoxes(K, x - mx * 18, z + 19, 3, true, seedv); rigPipes(K, x + mx * 10.5, z - 20, 9, false);
  if (flare) rigFlare(K, x + mx * 24, z + 22, mx * 0.75, 0.66);
}
// ---------- the bases, the platforms, the weather ----------
function buildReefBase(team) {
  const s = teamSide(team), cz = s * 330, band = TEAM_COLOR[team];
  REEFC.base = reefSite(K => {
    const P = K.P, D = RY;
    // the hull below the deck: grey sides, a dark waterline, a pointed bow at the far end from the dock
    P.box(202, D + 6, 48.4, RC.steel, 0, (D - 6) / 2 - 0.2, cz); P.box(202.4, 1.2, 48.8, RC.dark, 0, -0.1, cz);
    const bs = new THREE.Shape(); bs.moveTo(0, -24); bs.lineTo(-34, 0); bs.lineTo(0, 24); bs.lineTo(0, -24);
    const bg = new THREE.ExtrudeGeometry(bs, { depth: D + 5.8, bevelEnabled: false }); bg.rotateX(Math.PI / 2); if (s < 0) bg.rotateY(Math.PI); P.add(bg, RC.steel, -s * 100.5, D - 0.2, cz);
    P.box(30, 0.5, 46.6, 0x3f454b, -s * 114, D - 0.25, cz);   // the flight deck carried out over the bow
    // deck markings: a centre line down the runway, yellow edges, the landing circle
    const rz = s * 340; for (let u = -92; u < 92; u += 10) P.box(5, 0.04, 0.4, RC.white, u, D + 0.03, rz); for (const o of [-7, 7]) P.box(190, 0.04, 0.3, RC.yellow, 0, D + 0.03, rz + o);
    // the island: bridge, funnel, radar mast, on the outer edge of the deck
    const ix = s * 16, iz = s * 350.6; K.box(ix, D, iz, 18, 7.5, 4.6, RC.grey); K.box(ix - s * 2, D + 7.5, iz, 11, 3.6, 4.2, RC.white); P.box(11.1, 1.0, 4.3, RC.glass, ix - s * 2, D + 9.6, iz);
    P.box(4.4, 5, 3.4, RC.dark, ix + s * 6, D + 10, iz); rigTower(K, ix - s * 4, iz, 2.4, 13, RC.grey, D + 11.1); P.box(5.5, 0.3, 1.6, RC.dark, ix - s * 4, D + 24.4, iz); P.ball(0.7, RC.white, ix - s * 4, D + 22.6, iz);
    P.box(8, 4, 0.1, band, ix - s * 2, D + 3.8, iz - s * 2.36);   // the team's colour on the island
    // deck gear near where the soldiers come up: tractors and cases to fight round
    for (const [u, c] of [[-74, RC.yellow], [-28, RC.white]]) { K.box(s * u, D, s * 311, 3.4, 1.5, 2.2, c); P.box(1.4, 0.9, 1.9, RC.dark, s * (u - 0.6), D + 1.9, s * 311); }
    rigBoxes(K, s * 4, s * 311.5, 2, false, 7 + (s > 0 ? 0 : 5));
    // the ramp down to the dock: side rails
    for (const o of [-5.4, 5.4]) K.beam(RV(s * 100, D + 1, s * 320 + o), RV(s * 146, 1.5, s * 320 + o), 0.14, RC.yellow);
    for (const [u, v] of [[148, -12], [148, 12], [172, -12], [172, 12]]) { P.cyl(0.35, 0.35, 2.2, RC.rust, s * u, 1.0, s * 320 + v); }
  });
  // the flag: on the island
  const fl = addMesh(new THREE.BoxGeometry(3.2, 2, 0.06), new THREE.MeshLambertMaterial({ color: band }), s * 12 + 1.7, RY + 27, s * 350.6); fl.userData.static = false; baseFlags.push(fl);
}
function buildReefExtras() {
  reefSeeThrough(); buildReefJackets(); buildReefZips();
  // the four platforms on the long piers
  reefSite(K => rigSide(K, PD.A, -1, 11, true)); reefSite(K => rigSide(K, PD.B, 1, 23, false)); reefSite(K => rigSide(K, PD.D, -1, 37, false)); reefSite(K => rigSide(K, PD.E, 1, 41, true));
  // the middle platform: the drilling tower on its raised drill floor, two crew blocks, cranes, a flare
  reefSite(K => {
    rigDeck(K, 20, 22, 18, 18, 5.5, RC.rust); rigStair(K, 20, 4, 0, 1, 10, 3.4); rigStair(K, 2, 22, 1, 0, 10, 3.4);
    rigTower(K, 20, 22, 12, 46, RC.grey, RY + 5.5); K.P.cyl(0.4, 0.4, 50, RC.dark, 20, RY + 26, 22); K.P.box(4.6, 2.4, 4.6, RC.yellow, 20, RY + 52.6, 22); K.P.ball(0.4, RC.red, 20, RY + 54.4, 22);
    K.box(20, RY + 5.5, 22, 3.2, 1.6, 3.2, RC.dark); TALL.push({ x: 20, z: 22, hw: 8, hd: 8, top: RY + 60 });
    rigModule(K, -21, -22, 18, 13, 12.5, RC.white); rigModule(K, 22, -24, 14, 9, 6.2, RC.orange);
    rigCrane(K, -28, 26, -0.8, 11, 15); rigCrane(K, 29, -11, 1.9, 9, 12);
    rigBoxes(K, -20, 21, 4, true, 5); rigPipes(K, -4, -24, 12, true); rigPipes(K, -27, 9, 8, false);
    rigFlare(K, -30, -30, -0.7, -0.7);
  });
  // the two outlying wellheads, F and G: valves and pipes, a cabin, a crane
  for (const n of ['F', 'G']) reefSite(K => {
    const Q = PD[n], mx = Q.x < 0 ? -1 : 1, x = Q.x, z = Q.z;
    for (const [ox, oz] of [[8, -13], [8, 13], [-2, -15], [-2, 15]]) { const px = x + mx * ox, pz = z + oz; K.P.cyl(0.5, 0.5, 2.4, RC.red, px, RY + 1.2, pz); K.P.cyl(0.9, 0.9, 0.3, RC.yellow, px, RY + 2.2, pz, Math.PI / 2); K.P.box(1.8, 0.5, 0.5, RC.red, px, RY + 1.5, pz); K.circ(px, pz, 0.8, RY + 2.6); }
    rigModule(K, x + mx * 15, z - 13, 9, 10, 5.6, RC.white); rigCrane(K, x + mx * 17, z + 16, mx * 1.6, 8, 10); rigPipes(K, x + mx * 9.5, z, 12, false); rigBoxes(K, x - mx * 12, z + 16, 2, false, n === 'F' ? 3 : 9);
  });
  // lamps along the piers, and the rain
  reefSite(K => { for (const [a, b] of PATHS) { const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 60) continue; for (let t = 24; t < L - 12; t += 32) { const x = a.x + (b.x - a.x) * t / L, z = a.z + (b.z - a.z) * t / L, ox = (b.z - a.z) / L * 6.2, oz = -(b.x - a.x) / L * 6.2; if (reefRect(x + ox, z + oz)) continue; K.P.cyl(0.09, 0.11, 4.6, RC.steel, x + ox, RY + 2.3, z + oz); K.P.box(0.5, 0.2, 0.5, 0xfff0b8, x + ox * 0.93, RY + 4.6, z + oz * 0.93); K.circ(x + ox, z + oz, 0.25, RY + 4.6); } } });
  const N = LITE ? 500 : 1100, pos = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 80, y = Math.random() * 44 - 8, z = (Math.random() - 0.5) * 80; pos.set([x, y, z, x + 0.25, y - 1.5, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  REEFC.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb8c6d2, transparent: true, opacity: 0.38, depthWrite: false })); REEFC.rain.frustumCulled = false; REEFC.rain.userData.kept = true; REEFC.rain.userData.noFogCull = true; scene.add(REEFC.rain);
  REEFC.hemi0 = hemiLight.intensity; REEFC.sun0 = sunLight.intensity;
}
// helicopters, buggies and bikes on each carrier; boats at its dock
function buildReefVehicles() {
  for (const t of TEAMS) {
    const s = teamSide(t), yaw = s > 0 ? 0 : Math.PI, cz = s * 330;
    makeGV('heli', t, s * 22, s * 310, yaw); if (VTYPES.apache) makeGV('apache', t, s * 60, s * 310.5, yaw);   // (parked along the inner edge, clear of the way from the crew's spawn to the piers)
    makeGV('buggy', t, -s * 14, s * 310, yaw); makeGV('bike', t, -s * 22, s * 309.5, yaw); makeGV('bike', t, s * 94, s * 326, yaw);
    makeGV('boat', t, -s * 40 + 19, s * 64, 0, WATER_Y);   // one in the harbour inside the piers on this team's side
    for (const [u, v] of [[154, 19], [166, 19], [166, -19]]) makeGV('boat', t, s * u, s * 320 + v, s > 0 ? Math.PI / 2 : -Math.PI / 2, WATER_Y);
    // jet skis and a jet boat at the dock, and a jet ski in the harbour
    for (const [u, v] of [[150, 30], [158, 31], [178, -27]]) makeGV('jetski', t, s * u, s * 320 + s * v, s > 0 ? Math.PI / 2 : -Math.PI / 2, WATER_Y);
    makeGV('jetboat', t, s * 182, s * 320, s > 0 ? -Math.PI / 2 : Math.PI / 2, WATER_Y);
    makeGV('jetski', t, -s * 40 + 30, s * 56, 0, WATER_Y); makeGV('jetboat', t, s * 40 - 22, s * 64, 0, WATER_Y);
  }
}
// rain round the camera, the flames on the flare booms, and lightning with thunder a moment after
function updateReef(dt) {
  updateReefZips(dt);
  const R = REEFC.rain;
  if (R) { const a = R.geometry.attributes.position.array, c = camera.position; for (let i = 0; i < a.length; i += 6) { let x = a[i], y = a[i + 1] - dt * 34, z = a[i + 2]; x += dt * 5; if (y < c.y - 12) y += 44; if (y > c.y + 34) y -= 44; if (x < c.x - 40) x += 80; if (x > c.x + 40) x -= 80; if (z < c.z - 40) z += 80; if (z > c.z + 40) z -= 80; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x + 0.25; a[i + 4] = y - 1.5; a[i + 5] = z; } R.geometry.attributes.position.needsUpdate = true; }
  const t = simTime; REEFC.flames.forEach((f, i) => { const k = 0.85 + 0.2 * Math.sin(t * 11 + i * 2.1) + 0.12 * Math.sin(t * 23.7 + i); f.scale.set(0.9 + 0.15 * Math.sin(t * 7 + i), k, 0.9 + 0.15 * Math.cos(t * 9 + i)); });
  REEFC.flashT -= dt;
  if (REEFC.flashT <= 0) { REEFC.flashT = 7 + Math.random() * 13; REEFC.flash = 0.42; REEFC.thunderT = 0.6 + Math.random() * 2.2; }
  if (REEFC.flash > 0) { REEFC.flash -= dt; const k = REEFC.flash > 0.3 || (REEFC.flash < 0.2 && REEFC.flash > 0.1) ? 1 : 0; hemiLight.intensity = REEFC.hemi0 * (1 + 2.6 * k); sunLight.intensity = REEFC.sun0 * (1 + 1.5 * k); if (REEFC.flash <= 0) { hemiLight.intensity = REEFC.hemi0; sunLight.intensity = REEFC.sun0; } }
  if (REEFC.thunderT > 0) { REEFC.thunderT -= dt; if (REEFC.thunderT <= 0 && typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 62, 28, 2.6, 0.3); if (typeof nz === 'function') { nz('lowpass', 260, 2.4, 0.35); nz('lowpass', 900, 0.35, 0.2); } } }
}

// ---------- a rig you can see under ----------
// The ground under the decks used to be drawn as solid walls down to the sea bed, so the platforms looked like land.
// Now only the walkable surfaces are drawn (decks, piers, ramps, docks); the walls between them and the sea bed are
// cut away, and each platform gets a steel slab, legs and bracing underneath instead.
function reefSeeThrough() {
  if (!terrainMesh) return;
  const P = terrainMesh.geometry.attributes.position, a = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) a[i] = P.getY(i) > -5 ? 1 : 0;   // decks, piers, ramps and docks stay; the sea bed and the walls go
  const attr = new THREE.BufferAttribute(a, 1), mat = terrainMesh.material;
  scene.traverse(o => { if (o.isMesh && o.material === mat && o.geometry.attributes.position === P) o.geometry.setAttribute('ralpha', attr); });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float ralpha;\nvarying float vRA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRA = ralpha;');
    sh.fragmentShader = 'varying float vRA;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vRA < 0.97) discard;');
  };
  mat.needsUpdate = true;
}
function buildReefJackets() {
  reefSite(K => {
    const P = K.P, SL = 0x3a4048, LEG = 0xd9a81e, SPL = 0x2a3a30;
    const leg = (x, z, r, top) => { P.cyl(r, r * 1.1, top + 3, LEG, x, (top - 3) / 2, z, 0, 0, 0, 1, 12); P.cyl(r * 1.15, r * 1.15, 4.2, SPL, x, 0.3, z, 0, 0, 0, 1, 12); };   // yellow legs, dark and weedy at the waterline
    for (const r of REEF_RECTS) {
      if (r.carrier) continue;
      const x = r.x, z = r.z, hw = r.hw, hd = r.hd, top = RY - 2.4;
      P.box(hw * 2, 2.4, hd * 2, SL, x, RY - 1.25, z);                                                        // the deck slab
      P.box(hw * 2 - 4, 0.3, hd * 2 - 4, 0x59626b, x, RY - 6.2, z);                                          // the cellar deck, a grating hung underneath
      for (const sv of [-1, 1]) for (let u = -hw + 3; u < hw - 2; u += 5) P.cyl(0.25, 0.25, 3.8, RC.steel, x + u, RY - 4.3, z + sv * (hd - 2.2));   // its hangers
      const lx = [-hw + 3.5, hw - 3.5].concat(hw > 25 ? [0] : []), lz = [-hd + 3.5, hd - 3.5].concat(hd > 25 ? [0] : []);
      for (const a of lx) for (const b of lz) if (Math.abs(a) > 1 || Math.abs(b) > 1) leg(x + a, z + b, hw > 30 ? 2.0 : 1.7, top);
      // cross bracing on the four faces, and two rings of horizontal braces
      for (const sv of [-1, 1]) for (let i = 0; i < lx.length - 1 || (i === 0 && lx.length === 2); i++) { const xs = lx.slice().sort((p, q) => p - q), a = xs[i], b = xs[i + 1]; if (b === undefined) break;
        const zz = z + sv * (hd - 3.5); K.beam(RV(x + a, 1.5, zz), RV(x + b, top - 1, zz), 0.55, LEG); K.beam(RV(x + b, 1.5, zz), RV(x + a, top - 1, zz), 0.55, LEG);
        for (const y of [1.5, top - 1]) K.beam(RV(x + a, y, zz), RV(x + b, y, zz), 0.5, LEG); }
      for (const sv of [-1, 1]) for (let i = 0; i < lz.length - 1; i++) { const zs = lz.slice().sort((p, q) => p - q), a = zs[i], b = zs[i + 1];
        const xx = x + sv * (hw - 3.5); K.beam(RV(xx, 1.5, z + a), RV(xx, top - 1, z + b), 0.55, LEG); K.beam(RV(xx, 1.5, z + b), RV(xx, top - 1, z + a), 0.55, LEG);
        for (const y of [1.5, top - 1]) K.beam(RV(xx, y, z + a), RV(xx, y, z + b), 0.5, LEG); }
      for (let k = 0; k < 4; k++) { const g = new THREE.CylinderGeometry(0.4, 0.4, hw * 1.6, 8); g.rotateZ(Math.PI / 2); P.add(g, k % 2 ? RC.rust : RC.grey, x, RY - 3.6, z - hd * 0.5 + k * hd * 0.33); }   // pipes under the deck
      for (let k = 0; k < 3; k++) P.cyl(0.4, 0.4, RY + 2, RC.rust, x + hw * 0.4 - k * 1.2, RY / 2 - 1.5, z + hd - 6, 0, 0, 0, 1, 8);   // risers down into the sea
    }
    // the piers: a slab on trestles over the water
    for (const [a, b] of PATHS) {
      const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1) continue; const yaw = Math.atan2(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, px = uz, pz = -ux;
      P.box(13.38, 1.8, L, 0x4a5058, (a.x + b.x) / 2, RY - 0.95, (a.z + b.z) / 2, 0, yaw, 0);
      for (let t = 10; t < L - 6; t += 22) {
        const cx = a.x + ux * t, cz = a.z + uz * t; if (reefRect(cx, cz)) continue;
        for (const o of [-5, 5]) leg(cx + px * o, cz + pz * o, 0.8, RY - 1.8);
        K.beam(RV(cx - px * 5, 1, cz - pz * 5), RV(cx + px * 5, RY - 2.6, cz + pz * 5), 0.35, LEG); K.beam(RV(cx + px * 5, 1, cz + pz * 5), RV(cx - px * 5, RY - 2.6, cz - pz * 5), 0.35, LEG);
        P.box(12, 0.7, 1.2, 0x2f353b, cx, RY - 2.2, cz, 0, yaw, 0);
      }
    }
    // the ramps down to the floating docks, and the docks' pontoons
    for (const R of REEF_RAMPS) {
      const yaw = Math.atan2(R.dx, R.dz), L = Math.hypot(46, RY - 0.5), ang = Math.atan2(RY - 0.5, 46);
      const g = new THREE.BoxGeometry(10.2, 0.8, L); g.rotateX(ang); g.rotateY(yaw); P.add(g, 0x4a5058, R.x + R.dx * 23, (RY + 0.5) / 2 - 0.5, R.z + R.dz * 23);
      for (const t of [14, 30]) { const y = lerp(RY, 0.5, t / 46); for (const o of [-4.5, 4.5]) leg(R.x + R.dx * t + R.dz * o, R.z + R.dz * t - R.dx * o, 0.5, y - 0.9); }
      P.box(R.dx ? 28 : 26.8, 1.5, R.dx ? 26.8 : 28, 0x6a5a44, R.x + R.dx * 60, -0.36, R.z + R.dz * 60);
    }
  });
}

// ---------- towers, lifts and zip lines ----------
const REEF_TOWERS = [], REEF_ZIPS = [];
let _rzPrompt = null, _rzTrolley = null;
function reefTower(K, x, z, H, w) {   // a tall lattice tower with a railed deck on top, a lift shaft up its middle and warning lights
  const y0 = RY, top = y0 + H;
  rigTower(K, x, z, w, H, RC.grey, y0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.circ(x + sx * w / 2 * 0.92, z + sz * w / 2 * 0.92, 0.45, top);   // the legs stop you walking through them
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.P.box(0.25, H, 0.25, RC.yellow, x + sx * 1.6, y0 + H / 2, z + sz * 1.6);   // the lift shaft's guide rails
  K.box(x, top, z, 12, 0.6, 12, RC.grey); K.P.box(12.2, 0.12, 12.2, RC.yellow, x, top + 0.62, z);   // the deck on top
  for (const sv of [-1, 1]) { K.box(x, top + 0.6, z + sv * 5.9, 12, 1.1, 0.2, RC.yellow); K.box(x + sv * 5.9, top + 0.6, z, 0.2, 1.1, 12, RC.yellow); }   // its rails
  K.P.box(4.6, 3.2, 4.6, RC.white, x, top + 0.6 + 1.6, z); K.P.box(4.7, 0.3, 4.7, RC.red, x, top + 3.95, z);   // the lift house
  K.P.cyl(0.12, 0.12, 8, RC.dark, x + 2, top + 8, z + 2); K.P.ball(0.6, RC.red, x + 2, top + 12.3, z + 2);
  for (const [sx, sz] of [[-1, -1], [1, 1]]) K.P.ball(0.4, 0xff3a2a, x + sx * 5.9, top + 2.2, z + sz * 5.9);
  K.P.cyl(1.8, 1.8, 0.1, 0x3fdf7a, x, y0 + 0.06, z, 0, 0, 0, 1, 20);   // a green lift pad at the bottom
  return { x, z, y0, top: top + 0.6, H };
}
function buildReefZips() {
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  reefSite(K => {
    const spire = reefTower(K, -16, -9, 60, 9.5); spire.name = 'the Spire'; REEF_TOWERS.push(spire);
    for (const t of TEAMS) { const s = teamSide(t), tw = reefTower(K, -s * 40, s * 350, 40, 6); tw.name = 'the carrier tower'; REEF_TOWERS.push(tw); tw.dest = s > 0 ? { x: -74, z: 182, n: 'A' } : { x: 74, z: -182, n: 'E' }; }
    const lines = [[0, -74, 140, 'A'], [0, 74, 140, 'B'], [0, -74, -140, 'D'], [0, 74, -140, 'E'], [0, -224, -8, 'F'], [0, 224, -8, 'G'], [1, -74, 182, 'A'], [2, 74, -182, 'E']];
    for (const [ti, ex, ez, n] of lines) {
      const T = REEF_TOWERS[ti], dx = ex - T.x, dz = ez - T.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      const a = RV(T.x + ux * 5.6, T.top + 3.0, T.z + uz * 5.6), b = RV(ex, RY + 3.4, ez), L = a.distanceTo(b), sag = L * 0.03;
      const Z = { a, b, L, sag, n, ux, uz, tower: T };
      // the cable: a dark line sagging a little; a gantry arm at the top; a post with a landing pad at the bottom
      let prev = a; for (let i = 1; i <= 16; i++) { const p = reefZipPt(Z, i / 16); K.beam(prev, p, 0.09, RC.dark); prev = p; }
      K.beam(RV(T.x + ux * 4.4, T.top + 0.6, T.z + uz * 4.4), RV(a.x, a.y + 0.6, a.z), 0.3, RC.yellow); K.beam(RV(T.x + ux * 4.4, T.top + 3.6, T.z + uz * 4.4), RV(a.x, a.y + 0.6, a.z), 0.2, RC.yellow);
      K.P.box(0.6, 0.6, 0.6, RC.dark, a.x, a.y + 0.2, a.z);
      const px = ex + ux * 2.4, pz = ez + uz * 2.4; K.box(px, RY, pz, 0.6, 5.0, 0.6, RC.yellow); K.P.box(1.4, 0.4, 1.4, RC.dark, px, RY + 4.9, pz);
      K.P.cyl(2.2, 2.2, 0.08, RC.orange, ex, RY + 0.05, ez, 0, 0, 0, 1, 18);
      REEF_ZIPS.push(Z);
    }
  });
  // the start of each line is lit, so you can find it from the deck
  for (const Z of REEF_ZIPS) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), glowMat); m.position.set(Z.a.x, Z.a.y + 0.9, Z.a.z); m.userData.kept = true; scene.add(m); }
  addEventListener('keydown', reefZipKey, true);
}
function reefZipPt(Z, t) { return RV(lerp(Z.a.x, Z.b.x, t), lerp(Z.a.y, Z.b.y, t) - Z.sag * 4 * t * (1 - t), lerp(Z.a.z, Z.b.z, t)); }
function reefNear() {   // what you can use where you stand: a lift (bottom or top of a tower) or the start of a zip line
  if (!player.alive || player.gv || player.vehicle || player.turret || player.zip || player.reefLift) return null;
  const p = player.pos;
  for (const T of REEF_TOWERS) {
    const d = Math.hypot(p.x - T.x, p.z - T.z);
    if (d < 3.4 && Math.abs(p.y - T.y0) < 2) return { kind: 'up', T, text: `Press E to ride the lift up ${T.name}` };
    if (d < 3.4 && Math.abs(p.y - T.top) < 1.5) return { kind: 'down', T, text: 'Press E to ride the lift back down' };
  }
  for (const Z of REEF_ZIPS) if (Math.hypot(p.x - Z.a.x, p.z - Z.a.z) < 3.2 && Math.abs(p.y - Z.tower.top) < 1.5) return { kind: 'zip', Z, text: `Press E to zip line down to ${Z.n}` };
  return null;
}
function reefZipKey(e) {
  if (!REEF || e.code !== 'KeyE' || e.repeat || !playing) return;
  const n = reefNear(); if (!n) return;
  e.stopImmediatePropagation();
  if (n.kind === 'zip') { player.zip = { Z: n.Z, d: 0, v: 5 }; showMessage(`Wheee! Zip line to ${n.Z.n}`, 2); }
  else { player.reefLift = { T: n.T, k: 0, up: n.kind === 'up' }; showMessage(n.kind === 'up' ? `Going up ${n.T.name}...` : 'Going down...', 2); }
}
function updateReefZips(dt) {
  if (!REEF_ZIPS.length) return;
  if (!_rzPrompt) { _rzPrompt = document.createElement('div'); _rzPrompt.style.cssText = 'position:fixed;left:50%;bottom:28%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,14,22,.78);color:#ffe6a8;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(255,200,90,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(_rzPrompt); }
  const n = playing ? reefNear() : null; _rzPrompt.style.display = n ? 'block' : 'none'; if (n) _rzPrompt.textContent = IS_TOUCH ? n.text.replace('Press E to', 'Tap USE to') : n.text;
  // riding a lift: up or down the middle of the tower
  const L = player.reefLift;
  if (L) {
    L.k = Math.min(1, L.k + dt / (L.T.H / 12)); const T = L.T, y = L.up ? lerp(T.y0, T.top, smooth(0, 1, L.k)) : lerp(T.top, T.y0, smooth(0, 1, L.k));
    player.pos.set(T.x, y + 0.02, T.z); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0);
    if (L.k >= 1 || !player.alive) { player.reefLift = null; if (L.up) { player.pos.set(T.x + 3.6, T.top + 0.05, T.z); showMessage('Walk to a glowing red light at the rail and press E to zip line down', 3.5); } else player.pos.set(T.x + 3.6, T.y0 + 0.05, T.z); }
  }
  // riding a zip line: gravity speeds you up, the brake slows you at the bottom
  const R = player.zip;
  if (!_rzTrolley) { const P = new Part(); P.cyl(0.25, 0.25, 0.18, RC.dark, 0, 0, 0, Math.PI / 2, 0, 0, 1, 12); P.box(0.12, 1.4, 0.12, RC.yellow, 0, -0.75, 0); P.box(0.9, 0.1, 0.1, RC.yellow, 0, -1.45, 0); _rzTrolley = new THREE.Mesh(P.build(), VEH_MAT); _rzTrolley.visible = false; scene.add(_rzTrolley); }
  _rzTrolley.visible = !!R;
  if (R) {
    const Z = R.Z, t = R.d / Z.L, p0 = reefZipPt(Z, Math.max(0, t - 0.01)), p1 = reefZipPt(Z, Math.min(1, t + 0.01)), slope = (p0.y - p1.y) / Math.max(0.01, p0.distanceTo(p1));
    R.v += (9.8 * slope - 0.006 * R.v * R.v) * dt; if (Z.L - R.d < 18) R.v = Math.max(5, R.v - 18 * dt); R.v = clamp(R.v, 4, 34);
    R.d += R.v * dt;
    const p = reefZipPt(Z, Math.min(1, R.d / Z.L));
    player.pos.set(p.x, p.y - 2.6, p.z); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0);
    _rzTrolley.position.copy(p); _rzTrolley.rotation.y = Math.atan2(Z.ux, Z.uz);
    if (R.v > 20) camShake = Math.max(camShake, 0.012);
    if (R.d >= Z.L || !player.alive) { player.zip = null; player.velY = 0; showMessage(`Landed at ${Z.n}!`, 1.5); }
  }
}

// ---------- jet skis and jet boats ----------
Object.assign(VTYPES, {
  jetski: {
    name: 'Jet ski', hp: 220, maxSpeed: 44, accel: 24, turn: 2.4, radius: 1.3, len: 3.2, wid: 1.2, bulletMult: 1, expMult: 1, camDist: 7, boat: true,
    seats: [{ p: [0, 0.95, 0.15], role: 'drive', pose: 'sit', exposed: true }, { p: [0, 1.0, 0.85], role: 'ride', pose: 'sit', exposed: true }],
  },
  jetboat: {
    name: 'Jet boat', hp: 420, maxSpeed: 40, accel: 18, turn: 1.7, radius: 2.4, len: 7.4, wid: 2.6, bulletMult: 0.7, expMult: 1, camDist: 11, boat: true,
    seats: [{ p: [-0.5, 1.0, -0.4], role: 'drive', pose: 'sit', exposed: true }, { p: [0.5, 1.0, -0.4], role: 'ride', pose: 'sit', exposed: true }, { p: [-0.5, 1.0, 1.2], role: 'ride', pose: 'sit', exposed: true }, { p: [0.5, 1.0, 1.2], role: 'ride', pose: 'sit', exposed: true }],
  },
});
const makeVehicleModelReef = makeVehicleModel;
makeVehicleModel = function (type, team) {
  if (type !== 'jetski' && type !== 'jetboat') return makeVehicleModelReef(type, team);
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const out = { g, body, wheels: [] }, p = new Part(), glow = new Part(), WH = 0xf2f4f6, DK = 0x22262c, RX = Math.PI / 2;
  if (type === 'jetski') {
    // a sit-down jet ski: a pointed white hull with a team-coloured top, a long seat, handlebars, the jet nozzle at the back
    p.box(1.1, 0.5, 2.4, WH, 0, 0.35, 0.25); p.add(new THREE.ConeGeometry(0.62, 1.2, 4), WH, 0, 0.35, -1.5, -RX, Math.PI / 4, 0, 1, 1, 0.75);
    p.box(1.12, 0.3, 2.2, P.team, 0, 0.7, 0.2); p.box(0.9, 0.35, 0.9, P.team, 0, 0.85, -0.95, -0.3, 0, 0);
    p.box(0.5, 0.22, 1.4, 0x1a1c20, 0, 0.95, 0.45);                                                         // the seat
    p.box(0.1, 0.4, 0.1, DK, 0, 1.15, -0.6, -0.4, 0, 0); p.box(0.8, 0.07, 0.07, DK, 0, 1.33, -0.68);        // the handlebars
    p.box(0.7, 0.04, 0.4, 0x9fc5e8, 0, 1.05, -1.05, -0.5, 0, 0);                                            // a little windscreen
    p.cyl(0.16, 0.2, 0.3, DK, 0, 0.3, 1.45, RX, 0, 0, 1, 10);                                               // the jet nozzle
    for (const sd of [-1, 1]) p.box(0.06, 0.08, 1.6, WH, sd * 0.58, 0.48, 0.3);
  } else {
    // a low, fast jet boat: a long sharp hull, a team stripe, a wraparound windscreen, four seats and twin jet nozzles
    p.box(2.5, 0.8, 5.4, WH, 0, 0.45, 0.6); p.add(new THREE.ConeGeometry(1.4, 2.6, 4), WH, 0, 0.45, -3.4, -RX, Math.PI / 4, 0, 1, 1, 0.55);
    p.box(2.55, 0.18, 5.4, P.team, 0, 0.72, 0.6); p.box(2.3, 0.06, 4.6, 0x8a6238, 0, 0.88, 0.8);           // stripe, wooden deck
    p.box(2.2, 0.45, 0.08, 0x9fc5e8, 0, 1.2, -1.2, -0.55, 0, 0); for (const sd of [-1, 1]) p.box(0.08, 0.4, 0.8, 0x9fc5e8, sd * 1.1, 1.15, -0.9, 0, sd * 0.4, 0);
    p.box(1.0, 0.6, 0.6, DK, -0.5, 1.15, -0.9); p.add(new THREE.TorusGeometry(0.18, 0.03, 6, 14), DK, -0.5, 1.45, -0.62, -0.5);   // dashboard and wheel
    for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 1.2], [0.5, 1.2]]) { p.box(0.6, 0.18, 0.6, 0x1a1c20, x, 1.0, z); p.box(0.6, 0.5, 0.12, 0x1a1c20, x, 1.3, z + 0.3); }
    for (const sd of [-1, 1]) { p.cyl(0.2, 0.26, 0.4, DK, sd * 0.6, 0.35, 3.45, RX, 0, 0, 1, 10); p.box(0.06, 0.08, 4.8, 0xc0c4ca, sd * 1.22, 1.1, 0.6); }
    glow.ball(0.07, 0x44ff66, 1.2, 1.0, -2.0); glow.ball(0.07, 0xff3b2a, -1.2, 1.0, -2.0);
  }
  const m = new THREE.Mesh(p.build(), VEH_MAT); m.castShadow = true; body.add(m);
  if (glow.pos.length) body.add(new THREE.Mesh(glow.build(), VEH_GLOW));
  g.traverse(o => { if (o.isMesh) o.userData.isVehiclePart = true; });
  scene.add(g);
  return out;
};
