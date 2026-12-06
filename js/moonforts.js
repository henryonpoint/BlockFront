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
    // someone standing on a fortress (its ramp, its decks) is not pushed about by the buildings and rocks underneath it
    const on = FORTS.length ? fortUnder(pos.x, pos.z, feetY) : null;
    let floor;
    if (on && Math.abs(feetY - on.fl) < 0.6) { const sx = pos.x, sz = pos.z; floor = _p(pos, r, feetY); pos.x = sx; pos.z = sz; }
    else floor = _p(pos, r, feetY);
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
  const L = dozer ? 60 : crawler ? 64 : hab ? 30 : 36, B = dozer ? 28 : crawler ? 34 : hab ? 24 : 30, H1 = dozer ? 6 : crawler ? FORT_H1 : 0.6, H2 = dozer ? 13 : crawler ? FORT_H2 : 7.5;
  const f = { kind, label, team, x, z, yaw, L, B, H1, H2, home: { x, z, yaw }, decks: [], walls: [], stations: [], heads: [], speed: 0, throttle: 0, turn: 0,
    top: crawler ? (dozer ? 24 : 21) : 9, hp: crawler ? 9000 : 6000, maxHp: crawler ? 9000 : 6000, nodmg: hab, wheels: [], alive: true, he: 0, R: Math.hypot(L / 2 + 27, B / 2) + 2, baseY: 0, fixed: !crawler, wp: 0, owner: { team, name: label, isFort: true } };
  f.baseY = fortGround(f, x, z, yaw);
  const g = new THREE.Group(); g.userData.settleSkip = true; g.userData.kept = true; scene.add(g); f.g = g;
  const P = new Part(), GL = new Part(), W = dozer ? 0xffc21e : 0xeef1f4, W2 = dozer ? 0xf0ac14 : 0xd3d9e0, W3 = dozer ? 0x6a7078 : 0xb4bcc6, D = 0x22252a, D2 = 0x30343a, T = (VPAINT[team] || VPAINT.blue).team || 0x5ad0ff, GLOW = 0x5ad0ff;
  const hw = B / 2;
  if (crawler) {
    // four huge track units, the belly between them, and the blade at the front
    for (const sv of [-1, 1]) for (const k of (dozer ? [] : [0, 1])) {
      const v = sv * (hw - 2.5 - k * 7.2), len = L - 6;
      P.box(len, 7.4, 5.6, D, 0, 2.2, v); P.box(len + 0.2, 0.5, 5.7, 0x16181b, 0, 6.0, v);
      for (let i = 0; i < 9; i++) P.cyl(2.0, 2.0, 5.7, D2, -len / 2 + 3 + i * (len - 6) / 8, 0.6, v, Math.PI / 2, 0, 0, 1, 14);
      P.box(len - 2, 0.6, 5.72, T, 0, 4.9, v);
    }
    if (!dozer) P.box(L - 8, H1 - 2.6, 10, W3, 0, 2 + (H1 - 2.6) / 2, 0);   // the belly (its top stays under the hall floor)
    else {   // the Mega Dozer's chassis: a deep steel box under the hall, with yellow and black stripes along its foot
      P.box(L - 2, H1 - 1.8, B - 1, 0x4a4f56, 0, 1.8 + (H1 - 1.8) / 2 - 0.05, 0);
      for (const sv of [-1, 1]) for (let u = -L / 2 + 1.5; u < L / 2 - 1; u += 2.4) P.box(1.2, 0.9, 0.1, 0x16181b, u, 2.4, sv * (hw - 0.45), 0, 0, 0.7);
      for (const sv of [-1, 1]) P.box(L - 2, 1.1, 0.06, 0xf0c020, 0, 2.4, sv * (hw - 0.47));
    }
    // the blade: a curved plate across the whole front, hollow side forward, drawn as an arc and stretched across the width
    if (dozer) dozerBlade(P, GL, L, B, W, D, T);
    else { const sh = new THREE.Shape(), N = 10, pts = []; for (let i = 0; i <= N; i++) { const a = -0.9 + i * 1.6 / N; pts.push([Math.cos(a) * 5 - 5, Math.sin(a) * 5 + 3]); }
      pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); for (let i = N; i >= 0; i--) sh.lineTo(pts[i][0] + 0.8, pts[i][1]); sh.closePath();
      const bl = new THREE.ExtrudeGeometry(sh, { depth: B + 4, bevelEnabled: false }); bl.translate(0, 0, -(B + 4) / 2); bl.scale(-1, 1, 1); P.add(bl, 0xe2a52a, L / 2 + 4.5, 0, 0); P.box(1.2, 0.8, B + 4, D, L / 2 + 8.7, -1.2, 0); for (let i = -8; i <= 8; i++) P.box(1.0, 1.0, 1.2, D, L / 2 + 9.2, -1.6, i * 2.1);
    for (const sv of [-1, 1]) P.box(9, 1.6, 1.6, D, L / 2, 2.4, sv * (hw - 3), 0, 0, -0.2); }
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
  // (the stairs must come up behind the bridge: on the Mega Dozer they used to come up into the bridge's side wall, where you were boxed in)
  const S = dozer ? { u0: -6, u1: 10, v0: hw - 6.5, v1: hw - 1.2 } : crawler ? { u0: 4, u1: 20, v0: hw - 6.5, v1: hw - 1.2 } : { u0: -6, u1: 8, v0: hw - 5.5, v1: hw - 1.2 };
  for (const [u0, u1, v0, v1] of [[-L / 2, S.u0, -hw, hw], [S.u1, L / 2, -hw, hw], [S.u0, S.u1, -hw, S.v0], [S.u0, S.u1, S.v1, hw]]) { P.box(u1 - u0, 0.6, v1 - v0, W2, (u0 + u1) / 2, H2 - 0.3, (v0 + v1) / 2); f.decks.push({ u0, u1, v0, v1, y: H2 }); }
  for (const sv of [-1, 1]) { P.box(L, 1.1, 0.4, W, 0, H2 + 0.55, sv * (hw - 0.2)); f.walls.push({ u0: -L / 2, u1: L / 2, v0: sv > 0 ? hw - 0.4 : -hw, v1: sv > 0 ? hw : -hw + 0.4, y0: H2, y1: H2 + 1.1 }); }
  P.box(0.4, 1.1, B, W, -L / 2 + 0.2, H2 + 0.55, 0); f.walls.push({ u0: -L / 2, u1: -L / 2 + 0.4, v0: -hw, v1: hw, y0: H2, y1: H2 + 1.1 });
  GL.box(L, 0.08, 0.42, GLOW, 0, H2 + 1.12, hw - 0.2); GL.box(L, 0.08, 0.42, GLOW, 0, H2 + 1.12, -hw + 0.2);
  // the stairs inside, up the right-hand wall
  { const len = S.u1 - S.u0, rise = H2 - H1, sl = new THREE.BoxGeometry(Math.hypot(len, rise), 0.4, S.v1 - S.v0); sl.rotateZ(Math.atan2(rise, len)); P.add(sl, W3, (S.u0 + S.u1) / 2, (H1 + H2) / 2, (S.v0 + S.v1) / 2); for (let i = 1; i < 12; i++) GL.box(0.12, 0.05, S.v1 - S.v0 - 0.4, GLOW, S.u0 + len * i / 12, H1 + rise * i / 12 + 0.22, (S.v0 + S.v1) / 2); }
  f.decks.push({ u0: S.u0, u1: S.u1, v0: S.v0, v1: S.v1, ramp: 'u', ya: H1, yb: H2 });
  // the hall floor, and the ramp (or the step) up to the door
  f.decks.push({ u0: -L / 2 + 0.3, u1: L / 2 - 0.3, v0: -hw + 1.2, v1: hw - 1.2, y: H1 });
  const RL = crawler ? 24 : 6;
  if (dozer) dozerLift(f, P, GL, g, L, H1, W, W3, D2);   // the Mega Dozer: a lift tower at the back door instead of a ramp
  else if (crawler) {   // a hinged ramp at the back door: it swings down until its foot rests on the ground, whatever the ground does
    const rp = new THREE.Group(); rp.position.set(-L / 2 + 0.6, H1, 0); g.add(rp);
    const RP = new Part(), RG = new Part();
    RP.box(RL + 0.6, 0.5, 9.6, W3, -(RL + 0.6) / 2, -0.25, 0);
    for (let i = 1; i < RL; i += 1.6) RP.box(0.14, 0.12, 9.0, D2, -i, 0.05, 0);   // grip ribs
    for (const sv of [-1, 1]) { RP.box(RL, 0.7, 0.3, W, -RL / 2, 0.35, sv * 4.65); RG.box(RL, 0.1, 0.12, 0xffc040, -RL / 2, 0.72, sv * 4.65); }
    const rm = new THREE.Mesh(RP.build(), fortMat()); rm.castShadow = true; rp.add(rm); rp.add(new THREE.Mesh(RG.build(), VEH_GLOW));
    f.ramp = { g: rp, L: RL, a: 0.35, deck: { u0: -L / 2 - RL, u1: -L / 2 + 0.6, v0: -4.8, v1: 4.8, ramp: 'u', ya: H1 - RL * Math.sin(0.35), yb: H1 } };
    f.decks.push(f.ramp.deck);
  } else {
    f.decks.push({ u0: -L / 2 - RL, u1: -L / 2 + 1.2, v0: -4.8, v1: 4.8, ramp: 'u', ya: -1.2, yb: H1 });
    const ya = -1.2, sl = new THREE.BoxGeometry(Math.hypot(RL + 1.2, H1 - ya), 0.5, 9.6); sl.rotateZ(Math.atan2(H1 - ya, RL + 1.2)); P.add(sl, W3, -L / 2 - RL / 2 + 0.6, (H1 + ya) / 2 - 0.2, 0); for (const sv of [-1, 1]) GL.box(RL, 0.1, 0.1, 0xffc040, -L / 2 - RL / 2 + 0.6, (H1 + ya) / 2 + 0.15, sv * 4.75, 0, 0, Math.atan2(H1 - ya, RL + 1.2));
  }
  // the hall's walls and the solid hull under it, for anyone on the ground or inside
  f.walls.push({ u0: -L / 2, u1: L / 2, v0: -hw, v1: hw, y0: -5, y1: H1 });
  for (const sv of [-1, 1]) f.walls.push({ u0: -L / 2, u1: L / 2, v0: sv > 0 ? hw - 1.2 : -hw, v1: sv > 0 ? hw : -hw + 1.2, y0: H1, y1: H2 });
  f.walls.push({ u0: L / 2 - 1.2, u1: L / 2, v0: -hw, v1: hw, y0: H1, y1: H2 });
  for (const sv of [-1, 1]) f.walls.push({ u0: -L / 2, u1: -L / 2 + 1.2, v0: sv > 0 ? 5 : -hw, v1: sv > 0 ? hw : -5, y0: H1, y1: H2 });
  // inside: ceiling lights, consoles, crates, a big team emblem on the floor
  if (!dozer) for (let u = -L / 2 + 6; u < L / 2 - 4; u += 8) GL.box(3, 0.1, 1.2, 0xe8fbff, u, H2 - 0.65, -hw / 2);
  if (dozer) fortClub(f, P, GL, IN, g);   // the Mega Dozer's hall is a smart sky lounge bar
  else {
    for (let u = -L / 2 + 8; u < L / 2 - 8; u += 12) { P.box(1.6, 1.0, 0.8, D2, u, H1 + 0.5, -hw + 2.2); GL.box(1.4, 0.5, 0.05, GLOW, u, H1 + 1.0, -hw + 2.62); }
    for (const [u, v] of [[-L / 2 + 4, -hw + 3], [-L / 2 + 5.5, -hw + 3], [-L / 2 + 4, -hw + 4.5]]) P.box(1.3, 1.3, 1.3, W2, u, H1 + 0.65, v);
    P.cyl(4, 4, 0.05, T, 0, H1 + 0.03, 0, 0, 0, 0, 1, 6);
  }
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
    f.stations.push({ kind: 'helm', u: b1 - 4.6, v: 0, y: H2, name: dozer ? 'Drive the Mega Dozer' : 'Drive the fortress' });
    // a lift just inside the door: one press takes you up to the bridge and puts you at the helm
    f.stations.push({ kind: 'lift', u: -L / 2 + 4, v: -6.8, y: H1, name: 'Lift up to the bridge and drive' });
    P.cyl(1.3, 1.3, 0.12, D2, -L / 2 + 4, H1 + 0.06, -6.8, 0, 0, 0, 1, 18); GL.cyl(1.1, 1.1, 0.04, 0x39ff9a, -L / 2 + 4, H1 + 0.14, -6.8, 0, 0, 0, 1, 18);
    for (const a of [0, 1, 2, 3]) { const ang = a * Math.PI / 2 + Math.PI / 4; P.box(0.18, H2 - H1 - 0.6, 0.18, W3, -L / 2 + 4 + Math.cos(ang) * 1.35, (H1 + H2) / 2 - 0.3, -6.8 + Math.sin(ang) * 1.35); }
    GL.box(0.05, 0.6, 1.6, 0x39ff9a, -L / 2 + 4 + 1.45, H1 + 2.2, -6.8);   // the lift's sign glows green
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), liftSignMat()); sg.position.set(-L / 2 + 4 + 1.5, H1 + 3.1, -6.8); sg.rotation.y = Math.PI / 2; g.add(sg); }
    if (dozer) dozerDress(f, P, GL, g, L, B, H1, H2, W, D, T);   // engine hood, exhaust stacks, light bars, the name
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
    st('laser', -5, -hw + 3.5, H2, 'Laser turret'); st('laser', -10, hw - 3.5, H2, 'Laser turret');   // (between the wheels, so they can shoot down past them; the right one sits behind the stairs)
    st('missile', 7, -hw + 3.5, H2, 'Missile launcher');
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
  if (dozer) {   // the Mega Dozer rolls on four giant wheels, each taller than a house, under big yellow fenders
    const WR = DOZ_WR, WW = 6.4, wg = dozerWheelGeo(WR, WW), wmat = VEH_MAT;
    for (const u of [-f.L / 2 + 11, f.L / 2 - 11]) for (const sv of [-1, 1]) {
      const w = new THREE.Group(); w.add(new THREE.Mesh(wg, wmat));   // (one mesh per wheel: tyre, tread, rim, hub and bolts all in one)
      w.position.set(u, WR - 0.6, sv * (hw + 3.6)); w.children.forEach(o => o.castShadow = true); g.add(w); f.wheels.push(w);
      f.walls.push({ u0: u - WR, u1: u + WR, v0: sv > 0 ? hw + 0.2 : -hw - 7, v1: sv > 0 ? hw + 7 : -hw - 0.2, y0: -2, y1: 2 * WR - 0.6, noShot: true });   // (you bump into the wheels, but shots from the turrets pass them)
      // the fender: a curved yellow guard over the top of the wheel, joined to the body
      const fg = new THREE.CylinderGeometry(WR + 1.2, WR + 1.2, WW + 1.0, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84); fg.rotateX(Math.PI / 2); fg.rotateZ(Math.PI); P.add(fg, W, u, WR - 0.6, sv * (hw + 3.6));
      P.box(WR * 1.6, 0.5, 3.0, W, u, WR * 1.9 - 0.6, sv * (hw + 1.4)); P.box(WR * 1.5, 0.3, WW + 1.1, 0x16181b, u, WR * 2 + 0.75, sv * (hw + 3.6));
      GL.box(0.5, 0.3, 0.5, 0xffb020, u + WR * 0.9, WR * 1.85, sv * (hw + 6.9));   // amber marker lights
    }
    f.R = Math.hypot(f.L / 2 + 14, hw + 8) + 2;
  }
  const m = new THREE.Mesh(P.build(), fortMat()); m.castShadow = true; m.receiveShadow = true; g.add(m); f.mesh = m;
  g.add(new THREE.Mesh(GL.build(), VEH_GLOW)); g.add(new THREE.Mesh(IN.build(), VEH_GLOW));
  // invisible boxes for shots to hit: every wall and deck (the detailed model would be far too slow to test against)
  const HM = fortHitMat(); f.hit = [];
  for (const w of f.walls) { if (w.noShot) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(w.u1 - w.u0, w.y1 - w.y0, w.v1 - w.v0), HM); b.userData.fort = f; b.position.set((w.u0 + w.u1) / 2, (w.y0 + w.y1) / 2, (w.v0 + w.v1) / 2); g.add(b); f.hit.push(b); }
  for (const d of f.decks) if (!d.ramp) { const b = new THREE.Mesh(new THREE.BoxGeometry(d.u1 - d.u0, 0.5, d.v1 - d.v0), HM); b.userData.fort = f; b.position.set((d.u0 + d.u1) / 2, d.y - 0.25, (d.v0 + d.v1) / 2); g.add(b); f.hit.push(b); }
  placeFort(f); FORTS.push(f);
  return f;
}
// ---------- the Mega Dozer's own parts ----------
const DOZ_WR = 8;   // the giant wheels' radius
// the blade: a huge curved plate, wider than the wheels, held out in front on two push arms with chrome lift rams,
// a row of cutting teeth along its foot and yellow and black stripes along its top
function dozerBlade(P, GL, L, B, W, D, T) {
  const hw = B / 2, BW = B + 2 * 7.4 + 3, u0 = L / 2 + 7, top = 10.5;
  const sh = new THREE.Shape(), N = 14, pts = [];
  for (let i = 0; i <= N; i++) { const a = -1.0 + i * 1.9 / N; pts.push([Math.cos(a) * 7 - 7, Math.sin(a) * 6.2 + 4.6]); }   // the curve, hollow side forward
  pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); for (let i = N; i >= 0; i--) sh.lineTo(pts[i][0] + 1.0, pts[i][1]); sh.closePath();
  const bl = new THREE.ExtrudeGeometry(sh, { depth: BW, bevelEnabled: false }); bl.translate(0, 0, -BW / 2); bl.scale(-1, 1, 1); P.add(bl, W, u0, -0.6, 0);
  for (const sv of [-1, 1]) P.box(5.2, top + 0.6, 0.8, W, u0 - 2.2, (top - 0.6) / 2 - 0.3, sv * (BW / 2 - 0.4));   // the end plates
  P.box(1.4, 1.0, BW, 0x3a3e44, u0 + 0.6, -0.6, 0); for (let i = -11; i <= 11; i++) P.box(1.3, 1.3, 1.1, 0x2a2d31, u0 + 1.2, -0.9, i * (BW / 23));   // the cutting edge and its teeth
  for (let i = 0; i < 18; i++) P.box(0.12, 1.4, BW / 18 * 0.55, i % 2 ? 0x16181b : 0xf0c020, u0 - 1.2, top - 0.4, -BW / 2 + (i + 0.5) * BW / 18);   // hazard stripes along the top
  P.box(1.2, 1.0, BW, D, u0 - 1.8, top - 1.2, 0);
  for (const sv of [-1, 1]) {
    P.box(14, 1.8, 2.0, D, L / 2 + 0.5, 2.6, sv * (hw - 2.5), 0, 0, -0.08);   // the push arms
    const a = new THREE.Vector3(L / 2 - 1, 9.5, sv * (hw - 5)), b = new THREE.Vector3(u0 - 2.4, 7.2, sv * (hw - 4));   // the lift rams: a dark barrel and a chrome rod
    const ram = (p, q, r, col) => { const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 12); g.rotateZ(Math.PI / 2); const m = new THREE.Object3D(); m.position.copy(p).add(q).multiplyScalar(0.5); m.lookAt(q); m.rotateY(Math.PI / 2); m.updateMatrix(); g.applyMatrix4(m.matrix); P.add(g, col, 0, 0, 0); };
    const mid = a.clone().lerp(b, 0.55); ram(a, mid, 0.75, 0x2a2d31); ram(mid, b, 0.42, 0xd8dde3);
  }
  GL.box(0.3, 0.4, 2.2, 0xfff2c0, u0 - 1.2, top + 0.4, -hw); GL.box(0.3, 0.4, 2.2, 0xfff2c0, u0 - 1.2, top + 0.4, hw);   // work lights on the blade
}
// one giant wheel, all in one geometry: the tyre, its chevron tread blocks, the yellow rim, the hub and its bolts
let _dozWheel = null;
function dozerWheelGeo(WR, WW) {
  if (_dozWheel) return _dozWheel;
  const P = new Part(), RX = Math.PI / 2;
  P.cyl(WR, WR, WW, 0x1e2023, 0, 0, 0, RX, 0, 0, 1, 32); P.cyl(WR - 0.9, WR - 0.9, WW + 0.06, 0x2a2c30, 0, 0, 0, RX, 0, 0, 1, 32);
  P.cyl(3.6, 3.6, WW + 0.2, 0xe8b23a, 0, 0, 0, RX, 0, 0, 1, 20); P.cyl(1.5, 1.8, WW + 0.8, 0x9aa0a8, 0, 0, 0, RX, 0, 0, 1, 12);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a) * (WR + 0.25), s = Math.sin(a) * (WR + 0.25);
    for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(1.0, 1.1, WW * 0.55); g.rotateX(sd * -0.45); g.translate(0, 0, sd * WW * 0.24); g.rotateZ(a); P.add(g, 0x1e2023, c, s, 0); } }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.cyl(0.3, 0.3, WW + 0.5, 0x9aa0a8, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0, RX, 0, 0, 1, 6); }
  return (_dozWheel = P.build());
}
// the lift tower at the back door: a steel cage from the ground up to the hall, with a platform that carries you up
function dozerLift(f, P, GL, g, L, H1, W, W3, D2) {
  const u1 = -L / 2, u0 = u1 - 5.6, uc = (u0 + u1) / 2;
  for (const [u, v] of [[u0, -3], [u0, 3], [u1 - 0.4, -3], [u1 - 0.4, 3]]) P.box(0.5, H1 + 8.5, 0.5, 0x2a2d31, u, (H1 + 8.5) / 2 - 1.5, v);
  for (let y = 1; y < H1 + 7; y += 2.4) { P.box(5.6, 0.25, 0.25, 0xf0c020, uc, y, -3); P.box(5.6, 0.25, 0.25, 0xf0c020, uc, y, 3); P.box(0.25, 0.25, 6, 0xf0c020, u0, y, 0); }   // yellow bracing
  P.box(6.4, 0.5, 7.0, W, uc, H1 + 7.2, 0);   // the roof, with the winch
  P.cyl(0.8, 0.8, 4, 0x3a3e44, uc, H1 + 8.1, 0, Math.PI / 2, 0, 0, 1, 12);
  GL.box(0.1, 0.5, 5.6, 0x39ff9a, u0 - 0.2, H1 + 6.6, 0);
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), liftSignMat('board')); sg.position.set(u0 - 0.32, H1 + 6.2, 0); sg.rotation.y = -Math.PI / 2; g.add(sg); }
  // the platform: its own mesh, so it can ride up and down
  const pg = new THREE.Group(), PP = new Part(), PG = new Part();
  PP.box(5.0, 0.4, 5.6, W3, 0, -0.2, 0); for (let k = -2; k <= 2; k++) PP.box(4.8, 0.06, 0.12, D2, 0, 0.02, k * 1.1);
  for (const sv of [-1, 1]) { PP.box(5.0, 0.12, 0.12, 0xf0c020, 0, 1.1, sv * 2.75); PP.box(0.12, 1.1, 0.12, 0xf0c020, -2.45, 0.55, sv * 2.75); }
  PP.box(0.12, 0.12, 5.6, 0xf0c020, -2.45, 1.1, 0);
  PG.box(4.6, 0.04, 0.12, 0x39ff9a, 0, 0.06, 2.5); PG.box(4.6, 0.04, 0.12, 0x39ff9a, 0, 0.06, -2.5);
  const pm = new THREE.Mesh(PP.build(), fortMat()); pm.castShadow = true; pg.add(pm, new THREE.Mesh(PG.build(), VEH_GLOW)); pg.position.set(uc, 0, 0); g.add(pg);
  f.lift = { g: pg, u: uc, y: 0, ride: null };
  // at the top you step straight off into the hall: a landing in front of the door
  f.decks.push({ u0: u0 + 0.3, u1: u1 + 0.6, v0: -2.6, v1: 2.6, y: H1 });
  for (const sv of [-1, 1]) f.walls.push({ u0, u1, v0: sv > 0 ? 2.8 : -3.2, v1: sv > 0 ? 3.2 : -2.8, y0: -2, y1: H1 + 8 });
  f.walls.push({ u0: u0 - 0.4, u1: u0, v0: -3.2, v1: 3.2, y0: H1 - 0.6, y1: H1 + 1.2 });   // a rail across the back at the top
}
// engine hood and stacks at the back of the roof, a light bar on the bridge, beacons, and the name on both sides
function dozerDress(f, P, GL, g, L, B, H1, H2, W, D, T) {
  const hw = B / 2;
  P.box(9, 3.2, 12, W, -L / 2 + 8, H2 + 1.6, 0); for (let k = 0; k < 7; k++) P.box(0.12, 2.2, 10.5, 0x16181b, -L / 2 + 4.6 + k * 1.1, H2 + 1.7, 0);   // the engine hood with its grille
  f.walls.push({ u0: -L / 2 + 3.5, u1: -L / 2 + 12.5, v0: -6, v1: 6, y0: H2, y1: H2 + 3.2 });
  for (const sv of [-1, 1]) { P.cyl(0.85, 0.95, 9, 0x2a2d31, -L / 2 + 9, H2 + 4.5, sv * 4.2, 0, 0, 0, 1, 12); P.cyl(1.0, 1.0, 0.6, 0x111111, -L / 2 + 9, H2 + 9.1, sv * 4.2, 0, 0, 0, 1, 12); P.cyl(0.95, 0.95, 0.3, 0xd8dde3, -L / 2 + 9, H2 + 6, sv * 4.2, 0, 0, 0, 1, 12); }   // exhaust stacks
  const b1 = L / 2 - 1, bh = 6;
  P.box(2.0, 0.5, 16, 0x2a2d31, b1 - 5, H2 + bh + 0.85, 0); for (let i = -3; i <= 3; i++) GL.box(0.5, 0.6, 1.2, 0xfff6d8, b1 - 4.2, H2 + bh + 1.0, i * 2.2);   // the light bar
  for (const sv of [-1, 1]) GL.ball(0.5, 0xffa020, b1 - 8, H2 + bh + 1.2, sv * 8.6);   // amber beacons
  // the name: big letters on both sides of the hall, above the windows
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.font = '800 92px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#16181b'; x.fillText('MEGA DOZER', 512, 68);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  for (const sv of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.5), mat); m.position.set(-4, H2 - 2.6, sv * (hw + 0.02)); m.rotation.y = sv > 0 ? 0 : Math.PI; g.add(m); }
}
// the base height: the highest ground under the tracks (so it never sinks into a hill), and it can only change slowly
function fortGround(f, x, z, yaw) {
  const t = { x, z, yaw }; let hi = -Infinity, sum = 0, n = 0;
  for (const u of [-f.L / 2, -f.L / 4, 0, f.L / 4, f.L / 2]) for (const v of [-f.B / 2, 0, f.B / 2]) { const p = fortWorld(t, u, v), h = heightAt(p.x, p.z); hi = Math.max(hi, h); sum += h; n++; }
  if (f.fixed) return hi - 0.3;
  // a moving one sits down on the ground under it (the tracks and wheels sink into the dust over a bump) instead of
  // perching on the highest point and floating over everything else
  return Math.max(sum / n, hi - 4) - 0.5;
}
function placeFort(f) {
  f.g.position.set(f.x, f.baseY, f.z); f.g.rotation.set(0, f.yaw + Math.PI / 2, 0); f.g.visible = f.alive;
  if (f.lift) { const Lf = f.lift, foot = fortWorld(f, Lf.u, 0), gy = Math.max(heightAt(foot.x, foot.z) - f.baseY, -1.5) + 0.25; Lf.g.position.y = Lf.ride ? lerp(gy, f.H1, smooth(0, 1, Lf.ride.k)) : Lf.g.position.y + (gy - Lf.g.position.y) * 0.2; Lf.ground = gy; }
  const R = f.ramp; if (!R) return;
  // swing the ramp so its foot sits on the ground behind the fort (it is the fort's own ground, so nobody has to jump to get on)
  const foot = fortWorld(f, -f.L / 2 + 0.6 - R.L * Math.cos(R.a), 0), gy = heightAt(foot.x, foot.z) - f.baseY;
  const want = Math.asin(clamp((f.H1 - gy + 0.15) / R.L, Math.sin(0.06), Math.sin(0.8)));
  R.a += (want - R.a) * 0.25; R.g.rotation.z = R.a;
  R.deck.u0 = -f.L / 2 + 0.6 - R.L * Math.cos(R.a); R.deck.ya = f.H1 - R.L * Math.sin(R.a);
}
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
    for (const s of f.stations) { const w = stationWorld(f, s), d = Math.hypot(player.pos.x - w.x, player.pos.z - w.z); if (d < (s.head ? 3.2 : s.kind === 'helm' ? 6.5 : 2.6) && Math.abs(player.pos.y - w.y) < 1.4) return { f, s }; }   // (the helm: anywhere on the bridge)
    // standing on the ground right beside a fortress or a Mega Dozer: a boarding lift takes you in (whatever the ground,
    // or a building, is doing to the ramp)
    if (!f.fixed && player.pos.y < f.baseY + f.H1 - 1.2) {
      const l = fortLocal(f, player.pos.x, player.pos.z), du = Math.max(0, Math.abs(l.u) - f.L / 2), dv = Math.max(0, Math.abs(l.v) - f.B / 2);
      const near = f.lift ? Math.hypot(l.u - f.lift.u, l.v) < 7 || Math.hypot(du, dv) < 4 : Math.hypot(du, dv) < 4;   // (the Mega Dozer: at its lift, or anywhere close beside it)
      if (near && (du > 0 || dv > 0 || f.lift) && !player.dozerLift && !gvehicles.some(v => v.alive && v.pos.distanceTo(player.pos) < 4.5)) return { f, s: f.boardSt || (f.boardSt = { kind: 'board', name: f.kind === 'dozer' ? 'Ride the lift into the Mega Dozer' : 'Board the fortress', u: 0, v: 0, y: 0 }) };
    }
  }
  return null;
}
function fortKey(e) {
  if (!MOON || e.code !== 'KeyE' || e.repeat || !playing) return;
  if (player.fortSt) { leaveFortStation(); e.stopImmediatePropagation(); return; }
  const n = nearStation(); if (!n) return;
  e.stopImmediatePropagation();
  if (n.s.kind === 'bar') { if (typeof openBarMenu === 'function') openBarMenu(); return; }
  if (n.s.kind === 'board' && n.f.lift) {   // the Mega Dozer: step onto the lift at the back and ride it up to the door
    if (!n.f.lift.ride) { n.f.lift.ride = { k: 0 }; player.dozerLift = n.f; showMessage('Going up! The lift takes you to the Mega Dozer\'s lounge', 2.5); }
    return;
  }
  if (n.s.kind === 'board') {   // the boarding lift: into the hall, just inside the back door
    const w = fortWorld(n.f, -n.f.L / 2 + 5, 0); player.pos.set(w.x, n.f.baseY + n.f.H1 + 0.1, w.z); player.velY = 0; player.yaw = n.f.yaw;
    showMessage(n.f.kind === 'dozer' ? 'Aboard the Mega Dozer. The green lift takes you up to drive it' : 'Aboard. The green lift takes you up to drive it', 3);
    return;
  }
  if (n.s.kind === 'lift') {   // up to the bridge, and straight onto the helm if it is free
    const h = n.f.stations.find(q => q.kind === 'helm'), w = stationWorld(n.f, h), b = fortBasis(n.f);
    player.pos.set(w.x - b.fx * 1.5, w.y + 0.1, w.z - b.fz * 1.5); player.velY = 0; player.yaw = n.f.yaw;
    if ((net.active && !net.isHost) || (h.user && h.user !== player)) { showMessage('Up on the bridge', 1.5); return; }
    player.fortSt = { f: n.f, s: h, t: 0 }; h.user = player; n.f.driver = player;
    showMessage(`Driving the ${n.f.kind === 'dozer' ? 'Mega Dozer' : 'fortress'}: W/S speed, A/D steer, the mouse swings the camera. E to step away`, 4);
    return;
  }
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
function fortFire(f, s, dir, owner, auto, lock) {
  const head = s.head; if (!head) return;
  const base = stationWorld(f, s); base.y += 1.9;
  const o = base.clone().addScaledVector(dir, 3.8);
  if (s.kind === 'laser') {
    s.cool = auto ? 0.32 : 0.11; s.side = -(s.side || 1);
    const r = new THREE.Vector3(-dir.z, 0, dir.x).normalize(); o.addScaledVector(r, 0.35 * s.side);
    const d2 = dir.clone(); if (auto) { d2.x += rand(-0.02, 0.02); d2.y += rand(-0.015, 0.015); d2.z += rand(-0.02, 0.02); d2.normalize(); }
    spawnRocket(o, d2, owner, { speed: 380, dmg: 55, radius: 2.4, shell: true }); projectiles[projectiles.length - 1].fort = f;
    burst(o, 3, 0x7af0ff, 4, 0.15, 0.1); playAt('mg', o, 0.6);
  } else if (s.kind === 'missile') {
    s.cool = auto ? 7 : 2.6;
    for (let i = 0; i < 4; i++) {
      const d2 = dir.clone(); d2.x += rand(-0.06, 0.06); d2.y += rand(0.02, 0.08) + (lock ? 0.12 : 0); d2.z += rand(-0.06, 0.06); d2.normalize();
      spawnRocket(o.clone().add(new THREE.Vector3(rand(-0.6, 0.6), rand(-0.3, 0.3), rand(-0.6, 0.6))), d2, owner, { speed: lock ? 95 : 70, homing: true, dmg: 170, radius: 8 }); projectiles[projectiles.length - 1].fort = f;
      if (lock) { const pr = projectiles[projectiles.length - 1]; pr.target = lock; pr.life = 9; }   // locked on: every missile chases the target
    }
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
    if (f.club) fortClubAnim(f, dt);
  }
  dozerLiftRide(dt);
  fortPlayer(dt);
}
// riding the Mega Dozer's lift: you stand on the platform as it climbs, then step off into the hall
function dozerLiftRide(dt) {
  const f = player.dozerLift; if (!f) return;
  const Lf = f.lift; if (!Lf || !Lf.ride || !f.alive || !player.alive) { if (Lf) Lf.ride = null; player.dozerLift = null; return; }
  Lf.ride.k = Math.min(1, Lf.ride.k + dt / 2.2);
  const p = fortWorld(f, Lf.u + 0.6, 0), y = f.baseY + lerp(Lf.ground || 0, f.H1, smooth(0, 1, Lf.ride.k));
  player.pos.set(p.x, y + 0.05, p.z); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0);
  if (Lf.ride.k >= 1) { const w = fortWorld(f, -f.L / 2 + 5, 0); player.pos.set(w.x, f.baseY + f.H1 + 0.1, w.z); player.yaw = f.yaw; Lf.ride = null; player.dozerLift = null; showMessage('Welcome aboard the Mega Dozer! The green lift inside takes you up to drive it', 3); }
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
  if (ok) { let lo = Infinity, hi = -Infinity; for (const [u, v] of [[f.L / 2 + 6, 0], [f.L / 2, -f.B / 2], [f.L / 2, f.B / 2], [-f.L / 2, -f.B / 2], [-f.L / 2, f.B / 2]]) { const p = fortWorld(t, u, v), h = heightAt(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (hi - lo > 9) ok = false; }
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
    f.scanT = 0.5; f.target = null; f.targetObj = null; f.airTarget = null; f.airObj = null; let best = 300 * 300;
    for (const c of chars) if (c.alive && c.team !== f.team && !c.vehicle && !c.gv) { const d = (c.pos.x - f.x) ** 2 + (c.pos.z - f.z) ** 2; if (d < best) { best = d; f.target = c.pos; f.targetObj = c; } }
    for (const v of gvehicles) if (v.alive && v.team !== f.team && occupants(v).length) { const d = (v.pos.x - f.x) ** 2 + (v.pos.z - f.z) ** 2; if (d < best * 1.5) { best = d; f.target = v.pos; f.targetObj = v; } }
    for (const pl of planes) if (pl.alive !== false && pl.team !== f.team && !pl.onGround) { const d = (pl.pos.x - f.x) ** 2 + (pl.pos.z - f.z) ** 2; if (d < 420 * 420) { f.airTarget = pl.pos; f.airObj = pl; break; } }
  }
  for (const s of f.stations) {
    if (!s.head || s.user) continue;
    const tgt = s.kind === 'missile' ? (f.airTarget || f.target) : s.kind === 'plasma' ? null : f.target;
    const base = stationWorld(f, s); base.y += 1.9;
    if (!tgt) { s.head.yaw.rotation.y += dt * 0.2; continue; }
    const to = new THREE.Vector3(tgt.x - base.x, tgt.y + 1 - base.y, tgt.z - base.z), dist = to.length(); to.normalize();
    s.head.yaw.rotation.y = Math.atan2(-to.x, -to.z) - f.yaw - Math.PI / 2; s.head.pitch.rotation.x = Math.asin(clamp(to.y, -0.6, 0.9));
    if ((s.cool || 0) <= 0 && dist < (s.kind === 'missile' ? 420 : 260)) fortFire(f, s, to, f.owner, true, s.kind === 'missile' ? (f.airTarget ? f.airObj : f.targetObj) : null);
  }
}
// you, at a station: locked in place, the station follows your aim, the click fires; at the helm a camera from behind
function fortPlayer(dt) {
  const fs = player.fortSt;
  const n = !fs && playing ? nearStation() : null;
  if (!_fortPrompt) { _fortPrompt = document.createElement('div'); _fortPrompt.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,14,22,.78);color:#bfefff;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(90,208,255,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(_fortPrompt); }
  _fortPrompt.style.display = n ? 'block' : 'none'; if (n) _fortPrompt.textContent = `Press E: ${n.s.name}`;
  if (_lockBox && (!fs || fs.s.kind !== 'missile')) _lockBox.style.display = 'none';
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
    const lock = s.kind === 'missile' ? fortLockOn(s, dir, dt) : null;
    if (mouse.left && (s.cool || 0) <= 0 && s.kind === 'missile' && lock) {   // locked on: the missiles go to the target
      const muzzle = piv.clone().addScaledVector(dir, 3.8), tp = lock.pos.clone(); tp.y += 1.5;
      fortFire(f, s, tp.sub(muzzle).normalize(), player, false, lock); s.lockT = 0; s.lockObj = null;
    } else if (mouse.left && (s.cool || 0) <= 0) {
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
    if (M) { const d = buildFort('dozer', M.x, M.z, -Math.PI / 2, t, 'Mega Dozer');   // (parked mid-mine, so nothing stands behind it where the ramp comes down)
      d.mine = M; d.route = [{ x: M.x, z: M.z }]; }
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
let _liftSign = null;
function liftSignMat(kind) {   // "LIFT: UP TO DRIVE" (or "PRESS E TO BOARD") in green letters
  if (kind === 'board') { if (liftSignMat.b) return liftSignMat.b; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#0c1a14'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#39ff9a'; x.lineWidth = 6; x.strokeRect(6, 6, 500, 116);
    x.font = '600 50px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dffbe'; x.fillText('LIFT  \u25B2  PRESS E', 256, 66);
    return (liftSignMat.b = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); }
  if (_liftSign) return _liftSign;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0c1a14'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#39ff9a'; x.lineWidth = 6; x.strokeRect(6, 6, 500, 116);
  x.font = '600 54px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dffbe'; x.fillText('LIFT  \u25B2  UP TO DRIVE', 256, 66);
  return (_liftSign = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
}
// ---------- the Mega Dozer's sky lounge ----------
// The hall is a smart bar: white marble and gold, a long white bar with a lit mirror shelf behind it, round tables
// with white cloths and little lamps, crystal chandeliers, a big window onto the Moon and the Earth, and a jazz band
// (piano, double bass, saxophone and a singer) on a low stage with a polished dance floor in front. The guests are
// in tuxedos and evening gowns, sipping cocktails; couples dance slowly; waiters in white jackets carry trays. They
// are scenery: shots pass through them and nobody can hurt them. Inside you hear the band.
const CLUB_MAT = new THREE.MeshBasicMaterial({ vertexColors: true });
const GUEST_SKINS = [0xf1c8a8, 0xd9a47c, 0xa8704a, 0x7a4a2c, 0xe8b894], GUEST_HAIRS = [0x2a1a10, 0x6a4020, 0xd8b060, 0x111111, 0x8a3a20, 0xcfd4dc];
function cocktailGeo(P, x, y, z, drink) {   // a cocktail glass: a cone on a stem, with a drink in it and an olive
  P.cyl(0.002, 0.075, 0.08, 0xf2f8ff, x, y + 0.13, z, 0, 0, 0, 1, 10); P.cyl(0.002, 0.06, 0.06, drink, x, y + 0.125, z, 0, 0, 0, 1, 10);
  P.cyl(0.007, 0.007, 0.09, 0xf2f8ff, x, y + 0.045, z); P.cyl(0.035, 0.035, 0.008, 0xf2f8ff, x, y + 0.004, z, 0, 0, 0, 1, 10); P.ball(0.012, 0x6a8a2a, x + 0.02, y + 0.15, z);
}
// the club's people: smooth bodies with knees, elbows and hands, faces (eyes, brows, nose, mouth, ears), several hair
// styles, tuxedos with satin lapels and cummerbunds, evening gowns with flared skirts, jewellery. They are drawn unlit
// (like the rest of the lounge) with soft light and shade painted onto them, so they look rounded.
const _gL = new THREE.Vector3(0.35, 0.8, -0.5).normalize();
function guestShade(geo) {   // paint soft light from above and in front onto the vertex colours
  const n = geo.attributes.normal.array, c = geo.attributes.color.array;
  for (let i = 0; i < n.length; i += 3) { const d = n[i] * _gL.x + n[i + 1] * _gL.y + n[i + 2] * _gL.z, k = 0.6 + 0.42 * Math.max(0, d) + 0.1 * Math.max(0, n[i + 1]); c[i] = Math.min(1, c[i] * k); c[i + 1] = Math.min(1, c[i + 1] * k); c[i + 2] = Math.min(1, c[i + 2] * k); }
  return geo;
}
function guestPerson(kind, o = {}) {
  // kind: 'tux' (black tuxedo, white shirt, bow tie), 'gown' (a long evening dress), 'white' (a waiter's or barman's white jacket)
  const g = new THREE.Group(), P = new Part(), R = Math.random, RX = Math.PI / 2;
  const skin = o.skin || GUEST_SKINS[Math.floor(R() * GUEST_SKINS.length)], hair = o.hair || GUEST_HAIRS[Math.floor(R() * GUEST_HAIRS.length)];
  const gown = kind === 'gown', white = kind === 'white', dress = o.dress || 0x1c2a4a, jacket = white ? 0xf4f2ee : 0x16171b, pants = 0x15161a, shoe = 0x0b0b0d, shirt = 0xfafafa;
  const sk2 = new THREE.Color(skin).multiplyScalar(0.86).getHex(), brow = new THREE.Color(hair).multiplyScalar(0.7).getHex();
  const S = (r, w, h, col, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, pt, pl, tt, tl) => P.add(new THREE.SphereGeometry(r, w, h, pt || 0, pl || Math.PI * 2, tt || 0, tl || Math.PI), col, x, y, z, rx, ry, rz, sx, sy, sz);
  // ---- legs and feet (or the skirt)
  if (o.sit) {
    for (const sd of [-1, 1]) {
      P.cyl(0.085, 0.08, 0.46, gown ? dress : pants, sd * 0.11, 0.55, -0.2, RX, 0, 0, 1, 12); S(0.08, 10, 8, gown ? dress : pants, sd * 0.11, 0.55, -0.43);
      P.cyl(0.068, 0.058, 0.46, gown ? skin : pants, sd * 0.11, 0.31, -0.45, 0, 0, 0, 1, 12);
      S(0.065, 12, 8, shoe, sd * 0.11, 0.05, -0.5, 0.85, 0.55, 1.7);
    }
    if (gown) { P.add(new THREE.CylinderGeometry(0.24, 0.27, 0.5, 18), dress, 0, 0.6, -0.2, RX, 0, 0, 1, 1, 0.5); P.cyl(0.25, 0.31, 0.38, dress, 0, 0.38, -0.44, 0, 0, 0, 0.45, 18); }
  } else if (gown) {
    P.cyl(0.19, 0.39, 1.02, dress, 0, 0.51, 0, 0, 0, 0, 0.82, 28);                                      // the long flared skirt
    P.cyl(0.395, 0.4, 0.04, new THREE.Color(dress).multiplyScalar(0.75).getHex(), 0, 0.02, 0, 0, 0, 0, 0.82, 28);   // its hem
    for (const sd of [-1, 1]) S(0.05, 10, 6, 0xd4af37, sd * 0.08, 0.03, -0.31, 0.8, 0.5, 1.4);         // gold shoes peeking out
  } else for (const sd of [-1, 1]) {
    P.cyl(0.085, 0.072, 0.84, pants, sd * 0.1, 0.44, 0, 0, 0, 0, 1, 12);                                // trousers
    P.box(0.012, 0.8, 0.03, 0x34343c, sd * 0.183, 0.44, 0);                                             // the satin stripe
    S(0.066, 12, 8, shoe, sd * 0.1, 0.05, -0.05, 0.85, 0.55, 1.75);                                     // polished shoes
  }
  // ---- the body
  const ty = o.sit ? 0.94 : 1.13;
  if (gown) {
    P.cyl(0.165, 0.15, 0.48, dress, 0, ty - 0.02, 0, 0, 0, 0, 0.74, 18);                                // the bodice
    P.cyl(0.175, 0.168, 0.12, dress, 0, ty + 0.24, 0, 0, 0, 0, 0.74, 18);
    P.cyl(0.152, 0.178, 0.12, skin, 0, ty + 0.34, 0, 0, 0, 0, 0.7, 18);                                 // bare shoulders
    P.cyl(0.155, 0.155, 0.05, o.sash || 0xd4af37, 0, ty - 0.2, 0, 0, 0, 0, 0.75, 18);                    // a gold belt
  } else {
    P.cyl(0.235, 0.19, 0.62, jacket, 0, ty, 0, 0, 0, 0, 0.62, 18);                                      // the jacket
    for (const sd of [-1, 1]) S(0.1, 12, 8, jacket, sd * 0.215, ty + 0.25, 0, 1, 0.8, 1);              // shoulders
    P.box(0.13, 0.4, 0.02, shirt, 0, ty + 0.08, -0.142);                                                 // the shirt front
    for (let k = 0; k < 3; k++) S(0.008, 6, 4, white ? 0xd4af37 : 0x111111, 0, ty + 0.18 - k * 0.09, -0.155);   // studs or brass buttons
    P.box(0.05, 0.04, 0.025, 0x0a0a0a, -0.032, ty + 0.27, -0.152, 0, 0, 0.25); P.box(0.05, 0.04, 0.025, 0x0a0a0a, 0.032, ty + 0.27, -0.152, 0, 0, -0.25); P.box(0.022, 0.03, 0.03, 0x0a0a0a, 0, ty + 0.27, -0.155);   // the bow tie
    if (!white) { for (const sd of [-1, 1]) P.box(0.075, 0.38, 0.02, 0x2c2c34, sd * 0.1, ty + 0.1, -0.135, 0, sd * 0.25, sd * 0.24);   // satin lapels
      P.cyl(0.192, 0.192, 0.08, 0x0a0a0c, 0, ty - 0.25, 0, 0, 0, 0, 0.63, 18); P.box(0.07, 0.03, 0.01, shirt, -0.13, ty + 0.18, -0.14, 0, 0.3, 0); }   // cummerbund, pocket square
    if (o.flower) S(0.032, 8, 6, o.flower, -0.14, ty + 0.2, -0.14);
  }
  // ---- the head: neck, face, ears, eyes, brows, nose, mouth
  const hy = o.sit ? 1.44 : 1.63;
  P.cyl(0.055, 0.062, 0.14, skin, 0, hy - 0.19, 0, 0, 0, 0, 1, 12);
  S(0.135, 20, 16, skin, 0, hy, 0, 0.92, 1.1, 1);
  S(0.1, 14, 10, skin, 0, hy - 0.07, -0.03, 1, 0.78, 1);                                                 // jaw and chin
  for (const sd of [-1, 1]) {
    S(0.03, 8, 6, skin, sd * 0.124, hy, 0.005, 0.5, 1, 0.8);                                             // ears
    S(0.022, 10, 8, 0xf6f6f2, sd * 0.045, hy + 0.022, -0.119, 1, 0.72, 0.5); S(0.012, 8, 6, 0x2a1a10, sd * 0.045, hy + 0.022, -0.13);   // eyes
    P.box(0.048, 0.011, 0.012, brow, sd * 0.046, hy + 0.058, -0.123, 0, 0, sd * -0.12);                 // brows
    if (gown) S(0.012, 6, 4, 0xf0e8d0, sd * 0.124, hy - 0.04, 0.0);                                    // earrings
  }
  P.add(new THREE.ConeGeometry(0.022, 0.06, 8), sk2, 0, hy - 0.012, -0.145, -RX, 0, 0);                // the nose
  P.box(0.05, 0.012, 0.01, gown ? 0xb02a3a : 0x8a4a40, 0, hy - 0.066, -0.128);                          // the mouth
  // ---- hair: short and parted for the men (some greying, some with a beard), up in a bun, a bob or long for the women
  const style = o.style || (gown ? ['bun', 'bob', 'long'][Math.floor(R() * 3)] : R() < 0.25 ? 'beard' : 'short');
  S(0.143, 18, 12, hair, 0, hy + 0.02, 0.012, 0.95, 1.1, 1.02, 0.24, 0, 0, 0, Math.PI * 2, 0, Math.PI * 0.4);   // (tipped back, so the forehead shows)
  S(0.141, 16, 10, hair, 0, hy - 0.005, 0.012, 0.95, 1.08, 1.02, 0, 0, 0, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.35);   // the back and sides
  if (style === 'short' || style === 'beard') P.box(0.07, 0.02, 0.1, hair, -0.06, hy + 0.13, -0.04, 0, 0, 0.3);   // the parting's sweep
  if (style === 'beard') S(0.098, 12, 8, hair, 0, hy - 0.085, -0.035, 1.02, 0.7, 0.98, 0, 0, 0, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  if (style === 'bun') S(0.075, 12, 8, hair, 0, hy + 0.1, 0.12);
  if (style === 'bob') S(0.152, 16, 10, hair, 0, hy - 0.02, 0.015, 0.98, 1.0, 1.05, 0, 0, 0, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.35, Math.PI * 0.35);
  if (style === 'long') { S(0.152, 16, 10, hair, 0, hy - 0.02, 0.015, 0.98, 1.0, 1.05, 0, 0, 0, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.35, Math.PI * 0.35); P.cyl(0.12, 0.1, 0.34, hair, 0, hy - 0.2, 0.08, 0.15, 0, 0, 0.55, 14); }
  if (gown && o.pearls) for (let i = 0; i < 9; i++) { const a = -1.0 + i * 0.25; S(0.013, 6, 4, 0xf4f0e8, Math.sin(a) * 0.09, hy - 0.24 - Math.cos(a) * 0.045, -0.07 - Math.cos(a) * 0.035); }
  g.add(new THREE.Mesh(guestShade(P.build()), CLUB_MAT));
  // ---- the arms: shoulder pivots, upper arm, elbow, forearm, a cuff, the hand (props hang from the same spots as before)
  const sh = o.sit ? 1.18 : 1.38, arms = [], sleeve = gown ? (o.gloves ? 0xf4f2ee : skin) : jacket, upper = gown ? skin : jacket;
  for (const sd of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(sd * (gown ? 0.22 : 0.27), sh, 0); g.add(a);
    const A = new Part();
    A.cyl(0.056, 0.05, 0.3, upper, 0, -0.15, 0, 0, 0, 0, 1, 12); A.add(new THREE.SphereGeometry(0.05, 10, 8), upper, 0, -0.3, 0);
    A.cyl(0.05, 0.043, 0.24, sleeve, 0, -0.42, 0, 0, 0, 0, 1, 12);
    if (!gown) A.cyl(0.046, 0.046, 0.04, shirt, 0, -0.55, 0, 0, 0, 0, 1, 12);   // the white cuff
    const hand = gown && o.gloves ? 0xf4f2ee : skin;
    A.add(new THREE.SphereGeometry(0.045, 12, 8), hand, 0, -0.6, -0.01, 0, 0, 0, 0.78, 1.15, 0.6); A.add(new THREE.SphereGeometry(0.018, 8, 6), hand, -sd * 0.035, -0.585, -0.03);   // hand and thumb
    if (o.drink && sd > 0) cocktailGeo(A, 0, -0.68, -0.05, o.drink);
    if (o.tray && sd > 0) { A.cyl(0.24, 0.24, 0.015, 0xd8dce0, 0, -0.64, -0.12, 0, 0, 0, 1, 20); cocktailGeo(A, -0.08, -0.632, -0.1, 0xffc8a0); cocktailGeo(A, 0.07, -0.632, -0.16, 0xd8f0ff); }
    if (white && !o.tray && sd < 0) A.box(0.03, 0.22, 0.12, 0xffffff, 0.06, -0.38, 0);   // a cloth over the barman's arm
    if (o.mic && sd < 0) A.cyl(0.03, 0.03, 0.18, 0x222222, 0, -0.62, -0.1, 0.5);
    a.add(new THREE.Mesh(guestShade(A.build()), CLUB_MAT)); arms.push(a);
  }
  g.userData.arms = arms;
  return g;
}
function fortClub(f, P0, GL, IN, g) {
  const P = GL;   // (everything in here is lit by the room's own lamps, not the sun: drawn unlit so the white stays white)
  const L = f.L, hw = f.B / 2, H1 = f.H1, H2 = f.H2, rnd = (() => { let sd = f.team === 'blue' ? 7 : 11; return () => (sd = (sd * 16807) % 2147483647) / 2147483647; })();
  const C = f.club = { dancers: [], band: [], drinkers: [], waiters: [], twinkle: [], t: 0, beat: -1 };
  const g0 = g; g = new THREE.Group(); g0.add(g); C.group = g;   // (the people and the moving parts: drawn only when you are near)
  const WH = 0xf6f4f0, WH2 = 0xe6e2da, GOLD = 0xd4af37, NAVY = 0x1c2a4a, WARM = 0xffe2a8;
  const iw = L - 2.5, idp = hw * 2 - 2.5;
  // white marble floor with thin gold lines, white walls with gold trim, a white ceiling with warm light along the edges
  IN.box(iw, 0.02, idp, 0xebe7e0, 0, H1 + 0.035, 0);
  for (let u = -L / 2 + 4; u < L / 2 - 2; u += 4) IN.box(0.04, 0.005, idp, 0xc9b88a, u, H1 + 0.048, 0);
  for (let v = -hw + 3; v < hw - 2; v += 4) IN.box(iw, 0.005, 0.04, 0xc9b88a, 0, H1 + 0.048, v);
  for (const sv of [-1, 1]) {
    IN.box(iw, H2 - H1 - 0.7, 0.05, WH, 0, (H1 + H2) / 2 - 0.3, sv * (hw - 1.23));
    for (const y of [H1 + 1.0, H2 - 1.0]) IN.box(iw, 0.06, 0.06, GOLD, 0, y, sv * (hw - 1.28));
    GL.box(iw, 0.06, 0.12, WARM, 0, H2 - 0.72, sv * (hw - 1.32));   // the warm cove light
    for (let u = -L / 2 + 5; u < L / 2 - 3; u += 7) { IN.box(0.5, H2 - H1 - 0.7, 0.3, WH2, u, (H1 + H2) / 2 - 0.3, sv * (hw - 1.4)); IN.box(0.56, 0.12, 0.36, GOLD, u, H2 - 0.85, sv * (hw - 1.4)); IN.box(0.56, 0.12, 0.36, GOLD, u, H1 + 0.08, sv * (hw - 1.4)); }   // white columns, gold capitals
  }
  IN.box(iw, 0.05, idp, 0xfaf8f4, 0, H2 - 0.63, 0);
  IN.box(0.05, H2 - H1 - 0.7, idp, WH, L / 2 - 1.23, (H1 + H2) / 2 - 0.3, 0);
  // a big window onto the Moon and the Earth down the right-hand wall (by the tables)
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const x = cv.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, 160); sky.addColorStop(0, '#02030a'); sky.addColorStop(1, '#0a0e1c'); x.fillStyle = sky; x.fillRect(0, 0, 1024, 160);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; x.fillRect(Math.random() * 1024, Math.random() * 120, Math.random() < 0.1 ? 2 : 1, Math.random() < 0.1 ? 2 : 1); }
    const eg = x.createRadialGradient(740, 52, 4, 760, 60, 40); eg.addColorStop(0, '#9fd2ff'); eg.addColorStop(0.55, '#2a6ad0'); eg.addColorStop(1, '#0a1a3a'); x.fillStyle = eg; x.beginPath(); x.arc(760, 60, 36, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(80,160,90,0.8)'; x.beginPath(); x.ellipse(748, 52, 12, 8, 0.5, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.ellipse(770, 70, 14, 5, -0.3, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#9a9a9a'; x.beginPath(); x.moveTo(0, 160); for (let i = 0; i <= 1024; i += 16) x.lineTo(i, 128 + Math.sin(i * 0.013) * 9 + Math.sin(i * 0.051) * 4); x.lineTo(1024, 160); x.fill();
    const win = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
    win.scale.x = 16 / 24; win.position.set(-15, H1 + 2.9, hw - 1.3); win.rotation.y = Math.PI; g.add(win);
    IN.box(16.4, 0.14, 0.1, GOLD, -15, H1 + 1.15, hw - 1.27); IN.box(16.4, 0.14, 0.1, GOLD, -15, H1 + 4.65, hw - 1.27); for (let u = -23; u <= -7; u += 4) IN.box(0.12, 3.6, 0.1, GOLD, u, H1 + 2.9, hw - 1.27); }
  // the stage at the front: low, with gold edging; a black grand piano, and the band
  const s0 = L / 2 - 7.5, s1 = L / 2 - 1.2, sv0 = -hw + 1.2, sv1 = hw - 7.0, sy = 0.5;
  P.box(s1 - s0, sy, sv1 - sv0, 0xf0ece4, (s0 + s1) / 2, H1 + sy / 2, (sv0 + sv1) / 2); GL.box(0.06, 0.05, sv1 - sv0, WARM, s0 - 0.02, H1 + sy - 0.03, (sv0 + sv1) / 2);
  f.decks.push({ u0: s0, u1: s1, v0: sv0, v1: sv1, y: H1 + sy });
  IN.box(0.06, H2 - H1 - 1.4, sv1 - sv0, 0x5a1a24, s1 - 0.1, (H1 + H2) / 2, (sv0 + sv1) / 2);   // a deep red curtain behind the band
  for (let v = sv0 + 0.6; v < sv1; v += 0.9) IN.box(0.08, H2 - H1 - 1.4, 0.06, 0x4a121a, s1 - 0.14, (H1 + H2) / 2, v);
  { const pu = s0 + 3.2, pv = sv0 + 2.6, py = H1 + sy;   // the grand piano
    P.box(2.0, 0.35, 1.5, 0x0c0c0e, pu, py + 0.95, pv); P.box(1.2, 0.35, 0.9, 0x0c0c0e, pu + 0.9, py + 0.95, pv - 0.3);
    P.box(2.0, 0.04, 1.4, 0x0c0c0e, pu + 0.2, py + 1.45, pv + 0.25, 0.5, 0, 0);   // the open lid
    P.box(0.3, 0.06, 1.4, 0xfafafa, pu - 1.05, py + 1.12, pv); for (const [du, dv] of [[-0.8, -0.6], [-0.8, 0.6], [0.9, 0]]) P.cyl(0.06, 0.06, 0.8, 0x0c0c0e, pu + du, py + 0.4, pv + dv);
    P.box(0.5, 0.45, 0.4, 0x0c0c0e, pu - 1.6, py + 0.23, pv); f.walls.push({ u0: pu - 1.1, u1: pu + 1.6, v0: pv - 0.8, v1: pv + 0.8, y0: H1, y1: H1 + 1.5 }); }
  const band = [[s0 + 1.6, sv0 + 2.6, 'piano', 'tux'], [s0 + 2.2, sv0 + 6.0, 'bass', 'tux'], [s0 + 1.8, sv0 + 8.6, 'sax', 'tux'], [s0 + 0.9, sv0 + 4.6, 'sing', 'gown']];
  for (const [u, v, role, kind] of band) {
    const p = guestPerson(kind, { sit: role === 'piano', mic: role === 'sing', dress: 0x8a1020, pearls: true, gloves: true, flower: role === 'sax' ? 0xd02a2a : 0 });
    p.position.set(u, H1 + sy + (role === 'piano' ? 0.05 : 0), v); p.rotation.y = role === 'piano' ? -Math.PI / 2 : Math.PI / 2; g.add(p); C.band.push({ p, role, ph: rnd() * 6 });   // (the pianist faces the keys)
    const I = new Part();
    if (role === 'bass') { I.add(new THREE.SphereGeometry(0.35, 12, 8), 0x6a3a1a, -0.3, 0.75, 0.15, 0, 0, 0, 0.5, 1.6, 0.9); I.box(0.05, 1.0, 0.07, 0x1a1210, -0.32, 1.6, 0.15); I.cyl(0.01, 0.01, 0.45, 0x888888, -0.3, 0.2, 0.15); }
    else if (role === 'sax') { I.cyl(0.035, 0.07, 0.6, 0xd4af37, -0.24, 1.05, 0.05, 0.2); I.cyl(0.07, 0.1, 0.12, 0xd4af37, -0.3, 0.76, 0.05, 1.4); }
    else if (role === 'sing') { I.cyl(0.02, 0.02, 1.5, 0xc0c0c0, -0.45, 0.75, 0); I.cyl(0.15, 0.2, 0.04, 0x333333, -0.45, 0.02, 0); I.ball(0.04, 0x333333, -0.45, 1.52, 0); }
    if (I.pos.length) { const im = new THREE.Mesh(I.build(), CLUB_MAT); im.position.copy(p.position); g.add(im); }   // (built facing -u, the way the band faces)
  }
  // a polished round dance floor in front of the stage, with couples dancing slowly
  const dfu = 10, dfv = -3, dfr = 4.6;
  IN.cyl(dfr, dfr, 0.02, 0x8a5a32, dfu, H1 + 0.05, dfv, 0, 0, 0, 1, 40); IN.cyl(dfr + 0.12, dfr + 0.12, 0.015, GOLD, dfu, H1 + 0.046, dfv, 0, 0, 0, 1, 40);
  for (let r = 1; r < dfr; r += 1.1) IN.cyl(r + 0.03, r + 0.03, 0.022, 0x7a4c2a, dfu, H1 + 0.052, dfv, 0, 0, 0, 1, 40), IN.cyl(r, r, 0.024, 0x8a5a32, dfu, H1 + 0.054, dfv, 0, 0, 0, 1, 40);
  const gowns = [0x1c2a4a, 0xd8c8a8, 0x6a1a2a, 0x1a4a3a, 0xc8ccd4, 0x2a1a3a, 0xe8d8e0];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.4, cu = dfu + Math.cos(a) * 2.4, cv = dfv + Math.sin(a) * 2.4, pair = new THREE.Group(); pair.position.set(cu, H1 + 0.06, cv); g.add(pair);
    const m = guestPerson('tux'), w = guestPerson('gown', { dress: gowns[i % gowns.length], pearls: i % 2 === 0, gloves: i === 1 });
    m.position.set(0, 0, 0.27); w.position.set(0, 0, -0.27); w.rotation.y = Math.PI; pair.add(m, w);
    for (const pp of [m, w]) { const A = pp.userData.arms; A[0].rotation.x = -1.2; A[0].rotation.z = 0.5; A[1].rotation.x = -0.9; A[1].rotation.z = -0.3; }
    C.dancers.push({ pair, ph: rnd() * 6, a, cu, cv });
  }
  // round tables with white cloths, a little lamp on each, guests in their best with cocktails
  const drinks = [0xffb0a0, 0xd8f0ff, 0xffd080, 0xb8ffd0, 0xff8aa0];
  IN.box(17.4, 0.012, 11.2, GOLD, -14.6, H1 + 0.06, 5.9); IN.box(17, 0.014, 10.8, NAVY, -14.6, H1 + 0.062, 5.9);   // a navy carpet with a gold edge under the tables
  for (let u = -22; u < -7; u += 2.5) for (let v = 1.5; v < 11; v += 2.5) IN.box(0.4, 0.004, 0.4, 0x3a4a7a, u, H1 + 0.071, v, 0, Math.PI / 4, 0);   // a pattern in it
  const tables = [[-16, 3.6], [-15.5, 8.6], [-9.5, 6.2], [-21.6, 8.6], [-3.4, 2.6]];
  for (const [u, v] of tables) {
    P.cyl(0.85, 0.85, 0.04, 0xfafafa, u, H1 + 0.78, v, 0, 0, 0, 1, 18); P.cyl(0.86, 0.95, 0.7, 0xf2f0ec, u, H1 + 0.42, v, 0, 0, 0, 1, 18);   // the cloth falls to the floor
    P.cyl(0.04, 0.06, 0.25, GOLD, u, H1 + 0.92, v); GL.cyl(0.09, 0.07, 0.1, WARM, u, H1 + 1.08, v, 0, 0, 0, 1, 10);   // the lamp
    cocktailGeo(P, u + 0.3, H1 + 0.8, v - 0.2, drinks[Math.floor(rnd() * 5)]);
    P.cyl(0.05, 0.035, 0.16, 0xf2f8ff, u - 0.28, H1 + 0.88, v + 0.15);   // a little vase of flowers
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; P.ball(0.045, [0xff5a8a, 0xffd040, 0xffffff, 0xd02a4a, 0xff9ac0, 0xa04ad0][(k + Math.floor(u)) % 6], u - 0.28 + Math.cos(a) * 0.06, H1 + 1.0 + (k % 2) * 0.03, v + 0.15 + Math.sin(a) * 0.06); }
    f.walls.push({ u0: u - 0.9, u1: u + 0.9, v0: v - 0.9, v1: v + 0.9, y0: H1, y1: H1 + 0.8 });
    for (const [du, dv, ry] of [[0, -1.35, 0], [0, 1.35, Math.PI]]) {
      P.box(0.5, 0.06, 0.5, 0xf4f2ee, u + du, H1 + 0.48, v + dv); P.box(0.5, 0.6, 0.06, 0xf4f2ee, u + du, H1 + 0.8, v + dv + (dv < 0 ? -0.24 : 0.24)); P.box(0.52, 0.04, 0.52, GOLD, u + du, H1 + 0.03, v + dv);   // white chairs
      if (rnd() < 0.85) { const gw = rnd() < 0.5, p = guestPerson(gw ? 'gown' : 'tux', { sit: true, drink: drinks[Math.floor(rnd() * 5)], dress: gowns[Math.floor(rnd() * gowns.length)], pearls: rnd() < 0.5 }); p.position.set(u + du, H1 + 0.08, v + dv * 0.97); p.rotation.y = ry; g.add(p); C.drinkers.push({ p, ph: rnd() * 6 }); }
    }
  }
  // the bar down the left wall: white with a gold top and foot rail, a lit mirror wall of bottles behind it, tall stools
  const b0 = -L / 2 + 6.5, b1 = -L / 2 + 20, bv = -hw + 3.6;
  P.box(b1 - b0, 1.1, 1.0, 0xf4f2ee, (b0 + b1) / 2, H1 + 0.55, bv); P.box(b1 - b0 + 0.2, 0.08, 1.2, GOLD, (b0 + b1) / 2, H1 + 1.14, bv); P.box(b1 - b0, 0.05, 0.05, GOLD, (b0 + b1) / 2, H1 + 0.25, bv + 0.62);
  f.walls.push({ u0: b0, u1: b1, v0: bv - 0.5, v1: bv + 0.5, y0: H1, y1: H1 + 1.1 });
  IN.box(b1 - b0, 2.2, 0.04, 0xc8d4dc, (b0 + b1) / 2, H1 + 2.2, -hw + 1.27);   // the mirror
  for (const y of [1.55, 2.2, 2.85]) { GL.box(b1 - b0, 0.04, 0.4, WARM, (b0 + b1) / 2, H1 + y - 0.03, -hw + 1.52); P.box(b1 - b0, 0.03, 0.42, 0xfafafa, (b0 + b1) / 2, H1 + y, -hw + 1.52); }
  for (let u = b0 + 0.35; u < b1 - 0.3; u += 0.36) for (const y of [1.55, 2.2, 2.85]) { const c = [0xc87a20, 0xe8e4d8, 0x2a6a3a, 0x9a3a1a, 0xd8b060][Math.floor(rnd() * 5)]; GL.cyl(0.055, 0.065, 0.3 + rnd() * 0.1, c, u, H1 + y + 0.19, -hw + 1.52); }
  IN.box(b1 - b0 + 0.3, 0.12, 0.08, GOLD, (b0 + b1) / 2, H1 + 3.4, -hw + 1.3);
  f.stations.push({ kind: 'bar', u: (b0 + b1) / 2 + 2, v: bv + 1.5, y: H1, name: 'Buy a power-up drink at the bar' });   // the bar sells power-up drinks (moonbar.js)
  const bt = guestPerson('white'); bt.position.set((b0 + b1) / 2 - 2, H1, -hw + 2.45); bt.rotation.y = Math.PI; g.add(bt); C.drinkers.push({ p: bt, ph: 0, bartender: true });
  const shk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 10), new THREE.MeshBasicMaterial({ color: 0xd8dce0 })); shk.position.set(0, -0.68, -0.05); bt.userData.arms[1].add(shk);   // the cocktail shaker
  for (let i = 0; i < 6; i++) {
    const u = b0 + 1 + i * (b1 - b0 - 2) / 5, v = bv + 1.1;
    P.cyl(0.22, 0.22, 0.06, 0xf4f2ee, u, H1 + 0.82, v); P.cyl(0.035, 0.035, 0.8, GOLD, u, H1 + 0.4, v); P.cyl(0.18, 0.18, 0.02, GOLD, u, H1 + 0.02, v);   // a stool
    if (i === 2) continue;
    const gw = i % 3 === 1, sit = i % 2 === 0, p = guestPerson(gw ? 'gown' : 'tux', { sit, drink: drinks[i % 5], dress: gowns[(i * 3) % gowns.length], pearls: true, flower: !gw && i === 4 ? 0xffffff : 0 });
    p.position.set(u, H1 + (sit ? 0.34 : 0), v + (sit ? 0 : 0.45)); g.add(p); C.drinkers.push({ p, ph: rnd() * 6 });
    cocktailGeo(P, u - 0.25, H1 + 1.18, bv + 0.2, drinks[(i + 2) % 5]);
  }
  // waiters in white jackets, carrying trays of cocktails between the bar and the tables
  for (const [path, ph] of [[[[-12, -6.8], [-12, 0.6], [-6.8, 4.2], [-2.0, 0.6]], 0], [[[-7, -6.8], [-13, 0.4], [-18.6, 6.2]], 3]]) {
    const p = guestPerson('white', { tray: true }); p.position.set(path[0][0], H1, path[0][1]); g.add(p); p.userData.arms[1].rotation.x = -1.3;
    C.waiters.push({ p, path, t: ph });
  }
  // crystal chandeliers over the tables and the dance floor
  for (const [u, v, s] of [[-12.5, 5.5, 1], [-19.5, 6.2, 0.8], [dfu, dfv, 1.3]]) {
    P.cyl(0.02, 0.02, 1.0, GOLD, u, H2 - 1.15, v); P.cyl(0.6 * s, 0.25 * s, 0.12, GOLD, u, H2 - 1.68, v, 0, 0, 0, 1, 16);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = (k % 2 ? 0.55 : 0.38) * s; GL.add(new THREE.OctahedronGeometry(0.07 * s, 0), 0xfff6e0, u + Math.cos(a) * r, H2 - 1.85 - (k % 2) * 0.25, v + Math.sin(a) * r); }
    GL.add(new THREE.SphereGeometry(0.22 * s, 10, 8), WARM, u, H2 - 1.9, v);
    const tw = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 12, 8), new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })); tw.position.set(u, H2 - 1.95, v); g.add(tw); C.twinkle.push(tw);
  }
  // velvet drapes in rich colours, tied back with gold, with a gold pelmet over each pair
  const drape = (u, v, sv, w, col) => {   // a pair of curtains on a side wall (sv: which wall), centred at u
    const vv = v - sv * 0.12, top = H2 - 0.95, bot = H1 + 0.08, h = top - bot, dark = new THREE.Color(col).multiplyScalar(0.7).getHex();
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
      const uu = u + side * (w / 2 - 0.18 - k * 0.2), pl = k % 2 ? dark : col;
      P.box(0.22, h * (k < 2 ? 1 : 0.62), 0.12 + (k % 2) * 0.06, pl, uu, top - h * (k < 2 ? 1 : 0.62) / 2, vv);   // pleats (the inner ones gathered up into the tie-back)
      if (k >= 2) P.box(0.22, h * 0.38, 0.1, pl, uu + side * (k - 1.5) * 0.12, bot + h * 0.19, vv);
    }
    for (const side of [-1, 1]) { P.box(0.5, 0.07, 0.2, GOLD, u + side * (w / 2 - 0.55), H1 + 1.7, vv - sv * 0.05); P.ball(0.08, GOLD, u + side * (w / 2 - 0.3), H1 + 1.55, vv - sv * 0.08); }   // gold tie-backs and tassels
    P.box(w + 0.3, 0.42, 0.26, col, u, top + 0.1, vv - sv * 0.04); P.box(w + 0.34, 0.08, 0.3, GOLD, u, top - 0.12, vv - sv * 0.04); P.box(w + 0.34, 0.06, 0.3, GOLD, u, top + 0.31, vv - sv * 0.04);   // the pelmet
  };
  const velvet = [0x7a1428, 0x1e3a8a, 0x0f5a3a, 0x5a1a6a, 0x8a5a10];
  [[-2.5, -1], [4.5, -1], [11.5, -1], [18.5, -1], [13.5, 1], [20.5, 1]].forEach(([u, sv], i) => drape(u, sv * (hw - 1.3), sv, 3.2, velvet[i % velvet.length]));
  for (const v of [sv0 + 0.2, sv1 - 0.2]) for (let k = 0; k < 6; k++) P.box(0.14, H2 - H1 - 1.2, 0.3, k % 2 ? 0x162c6a : 0x1e3a8a, s0 + 0.3 + k * 0.16, (H1 + H2) / 2 + 0.1, v - Math.sign(v) * k * 0.05);   // blue side drapes on the stage
  P.box(0.3, 0.5, sv1 - sv0, 0x7a1428, s0 + 0.3, H2 - 0.95, (sv0 + sv1) / 2); P.box(0.34, 0.08, sv1 - sv0, GOLD, s0 + 0.3, H2 - 1.2, (sv0 + sv1) / 2);   // and a red and gold pelmet across it
  for (let v = sv0 + 0.5; v < sv1; v += 0.5) P.ball(0.05, GOLD, s0 + 0.3, H2 - 1.28, v);   // gold fringe
  // flowers at each end of the bar
  for (const u of [b0 + 0.3, b1 - 0.3]) { P.cyl(0.14, 0.1, 0.4, GOLD, u, H1 + 1.38, bv); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.08 + (k % 4) * 0.05; P.ball(0.07, [0xff5a8a, 0xffffff, 0xd02a4a, 0xffd040][k % 4], u + Math.cos(a) * r, H1 + 1.65 + (k % 3) * 0.08, bv + Math.sin(a) * r); } }
  // the sign over the bar
  const sc = document.createElement('canvas'); sc.width = 640; sc.height = 96; const x = sc.getContext('2d');
  x.font = '600 52px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#c9a432'; x.fillText('TRANQUILITY BAR', 320, 50);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true }));
  sign.position.set((b0 + b1) / 2, H1 + 4.05, -hw + 1.3); g.add(sign);
}
// the lounge comes alive when you are near: the band plays, couples dance, guests sip, waiters do their rounds
function fortClubAnim(f, dt) {
  const C = f.club; if (!C) return;
  const pd = Math.hypot(camera.position.x - f.x, camera.position.z - f.z); C.group.visible = pd < 110 && f.alive; if (pd > 90) return;
  C.t += dt; const t = C.t, bpm = 96, beat = t * bpm / 60;
  for (const d of C.dancers) {   // a slow turn round the floor, swaying
    const a = d.a + t * 0.12; d.pair.position.x = 10 + Math.cos(a) * 2.4; d.pair.position.z = -3 + Math.sin(a) * 2.4;
    d.pair.rotation.y = -a + Math.sin(beat * Math.PI * 0.5 + d.ph) * 0.35; d.pair.position.y = f.H1 + 0.06 + Math.abs(Math.sin(beat * Math.PI * 0.5 + d.ph)) * 0.03;
  }
  for (const b of C.band) {
    const A = b.p.userData.arms, k = beat * Math.PI + b.ph;
    if (b.role === 'piano') { A[0].rotation.x = -1.25 + Math.sin(k * 2) * 0.12; A[1].rotation.x = -1.25 + Math.cos(k * 2.3) * 0.12; }
    else if (b.role === 'bass') { A[0].rotation.x = -0.9; A[0].rotation.z = 0.4; A[1].rotation.x = -0.6 + Math.max(0, Math.sin(k * 2)) * 0.35; }
    else if (b.role === 'sax') { A[0].rotation.x = -1.1; A[1].rotation.x = -0.9; b.p.rotation.z = Math.sin(k * 0.5) * 0.08; b.p.rotation.x = -0.05 + Math.sin(k * 0.25) * 0.06; }
    else { A[0].rotation.x = -1.4; A[1].rotation.x = -0.3 + Math.sin(k * 0.25) * 0.5; A[1].rotation.z = -0.3; b.p.rotation.z = Math.sin(k * 0.5) * 0.05; }
  }
  for (const d of C.drinkers) {
    const A = d.p.userData.arms;
    if (d.bartender) { A[1].rotation.x = -1.6 + Math.sin(t * 9) * 0.35; A[0].rotation.x = -1.6 + Math.sin(t * 9) * 0.35; continue; }   // shaking a cocktail
    const k = (t * 0.35 + d.ph) % 6.3; A[1].rotation.x = k < 1.1 ? -0.7 - Math.sin(k / 1.1 * Math.PI) * 1.7 : -0.7; A[0].rotation.x = -0.15 + Math.sin(t * 1.5 + d.ph) * 0.1;
  }
  for (const w of C.waiters) {   // walk the round, pause, walk back
    const n = w.path.length - 1, cyc = n * 2 + 2; w.t = (w.t + dt * 0.4) % cyc;
    let s = w.t; if (s > n + 1) s = cyc - s; s = clamp(s - 0.5, 0, n);
    const i = Math.min(n - 1, Math.floor(s)), fr = s - i, A = w.path[i], B = w.path[i + 1];
    const px = lerp(A[0], B[0], fr), pz = lerp(A[1], B[1], fr), dx = B[0] - A[0], dz = B[1] - A[1], fwd = w.t > n + 1 ? -1 : 1;
    w.p.position.set(px, f.H1 + Math.abs(Math.sin(t * 6)) * 0.02, pz); w.p.rotation.y = Math.atan2(-dx * fwd, -dz * fwd);
    const A0 = w.p.userData.arms; A0[0].rotation.x = Math.sin(t * 6) * 0.25;
  }
  for (const tw of C.twinkle) tw.material.opacity = 0.1 + 0.04 * Math.sin(t * 3 + tw.position.x);
  // the music: soft jazz, only inside (a walking bass, brushes and ride cymbal, piano chords, now and then a sax line)
  const l = fortLocal(f, player.pos.x, player.pos.z), fy = player.pos.y - f.baseY, inside = Math.abs(l.u) < f.L / 2 && Math.abs(l.v) < f.B / 2 && fy > f.H1 - 1 && fy < f.H2;
  if (!inside || typeof actx === 'undefined' || !actx || !player.alive) return;
  const b8 = Math.floor(beat * 2); if (b8 === C.beat) return; C.beat = b8;
  const vol = 0.06 + 0.04 * clamp(1 - Math.abs(l.u - (f.L / 2 - 5)) / 40, 0, 1), q = b8 % 2 === 0, bt = (b8 >> 1) % 4, bar = (b8 >> 3) % 4;
  const roots = [98, 130.8, 87.3, 87.3], root = roots[bar], walk = [1, 1.19, 1.335, 1.5][bt];   // Gm7, C7, Fmaj7 in F
  if (q) tone('triangle', root * walk, root * walk * 0.995, 0.4, vol * 1.3);              // the walking bass
  if (q && (bt === 1 || bt === 3)) noiseHit(1800, 0.16, vol * 0.45);                       // brushes on 2 and 4
  if (q || (bt % 2 === 1)) noiseHit(9500, 0.09, vol * (q ? 0.3 : 0.2));                   // the ride cymbal
  if (!q && (bt === 1 || bt === 3) && Math.random() < 0.7) for (const m of [2, 2.52, 3, 3.56]) tone('sine', root * m * 2, root * m * 2, 0.5, vol * 0.13);   // piano chords
  if (bar % 2 === 1 && Math.random() < 0.5) { const n = root * 4 * [1, 1.19, 1.335, 1.5, 1.78, 2][Math.floor(Math.random() * 6)]; tone('triangle', n, n * 0.99, 0.35, vol * 0.25); }   // the sax
}
// ---------- missile lock-on ----------
// On a missile launcher, hold the crosshair on an enemy (a soldier, a vehicle someone is in, or anything flying) and a
// box closes round it: yellow while it locks, red when it has. Fire then, and all four missiles chase that target.
let _lockBox = null;
function fortLockOn(s, dir, dt) {
  if (!_lockBox) {
    _lockBox = document.createElement('div');
    _lockBox.style.cssText = 'position:fixed;width:56px;height:56px;margin:-28px 0 0 -28px;border:2px solid #ffd040;border-radius:6px;pointer-events:none;z-index:7;display:none;font:700 11px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:1px;color:#ffd040;text-align:center;box-sizing:border-box';
    _lockBox.innerHTML = '<div style="position:absolute;top:-17px;left:-30px;right:-30px">LOCKING</div>'; document.body.appendChild(_lockBox);
  }
  // the enemy nearest the middle of your view (within a small circle round the crosshair, and in range)
  let best = null, ba = 0.11;
  const consider = (o, p, yOff) => {
    const to = new THREE.Vector3(p.x - camera.position.x, p.y + yOff - camera.position.y, p.z - camera.position.z), d = to.length();
    if (d < 12 || d > 650) return; const a = Math.acos(clamp(to.dot(dir) / d, -1, 1)); if (a < ba) { ba = a; best = o; }
  };
  for (const c of chars) if (c.alive && c.team !== player.team && !c.vehicle && !c.gv) consider(c, c.pos, 1);
  for (const v of gvehicles) if (v.alive && v.team !== player.team && occupants(v).length) consider(v, v.pos, 1.5);
  for (const pl of planes) if (pl.alive !== false && pl.team !== player.team) consider(pl, pl.pos, 0);
  if (best && best === s.lockObj) s.lockT = (s.lockT || 0) + dt; else { s.lockObj = best; s.lockT = 0; }
  if (!best) { _lockBox.style.display = 'none'; return null; }
  const p = best.pos.clone(); p.y += best.T ? 1.5 : planes.indexOf(best) >= 0 ? 0 : 1; p.project(camera);
  if (p.z > 1) { _lockBox.style.display = 'none'; return null; }
  const locked = s.lockT >= 0.7, k = locked ? 1 : 1.9 - s.lockT / 0.7 * 0.9;
  _lockBox.style.display = 'block'; _lockBox.style.left = ((p.x + 1) / 2 * innerWidth) + 'px'; _lockBox.style.top = ((1 - p.y) / 2 * innerHeight) + 'px';
  _lockBox.style.transform = `scale(${k.toFixed(2)})`; _lockBox.style.borderColor = _lockBox.style.color = locked ? '#ff3a3a' : '#ffd040';
  _lockBox.firstChild.textContent = locked ? 'LOCKED: FIRE' : 'LOCKING';
  return locked ? best : null;
}
