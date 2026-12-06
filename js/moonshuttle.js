// ===================== moonshuttle.js : the Shuttle Landing Facility and the space shuttles (the Moon) =====================
// A long runway with its markings, edge lights, a control tower and a hangar. On it, a space shuttle for each team
// (an original take on the classic orbiter shape: white with a black belly and nose, delta wings, a tall tail, three
// main engines, two astronauts in the windows). Walk up to one and press E to fly it: Shift / C throttle, W / S nose
// down / up, A / D turn (the mouse steers too). Roll down the runway, pull up past takeoff speed, and land back on the
// strip (anywhere else only at a crawl). The wheels come down near the ground.
// Press P for arm mode: the payload bay doors swing open, the camera looks back into the bay from the cabin's rear
// windows, and the shuttle flies itself (or waits on the runway) while you work the robot arm:
//   W / S (or the mouse up / down)  raise / lower the arm     A / D (or the mouse left / right)  swing it
//   Q / E  bend / straighten the elbow     G, Space or click  grab or let go of the satellite     P  close up and fly
// A panel on the screen lists these and has buttons to tap. The doors, the arm and the satellite are only seen on
// your own screen when playing online.

const SLF_RW = 46;   // runway width (the strip's flat area is wider: shoulders, the apron and the buildings)
function slfOn(x, z) { const S = MOON_SLF; return Math.abs(x - S.x) < SLF_RW / 2 + 4 && Math.abs(z - S.z) < S.L / 2 + 4; }

function buildMoonSLF() {
  const S = MOON_SLF, y0 = () => S.h, X = S.x, Z = S.z, L = S.L, W = SLF_RW;
  moonSite(K => {
    const y = y0();
    // the runway: dark grey, with lighter shoulders and a big pale apron on the west side
    K.P.box(W, 0.1, L, 0x3a3e44, X, y + 0.05, Z);
    for (const sd of [-1, 1]) K.P.box(6, 0.08, L, 0x8a8e94, X + sd * (W / 2 + 3), y + 0.04, Z);
    K.P.box(62, 0.08, 300, 0xa8acb2, X - W / 2 - 6 - 31, y + 0.04, Z);   // the apron
    K.P.box(10, 0.085, 22, 0xa8acb2, X - W / 2 - 3, y + 0.045, Z - 120); K.P.box(10, 0.085, 22, 0xa8acb2, X - W / 2 - 3, y + 0.045, Z + 120);   // taxiways onto it
    // markings: centre line dashes, edge lines, threshold piano keys, aiming points, touchdown zone bars
    const M = (w, l, x, z) => K.P.box(w, 0.02, l, 0xf2f2f0, x, y + 0.11, z);
    for (let z = -L / 2 + 70; z < L / 2 - 70; z += 30) M(0.9, 15, X, Z + z);
    for (const sd of [-1, 1]) M(0.9, L - 4, X + sd * (W / 2 - 1.5), Z);
    for (const e of [-1, 1]) {
      const ze = Z + e * (L / 2 - 8);
      for (let i = 0; i < 8; i++) { const off = -W / 2 + 3 + i * ((W - 6) / 7); if (Math.abs(off) > 2.5) M(1.8, 30, X + off, ze - e * 15); }
      for (const sd of [-1, 1]) M(5, 45, X + sd * 7, Z + e * (L / 2 - 150));          // aiming points
      for (const zz of [100, 125, 175, 200]) for (const sd of [-1, 1]) M(1.4, 18, X + sd * 11, Z + e * (L / 2 - zz));   // touchdown zone
    }
    // edge lights every 30 m, and approach lights past each end
    for (let z = -L / 2; z <= L / 2; z += 30) for (const sd of [-1, 1]) { K.P.box(0.3, 0.6, 0.3, 0x555a60, X + sd * (W / 2 + 1), y + 0.3, Z + z); MGLOW.box(0.35, 0.25, 0.35, 0xfff2c0, X + sd * (W / 2 + 1), y + 0.72, Z + z); }
    for (const e of [-1, 1]) for (let k = 1; k <= 6; k++) { const zz = Z + e * (L / 2 + k * 18); MGLOW.box(14 - k, 0.25, 0.4, k % 2 ? 0x8fd0ff : 0xffffff, X, y + 0.5, zz); K.P.box(0.3, 0.5, 0.3, 0x555a60, X, y + 0.25, zz); }
    for (const e of [-1, 1]) for (let i = -9; i <= 9; i++) MGLOW.box(0.5, 0.2, 0.5, 0x5aff8a, X + i * 2.4, y + 0.25, Z + e * (L / 2 + 1.5));   // green threshold lights
    // the control tower: a white column with a glass cab, a gallery and an antenna
    { const tx = X - W / 2 - 50, tz = Z - 60;
      K.P.cyl(3.2, 3.8, 26, 0xe8ebef, tx, y + 13, tz, 0, 0, 0, 1, 14);
      K.P.cyl(6.2, 5.4, 1.0, 0xd8dde3, tx, y + 26.5, tz, 0, 0, 0, 1, 16); K.P.cyl(5.6, 6.0, 4.2, 0x1a2a3a, tx, y + 29.1, tz, 0, 0, 0, 1, 16);
      MGLOW.cyl(5.75, 6.1, 0.3, 0x8fd0ff, tx, y + 28.1, tz, 0, 0, 0, 1, 16);
      K.P.cyl(6.4, 6.4, 0.7, 0xe8ebef, tx, y + 31.5, tz, 0, 0, 0, 1, 16); K.P.cyl(0.25, 0.25, 9, 0xc0c4ca, tx, y + 36, tz); MGLOW.box(0.6, 0.6, 0.6, 0xff3a2a, tx, y + 40.6, tz);
      K.box(tx + 6, y, tz, 10, 5, 8, 0xe8ebef);
      K.circ(tx, tz, 3.8, y + 32); }
    // a big hangar with an arched roof and open doors
    { const hx = X - W / 2 - 46, hz = Z + 70, hw = 46, hd = 40, hh = 18;
      K.box(hx - hw / 2, y, hz, 1.0, hh * 0.6, hd, 0xe8ebef); for (const sd of [-1, 1]) K.box(hx, y, hz + sd * hd / 2, hw, hh * 0.6, 1.0, 0xe8ebef);
      const roof = new THREE.CylinderGeometry(hw / 2, hw / 2, hd + 1, 18, 1, true, -Math.PI / 2, Math.PI); roof.scale(1, 0.5, 1); roof.rotateX(Math.PI / 2); K.P.add(roof, 0xdfe3e8, hx, y + hh * 0.6, hz);
      for (const sd of [-1, 1]) K.P.box(hw / 2 - 6, hh * 0.85, 0.6, 0xc8cdd3, hx + sd * (hw / 4 + 3), y + hh * 0.42, hz - hd / 2 + 0.2 + 1e-3);   // the doors, slid open
      MGLOW.box(hw - 4, 0.4, 0.4, 0xffe2a8, hx, y + hh * 0.85, hz - hd / 2 - 0.2);
      for (let i = 0; i < 5; i++) MGLOW.box(1.6, 0.2, 1.6, 0xfff6e0, hx - 16 + i * 8, y + hh * 0.95, hz);   // lights inside
    }
    // a sign by the runway
    { const sx = X - W / 2 - 12, sz = Z + 10;
      K.P.box(14, 3.2, 0.5, 0xe8ebef, sx, y + 3.6, sz, 0, Math.PI / 2, 0); for (const sd of [-1, 1]) K.P.box(0.3, 2.2, 0.3, 0xc0c4ca, sx, y + 1.1, sz + sd * 6); }
  });
  // the sign's words (a texture, so it stays sharp)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const x = c.getContext('2d');
  x.fillStyle = '#eef1f4'; x.fillRect(0, 0, 1024, 220); x.fillStyle = '#1c3c78'; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 194, 1024, 26);
  x.font = '600 74px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1c3c78'; x.fillText('SHUTTLE LANDING FACILITY', 512, 92);
  x.font = '500 40px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.fillStyle = '#556070'; x.fillText('Runway 18 / 36  ·  Sea of Tranquility', 512, 156);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  sg.position.set(S.x - SLF_RW / 2 - 12 + 0.27, S.h + 3.6, S.z + 10); sg.rotation.y = Math.PI / 2; scene.add(sg);
  // the runway numbers painted at each end
  for (const [num, e] of [['36', 1], ['18', -1]]) {
    const n = document.createElement('canvas'); n.width = 256; n.height = 256; const nx = n.getContext('2d');
    nx.font = '700 200px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; nx.textAlign = 'center'; nx.textBaseline = 'middle'; nx.fillStyle = '#f2f2f0'; nx.fillText(num, 128, 136);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(n), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = e > 0 ? 0 : Math.PI; m.position.set(S.x, S.h + 0.13, S.z + e * (S.L / 2 - 50)); scene.add(m);
  }
}

