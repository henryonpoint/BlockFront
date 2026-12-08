// ===================== models.js : detailed soldiers (kneecaps, elbows, armour) and their weapons =====================
// Each body part is ONE mesh built from many coloured shapes, so a soldier with far more detail than
// before still takes fewer draw calls. Arms use two-bone IK so both hands really hold the gun.
const SOLDIER_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const TEAM_LOOK = {
  blue: { uni: 0x3d5275, uni2: 0x2c3b55, armor: 0x2a62d0, armorD: 0x1c459a, accent: 0x7db4ff },
  red: { uni: 0x75443d, uni2: 0x55302c, armor: 0xcc3232, armorD: 0x962222, accent: 0xff8a7a },
  green: { uni: 0x3f5a3a, uni2: 0x2d4229, armor: 0x2f9a4a, armorD: 0x1f6e33, accent: 0x8ff0a8 },
  yellow: { uni: 0x6b5a32, uni2: 0x4e4124, armor: 0xd4a52a, armorD: 0x9a771c, accent: 0xffe58a },
};
if (typeof AFGHAN !== 'undefined' && AFGHAN) {   // Desert Combat: US troops in desert tan, the Iraqi army in olive green
  Object.assign(TEAM_LOOK.blue, { uni: 0xb8a27a, uni2: 0x9a855e, armor: 0xa88e62, armorD: 0x7e6a48, accent: 0x7db4ff });
  Object.assign(TEAM_LOOK.red, { uni: 0x5c6240, uni2: 0x474c31, armor: 0x50563a, armorD: 0x3c412a, accent: 0xff8a7a });
}
if (typeof MOON !== 'undefined' && MOON) {   // the Moon: white pressure suits, with the team colour on the chest unit, the bands and the helmet stripe
  Object.assign(TEAM_LOOK.blue, { uni: 0xe6e9ee, uni2: 0xbcc3cd, armor: 0x2a6ae0, armorD: 0x1c4aa6, accent: 0x7db4ff });
  Object.assign(TEAM_LOOK.red, { uni: 0xebe7e4, uni2: 0xcdc4bf, armor: 0xd63a32, armorD: 0x9c2622, accent: 0xff8a7a });
}
if (typeof ZD30 !== 'undefined' && ZD30) {   // Zero Dark 30: the team in dark green-grey with coyote plate carriers; the guards in local clothes and dark waistcoats
  Object.assign(TEAM_LOOK.blue, { uni: 0x4c5642, uni2: 0x3b4334, armor: 0x6c6250, armorD: 0x4c4538, accent: 0x7db4ff });
  Object.assign(TEAM_LOOK.red, { uni: 0x8a8270, uni2: 0x6c6556, armor: 0x48443a, armorD: 0x36332c, accent: 0xff8a7a });
}
// WWII maps: US Army olive drab with M1 helmets and khaki webbing; German army field grey with steel helmets,
// black leather belts and jackboots. A small coloured armband still shows the team at a glance.
const WW2S = typeof GERMANY !== 'undefined' && (GERMANY || NORMANDY || WAKE || PACIFIC);
const TEAM_LOOK_WW2 = {
  blue: { uni: 0x80724e, uni2: 0x6a5e40, armor: 0x535d34, armorD: 0x404828, accent: 0x5b8ad8, web: 0xae9e6c, boot: 0x5a3c26 },   // US: brown olive drab, olive helmets, khaki webbing
  red: { uni: 0x56606a, uni2: 0x48515a, armor: 0x3b4146, armorD: 0x2b2f33, accent: 0xc8463c, web: 0x1c1b19, boot: 0x141312 },   // German: blue-grey field grey, dark grey helmets, black leather
};
if (typeof WAKE !== 'undefined' && (WAKE || PACIFIC)) Object.assign(TEAM_LOOK_WW2.red, { uni: 0x8f8552, uni2: 0x7a7044, armor: 0x6f6a45, armorD: 0x57532f, web: 0x5a3c26, boot: 0x3a2a1c });   // Wake Island 1941: khaki instead of field grey
const GEARC = { olive: 0x4f5536, tan: 0x9a8560, dark: 0x1d1c1a, steel: 0x6a7078, gun: 0x25272b, gun2: 0x3a3d43, wood: 0x7a4a24, lens: 0x58c8ff, red: 0xff4a3a };

// ---- tiny geometry merger ----
const _mmx = new THREE.Matrix4(), _mqt = new THREE.Quaternion(), _meu = new THREE.Euler(), _mcl = new THREE.Color();
function Part() { this.pos = []; this.nor = []; this.col = []; }
Part.prototype.add = function (geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _mmx.compose(new THREE.Vector3(x, y, z), _mqt.setFromEuler(_meu.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(_mmx);
  const p = g.attributes.position.array, n = g.attributes.normal.array; _mcl.setHex(color);
  for (let i = 0; i < p.length; i += 3) { this.pos.push(p[i], p[i + 1], p[i + 2]); this.nor.push(n[i], n[i + 1], n[i + 2]); this.col.push(_mcl.r, _mcl.g, _mcl.b); }
  g.dispose(); return this;
};
Part.prototype.box = function (w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); };
// cylinder along Y (r1 = top radius, r2 = bottom radius); sz squashes it front to back
Part.prototype.cyl = function (r1, r2, len, color, x, y, z, rx = 0, ry = 0, rz = 0, sz = 1, seg = 8) { return this.add(new THREE.CylinderGeometry(r1, r2, len, seg), color, x, y, z, rx, ry, rz, 1, 1, sz); };
Part.prototype.ball = function (r, color, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 8, 6), color, x, y, z, 0, 0, 0, sx, sy, sz); };
Part.prototype.dome = function (r, color, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), color, x, y, z, 0, 0, 0, sx, sy, sz); };
Part.prototype.build = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
  g.computeBoundingSphere(); return g;
};
const partCache = {};
function cached(key, make) { return partCache[key] || (partCache[key] = make().build()); }

