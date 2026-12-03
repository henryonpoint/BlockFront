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
