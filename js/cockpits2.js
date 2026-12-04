// ===================== cockpits2.js : cockpits for the newer aircraft, each of its own era =====================
// WWII: the P-38 (a control wheel instead of a stick, a gun nose ahead and an engine with a spinning propeller out on each
// side) and the Me 262 (a dark grey German panel, a heavy framed canopy, and two jet engines either side of you).
// Cold War: the F-4 Phantom and the SR-71 Blackbird, with walls of round dials and no screens at all (the SR-71 sees out
// through small heavy-framed windows). Modern: the A-10, a titanium tub with mostly dials, a head-up display and a big
// bubble canopy.
// ---- WWII fighters ----
function ckWW2(K, o) {
  const S = K.S, hw = o.hw || 0.47, gy = CK.GY, wall = o.wall, dk = o.wallDk, blk = 0x161718, frame = o.frame; K.hw = hw;
  S.box(hw * 2, 0.04, 2.4, o.floor || 0x3c4138, 0, 0.6, -0.4);
  for (const s of [-1, 1]) { S.box(0.04, 0.72, 2.4, wall, s * hw, 0.95, -0.4); S.box(0.08, 0.05, 2.4, dk, s * (hw - 0.02), 1.3, -0.4); for (let i = 0; i < 5; i++) S.box(0.03, 0.7, 0.03, dk, s * (hw - 0.03), 0.95, 0.6 - i * 0.45); S.box(0.03, 0.03, 2.4, dk, s * (hw - 0.03), 1.0, -0.4); }
  S.box(hw * 2, 0.72, 0.04, wall, 0, 0.95, -1.6);
  S.box(0.13, 0.2, 0.42, blk, -hw + 0.09, 0.98, -0.55); S.box(0.14, 0.2, 0.34, blk, hw - 0.1, 0.98, -0.5); S.box(0.1, 0.12, 0.2, 0x2a2c2a, hw - 0.08, 1.08, -0.05);
  { const P = new Part(); for (let i = 0; i < (o.levers || 1); i++) { P.box(0.022, 0.16, 0.022, 0x8a8d92, i * 0.04, 0.08, 0); P.ball(0.03, i ? 0xb02020 : 0x1a1a1a, i * 0.04, 0.17, 0); } K.mover('throttle', P, -hw + 0.08, 1.06, -0.5); }
  S.box(0.9, 0.035, 0.36, blk, 0, gy, -1.15); S.box(0.9, 0.06, 0.05, blk, 0, gy - 0.014, -0.975);
  S.box(0.46, 0.08, 0.46, o.seat || 0x4c5246, 0, 0.8, -0.1); S.box(0.46, 0.9, 0.06, o.seat || 0x4c5246, 0, 1.25, 0.2); S.box(0.5, 0.5, 0.03, 0x343a30, 0, 1.78, 0.25);
  if (o.yoke) {   // a control wheel on a column (the P-38's twin engines were flown with a wheel, like a bomber)
    K.yoke = true; const C = new Part(); C.box(0.05, 0.5, 0.05, 0x1a1b1c, 0, 0.25, 0); const col = K.mover('stick', C, 0, 0.6, -0.78);
    const W = new Part(); W.add(new THREE.TorusGeometry(0.13, 0.016, 6, 20, Math.PI * 1.4), 0x15161a, 0, 0, 0, 0, 0, Math.PI * 0.8); W.box(0.25, 0.026, 0.024, 0x15161a, 0, 0, 0); W.cyl(0.04, 0.04, 0.03, 0x9a7a30, 0, 0, 0.012, Math.PI / 2, 0, 0, 1, 12);
    const wm = new THREE.Mesh(W.build(), K.mat); wm.position.set(0, 0.52, 0.03); col.add(wm); K.movers.wheel1 = wm;
  } else ckStick(K);
  for (const s of [-1, 1]) S.box(0.12, 0.16, 0.03, 0x3a3d41, s * 0.2, 0.76, -1.3, 0.4, 0, 0);
  // the reflector gunsight
  S.box(0.13, 0.1, 0.17, blk, 0, gy + 0.065, -1.07); for (const s of [-1, 1]) S.box(0.008, 0.13, 0.012, blk, s * 0.07, gy + 0.18, -1.09, -0.5, 0, 0); K.pane(0.13, 0.13, 0, gy + 0.18, -1.09, -0.5, 0xffe2a0, 0.2);
  // the canopy frame: a flat armoured windscreen, then a heavy framed canopy (many panes) over your head
  for (const s of [-1, 1]) S.box(0.035, 0.66, 0.04, frame, s * 0.24, gy + 0.3, -1.2, 0.6, 0, s * 0.09);
  S.box(0.44, 0.035, 0.04, frame, 0, gy + 0.57, -1.01); ckBow(K, { r: hw - 0.01, z: -0.92, lean: 0.22, tall: 1.34, t: 0.03, col: frame, n: 14 });
  for (const zz of o.hoops || [-0.45, 0.05]) ckBow(K, { r: hw - 0.01, z: zz, lean: 0, tall: 1.3, t: 0.028, col: frame, n: 12 });
  for (const s of [-1, 1]) for (const yy of o.rails || [1.62]) S.box(0.03, 0.03, 1.2, frame, s * (hw - 0.07), yy, -0.45);
  S.box(0.03, 0.03, 1.1, frame, 0, 1.3 + (hw - 0.01) * 1.3, -0.45);   // the spine of the canopy along the top
  // what lies ahead of you
  if (o.nose === 'twin') {   // a short gun nose in the middle, and an engine with its propeller out on each side
    S.cyl(0.3, 0.42, 1.8, o.skin, 0, 0.92, -2.4, -Math.PI / 2, 0, 0, 1, 16); for (const x of [-0.08, 0.08]) S.cyl(0.02, 0.02, 0.6, blk, x, 1.08, -3.4, Math.PI / 2);
    for (const s of [-1, 1]) { S.cyl(0.42, 0.5, 4.2, o.skin, s * 2.5, 0.8, -2.0, -Math.PI / 2, 0, 0, 1, 14); S.cyl(0.02, 0.26, 0.6, o.spin || 0x8a8d92, s * 2.5, 0.8, -4.3, -Math.PI / 2, 0, 0, 1, 12); K.disc(1.45, s * 2.5, 0.8, -4.2, 0xd8d8cc, 0.1); S.box(2.0, 0.12, 1.6, o.skin, s * 1.25, 0.62, -0.9); }
  } else if (o.nose === 'jets') {   // a long sharp nose, and a jet engine slung under each wing
    S.cyl(0.32, 0.48, 3.4, o.skin, 0, 0.88, -3.1, -Math.PI / 2, 0, 0, 1, 3);
    for (const s of [-1, 1]) { S.cyl(0.45, 0.5, 3.4, o.skin, s * 2.25, 0.25, -1.6, -Math.PI / 2, 0, 0, 1, 14); S.cyl(0.36, 0.36, 0.05, 0x111111, s * 2.25, 0.25, -3.32, Math.PI / 2, 0, 0, 1, 14); S.box(5.0, 0.1, 1.6, o.skin, s * 2.6, 0.55, -0.3, 0, -s * 0.28, 0); }
  }
  // the panel: round dials on a plate, an engine group per engine
  K.panel(1024, 512, 0.92, 0.46, [0, gy - 0.03 - 0.23 * Math.cos(0.28), -1.05 + 0.23 * Math.sin(0.28)], [-0.28, 0, 0], (c, P, S0) => {
    c.fillStyle = o.panelBg; c.fillRect(0, 0, 1024, 512); ckPlate(c, 60, 6, 904, 430, o.plate, 18);
    c.strokeStyle = o.ring; c.lineWidth = 2.5; ckRR(c, 250, 24, 372, 290, 16); c.stroke();
    const L = o.labels;
    P.live(256, 30, 360, 278, (c, S) => { c.fillStyle = o.plate; c.fillRect(0, 0, 360, 278); dAsi(c, 64, 72, 50, S, { max: o.asiMax || 800, unit: 'KM/H' }); dBall(c, 180, 72, 50, S); dAlt(c, 296, 72, 50, S); dCompass(c, 64, 206, 50, S); dTurn(c, 180, 206, 50, S); dVsi(c, 296, 206, 50, S); }, 1.5);
    P.live(640, 30, 300, 278, (c, S) => { c.fillStyle = o.plate; c.fillRect(0, 0, 300, 278);
      for (let e = 0; e < 2; e++) { const x = 70 + e * 150; dRpm(c, x, 72, 46, S, { nums: i => i * (o.jet ? 1 : 4), label: o.jet ? L.rpm : 'RPM ' + (e ? 'R' : 'L') }); ckDial(c, x, 202, 46, { n: 10, step: 2, nums: i => i * (o.jet ? 100 : 10), v: 0.3 + 0.55 * S.thr, label: o.jet ? L.temp : 'BOOST ' + (e ? 'R' : 'L'), arc: [[0.85, 1, '#d83a2a']] }); }
    }, 1.2);
    dClock(c, 150, 96, 44); dGauge(c, 150, 220, 36, 0.55, L.oil); dGauge(c, 100, 290, 26, 0.4, 'O2'); ckLamp(c, 190, 290, 22, 18, '', '#40e060', true); ckLabel(c, L.gear, 160, 322, 10);
    ckPlate(c, 240, 330, 544, 96, o.sub, 6); ckSwitches(c, 280, 364, 12, 42, L.sw);
    ckKnob(c, 512, 474, 26); ckLabel(c, L.fuel, 512, 444, 10); c.fillStyle = '#c0221c'; ckRR(c, 820, 350, 60, 22, 6); c.fill(); ckLabel(c, L.brake, 850, 362, 10, '#ffffff');
  });
}
CK.defs.p38 = { build(K) { ckWW2(K, { wall: 0x5f6a52, wallDk: 0x454f3c, frame: 0x2a2e26, nose: 'twin', skin: 0xa9aeb3, spin: 0x2f6fe0, yoke: true, levers: 2, hoops: [-0.5, -0.1, 0.25], panelBg: '#1c1d1e', plate: '#121314', ring: '#e8e4d0', sub: '#1b1c1d',
  labels: { oil: 'OIL', gear: 'WHEELS', fuel: 'FUEL TANKS', brake: 'BRAKE', sw: ['GEN L', 'GEN R', 'BATT', 'GUNS', 'CANNON', 'CAMERA', 'PITOT', 'NAV', 'LAND', 'START L', 'START R', 'BOOST'] } }); } };