// ---------- the shuttle model ----------
// Built from smooth lofted sections (a rounded box that tapers to the nose), so it reads as one shaped hull. The whole
// ship sits in a group lifted SH_LIFT above the plane's position, so its wheels touch the ground (the plane code keeps
// every aircraft 1.6 m above the ground).
const SH_WHITE = 0xeef0f2, SH_BLACK = 0x1c1d21, SH_GREY = 0xb8bcc2, SH_DGREY = 0x55595f, SH_LIFT = 1.8;
const SH_MAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x333333, emissive: 0x34373c });   // (a little glow of its own, so the white hull stays white in the Moon's hard light)
const SH_EYE = new THREE.Vector3(-0.72, 2.38 + SH_LIFT, -13.0);   // the commander's eyes, on the left of the flight deck
// a cross-section: a rounded box. a: half width, yt/yb: top and bottom, yc: where the widest point is; nx/nt/nb: how
// square the sides, the top and the bottom are (2 = round, bigger = squarer)
function shSec(z, a, yt, yb, yc, nx, nt, nb) { return { z, a, yt, yb, yc, nx, nt, nb }; }
function shPt(S, t) {
  const c = Math.cos(t), s = Math.sin(t), x = S.a * Math.sign(c) * Math.pow(Math.abs(c), 2 / S.nx);
  const y = s >= 0 ? S.yc + (S.yt - S.yc) * Math.pow(s, 2 / S.nt) : S.yc - (S.yc - S.yb) * Math.pow(-s, 2 / S.nb);
  return [x, y];
}
// a lofted skin through the sections, from angle t0 to t1 (0 = right side, PI/2 = top), coloured point by point
function shLoft(P, secs, t0, t1, N, colFn, grow) {
  const pos = [], col = [], idx = [], cc = new THREE.Color(), g = grow || 0;
  for (let i = 0; i < secs.length; i++) { const S = secs[i]; for (let j = 0; j <= N; j++) { const t = t0 + (t1 - t0) * j / N, q = shPt(g ? Object.assign({}, S, { a: S.a + g, yt: S.yt + g, yb: S.yb - g }) : S, t); pos.push(q[0], q[1], S.z); cc.setHex(colFn(q[0], q[1], S.z, S, t)); col.push(cc.r, cc.g, cc.b); } }
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const ng = geo.toNonIndexed(), p = ng.attributes.position.array, n = ng.attributes.normal.array, c = ng.attributes.color.array;
  for (let k = 0; k < p.length; k++) { P.pos.push(p[k]); P.nor.push(n[k]); P.col.push(c[k]); }
}
function shCap(P, S, N, facing, color) {   // close the end of a loft with a flat face
  const cc = new THREE.Color(color), ctr = [0, S.yc];
  for (let j = 0; j < N; j++) {
    const a = shPt(S, Math.PI * 2 * j / N), b = shPt(S, Math.PI * 2 * (j + 1) / N), tri = facing > 0 ? [ctr, a, b] : [ctr, b, a];
    for (const q of tri) { P.pos.push(q[0], q[1], S.z); P.nor.push(0, 0, facing); P.col.push(cc.r, cc.g, cc.b); }
  }
}
// the six windscreen panes with the two astronauts seen through them (a painted texture, so they show from outside)
function shWindowTex() {
  if (shWindowTex.t) return shWindowTex.t;
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d');
  x.fillStyle = '#16171a'; x.fillRect(0, 0, 512, 192);   // the black frame around the windows
  const panes = [[18, 44, 70, 138], [98, 30, 150, 150], [262, 30, 150, 150], [422, 44, 70, 138]];
  for (const [px, py, pw, ph] of panes) {
    const g = x.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, '#30465c'); g.addColorStop(0.45, '#0e1824'); g.addColorStop(1, '#1a2836'); x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, 10) : x.rect(px, py, pw, ph); x.fill();
  }
  // the two crew: orange suits, white helmets, gold visors (the pilot on the image's left is the ship's right seat)
  for (const cx of [173, 337]) {
    x.fillStyle = '#d8692a'; x.beginPath(); x.ellipse(cx, 196, 58, 46, 0, Math.PI, 0); x.fill();                      // shoulders
    x.fillStyle = '#b8b8b2'; x.fillRect(cx - 18, 128, 36, 22);                                                       // the neck ring
    x.fillStyle = '#f2f2ee'; x.beginPath(); x.arc(cx, 104, 36, 0, Math.PI * 2); x.fill();                             // helmet
    const vg = x.createLinearGradient(cx - 30, 84, cx + 30, 124); vg.addColorStop(0, '#f6d77a'); vg.addColorStop(0.5, '#b8862a'); vg.addColorStop(1, '#5a3e12');
    x.fillStyle = vg; x.beginPath(); x.ellipse(cx, 106, 27, 21, 0, 0, Math.PI * 2); x.fill();                         // visor
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.ellipse(cx - 10, 97, 9, 5, -0.5, 0, Math.PI * 2); x.fill();
  }
  // a glint across the glass
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); x.moveTo(60, 30); x.lineTo(150, 30); x.lineTo(60, 180); x.lineTo(0, 180); x.fill();
  return (shWindowTex.t = new THREE.CanvasTexture(c));
}
function shNameTex(name, col) {   // the ship's name and the team flag painted on its side
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(8, 22, 72, 52); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(8, 44, 72, 8); x.fillRect(40, 22, 8, 52);
  x.font = '700 58px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#1c2230'; x.fillText(name, 100, 50);
  return new THREE.CanvasTexture(c);
}
const SH_NOSE = [
  shSec(-18.35, 0.10, 0.42, 0.18, 0.30, 2.2, 2.2, 2.2), shSec(-18.1, 0.62, 0.86, -0.22, 0.32, 2.2, 2.3, 2.6), shSec(-17.6, 1.20, 1.30, -0.70, 0.36, 2.3, 2.4, 3.2),
  shSec(-16.8, 1.72, 1.80, -1.05, 0.42, 2.5, 2.4, 4), shSec(-15.6, 2.22, 2.34, -1.35, 0.48, 2.8, 2.5, 5), shSec(-14.3, 2.58, 2.92, -1.52, 0.52, 3.2, 2.5, 6.5),
  shSec(-13.0, 2.76, 3.24, -1.58, 0.55, 3.6, 2.5, 8), shSec(-11.2, 2.82, 3.32, -1.60, 0.55, 4, 2.5, 8), shSec(-9.9, 2.82, 3.18, -1.60, 0.55, 4, 2.6, 8), shSec(-8.6, 2.82, 2.95, -1.60, 0.55, 4, 2.6, 8),
];
const SH_MID = [shSec(-8.6, 2.82, 2.95, -1.60, 0.55, 4, 2.6, 8), shSec(9.6, 2.82, 2.95, -1.60, 0.55, 4, 2.6, 8)];
const SH_AFT = [shSec(9.3, 2.82, 2.95, -1.60, 0.55, 4, 2.6, 8), shSec(12.5, 2.82, 3.0, -1.60, 0.55, 4, 2.6, 8), shSec(14.7, 2.72, 2.95, -1.45, 0.60, 4, 2.6, 8)];
const SH_SILL_T = Math.asin(Math.pow((1.95 - 0.55) / (2.95 - 0.55), 2.6 / 2)), SH_SILL_X = shPt(SH_MID[0], SH_SILL_T)[0];   // where the bay doors hinge
function shHullCol(x, y, z) {   // black heat tiles underneath and up round the nose, white above, a dark grey nose cap
  if (z < -17.75) return 0x3a3b40;
  const line = z < -11 ? lerp(0.62, -0.55, clamp((z + 17.8) / 6.8, 0, 1)) : -0.55;
  return y < line ? SH_BLACK : SH_WHITE;
}
function shuttleModel(team) {
  const g = new THREE.Group(), body = new THREE.Group(), P = new Part(), RX = Math.PI / 2, N = 36;
  body.position.y = SH_LIFT; g.add(body);
  // ---- the hull: nose and crew cabin, the open-topped middle (the payload bay), the tail section
  shLoft(P, SH_NOSE, 0, Math.PI * 2, N, shHullCol);
  shLoft(P, SH_MID, Math.PI - SH_SILL_T, Math.PI * 2 + SH_SILL_T, N, shHullCol);
  shLoft(P, SH_AFT, 0, Math.PI * 2, N, shHullCol); shCap(P, SH_AFT[2], N, 1, 0x8a8e94);
  for (const sd of [-1, 1]) P.box(0.3, 0.12, 18.2, SH_GREY, sd * (SH_SILL_X - 0.12), 1.96, 0.5);   // the door sills
  // inside the bay: lining, floor, the bulkheads at each end, and some fittings along the walls
  P.box(4.9, 0.12, 18, 0xd2d6dc, 0, 0.35, 0.5); for (const sd of [-1, 1]) P.box(0.1, 1.6, 18, 0xdfe3e8, sd * 2.48, 1.15, 0.5);
  P.box(5.4, 3.5, 0.3, 0xdde2e8, 0, 0.3, -8.45); P.box(5.4, 3.5, 0.3, 0xdde2e8, 0, 0.3, 9.45);
  for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) P.box(0.16, 0.5, 0.5, 0x9aa2ac, sd * 2.38, 1.5, k * 2.4 + 0.5);
  // ---- the cabin: the windscreen (with the crew in it), roof windows, side windows, the round side hatch, nose thrusters
  { const W = [0.95, 2.19], Z = [-15.5, -13.25], secs = SH_NOSE.filter(S => S.z >= -15.7 && S.z <= -13.0);
    const pos = [], uv = [], idx = [], NW = 14;
    const sec = z => { let i = 0; while (i < SH_NOSE.length - 2 && SH_NOSE[i + 1].z < z) i++; const A = SH_NOSE[i], B = SH_NOSE[i + 1], t = (z - A.z) / (B.z - A.z), o = {}; for (const k of ['a', 'yt', 'yb', 'yc', 'nx', 'nt', 'nb']) o[k] = lerp(A[k], B[k], t); o.z = z; return o; };
    for (let i = 0; i <= 6; i++) { const z = lerp(Z[0], Z[1], i / 6), S = sec(z); S.a += 0.02; S.yt += 0.02; for (let j = 0; j <= NW; j++) { const t = lerp(W[0], W[1], j / NW), q = shPt(S, t); pos.push(q[0], q[1], z); uv.push(j / NW, i / 6); } }
    for (let i = 0; i < 6; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + 1, c = a + NW + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx); wg.computeVertexNormals();
    const wm = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: shWindowTex(), emissive: 0x202020 })); body.add(wm); void secs; }
  for (const sd of [-1, 1]) { P.box(0.9, 0.06, 0.7, 0x16171a, sd * 0.6, 3.31, -11.6); P.box(0.06, 0.55, 0.9, 0x16171a, sd * 2.8, 2.15, -12.4, 0, 0, sd * -0.35); }
  P.cyl(0.55, 0.55, 0.06, SH_GREY, -2.83, 0.75, -11.0, 0, 0, RX, 1, 18); P.cyl(0.45, 0.45, 0.07, SH_WHITE, -2.835, 0.75, -11.0, 0, 0, RX, 1, 18);   // the side hatch
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) P.box(0.08, 0.16, 0.16, 0x0c0d10, sd * (1.0 + k * 0.3), 1.45 - k * 0.12, -17.15 + k * 0.32, 0, 0, 0);   // nose thrusters
  // ---- the delta wings: a long thin strake into a broad main wing, white on top, black underneath, dark leading edges
  const wingPts = [[0, -8.0], [1.1, -3.4], [9.2, 7.0], [9.4, 9.8], [0, 10.6]];
  const wingShape = sd => { const w = new THREE.Shape(); w.moveTo(0, wingPts[0][1]); for (const [x, y] of wingPts.slice(1)) w.lineTo(sd * x, y); w.closePath(); return w; };   // (mirrored by its outline, so both wings face the right way)
  for (const sd of [-1, 1]) {
    const wg = new THREE.ExtrudeGeometry(wingShape(sd), { depth: 0.26, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelSegments: 2 }); wg.rotateX(RX);
    P.add(wg, SH_WHITE, sd * 2.55, -0.82, 0);
    const wb = new THREE.ExtrudeGeometry(wingShape(sd), { depth: 0.06, bevelEnabled: false }); wb.rotateX(RX); P.add(wb, SH_BLACK, sd * 2.55, -1.27, 0);
    for (const [a, b] of [[wingPts[0], wingPts[1]], [wingPts[1], wingPts[2]]]) { const ax = sd * (2.55 + a[0]), bx = sd * (2.55 + b[0]), L = Math.hypot(bx - ax, b[1] - a[1]); P.box(0.34, 0.5, L, 0x45474c, (ax + bx) / 2, -1.0, (a[1] + b[1]) / 2, 0, Math.atan2(bx - ax, b[1] - a[1]), 0); }   // the leading edge
    for (const k of [0, 1]) P.box(3.9, 0.36, 1.3, SH_GREY, sd * (2.55 + 2.6 + k * 4.1), -1.05, 10.0 + k * 0.05);   // the elevons, in two pieces
    P.box(2.4, 0.04, 1.6, TEAM_COLOR[team], sd * (2.55 + 6.0), -0.47, 5.2);   // team mark on each wing
  }
  // ---- the tall tail fin with its split rudder, the team stripe; the two engine pods either side of it
  { const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(6.6, 0); fin.lineTo(7.4, 8.4); fin.lineTo(5.0, 8.4); fin.closePath();
    const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 }); fg.rotateY(-RX); P.add(fg, SH_WHITE, 0.1, 2.85, 8.3);
    P.box(0.5, 6.2, 1.2, SH_GREY, 0, 6.3, 14.85, -0.095, 0, 0); P.box(0.52, 0.06, 1.25, SH_DGREY, 0, 6.3, 14.85, -0.095, 0, 0);
    P.box(0.48, 1.6, 3.4, TEAM_COLOR[team], 0, 5.6, 12.6, -0.095, 0, 0); }
  for (const sd of [-1, 1]) {
    P.cyl(0.72, 0.8, 3.2, SH_WHITE, sd * 1.7, 2.7, 13.1, RX, 0, 0, 1, 16);
    P.add(new THREE.SphereGeometry(0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), SH_WHITE, sd * 1.7, 2.7, 11.5, -RX, 0, 0, 1, 2.6, 1);
    P.cyl(0.34, 0.5, 0.7, 0x3a3c40, sd * 1.7, 2.7, 15.0, RX, 0, 0, 1, 14);
  }
  // ---- the three main engines (big bells), and the body flap under them
  const ENG = [[0, 1.55], [-1.32, -0.15], [1.32, -0.15]];
  for (const [x, yy] of ENG) { P.cyl(0.5, 1.12, 2.6, 0x3c3e43, x, yy, 16.0, RX, 0, 0, 1, 18); P.cyl(1.0, 1.0, 0.12, 0x6a6e74, x, yy, 17.25, RX, 0, 0, 1, 18); P.cyl(0.45, 0.5, 0.5, 0x8a8e94, x, yy, 14.9, RX, 0, 0, 1, 12); }
  P.box(5.4, 0.42, 2.4, SH_DGREY, 0, -1.3, 15.8);
  // the name and flag on both sides of the hull
  const nameMat = new THREE.MeshLambertMaterial({ map: shNameTex(team === 'blue' ? 'HORIZON' : team === 'red' ? 'EMBER' : 'VOYAGER', TEAM_CSS[team] || '#888'), transparent: true, emissive: 0x303030 });
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), nameMat); m.position.set(sd * 2.84, 1.1, -4.5); m.rotation.y = sd * Math.PI / 2; body.add(m); }
  const hull = new THREE.Mesh(P.build(), SH_MAT); hull.castShadow = true; body.add(hull);
  // ---- the landing gear (lowered near the ground): a nose leg and two main legs, with doors hanging open
  const gear = new THREE.Group(), GP = new Part(); body.add(gear);
  for (const [x, z, two] of [[0, -13.4, 1], [-2.2, 3.6, 1], [2.2, 3.6, 1]]) {
    GP.cyl(0.16, 0.16, 1.4, 0xa8acb2, x, -2.25, z, 0, 0, 0, 1, 10); GP.cyl(0.24, 0.24, 0.5, 0x6a6e74, x, -1.8, z, 0, 0, 0, 1, 10);   // the leg and its shock strut
    GP.box(0.2, 0.2, 0.9, 0x6a6e74, x, -2.85, z);
    for (let k = 0; k < (two ? 2 : 1); k++) { const wx = x + (k - 0.5) * 0.62; GP.cyl(0.56, 0.56, 0.38, 0x141414, wx, -2.85, z, 0, 0, RX, 1, 18); GP.cyl(0.3, 0.3, 0.4, 0x9aa0a8, wx, -2.85, z, 0, 0, RX, 1, 12); }
    for (const sd of [-1, 1]) GP.box(0.05, 0.9, 1.6, SH_BLACK, x + sd * 0.75, -2.0, z, 0, 0, sd * 0.25);   // gear doors
  }
  const gm = new THREE.Mesh(GP.build(), SH_MAT); gm.castShadow = true; gear.add(gm);
  // ---- the payload bay doors: each the curved top of the hull, hinged at its sill; they swing up and over to the sides
  const doors = [];
  for (const sd of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sd * SH_SILL_X, 1.95, 0); body.add(pivot);
    const t0 = sd > 0 ? SH_SILL_T : Math.PI / 2, t1 = sd > 0 ? Math.PI / 2 : Math.PI - SH_SILL_T, DP = new Part();
    shLoft(DP, [shSec(-8.4, 2.84, 2.97, -1.6, 0.55, 4, 2.6, 8), shSec(9.4, 2.84, 2.97, -1.6, 0.55, 4, 2.6, 8)], t0, t1, 10, (x, y, z) => 0xffffff);
    const dg = DP.build(); dg.translate(-sd * SH_SILL_X, -1.95, 0);
    const out = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: SH_WHITE, emissive: 0x3a3e44, side: THREE.FrontSide }));
    const inn = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: 0x86aedc, emissive: 0x18283a, side: THREE.BackSide }));   // the pale blue radiator panels inside
    out.castShadow = true; pivot.add(out, inn); doors.push({ pivot, sd });
  }
  // ---- the robot arm, on the left sill near the front: shoulder (swing and lift), two long booms, elbow, wrist, hand
  const arm = { base: new THREE.Group(), yaw: 0, pitch: 0, elbow: 0, wrist: 0 };
  arm.base.position.set(-2.4, 2.12, -7.5); body.add(arm.base);
  const A = (geo, col, parent, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, emissive: 0x30343a })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
  A(new THREE.CylinderGeometry(0.32, 0.38, 0.5, 12), 0xd8dce2, arm.base, 0, 0, 0);
  arm.sh = new THREE.Group(); arm.sh.position.set(0, 0.3, 0); arm.base.add(arm.sh);
  arm.lift = new THREE.Group(); arm.sh.add(arm.lift);
  A(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12), 0x50545a, arm.lift, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.19, 0.19, 6.4, 12), 0xf4f4f2, arm.lift, 0, 0, 3.2, RX); A(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 12), 0x3a3c40, arm.lift, 0, 0, 1.1, RX);
  arm.el = new THREE.Group(); arm.el.position.set(0, 0, 6.4); arm.lift.add(arm.el);
  A(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 12), 0x50545a, arm.el, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.17, 0.17, 7.0, 12), 0xf4f4f2, arm.el, 0, 0, 3.5, RX);
  arm.wr = new THREE.Group(); arm.wr.position.set(0, 0, 7.0); arm.el.add(arm.wr);
  A(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12), 0x50545a, arm.wr, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.24, 0.24, 1.0, 12), 0xd8dce2, arm.wr, 0, 0, 0.7, RX); A(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12), 0x3a3c40, arm.wr, 0, 0, 1.2, RX);
  arm.hand = new THREE.Object3D(); arm.hand.position.set(0, 0, 1.35); arm.wr.add(arm.hand);
  arm.light = A(new THREE.SphereGeometry(0.09, 8, 6), 0x5aff8a, arm.wr, 0, 0.26, 0.8); arm.light.material = new THREE.MeshBasicMaterial({ color: 0x5aff8a });
  // ---- the satellite in the bay: a gold-foil drum with folded solar wings and a dish, and a grapple fixture on top
  const sat = new THREE.Group(), SP = new Part();
  SP.cyl(1.4, 1.4, 3.0, 0xd8a838, 0, 0, 0, RX, 0, 0, 1, 14); SP.cyl(1.42, 1.42, 0.2, 0xe8e8e8, 0, 0, -1.5, RX, 0, 0, 1, 14); SP.cyl(1.42, 1.42, 0.2, 0xe8e8e8, 0, 0, 1.5, RX, 0, 0, 1, 14);
  for (const sd of [-1, 1]) { SP.box(0.1, 1.2, 2.6, 0x1c2a6a, sd * 1.55, 0, 0); for (let k = -1; k <= 1; k++) SP.box(0.11, 1.1, 0.04, 0xc0c4ca, sd * 1.56, 0, k * 0.85); }
  SP.cyl(0.05, 0.05, 1.0, 0xc0c4ca, 0, 1.6, 0); SP.add(new THREE.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.5), 0xe8e8e8, 0, 2.0, 0, Math.PI, 0, 0);
  SP.cyl(0.18, 0.18, 0.3, 0x3a3c40, 0.6, 1.5, 0.8); SP.box(0.06, 0.4, 0.06, 0xffffff, 0.6, 1.75, 0.8);
  const sm = new THREE.Mesh(SP.build(), VEH_MAT); sat.add(sm); sat.position.set(0, 1.95, 2.5); body.add(sat);
  // ---- the engine flames (shown while the throttle is up)
  const flames = new THREE.Group(); body.add(flames);
  for (const [x, yy] of ENG) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.95, 7, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.geometry.rotateX(RX); f.geometry.translate(0, 0, 3.5); f.position.set(x, yy, 17.3); flames.add(f);
  }
  flames.visible = false;
  g.traverse(o => { if (o.isMesh) o.userData.isVehiclePart = true; });
  scene.add(g);
  const prop = new THREE.Object3D(), bomb = new THREE.Object3D(); g.add(prop, bomb);   // what the plane code expects of a model
  g.userData.ab = flames;
  return { g, prop, bomb, wings: null, gear: null, shuttle: { body, doors, open: 0, want: 0, arm, sat, satHeld: false, satFree: null, flames, gearG: gear, armMode: false } };
}
if (typeof PLANE_KINDS !== 'undefined' && MOON) PLANE_KINDS.shuttle = { name: 'Space shuttle', spd: 1, hp: 1600, bombs: 0, regen: 999, model: team => shuttleModel(team), big: true };

