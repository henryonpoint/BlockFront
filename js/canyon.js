// ===================== canyon.js : Thunder Canyon =====================
// A red-rock canyon system 3.6 km across. Three long canyons run north to south (the wide main one down the middle, with a
// river along its east side, and a narrow one out to the east and to the west), joined by four cross canyons, so a canyon
// run never comes to a dead end. The ground battle is fought on the floor of the main canyon between the two bases; each
// base's air strip lies along a cross canyon, so planes take off straight down it. The flat tops are 100 m above.
const CANYON_RIVER = z => CANYON_X(z) + 150 + 25 * Math.sin(z * 0.012);        // the river: down the east side of the main canyon
const CANYON_ARCHES = [];
// how far (x, z) is outside the nearest canyon floor, in metres (negative: on a floor)
function canyonOpen(x, z) {
  const az = Math.abs(z), sz = z < 0 ? -1 : 1;
  let d = Math.abs(x - CANYON_X(z)) - lerp(205, 245, smooth(760, 620, az));                                   // the main canyon: widest where the battle is
  d = Math.min(d, Math.abs(x - (-1150 + 140 * Math.sin(z * 0.0021 + 1))) - 58, Math.abs(x - (1150 + 140 * Math.sin(z * 0.0021 + 3))) - 58);   // the west and east canyons
  if (Math.abs(x) < 1300) {
    d = Math.min(d, Math.abs(z - sz * (565 + 26 * Math.sin(x * 0.0031) * smooth(330, 520, Math.abs(x - CANYON_X(sz * 565))))) - 62);   // the cross canyons through the bases: dead straight where the air strips are
    d = Math.min(d, Math.abs(z - sz * (1450 + 80 * Math.sin(x * 0.0025 + 1))) - 60);                         // the far cross canyons
  }
  return d;
}
function canyonHeight(x, z) {
  const d = canyonOpen(x, z);
  let floor = 3.4 + (vnoise(x * 0.02 + 5, z * 0.02 - 3) - 0.5) * 2.4 + (vnoise(x * 0.004, z * 0.004 + 9) - 0.5) * 3;   // sand and gravel, gently rolling
  if (Math.abs(x - CANYON_X(z)) < 260) { const rd = Math.abs(x - CANYON_RIVER(z)); if (rd < 18) floor = lerp(-1.45, floor, smooth(5, 18, rd)); }   // 0.85 m deep: boats float, soldiers wade   // the river bed: shallow enough to wade
  if (d <= 0) return floor;
  const top = 104 + (vnoise(x * 0.0035 + 2, z * 0.0035 + 7) - 0.5) * 44 + smooth(0.62, 0.74, vnoise(x * 0.0085 + 20, z * 0.0085 - 11)) * 46;   // the flat tops, with buttes standing on them
  // the walls: three cliffs with a ledge between each, like the layers of rock they are cut through
  let t = smooth(0, 54, d) * 3, k = Math.floor(t); t = (k + smooth(0.18, 0.58, t - k)) / 3;
  return lerp(floor + 1.2, top, Math.min(1, t)) + (vnoise(x * 0.05, z * 0.05) - 0.5) * 3 * smooth(0, 30, d);
}
function terrainColorCanyon(x, z, h, slope) {
  const d = canyonOpen(x, z), n = vnoise(x * 0.03 + 4, z * 0.03 - 6), nf = vnoise(x * 0.17, z * 0.17), c = new THREE.Color();
  if (d <= 2) {   // the floor: pale sand, green along the river, wet gravel in it
    c.setRGB(lerp(0.76, 0.85, n), lerp(0.6, 0.68, n), lerp(0.47, 0.55, n)).multiplyScalar(0.94 + nf * 0.12);
    const rd = Math.abs(x - CANYON_RIVER(z)); if (Math.abs(x - CANYON_X(z)) < 260 && rd < 46) c.lerp(new THREE.Color(0.42, 0.56, 0.26), smooth(46, 16, rd) * (0.55 + 0.4 * n));
    if (h < -0.3) c.lerp(new THREE.Color(0.5, 0.46, 0.38), 0.8);
    if (pathDist(x, z) < 4) c.lerp(new THREE.Color(0.66, 0.52, 0.38), 0.7);
  } else if (slope > 0.5) {   // the cliffs: bands of red, orange, cream and purple rock, the same height all the way round
    const B = [[0.62, 0.26, 0.16], [0.78, 0.4, 0.2], [0.87, 0.66, 0.44], [0.55, 0.28, 0.24], [0.72, 0.34, 0.18], [0.9, 0.74, 0.52]], b = B[Math.floor((h + n * 3) / 15) % 6] || B[0];
    c.setRGB(b[0], b[1], b[2]).multiplyScalar(0.88 + nf * 0.2);
  } else {   // ledges and the flat tops: orange sand with grey-green scrub
    c.setRGB(lerp(0.76, 0.86, n), lerp(0.5, 0.6, n), lerp(0.32, 0.4, n)).multiplyScalar(0.93 + nf * 0.12);
    if (vnoise(x * 0.012 + 30, z * 0.012 + 8) > 0.6) c.lerp(new THREE.Color(0.52, 0.56, 0.36), 0.45);
  }
  return c;
}
// ---------- what stands in the canyon ----------
function buildCanyonExtras() {
  // adobe villages at the points on the floor (the middle one is the biggest)
  if (typeof village === 'function') { village(PD.C, 9, 24, 62); for (const n of ['A', 'B', 'D', 'E']) village(PD[n], 4, 22, 46); village(PD.F, 3, 22, 40); village(PD.G, 3, 22, 40); }
  // natural rock arches: you can walk under them and fly through them (a plane only crashes if it hits the rock itself)
  const arch = (x, z, span, alongX, clear, thick, deep) => {
    const P = new Part(), rock = [0xd0703c, 0xe08a4c, 0xc05a30, 0xe6a060], pil = 26, tc = new THREE.Color();
    let seed = 91 + Math.round(x + z); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const col = () => tc.setHex(rock[Math.floor(rnd() * 4)]).multiplyScalar(0.92 + rnd() * 0.16).getHex();
    const box = (bx, y0, bz, w, h, dd) => {
      P.box(w, h, dd, col(), bx, y0 + h / 2, bz);
      const bb = { kind: 'box', minX: bx - w / 2, maxX: bx + w / 2, minZ: bz - dd / 2, maxZ: bz + dd / 2, minY: y0, maxY: y0 + h, los: true }; obstacles.push(bb); gridAdd(bb, bb.minX, bb.maxX, bb.minZ, bb.maxZ);
    };
    const g0 = Math.min(heightAt(x, z), 6), topY = g0 + clear;
    for (const s of [-1, 1]) {   // a pillar at each end, stepping in towards the top
      const px = alongX ? x + s * (span / 2 + pil / 2) : x, pz = alongX ? z : z + s * (span / 2 + pil / 2);
      for (let i = 0; i < 5; i++) { const w = pil + 10 - i * 2.5, y0 = g0 - 4 + i * (clear + 4) / 5; box(px + (alongX ? s * (i * 1.2) : 0), y0, pz + (alongX ? 0 : s * (i * 1.2)), alongX ? w : deep + 6 - i, (clear + 4) / 5 + 0.2, alongX ? deep + 6 - i : w); }
    }
    const N = 9;   // the span itself: a shallow arc of blocks, thickest where it joins the pillars
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, L = (span + pil) / N + 0.6, rise = (1 - u * u) * span * 0.07, th = thick * (1 + 0.5 * u * u);
      box(alongX ? x + u * (span + pil) / 2 : x, topY + rise - (th - thick) * 0.6, alongX ? z : z + u * (span + pil) / 2, alongX ? L : deep, th, alongX ? deep : L);
    }
    const m = new THREE.Mesh(P.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; m.receiveShadow = true; m.userData.kept = true; m.userData.settleSkip = true; scene.add(m); solidMeshes.push(m);
    TALL.push({ x, z, hw: alongX ? span / 2 + pil : deep, hd: alongX ? deep : span / 2 + pil, top: topY + thick * 1.6 + span * 0.07 + 8 });
    CANYON_ARCHES.push({ x, z, span, alongX, clear, topY });
  };
  // the Thunder Gate: a great arch right across the main canyon north of the blue base, and its twin in the south
  for (const s of [1, -1]) { const z = s * 1010; arch(CANYON_X(z), z, 396, true, 62, 13, 30); }
  // smaller arches across the narrow canyons: harder to thread
  arch(-1150 + 140 * Math.sin(0.0021 * 260 + 1), 260, 104, true, 44, 9, 20); arch(1150 + 140 * Math.sin(0.0021 * -300 + 3), -300, 104, true, 44, 9, 20);
  arch(-560, 565 + 26 * Math.sin(-560 * 0.0031), 110, false, 46, 9, 20); arch(560, -(565 + 26 * Math.sin(560 * 0.0031)), 110, false, 46, 9, 20);
  // gun posts up on the rim over the middle of the battle: missile launchers that can reach planes in the canyon
  if (typeof makeTurret === 'function') for (const [sx, z] of [[-1, 140], [1, -140]]) { let x = CANYON_X(z) + sx * 262; for (let i = 0; i < 30 && heightAt(x, z) < 70; i++) x += sx * 6; makeTurret(x + sx * 8, z, 'launcher', sx > 0 ? -Math.PI / 2 : Math.PI / 2); }
}
// boats on the river by each base (the rest of the vehicles are the usual modern set)
function buildCanyonBoats() {
  if (typeof makeGV !== 'function' || !VTYPES.boat) return;
  for (const t of ['blue', 'red']) { const s = teamSide(t), z = BASES[t].z - s * 60; for (const o of [0, 14]) makeGV('boat', t, CANYON_RIVER(z + s * o), z + s * o, s > 0 ? 0 : Math.PI, WATER_Y + 0.05); }
}
