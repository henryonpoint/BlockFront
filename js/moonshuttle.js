// ===================== moonshuttle.js : the Shuttle Landing Facility and the space shuttles (the Moon) =====================
// A long runway with its markings, edge lights, a control tower and a hangar. On it, a space shuttle for each team
// (an original take on the classic orbiter shape: white with a black belly and nose, delta wings, a tall tail, three
// main engines). Walk up to one and press E to fly it: Shift / C throttle, W / S nose down / up, A / D turn (the mouse
// steers too). Roll down the runway, pull up past takeoff speed, and land back on the strip (anywhere else only at a
// crawl). While you are at the controls:
//   P        opens or closes the payload bay doors
//   I / K    raise / lower the robot arm      J / L  swing it left / right
//   U / O    bend / straighten the elbow      G      grab or let go of the satellite with the arm's hand
// The doors, the arm and the satellite are only seen on your own screen when playing online.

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
const SH_WHITE = 0xeef0f2, SH_BLACK = 0x1a1b1e, SH_GREY = 0xb8bcc2, SH_TILE = 0x2a2b2f;
function shuttleModel(team) {
  const g = new THREE.Group(), P = new Part(), RX = Math.PI / 2;
  // the fuselage: forward is -z. Belly at y -1.4 + (wheels below), payload bay sills at y 1.6, the bay from z -8 to +9.
  P.box(5.4, 3.0, 26, SH_WHITE, 0, 0.1, 0.5);                                 // the main body
  P.box(5.3, 0.5, 26.4, SH_BLACK, 0, -1.55, 0.5);                             // the black heat-tile belly
  for (const sd of [-1, 1]) P.box(0.4, 0.5, 18, SH_WHITE, sd * 2.5, 1.85, 0.5);   // the bay sills
  P.box(5.0, 0.3, 18, 0xd8dce2, 0, 0.6, 0.5);                                 // the bay floor (seen when the doors open)
  for (const sd of [-1, 1]) P.box(0.12, 1.4, 17.6, 0xdde2e8, sd * 2.3, 1.2, 0.5);   // the bay walls
  P.box(5.0, 2.2, 0.3, 0xdde2e8, 0, 1.3, -8.4); P.box(5.0, 2.2, 0.3, 0xdde2e8, 0, 1.3, 9.4);   // bay bulkheads
  // the crew cabin and nose
  P.cyl(2.7, 2.7, 4, SH_WHITE, 0, 0.6, -10.5, RX, 0, 0, 1, 20);
  P.add(new THREE.SphereGeometry(2.7, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), SH_WHITE, 0, 0.6, -12.5, -RX, 0, 0, 1, 1.9, 1);   // the rounded nose
  P.add(new THREE.SphereGeometry(0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), SH_BLACK, 0, 0.35, -17.4, -RX, 0, 0, 1, 1.1, 1);   // its black tip
  P.box(5.2, 1.2, 6.5, SH_BLACK, 0, -1.2, -13.0);                              // the black underside forward
  for (let i = -2; i <= 2; i++) P.box(0.75, 0.55, 0.12, 0x0c0d10, i * 0.85, 2.25, -13.7 + Math.abs(i) * 0.25, -0.75, i * 0.18, 0);   // cockpit windows
  P.box(3.6, 0.9, 1.8, SH_WHITE, 0, 2.15, -10.6);                              // the cabin roof hump
  // the delta wings (each a flat double delta, with a black leading edge and elevons)
  const wingShape = sd => { const w = new THREE.Shape(), pts = [[0, -7.5], [1.2, -3], [8.5, 7.5], [8.6, 10.6], [0, 11.2]]; w.moveTo(0, -7.5); for (const [x, y] of pts.slice(1)) w.lineTo(sd * x, y); w.lineTo(0, -7.5); return w; };   // (mirrored by its outline, so both wings face the right way)
  for (const sd of [-1, 1]) {
    const wg = new THREE.ExtrudeGeometry(wingShape(sd), { depth: 0.55, bevelEnabled: false }); wg.rotateX(RX);
    P.add(wg, SH_WHITE, sd * 2.6, -0.9, 0); const wb = new THREE.ExtrudeGeometry(wingShape(sd), { depth: 0.14, bevelEnabled: false }); wb.rotateX(RX); wb.scale(1.04, 1, 1.0); P.add(wb, SH_BLACK, sd * 2.6, -1.43, 0);
    P.box(7.6, 0.32, 1.6, SH_GREY, sd * (2.6 + 4.6), -1.15, 10.4);                  // the elevons
    P.box(2.2, 0.16, 1.2, TEAM_COLOR[team], sd * (2.6 + 5.6), -0.32, 6.0);          // team mark on each wing
  }
  // the tail fin and its rudder, and the OMS pods
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(5.2, 0); fin.lineTo(6.6, 9.2); fin.lineTo(4.2, 9.2); fin.lineTo(0, 0);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.5, bevelEnabled: false }); fg.rotateY(-RX); P.add(fg, SH_WHITE, 0.25, 1.6, 8.6);
  P.box(0.55, 6.5, 1.0, SH_GREY, 0, 6.2, 14.9, -0.13, 0, 0);
  P.box(0.56, 1.4, 2.8, TEAM_COLOR[team], 0, 5.0, 12.1, -0.13, 0, 0);   // a team stripe on the tail
  for (const sd of [-1, 1]) { P.cyl(1.0, 1.15, 5.5, SH_WHITE, sd * 1.75, 1.75, 12.2, RX, 0, 0, 1, 14); P.cyl(0.42, 0.55, 0.7, SH_BLACK, sd * 1.75, 1.75, 15.2, RX, 0, 0, 1, 12); }
  P.box(5.4, 0.45, 2.2, SH_GREY, 0, -1.25, 14.6);   // the body flap
  // the three main engines
  for (const [x, yy] of [[0, 1.1], [-1.35, -0.6], [1.35, -0.6]]) { P.cyl(0.55, 1.05, 2.4, 0x2a2c30, x, yy, 15.2, RX, 0, 0, 1, 16); P.cyl(0.62, 0.62, 0.3, 0x50545a, x, yy, 14.1, RX, 0, 0, 1, 16); }
  P.box(5.4, 3.4, 1.0, SH_WHITE, 0, 0.1, 13.9);
  // landing gear: two main legs and a nose leg, with fat tyres
  for (const [x, z, n] of [[-2.0, 4.0, 2], [2.0, 4.0, 2], [0, -11.5, 2]]) { P.cyl(0.18, 0.18, 1.2, SH_GREY, x, -2.0, z); for (let k = 0; k < n; k++) P.cyl(0.62, 0.62, 0.42, 0x111111, x + (k - 0.5) * 0.48, -2.0, z, 0, 0, RX, 1, 14); }
  const body = new THREE.Mesh(P.build(), VEH_MAT); body.castShadow = true; g.add(body);
  // ---- the payload bay doors: each a white curved shell hinged at its sill; they swing open to lie flat out to the sides
  const doors = [];
  for (const sd of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sd * 2.6, 1.95, 0.5); g.add(pivot);
    const dg = new THREE.CylinderGeometry(2.6, 2.6, 18, 16, 1, true, sd > 0 ? 0 : -Math.PI / 2, Math.PI / 2);   // a quarter shell
    dg.rotateX(RX); dg.rotateZ(sd > 0 ? Math.PI / 2 : -Math.PI / 2); dg.translate(-sd * 2.6, 0, 0);
    // (the outside is white; the inside has the pale blue radiator panels)
    const out = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: SH_WHITE, side: THREE.FrontSide, emissive: 0x3a3e44 }));
    const inn = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: 0xbfd8f0, side: THREE.BackSide, emissive: 0x2a3644 }));
    pivot.add(out, inn); doors.push({ pivot, sd });
  }
  // ---- the robot arm, on the left sill near the front: shoulder (swing and lift), two long booms, elbow, wrist, hand
  const arm = { base: new THREE.Group(), yaw: 0, pitch: 0, elbow: 0, wrist: 0 };
  arm.base.position.set(-2.35, 2.15, -7.4); g.add(arm.base);
  const A = (geo, col, parent, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, emissive: 0x30343a })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };
  A(new THREE.CylinderGeometry(0.32, 0.38, 0.5, 12), 0xd8dce2, arm.base, 0, 0, 0);
  arm.sh = new THREE.Group(); arm.sh.position.set(0, 0.3, 0); arm.base.add(arm.sh);   // shoulder: yaw about y
  arm.lift = new THREE.Group(); arm.sh.add(arm.lift);                                   // shoulder: pitch about x
  A(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12), 0x50545a, arm.lift, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.19, 0.19, 6.4, 12), 0xf4f4f2, arm.lift, 0, 0, 3.2, RX); A(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 12), 0x3a3c40, arm.lift, 0, 0, 1.1, RX);
  arm.el = new THREE.Group(); arm.el.position.set(0, 0, 6.4); arm.lift.add(arm.el);   // elbow: pitch about x
  A(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 12), 0x50545a, arm.el, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.17, 0.17, 7.0, 12), 0xf4f4f2, arm.el, 0, 0, 3.5, RX);
  arm.wr = new THREE.Group(); arm.wr.position.set(0, 0, 7.0); arm.el.add(arm.wr);   // wrist: pitch about x
  A(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12), 0x50545a, arm.wr, 0, 0, 0, 0, 0, RX);
  A(new THREE.CylinderGeometry(0.24, 0.24, 1.0, 12), 0xd8dce2, arm.wr, 0, 0, 0.7, RX); A(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12), 0x3a3c40, arm.wr, 0, 0, 1.2, RX);
  arm.hand = new THREE.Object3D(); arm.hand.position.set(0, 0, 1.35); arm.wr.add(arm.hand);
  arm.light = A(new THREE.SphereGeometry(0.09, 8, 6), 0x5aff8a, arm.wr, 0, 0.26, 0.8); arm.light.material = new THREE.MeshBasicMaterial({ color: 0x5aff8a });
  // stowed along the sill, pointing aft (+z): the boom already points +z when every joint is zero
  // ---- the satellite in the bay: a gold-foil drum with folded solar wings and a dish, and a grapple fixture on top
  const sat = new THREE.Group(), SP = new Part();
  SP.cyl(1.4, 1.4, 3.0, 0xd8a838, 0, 0, 0, RX, 0, 0, 1, 14); SP.cyl(1.42, 1.42, 0.2, 0xe8e8e8, 0, 0, -1.5, RX, 0, 0, 1, 14); SP.cyl(1.42, 1.42, 0.2, 0xe8e8e8, 0, 0, 1.5, RX, 0, 0, 1, 14);
  for (const sd of [-1, 1]) { SP.box(0.1, 1.2, 2.6, 0x1c2a6a, sd * 1.55, 0, 0); for (let k = -1; k <= 1; k++) SP.box(0.11, 1.1, 0.04, 0xc0c4ca, sd * 1.56, 0, k * 0.85); }
  SP.cyl(0.05, 0.05, 1.0, 0xc0c4ca, 0, 1.6, 0); SP.add(new THREE.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.5), 0xe8e8e8, 0, 2.0, 0, Math.PI, 0, 0);
  SP.cyl(0.18, 0.18, 0.3, 0x3a3c40, 0.6, 1.5, 0.8); SP.box(0.06, 0.4, 0.06, 0xffffff, 0.6, 1.75, 0.8);   // the grapple pin
  const sm = new THREE.Mesh(SP.build(), VEH_MAT); sat.add(sm); sat.position.set(0, 2.0, 2.5); g.add(sat);
  // ---- the engine flames (shown while the throttle is up)
  const flames = new THREE.Group(); g.add(flames);
  for (const [x, yy] of [[0, 1.1], [-1.35, -0.6], [1.35, -0.6]]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.8, 6, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.geometry.rotateX(RX); f.geometry.translate(0, 0, 3); f.position.set(x, yy, 16.4); flames.add(f);
  }
  flames.visible = false;
  g.traverse(o => { if (o.isMesh) o.userData.isVehiclePart = true; });
  scene.add(g);
  // what the plane code expects of a model
  const prop = new THREE.Object3D(), bomb = new THREE.Object3D(); g.add(prop, bomb);
  g.userData.ab = flames;
  return { g, prop, bomb, wings: null, gear: null, shuttle: { doors, open: 0, want: 0, arm, sat, satHeld: false, satFree: null, flames } };
}
if (typeof PLANE_KINDS !== 'undefined' && MOON) PLANE_KINDS.shuttle = { name: 'Space shuttle', spd: 1, hp: 1600, bombs: 0, regen: 999, model: team => shuttleModel(team), big: true };

