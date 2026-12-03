// ===================== planes2.js : more aircraft from different eras =====================
// P-38 Lightning (1941, twin booms and two propellers), Me 262 Swallow (1944, the first jet fighter in service),
// F-4 Phantom II (1960s, the big two-seat jet with bent wingtips and drooping tail), SR-71 Blackbird (1966, the fastest
// jet ever flown) and A-10 Warthog (1977, a flying cannon: slow, very tough, and its gun hits hardest of all).
const PROP_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });   // propellers: kept apart from the welded body, so they can spin
function p2Kit(p) {
  const K = {
    // a smooth body from a side profile: [radius, z] pairs from the nose back
    body(prof, sx, sy, col, seg = 16, x = 0, y = 0) { const g = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(Math.max(0.001, r), z)), seg); g.rotateX(Math.PI / 2); p.add(g, col, x, y, 0, 0, 0, 0, sx, sy, 1); },
    // a flat plate (wings, tails) from an outline of [x, z] points, t thick, its middle at height y
    flatG(pts, t) { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, t / 2, 0); return g; },
    flat(pts, y, t, col, x = 0, rz = 0) { p.add(K.flatG(pts, t), col, x, y, 0, 0, 0, rz); },
    sym: half => half.concat(half.slice().reverse().map(([x, z]) => [-x, z])),
    // an upright plate (fins) from an outline of [z, y] points, at side position x, leaned over by rz
    fin(pts, x, t, col, rz = 0) { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y)); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(t / 2, 0, 0); p.add(g, col, x, 0, 0, 0, 0, rz); },
    roundel(x, y, z, r, team, rz = 0) { p.cyl(r, r, 0.03, VC.white, x, y, z, 0, 0, rz, 1, 16); p.cyl(r * 0.62, r * 0.62, 0.035, team, x, y + 0.002, z, 0, 0, rz, 1, 16); },
  };
  return K;
}
function p2Gear(noseZ, mainX, mainZ, strut, door) {   // tricycle landing gear, folded away in flight
  const GP = new Part(), tyre = 0x1a1a1a;
  GP.cyl(0.07, 0.07, 1.15, strut, 0, -0.85, noseZ); GP.cyl(0.24, 0.24, 0.16, tyre, 0, -1.33, noseZ, 0, 0, Math.PI / 2, 1, 12);
  for (const sd of [-1, 1]) { GP.cyl(0.09, 0.09, 1.2, strut, mainX * sd, -0.8, mainZ); GP.cyl(0.32, 0.32, 0.24, tyre, mainX * sd, -1.3, mainZ, 0, 0, Math.PI / 2, 1, 14); if (door) GP.box(0.04, 0.7, 1.1, door, (mainX - 0.3) * sd, -0.55, mainZ); }
  const m = new THREE.Mesh(GP.build(), VEH_MAT); m.castShadow = true; return m;
}
function p2Prop(r, blades, spin, hub) {   // a propeller (blades turn round the z axis) with its spinner
  const p = new Part();
  for (let i = 0; i < blades; i++) { const a = i / blades * Math.PI * 2; p.box(0.2, r, 0.05, 0x24262a, Math.sin(a) * r / 2, Math.cos(a) * r / 2, 0, 0.2, 0, -a); p.box(0.21, 0.16, 0.055, 0xe0c030, Math.sin(a) * (r - 0.08), Math.cos(a) * (r - 0.08), 0, 0.2, 0, -a); }
  p.add(new THREE.ConeGeometry(0.3, 0.75, 12), spin, 0, 0, -0.32, -Math.PI / 2, 0, 0); if (hub) p.cyl(0.31, 0.31, 0.1, hub, 0, 0, 0.05, Math.PI / 2, 0, 0, 1, 12);
  return new THREE.Mesh(p.build(), PROP_MAT);
}
function p2Afterburner(g, spots, k) {   // flames out of the back while the afterburner is on
  const ab = new THREE.Group(); ab.visible = false; g.add(ab);
  const fm = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const cm = new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, y, z] of spots) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.4 * k, 3.2 * k, 10), fm); o.rotation.x = Math.PI / 2; o.position.set(x, y, z + 1.6 * k); ab.add(o);
    const i = new THREE.Mesh(new THREE.ConeGeometry(0.22 * k, 1.6 * k, 8), cm); i.rotation.x = Math.PI / 2; i.position.set(x, y, z + 0.8 * k); ab.add(i);
  }
  g.userData.ab = ab;
}
// everything a plane model has to offer the flight code
function p2Finish(g, geo, gear, propAt, extra) {
  const m = new THREE.Mesh(geo, VEH_MAT); m.castShadow = true; g.add(m);
  if (gear) g.add(gear);
  const prop = new THREE.Object3D(); g.add(prop);
  if (propAt) { prop.position.set(...propAt.pos); prop.add(propAt.mesh); }
  const bomb = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 10), new THREE.MeshLambertMaterial({ color: 0x30343a })); bomb.rotation.x = Math.PI / 2; bomb.position.set(0, -0.7, 0); g.add(bomb);
  const canopy = new THREE.Object3D(); g.add(canopy);
  const gunYaw = new THREE.Group(); gunYaw.position.set(0, 0.6, 2.5); g.add(gunYaw); const gunPitch = new THREE.Group(); gunYaw.add(gunPitch);
  g.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  scene.add(g);
  return Object.assign({ g, prop, bomb, canopy, gunYaw, gunPitch, gear, wings: [] }, extra || {});
}
const GLASS = 0x5f8faa;
// ---- P-38 Lightning ----
function p38Model(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), red = team === 'red';
  const base = red ? 0x5c6442 : 0xb6bbc0, shade = red ? 0x4a5236 : 0x9ca2a8, dark = 0x2a2d31, trim = P.team;
  const geo = vcached('p38' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.05, -3.4], [0.36, -3.1], [0.62, -2.4], [0.72, -1.4], [0.72, 0.4], [0.55, 1.2], [0.3, 1.7]], 1, 1, base, 16, 0, 0.15);   // the pod in the middle: guns in the nose, the pilot behind
    p.ball(1, GLASS, 0, 0.72, -0.9, 0.46, 0.44, 1.1); for (const z of [-1.6, -0.9, -0.2]) p.add(new THREE.TorusGeometry(0.44, 0.03, 5, 12, Math.PI), dark, 0, 0.72, z);
    for (const x of [-0.18, -0.06, 0.06, 0.18]) p.cyl(0.035, 0.035, 0.9, dark, x, 0.25, -3.6, Math.PI / 2);   // four guns and a cannon in the nose
    p.cyl(0.06, 0.06, 1.1, dark, 0, 0.0, -3.7, Math.PI / 2);
    for (const sd of [-1, 1]) {   // the two booms: an engine in front, the tail at the back
      const x = 2.5 * sd;
      K.body([[0.3, -4.0], [0.56, -3.6], [0.66, -2.8], [0.68, -1.5], [0.6, 0.2], [0.42, 2.2], [0.3, 4.6], [0.27, 5.7]], 1, 1.12, base, 14, x, 0);
      p.box(0.32, 0.36, 1.8, shade, x + 0.55 * sd, 0.05, -1.6); p.box(0.3, 0.3, 0.05, dark, x + 0.55 * sd, 0.05, -2.52);   // radiator scoops on the outer sides
      p.box(0.5, 0.18, 1.2, shade, x, 0.62, -0.2);                                                                      // the turbocharger on top
      p.cyl(0.6, 0.6, 0.06, trim, x, 0, -3.25, Math.PI / 2, 0, 0, 1, 14);                                                  // a team band round the cowling
      K.fin([[4.6, 0.2], [6.1, 0.2], [6.2, 1.5], [5.6, 1.8], [4.9, 1.5]], x, 0.12, base); K.fin([[4.8, -0.2], [6.0, -0.2], [5.9, -0.9], [5.2, -0.9]], x, 0.12, base);   // twin fins, above and below each boom
      K.roundel(5.2 * sd, 0.02, -0.9, 0.55, trim);
    }
    K.flat(K.sym([[0.01, -1.8], [7.9, -1.15], [8.0, -0.35], [7.6, -0.15], [0.01, 0.65]]), -0.12, 0.18, base);   // a long straight wing
    for (const sd of [-1, 1]) p.box(2.4, 0.04, 0.4, shade, 5.4 * sd, -0.02, -0.25);
    p.box(5.0, 0.13, 1.4, base, 0, 0.32, 5.45); p.box(5.0, 0.06, 0.4, shade, 0, 0.36, 6.0);                            // the tailplane joining the booms
    p.box(0.16, 0.05, 1.2, trim, 0, 0.82, -0.9);
    return p;
  });
  const propL = p2Prop(1.45, 3, trim, 0x2a2d31), propR = p2Prop(1.45, 3, trim, 0x2a2d31);
  const m = p2Finish(g, geo, p2Gear(-2.6, 2.5, -0.5, 0x9a9ea2, shade), { pos: [-2.5, 0, -4.35], mesh: propL });
  propR.position.set(2.5, 0, -4.35); g.add(propR);
  propR.onBeforeRender = () => { propR.rotation.z = -m.prop.rotation.z; propR.updateMatrix(); propR.matrixWorld.multiplyMatrices(g.matrixWorld, propR.matrix); };   // the right engine turns the other way
  return m;
}
// ---- Me 262 Swallow ----
function me262Model(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), red = team === 'red';
  const base = red ? 0x7d8574 : 0x5d6c80, blot = red ? 0x5c6650 : 0x4a576a, belly = red ? 0xa9b8c4 : 0xb5bec8, dark = 0x26292c;
  const geo = vcached('me262' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.02, -4.7], [0.32, -4.3], [0.56, -3.5], [0.7, -2.3], [0.74, -0.6], [0.62, 1.5], [0.42, 3.4], [0.2, 4.7]], 1, 1.15, base, 3);   // a shark-like body, triangular in section
    K.body([[0.02, -4.6], [0.5, -3.5], [0.66, -2.3], [0.7, -0.6], [0.58, 1.5], [0.38, 3.4], [0.18, 4.6]], 0.98, 0.9, belly, 12, 0, -0.06);
    p.ball(1, GLASS, 0, 0.62, -1.0, 0.42, 0.4, 1.05); p.box(0.04, 0.04, 1.6, dark, 0, 1.02, -1.0);
    for (const [x, z] of [[-0.3, -3.0], [0.25, -1.9], [-0.2, 1.0], [0.3, 2.4]]) p.ball(1, blot, x, 0.38, z, 0.36, 0.2, 0.7);   // mottled camouflage
    for (const x of [-0.16, 0.16]) for (const y of [0.15, 0.32]) p.cyl(0.03, 0.03, 0.4, dark, x, y, -4.55, Math.PI / 2);     // four cannons in the nose
    K.flat(K.sym([[0.3, -1.6], [2.2, -1.25], [6.0, 0.3], [6.05, 0.95], [2.2, 0.8], [0.3, 0.95]]), -0.32, 0.16, base);   // swept wings
    for (const sd of [-1, 1]) {   // the two jet engines slung under the wings
      const x = 2.25 * sd;
      K.body([[0.22, -3.2], [0.5, -3.0], [0.58, -2.2], [0.56, 0.2], [0.4, 1.1], [0.3, 1.4]], 1, 1, base, 14, x, -0.78);
      p.cyl(0.42, 0.42, 0.06, dark, x, -0.78, -3.2, Math.PI / 2, 0, 0, 1, 14); p.add(new THREE.ConeGeometry(0.18, 0.5, 10), 0x9a9ea2, x, -0.78, -3.3, -Math.PI / 2, 0, 0);
      p.cyl(0.24, 0.26, 0.2, dark, x, -0.78, 1.45, Math.PI / 2, 0, 0, 1, 12);
      if (red) { balken(p, 1.0, 4.2 * sd, -0.22, 0.25); balken(p, 0.8, 0.72 * sd, 0.15, 1.4, 0, 0, sd * -Math.PI / 2 + sd * 0.15); }
      else K.roundel(4.2 * sd, -0.22, 0.25, 0.5, P.team);
    }
    K.flat(K.sym([[0.2, 3.3], [2.0, 3.85], [2.05, 4.35], [0.2, 4.45]]), 0.32, 0.1, base);
    K.fin([[3.0, 0.4], [4.4, 0.4], [4.75, 1.85], [4.15, 1.95]], 0, 0.1, base);
    p.box(0.12, 0.42, 0.3, P.team, 0, 1.45, 4.35);
    if (red) p.cyl(0.36, 0.48, 0.5, 0xd8b23a, 0, 0.02, -3.7, Math.PI / 2, 0, 0, 1.15, 12);   // a yellow nose band
    return p;
  });
  const m = p2Finish(g, geo, p2Gear(-3.2, 1.3, -0.4, 0x9a9ea2, base), null);
  return m;
}
// ---- F-4 Phantom II ----
function f4Model(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), red = team === 'red';
  const base = red ? 0x7f878f : 0x9c8a62, c2 = red ? 0x6b737b : 0x4f5a36, c3 = red ? 0x8e969e : 0x3c4430, belly = red ? 0xb4bac0 : 0xb9bcb2, dark = 0x23262a;
  const geo = vcached('f4' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.02, -7.2], [0.3, -6.6], [0.5, -5.6], [0.66, -4.2], [0.8, -2.6], [0.95, -1.0], [1.0, 1.5], [0.86, 3.6], [0.6, 5.2], [0.55, 5.6]], 1.25, 0.9, base, 16);
    K.body([[0.02, -7.1], [0.5, -5.6], [0.78, -2.6], [0.92, -1.0], [0.96, 1.5], [0.8, 3.6], [0.55, 5.2]], 1.2, 0.75, belly, 14, 0, -0.1);
    p.ball(1, GLASS, 0, 0.7, -3.3, 0.5, 0.42, 1.9); for (const z of [-4.6, -3.4, -2.2]) p.add(new THREE.TorusGeometry(0.5, 0.035, 5, 12, Math.PI), dark, 0, 0.7, z);   // two seats under a long canopy
    for (const [x, z, s] of [[0.5, -2.0, 0.6], [-0.6, 0.5, 0.7], [0.4, 2.6, 0.5], [-0.3, 4.2, 0.4]]) p.ball(1, (z > 0 ? c3 : c2), x, 0.62, z, s, 0.15, s * 1.6);   // camouflage
    for (const sd of [-1, 1]) {
      p.box(0.62, 0.95, 2.8, base, sd * 1.18, -0.08, -1.3); p.box(0.5, 0.85, 0.06, dark, sd * 1.18, -0.08, -2.72); p.box(0.07, 1.0, 1.0, belly, sd * 0.86, -0.08, -2.4);   // big square intakes with splitter plates
      // the wing: a flat inner part, and an outer panel bent up at 12 degrees
      p.add(K.flatG([[0, -1.6 + 0], [2.7, 0.6], [2.7, 2.3], [0, 2.6]].map(([x, z]) => [x * sd, z]), 0.16), base, 0.9 * sd, -0.3, 0);
      p.add(K.flatG([[0, 0.6], [2.4, 2.2], [2.4, 2.75], [0, 2.3]].map(([x, z]) => [x * sd, z]), 0.12), base, 3.6 * sd, -0.3, 0, 0, 0, sd * 0.21);
      p.add(K.flatG([[0, 4.3], [2.3, 5.6], [2.3, 6.2], [0, 6.0]].map(([x, z]) => [x * sd, z]), 0.1), base, 0.6 * sd, 0.15, 0, 0, 0, -sd * 0.4);   // tailplanes drooping down at 23 degrees
      p.cyl(0.38, 0.42, 0.9, 0x5a5e62, 0.55 * sd, -0.12, 5.6, Math.PI / 2, 0, 0, 1, 14); p.cyl(0.32, 0.32, 0.05, dark, 0.55 * sd, -0.12, 6.07, Math.PI / 2, 0, 0, 1, 14);
      K.roundel(2.9 * sd, -0.2, 1.6, 0.45, P.team);
      for (const z of [-0.2, 1.6]) { p.cyl(0.13, 0.13, 2.4, 0xd8dade, 2.5 * sd, -0.7, z, Math.PI / 2); p.add(new THREE.ConeGeometry(0.13, 0.4, 8), 0xd8dade, 2.5 * sd, -0.7, z - 1.4, -Math.PI / 2, 0, 0); }   // missiles under the wings
    }
    K.fin([[2.8, 0.6], [5.3, 0.6], [5.9, 2.5], [5.2, 2.55]], 0, 0.12, base);
    p.box(0.14, 0.35, 0.8, P.team, 0, 2.15, 5.3);
    p.cyl(0.42, 0.42, 3.0, 0xc0c4c8, 0, -0.95, -0.2, Math.PI / 2, 0, 0, 1, 12);   // a drop tank under the belly
    return p;
  });
  const m = p2Finish(g, geo, p2Gear(-4.8, 1.6, 1.2, 0x9a9ea2, base), null);
  p2Afterburner(g, [[-0.55, -0.12, 6.1], [0.55, -0.12, 6.1]], 1.0);
  return m;
}
// ---- SR-71 Blackbird ----
function sr71Model(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group();
  const black = 0x15161a, gloss = 0x1d1f24, edge = 0x101114, dark = 0x050506;
  const geo = vcached('sr71' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.01, -11.0], [0.2, -10.0], [0.42, -8.0], [0.6, -5.5], [0.68, -2.0], [0.68, 3.0], [0.5, 6.5], [0.3, 8.0]], 1.15, 0.72, gloss, 14);
    K.flat(K.sym([[0.25, -10.4], [1.1, -6.2], [2.3, -2.7], [3.0, -1.2], [6.2, 3.3], [6.2, 4.6], [3.3, 5.0], [1.0, 6.8], [0.25, 7.8]]), -0.05, 0.12, black);   // the chines blending into a delta wing
    p.ball(1, 0x2e3a48, 0, 0.42, -7.0, 0.36, 0.3, 1.1); p.ball(1, 0x2e3a48, 0, 0.44, -5.6, 0.34, 0.26, 0.7);
    for (const sd of [-1, 1]) {   // the two huge engines, each with a cone sticking out of its intake
      const x = 3.25 * sd;
      p.add(new THREE.ConeGeometry(0.5, 2.0, 14), 0x2a2c30, x, 0, -5.8, -Math.PI / 2, 0, 0);
      K.body([[0.62, -5.0], [0.86, -4.2], [0.92, -2.0], [0.92, 3.0], [0.82, 4.6], [0.72, 5.2]], 1, 1, black, 16, x, 0);
      p.cyl(0.6, 0.6, 0.05, dark, x, 0, 5.22, Math.PI / 2, 0, 0, 1, 14);
      K.fin([[2.4, 0.7], [4.4, 0.7], [5.1, 3.1], [3.9, 3.1]], x, 0.1, black, sd * 0.26);   // a fin on each engine, leaning in
      p.box(0.06, 0.03, 4.0, P.team, x, 0.93, 0.5);
    }
    p.box(0.1, 0.03, 9, P.team, 0, 0.5, -1.5);   // a thin team stripe down the spine
    for (const sd of [-1, 1]) p.box(0.9, 0.025, 0.45, 0xe8e8e8, 1.8 * sd, 0.03, 2.2);
    return p;
  });
  const m = p2Finish(g, geo, p2Gear(-6.4, 2.0, 1.4, 0x9a9ea2, black), null);
  p2Afterburner(g, [[-3.25, 0, 5.3], [3.25, 0, 5.3]], 1.5);
  return m;
}
// ---- A-10 Warthog ----
function a10Model(team) {
  const P = VPAINT[team] || VPAINT.blue, g = new THREE.Group(), red = team === 'red';
  const base = red ? 0x6f6a5c : 0x6f767c, shade = red ? 0x5e5a4e : 0x5d6368, belly = red ? 0x8c8676 : 0x868d93, dark = 0x23262a;
  const geo = vcached('a10' + team, () => {
    const p = new Part(), K = p2Kit(p);
    K.body([[0.05, -6.0], [0.45, -5.6], [0.76, -4.6], [0.9, -3.0], [0.9, 0.8], [0.72, 3.0], [0.42, 5.2], [0.3, 5.8]], 1.0, 1.05, base, 12);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; p.cyl(0.035, 0.035, 1.3, dark, Math.sin(a) * 0.12, -0.42 + Math.cos(a) * 0.12, -6.4, Math.PI / 2); }   // the seven-barrel cannon poking out of the nose
    p.ball(1, GLASS, 0, 0.84, -3.4, 0.52, 0.5, 0.95); p.box(0.05, 0.05, 1.6, dark, 0, 1.33, -3.4);
    for (const sd of [-1, 1]) {   // a shark mouth on the nose
      p.box(0.05, 0.36, 1.5, 0xa81818, 0.66 * sd, -0.32, -4.9, 0, 0, -0.45 * sd);
      for (let i = 0; i < 7; i++) p.add(new THREE.ConeGeometry(0.07, 0.2, 4), VC.white, 0.7 * sd, -0.2, -5.45 + i * 0.2, Math.PI, 0, -0.45 * sd);
      p.cyl(0.12, 0.12, 0.04, VC.white, 0.72 * sd, 0.3, -5.0, 0, 0, Math.PI / 2 + 0.35 * sd, 1, 10); p.cyl(0.06, 0.06, 0.05, VC.black, 0.74 * sd, 0.29, -5.03, 0, 0, Math.PI / 2 + 0.35 * sd, 1, 8);
    }
    K.flat(K.sym([[0.6, -1.5], [4.0, -1.25], [8.4, -0.85], [8.4, 0.55], [4.0, 0.85], [0.6, 1.0]]), -0.38, 0.22, base);   // long straight wings, low on the body
    for (const sd of [-1, 1]) {
      p.box(0.7, 0.6, 2.2, shade, 2.6 * sd, -0.72, -0.5);                                                               // the pods the wheels fold into
      p.box(0.18, 0.75, 1.4, shade, 1.2 * sd, 0.55, 2.4); p.cyl(0.64, 0.6, 3.0, base, 1.3 * sd, 1.15, 2.6, Math.PI / 2, 0, 0, 1, 14);   // the engines, high on the back, out of the way of debris
      p.cyl(0.5, 0.5, 0.06, dark, 1.3 * sd, 1.15, 1.08, Math.PI / 2, 0, 0, 1, 14); p.cyl(0.42, 0.5, 0.3, dark, 1.3 * sd, 1.15, 4.2, Math.PI / 2, 0, 0, 1, 14);
      K.fin([[4.3, -0.5], [5.7, -0.5], [5.9, 1.8], [4.8, 1.9]], 2.75 * sd, 0.12, base);                                  // twin fins at the ends of the tailplane
      for (const x of [4.6, 6.2]) { p.cyl(0.22, 0.22, 1.6, 0x5a6048, x * sd, -0.85, -0.3, Math.PI / 2); p.add(new THREE.ConeGeometry(0.22, 0.4, 8), 0x5a6048, x * sd, -0.85, -1.3, -Math.PI / 2, 0, 0); }   // bombs under the wings
      K.roundel(6.0 * sd, -0.25, -0.2, 0.45, P.team);
    }
    p.box(5.6, 0.12, 1.2, base, 0, 0.45, 5.0); p.box(5.6, 0.05, 0.36, shade, 0, 0.5, 5.55);
    p.box(1.2, 0.04, 6, belly, 0, -0.95, -1.0);
    p.box(0.16, 0.04, 1.6, P.team, 0, 1.4, -1.6);
    return p;
  });
  const m = p2Finish(g, geo, p2Gear(-4.2, 2.6, -0.3, 0x9a9ea2, shade), null);
  return m;
}
Object.assign(PLANE_KINDS, {
  p38: { name: 'P-38 Lightning', spd: 1.05, hp: 400, bombs: 2, regen: 20, model: team => p38Model(team) },
  me262: { name: 'Me 262 Swallow', spd: 1.35, hp: 330, bombs: 1, regen: 22, model: team => me262Model(team) },
  f4: { name: 'F-4 Phantom II', spd: 1.7, hp: 500, bombs: 3, regen: 14, model: team => f4Model(team) },
  sr71: { name: 'SR-71 Blackbird', spd: 2.8, hp: 360, bombs: 0, regen: 999, model: team => sr71Model(team) },
  a10: { name: 'A-10 Warthog', spd: 1.15, hp: 950, bombs: 4, regen: 10, gunMul: 2.2, model: team => a10Model(team) },
});
// the jets among them get the head-up display, radar, guided missiles and afterburner of the other modern jets
const isFighterJet0 = isFighterJet;
isFighterJet = function (k) { return isFighterJet0(k) || k === 'f4' || k === 'sr71' || k === 'a10'; };
// the A-10's cannon: fires faster and hits much harder than any other plane's guns
const planeGuns0 = planeGuns;
planeGuns = function (pl, shooter, accurate) {
  if (pl.kind === 'a10' && !pl.gunMul) pl.gunMul = 2.2;
  planeGuns0(pl, shooter, accurate);
  if (pl.kind === 'a10') { pl.gunT = 0.045; if (typeof tn === 'function' && typeof actx !== 'undefined' && actx && camera.position.distanceTo(pl.pos) < 120) tn('sawtooth', 70, 45, 0.06, 0.1); }
};