// ---- body parts ----
function geoTorso(T, role, v) {
  const p = new Part(), heavy = role === 'rocket';
  p.box(0.5, 0.2, 0.3, T.uni2, 0, 1.02, 0);                                  // hips
  p.cyl(0.3, 0.27, 0.32, T.uni, 0, 1.27, 0, 0, 0, 0, 0.62);                   // waist
  p.cyl(0.37, 0.3, 0.4, T.uni, 0, 1.6, 0, 0, 0, 0, 0.6);                      // chest
  p.cyl(0.1, 0.11, 0.1, T.uni2, 0, 1.84, 0);                                 // collar
  p.box(0.54, 0.07, 0.33, GEARC.dark, 0, 1.12, 0);                           // belt
  p.box(0.07, 0.07, 0.035, GEARC.steel, 0, 1.12, 0.17);                      // buckle
  // plate carrier front and back, shoulder straps
  p.box(0.5, 0.46, 0.1, T.armor, 0, 1.52, 0.2); p.box(0.44, 0.1, 0.1, T.armorD, 0, 1.3, 0.21);
  p.box(0.5, 0.48, 0.09, T.armorD, 0, 1.52, -0.2);
  for (const s of [-1, 1]) { p.box(0.1, 0.06, 0.46, T.armorD, 0.19 * s, 1.79, 0); p.box(0.05, 0.3, 0.3, T.armorD, 0.3 * s, 1.42, 0); }
  p.box(0.2, 0.08, 0.02, T.accent, -0.1, 1.68, 0.255);                       // name tape
  p.box(0.05, 0.22, 0.04, GEARC.dark, 0.2, 1.42, 0.3, 0, 0, 0.5); p.box(0.03, 0.08, 0.045, GEARC.steel, 0.25, 1.5, 0.3, 0, 0, 0.5);   // chest knife
  p.box(0.26, 0.26, 0.02, T.accent, 0, 1.56, -0.25); p.box(0.14, 0.14, 0.025, T.armor, 0, 1.56, -0.252);   // back emblem
  for (const [x, y, z, w] of [[-0.22, 1.27, 0.16, 0.16], [0.2, 1.24, -0.15, 0.2], [-0.3, 1.62, -0.02, 0.12], [0.31, 1.3, 0.06, 0.12]]) p.box(w, 0.12, 0.06, T.uni2, x, y, z);   // camo patches
  for (const s of [-1, 1]) p.ball(0.045, GEARC.olive, 0.08 * s + 0.2, 1.22, 0.22);   // grenades on the belt
  // magazine pouches, radio, grenade
  for (const x of [-0.16, 0, 0.16]) { p.box(0.13, 0.2, 0.07, GEARC.olive, x, 1.38, 0.275); p.box(0.13, 0.03, 0.075, GEARC.dark, x, 1.47, 0.277); }
  p.box(0.09, 0.16, 0.06, GEARC.dark, 0.2, 1.64, 0.26); p.cyl(0.008, 0.008, 0.3, GEARC.dark, 0.23, 1.85, 0.24);
  p.ball(0.055, GEARC.olive, -0.27, 1.2, 0.14, 1, 1.25, 1);
  for (const s of [-1, 1]) p.box(0.1, 0.16, 0.14, GEARC.olive, 0.3 * s, 1.13, -0.03);   // hip pouches
  // backpack
  if (role === 'sniper') { p.box(0.34, 0.36, 0.14, GEARC.olive, 0, 1.5, -0.3); p.cyl(0.07, 0.07, 0.4, GEARC.tan, 0, 1.72, -0.31, 0, 0, Math.PI / 2); }
  else {
    p.box(0.42, heavy ? 0.56 : 0.46, 0.2, GEARC.olive, 0, 1.5, -0.33); p.box(0.3, 0.2, 0.08, GEARC.tan, 0, 1.42, -0.46);
    p.cyl(0.085, 0.085, 0.46, T.uni2, 0, heavy ? 1.84 : 1.78, -0.34, 0, 0, Math.PI / 2);
    if (v === 1) p.cyl(0.007, 0.007, 0.6, GEARC.dark, -0.16, 2.0, -0.4);       // long antenna
    if (heavy) for (const s of [-1, 1]) p.cyl(0.05, 0.05, 0.5, GEARC.olive, 0.13 * s, 1.55, -0.47, 0.1);   // spare rockets
  }
  return p;
}
function geoHead(T, role, v, skin) {
  const p = new Part(), S = parseInt(skin.slice(1), 16);
  p.cyl(0.085, 0.095, 0.1, S, 0, 0.03, 0);                                    // neck
  p.add(new THREE.SphereGeometry(0.21, 12, 9), S, 0, 0.25, 0, 0, 0, 0, 0.95, 1.1, 1.02);   // head
  p.box(0.05, 0.055, 0.06, S, 0, 0.225, 0.21);                                   // nose
  for (const s of [-1, 1]) { p.box(0.06, 0.034, 0.02, 0xf4f4f4, 0.078 * s, 0.285, 0.197); p.box(0.03, 0.034, 0.022, 0x1b1410, 0.072 * s, 0.285, 0.201); p.box(0.075, 0.018, 0.024, 0x2a1d14, 0.078 * s, 0.322, 0.198); }
  if (v === 1 || role === 'sniper') { p.cyl(0.2, 0.17, 0.2, role === 'sniper' ? GEARC.olive : GEARC.dark, 0, 0.14, 0.01, 0, 0, 0, 1.05); }   // face wrap
  else p.box(0.09, 0.016, 0.02, 0x6b3a2a, 0, 0.155, 0.2);                    // mouth
  if (role === 'sniper') {
    // boonie hat with a scrim
    p.cyl(0.36, 0.38, 0.03, GEARC.olive, 0, 0.4, 0, 0.06); p.cyl(0.2, 0.23, 0.15, GEARC.olive, 0, 0.47, 0); p.cyl(0.235, 0.235, 0.03, T.accent, 0, 0.42, 0);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 2.2; p.box(0.07, 0.2, 0.02, i % 2 ? GEARC.tan : GEARC.olive, Math.sin(a) * 0.27, 0.3, Math.cos(a) * 0.27, 0.2, a, 0); }
  } else {
    p.dome(0.255, T.armor, 0, 0.3, -0.01, 1, 0.92, 1.1);                        // helmet shell
    p.box(0.46, 0.17, 0.26, T.armor, 0, 0.225, -0.13); p.box(0.4, 0.06, 0.2, T.armorD, 0, 0.12, -0.14);   // back of the helmet and neck guard
    p.cyl(0.258, 0.258, 0.035, T.accent, 0, 0.345, -0.01, 0, 0, 0, 1.1, 10);     // team band
    p.box(0.3, 0.05, 0.14, T.armorD, 0, 0.31, 0.24, -0.25);                     // brim
    for (const s of [-1, 1]) { p.box(0.05, 0.16, 0.15, T.armorD, 0.235 * s, 0.24, -0.02); p.cyl(0.06, 0.06, 0.05, GEARC.dark, 0.25 * s, 0.24, 0, 0, 0, Math.PI / 2); }   // ear cups
    p.box(0.06, 0.05, 0.05, GEARC.dark, 0, 0.47, 0.22);                         // NVG mount
    p.box(0.03, 0.03, 0.3, GEARC.dark, 0, 0.54, -0.02);                         // top rail
    p.cyl(0.008, 0.008, 0.16, GEARC.dark, 0.17, 0.2, 0.14, 0.9); p.box(0.03, 0.03, 0.03, GEARC.dark, 0.13, 0.15, 0.2);   // mic boom
    if (v === 2 || role === 'rocket') { p.box(0.34, 0.1, 0.06, GEARC.dark, 0, 0.3, 0.19); p.box(0.14, 0.075, 0.02, GEARC.lens, -0.08, 0.3, 0.222); p.box(0.14, 0.075, 0.02, GEARC.lens, 0.08, 0.3, 0.222); }   // goggles down
    else { p.box(0.3, 0.07, 0.05, GEARC.dark, 0, 0.44, 0.2, -0.5); p.box(0.26, 0.05, 0.02, GEARC.lens, 0, 0.445, 0.225, -0.5); }   // goggles up on the helmet
    p.box(0.02, 0.2, 0.02, GEARC.dark, 0.19, 0.16, 0.08, 0, 0, 0.25); p.box(0.02, 0.2, 0.02, GEARC.dark, -0.19, 0.16, 0.08, 0, 0, -0.25);   // chin straps
  }
  return p;
}
function geoThigh(T, side) {
  const p = new Part();
  p.cyl(0.185, 0.145, 0.5, T.uni2, 0, -0.23, 0); p.box(0.14, 0.12, 0.05, T.uni, 0.02 * side, -0.36, 0.14); p.box(0.12, 0.1, 0.05, T.uni, -0.05 * side, -0.12, -0.15);   // thigh with camo patches
  p.box(0.17, 0.2, 0.1, T.uni2, 0.13 * side, -0.2, 0);                        // cargo pocket
  if (side > 0) { p.box(0.08, 0.2, 0.13, GEARC.dark, 0.2, -0.22, 0.02); p.box(0.05, 0.1, 0.05, GEARC.gun2, 0.21, -0.1, -0.03); }   // holster and pistol grip
  else p.box(0.07, 0.15, 0.12, GEARC.olive, -0.2, -0.24, 0.02);              // drop pouch
  return p;
}
function geoShin(T) {
  const p = new Part();
  p.box(0.22, 0.17, 0.1, T.armorD, 0, 0.0, 0.12); p.box(0.17, 0.06, 0.11, T.accent, 0, 0.0, 0.13);   // knee pad
  p.cyl(0.145, 0.12, 0.38, T.uni2, 0, -0.2, 0);
  p.cyl(0.13, 0.135, 0.16, GEARC.dark, 0, -0.38, 0);                          // boot shaft
  p.box(0.24, 0.13, 0.4, GEARC.dark, 0, -0.44, 0.07); p.box(0.25, 0.04, 0.42, 0x0f0e0d, 0, -0.485, 0.07);   // boot and sole
  return p;
}
// a hand: a rounded palm, the fingers curled forward as one block with rounded tips, and a thumb on top
function geoHand(p, color) {
  p.ball(0.072, color, 0, -0.435, 0, 0.84, 1, 0.9);
  p.box(0.105, 0.07, 0.06, color, 0, -0.49, 0.03, 0.45); p.cyl(0.03, 0.03, 0.105, color, 0, -0.52, 0.052, 0, 0, Math.PI / 2);
  p.box(0.04, 0.06, 0.045, color, 0, -0.44, 0.065, 0.3);
}
function geoUpperArm(T, side) {
  const p = new Part();
  p.ball(0.135, T.armor, 0.02 * side, -0.02, 0, 1, 0.8, 1.1);                  // shoulder guard
  p.cyl(0.118, 0.13, 0.17, T.uni, 0, -0.085, 0, 0, 0, 0, 1, 10); p.cyl(0.13, 0.106, 0.21, T.uni, 0, -0.275, 0, 0, 0, 0, 1, 10);   // upper arm, fullest at the bicep
  p.cyl(0.133, 0.131, 0.06, T.accent, 0, -0.17, 0, 0, 0, 0, 1, 10);            // team armband
  return p;
}
function geoForearm(T) {
  const p = new Part();
  p.ball(0.108, T.uni, 0, 0, 0);                                              // the elbow itself: fills the joint when the arm bends
  p.ball(0.1, T.armorD, 0, -0.01, -0.055, 0.95, 1.15, 0.62);                   // rounded elbow pad
  p.cyl(0.104, 0.098, 0.15, T.uni, 0, -0.085, 0, 0, 0, 0, 1, 10); p.cyl(0.098, 0.076, 0.2, T.uni, 0, -0.26, 0, 0, 0, 0, 1, 10);   // forearm, narrowing to the wrist
  p.cyl(0.082, 0.09, 0.05, GEARC.dark, 0, -0.37, 0, 0, 0, 0, 1, 10);            // glove cuff, flared
  geoHand(p, GEARC.dark); p.box(0.1, 0.03, 0.1, GEARC.steel, 0, -0.415, 0.012);   // glove, knuckle guard
  return p;
}
// guns point along +Z with +Y up; (0,0,0) is the shoulder pocket
function geoGun(role) {
  const p = new Part(), G = GEARC, R = Math.PI / 2;
  if (role === 'rocket') {
    p.cyl(0.07, 0.07, 1.15, G.olive, 0, 0.1, 0.25, R); p.cyl(0.075, 0.075, 0.3, G.wood, 0, 0.1, 0.3, R);
    p.cyl(0.11, 0.07, 0.16, G.olive, 0, 0.1, -0.38, R);                       // rear flare
    p.cyl(0.085, 0.07, 0.14, G.olive, 0, 0.1, 0.87, R); p.add(new THREE.ConeGeometry(0.1, 0.26, 8), G.gun2, 0, 0.1, 1.07, R);   // warhead
    p.box(0.04, 0.13, 0.05, G.dark, 0, -0.03, 0.3, 0.2); p.box(0.04, 0.12, 0.05, G.dark, 0, -0.03, 0.55);
    p.box(0.035, 0.07, 0.12, G.dark, -0.085, 0.17, 0.42);                     // optic
  } else if (role === 'sniper') {
    p.box(0.055, 0.09, 0.34, G.gun, 0, 0, 0.32); p.box(0.05, 0.11, 0.3, G.olive, 0, -0.02, 0.06); p.box(0.05, 0.03, 0.14, G.olive, 0, 0.05, 0.07);
    p.box(0.055, 0.06, 0.34, G.olive, 0, -0.01, 0.62);
    p.cyl(0.016, 0.014, 0.62, G.gun2, 0, 0.012, 1.05, R); p.box(0.045, 0.045, 0.1, G.gun, 0, 0.012, 1.38);   // barrel and brake
    p.cyl(0.032, 0.032, 0.3, G.gun, 0, 0.1, 0.36, R); p.cyl(0.042, 0.036, 0.07, G.gun, 0, 0.1, 0.54, R); p.cyl(0.036, 0.036, 0.012, G.lens, 0, 0.1, 0.58, R);
    p.cyl(0.015, 0.015, 0.05, G.gun, 0, 0.14, 0.36); p.box(0.03, 0.03, 0.03, G.gun, 0, 0.06, 0.28); p.box(0.03, 0.03, 0.03, G.gun, 0, 0.06, 0.44);
    p.box(0.04, 0.12, 0.05, G.dark, 0, -0.09, 0.3, 0.25); p.box(0.04, 0.1, 0.07, G.gun, 0, -0.08, 0.42);
    for (const s of [-1, 1]) p.cyl(0.008, 0.008, 0.26, G.gun, 0.03 * s, -0.05, 0.74, R);   // folded bipod
    p.ball(0.018, G.steel, 0.05, 0.02, 0.26);
  } else {
    p.box(0.055, 0.075, 0.3, G.gun, 0, 0, 0.32);                              // receiver
    p.box(0.06, 0.06, 0.28, G.tan, 0, 0.005, 0.6);                            // handguard
    p.box(0.03, 0.014, 0.5, G.dark, 0, 0.046, 0.5);                           // top rail
    p.cyl(0.013, 0.013, 0.16, G.gun2, 0, 0.005, 0.82, R); p.cyl(0.02, 0.02, 0.06, G.gun, 0, 0.005, 0.92, R);   // barrel, flash hider
    p.cyl(0.017, 0.017, 0.2, G.gun2, 0, 0, 0.1, R); p.box(0.045, 0.1, 0.15, G.gun, 0, -0.015, 0.04); p.box(0.047, 0.12, 0.02, G.dark, 0, -0.02, -0.04);   // stock
    p.box(0.04, 0.12, 0.05, G.dark, 0, -0.09, 0.26, 0.3);                     // grip
    p.box(0.038, 0.17, 0.065, G.gun2, 0, -0.11, 0.4, -0.2);                   // magazine
    p.box(0.032, 0.09, 0.032, G.dark, 0, -0.07, 0.62);                        // foregrip
    p.box(0.04, 0.02, 0.07, G.dark, 0, 0.06, 0.36); for (const s of [-1, 1]) p.box(0.008, 0.05, 0.06, G.dark, 0.022 * s, 0.09, 0.36); p.box(0.05, 0.008, 0.06, G.dark, 0, 0.115, 0.36);   // red dot sight
    p.box(0.008, 0.008, 0.008, G.red, 0, 0.09, 0.36);
    p.box(0.012, 0.03, 0.012, G.dark, 0, 0.06, 0.72);
  }
  return p;
}
const GUN_HOLD = {   // where the hands grip and where the muzzle is, in gun space
  rifle: { grip: [0, -0.1, 0.27], fore: [0, -0.08, 0.62], muzzle: [0, 0.005, 0.96] },
  sniper: { grip: [0, -0.1, 0.3], fore: [0, -0.06, 0.66], muzzle: [0, 0.012, 1.44] },
  rocket: { grip: [0, -0.07, 0.3], fore: [0, -0.07, 0.55], muzzle: [0, 0.1, 1.2] },
};
const ARM_L1 = 0.38, ARM_L2 = 0.46, SHOULDER_X = 0.4, SHOULDER_Y = 1.74;