// ---------- flying it ----------
const _shE = new THREE.Euler(), _shF = new THREE.Vector3();
function shuttleFly(pl, dt) {
  const up = keys.ShiftLeft || keys.ShiftRight || keys.ArrowUp, down = keys.KeyC || keys.ArrowDown;
  const pitchIn = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), turnIn = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  pl.throttle = clamp(pl.throttle + ((up ? 1 : 0) - (down ? 1 : 0)) * dt * 0.5, 0, 1);
  pl.ab = pl.throttle > 0.05;
  const gh = planeGroundH(pl.pos.x, pl.pos.z) + 1.6, strip = slfOn(pl.pos.x, pl.pos.z);
  if (pl.onGround) {   // rolling on the wheels: Shift for power, A/D steer, C brakes; pull up (S, or the mouse) past 38 m/s to lift off
    if (pl.groundYaw === undefined) { _shE.setFromQuaternion(pl.quat, 'YXZ'); pl.groundYaw = _shE.y; }
    pl.speed += clamp(pl.throttle * 75 - pl.speed, -9 * dt, 9 * dt);
    if (down && pl.throttle < 0.02) pl.speed = Math.max(0, pl.speed - 18 * dt);
    pl.groundYaw -= turnIn * 0.5 * dt * clamp(pl.speed / 8, 0.3, 1); pl.aimYaw = pl.groundYaw;
    const pull = pitchIn > 0 || (mouseFly() && (pl.aimPitch || 0) > 0.1), rot = pl.speed > 30 && pull ? 0.12 : 0;
    pl.quat.setFromEuler(new THREE.Euler(rot, pl.groundYaw, 0, 'YXZ'));
    _shF.set(-Math.sin(pl.groundYaw), 0, -Math.cos(pl.groundYaw)); pl.pos.addScaledVector(_shF, pl.speed * dt); pl.pos.y = planeGroundH(pl.pos.x, pl.pos.z) + 1.6;
    if (pl.speed > 38 && pull) { pl.onGround = false; pl.aimPitch = 0.22; pl.bank = 0; pl.pos.y += 0.6; showMessage('Liftoff!', 1.5); }
    if (shuttleHits(pl, 14)) return false;
    return true;
  }
  if (pl.aimYaw === undefined) { _shE.setFromQuaternion(pl.quat, 'YXZ'); pl.aimYaw = _shE.y; pl.aimPitch = _shE.x; }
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

