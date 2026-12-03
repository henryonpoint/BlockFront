// ===================== wonders.js : one great landmark on each open land map =====================
// Something huge to see from far off, to climb, and to fight over: a castle keep on the hill in the Green valley, a
// mountain fort on the Snow mountain and above the Dam, a stepped pyramid in the Desert and a ziggurat in Desert
// Combat. Every step is low enough to walk up, so soldiers and players can climb them, and every wall stops bullets.
// Each one is a single mesh (one draw call). The trees and rocks that grew on the spot are cleared.
const WONDER = ({
  green: { kind: 'keep', x: 280, z: 80, r: 36, base: [0x7c846c, 0x747c64, 0x848a72], stone: [0xa9a89e, 0x99988e, 0xb4b2a6], dark: 0x3a3a3c, flag: 0xe8c040 },
  dam: { kind: 'keep', x: 160, z: 60, r: 36, base: [0x7c846c, 0x747c64, 0x848a72], stone: [0xa2a4a4, 0x929698, 0xaeb0ae], dark: 0x34363a, flag: 0xe8e8e8 },
  snow: { kind: 'keep', x: 220, z: -20, r: 36, stone: [0x9aa0aa, 0x8a909c, 0xa6acb6], dark: 0x30343c, flag: 0xd04030, snow: 0xf4f7fa },
  desert: { kind: 'pyramid', x: 120, z: -20, r: 42, stone: [0xdcb877, 0xcfa968, 0xe4c283], dark: 0x6a4a28, flag: 0xe0b030 },
  afghan: { kind: 'ziggurat', x: -100, z: 0, r: 46, stone: [0xc99c64, 0xbb8c57, 0xd3a870], dark: 0x5a3c20, flag: 0xe0b030 },
})[WORLD.map] || null;
function grandDead(x, z) { return !!WONDER && Math.max(Math.abs(x - WONDER.x), Math.abs(z - WONDER.z)) < WONDER.r + 2; }   // the footprint is a square
// A soldier whose way lies straight through the landmark is sent round it by the nearest corner instead. Anyone
// already on it, or heading for something on it (you, for instance), is left alone to climb.
function wonderDetour(p, g) {
  const W = WONDER; if (!W) return null;
  const R = W.r + 1, px = p.x - W.x, pz = p.z - W.z, gx = g.x - W.x, gz = g.z - W.z;
  if ((px > R && gx > R) || (px < -R && gx < -R) || (pz > R && gz > R) || (pz < -R && gz < -R)) return null;
  if (Math.max(Math.abs(gx), Math.abs(gz)) < R || Math.max(Math.abs(px), Math.abs(pz)) < R) return null;
  const hits = (ax, az, bx, bz, r) => {   // does the walk from a to b cross the square of half-size r?
    let t0 = 0, t1 = 1; for (const [a, d] of [[ax, bx - ax], [az, bz - az]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(a) >= r) return false; continue; } let u = (-r - a) / d, v = (r - a) / d; if (u > v) { const t = u; u = v; v = t; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; }
    return true;
  };
  if (!hits(px, pz, gx, gz, R)) return null;
  let best = null, bd = 1e9;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * (R + 3), z = sz * (R + 3); if (Math.hypot(x - px, z - pz) < 4 || hits(px, pz, x, z, R - 0.5)) continue;   /* (not the corner it is standing on) */ const d = Math.hypot(x - px, z - pz) + Math.hypot(gx - x, gz - z); if (d < bd) { bd = d; best = [x, z]; } }
  return best ? new THREE.Vector3(W.x + best[0], 0, W.z + best[1]) : null;
}
function buildWonders() {
  const W = WONDER; if (!W || typeof Part === 'undefined') return;
  for (let i = circles.length - 1; i >= 0; i--) if (grandDead(circles[i].x, circles[i].z)) circles.splice(i, 1);            // the trees and rocks that stood here
  for (const a of colGrid.values()) for (let i = a.length - 1; i >= 0; i--) if (a[i].kind === 'circ' && grandDead(a[i].x, a[i].z)) a.splice(i, 1);
  let seed = 4242 + W.x * 7 + W.z; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // the same stones on every computer
  const P = new Part(), tc = new THREE.Color(), stone = () => tc.setHex(W.stone[Math.floor(rnd() * W.stone.length)]).multiplyScalar(0.95 + rnd() * 0.1).getHex(), cx = W.x, cz = W.z;
  // a block: drawn, and (unless it is only decoration) solid to walk on, bump into and hide behind
  const box = (x, y0, z, w, h, d, c, solid) => {
    P.box(w, h, d, c === undefined ? stone() : c, x, y0 + h / 2, z); if (solid === false) return;
    const bb = { kind: 'box', minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y0, maxY: y0 + h, los: true }; obstacles.push(bb); gridAdd(bb, bb.minX, bb.maxX, bb.minZ, bb.maxZ);
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)) }); b.position.set(x, y0 + h / 2, z); world.addBody(b);
  };
  const STEP = 0.55, TREAD = 0.9;   // low enough to walk up
  let gLo = 1e9, gHi = -1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const h = heightAt(cx + i * W.r / 4, cz + j * W.r / 4); gLo = Math.min(gLo, h); gHi = Math.max(gHi, h); }
  // square steps going down and out from a platform until they are below the lowest ground: you can walk up from any side
  const skirt = (w, top, from, cap, tr) => { tr = tr || TREAD; const n = Math.min(cap || 18, Math.ceil((top - gLo + 0.4) / STEP)); for (let i = from || 0; i < n; i++) { const yt = top - i * STEP, yb = i === n - 1 ? Math.min(yt - STEP, gLo - 1) : yt - STEP; box(cx, yb, cz, w + i * tr * 2, yt - yb, w + i * tr * 2, W.base ? tc.setHex(W.base[Math.floor(rnd() * W.base.length)]).getHex() : undefined); } return w + (n - 1) * tr * 2; };   // (the lowest course goes down into the ground as a footing, so nothing hangs in the air on a slope)
  const flag = (x, y, z, h) => { box(x, y, z, 0.18, h, 0.18, 0x2a2a2a, false); box(x + 1.1, y + h - 1.5, z, 2.2, 1.3, 0.08, W.flag, false); };
  let top = gHi + 0.5, tall = 20;
  if (W.kind === 'pyramid') {
    // a stepped pyramid: thirty-four courses, every one a step you can walk up, a pillared shrine on the summit
    const n = 34; top = gLo + 1 + n * STEP; skirt(9, top, 0, 44, 0.7);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(cx + sx * 3.2, top, cz + sz * 3.2, 0.8, 3.4, 0.8);
    box(cx, top + 3.4, cz, 8.4, 0.6, 8.4); box(cx, top + 4.0, cz, 5.4, 0.6, 5.4, undefined, false); box(cx, top + 4.6, cz, 2.6, 1.0, 2.6, 0xd9b24a, false);
    box(cx, top, cz, 2.2, 1.1, 2.2, W.dark);   // the altar: cover on the summit
    tall = top - gLo + 6;
  } else if (W.kind === 'ziggurat') {
    // three great terraces of mud brick with a long stair up the middle of two sides, and a temple on top
    const S = [52, 35, 18], NS = 9, TH = NS * STEP; let y = gHi + 0.5; skirt(S[0] + 19, y);   // a paved court round the foot, wide enough for the first stair to land on
    for (let k = 0; k < 3; k++) {
      box(cx, y, cz, S[k], TH, S[k]);
      for (let i = -3; i <= 3; i++) if (i) for (const s of [-1, 1]) { box(cx + i * S[k] / 7.4, y, cz + s * (S[k] / 2 + 0.25), 1.6, TH, 0.5, undefined, false); box(cx + s * (S[k] / 2 + 0.25), y, cz + i * S[k] / 7.4, 0.5, TH, 1.6, undefined, false); }   // the buttresses that give a ziggurat its ribbed walls
      for (const s of [-1, 1]) for (let j = 0; j < NS; j++) box(cx, y, cz + s * (S[k] / 2 + (NS - j) * TREAD - TREAD / 2), 6, (j + 1) * STEP, TREAD);   // the stair: each step a solid block
      y += TH;
    }
    box(cx, y, cz - 3.6, 12, 5, 0.9); box(cx - 5.55, y, cz, 0.9, 5, 6.3); box(cx + 5.55, y, cz, 0.9, 5, 6.3); for (const s of [-1, 1]) box(cx + s * 4, y, cz + 3.6, 4, 5, 0.9); box(cx, y + 3.4, cz + 3.6, 4, 1.6, 0.9); box(cx, y + 5, cz, 12.6, 0.6, 8.6);   // the temple: three walls, a doorway, a roof
    flag(cx, y + 5.6, cz, 6); tall = y - gLo + 12; top = y;
  } else {
    // a castle: a stepped mound, a curtain wall you can walk along with a gate in two sides, four corner towers, and a
    // tall keep in the middle with a stair winding up the outside to its roof
    const half = 17, WH = 10 * STEP, TW = 1.8; skirt(41, top, 0, 23, 0.7);
    const wall = (x, z, w, d) => box(x, top, z, w, WH, d);
    for (const s of [-1, 1]) { wall(cx + s * half, cz, TW, half * 2 - 5); for (const t of [-1, 1]) wall(cx + t * (half / 2 + 1.6), cz + s * half, half - 3.2, TW); box(cx, top + 3.6, cz + s * half, 6.4, WH - 3.6, TW); }   // (the lintel over each gate carries the wall-walk across)
    const merlons = (x0, z0, x1, z1, y, n, solidStrip) => { for (let i = 0; i < n; i++) { if (i % 2) continue; const t = (i + 0.5) / n; box(lerp(x0, x1, t), y, lerp(z0, z1, t), Math.abs(x1 - x0) / n * 0.98 + 0.5 * (x0 === x1), 1.0, Math.abs(z1 - z0) / n * 0.98 + 0.5 * (z0 === z1), undefined, false); } };
    for (const s of [-1, 1]) {   // battlements along the outer edge of each wall: a low solid parapet with merlons standing on it
      box(cx + s * (half + TW / 2 - 0.2), top + WH, cz, 0.4, 0.7, half * 2, undefined, true); merlons(cx + s * (half + TW / 2 - 0.2), cz - half, cx + s * (half + TW / 2 - 0.2), cz + half, top + WH + 0.7, 22);
      box(cx, top + WH, cz + s * (half + TW / 2 - 0.2), half * 2, 0.7, 0.4, undefined, true); merlons(cx - half, cz + s * (half + TW / 2 - 0.2), cx + half, cz + s * (half + TW / 2 - 0.2), top + WH + 0.7, 22);
    }
    for (const s of [-1, 1]) for (let j = 0; j < 10; j++) {   // a stair up to the wall-walk on the inside of every wall
      box(cx + s * (half - TW / 2 - 0.8), top, cz - s * 9 + s * (j + 0.5) * TREAD, 1.6, (j + 1) * STEP, TREAD);
      box(cx + s * (4 + (j + 0.5) * TREAD), top, cz - s * (half - TW / 2 - 0.8), TREAD, (j + 1) * STEP, 1.6);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // corner towers
      const tx = cx + sx * half, tz = cz + sz * half; box(tx, top, tz, 6, 10.5, 6); merlons(tx - 3, tz - 2.75, tx + 3, tz - 2.75, top + 10.5, 5); merlons(tx - 3, tz + 2.75, tx + 3, tz + 2.75, top + 10.5, 5); merlons(tx - 2.75, tz - 3, tx - 2.75, tz + 3, top + 10.5, 5); merlons(tx + 2.75, tz - 3, tx + 2.75, tz + 3, top + 10.5, 5);
      box(tx + sx * 3.02, top + 5, tz, 0.1, 1.6, 0.4, W.dark, false); box(tx, top + 5, tz + sz * 3.02, 0.4, 1.6, 0.1, W.dark, false);   // arrow slits
      if (W.snow) box(tx, top + 10.5, tz, 5, 0.25, 5, W.snow, false);
    }
    const K = 5, KH = 27 * STEP; box(cx, top, cz, K * 2, KH, K * 2);   // the keep
    { const R = K + 0.8, L = R * 6, sp = L / 27;   // its stair: 27 steps round three sides (south, east, north), flush to the wall, up to the roof
      for (let j = 0; j < 27; j++) { const a = (j + 0.5) * sp, x = a < R * 2 ? -R + a : a < R * 4 ? R : R - (a - R * 4), z = a < R * 2 ? R : a < R * 4 ? R - (a - R * 2) : -R; box(cx + x, top, cz + z, 1.6, (j + 1) * STEP, 1.6); } }
    for (const s of [-1, 1]) { merlons(cx - K, cz + s * (K - 0.25), cx + K, cz + s * (K - 0.25), top + KH, 9); merlons(cx + s * (K - 0.25), cz - K, cx + s * (K - 0.25), cz + K, top + KH, 9); }
    box(cx, top, cz - K - 0.03, 2.2, 3.2, 0.1, W.dark, false); for (const s of [-1, 1]) box(cx + s * (K + 0.03), top + 8, cz, 0.1, 1.8, 0.5, W.dark, false);   // a door and windows
    box(cx, top + KH, cz, 2.4, 0.9, 2.4, W.dark); flag(cx, top + KH + 0.9, cz, 7); if (W.snow) box(cx, top + KH, cz, K * 2 - 1.2, 0.2, K * 2 - 1.2, W.snow, false);
    tall = top - gLo + KH + 8;
  }
  const mesh = new THREE.Mesh(P.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.kept = true; mesh.userData.settleSkip = true; mesh.userData.wonder = true; scene.add(mesh); solidMeshes.push(mesh);
  if (typeof TALL !== 'undefined') TALL.push({ x: cx, z: cz, hw: W.r * 0.75, hd: W.r * 0.75, top: gLo + tall });   // planes flown by the computer keep clear
  WONDER.top = top; WONDER.roof = W.kind === 'keep' ? top + 27 * STEP : top; WONDER.mesh = mesh;
}
