// ===================== moonforts.js : walk-in fortresses and outposts on the Moon =====================
// Each team has two crawlers: moving fortresses 64 m long on four huge track units. Walk up the ramp at the back into
// the hall, take the stairs to the top deck, and man a weapon station with E: laser turrets on the corners, missile
// launchers on the sides, a plasma bomb launcher at the back, a space mortar console in the hall (it opens the map:
// click where the shells should land), and the bridge at the front where you drive it (W/S speed, A/D steer, the
// mouse swings the camera round). Driven through a strip mine its blade scrapes up helium-3 to sell at a refinery.
// Nobody aboard? It trundles round its side of the crater on its own and its turrets shoot at enemies.
// Each team also has two outposts: fixed bunkers you can walk into, with the same kinds of stations on the roof.
// Forts and outposts are spawn points too. Floors, walls and riders work like the warships' decks (ships.js) but
// on land, in this file, so the naval maps are untouched. Online, the host moves the crawlers and everyone sees it.
const FORTS = [];
const FORT_H1 = 6, FORT_H2 = 13;   // the hall floor and the top deck, above the crawler's base
let _fortHooks = false, _fortPrompt = null;
// u runs forward along the fort, v to its right (the same convention as the warships)
function fortBasis(f) { return { fx: -Math.sin(f.yaw), fz: -Math.cos(f.yaw), rx: Math.cos(f.yaw), rz: -Math.sin(f.yaw) }; }
function fortLocal(f, x, z) { const b = fortBasis(f), dx = x - f.x, dz = z - f.z; return { u: dx * b.fx + dz * b.fz, v: dx * b.rx + dz * b.rz }; }
function fortWorld(f, u, v) { const b = fortBasis(f); return { x: f.x + b.fx * u + b.rx * v, z: f.z + b.fz * u + b.rz * v }; }
function fortFloor(f, u, v, fy) {
  let best = -Infinity;
  for (const d of f.decks) {
    if (u < d.u0 || u > d.u1 || v < d.v0 || v > d.v1) continue;
    let y = d.y;
    if (d.ramp) { const t = clamp((u - d.u0) / (d.u1 - d.u0), 0, 1); y = lerp(d.ya, d.yb, t); }
    y += f.baseY;
    if (y <= fy + 0.9 && y > best) best = y;
  }
  return best;
}
function fortUnder(x, z, fy) {
  for (const f of FORTS) {
    if (!f.alive || Math.abs(x - f.x) > f.R || Math.abs(z - f.z) > f.R) continue;
    const { u, v } = fortLocal(f, x, z), fl = fortFloor(f, u, v, fy);
    if (fl > -Infinity) return { f, fl, u, v };
  }
  return null;
}
function installFortHooks() {
  if (_fortHooks) return; _fortHooks = true;
  const _g = groundAt;
  groundAt = function (x, z, y) { const b = _g(x, z, y); if (y === undefined || !FORTS.length) return b; const h = fortUnder(x, z, y); return h ? Math.max(b, h.fl) : b; };
  const _p = pushOut;
  pushOut = function (pos, r, feetY) {
    let floor = _p(pos, r, feetY);
    for (const f of FORTS) {
      if (!f.alive || Math.abs(pos.x - f.x) > f.R + 2 || Math.abs(pos.z - f.z) > f.R + 2) continue;
      let { u, v } = fortLocal(f, pos.x, pos.z), moved = false; const fy = feetY - f.baseY;
      for (const w of f.walls) {
        if (fy >= w.y1 - 0.65 || fy + 1.7 < w.y0) continue;
        if (u < w.u0 - r || u > w.u1 + r || v < w.v0 - r || v > w.v1 + r) continue;
        const a = u - (w.u0 - r), b = (w.u1 + r) - u, c = v - (w.v0 - r), d = (w.v1 + r) - v, mn = Math.min(a, b, c, d);
        if (mn === a) u = w.u0 - r; else if (mn === b) u = w.u1 + r; else if (mn === c) v = w.v0 - r; else v = w.v1 + r;
        moved = true;
      }
      if (moved) { const wp = fortWorld(f, u, v); pos.x = wp.x; pos.z = wp.z; }
      const h = fortUnder(pos.x, pos.z, feetY); if (h) floor = Math.max(floor, h.fl);
    }
    return floor;
  };
  // at a station the click fires the station, not your own gun
  const _fw = fireWeapon;
  fireWeapon = function () { if (player.fortSt || player.launchRide) return; return _fw.apply(this, arguments); };
  // a blast that lands on a fort damages it (the host keeps the score)
  const _ex = explosion;
  explosion = function (pos, radius, power, attacker, dmg = 130, ghost = false) {
    const r = _ex.apply(this, arguments);
    if (!ghost && (!net.active || net.isHost)) for (const f of FORTS) {
      if (!f.alive || f.nodmg || (attacker && attacker.team === f.team)) continue;
      const { u, v } = fortLocal(f, pos.x, pos.z);
      if (Math.abs(u) < f.L / 2 + radius && Math.abs(v) < f.B / 2 + radius && pos.y > f.baseY - 4 && pos.y < f.baseY + f.top + 4) fortDamage(f, dmg * 0.55);
    }
    return r;
  };
  // spawn choices: your team's forts and outposts
  const _rsc = renderSpawnChoices;
  renderSpawnChoices = function () {
    // the game's own list would reset a choice it doesn't know (a fort) back to 'Best spot', so keep it across that
    const keep = player.spawnPref, fk = keep && keep.startsWith('F:') ? FORTS[+keep.slice(2)] : null;
    _rsc.apply(this, arguments);
    if (fk && fk.alive && fk.team === player.team) { player.spawnPref = keep; for (const c of $('spawnPick').querySelectorAll('.chip')) c.classList.remove('on'); }
    const box = $('spawnPick');
    FORTS.forEach((f, i) => {
      if (f.team !== player.team || !f.alive) return;
      const k = 'F:' + i, b = document.createElement('div'); b.className = 'chip' + (player.spawnPref === k ? ' on' : ''); b.textContent = f.label;
      b.addEventListener('click', () => { player.spawnPref = k; renderSpawnChoices(); }); box.appendChild(b);
    });
  };
  const _dp = deployPlayer;
  deployPlayer = function () {
    const pref = player.spawnPref, f = pref && pref.startsWith('F:') ? FORTS[+pref.slice(2)] : null;
    if (f && (!f.alive || f.team !== player.team)) player.spawnPref = 'auto';
    const r = _dp.apply(this, arguments);
    if (f && f.alive && f.team === player.team && player.alive) {
      const p = fortWorld(f, f.spawn.u, f.spawn.v); player.pos.set(p.x, f.baseY + f.spawn.y + 0.1, p.z); player.velY = 0; player.yaw = f.yaw;
      showMessage(`${f.label}: weapon stations are marked. Walk up to one and press E`, 3);
    }
    return r;
  };
  addEventListener('keydown', fortKey, true);
}