CK.defs.me262 = { build(K) { ckWW2(K, { wall: 0x3a3e42, wallDk: 0x2c2f33, floor: 0x2a2c2e, frame: 0x24272a, seat: 0x45484c, nose: 'jets', skin: 0x7d8574, levers: 2, jet: true, hoops: [-0.55, -0.2, 0.15], rails: [1.5, 1.72], asiMax: 1000, panelBg: '#2a2c2f', plate: '#1d1f22', ring: '#c8c4b0', sub: '#232528',
  labels: { oil: 'ÖLDRUCK', gear: 'FAHRWERK', fuel: 'KRAFTSTOFF', brake: 'BREMSE', rpm: 'DREHZAHL', temp: 'GASTEMP.', sw: ['ZÜNDUNG', 'BATT', 'GEN', 'WAFFEN', 'REVI', 'FUNK', 'PITOT', 'POS.LT', 'LANDE', 'START L', 'START R', 'PUMPE'] } }); } };
// ---- Cold War jets: everything is a round dial ----
function ckAnalogJet(K, o) {
  ckJetTub(K, { wall: o.wall, sill: o.sill, cons: o.cons }); ckConsoles(K, { col: o.consCol, plate: o.consPlate }); ckStick(K); ckThrottle(K, 2);
  const S = K.S, gy = CK.GY;
  if (o.slits) {   // the SR-71: heavy frames leave only small windows; the view ahead is through two narrow panes
    for (const s of [-1, 1]) { S.box(0.42, 0.62, 0.05, 0x111214, s * 0.39, gy + 0.33, -1.06, 0.45, 0, 0); S.box(0.06, 0.66, 0.06, 0x111214, s * 0.05, gy + 0.33, -1.06, 0.45, 0, 0); }
    S.box(1.2, 0.2, 0.06, 0x111214, 0, gy + 0.62, -0.92, 0.45, 0, 0); S.box(1.2, 0.5, 1.2, 0x111214, 0, gy + 0.85, -0.3);   // a solid roof over you
    for (const s of [-1, 1]) S.box(0.05, 0.5, 1.1, 0x111214, s * 0.6, gy + 0.45, -0.35);
  } else {
    ckBow(K, { mirrors: o.mirrors, t: 0.032, col: o.frame });
    for (const s of [-1, 1]) K.S.box(0.04, 0.86, 0.045, o.frame, s * 0.26, 1.7, -1.1, 0.75, 0, s * 0.12);   // the windscreen's two thick posts
    ckBow(K, { z: -0.3, lean: 0, t: 0.03, col: o.frame, tall: 1.2 });
  }
  if (o.sight) { S.box(0.2, 0.08, 0.18, 0x151617, 0, gy + 0.05, -1.06); K.pane(0.2, 0.18, 0, gy + 0.18, -1.08, -0.4, 0xffe2a0, 0.18); K.hud = { x: 0, y: gy + 0.18, z: -1.08, w: 0.2, h: 0.18 }; }
  else if (o.hud) ckHud(K, { w: 0.34, h: 0.32 });
  ckJetPanel(K, (c, P, S0) => {
    c.fillStyle = o.bg; c.fillRect(0, 0, 1024, 512); ckPlate(c, 110, 4, 804, 500, o.plate, 14);
    ckLamp(c, 330, 10, 70, 22, o.warn[0], '#ffb020', false); ckLamp(c, 624, 10, 70, 22, o.warn[1], '#ff3a2a', false); ckLamp(c, 470, 10, 84, 22, o.warn[2], '#ffb020', false);
    P.live(330, 40, 364, 300, (c, S) => { c.fillStyle = o.plate; c.fillRect(0, 0, 364, 300); dBall(c, 182, 92, 70, S); dAsi(c, 56, 92, 50, S, { max: o.asiMax }); dAlt(c, 308, 92, 50, S); dCompass(c, 182, 232, 58, S); dVsi(c, 56, 228, 46, S); dTurn(c, 308, 228, 46, S); }, 1.4);
    P.live(124, 40, 200, 300, (c, S) => { c.fillStyle = o.plate; c.fillRect(0, 0, 200, 300); for (let e = 0; e < 2; e++) { dRpm(c, 52 + e * 96, 56, 40, S, { label: 'RPM ' + (e ? 'R' : 'L') }); dGauge(c, 52 + e * 96, 150, 40, 0.3 + 0.55 * S.thr + (S.ab ? 0.12 : 0), 'EGT ' + (e ? 'R' : 'L')); dGauge(c, 52 + e * 96, 244, 34, 0.25 + 0.6 * S.thr, 'FF ' + (e ? 'R' : 'L')); } }, 1.2);
    P.live(700, 40, 200, 300, (c, S) => { c.fillStyle = o.plate; c.fillRect(0, 0, 200, 300); ckTape(c, 10, 16, 16, 120, 0.4 + S.pitch, '#ecece4', 'AOA'); dGauge(c, 120, 60, 44, Math.min(1, S.alt / 2000), o.extra[0]); dClock(c, 60, 196, 40); dGauge(c, 150, 196, 40, 0.7, o.extra[1]); dGauge(c, 150, 270, 26, 0.5, 'OXY'); }, 1.2);
    ckGear(c, 126, 352); ckPlate(c, 240, 352, 544, 100, o.sub, 6); ckSwitches(c, 274, 388, 12, 44, o.sw);
    ckLcd(c, 800, 360, 100, 30, [o.fuel], '#f0f0e0', 16); ckLabel(c, 'FUEL', 850, 404, 10);
  });
}
CK.defs.f4 = { build(K) { ckAnalogJet(K, { wall: 0x3c4146, sill: 0x585e65, cons: 0x2b2f33, consCol: '#2a2d31', consPlate: '#33373c', frame: 0x23262a, mirrors: [-0.3, 0, 0.3], sight: true, bg: '#202326', plate: '#2c2f33', sub: '#24272a', asiMax: 1600,
  warn: ['MASTER CAUT', 'FIRE', 'RADAR ON'], extra: ['RDR ALT', 'CABIN'], fuel: '12400', sw: ['GEN L', 'GEN R', 'BATT', 'RADAR', 'MASTER ARM', 'GUNPOD', 'MSL', 'PITOT', 'NAV', 'LAND', 'HOOK', 'DROP TANK'] }); } };
