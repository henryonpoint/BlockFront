// ===================== reef.js : Iron Reef =====================
// A storm at sea. Each team's base is an aircraft carrier; between them stands a cluster of seven oil platforms joined by
// piers. Everything you can walk on is a deck or a pier, 12 m above the water: step off the edge and you are swimming.
// Jets and helicopters fly from the carriers, boats wait at a floating dock off each one, and a destroyer and a submarine
// lie further out. Rain, a dark sky, and lightning.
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
  }
}
// rain round the camera, the flames on the flare booms, and lightning with thunder a moment after
function updateReef(dt) {
  const R = REEFC.rain;
  if (R) { const a = R.geometry.attributes.position.array, c = camera.position; for (let i = 0; i < a.length; i += 6) { let x = a[i], y = a[i + 1] - dt * 34, z = a[i + 2]; x += dt * 5; if (y < c.y - 12) y += 44; if (y > c.y + 34) y -= 44; if (x < c.x - 40) x += 80; if (x > c.x + 40) x -= 80; if (z < c.z - 40) z += 80; if (z > c.z + 40) z -= 80; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x + 0.25; a[i + 4] = y - 1.5; a[i + 5] = z; } R.geometry.attributes.position.needsUpdate = true; }
  const t = simTime; REEFC.flames.forEach((f, i) => { const k = 0.85 + 0.2 * Math.sin(t * 11 + i * 2.1) + 0.12 * Math.sin(t * 23.7 + i); f.scale.set(0.9 + 0.15 * Math.sin(t * 7 + i), k, 0.9 + 0.15 * Math.cos(t * 9 + i)); });
  REEFC.flashT -= dt;
  if (REEFC.flashT <= 0) { REEFC.flashT = 7 + Math.random() * 13; REEFC.flash = 0.42; REEFC.thunderT = 0.6 + Math.random() * 2.2; }
  if (REEFC.flash > 0) { REEFC.flash -= dt; const k = REEFC.flash > 0.3 || (REEFC.flash < 0.2 && REEFC.flash > 0.1) ? 1 : 0; hemiLight.intensity = REEFC.hemi0 * (1 + 2.6 * k); sunLight.intensity = REEFC.sun0 * (1 + 1.5 * k); if (REEFC.flash <= 0) { hemiLight.intensity = REEFC.hemi0; sunLight.intensity = REEFC.sun0; } }
  if (REEFC.thunderT > 0) { REEFC.thunderT -= dt; if (REEFC.thunderT <= 0 && typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 62, 28, 2.6, 0.3); if (typeof nz === 'function') { nz('lowpass', 260, 2.4, 0.35); nz('lowpass', 900, 0.35, 0.2); } } }
}