// ---------- the models ----------
function fortGlass() { return 0x10202c; }
// the forts' own material: like the vehicles', but its shaded sides never go black (white walls stay light grey)
let _fortMat = null;
let _fortHit = null;
function fortHitMat() { if (!_fortHit) _fortHit = new THREE.MeshBasicMaterial({ visible: false }); return _fortHit; }
function fortMat() { if (!_fortMat) { _fortMat = VEH_MAT.clone(); _fortMat.emissive = new THREE.Color(0x3c4148); } return _fortMat; }
function fortTurretHead(kind, team) {   // a station's moving part: yaw group > pitch group > barrels
  const yaw = new THREE.Group(), pitch = new THREE.Group(); yaw.add(pitch);
  const P = new Part(), W = 0xe8ebef, D = 0x24272c, T = (VPAINT[team] || VPAINT.blue).team, G = new Part();
  if (kind === 'laser') {
    P.box(1.6, 1.0, 1.8, W, 0, 0, 0.2); P.box(1.62, 0.2, 1.82, T, 0, 0.35, 0.2);
    for (const s of [-0.35, 0.35]) { P.cyl(0.12, 0.12, 3.2, D, s, 0.05, -1.9, Math.PI / 2, 0, 0, 1, 10); G.cyl(0.1, 0.1, 0.05, 0x7af0ff, s, 0.05, -3.52, Math.PI / 2, 0, 0, 1, 10); }
  } else if (kind === 'missile') {
    P.box(2.4, 1.6, 2.2, W, 0, 0.2, 0); P.box(2.42, 0.2, 2.22, T, 0, 0.9, 0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { P.cyl(0.28, 0.28, 0.1, D, -0.75 + i * 0.75, -0.15 + j * 0.7, -1.12, Math.PI / 2, 0, 0, 1, 10); G.cyl(0.12, 0.12, 0.05, 0xff6a3a, -0.75 + i * 0.75, -0.15 + j * 0.7, -1.16, Math.PI / 2, 0, 0, 1, 8); }
  } else if (kind === 'plasma') {
    P.box(2.2, 1.2, 2.2, W, 0, 0, 0.3); P.cyl(0.6, 0.75, 3.6, D, 0, 0.3, -1.6, Math.PI / 2, 0, 0, 1, 14); P.cyl(0.78, 0.78, 0.4, T, 0, 0.3, -0.2, Math.PI / 2, 0, 0, 1, 14);
    G.cyl(0.5, 0.5, 0.05, 0xb08cff, 0, 0.3, -3.42, Math.PI / 2, 0, 0, 1, 14);
  }
  const m = new THREE.Mesh(P.build(), fortMat()); m.castShadow = true; pitch.add(m);
  if (G.pos.length) pitch.add(new THREE.Mesh(G.build(), VEH_GLOW));
  return { yaw, pitch };
}
// a crawler (big = true) or an outpost bunker. Built in local space: x = u (forward), z = v (to the right), y up from the base
function buildFort(kind, x, z, yaw, team, label) {
  // crawler: the fortress; dozer: a mining dozer the size of a building (it moves too); outpost: a fixed bunker with
  // weapons; hab: a habitat block anyone can walk into (no weapons, can't be destroyed)
  const dozer = kind === 'dozer', hab = kind === 'hab', crawler = kind === 'crawler' || dozer;
  const L = dozer ? 50 : crawler ? 64 : hab ? 30 : 36, B = dozer ? 26 : crawler ? 34 : hab ? 24 : 30, H1 = dozer ? 5 : crawler ? FORT_H1 : 0.6, H2 = dozer ? 11 : crawler ? FORT_H2 : 7.5;
  const f = { kind, label, team, x, z, yaw, L, B, H1, H2, top: crawler ? 21 : 9, home: { x, z, yaw }, decks: [], walls: [], stations: [], heads: [], speed: 0, throttle: 0, turn: 0,
    hp: crawler ? 9000 : 6000, maxHp: crawler ? 9000 : 6000, nodmg: hab, wheels: [], alive: true, he: 0, R: Math.hypot(L / 2 + 20, B / 2) + 2, baseY: 0, fixed: !crawler, wp: 0, owner: { team, name: label, isFort: true } };
  f.baseY = fortGround(f, x, z, yaw);
  const g = new THREE.Group(); g.userData.settleSkip = true; g.userData.kept = true; scene.add(g); f.g = g;
  const P = new Part(), GL = new Part(), W = dozer ? 0xe8b23a : 0xeef1f4, W2 = dozer ? 0xd29a28 : 0xd3d9e0, W3 = dozer ? 0x8a8f96 : 0xb4bcc6, D = 0x22252a, D2 = 0x30343a, T = (VPAINT[team] || VPAINT.blue).team || 0x5ad0ff, GLOW = 0x5ad0ff;
  const hw = B / 2;
  if (crawler) {
    // four huge track units, the belly between them, and the blade at the front
    for (const sv of [-1, 1]) for (const k of (dozer ? [] : [0, 1])) {
      const v = sv * (hw - 2.5 - k * 7.2), len = L - 6;
      P.box(len, 7.4, 5.6, D, 0, 2.2, v); P.box(len + 0.2, 0.5, 5.7, 0x16181b, 0, 6.0, v);
      for (let i = 0; i < 9; i++) P.cyl(2.0, 2.0, 5.7, D2, -len / 2 + 3 + i * (len - 6) / 8, 0.6, v, Math.PI / 2, 0, 0, 1, 14);
      P.box(len - 2, 0.6, 5.72, T, 0, 4.9, v);
    }
    P.box(L - 8, 4, 10, W3, 0, 4, 0);   // the belly
    if (dozer) for (const sv of [-1, 1]) { P.box(L - 4, 3.2, 1, W3, 0, 3.4, sv * (hw - 0.5)); P.box(L - 4, 0.5, 1.02, T, 0, 4.6, sv * (hw - 0.5)); }   // side skirts down between the wheels
    // the blade: a curved plate across the whole front, hollow side forward, drawn as an arc and stretched across the width
    { const sh = new THREE.Shape(), N = 10, pts = []; for (let i = 0; i <= N; i++) { const a = -0.9 + i * 1.6 / N; pts.push([Math.cos(a) * 5 - 5, Math.sin(a) * 5 + 3]); }
      pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); for (let i = N; i >= 0; i--) sh.lineTo(pts[i][0] + 0.8, pts[i][1]); sh.closePath();
      const bl = new THREE.ExtrudeGeometry(sh, { depth: B + 4, bevelEnabled: false }); bl.translate(0, 0, -(B + 4) / 2); bl.scale(-1, 1, 1); P.add(bl, dozer ? 0x6a7078 : 0xe2a52a, L / 2 + 4.5, 0, 0); } P.box(1.2, 0.8, B + 4, D, L / 2 + 8.7, -1.2, 0); for (let i = -8; i <= 8; i++) P.box(1.0, 1.0, 1.2, D, L / 2 + 9.2, -1.6, i * 2.1);
    for (const sv of [-1, 1]) P.box(9, 1.6, 1.6, D, L / 2, 2.4, sv * (hw - 3), 0, 0, -0.2);
  } else {
    P.box(L + 2, 1.2, B + 2, D2, 0, -0.1, 0);   // the outpost's footing
  }
  // the hall: floor, walls with a window band, a big door at the back
  const IN = new Part(); IN.box(L - 2.4, 0.5, B - 2.4, 0x59616b, 0, H1 - 0.24, 0); for (let u = -L / 2 + 4; u < L / 2 - 2; u += 4) IN.box(0.08, 0.02, B - 3, 0x434a53, u, H1 + 0.02, 0);   // the hall floor (unlit: no sunlight inside)
  for (const sv of [-1, 1]) { P.box(L, H2 - H1, 1.2, W, 0, (H1 + H2) / 2, sv * (hw - 0.6)); P.box(L - 6, 1.4, 1.22, fortGlass(), 0, H1 + 4.2, sv * (hw - 0.6)); GL.box(L - 6, 0.12, 1.24, GLOW, 0, H1 + 3.4, sv * (hw - 0.6)); P.box(L, 0.6, 1.24, T, 0, H2 - 0.9, sv * (hw - 0.6)); }
  P.box(1.2, H2 - H1, B, W, L / 2 - 0.6, (H1 + H2) / 2, 0);
  for (const sv of [-1, 1]) P.box(1.2, H2 - H1, hw - 5, W, -L / 2 + 0.6, (H1 + H2) / 2, sv * (5 + (hw - 5) / 2));
  P.box(1.2, H2 - H1 - 6, 10, W, -L / 2 + 0.6, H2 - (H2 - H1 - 6) / 2, 0);   // over the door
  GL.box(0.1, 0.2, 10, 0xffc040, -L / 2 - 0.05, H1 + 6.2, 0);
  // the top deck, with a hole over the stairs, and a parapet round it
  const S = crawler ? { u0: 4, u1: 20, v0: hw - 6.5, v1: hw - 1.2 } : { u0: -6, u1: 8, v0: hw - 5.5, v1: hw - 1.2 };
  for (const [u0, u1, v0, v1] of [[-L / 2, S.u0, -hw, hw], [S.u1, L / 2, -hw, hw], [S.u0, S.u1, -hw, S.v0], [S.u0, S.u1, S.v1, hw]]) { P.box(u1 - u0, 0.6, v1 - v0, W2, (u0 + u1) / 2, H2 - 0.3, (v0 + v1) / 2); f.decks.push({ u0, u1, v0, v1, y: H2 }); }
  for (const sv of [-1, 1]) { P.box(L, 1.1, 0.4, W, 0, H2 + 0.55, sv * (hw - 0.2)); f.walls.push({ u0: -L / 2, u1: L / 2, v0: sv > 0 ? hw - 0.4 : -hw, v1: sv > 0 ? hw : -hw + 0.4, y0: H2, y1: H2 + 1.1 }); }
  P.box(0.4, 1.1, B, W, -L / 2 + 0.2, H2 + 0.55, 0); f.walls.push({ u0: -L / 2, u1: -L / 2 + 0.4, v0: -hw, v1: hw, y0: H2, y1: H2 + 1.1 });
  GL.box(L, 0.08, 0.42, GLOW, 0, H2 + 1.12, hw - 0.2); GL.box(L, 0.08, 0.42, GLOW, 0, H2 + 1.12, -hw + 0.2);
  // the stairs inside, up the right-hand wall
  { const len = S.u1 - S.u0, rise = H2 - H1, sl = new THREE.BoxGeometry(Math.hypot(len, rise), 0.4, S.v1 - S.v0); sl.rotateZ(Math.atan2(rise, len)); P.add(sl, W3, (S.u0 + S.u1) / 2, (H1 + H2) / 2, (S.v0 + S.v1) / 2); for (let i = 1; i < 12; i++) GL.box(0.12, 0.05, S.v1 - S.v0 - 0.4, GLOW, S.u0 + len * i / 12, H1 + rise * i / 12 + 0.22, (S.v0 + S.v1) / 2); }
  f.decks.push({ u0: S.u0, u1: S.u1, v0: S.v0, v1: S.v1, ramp: 'u', ya: H1, yb: H2 });
  // the hall floor, and the ramp (or the step) up to the door
  f.decks.push({ u0: -L / 2 + 0.3, u1: L / 2 - 0.3, v0: -hw + 1.2, v1: hw - 1.2, y: H1 });
  const RL = crawler ? 20 : 6;
  f.decks.push({ u0: -L / 2 - RL, u1: -L / 2 + 1.2, v0: -4.8, v1: 4.8, ramp: 'u', ya: crawler ? -2.6 : -1.2, yb: H1 });
  { const ya = crawler ? -2.6 : -1.2, sl = new THREE.BoxGeometry(Math.hypot(RL + 1.2, H1 - ya), 0.5, 9.6); sl.rotateZ(Math.atan2(H1 - ya, RL + 1.2)); P.add(sl, W3, -L / 2 - RL / 2 + 0.6, (H1 + ya) / 2 - 0.2, 0); for (const sv of [-1, 1]) GL.box(RL, 0.1, 0.1, 0xffc040, -L / 2 - RL / 2 + 0.6, (H1 + ya) / 2 + 0.15, sv * 4.75, 0, 0, Math.atan2(H1 - ya, RL + 1.2)); }
  // the hall's walls and the solid hull under it, for anyone on the ground or inside
  f.walls.push({ u0: -L / 2, u1: L / 2, v0: -hw, v1: hw, y0: -5, y1: H1 });
  for (const sv of [-1, 1]) f.walls.push({ u0: -L / 2, u1: L / 2, v0: sv > 0 ? hw - 1.2 : -hw, v1: sv > 0 ? hw : -hw + 1.2, y0: H1, y1: H2 });
  f.walls.push({ u0: L / 2 - 1.2, u1: L / 2, v0: -hw, v1: hw, y0: H1, y1: H2 });
  for (const sv of [-1, 1]) f.walls.push({ u0: -L / 2, u1: -L / 2 + 1.2, v0: sv > 0 ? 5 : -hw, v1: sv > 0 ? hw : -5, y0: H1, y1: H2 });
  // inside: ceiling lights, consoles, crates, a big team emblem on the floor
  for (let u = -L / 2 + 6; u < L / 2 - 4; u += 8) GL.box(3, 0.1, 1.2, 0xe8fbff, u, H2 - 0.65, -hw / 2);
  for (let u = -L / 2 + 8; u < L / 2 - 8; u += 12) { P.box(1.6, 1.0, 0.8, D2, u, H1 + 0.5, -hw + 2.2); GL.box(1.4, 0.5, 0.05, GLOW, u, H1 + 1.0, -hw + 2.62); }
  for (const [u, v] of [[-L / 2 + 4, -hw + 3], [-L / 2 + 5.5, -hw + 3], [-L / 2 + 4, -hw + 4.5]]) P.box(1.3, 1.3, 1.3, W2, u, H1 + 0.65, v);
  P.cyl(4, 4, 0.05, T, 0, H1 + 0.03, 0, 0, 0, 0, 1, 6);
  // the bridge at the front of the top deck (crawlers only), with its own walls and a doorway at the back
  if (crawler) {
    const b0 = L / 2 - (dozer ? 13 : 15), b1 = L / 2 - 1, bh = dozer ? 6 : 7;
    P.box(b1 - b0, bh, 1, W, (b0 + b1) / 2, H2 + bh / 2, -8.5); P.box(b1 - b0, bh, 1, W, (b0 + b1) / 2, H2 + bh / 2, 8.5); P.box(1, bh, 18, W, b1 - 0.5, H2 + bh / 2, 0);
    for (const sv of [-1, 1]) P.box(1, bh, 6.5, W, b0 + 0.5, H2 + bh / 2, sv * 5.75);
    P.box(1, bh - 3, 5, W, b0 + 0.5, H2 + 3 + (bh - 3) / 2, 0);
    P.box(b1 - b0 + 1, 0.6, 18, W2, (b0 + b1) / 2, H2 + bh + 0.3, 0); P.box(b1 - b0 - 2, 2.0, 18.1, fortGlass(), (b0 + b1) / 2 + 0.5, H2 + 4.6, 0); P.box(1.05, 2.0, 16, fortGlass(), b1 - 0.5, H2 + 4.6, 0);
    GL.box(b1 - b0, 0.12, 18.2, GLOW, (b0 + b1) / 2, H2 + 3.4, 0);
    P.box(2.4, 1.0, 1.2, D2, b1 - 3, H2 + 0.5, 0); GL.box(2.2, 0.6, 0.05, GLOW, b1 - 3, H2 + 1.05, -0.62);   // the helm console
    for (let i = 0; i < 3; i++) P.cyl(0.1, 0.1, 6 - i * 1.5, W3, (b0 + b1) / 2 - 3 + i * 3, H2 + bh + 3, 0);   // masts
    GL.ball(0.4, 0xff3a2a, (b0 + b1) / 2 - 3, H2 + bh + 6.2, 0);
    f.walls.push({ u0: b0, u1: b1, v0: -9, v1: -8, y0: H2, y1: H2 + bh }, { u0: b0, u1: b1, v0: 8, v1: 9, y0: H2, y1: H2 + bh }, { u0: b1 - 1, u1: b1, v0: -9, v1: 9, y0: H2, y1: H2 + bh });
    f.walls.push({ u0: b0, u1: b0 + 1, v0: -9, v1: -2.5, y0: H2, y1: H2 + bh }, { u0: b0, u1: b0 + 1, v0: 2.5, v1: 9, y0: H2, y1: H2 + bh });
    f.decks.push({ u0: b0, u1: b1, v0: -9, v1: 9, y: H2 + bh + 0.6 });
    f.stations.push({ kind: 'helm', u: b1 - 4.6, v: 0, y: H2, name: 'Drive the fortress' });
    if (dozer) for (const sv of [-1, 1]) { P.cyl(0.6, 0.6, 7, D, -L / 2 + 8, H2 + 3.5, sv * 6); P.cyl(0.7, 0.7, 0.4, 0x111111, -L / 2 + 8, H2 + 7.1, sv * 6); }   // exhaust stacks
  } else if (hab) {
    // a habitat: two domes on the roof, a big window band all round, a mast
    for (const [u, v, r] of [[-6, -4, 5], [7, 3, 4]]) { P.add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), W, u, H2, v); GL.cyl(r * 0.9, r * 0.9, 0.08, GLOW, u, H2 + 0.6, v, 0, 0, 0, 1, 18); f.walls.push({ u0: u - r * 0.8, u1: u + r * 0.8, v0: v - r * 0.8, v1: v + r * 0.8, y0: H2, y1: H2 + r }); }
    P.cyl(0.2, 0.35, 14, W3, -L / 2 + 3, H2 + 7, -hw + 3); GL.ball(0.35, 0xff3a2a, -L / 2 + 3, H2 + 14.3, -hw + 3);
  } else {
    // an outpost has a lookout dome on the roof and a radio mast
    P.add(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), W, L / 2 - 8, H2, -hw + 7); P.box(10, 1.4, 0.2, fortGlass(), L / 2 - 8, H2 + 2.4, -hw + 2.1);
    P.cyl(0.2, 0.35, 16, W3, -L / 2 + 4, H2 + 8, hw - 4); GL.ball(0.35, 0xff3a2a, -L / 2 + 4, H2 + 16.3, hw - 4);
    f.walls.push({ u0: L / 2 - 13, u1: L / 2 - 3, v0: -hw + 2, v1: -hw + 12, y0: H2, y1: H2 + 5 });
  }
  // the weapon stations
  const st = (kind, u, v, y, name) => {
    f.stations.push({ kind, u, v, y, name });
    if (kind === 'laser' || kind === 'missile' || kind === 'plasma') {
      P.cyl(1.2, 1.5, 0.8, D2, u, y + 0.4, v, 0, 0, 0, 1, 12); GL.cyl(1.25, 1.25, 0.06, GLOW, u, y + 0.82, v, 0, 0, 0, 1, 16);
      const h = fortTurretHead(kind, team); h.yaw.position.set(u, y + 1.9, v); g.add(h.yaw); f.heads.push(h); f.stations[f.stations.length - 1].head = h;
    } else if (kind === 'mortar') { P.box(1.6, 1.1, 1.0, D2, u, y + 0.55, v); GL.box(1.4, 0.7, 0.05, 0xffc040, u, y + 1.15, v + (v < 0 ? 0.52 : -0.52)); }
  };
  if (dozer) {
    st('laser', L / 2 - 17, -hw + 3.5, H2, 'Laser turret'); st('laser', L / 2 - 17, hw - 3.5, H2, 'Laser turret');
    st('missile', -L / 2 + 5, -hw + 4, H2, 'Missile launcher');
    f.spawn = { u: -L / 2 + 6, v: 0, y: H1 };
  } else if (hab) {
    f.spawn = { u: 0, v: 0, y: H1 };
  } else if (crawler) {
    st('laser', L / 2 - 20, -hw + 4, H2, 'Laser turret'); st('laser', L / 2 - 20, hw - 4, H2, 'Laser turret');
    st('laser', -L / 2 + 5, -hw + 4, H2, 'Laser turret'); st('laser', -L / 2 + 5, hw - 4, H2, 'Laser turret');
    st('missile', -8, -hw + 4, H2, 'Missile launcher'); st('missile', -8, hw - 10, H2, 'Missile launcher');
    st('plasma', -L / 2 + 5, 0, H2, 'Plasma bomb launcher');
    st('mortar', -4, -hw + 2.2, H1, 'Space mortar');
    f.spawn = { u: -L / 2 + 8, v: 6, y: H1 };
  } else {
    st('laser', L / 2 - 4, hw - 4, H2, 'Laser turret'); st('laser', -L / 2 + 4, -hw + 4, H2, 'Laser turret');
    st('missile', -L / 2 + 10, hw - 9, H2, 'Missile launcher'); st('plasma', 4, -hw + 4, H2, 'Plasma bomb launcher');
    st('mortar', L / 2 - 4, -hw + 2.2, H1, 'Space mortar');
    f.spawn = { u: 0, v: 0, y: H1 };
  }
  for (const s of f.stations) if (s.head) f.walls.push({ u0: s.u - 1.4, u1: s.u + 1.4, v0: s.v - 1.4, v1: s.v + 1.4, y0: s.y, y1: s.y + 1.2 });
  if (dozer) {   // the mega dozer rolls on six giant wheels
    const WR = 5.2, tire = new THREE.CylinderGeometry(WR, WR, 4, 26), hubG = new THREE.CylinderGeometry(2.2, 2.2, 4.1, 14), lugG = new THREE.BoxGeometry(0.5, 4.06, 1.0);
    tire.rotateX(Math.PI / 2); hubG.rotateX(Math.PI / 2); lugG.rotateX(Math.PI / 2);
    const tm = new THREE.MeshLambertMaterial({ color: 0x232528 }), hm = new THREE.MeshLambertMaterial({ color: 0xc9d0d8, emissive: 0x2a2e33 });
    for (const u of [-f.L / 2 + 9, 0, f.L / 2 - 11]) for (const sv of [-1, 1]) {
      const w = new THREE.Group(); w.add(new THREE.Mesh(tire, tm)); w.add(new THREE.Mesh(hubG, hm));
      for (let i = 0; i < 14; i++) { const lug = new THREE.Mesh(lugG, tm); const a = i / 14 * Math.PI * 2; lug.position.set(Math.cos(a) * WR, Math.sin(a) * WR, 0); lug.rotation.z = a; w.add(lug); }   // tread lugs round the rim
      w.position.set(u, WR - 0.8, sv * (hw + 2.3)); w.children.forEach(o => o.castShadow = true); g.add(w); f.wheels.push(w);
      f.walls.push({ u0: u - WR, u1: u + WR, v0: sv > 0 ? hw + 0.2 : -hw - 4.4, v1: sv > 0 ? hw + 4.4 : -hw - 0.2, y0: -2, y1: 2 * WR - 1 });
    }
    f.R = Math.hypot(f.L / 2 + 20, hw + 5) + 2;
  }
  const m = new THREE.Mesh(P.build(), fortMat()); m.castShadow = true; m.receiveShadow = true; g.add(m); f.mesh = m;
  g.add(new THREE.Mesh(GL.build(), VEH_GLOW)); g.add(new THREE.Mesh(IN.build(), VEH_GLOW));
  // invisible boxes for shots to hit: every wall and deck (the detailed model would be far too slow to test against)
  const HM = fortHitMat(); f.hit = [];
  for (const w of f.walls) { const b = new THREE.Mesh(new THREE.BoxGeometry(w.u1 - w.u0, w.y1 - w.y0, w.v1 - w.v0), HM); b.position.set((w.u0 + w.u1) / 2, (w.y0 + w.y1) / 2, (w.v0 + w.v1) / 2); g.add(b); f.hit.push(b); }
  for (const d of f.decks) if (!d.ramp) { const b = new THREE.Mesh(new THREE.BoxGeometry(d.u1 - d.u0, 0.5, d.v1 - d.v0), HM); b.position.set((d.u0 + d.u1) / 2, d.y - 0.25, (d.v0 + d.v1) / 2); g.add(b); f.hit.push(b); }
  placeFort(f); FORTS.push(f);
  return f;
}
// the base height: the highest ground under the tracks (so it never sinks into a hill), and it can only change slowly
function fortGround(f, x, z, yaw) {
  const t = { x, z, yaw }; let hi = -Infinity;
  for (const u of [-f.L / 2, 0, f.L / 2]) for (const v of [-f.B / 2, 0, f.B / 2]) { const p = fortWorld(t, u, v); hi = Math.max(hi, heightAt(p.x, p.z)); }
  return hi - (f.fixed ? 0.3 : 0.6);
}
function placeFort(f) { f.g.position.set(f.x, f.baseY, f.z); f.g.rotation.set(0, f.yaw + Math.PI / 2, 0); f.g.visible = f.alive; }
function fortDamage(f, d) {
  if (!f.alive) return;
  f.hp -= d;
  if (f.hp <= 0) { f.hp = 0; fortDestroyed(f); }
}
function fortDestroyed(f) {
  f.alive = false; f.deadT = 45; f.speed = 0;
  for (let i = 0; i < 8; i++) { const p = fortWorld(f, rand(-f.L / 2, f.L / 2), rand(-f.B / 2, f.B / 2)); setTimeout(() => fxExplosion(new THREE.Vector3(p.x, f.baseY + rand(3, 14), p.z), 9), i * 160); }
  playAt('boom', new THREE.Vector3(f.x, f.baseY + 8, f.z), 2);
  if (player.fortSt && player.fortSt.f === f) leaveFortStation();
  showMessage(`${teamName(f.team)} ${f.kind === 'crawler' ? 'fortress' : 'outpost'} destroyed!`, 3);
}