// ---------- the payload bay, the arm and the satellite ----------
function updateShuttles(dt) {
  if (typeof planes === 'undefined') return;
  for (const pl of planes) {
    const S = pl.model && pl.model.shuttle; if (!S) continue;
    S.flames.visible = !!(pl.alive && (!pl.onGround || (pl.pilot && pl.throttle > 0.05)));
    if (S.flames.visible) for (const f of S.flames.children) f.scale.z = (0.4 + pl.throttle * 0.8) * (0.85 + Math.random() * 0.3);
    S.open += clamp(S.want - S.open, -dt * 0.35, dt * 0.35);   // the doors take about three seconds
    for (const d of S.doors) d.pivot.rotation.z = d.sd * S.open * 2.9;
    if (pl.pilot === player && S.open > 0.95) {   // driving the arm
      const a = S.arm, sp = 0.6 * dt;
      a.yaw = clamp(a.yaw + ((keys.KeyJ ? 1 : 0) - (keys.KeyL ? 1 : 0)) * sp, -2.6, 0.9);
      a.pitch = clamp(a.pitch + ((keys.KeyI ? 1 : 0) - (keys.KeyK ? 1 : 0)) * sp, 0, 1.5);
      a.elbow = clamp(a.elbow + ((keys.KeyU ? 1 : 0) - (keys.KeyO ? 1 : 0)) * sp, -2.6, 0);
    }
    const a = S.arm; a.sh.rotation.y = a.yaw; a.lift.rotation.x = -a.pitch; a.el.rotation.x = -a.elbow; a.wr.rotation.x = clamp(-(a.pitch + a.elbow) * 0.5, -1.2, 1.2);
    a.light.material.color.setHex(S.satHeld ? 0xffc040 : shuttleCanGrab(S) ? 0x5aff8a : 0x3a6a4a);
    // a let-go satellite drifts away slowly and settles (very gently: this is the Moon)
    if (S.satFree) { const F = S.satFree; F.v.y -= 1.62 * dt; S.sat.position.addScaledVector(F.v, dt); S.sat.rotation.x += F.spin * dt; const gy = heightAt(S.sat.position.x, S.sat.position.z) + 1.6; if (S.sat.position.y < gy) { S.sat.position.y = gy; F.v.set(0, 0, 0); F.spin = 0; } }
    if (!pl.alive && (S.satHeld || S.satFree || S.open)) shuttleReset(pl);
  }
}
function shuttleCanGrab(S) {
  if (S.satHeld) return false;
  const h = new THREE.Vector3(); S.arm.hand.getWorldPosition(h); const p = new THREE.Vector3(0.6, 1.75, 0.8); S.sat.localToWorld(p);
  return h.distanceTo(p) < 1.6;
}
function shuttleReset(pl) {   // after a crash the new shuttle comes back with its doors shut, the arm stowed and a satellite in the bay
  const S = pl.model.shuttle; S.want = S.open = 0; S.satHeld = false; S.satFree = null; Object.assign(S.arm, { yaw: 0, pitch: 0, elbow: 0 });
  pl.model.g.add(S.sat); S.sat.position.set(0, 2.0, 2.5); S.sat.rotation.set(0, 0, 0);
}
addEventListener('keydown', e => {
  if (!MOON || !playing || e.repeat || typeof planes === 'undefined') return;
  const pl = planes.find(p => p.pilot === player && p.model.shuttle); if (!pl) return;
  const S = pl.model.shuttle;
  if (e.code === 'KeyP') { S.want = S.want > 0.5 ? 0 : 1; showMessage(S.want ? 'Opening the payload bay doors. Then: I/K raise and lower the arm, J/L swing it, U/O the elbow, G grabs the satellite' : 'Closing the payload bay doors', 4); e.stopImmediatePropagation(); }
  else if (e.code === 'KeyG') {
    e.stopImmediatePropagation();
    if (S.open < 0.95) { showMessage('Open the payload bay first (P)', 1.5); return; }
    if (S.satHeld) {   // let go: it floats off with the shuttle's own speed and a gentle push
      const wp = new THREE.Vector3(), wq = new THREE.Quaternion(); S.sat.getWorldPosition(wp); S.sat.getWorldQuaternion(wq); scene.add(S.sat); S.sat.position.copy(wp); S.sat.quaternion.copy(wq);
      const v = planeFwd(pl).multiplyScalar(pl.onGround ? 0 : pl.speed * 0.9); v.y += 0.6; S.satFree = { v, spin: 0.15 }; S.satHeld = false; showMessage('Satellite released', 1.5);
    } else if (shuttleCanGrab(S)) {   // grab it: it rides on the arm's hand
      S.satFree = null; S.arm.hand.attach(S.sat); S.satHeld = true;   // (attach keeps it exactly where it is, now riding on the hand) showMessage('Got it! Move the arm to lift it out', 2);
    } else showMessage('Move the arm\'s hand onto the satellite\'s grapple pin first (the light turns green)', 2.5);
  }
}, true);