// ---- space suits (the Moon) ----
// A hard white pressure suit: a bulky chest with a control unit in the team colour, a neck ring, a life-support pack with
// two tanks and thruster nozzles, ribbed joints at the knees and elbows, heavy grey boots and gloves, and a round helmet
// with a gold visor and a team stripe over the top. The same joints as every other soldier, so they move the same way.
const SUITC = { steel: 0x8d949e, boot: 0x767d87, visor: 0xd8a436, visor2: 0x2e58a8, visor3: 0x3fd0d8, lamp: 0xfff2b0, dark: 0x30343a };
function geoTorsoMoon(T, role, v) {
  const p = new Part(), heavy = role === 'rocket', S = SUITC;
  p.box(0.52, 0.22, 0.33, T.uni2, 0, 1.02, 0); p.cyl(0.335, 0.335, 0.05, S.steel, 0, 1.14, 0, 0, 0, 0, 0.66, 10);          // hips and the waist ring
  p.cyl(0.32, 0.3, 0.3, T.uni, 0, 1.28, 0, 0, 0, 0, 0.66, 10); p.cyl(0.41, 0.33, 0.44, T.uni, 0, 1.6, 0, 0, 0, 0, 0.68, 10);   // waist and the hard chest
  p.box(0.66, 0.09, 0.34, T.uni2, 0, 1.8, 0); p.cyl(0.2, 0.22, 0.08, S.steel, 0, 1.86, 0, 0, 0, 0, 1, 10);                 // shoulder yoke and the neck ring
  p.box(0.32, 0.22, 0.08, T.armor, 0, 1.56, 0.27); p.box(0.34, 0.03, 0.085, T.armorD, 0, 1.44, 0.27);                    // chest control unit in the team colour
  for (const [x, c] of [[-0.1, 0x58e0ff], [0, 0x7dff8a], [0.1, 0xffc040]]) p.box(0.05, 0.05, 0.02, c, x, 1.6, 0.315);      // its lights
  p.box(0.2, 0.05, 0.02, S.dark, 0, 1.51, 0.315); p.box(0.16, 0.08, 0.02, T.accent, -0.14, 1.73, 0.262);                   // a read-out, and the name patch
  for (const s of [-1, 1]) { p.cyl(0.022, 0.022, 0.34, S.dark, 0.25 * s, 1.62, 0.08, 1.1, 0, 0.2 * s); p.box(0.11, 0.15, 0.13, T.uni2, 0.31 * s, 1.1, 0); }   // air hoses to the pack, hip pouches
  // the life-support pack
  p.box(0.52, heavy ? 0.72 : 0.62, 0.25, T.uni, 0, 1.52, -0.36); p.box(0.46, 0.08, 0.21, T.armor, 0, heavy ? 1.9 : 1.85, -0.36); p.box(0.22, 0.22, 0.02, T.armor, 0, 1.62, -0.49);
  for (const s of [-1, 1]) { p.cyl(0.075, 0.075, 0.52, S.steel, 0.15 * s, 1.46, -0.5); p.cyl(0.035, 0.055, 0.09, S.dark, 0.21 * s, 1.2, -0.42); p.ball(0.075, S.steel, 0.15 * s, 1.72, -0.5); }
  if (v === 1 || role === 'sniper') p.cyl(0.008, 0.008, 0.62, S.dark, -0.2, 2.1, -0.42);                                  // long aerial
  if (heavy) for (const s of [-1, 1]) p.cyl(0.06, 0.06, 0.5, T.armorD, 0.33 * s, 1.56, -0.4);                             // spare rockets on the pack
  return p;
}
function geoHeadMoon(T, role, v) {
  const p = new Part(), S = SUITC, vc = role === 'sniper' ? S.visor3 : v === 2 ? S.visor2 : S.visor;
  p.add(new THREE.SphereGeometry(0.29, 14, 10), T.uni, 0, 0.27, 0, 0, 0, 0, 1, 1, 1.06);                                   // the helmet
  p.add(new THREE.SphereGeometry(0.297, 12, 6, Math.PI / 2 - 1.0, 2.0, 0.92, 0.98), vc, 0, 0.27, 0.012, 0, 0, 0, 1, 1, 1.06);   // the visor: a wide band of mirrored glass
  p.add(new THREE.SphereGeometry(0.301, 12, 2, Math.PI / 2 - 1.05, 2.1, 0.84, 0.09), S.steel, 0, 0.27, 0.012, 0, 0, 0, 1, 1, 1.06);   // its brow
  p.cyl(0.299, 0.299, 0.085, T.armor, 0, 0.27, -0.01, 0, 0, Math.PI / 2, 1.06, 14);                                       // team stripe over the top
  p.box(0.2, 0.08, 0.09, S.steel, 0, 0.07, 0.23); for (const s of [-1, 1]) p.cyl(0.015, 0.015, 0.05, S.dark, 0.05 * s, 0.07, 0.28, Math.PI / 2);   // the chin vent
  for (const s of [-1, 1]) { p.box(0.06, 0.09, 0.12, S.steel, 0.29 * s, 0.3, 0.02); p.box(0.045, 0.045, 0.03, S.lamp, 0.29 * s, 0.3, 0.09); }   // side lamps
  p.box(0.16, 0.1, 0.08, S.steel, 0, 0.16, -0.29);                                                                          // the air coupling at the back
  if (role === 'rocket') p.box(0.1, 0.06, 0.14, T.armorD, 0, 0.58, 0.02);
  return p;
}
function geoThighMoon(T, side) {
  const p = new Part();
  p.cyl(0.2, 0.165, 0.5, T.uni, 0, -0.23, 0); p.cyl(0.2, 0.2, 0.05, SUITC.steel, 0, -0.01, 0); p.cyl(0.19, 0.185, 0.07, T.armor, 0, -0.16, 0);   // thigh, hip ring, team band
  p.box(0.17, 0.2, 0.1, T.uni2, 0.15 * side, -0.26, 0);
  return p;
}
function geoShinMoon(T) {
  const p = new Part(), S = SUITC;
  for (const y of [0.04, 0, -0.04]) p.cyl(0.165, 0.165, 0.03, T.uni2, 0, y, 0);                                              // the ribbed knee joint
  p.box(0.2, 0.14, 0.08, T.armorD, 0, 0.0, 0.14);
  p.cyl(0.16, 0.135, 0.36, T.uni, 0, -0.2, 0); p.cyl(0.15, 0.15, 0.04, S.steel, 0, -0.33, 0);
  p.cyl(0.14, 0.15, 0.14, S.boot, 0, -0.38, 0); p.box(0.27, 0.15, 0.43, S.boot, 0, -0.43, 0.07); p.box(0.28, 0.045, 0.45, S.dark, 0, -0.485, 0.07);   // the boot
  return p;
}
function geoUpperArmMoon(T, side) {
  const p = new Part();
  p.ball(0.15, T.uni, 0.02 * side, -0.02, 0, 1, 0.9, 1.1); p.cyl(0.13, 0.14, 0.17, T.uni, 0, -0.085, 0, 0, 0, 0, 1, 10); p.cyl(0.14, 0.118, 0.21, T.uni, 0, -0.275, 0, 0, 0, 0, 1, 10); p.cyl(0.143, 0.14, 0.075, T.armor, 0, -0.18, 0, 0, 0, 0, 1, 10);
  return p;
}
function geoForearmMoon(T) {
  const p = new Part(), S = SUITC;
  for (const y of [0.03, -0.01, -0.05]) p.cyl(0.128, 0.128, 0.028, T.uni2, 0, y, 0);                                          // the ribbed elbow
  p.ball(0.122, T.uni2, 0, 0, 0);                                                                                              // fills the joint when the arm bends
  p.cyl(0.116, 0.11, 0.14, T.uni, 0, -0.12, 0, 0, 0, 0, 1, 10); p.cyl(0.11, 0.096, 0.18, T.uni, 0, -0.28, 0, 0, 0, 0, 1, 10); p.cyl(0.103, 0.108, 0.05, S.steel, 0, -0.37, 0, 0, 0, 0, 1, 10);
  geoHand(p, S.boot); p.box(0.07, 0.02, 0.09, 0x58e0ff, 0, -0.27, 0.098);                           // the glove, and a wrist display
  return p;
}
// laser weapons: the same shapes to hold, with a glowing emitter at the muzzle and a power cell in place of the magazine
function geoGunMoon(role) {
  const p = geoGun(role), H = GUN_HOLD[role] || GUN_HOLD.rifle, z = H.muzzle[2] / 1.08, y = H.muzzle[1] / 1.3, R = Math.PI / 2;
  if (role === 'rocket') return p;
  p.cyl(0.03, 0.03, 0.2, 0x8a929c, 0, y, z - 0.12, R); for (const o of [0.02, 0.09, 0.16]) p.cyl(0.036, 0.036, 0.022, 0x7af0ff, 0, y, z - o, R);
  p.ball(0.028, 0xc8ffff, 0, y, z + 0.005); p.box(0.05, 0.11, 0.1, 0x58e0ff, 0, -0.09, 0.3); p.box(0.056, 0.03, 0.106, 0x30343a, 0, -0.05, 0.3);
  return p;
}
function makeCharacterMoon(team, role) {
  const T = TEAM_LOOK[team], v = Math.floor(Math.random() * 3), key = 'M' + team + role;
  const mesh = (geo, parent, shadow) => { const m = new THREE.Mesh(geo, SOLDIER_MAT); m.castShadow = !!shadow; parent.add(m); return m; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  mesh(cached('torso' + key + v, () => geoTorsoMoon(T, role, v)), body, true);
  const legL = new THREE.Group(), legR = new THREE.Group(), shinL = new THREE.Group(), shinR = new THREE.Group();
  legL.position.set(-0.17, 0.97, 0); legR.position.set(0.17, 0.97, 0); body.add(legL, legR);
  mesh(cached('MthighL' + team, () => geoThighMoon(T, -1)), legL, true); mesh(cached('MthighR' + team, () => geoThighMoon(T, 1)), legR, true);
  shinL.position.y = shinR.position.y = -0.47; legL.add(shinL); legR.add(shinR);
  mesh(cached('Mshin' + team, () => geoShinMoon(T)), shinL, true); mesh(cached('Mshin' + team, () => geoShinMoon(T)), shinR, true);
  const armL = new THREE.Group(), armR = new THREE.Group(), foreL = new THREE.Group(), foreR = new THREE.Group();
  armL.position.set(-SHOULDER_X, SHOULDER_Y, 0); armR.position.set(SHOULDER_X, SHOULDER_Y, 0); body.add(armL, armR);
  mesh(cached('MuarmL' + team, () => geoUpperArmMoon(T, -1)), armL); mesh(cached('MuarmR' + team, () => geoUpperArmMoon(T, 1)), armR);
  foreL.position.y = foreR.position.y = -ARM_L1; armL.add(foreL); armR.add(foreR);
  mesh(cached('Mfore' + team, () => geoForearmMoon(T)), foreL); mesh(cached('Mfore' + team, () => geoForearmMoon(T)), foreR);
  const head = new THREE.Group(); head.position.y = 1.83; body.add(head);
  const headMesh = mesh(cached('head' + key + v, () => geoHeadMoon(T, role, v)), head, true); headMesh.userData.head = true;
  const aim = new THREE.Group(); body.add(aim);
  const gun = new THREE.Group(); aim.add(gun);
  mesh(cached('Mgun' + role, () => geoGunMoon(role)), gun, true).scale.set(1.35, 1.3, 1.08);
  const H = GUN_HOLD[role] || GUN_HOLD.rifle;
  const muzzle = new THREE.Object3D(); muzzle.position.set(...H.muzzle); gun.add(muzzle);
  const m = { root, body, legL, legR, shinL, shinR, armL, armR, foreL, foreR, head, headMesh, gun, aim, muzzle, hold: H, role };
  poseGun(m, 0, 1, 0);
  return m;
}
function makeCharacter(team, role) {
  if (typeof MOON !== 'undefined' && MOON && TEAM_LOOK[team]) return makeCharacterMoon(team, role);
  if (WW2S && TEAM_LOOK_WW2[team]) return makeCharacterWW2(team, role);
  const T = TEAM_LOOK[team], skin = pick(SKINS), v = Math.floor(Math.random() * 3), key = team + role;
  const mesh = (geo, parent, shadow) => { const m = new THREE.Mesh(geo, SOLDIER_MAT); m.castShadow = !!shadow; parent.add(m); return m; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  mesh(cached('torso' + key + v, () => geoTorso(T, role, v)), body, true);
  const legL = new THREE.Group(), legR = new THREE.Group(), shinL = new THREE.Group(), shinR = new THREE.Group();
  legL.position.set(-0.17, 0.97, 0); legR.position.set(0.17, 0.97, 0); body.add(legL, legR);
  mesh(cached('thighL' + team, () => geoThigh(T, -1)), legL, true); mesh(cached('thighR' + team, () => geoThigh(T, 1)), legR, true);
  shinL.position.y = shinR.position.y = -0.47; legL.add(shinL); legR.add(shinR);
  mesh(cached('shin' + team, () => geoShin(T)), shinL, true); mesh(cached('shin' + team, () => geoShin(T)), shinR, true);
  const armL = new THREE.Group(), armR = new THREE.Group(), foreL = new THREE.Group(), foreR = new THREE.Group();
  armL.position.set(-SHOULDER_X, SHOULDER_Y, 0); armR.position.set(SHOULDER_X, SHOULDER_Y, 0); body.add(armL, armR);
  mesh(cached('uarmL' + team, () => geoUpperArm(T, -1)), armL); mesh(cached('uarmR' + team, () => geoUpperArm(T, 1)), armR);
  foreL.position.y = foreR.position.y = -ARM_L1; armL.add(foreL); armR.add(foreR);
  mesh(cached('fore' + team, () => geoForearm(T)), foreL); mesh(cached('fore' + team, () => geoForearm(T)), foreR);
  const head = new THREE.Group(); head.position.y = 1.83; body.add(head);
  const headMesh = mesh(cached('head' + key + v + skin, () => geoHead(T, role, v, skin)), head, true);
  headMesh.userData.head = true;
  // the gun sits in an aim pivot at the right shoulder; the hands are solved to reach it
  const aim = new THREE.Group(); body.add(aim);
  const gun = new THREE.Group(); aim.add(gun);
  mesh(cached('gun' + role, () => geoGun(role)), gun, true).scale.set(1.35, 1.3, 1.08);
  const H = GUN_HOLD[role] || GUN_HOLD.rifle;
  const muzzle = new THREE.Object3D(); muzzle.position.set(...H.muzzle); gun.add(muzzle);
  const m = { root, body, legL, legR, shinL, shinR, armL, armR, foreL, foreR, head, headMesh, gun, aim, muzzle, hold: H, role };
  poseGun(m, 0, 1, 0);
  return m;
}

// ---- one draw call per soldier ----
// A soldier is eleven separate pieces (torso, thighs, shins, arms, head, gun), which used to mean eleven draw calls each, plus seven
// more for shadows. The pieces are now also welded into one skinned mesh that follows the same joints, so a soldier is one draw call.
// The separate pieces stay in place but hidden: bullets are still tested against them exactly as before (head shots included).
const SOLDIER_SKIN = new THREE.MeshLambertMaterial({ vertexColors: true, skinning: true });
const _skinCache = new Map(), _skinI = new THREE.Matrix4();
function skinCharacter(m) { return unseeded(() => skinCharacter0(m)); }
function skinCharacter0(m) {
  if (!m || m.skin || !m.shinL || !m.aim) return m;
  const nodes = [m.body, m.legL, m.legR, m.shinL, m.shinR, m.armL, m.armR, m.foreL, m.foreR, m.head, m.gun], parts = [];
  nodes.forEach((n, bi) => { for (const c of n.children) if (c.isMesh && c.material === SOLDIER_MAT && c.geometry.attributes.color) parts.push([c, bi]); });
  if (!parts.length) return m;
  const key = parts.map(q => q[0].geometry.uuid + ':' + q[1]).join('|');
  let C = _skinCache.get(key);
  if (!C) {
    // the bind pose: every joint straight. (Which pose it is doesn't matter, only that the vertices and the joints are measured in the same one.)
    const all = [m.root, m.aim, ...nodes], saved = all.map(n => [n.position.clone(), n.quaternion.clone()]);
    for (const n of all) n.quaternion.identity(); m.root.position.set(0, 0, 0); m.body.position.set(0, 0, 0); m.aim.position.set(0, 0, 0);
    m.root.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(m.root.matrixWorld).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3();
    let n = 0; for (const [c] of parts) n += c.geometry.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    let o = 0;
    for (const [c, bi] of parts) {
      const g = c.geometry, P = g.attributes.position, Nn = g.attributes.normal, Cc = g.attributes.color;
      M.multiplyMatrices(rootInv, c.matrixWorld); N.getNormalMatrix(M);
      for (let i = 0; i < P.count; i++, o++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
        v.fromBufferAttribute(Nn, i).applyMatrix3(N).normalize(); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z;
        col[o * 3] = Cc.getX(i); col[o * 3 + 1] = Cc.getY(i); col[o * 3 + 2] = Cc.getZ(i);
        si[o * 4] = bi; sw[o * 4] = 1;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.0);
    const inv = nodes.map(nd => new THREE.Matrix4().multiplyMatrices(rootInv, nd.matrixWorld).invert());
    all.forEach((nd, i) => { nd.position.copy(saved[i][0]); nd.quaternion.copy(saved[i][1]); });
    m.root.updateMatrixWorld(true);
    _skinCache.set(key, C = { geo, inv });
  }
  const mesh = new THREE.SkinnedMesh(C.geo, SOLDIER_SKIN), skel = new THREE.Skeleton(nodes, C.inv);
  mesh.castShadow = true; mesh.raycast = function () { };   // hits are tested on the hidden pieces
  m.body.add(mesh); mesh.bind(skel, _skinI);
  // hiding the gun (at a turret, at the wheel) folds its part of the mesh away to nothing
  const gun = m.gun, GI = 10 * 16, upd = THREE.Skeleton.prototype.update;
  skel.update = function () { upd.call(this); if (!gun.visible) { this.boneMatrices.fill(0, GI, GI + 16); if (this.boneTexture) this.boneTexture.needsUpdate = true; } };
  for (const [c] of parts) c.visible = false;
  m.skin = mesh;
  return m;
}

// ---- posing ----
const _ms = new THREE.Vector3(), _mt = new THREE.Vector3(), _md = new THREE.Vector3(), _mel = new THREE.Vector3(), _mpl = new THREE.Vector3(), _mq1 = new THREE.Quaternion(), _mq2 = new THREE.Quaternion(), _MDOWN = new THREE.Vector3(0, -1, 0);
function solveArm(arm, fore, tx, ty, tz, px, py, pz) {
  _ms.copy(arm.position); _mt.set(tx, ty, tz); _md.subVectors(_mt, _ms);
  const dist = clamp(_md.length(), 0.12, ARM_L1 + ARM_L2 - 0.004); _md.normalize();
  const ca = clamp((ARM_L1 * ARM_L1 + dist * dist - ARM_L2 * ARM_L2) / (2 * ARM_L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _mpl.set(px, py, pz).addScaledVector(_md, -(_md.x * px + _md.y * py + _md.z * pz)).normalize();   // elbow direction, square to the reach
  _mel.copy(_md).multiplyScalar(ca).addScaledVector(_mpl, sa);                                   // shoulder -> elbow (unit)
  arm.quaternion.setFromUnitVectors(_MDOWN, _mel);
  _mt.copy(_ms).addScaledVector(_md, dist).sub(_ms.addScaledVector(_mel, ARM_L1)).normalize();        // elbow -> hand (unit)
  _mq1.setFromUnitVectors(_MDOWN, _mt);
  fore.quaternion.copy(_mq2.copy(arm.quaternion).invert()).multiply(_mq1);
}
// pitch = aim up/down, ready = 0 (shouldered, aiming) .. 1 (carried low across the chest), sway = running bob
function poseGun(m, pitch, ready, sway, yaw) {
  const a = m.aim, heavy = m.role === 'rocket';
  a.position.set(0.15 + 0.05 * ready, (heavy ? 1.72 : 1.63) - 0.17 * ready + Math.abs(sway) * 0.03, 0.1 + 0.04 * ready);
  a.rotation.set(-pitch * (1 - ready) + ready * (heavy ? 0.3 : 0.55), -ready * (heavy ? 0.25 : 0.7) + sway * 0.08 + (yaw || 0), ready * 0.25);
  a.updateMatrix();
  const H = m.hold;
  _mt.set(H.grip[0], H.grip[1], H.grip[2]).applyMatrix4(a.matrix);
  solveArm(m.armR, m.foreR, _mt.x, _mt.y, _mt.z, 0.9, -1, -0.5);
  _mt.set(H.fore[0], H.fore[1], H.fore[2]).applyMatrix4(a.matrix);
  solveArm(m.armL, m.foreL, _mt.x, _mt.y, _mt.z, -0.8, -1, 0.1);
}
// straight arms and legs, for poses that set the shoulder angles themselves (driving, turrets, ragdolls)
function limbsStraight(m) { m.foreL.quaternion.identity(); m.foreR.quaternion.identity(); m.shinL.rotation.x = 0; m.shinR.rotation.x = 0; }
// clear what the walking pose adds (the sway, twist and side-step), for poses that are set from scratch (seats, turrets, ragdolls)
function poseBase(m) { const b = m.body; b.rotation.y = 0; b.rotation.z = 0; b.position.x = 0; m.head.rotation.z = 0; m.legL.rotation.y = 0; m.legL.rotation.z = 0; m.legR.rotation.y = 0; m.legR.rotation.z = 0; }


// ---------- WWII soldiers ----------
function geoTorsoWW2(T, team, role, v) {
  const p = new Part(), us = team === 'blue', W = T.web;
  p.box(0.5, 0.2, 0.3, T.uni2, 0, 1.02, 0);                                   // hips
  p.cyl(0.3, 0.27, 0.32, T.uni, 0, 1.27, 0, 0, 0, 0, 0.62);                    // waist
  p.cyl(0.36, 0.3, 0.42, T.uni, 0, 1.6, 0, 0, 0, 0, 0.6);                      // tunic
  p.cyl(0.13, 0.12, 0.1, us ? T.uni : 0x3e4a3a, 0, 1.84, 0);                   // collar (German: dark green)
  for (let i = 0; i < 4; i++) p.ball(0.018, us ? 0x3a3424 : 0x8a8a80, 0, 1.75 - i * 0.12, 0.22);   // buttons
  for (const sd of [-1, 1]) { p.box(0.14, 0.1, 0.04, T.uni2, 0.15 * sd, 1.62, 0.2); p.box(0.14, 0.12, 0.04, T.uni2, 0.16 * sd, 1.28, 0.19); }   // pockets
  p.box(0.54, 0.07, 0.33, W, 0, 1.12, 0); p.box(0.07, 0.07, 0.035, us ? 0x8a8a80 : 0x6a6a64, 0, 1.12, 0.17);   // belt, buckle (plain)
  if (us) {   // suspenders, cartridge belt pockets, canteen, first-aid pouch, a light pack
    for (const sd of [-1, 1]) { p.box(0.06, 0.62, 0.04, W, 0.14 * sd, 1.48, 0.2); p.box(0.06, 0.62, 0.04, W, 0.14 * sd, 1.48, -0.2); }
    for (const x of [-0.2, -0.1, 0.1, 0.2]) p.box(0.09, 0.1, 0.06, W, x, 1.12, 0.2);
    p.cyl(0.07, 0.07, 0.18, 0x5a5a40, 0.28, 1.08, -0.12); p.box(0.1, 0.1, 0.06, W, -0.28, 1.1, 0.06);
    if (role !== 'sniper') { p.box(0.36, 0.32, 0.14, W, 0, 1.5, -0.3); p.box(0.3, 0.06, 0.1, 0x7a6a44, 0, 1.68, -0.32); p.cyl(0.03, 0.03, 0.44, 0x6a5a3a, 0, 1.3, -0.34, 0, 0, Math.PI / 2); }   // pack, entrenching tool handle
  } else {    // Y-straps, black ammo pouches, bread bag, mess tin and the fluted gas-mask canister
    for (const sd of [-1, 1]) { p.box(0.05, 0.6, 0.035, W, 0.13 * sd, 1.48, 0.2, 0, 0, -0.12 * sd); p.box(0.1, 0.12, 0.08, W, 0.15 * sd, 1.17, 0.2); p.box(0.08, 0.1, 0.08, W, 0.25 * sd, 1.17, 0.17); }
    p.box(0.05, 0.6, 0.035, W, 0, 1.48, -0.2);
    p.box(0.2, 0.2, 0.08, 0x6a6a52, 0.25, 1.06, -0.15); p.cyl(0.07, 0.07, 0.16, 0x4a4a3a, 0.3, 1.0, -0.2);   // bread bag, canteen
    p.cyl(0.08, 0.08, 0.32, 0x5a6052, -0.1, 1.24, -0.27, 0.15, 0, 0, 1, 10); for (let i = 0; i < 4; i++) p.cyl(0.083, 0.083, 0.02, 0x4a5044, -0.1, 1.14 + i * 0.07, -0.26, 0.15, 0, 0, 1, 10);   // gas-mask canister
    p.box(0.16, 0.12, 0.06, 0x5a5a50, 0.12, 1.5, -0.24);                       // mess tin
  }
  if (role === 'rocket') for (const sd of [-1, 1]) p.cyl(0.05, 0.05, 0.5, 0x4a5030, 0.13 * sd, 1.55, -0.42, 0.1);   // spare rockets
  return p;
}
function geoHeadWW2(T, team, role, v, skin) {
  const p = new Part(), S = parseInt(skin.slice(1), 16), us = team === 'blue';
  p.cyl(0.085, 0.095, 0.1, S, 0, 0.03, 0);
  p.add(new THREE.SphereGeometry(0.21, 12, 9), S, 0, 0.25, 0, 0, 0, 0, 0.95, 1.1, 1.02);
  p.box(0.05, 0.055, 0.06, S, 0, 0.225, 0.21);
  for (const sd of [-1, 1]) { p.box(0.06, 0.034, 0.02, 0xf4f4f4, 0.078 * sd, 0.285, 0.197); p.box(0.03, 0.034, 0.022, 0x1b1410, 0.072 * sd, 0.285, 0.201); p.box(0.075, 0.018, 0.024, 0x2a1d14, 0.078 * sd, 0.322, 0.19); }
  p.box(0.09, 0.016, 0.02, 0x6b3a2a, 0, 0.155, 0.2);
  if (!us && role === 'sniper') {   // the German soft field cap
    p.box(0.4, 0.13, 0.36, T.uni, 0, 0.43, -0.01); p.box(0.36, 0.04, 0.34, T.uni2, 0, 0.5, -0.01); p.box(0.26, 0.05, 0.06, T.uni2, 0, 0.4, 0.2);
  } else if (us) {   // the M1: a round pot with a narrow brim all round, chin strap hanging loose
    p.dome(0.27, T.armor, 0, 0.31, 0, 1, 0.95, 1.05); p.cyl(0.3, 0.31, 0.03, T.armorD, 0, 0.31, 0, 0, 0, 0, 1, 16);
    if (v === 1) for (let i = 0; i < 6; i++) p.box(0.02, 0.02, 0.5, 0x4a4a30, -0.15 + i * 0.06, 0.48, 0, 0, 0, 0.3 * (i % 2 ? 1 : -1));   // helmet netting
    p.box(0.02, 0.2, 0.02, 0x7a6a44, 0.24, 0.2, 0.05, 0, 0, 0.3); p.box(0.02, 0.2, 0.02, 0x7a6a44, -0.24, 0.2, 0.05, 0, 0, -0.3);
    if (role === 'rocket' || v === 2) { p.box(0.08, 0.03, 0.04, 0xf2f2f2, 0, 0.42, 0.24); p.box(0.03, 0.08, 0.04, 0xf2f2f2, 0, 0.42, 0.24); }   // a medic-style white mark on some
  } else {   // the German steel helmet: deep dome with the flared skirt over the ears and neck
    p.dome(0.265, T.armor, 0, 0.32, -0.01, 1, 0.95, 1.08);
    p.cyl(0.27, 0.33, 0.13, T.armor, 0, 0.27, -0.03, 0, 0, 0, 1.05, 16);       // the flared skirt
    p.box(0.3, 0.03, 0.08, T.armorD, 0, 0.33, 0.25, -0.2);                     // short front brim
    p.box(0.02, 0.18, 0.02, 0x1c1b19, 0.22, 0.2, 0.06, 0, 0, 0.25); p.box(0.02, 0.18, 0.02, 0x1c1b19, -0.22, 0.2, 0.06, 0, 0, -0.25);
  }
  return p;
}
function geoThighWW2(T, side) {
  const p = new Part();
  p.cyl(0.18, 0.145, 0.5, T.uni2, 0, -0.23, 0); p.box(0.15, 0.16, 0.06, T.uni2, 0.12 * side, -0.16, 0.06);
  return p;
}
function geoShinWW2(T, team) {
  const p = new Part(), us = team === 'blue';
  if (us) { p.cyl(0.14, 0.12, 0.2, T.uni2, 0, -0.08, 0); p.cyl(0.14, 0.135, 0.24, 0x9a8a5c, 0, -0.3, 0); for (let i = 0; i < 4; i++) p.box(0.02, 0.02, 0.03, 0x6a5a3a, 0.13, -0.22 - i * 0.05, 0.03); }   // canvas leggings
  else p.cyl(0.15, 0.14, 0.44, T.boot, 0, -0.24, 0);                          // tall black jackboots
  p.box(0.24, 0.13, 0.4, T.boot, 0, -0.44, 0.07); p.box(0.25, 0.04, 0.42, 0x0f0e0d, 0, -0.485, 0.07);
  return p;
}
function geoUpperArmWW2(T) {
  const p = new Part();
  p.cyl(0.118, 0.129, 0.17, T.uni, 0, -0.085, 0, 0, 0, 0, 1, 10); p.cyl(0.129, 0.106, 0.21, T.uni, 0, -0.275, 0, 0, 0, 0, 1, 10); p.cyl(0.131, 0.132, 0.07, T.accent, 0, -0.12, 0, 0, 0, 0, 1, 10);   // sleeve, team armband
  return p;
}
function geoForearmWW2(T, skin) {
  const p = new Part();
  p.ball(0.107, T.uni, 0, 0, 0);                                                                  // the elbow: fills the joint when the arm bends
  p.cyl(0.103, 0.097, 0.15, T.uni, 0, -0.085, 0, 0, 0, 0, 1, 10); p.cyl(0.097, 0.082, 0.19, T.uni, 0, -0.255, 0, 0, 0, 0, 1, 10); p.cyl(0.086, 0.09, 0.05, T.uni2, 0, -0.355, 0, 0, 0, 0, 1, 10);    // sleeve and cuff
  geoHand(p, parseInt(skin.slice(1), 16));                                                        // bare hand
  return p;
}
// the period weapons, pointing along +Z like the modern ones (the same hand and muzzle points)
function geoGunWW2(team, role) {
  const p = new Part(), G = GEARC, R = Math.PI / 2, us = team === 'blue', wood = 0x7a4a24, wood2 = 0x5e3a1c;
  if (role === 'rocket') {
    if (us) {   // bazooka: a long olive tube with a flared front and a shoulder stock
      p.cyl(0.065, 0.065, 1.5, 0x4d5530, 0, 0.1, 0.4, R); p.cyl(0.085, 0.065, 0.14, 0x4d5530, 0, 0.1, -0.36, R); p.cyl(0.09, 0.07, 0.12, 0x3a4024, 0, 0.1, 1.12, R);
      p.box(0.06, 0.12, 0.2, wood, 0, -0.01, 0.08); p.box(0.04, 0.13, 0.05, G.dark, 0, -0.04, 0.3, 0.2); p.box(0.03, 0.06, 0.04, G.dark, 0, 0.19, 0.6);
    } else {    // Panzerschreck: a thicker tube with a blast shield and a little window
      p.cyl(0.08, 0.08, 1.45, 0x4c524c, 0, 0.1, 0.4, R); p.cyl(0.09, 0.09, 0.08, 0x3a3f3a, 0, 0.1, 1.12, R);
      p.box(0.34, 0.34, 0.02, 0x4c524c, 0.12, 0.12, 0.62); p.box(0.07, 0.05, 0.02, 0x22283a, 0.06, 0.18, 0.61);   // shield with window
      p.box(0.04, 0.13, 0.05, G.dark, 0, -0.03, 0.3, 0.2); p.box(0.04, 0.12, 0.05, G.dark, 0, -0.03, 0.55);
    }
  } else if (role === 'sniper') {   // Springfield or Kar98k: a long bolt-action with a wooden stock and a scope
    p.box(0.055, 0.1, 0.42, wood, 0, -0.01, 0.12); p.box(0.05, 0.05, 0.45, wood, 0, 0.0, 0.62); p.box(0.05, 0.12, 0.08, wood2, 0, -0.04, -0.06);   // stock and fore-end
    p.cyl(0.014, 0.014, 0.9, G.gun2, 0, 0.03, 0.95, R); p.box(0.04, 0.05, 0.22, G.gun, 0, 0.04, 0.34);   // barrel, receiver
    p.cyl(0.01, 0.01, 0.08, G.steel, 0.06, 0.04, 0.3, 0, 0, R); p.ball(0.018, G.steel, 0.1, 0.04, 0.3);   // bolt handle
    p.cyl(0.026, 0.026, 0.3, G.gun, 0, 0.11, 0.36, R); p.cyl(0.034, 0.03, 0.06, G.gun, 0, 0.11, 0.53, R); p.cyl(0.03, 0.03, 0.01, G.lens, 0, 0.11, 0.565, R);
    for (const z of [0.3, 0.44]) p.box(0.02, 0.05, 0.02, G.gun, 0, 0.075, z);
  } else if (us) {   // M1 Garand: long wooden stock, upper handguard, steel barrel and the rear sight
    p.box(0.055, 0.1, 0.3, wood, 0, -0.03, 0.06); p.box(0.05, 0.12, 0.08, wood2, 0, -0.05, -0.08);   // butt
    p.box(0.05, 0.06, 0.48, wood, 0, 0.0, 0.52); p.box(0.04, 0.03, 0.3, wood2, 0, 0.04, 0.58);         // fore-end, upper handguard
    p.box(0.045, 0.06, 0.18, G.gun, 0, 0.03, 0.26); p.cyl(0.013, 0.013, 0.36, G.gun2, 0, 0.03, 0.9, R); p.box(0.02, 0.03, 0.03, G.gun, 0, 0.065, 0.2);   // receiver, barrel, sight
    p.box(0.04, 0.03, 0.04, G.gun, 0, 0.0, 1.0); p.box(0.04, 0.08, 0.05, wood2, 0, -0.07, 0.22, 0.3);   // gas cylinder, grip
  } else {           // StG 44: steel receiver, curved magazine, wooden butt, pistol grip
    p.box(0.05, 0.08, 0.36, G.gun, 0, 0.0, 0.36); p.box(0.05, 0.06, 0.14, G.gun2, 0, 0.0, 0.62);    // receiver, handguard
    p.cyl(0.012, 0.012, 0.22, G.gun2, 0, 0.01, 0.8, R); p.cyl(0.018, 0.018, 0.05, G.gun, 0, 0.01, 0.92, R);
    p.box(0.05, 0.1, 0.22, wood, 0, -0.03, 0.06); p.box(0.04, 0.11, 0.05, G.gun, 0, -0.09, 0.24, 0.3);   // wooden butt, grip
    for (let i = 0; i < 4; i++) p.box(0.034, 0.06, 0.05, G.gun2, 0, -0.08 - i * 0.05, 0.42 + i * 0.022, -0.35 - i * 0.05);   // curved magazine
    p.box(0.012, 0.03, 0.012, G.dark, 0, 0.055, 0.75); p.box(0.02, 0.025, 0.03, G.dark, 0, 0.05, 0.3);
  }
  return p;
}
function makeCharacterWW2(team, role) {
  const T = TEAM_LOOK_WW2[team], skin = pick(SKINS), v = Math.floor(Math.random() * 3), key = 'ww2' + team + role;
  const mesh = (geo, parent, shadow) => { const m = new THREE.Mesh(geo, SOLDIER_MAT); m.castShadow = !!shadow; parent.add(m); return m; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  mesh(cached('torso' + key, () => geoTorsoWW2(T, team, role, v)), body, true);
  const legL = new THREE.Group(), legR = new THREE.Group(), shinL = new THREE.Group(), shinR = new THREE.Group();
  legL.position.set(-0.17, 0.97, 0); legR.position.set(0.17, 0.97, 0); body.add(legL, legR);
  mesh(cached('ww2thighL' + team, () => geoThighWW2(T, -1)), legL, true); mesh(cached('ww2thighR' + team, () => geoThighWW2(T, 1)), legR, true);
  shinL.position.y = shinR.position.y = -0.47; legL.add(shinL); legR.add(shinR);
  mesh(cached('ww2shin' + team, () => geoShinWW2(T, team)), shinL, true); mesh(cached('ww2shin' + team, () => geoShinWW2(T, team)), shinR, true);
  const armL = new THREE.Group(), armR = new THREE.Group(), foreL = new THREE.Group(), foreR = new THREE.Group();
  armL.position.set(-SHOULDER_X, SHOULDER_Y, 0); armR.position.set(SHOULDER_X, SHOULDER_Y, 0); body.add(armL, armR);
  mesh(cached('ww2uarm' + team, () => geoUpperArmWW2(T)), armL); mesh(cached('ww2uarm' + team, () => geoUpperArmWW2(T)), armR);
  foreL.position.y = foreR.position.y = -ARM_L1; armL.add(foreL); armR.add(foreR);
  mesh(cached('ww2fore' + team + skin, () => geoForearmWW2(T, skin)), foreL); mesh(cached('ww2fore' + team + skin, () => geoForearmWW2(T, skin)), foreR);
  const head = new THREE.Group(); head.position.y = 1.83; body.add(head);
  const headMesh = mesh(cached('head' + key + v + skin, () => geoHeadWW2(T, team, role, v, skin)), head, true);
  headMesh.userData.head = true;
  const aim = new THREE.Group(); body.add(aim);
  const gun = new THREE.Group(); aim.add(gun);
  mesh(cached('ww2gun' + team + role, () => geoGunWW2(team, role)), gun, true).scale.set(1.35, 1.3, 1.08);
  const H = GUN_HOLD[role] || GUN_HOLD.rifle;
  const muzzle = new THREE.Object3D(); muzzle.position.set(...H.muzzle); gun.add(muzzle);
  const m = { root, body, legL, legR, shinL, shinR, armL, armR, foreL, foreR, head, headMesh, gun, aim, muzzle, hold: H, role };
  poseGun(m, 0, 1, 0);
  return m;
}

// ---------- far-away soldiers ----------
// Past about 75 m a soldier is a few pixels tall, yet his full model costs 11 separate draws. Out there his detailed
// body is hidden and he is drawn as one copy of a simple figure, all of a team's far soldiers together in a single draw.
// Only the drawing changes: he is still hit, aimed at and moved exactly as before.
const FAR = { d2: 42 * 42, meshes: {}, tmpM: new THREE.Matrix4(), tmpQ: new THREE.Quaternion(), tmpS: new THREE.Vector3(1, 1, 1), on: true };
function farSoldierGeo(team, pose) {   // pose 0: standing, 1: left foot forward, 2: right foot forward (a two-step walk)
  const T = (WW2S && TEAM_LOOK_WW2[team]) || TEAM_LOOK[team] || TEAM_LOOK.blue, p = new Part();
  for (const s of [-1, 1]) {   // legs and boots, swinging from the hip
    const a = pose === 0 ? 0 : (pose === 1 ? -s : s) * 0.42, cz = 0.46 * Math.sin(a), cy = 0.96 - 0.46 * Math.cos(a);
    p.box(0.3, 0.92, 0.32, T.uni2, 0.17 * s, cy, cz, -a, 0, 0); p.box(0.32, 0.12, 0.4, T.boot || 0x1d1c1a, 0.17 * s, 0.96 - 0.92 * Math.cos(a) + 0.04, 0.92 * Math.sin(a) + 0.04);
  }
  p.box(0.66, 0.78, 0.4, T.uni, 0, 1.36, 0); p.box(0.7, 0.5, 0.44, T.armor, 0, 1.42, 0);                       // body and vest
  for (const s of [-1, 1]) p.box(0.2, 0.7, 0.22, T.uni, 0.42 * s, 1.36, 0.1, -0.5, 0, 0);                     // arms forward, holding the rifle
  p.box(0.1, 0.12, 0.95, 0x25272b, 0.12, 1.32, 0.42);                                                           // the rifle
  p.box(0.32, 0.34, 0.32, 0xc89a78, 0, 1.92, 0); p.box(0.22, 0.06, 0.02, 0x2a2a2a, 0, 1.95, 0.165); p.dome(0.24, T.armor, 0, 2.02, 0, 1, 0.8, 1);   // head, eyes and helmet
  return p.build();
}
function farMesh(team, pose) {
  const key = team + pose; let m = FAR.meshes[key];
  if (!m) { m = FAR.meshes[key] = new THREE.InstancedMesh(farSoldierGeo(team, pose), SOLDIER_MAT, Math.max(64, chars.length + 8)); m.frustumCulled = false; m.count = 0; m.userData.settleSkip = true; m.userData.kept = true; scene.add(m); }
  return m;
}
function updateFarSoldiers() {
  if (!FAR.on || typeof chars === 'undefined') return;
  const cam = camera.position, used = {}, d2 = FAR.d2 * Math.pow(75 / Math.max(10, camera.fov), 2);   // zooming in (scopes, binoculars) brings back the full detail
  for (const c of chars) {
    if (c.isPlayer || !c.model || !c.model.root) continue;
    const m = c.model, far = c.alive && !c.gv && !c.vehicle && !c.turret && !c.inBoat && m.root.visible && c.pos.distanceToSquared(cam) > d2;
    if (m.body.visible === far) m.body.visible = !far;   // the detailed body only up close
    if (!far) continue;
    const walk = c.walkSpeed > 0.2 ? Math.sin(c.walkPhase || 0) : 0, pose = walk > 0.35 ? 1 : walk < -0.35 ? 2 : 0;
    const key = c.team + pose, im = farMesh(c.team, pose), i = used[key] || 0; if (i >= im.instanceMatrix.count) continue;
    used[key] = i + 1;
    FAR.tmpQ.setFromEuler(m.root.rotation); FAR.tmpS.set(1, c.crouch ? 0.72 : 1, 1);
    im.setMatrixAt(i, FAR.tmpM.compose(m.root.position, FAR.tmpQ, FAR.tmpS));
  }
  for (const t in FAR.meshes) { const im = FAR.meshes[t]; im.count = used[t] || 0; if (im.count) im.instanceMatrix.needsUpdate = true; }
}

// every soldier model, whatever army it is from, goes through the welding step
{ const _mk = makeCharacter; makeCharacter = function (team, role) { return skinCharacter(_mk(team, role)); }; }