// ---------- stations ----------
function stationWorld(f, s) { const p = fortWorld(f, s.u, s.v); return new THREE.Vector3(p.x, f.baseY + s.y, p.z); }
function nearStation() {
  if (!player.alive || player.gv || player.vehicle || player.turret) return null;
  for (const f of FORTS) {
    if (!f.alive || f.team !== player.team || Math.abs(player.pos.x - f.x) > f.R || Math.abs(player.pos.z - f.z) > f.R) continue;
    for (const s of f.stations) { const w = stationWorld(f, s), d = Math.hypot(player.pos.x - w.x, player.pos.z - w.z); if (d < (s.head ? 3.2 : 2.6) && Math.abs(player.pos.y - w.y) < 1.4) return { f, s }; }
  }
  return null;
}
function fortKey(e) {
  if (!MOON || e.code !== 'KeyE' || e.repeat || !playing) return;
  if (player.fortSt) { leaveFortStation(); e.stopImmediatePropagation(); return; }
  const n = nearStation(); if (!n) return;
  e.stopImmediatePropagation();
  if (n.s.kind === 'helm' && net.active && !net.isHost) { showMessage('Online, only the host can drive the fortresses. Man a weapon station instead', 2.5); return; }
  if (FORTS.some(f => f.stations.some(s => s.user && s.user !== player && s === n.s))) { showMessage('Someone is already on that station', 1.5); return; }
  player.fortSt = { f: n.f, s: n.s, t: 0 }; n.s.user = player;
  if (n.s.kind === 'helm') { n.f.driver = player; showMessage('Driving the fortress: W/S speed, A/D steer, the mouse swings the camera. E to step away', 4); }
  else if (n.s.kind === 'mortar') openFortMortar(n.f, n.s);
  else showMessage(`${n.s.name}: aim with the mouse, click to fire. E to step away`, 3);
}
function leaveFortStation() {
  const fs = player.fortSt; if (!fs) return;
  fs.s.user = null; if (fs.f.driver === player) fs.f.driver = null;
  player.fortSt = null; if (fs.s.head) fs.s.head.yaw.visible = true;
  const w = stationWorld(fs.f, fs.s), b = fortBasis(fs.f); player.pos.set(w.x - b.fx * 1.6, w.y + 0.1, w.z - b.fz * 1.6); player.velY = 0;
}
function openFortMortar(f, s) {
  openTopView({
    mode: 'mortar', span: 700, maxSpan: 1400, maxR: 900, minR: 40, blast: 14,
    ammoText: () => (s.cool > 0 ? 'loading...' : 'ready') + '   (space mortar: no limit)',
    onPick: p => {
      if (s.cool > 0) { tvFlash('Loading...'); return true; }
      s.cool = 1.1;
      const from = stationWorld(f, s), d = Math.hypot(p.x - from.x, p.z - from.z), spread = 1 + d * 0.012;
      SFX.mortar(1); camShake = Math.max(camShake, 0.05);
      for (let i = 0; i < 6; i++) smokePuff(from.clone().add(new THREE.Vector3(rand(-1, 1), 6 + i * 0.6, rand(-1, 1))), 0xcfd4dc, 0.6, 1.6, 1.6);
      mortarQ.push({ x: p.x + rand(-spread, spread), z: p.z + rand(-spread, spread), t: 2.2 + d / 140, whistled: false, blast: 14, dmg: 220 });
      return true;   // stay on the map for the next shot (Esc or the close button to go back)
    },
  });
}
// where the station aims: straight out of your view
function fortAimDir() { const d = new THREE.Vector3(); camera.getWorldDirection(d); return d; }
function fortFire(f, s, dir, owner, auto) {
  const head = s.head; if (!head) return;
  const base = stationWorld(f, s); base.y += 1.9;
  const o = base.clone().addScaledVector(dir, 3.8);
  if (s.kind === 'laser') {
    s.cool = auto ? 0.32 : 0.11; s.side = -(s.side || 1);
    const r = new THREE.Vector3(-dir.z, 0, dir.x).normalize(); o.addScaledVector(r, 0.35 * s.side);
    const d2 = dir.clone(); if (auto) { d2.x += rand(-0.02, 0.02); d2.y += rand(-0.015, 0.015); d2.z += rand(-0.02, 0.02); d2.normalize(); }
    spawnRocket(o, d2, owner, { speed: 380, dmg: 55, radius: 2.4, shell: true });
    burst(o, 3, 0x7af0ff, 4, 0.15, 0.1); playAt('mg', o, 0.6);
  } else if (s.kind === 'missile') {
    s.cool = auto ? 7 : 2.6;
    for (let i = 0; i < 4; i++) { const d2 = dir.clone(); d2.x += rand(-0.06, 0.06); d2.y += rand(0.02, 0.08); d2.z += rand(-0.06, 0.06); d2.normalize(); spawnRocket(o.clone().add(new THREE.Vector3(rand(-0.6, 0.6), rand(-0.3, 0.3), rand(-0.6, 0.6))), d2, owner, { speed: 70, homing: true, dmg: 170, radius: 8 }); }
    burst(o, 10, 0xff9a5a, 6, 0.3, 0.2);
  } else if (s.kind === 'plasma') {
    s.cool = auto ? 6 : 1.8;
    spawnBall(o, dir.clone().multiplyScalar(62), owner, { type: 'grenade', r: 0.55, mass: 6, fuse: 3.4, color: 0x2e7d32, radius: 15, dmg: 280, power: 60, craterR: 10 });
    burst(o, 14, 0xb08cff, 6, 0.3, 0.3); camShake = Math.max(camShake, auto ? 0 : 0.04);
  }
}