// ---------- flying it ----------
const _shE = new THREE.Euler(), _shF = new THREE.Vector3();
function shuttleFly(pl, dt) {
  if (pl.orbit && typeof orbitFly === 'function') return orbitFly(pl, dt);   // up in orbit (moonorbit.js)
  const S = pl.model.shuttle, armMode = S && S.armMode;
  const up = keys.ShiftLeft || keys.ShiftRight || keys.ArrowUp, down = keys.KeyC || keys.ArrowDown;
  // in arm mode W/A/S/D work the arm, so the shuttle holds its course by itself
  const pitchIn = armMode ? 0 : (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), turnIn = armMode ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  pl.throttle = clamp(pl.throttle + ((up ? 1 : 0) - (down ? 1 : 0)) * dt * 0.5, 0, 1);
  pl.ab = pl.throttle > 0.05;
  const gh = planeGroundH(pl.pos.x, pl.pos.z) + 1.6, strip = slfOn(pl.pos.x, pl.pos.z);
  if (pl.onGround) {   // rolling on the wheels: Shift for power, A/D steer, C brakes; pull up (S, or the mouse) past 38 m/s to lift off
    if (pl.groundYaw === undefined) { _shE.setFromQuaternion(pl.quat, 'YXZ'); pl.groundYaw = _shE.y; }
    if (armMode) pl.throttle = 0;
    pl.speed += clamp(pl.throttle * 75 - pl.speed, -9 * dt, 9 * dt);
    if ((down && pl.throttle < 0.02) || armMode) pl.speed = Math.max(0, pl.speed - 18 * dt);
    pl.groundYaw -= turnIn * 0.5 * dt * clamp(pl.speed / 8, 0.3, 1); pl.aimYaw = pl.groundYaw;
    const pull = !armMode && (pitchIn > 0 || (mouseFly() && (pl.aimPitch || 0) > 0.1)), rot = pl.speed > 30 && pull ? 0.12 : 0;
    pl.quat.setFromEuler(new THREE.Euler(rot, pl.groundYaw, 0, 'YXZ'));
    _shF.set(-Math.sin(pl.groundYaw), 0, -Math.cos(pl.groundYaw)); pl.pos.addScaledVector(_shF, pl.speed * dt); pl.pos.y = planeGroundH(pl.pos.x, pl.pos.z) + 1.6;
    if (pl.speed > 38 && pull) { pl.onGround = false; pl.aimPitch = 0.22; pl.bank = 0; pl.pos.y += 0.6; showMessage('Liftoff! The wheels fold up', 1.5); }
    if (shuttleHits(pl, 14)) return false;
    return true;
  }
  if (pl.aimYaw === undefined) { _shE.setFromQuaternion(pl.quat, 'YXZ'); pl.aimYaw = _shE.y; pl.aimPitch = _shE.x; }
  if (armMode) {   // the autopilot: hold the heading, keep a safe height, turn back before the edge
    _shE.setFromQuaternion(pl.quat, 'YXZ'); const fx = -Math.sin(_shE.y), fz = -Math.cos(_shE.y);
    let g = heightAt(pl.pos.x, pl.pos.z); for (const d of [40, 90, 160]) g = Math.max(g, heightAt(pl.pos.x + fx * d, pl.pos.z + fz * d));
    const clear = pl.pos.y - g; pl.aimPitch = clear < 70 ? 0.3 : clear > 300 ? -0.06 : 0.02;
    if (airOutside(pl.pos.x + fx * 200, pl.pos.z + fz * 200)) pl.aimYaw = Math.atan2(pl.pos.x, pl.pos.z);
    pl.throttle = Math.max(pl.throttle, 0.6);
  }
  pl.aimYaw -= turnIn * 0.5 * dt; pl.aimPitch = clamp((pl.aimPitch || 0) + pitchIn * 0.5 * dt, -1.0, 1.0);
  _shE.setFromQuaternion(pl.quat, 'YXZ');
  const k = Math.min(1, dt * 1.4), dy = wrapAngle(pl.aimYaw - _shE.y) * k, yaw = _shE.y + dy, pitch = _shE.x + (pl.aimPitch - _shE.x) * k;   // a big ship: it answers slowly
  pl.bank = lerp(pl.bank || 0, clamp(-dy / Math.max(dt, 1e-3) * 0.7, -1.0, 1.0), Math.min(1, dt * 2));
  pl.quat.setFromEuler(new THREE.Euler(pitch, yaw, pl.bank, 'YXZ'));
  const f = planeFwd(pl);
  pl.speed += (pl.throttle * 130 - pl.speed) * dt * 0.3 - f.y * 6 * dt;   // climbing costs speed, diving gains it
  pl.speed = clamp(pl.speed, 0, 150);
  const lift = clamp(pl.speed / 34, 0, 1);
  pl.pos.addScaledVector(f, pl.speed * dt); pl.pos.y -= (1 - lift) * 14 * dt;   // too slow and it sinks
  if (pl.pos.y > 420) pl.pos.y = 420;
  // high enough and still climbing: into orbit
  if (typeof orbitEnter === 'function' && pl.pilot === player && !armMode) {
    if (pl.pos.y > 230 && !pl._climbHint) { pl._climbHint = true; showMessage('Keep climbing! Space starts at 400 m: nose up and full power to reach orbit', 3.5); }
    if (pl.pos.y > ORB_ALT && pitch > 0.08) { orbitEnter(pl); return true; }
  }
  if (airOutside(pl.pos.x, pl.pos.z)) { pl.aimYaw = Math.atan2(pl.pos.x, pl.pos.z); showMessage('Return to the battlefield!', 0.5); }
  if (pl.pos.y < gh) {   // touchdown: on the strip it lands at a good speed if it comes in level; anywhere else only at a crawl
    const level = pitch > -0.3 && pitch < 0.45 && Math.abs(pl.bank) < 0.4;
    if ((strip && level && pl.speed < 90) || (level && pl.speed < 22)) {
      pl.onGround = true; pl.groundYaw = yaw; pl.pos.y = gh; pl.aimPitch = 0; pl.bank = 0;
      showMessage(strip ? 'Touchdown! Hold C to brake' : 'Landed', 2.5);
    } else { destroyPlane(pl, pl.lastAttacker); return false; }
  }
  if (shuttleHits(pl, 25)) return false;
  return true;
}
function shuttleHits(pl, crashSpeed) {   // buildings and rocks: bump at low speed, wreck at high speed
  for (const o of nearbyColliders(pl.pos.x, pl.pos.z)) {
    let hit = false;
    if (o.kind === 'box') hit = pl.pos.x > o.minX - 4 && pl.pos.x < o.maxX + 4 && pl.pos.z > o.minZ - 4 && pl.pos.z < o.maxZ + 4 && pl.pos.y - 1.5 < o.maxY && (o.minY === undefined || pl.pos.y + 3 > o.minY);
    else hit = Math.hypot(pl.pos.x - o.x, pl.pos.z - o.z) < (o.r || 0) + 4 && pl.pos.y - 1.5 < o.top;
    if (!hit) continue;
    if (pl.speed > crashSpeed) { destroyPlane(pl, pl.lastAttacker); return true; }
    pl.pos.addScaledVector(planeFwd(pl), -pl.speed * 0.05 - 0.4); pl.speed *= 0.3;
  }
  return false;
}