CK.defs.sr71 = { build(K) { ckAnalogJet(K, { wall: 0x2e3236, sill: 0x44494e, cons: 0x24272b, consCol: '#222428', consPlate: '#2b2e32', frame: 0x111214, slits: true, bg: '#18191b', plate: '#222427', sub: '#1d1f22', asiMax: 3600,
  warn: ['UNSTART', 'FIRE', 'MACH TRIM'], extra: ['CIT TEMP', 'SUIT O2'], fuel: '38200', sw: ['INLET L', 'INLET R', 'SPIKE L', 'SPIKE R', 'TEB', 'ANS', 'DAFICS', 'ASTRO', 'CAMERA', 'SUIT VENT', 'PITOT', 'DRAG CHUTE'] }); } };
CK.defs.a10 = { build(K) { ckAnalogJet(K, { wall: 0x5a6150, sill: 0x737a68, cons: 0x3b4136, consCol: '#343a30', consPlate: '#41483c', frame: 0x2a2d2a, mirrors: [-0.34, 0.34], hud: true, bg: '#262a25', plate: '#30352f', sub: '#2a2e28', asiMax: 900,
  warn: ['MASTER CAUT', 'GUN UNSAFE', 'LASTE'], extra: ['HYD L', 'HYD R'], fuel: '10650', sw: ['GEN L', 'GEN R', 'BATT', 'APU', 'GUN ARM', 'GUN RATE', 'TGP', 'CMS', 'PITOT', 'NAV', 'LAND', 'SAS'] }); } };