// ---------- each frame ----------
function updateForts(dt) {
  if (!FORTS.length) return;
  if (!FORTS.inSolid) { FORTS.inSolid = true; for (const f of FORTS) solidMeshes.push(...f.hit); }   // shots stop on the walls and decks (simple boxes, so it stays quick)
  const host = !net.active || net.isHost;
  for (const f of FORTS) {
    for (const s of f.stations) if (s.cool > 0) s.cool -= dt;
    if (!f.alive) {
      if (host && (f.deadT -= dt) <= 0) { f.alive = true; f.hp = f.maxHp; f.x = f.home.x; f.z = f.home.z; f.yaw = f.home.yaw; f.baseY = fortGround(f, f.x, f.z, f.yaw); f.he = 0; }
      placeFort(f); continue;
    }
    if (host && !f.fixed) fortDrive(f, dt);
    if (host && !f.nodmg) fortAuto(f, dt);
    placeFort(f);
  }
  fortPlayer(dt);
}
function fortDrive(f, dt) {
  let thr = 0, steer = 0;
  if (f.driver === player) { thr = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 0.5 : 0); steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0); }
  else if (!f.driver && f.mine) {   // a mining dozer with nobody at the helm: push along the mine, back up, push again
    const M = f.mine, b = fortBasis(f), endF = M.x + Math.sign(b.fx || 1) * (M.w / 2 - f.L / 2 - 8), endB = M.x - Math.sign(b.fx || 1) * (M.w / 2 - f.L / 2 - 8);
    if (f.backing) { thr = -0.45; if ((f.x - endB) * Math.sign(b.fx || 1) < 1) f.backing = false; }
    else { thr = 0.4; if ((endF - f.x) * Math.sign(b.fx || 1) < 1) f.backing = true; }
    steer = clamp(wrapAngle(f.home.yaw - f.yaw) * 2, -1, 1);
  }
  else if (!f.driver) {   // nobody at the helm: roam its side of the crater slowly between a few spots
    const W = f.route[f.wp % f.route.length], dx = W.x - f.x, dz = W.z - f.z, d = Math.hypot(dx, dz);
    if (d < 40) f.wp++;
    const want = Math.atan2(-dx, -dz), err = wrapAngle(want - f.yaw);
    steer = clamp(err * 2, -1, 1); thr = Math.abs(err) > 0.6 ? 0.15 : 0.5;
    if (f.stuckT > 0) { f.stuckT -= dt; thr = -0.4; steer = 0.6; }
  }
  f.throttle += (thr - f.throttle) * Math.min(1, dt * 0.8);
  f.speed += (f.throttle * 7 - f.speed) * Math.min(1, dt * 0.5);
  f.turn += (steer * 0.16 * clamp(0.3 + Math.abs(f.speed) / 4, 0, 1) - f.turn) * Math.min(1, dt * 1.5);
  if (Math.abs(f.speed) < 0.02 && Math.abs(f.turn) < 0.001) return;
  const b = fortBasis(f), nx = f.x + b.fx * f.speed * dt, nz = f.z + b.fz * f.speed * dt, ny = f.yaw + f.turn * dt;
  // stay inside the crater and off cliffs and other forts
  let ok = !outside(nx, nz, f.L / 2 + 20);
  const t = { x: nx, z: nz, yaw: ny };
  if (ok) { let lo = Infinity, hi = -Infinity; for (const [u, v] of [[f.L / 2 + 6, 0], [f.L / 2, -f.B / 2], [f.L / 2, f.B / 2], [-f.L / 2, -f.B / 2], [-f.L / 2, f.B / 2]]) { const p = fortWorld(t, u, v), h = heightAt(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (hi - lo > 13) ok = false; }
  if (ok) for (const o of FORTS) if (o !== f && o.alive && Math.hypot(o.x - nx, o.z - nz) < (f.L + o.L) / 2 + 6) ok = false;
  if (!ok) { f.speed *= -0.3; if (!f.driver) f.stuckT = 3; else if (f.driver === player) showMessage('The fortress cannot go that way', 1); return; }
  const want = fortGround(f, nx, nz, ny), dy = clamp(want - f.baseY, -3 * dt, 3 * dt);
  fortMove(f, nx - f.x, nz - f.z, ny - f.yaw, dy);
  // the blade scrapes up helium-3 in a strip mine
  if (Math.abs(f.speed) > 1 && f.he < 300 && typeof MOON_MINES !== 'undefined' && MOON_MINES.some(M => Math.abs(f.x - M.x) < M.w / 2 + 6 && Math.abs(f.z - M.z) < M.d / 2 + 10)) {
    const was = Math.floor(f.he / 100); f.he = Math.min(300, f.he + dt * 14);
    if (Math.random() < dt * 6) { const p = fortWorld(f, f.L / 2 + 8, rand(-f.B / 2, f.B / 2)); smokePuff(new THREE.Vector3(p.x, f.baseY + 1, p.z), 0x9a9a96, 2.5, 2, 2); }
    if (f.driver === player && Math.floor(f.he / 100) > was) showMessage(`Helium-3 hold ${Math.floor(f.he / 3)}% full${f.he >= 300 ? ': take it to a refinery' : ''}`, 2.5);
  }
  if (f.he >= 10 && typeof MOONC !== 'undefined' && MOONC.refs && MOONC.refs.some(r => Math.hypot(f.x - r.x, f.z - r.z) < 90)) {
    if (f.driver === player) { const pay = Math.round(f.he) * 5; addMoney(pay, 'helium-3'); showMessage(`Helium-3 delivered to the refinery: +$${pay}`, 3); }
    f.he = 0;
  }
}
// move a fort and everyone standing on it (like moveShip, plus the height)
function fortMove(f, dx, dz, dyaw, dy) {
  const c = Math.cos(-dyaw), sn = Math.sin(-dyaw);
  const carry = p => { const rx = p.x - f.x, rz = p.z - f.z; p.x = f.x + rx * c - rz * sn + dx; p.z = f.z + rx * sn + rz * c + dz; p.y += dy; };
  const on = (p, y) => { const h = fortUnder(p.x, p.z, y + 0.3); return h && h.f === f && y < h.fl + 1.2; };
  for (const ch of chars) if (ch.alive && !ch.gv && !ch.vehicle && on(ch.pos, ch.pos.y)) { carry(ch.pos); if (ch.isPlayer) { if (!player.fortSt || player.fortSt.s.kind !== 'helm') player.yaw -= dyaw; } else if (ch.heading !== undefined) ch.heading -= dyaw; }
  f.x += dx; f.z += dz; f.yaw += dyaw; f.baseY += dy;
  if (f.wheels.length) { const b = fortBasis(f), ds = dx * b.fx + dz * b.fz; for (const w of f.wheels) w.rotation.z -= ds / 5.2; }   // the giant wheels turn as it rolls
}
// unmanned turrets shoot at the nearest enemy in range
function fortAuto(f, dt) {
  f.scanT = (f.scanT || 0) - dt;
  if (f.scanT <= 0) {
    f.scanT = 0.5; f.target = null; let best = 300 * 300;
    for (const c of chars) if (c.alive && c.team !== f.team && !c.vehicle) { const d = (c.pos.x - f.x) ** 2 + (c.pos.z - f.z) ** 2; if (d < best) { best = d; f.target = c.pos; } }
    for (const v of gvehicles) if (v.alive && v.team !== f.team && occupants(v).length) { const d = (v.pos.x - f.x) ** 2 + (v.pos.z - f.z) ** 2; if (d < best * 1.5) { best = d; f.target = v.pos; } }
    for (const pl of planes) if (pl.alive !== false && pl.team !== f.team && !pl.onGround) { const d = (pl.pos.x - f.x) ** 2 + (pl.pos.z - f.z) ** 2; if (d < 420 * 420) { f.airTarget = pl.pos; break; } else f.airTarget = null; }
  }
  for (const s of f.stations) {
    if (!s.head || s.user) continue;
    const tgt = s.kind === 'missile' ? (f.airTarget || f.target) : s.kind === 'plasma' ? null : f.target;
    const base = stationWorld(f, s); base.y += 1.9;
    if (!tgt) { s.head.yaw.rotation.y += dt * 0.2; continue; }
    const to = new THREE.Vector3(tgt.x - base.x, tgt.y + 1 - base.y, tgt.z - base.z), dist = to.length(); to.normalize();
    s.head.yaw.rotation.y = Math.atan2(-to.x, -to.z) - f.yaw - Math.PI / 2; s.head.pitch.rotation.x = Math.asin(clamp(to.y, -0.6, 0.9));
    if ((s.cool || 0) <= 0 && dist < (s.kind === 'missile' ? 420 : 260)) fortFire(f, s, to, f.owner, true);
  }
}
// you, at a station: locked in place, the station follows your aim, the click fires; at the helm a camera from behind
function fortPlayer(dt) {
  const fs = player.fortSt;
  const n = !fs && playing ? nearStation() : null;
  if (!_fortPrompt) { _fortPrompt = document.createElement('div'); _fortPrompt.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,14,22,.78);color:#bfefff;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(90,208,255,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(_fortPrompt); }
  _fortPrompt.style.display = n ? 'block' : 'none'; if (n) _fortPrompt.textContent = `Press E: ${n.s.name}`;
  if (!fs) return;
  const { f, s } = fs;
  if (!f.alive || !player.alive) { leaveFortStation(); return; }
  const w = stationWorld(f, s);
  if (s.kind === 'helm') {
    player.pos.set(w.x, w.y + 0.05, w.z); player.velY = 0; player.onGround = true;
    const cy = player.yaw, cp = clamp(player.pitch, -0.6, 0.3), dist = 95;
    camera.position.set(f.x + Math.sin(cy) * Math.cos(cp) * dist, f.baseY + 22 - Math.sin(cp) * dist + 18, f.z + Math.cos(cy) * Math.cos(cp) * dist);
    camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 4);
    camera.lookAt(f.x, f.baseY + 12, f.z);
    const hud = $('vInfo'); if (hud) hud.textContent = `Fortress   ${Math.round(Math.abs(f.speed) * 3.6)} km/h   Hull ${Math.round(f.hp / f.maxHp * 100)}%   Helium-3 ${Math.floor(f.he / 3)}%`;
    return;
  }
  if (s.kind === 'mortar') vmHolder.visible = false;
  // a weapon station: you stand at it; the view sits behind and above the turret, looking where you aim, and the
  // turret swings round with it and fires at whatever is under the crosshair
  player.pos.set(w.x, w.y + 0.05, w.z); player.velY = 0; player.onGround = true;
  if (s.head) {
    const dir = fortAimDir(), piv = stationWorld(f, s); piv.y += 1.9;
    const back = s.kind === 'missile' ? 8.5 : s.kind === 'plasma' ? 9 : 7.5;
    camera.position.copy(piv).addScaledVector(dir, -back); camera.position.y += 3.4 + Math.max(0, -dir.y) * 2;
    vmHolder.visible = false;   // (your own gun stays out of the way while you're on the turret)
    s.head.yaw.rotation.y = Math.atan2(-dir.x, -dir.z) - f.yaw - Math.PI / 2; s.head.pitch.rotation.x = Math.asin(clamp(dir.y, -0.6, 0.95));
    if (mouse.left && (s.cool || 0) <= 0) {
      const hit = rayHit(camera.position, dir, 700, player.team, { player: false, includeRemote: true, ignoreGV: null });
      const tgt = hit && hit.dist > back + 3 ? hit.point : camera.position.clone().addScaledVector(dir, 450);
      const muzzle = piv.clone().addScaledVector(dir, 3.8), fdir = tgt.sub(muzzle).normalize();
      fortFire(f, s, fdir, player, false);
    }
  }
}
// ---------- building them ----------
function buildMoonForts() {
  installFortHooks();
  if (typeof buildMoonColonies === 'function') buildMoonColonies();
  const sideRoute = (s, sx) => [{ x: sx * 420, z: s * 650 }, { x: sx * 330, z: s * 300 }, { x: sx * 640, z: s * 230 }, { x: sx * 620, z: s * 560 }];
  for (const t of ['blue', 'red']) {
    const s = BASES[t].z > 0 ? 1 : -1;
    for (const sx of [-1, 1]) {
      const f = buildFort('crawler', sx * 420, s * 650, s > 0 ? 0 : Math.PI, t, sx < 0 ? 'Fortress West' : 'Fortress East');
      if (typeof MOONC !== 'undefined') MOONC.sites.push({ x: f.x, z: f.z + s * 10, r: 50 });
      f.route = sideRoute(s, sx);
    }
    // a mining dozer on its team's strip mine
    const M = typeof MOON_MINES !== 'undefined' && MOON_MINES.find(m => Math.sign(m.z) === s);
    if (M) { const d = buildFort('dozer', M.x - 20, M.z, -Math.PI / 2, t, 'Mega Dozer'); d.mine = M; d.route = [{ x: M.x, z: M.z }]; }
    for (const sx of [-1, 1]) {
      const p = typeof moonSpot === 'function' ? moonSpot(sx * 640, s * 720, 26) : { x: sx * 640, z: s * 720 };
      if (!p) continue;
      // level the ground under the bunker first
      let sum = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { sum += heightAt(p.x + i * 8, p.z + j * 9); n++; }
      const lv = sum / n, R = 30;
      if (typeof terrainEdit === 'function') terrainEdit(p.x - R - 10, p.x + R + 10, p.z - R - 10, p.z + R + 10, (px, pz, hh) => lerp(hh, lv, smooth(R + 10, R, Math.max(Math.abs(px - p.x), Math.abs(pz - p.z)))));
      buildFort('outpost', p.x, p.z, s > 0 ? 0 : Math.PI, t, sx < 0 ? 'Outpost West' : 'Outpost East');
    }
  }
}
// ---------- colonies: clusters of domes and towers round a habitat block anyone can walk into ----------
function buildMoonColonies() {
  const want = [[-260, 240], [260, -240], [-780, -640], [780, 640], [-960, 300], [960, -300], [-120, -560], [120, 560]];
  for (const [tx, tz] of want) {
    const c = moonSpot(tx, tz, 42); if (!c) continue;
    let sum = 0, n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { sum += heightAt(c.x + i * 7, c.z + j * 7); n++; }
    const lv = sum / n, R = 24;
    if (typeof terrainEdit === 'function') terrainEdit(c.x - R - 8, c.x + R + 8, c.z - R - 8, c.z + R + 8, (px, pz, hh) => lerp(hh, lv, smooth(R + 8, R, Math.max(Math.abs(px - c.x), Math.abs(pz - c.z)))));
    const yaw = Math.atan2(c.x, c.z);   // the door at the back faces out, away from the middle
    buildFort('hab', c.x, c.z, yaw, 'none', 'Habitat');
    moonSite(K => {
      const b = { yaw }, at = (u, v) => fortWorld({ x: c.x, z: c.z, yaw }, u, v);
      const d1 = at(4, 30), d2 = at(-12, -30), d3 = at(26, -8);
      // (inside the colony's own spot, so only the tracks are checked)
      for (const [p, r] of [[d1, 9], [d2, 7], [d3, 6]]) if (pathDist(p.x, p.z) > r + 4) moonDome(K, p.x, p.z, r, 0x2f6fe0, null);
      const m = at(-24, 18); if (pathDist(m.x, m.z) > 4) moonMast(K, m.x, m.z, 22, 2.4);
      const sp = at(18, 22); moonSolar(K, sp.x, sp.z, 4, true);
    });
  }
}
// ---------- online: the host sends where the crawlers are ----------
function fortState() { return FORTS.map(f => [Math.round(f.x * 10), Math.round(f.z * 10), Math.round(f.yaw * 1000), Math.round(f.baseY * 100), f.alive ? 1 : 0, Math.round(f.hp)]); }
function applyFortState(st) {
  st.forEach((a, i) => {
    const f = FORTS[i]; if (!f) return;
    const nx = a[0] / 10, nz = a[1] / 10, ny = a[2] / 1000, nb = a[3] / 100;
    if (f.alive) fortMove(f, nx - f.x, nz - f.z, ny - f.yaw, nb - f.baseY); else { f.x = nx; f.z = nz; f.yaw = ny; f.baseY = nb; }
    const wasAlive = f.alive; f.alive = !!a[4]; f.hp = a[5]; if (wasAlive && !f.alive) fortDestroyed(f);
  });
}