// ---------- arm mode: the payload bay, the arm and the satellite ----------
function shuttleSetArmMode(pl, on) {
  const S = pl.model.shuttle; S.armMode = on; S.want = on ? 1 : 0;
  if (on) showMessage(pl.onGround ? 'Arm mode: the bay doors are opening. W/S raise and lower the arm, A/D swing it, Q/E the elbow, G grabs. P to close up' : 'Arm mode: the shuttle flies itself while the bay doors open. W/S raise and lower the arm, A/D swing it, Q/E the elbow, G grabs. P to close up and fly', 5);
  else showMessage('Closing the payload bay. You have the controls again', 2.5);
}
function shuttleGrab(pl) {
  const S = pl.model.shuttle;
  if (S.open < 0.95) { showMessage('Wait for the bay doors to open', 1.5); return; }
  if (S.satHeld) {   // let go: it floats off with the shuttle's own speed and a gentle push
    const wp = new THREE.Vector3(), wq = new THREE.Quaternion(); if (pl.orbit && ORB.root) ORB.root.updateMatrixWorld(true); S.sat.getWorldPosition(wp); S.sat.getWorldQuaternion(wq);
    if (pl.orbit) {   // in orbit: it has to be lifted clear of the bay first; then it stays up there for good
      const home = S.body.localToWorld(new THREE.Vector3(0, 1.95, 2.5));
      if (wp.distanceTo(home) < 4) { showMessage('Lift it clear of the bay first (W raises the arm)', 2); return; }
      SPACEF.scene.add(S.sat); S.sat.position.copy(wp); S.sat.quaternion.copy(wq); S.satFree = { v: new THREE.Vector3(0, 0.25, 0).add(planeFwd(pl).multiplyScalar(-0.3)), spin: 0.04, orbit: true }; S.satHeld = false;
      if (typeof orbitDeploy === 'function') orbitDeploy(pl); return;
    }
    scene.add(S.sat); S.sat.position.copy(wp); S.sat.quaternion.copy(wq);
    const v = planeFwd(pl).multiplyScalar(pl.onGround ? 0 : pl.speed * 0.9); v.y += 0.6; S.satFree = { v, spin: 0.15 }; S.satHeld = false; showMessage('Satellite released!', 1.5);
  } else if (shuttleCanGrab(S)) {   // grab it: it rides on the arm's hand
    S.satFree = null; S.arm.hand.attach(S.sat); S.satHeld = true; showMessage('Got it! Lift it out of the bay with W, then G to let it go', 2.5);
  } else showMessage('Move the hand onto the satellite\'s grapple pin first (the light on the wrist turns green)', 2.5);
}
function shuttleArmMouse(mx, my) {   // in arm mode the mouse moves the arm too
  const pl = player.vehicle, S = pl && pl.model.shuttle; if (!S || !S.armMode || S.open < 0.95) return;
  const a = S.arm; a.yaw = clamp(a.yaw - mx * 0.003, -2.6, 0.9); a.pitch = clamp(a.pitch - my * 0.003, 0, 1.5);
}
function updateShuttles(dt) {
  if (typeof planes === 'undefined') return;
  let mine = null;
  for (const pl of planes) {
    const S = pl.model && pl.model.shuttle; if (!S) continue;
    if (pl.pilot === player && pl.alive) mine = pl; else if (S.armMode) { S.armMode = false; S.want = 0; }
    S.flames.visible = !!(pl.alive && (!pl.onGround || (pl.pilot && pl.throttle > 0.05)));
    if (S.flames.visible) for (const f of S.flames.children) f.scale.z = (0.4 + pl.throttle * 0.8) * (0.85 + Math.random() * 0.3);
    // the wheels are down on the ground and near it, folded away higher up
    const alt = pl.pos.y - heightAt(pl.pos.x, pl.pos.z); S.gearG.visible = pl.onGround || alt < 45;
    S.open += clamp(S.want - S.open, -dt * 0.4, dt * 0.4);   // the doors take about two and a half seconds
    for (const d of S.doors) d.pivot.rotation.z = -d.sd * S.open * 2.75;
    if (pl.pilot === player && S.armMode && S.open > 0.95) {   // driving the arm: W/S lift, A/D swing, Q/E the elbow
      const a = S.arm, sp = 0.6 * dt;
      a.yaw = clamp(a.yaw + ((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0)) * sp, -2.6, 0.9);
      a.pitch = clamp(a.pitch + ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) * sp, 0, 1.5);
      a.elbow = clamp(a.elbow + ((keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0)) * sp, -2.6, 0);
      if (mouse.left && !S._click) shuttleGrab(pl); S._click = mouse.left;
    }
    const a = S.arm; a.sh.rotation.y = a.yaw; a.lift.rotation.x = -a.pitch; a.el.rotation.x = -a.elbow; a.wr.rotation.x = clamp(-(a.pitch + a.elbow) * 0.5, -1.2, 1.2);
    a.light.material.color.setHex(S.satHeld ? 0xffc040 : shuttleCanGrab(S) ? 0x5aff8a : 0x3a6a4a);
    if (S.satFree && S.satFree.orbit) {   // the deployed satellite drifts slowly away and unfolds its solar wings
      S.sat.position.addScaledVector(S.satFree.v, dt); S.sat.rotation.y += S.satFree.spin * dt; if (S.satWings) S.satWings.scale.x = Math.min(1, S.satWings.scale.x + dt * 0.4);
      if (!pl.orbit && pl.onGround && pl.speed < 1 && pl.pilot === player) {   // home and stopped: a new satellite is loaded
        if (S.satWings) { S.sat.remove(S.satWings); S.satWings = null; } S.satFree = null; S.body.add(S.sat); S.sat.position.set(0, 1.95, 2.5); S.sat.rotation.set(0, 0, 0); showMessage('Welcome home! A new satellite has been loaded into the bay', 3); }
    } else if (S.satFree) { const F = S.satFree; F.v.y -= 1.62 * dt; S.sat.position.addScaledVector(F.v, dt); S.sat.rotation.x += F.spin * dt; const gy = heightAt(S.sat.position.x, S.sat.position.z) + 1.6; if (S.sat.position.y < gy) { S.sat.position.y = gy; F.v.set(0, 0, 0); F.spin = 0; } }
    if (!pl.alive && (S.satHeld || S.satFree || S.open || S.armMode)) shuttleReset(pl);
  }
  shuttlePanel(mine);
}
function shuttleCanGrab(S) {
  if (S.satHeld) return false;
  const h = new THREE.Vector3(); S.arm.hand.getWorldPosition(h); const p = new THREE.Vector3(0.6, 1.75, 0.8); S.sat.localToWorld(p);
  return h.distanceTo(p) < 1.6;
}
function shuttleReset(pl) {   // after a crash the new shuttle comes back with its doors shut, the arm stowed and a satellite in the bay
  const S = pl.model.shuttle; S.want = S.open = 0; S.armMode = false; S.satHeld = false; S.satFree = null; Object.assign(S.arm, { yaw: 0, pitch: 0, elbow: 0 });
  S.body.add(S.sat); S.sat.position.set(0, 1.95, 2.5); S.sat.rotation.set(0, 0, 0);
}
// the camera in arm mode: looking back into the bay from the cabin's rear windows (also used while the doors move)
const _shC = new THREE.Vector3(), _shL = new THREE.Vector3();
function shuttleCamera(pl, dt) {
  const S = pl.model && pl.model.shuttle; if (!S) return false;
  if (pl.orbit && !(S.armMode || S.open > 0.02) && typeof orbitCamera === 'function') { orbitCamera(pl, dt); return true; }
  if (!(S.armMode || S.open > 0.02)) return false;
  if (pl.orbit && ORB.root) ORB.root.updateMatrixWorld(true);
  if (typeof _cockpit !== 'undefined' && _cockpit) _cockpit.visible = false;
  if (!pl.model.prop.visible) planeBodyVisible(pl, true);
  pl.model.g.position.copy(pl.pos); pl.model.g.quaternion.copy(pl.quat); pl.model.g.updateMatrixWorld(true);
  _shC.set(0.6, SH_LIFT + 5.6, -12.5).applyMatrix4(pl.model.g.matrixWorld); _shL.set(-0.6, SH_LIFT + 0.4, 5.0).applyMatrix4(pl.model.g.matrixWorld);
  if (!S._cam || simTime - (S._camT || 0) > 0.5) S._cam = _shC.clone(); else S._cam.lerp(_shC, 1 - Math.exp(-dt * 10)); S._camT = simTime;   // (glides along, but starts right there)
  camera.position.copy(S._cam); camera.up.set(0, 1, 0); camera.lookAt(_shL);
  const fov = SET.fov || 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (typeof updateNoseMarker === 'function') updateNoseMarker(null);
  return true;
}
// the controls panel on the screen while you fly a shuttle: keys to press, and buttons to tap or click
let _shPanel = null;
function shuttlePanel(pl) {
  if (!pl) { if (_shPanel) _shPanel.style.display = 'none'; return; }
  if (!_shPanel) {
    const d = document.createElement('div'); d.id = 'shPanel'; d.className = 'hud';
    d.style.cssText = 'position:fixed;left:14px;top:50%;transform:translateY(-50%);width:236px;background:rgba(12,18,28,.78);color:#eef2f6;border:1px solid rgba(160,190,220,.35);border-radius:12px;padding:10px 12px;font:500 13px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;z-index:6;pointer-events:auto;user-select:none';
    document.body.appendChild(d); _shPanel = d;
    d.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const k = b.dataset.k, v = player.vehicle;
      if (!v || !v.model.shuttle) return;
      if (k === 'bay') shuttleSetArmMode(v, !v.model.shuttle.armMode); else if (k === 'grab') shuttleGrab(v); else if (k === 'home') { if (v.orbit) orbitExit(v); } else { keys[k] = true; b._k = k; } });
    const up = e => { const b = e.target.closest && e.target.closest('[data-k]'); for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE']) if (b && b.dataset.k === k) keys[k] = false; };
    d.addEventListener('pointerup', up); d.addEventListener('pointerleave', () => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE']) keys[k] = false; });
  }
  const S = pl.model.shuttle, st = S.armMode ? (S.open > 0.95 ? 'OPEN: arm ready' : 'opening...') : S.open > 0.02 ? 'closing...' : 'closed';
  const key = (k, t) => `<span style="display:inline-block;min-width:22px;padding:1px 5px;margin-right:6px;border-radius:5px;background:#e8edf2;color:#122;font-weight:700;text-align:center">${k}</span>${t}`;
  const btn = (k, t, w) => `<div data-k="${k}" style="display:inline-block;width:${w || 48}%;box-sizing:border-box;margin:2px 1%;padding:6px 2px;border-radius:7px;background:rgba(120,170,230,.25);border:1px solid rgba(160,200,240,.4);text-align:center;cursor:pointer;font-weight:600">${t}</div>`;
  const mis = typeof SATS === 'undefined' ? '' : SATS[pl.team] ? '<div style="color:#9fe6a8;margin-bottom:4px">Satellite in orbit: mission done</div>' : pl.orbit ? '<div style="color:#ffd27a;margin-bottom:4px">MISSION: let the satellite go up here</div>' : '<div style="color:#ffd27a;margin-bottom:4px">Mission: climb past 400 m to reach orbit</div>';
  const html = `<div style="font-weight:700;font-size:14px;margin-bottom:4px">Space shuttle${pl.orbit ? ' (in orbit)' : ''}</div>${mis}<div style="margin-bottom:6px;color:${S.armMode ? '#9fe6a8' : '#c8d4e0'}">Payload bay: ${st}</div>` +
    (S.armMode ? `${key('W S', 'raise / lower the arm')}<br>${key('A D', 'swing it left / right')}<br>${key('Q E', 'bend the elbow')}<br>${key('G', 'grab / let go (or click)')}<br>${key('P', 'close the bay and fly')}<div style="margin-top:3px;color:#c8d4e0">${S.satHeld ? 'Holding the satellite' : shuttleCanGrab(S) ? 'The hand is on the pin: grab it!' : 'The wrist light turns green over the pin'}</div>`
      : pl.orbit ? `${key('W S A D', 'turn the shuttle')}<br>${key('P', 'open the bay: arm mode')}<br>${key('R', 'fly home')}` : `${key('Shift C', 'power up / down')}<br>${key('W S', 'nose down / up')}<br>${key('A D', 'turn')}<br>${key('P', 'open the bay: arm mode')}<br>${key('V', 'change the view')}`) +
    `<div style="margin-top:8px">${pl.orbit ? btn('home', 'Fly home (R)', 98) : ''}${btn('bay', S.armMode ? 'Close bay' : 'Open bay', 98)}${S.armMode ? btn('KeyW', 'Arm up') + btn('KeyS', 'Arm down') + btn('KeyA', 'Swing left') + btn('KeyD', 'Swing right') + btn('KeyQ', 'Elbow in') + btn('KeyE', 'Elbow out') + btn('grab', S.satHeld ? 'Let go' : 'Grab', 98) : ''}</div>`;
  if (_shPanel._h !== html) { _shPanel.innerHTML = html; _shPanel._h = html; }
  _shPanel.style.display = 'block';
}
addEventListener('keydown', e => {
  if (!MOON || !playing || e.repeat || typeof planes === 'undefined') return;
  const pl = planes.find(p => p.pilot === player && p.model.shuttle); if (!pl) return;
  const S = pl.model.shuttle;
  if (e.code === 'KeyP') { shuttleSetArmMode(pl, !S.armMode); e.stopImmediatePropagation(); }
  else if (pl.orbit && e.code === 'KeyR') { e.stopImmediatePropagation(); orbitExit(pl); }
  else if (pl.orbit && e.code === 'KeyF') { e.stopImmediatePropagation(); showMessage('You can\'t get out in space! Press R to fly home', 2); }
  else if (S.armMode && (e.code === 'KeyG' || e.code === 'Space')) { e.stopImmediatePropagation(); shuttleGrab(pl); }
}, true);