// (the cockpit list in cockpits.js lent these planes the nearest cockpit; they now have their own)
// ---------- the Talon starfighter: a clean white cockpit from the future ----------
// White moulded walls with glowing blue strips, a black glass dashboard holding three big screens (sensor sweep, a
// flight and ship status display, and a tactical display), a strip of glowing touch keys under them, touch screens on the side
// consoles instead of switches, a side stick and a throttle, and a blue holographic HUD.
function ckFutureKeys(c, x, y, n, w, h, gap, labels, col) {
  for (let i = 0; i < n; i++) { const bx = x + i * (w + gap); c.fillStyle = 'rgba(80,200,255,0.10)'; ckRR(c, bx, y, w, h, 5); c.fill(); c.strokeStyle = col || '#5ad0ff'; c.lineWidth = 1.5; ckRR(c, bx + 0.5, y + 0.5, w - 1, h - 1, 5); c.stroke(); if (labels && labels[i]) ckLabel(c, labels[i], bx + w / 2, y + h / 2, Math.min(11, h * 0.42), col || '#9fe6ff'); }
}
function ckFutureStatus(c, r, S) {   // the middle screen: speed and height, throttle, hull, heading, and the ship seen from above
  const w = r.w, h = r.h; c.fillStyle = '#020910'; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); g.addColorStop(0, 'rgba(40,140,220,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(90,208,255,0.25)'; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, h * i / 6); c.lineTo(w, h * i / 6); c.stroke(); }
  ckFont(c, 13, 700); c.fillStyle = '#7fe8ff'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('TALON  //  SHIP STATUS', 12, 10);
  // the hull ring: how much damage the ship can still take
  const cx = w * 0.3, cy = h * 0.55, R = Math.min(w, h) * 0.26; c.lineWidth = 10; c.strokeStyle = 'rgba(90,208,255,0.15)'; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
  c.strokeStyle = S.hp > 0.5 ? '#5ad0ff' : S.hp > 0.25 ? '#ffc040' : '#ff4a3a'; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * S.hp)); c.stroke();
  c.fillStyle = '#dff8ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; ckFont(c, 26, 800); c.fillText(Math.round(S.hp * 100) + '%', cx, cy - 6); ckFont(c, 11, 700); c.fillStyle = '#7fe8ff'; c.fillText('HULL', cx, cy + 18);
  // the ship from above, in the middle of the ring
  c.save(); c.translate(cx, cy + R * 0.62); c.fillStyle = 'rgba(160,230,255,0.7)'; c.beginPath(); c.moveTo(0, -12); c.lineTo(10, 8); c.lineTo(3, 5); c.lineTo(0, 9); c.lineTo(-3, 5); c.lineTo(-10, 8); c.closePath(); c.fill(); c.restore();
  // speed, height and climb on the right
  const tx = w * 0.6; ckFont(c, 11, 700); c.textAlign = 'left'; c.fillStyle = '#7fe8ff';
  const row = (lab, val, y) => { c.fillStyle = '#7fe8ff'; ckFont(c, 11, 700); c.fillText(lab, tx, y); c.fillStyle = '#ffffff'; ckFont(c, 24, 800); c.fillText(val, tx, y + 20); };
  row('SPEED  km/h', String(Math.round(S.spd)), h * 0.2); row('HEIGHT  m', String(Math.round(S.alt)), h * 0.42); row('CLIMB  m/s', (S.vs >= 0 ? '+' : '') + (S.vs || 0).toFixed(1), h * 0.64);
  // the throttle bar along the bottom
  const bx = 12, by = h - 22, bw = w - 24; c.fillStyle = 'rgba(90,208,255,0.15)'; c.fillRect(bx, by, bw, 10); c.fillStyle = '#5ad0ff'; c.fillRect(bx, by, bw * S.thr, 10); ckFont(c, 10, 700); c.fillStyle = '#9fe6ff'; c.textAlign = 'left'; c.fillText('THRUST ' + Math.round(S.thr * 100) + '%', bx, by - 10);
  ckFont(c, 12, 800); c.textAlign = 'right'; c.fillStyle = '#ffffff'; c.fillText(String(Math.round(S.hdg)).padStart(3, '0') + '°', w - 12, 18);
}
// No jet parts here: no stick between the knees, no throttle lever, no HUD glass, no canopy frame. You sit in a
// white moulded pod behind a wide window held by two thick pillars, under an overhead console. You fly with two
// hand controllers on the armrests, the dashboard is black glass with screens, two holographic panels float either
// side, and a small blue holo ring marks where the lasers go.
function ckHoloPanel(K, w, h, pos, rotY, paint) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const c = cv.getContext('2d'); paint(c, cv.width, cv.height);
  const tx = new THREE.CanvasTexture(cv); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(...pos); m.rotation.y = rotY; K.g.add(m); return m;
}
CK.defs.starfighter = {
  build(K) {
    const W = 0xeef1f4, W2 = 0xdde2e8, W3 = 0xc9d0d8, S = K.S;
    ckJetTub(K, { wall: W, sill: 0xf8f9fb, cons: W2, dark: W3, hw: 0.68, noHandle: true });
    S.box(0.6, 1.15, 0.14, W2, 0, 1.36, 0.21); S.box(0.6, 0.14, 0.6, W2, 0, 0.82, -0.1); S.box(0.07, 1.05, 0.15, 0x2f6fe0, 0, 1.38, 0.2); S.box(0.62, 0.3, 0.2, W, 0, 2.0, 0.2);   // a white pod seat with a head pad
    // the window pillars, the frame along the top of the window and the overhead console
    for (const sd of [-1, 1]) { const L = 1.05, b = new THREE.BoxGeometry(0.07, L, 0.1); b.rotateX(0.5); b.rotateZ(sd * 0.12); S.add(b, W, sd * 0.69, 1.78, -1.05); }
    S.box(1.5, 0.1, 0.16, W, 0, 2.24, -0.78); S.box(1.2, 0.08, 0.9, W2, 0, 2.3, 0.2); S.box(0.9, 0.05, 0.6, 0x0b1016, 0, 2.255, 0.2);
    // armrests with the two hand controllers
    for (const sd of [-1, 1]) { S.box(0.16, 0.08, 0.6, W, sd * 0.43, 1.06, 0.02); S.cyl(0.035, 0.045, 0.16, W2, sd * 0.43, 1.18, -0.16, -0.25, 0, 0, 1, 10); S.box(0.06, 0.04, 0.08, W, sd * 0.43, 1.27, -0.19); }
    const glow = new THREE.MeshBasicMaterial({ color: 0x5ad0ff }), gx = (gw, gh, gd, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), glow); m.position.set(x, y, z); K.g.add(m); };
    for (const sd of [-1, 1]) { gx(0.012, 0.012, 2.3, sd * 0.64, 1.335, -0.45); gx(0.012, 0.012, 1.3, sd * 0.43, 1.11, 0); gx(0.03, 0.02, 0.03, sd * 0.43, 1.295, -0.19); }
    gx(1.2, 0.01, 0.01, 0, 0.83, -0.86); gx(1.3, 0.01, 0.01, 0, 2.185, -0.72); for (let i = -2; i <= 2; i++) gx(0.08, 0.006, 0.05, i * 0.17, 2.229, 0.2);
    // the holo ring gunsight, out in front
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.034, 32), new THREE.MeshBasicMaterial({ color: 0x6fe8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.set(0, CK.eye.y, -1.5); K.g.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.004, 10), ring.material); dot.position.set(0, CK.eye.y, -1.5); K.g.add(dot);
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.002), ring.material); t.position.set(Math.cos(a) * 0.045, CK.eye.y + Math.sin(a) * 0.045, -1.5); t.rotation.z = a; K.g.add(t); }
    // two holographic panels floating either side
    ckHoloPanel(K, 0.3, 0.2, [-0.5, 1.58, -0.85], 0.55, (c, w, h) => {
      c.strokeStyle = '#5ad0ff'; c.lineWidth = 2; ckRR(c, 2, 2, w - 4, h - 4, 10); c.stroke(); ckFont(c, 15, 800); c.fillStyle = '#9fe6ff'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('SHIELDS', 12, 10);
      for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(90,208,255,' + (0.9 - i * 0.25) + ')'; c.beginPath(); c.ellipse(w / 2, h * 0.62, 38 + i * 16, 22 + i * 10, 0, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = '#cff4ff'; c.beginPath(); c.moveTo(w / 2, h * 0.62 - 14); c.lineTo(w / 2 + 16, h * 0.62 + 10); c.lineTo(w / 2, h * 0.62 + 4); c.lineTo(w / 2 - 16, h * 0.62 + 10); c.closePath(); c.fill();
    });
    ckHoloPanel(K, 0.3, 0.2, [0.5, 1.58, -0.85], -0.55, (c, w, h) => {
      c.strokeStyle = '#5ad0ff'; c.lineWidth = 2; ckRR(c, 2, 2, w - 4, h - 4, 10); c.stroke(); ckFont(c, 15, 800); c.fillStyle = '#9fe6ff'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('WEAPONS', 12, 10);
      ckFont(c, 12, 700); for (const [k, t] of [[0, 'TWIN LASERS   READY'], [1, 'SEEKER MISSILES'], [2, 'TARGET LOCK  AUTO']]) { c.fillStyle = k === 0 ? '#7af0ff' : '#5ab0d8'; c.fillText(t, 14, 40 + k * 24); c.fillRect(14, 56 + k * 24, (w - 28) * (k === 1 ? 0.6 : 1), 3); }
    });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#e9edf1'; c.fillRect(0, 0, 1024, 512);
      const gg = c.createLinearGradient(0, 0, 0, 512); gg.addColorStop(0, '#0b1016'); gg.addColorStop(1, '#05080c'); c.fillStyle = gg; ckRR(c, 40, 10, 944, 470, 26); c.fill();   // the black glass
      c.strokeStyle = 'rgba(90,208,255,0.55)'; c.lineWidth = 2; ckRR(c, 41, 11, 942, 468, 26); c.stroke();
      const L = { x: 64, y: 34, w: 270, h: 300 }, M = { x: 362, y: 26, w: 300, h: 330 }, R = { x: 690, y: 34, w: 270, h: 300 };
      for (const q of [L, M, R]) { c.strokeStyle = 'rgba(90,208,255,0.4)'; c.lineWidth = 1.5; ckRR(c, q.x - 4, q.y - 4, q.w + 8, q.h + 8, 10); c.stroke(); }
      ckLiveScr(P, L, '#020910', (c, r, S) => pgRadar(c, r, '#5ad0ff', S, 'SENSORS'));
      P.live(M.x, M.y, M.w, M.h, (c, S) => ckFutureStatus(c, { w: M.w, h: M.h }, S));
      ckLiveScr(P, R, '#020910', (c, r, S) => pgTsd(c, r, S, { ring: '#5ad0ff', title: 'TACTICAL' }));
      ckFutureKeys(c, 70, 374, 8, 98, 34, 11, ['SHIELD', 'LASERS', 'TARGET', 'COMMS', 'NAV', 'LIGHTS', 'DAMPERS', 'WARP'], '#5ad0ff');
      ckFutureKeys(c, 70, 422, 5, 160, 34, 21, ['POWER 100%', 'COOLANT OK', 'O2 98%', 'GRAV 0.17 G', 'LINK: BASE'], '#7fe8ff');
    });
    for (const s of [-1, 1]) K.panel(128, 512, 0.23, 0.92, [s * (0.68 - 0.17), 1.062, -0.02], [-Math.PI / 2, 0, 0], (c) => {
      c.fillStyle = '#dfe4ea'; c.fillRect(0, 0, 128, 512); c.fillStyle = '#060b10'; ckRR(c, 8, 8, 112, 496, 12); c.fill();
      ckFutureKeys(c, 18, 22, 1, 92, 40, 0, [s > 0 ? 'WEAPONS' : 'ENGINES'], '#5ad0ff');
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(90,208,255,' + (0.12 + (i % 3) * 0.12) + ')'; ckRR(c, 18, 80 + i * 56, 92, 44, 6); c.fill(); ckLabel(c, ['PWR', 'TRIM', 'AUX', 'RCS', 'CAM', 'SYS'][i], 64, 102 + i * 56, 12, '#cff4ff'); }
      for (let i = 0; i < 12; i++) { c.fillStyle = i % 4 === 0 ? '#5ad0ff' : 'rgba(90,208,255,0.25)'; c.fillRect(20 + (i % 6) * 15, 430 + Math.floor(i / 6) * 22, 10, 14); }
    });
  },
};
