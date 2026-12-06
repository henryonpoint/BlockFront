// ===================== moonorbit.js : the orbit mission and the laser satellite (the Moon) =====================
// Fly the space shuttle up and up: past 400 m it leaves the Moon behind and reaches orbit (the deep space scene from
// moonlaunch.js, with the Moon curving away below and the Earth beyond). The mission: open the payload bay (P), grab
// the satellite with the robot arm, lift it clear and let it go. Its solar wings unfold and it stays up there: your
// team now has a laser satellite. Press R to fly home: re-entry drops you high over the battlefield, gliding towards
// the landing strip, and a new satellite is loaded once the shuttle stands still on the ground.
// At each team's base there is a Satellite Control console: press E there to look down from the satellite, move the
// target with the mouse (or W/A/S/D) and click to fire a mega green space laser onto it. E leaves.
// (Everything here happens on your own screen when playing online.)
const ORB = { on: false, pl: null, root: null, saidClimb: false };
const SATS = { blue: null, red: null };          // a team's satellite, once it is in orbit
const ORB_ALT = 400;                             // the height (above the Moon's zero) where space begins
const SATV = { on: false, x: 0, z: 0, cool: 0, team: null, ring: null, hud: null, beams: [] };
const SATC = {};                                 // where each team's console stands
let _orbPrompt = null;

// ---------- into orbit and back ----------
function orbitEnter(pl) {
  spaceScene(); const sc = SPACEF.scene;
  if (!ORB.root) { ORB.root = new THREE.Group(); sc.add(ORB.root); }
  ORB.on = true; ORB.pl = pl; pl.orbit = true; pl.onGround = false; pl.throttle = 0; pl.speed = 0; pl.bank = 0;
  _shE.setFromQuaternion(pl.quat, 'YXZ'); pl.orbYaw = _shE.y; pl.orbPitch = 0;
  pl.pos.set(0, 3000, 0); ORB.root.position.set(0, -3000, 0); ORB.root.add(pl.model.g);   // (the shuttle now lives in the space scene)
  SPACEF.astro.g.visible = false; SPACEF.pod.visible = false;
  SPACEF.moon.position.set(0, -1250, 300); SPACEF.moon.scale.setScalar(2.6); SPACEF.earth.position.set(-700, 260, -1100);
  const O = lOverlay(); O.style.transition = 'opacity 2s ease-out'; O.style.background = 'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(230,245,255,1) 100%)'; O.style.opacity = '1'; setTimeout(() => { O.style.opacity = '0'; }, 40);
  setTimeout(() => { O.style.transition = ''; O.style.background = 'radial-gradient(circle at 50% 50%, rgba(220,245,255,0.0) 0%, rgba(120,190,255,0.25) 55%, rgba(10,20,60,0.85) 100%)'; }, 2200);
  const S = pl.model.shuttle;
  showMessage(SATS[pl.team] ? 'Back in orbit! Your satellite is already up here. Press R to fly home' : S.satHeld || !S.satFree ? 'You made it to orbit! MISSION: put the satellite in orbit. Press P to open the bay, grab it with the arm (G), lift it out and let go' : 'In orbit. Press R to fly home', 7);
}
function orbitExit(pl) {
  const S = pl.model.shuttle;
  if (S.armMode) { S.armMode = false; } S.want = 0; S.open = 0; for (const d of S.doors) d.pivot.rotation.z = 0;
  if (S.satHeld) { S.body.add(S.sat); S.sat.position.set(0, 1.95, 2.5); S.sat.rotation.set(0, 0, 0); S.satHeld = false; }   // (not let go: it goes back in the bay)
  scene.add(pl.model.g); ORB.on = false; ORB.pl = null; pl.orbit = false;
  // re-entry: high over the north end of the landing strip, gliding south towards it
  const L = MOON_SLF, x = L.x, z = Math.min(L.z + L.L / 2 + 520, HALF - 120);
  pl.pos.set(x, Math.max(heightAt(x, z), L.h || 0) + 300, z); pl.quat.setFromEuler(new THREE.Euler(-0.12, 0, 0, 'YXZ'));
  pl.speed = 95; pl.throttle = 0.35; pl.aimYaw = 0; pl.aimPitch = -0.12; pl.bank = 0; pl.onGround = false; pl.groundYaw = 0;
  pl.model.g.position.copy(pl.pos); pl.model.g.quaternion.copy(pl.quat);
  camShake = Math.max(camShake, 0.1);
  showMessage('Re-entry! The landing strip is straight ahead. Glide down, level out and land on it', 6);
}
function orbitFly(pl, dt) {   // in orbit: the shuttle floats; A/D and W/S turn it slowly (not in arm mode); the Moon turns below
  const S = pl.model.shuttle;
  if (!S.armMode) { pl.orbYaw -= ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * 0.3 * dt; pl.orbPitch = clamp(pl.orbPitch + ((keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)) * 0.3 * dt, -0.6, 0.6); }
  pl.quat.setFromEuler(new THREE.Euler(pl.orbPitch, pl.orbYaw, 0, 'YXZ'));
  pl.pos.set(0, 3000, 0); pl.speed = 0; pl.throttle = 0; pl.ab = false;
  SPACEF.moon.rotation.x += dt * 0.012; SPACEF.earth.rotation.y += dt * 0.01;
  for (const k of SPACEF.rocks) { k.rotation.x += k.userData.spin.x * dt; k.rotation.y += k.userData.spin.y * dt; }
  return true;
}
function orbitCamera(pl, dt) {   // behind and above the shuttle, in the space scene (arm mode has its own bay camera)
  ORB.root.updateMatrixWorld(true);
  const off = new THREE.Vector3(0, 13, 46).applyAxisAngle(new THREE.Vector3(1, 0, 0), camOrbit.pitch).applyAxisAngle(UPV, camOrbit.yaw).applyQuaternion(pl.quat);
  const at = pl.model.g.getWorldPosition(new THREE.Vector3());
  camera.position.copy(at).add(off); camera.up.set(0, 1, 0); camera.lookAt(at.clone().add(new THREE.Vector3(0, 3, 0)));
  const fov = SET.fov || 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (typeof updateNoseMarker === 'function') updateNoseMarker(null);
  if (_cockpit) _cockpit.visible = false; if (!pl.model.prop.visible) planeBodyVisible(pl, true);
}
// the satellite let go in orbit: once it is clear of the bay it counts, and its solar wings unfold
function orbitDeploy(pl) {
  const S = pl.model.shuttle, team = pl.team;
  if (SATS[team]) return;
  SATS[team] = { t: simTime };
  const wings = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ color: 0x1c3a8a, emissive: 0x0a1a40, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.4), wm); w.position.set(sd * 5.1, 0, 0); w.rotation.x = Math.PI / 2; wings.add(w); const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0xc0c4ca })); arm.position.set(sd * 1.5, 0, 0); wings.add(arm); }
  wings.scale.set(0.05, 1, 1); S.sat.add(wings); S.satWings = wings;
  if (typeof addMoney === 'function') addMoney(500, 'satellite in orbit');
  showMessage('SATELLITE IN ORBIT! Mission complete. Your team has a laser satellite now: use the Satellite Control console at your base to fire it. Press R to fly home', 8);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 660, 660, 0.15, 0.12); tn('sine', 880, 880, 0.15, 0.12, 0.16); tn('sine', 1320, 1320, 0.3, 0.12, 0.32); }
  satSkyMark(team);
}
// a little light crossing the Moon's sky: your satellite, way up there
const _satMarks = {};
function satSkyMark(team) {
  if (_satMarks[team]) return;
  const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({ color: team === 'blue' ? 0x9fd0ff : 0xffb0a0, fog: false }));
  m.userData.kept = true; m.userData.noFogCull = true; scene.add(m); _satMarks[team] = m;
}

// ---------- the Satellite Control consoles ----------
function buildSatConsoles() {
  for (const t of TEAMS) {
    const B = BASES[t]; if (!B) continue; const s = teamSide(t), x = B.x + 6, z = B.z + s * 12;
    SATC[t] = { x, z };
    moonSite(K => {
      const y = heightAt(x, z);
      K.box(x, y, z, 2.6, 1.1, 1.2, 0x2a2e34);                                                        // the console desk
      K.P.box(2.4, 1.0, 0.1, 0x10202c, x, y + 1.6, z + s * 0.45, s * 0.35, 0, 0);                       // its screen
      MGLOW.box(2.2, 0.8, 0.02, 0x3aff7a, x, y + 1.6, z + s * 0.39, s * 0.35, 0, 0);
      MGLOW.box(2.4, 0.06, 0.06, 0x3aff7a, x, y + 1.12, z - s * 0.6);
      // the dish: a white bowl on a mast, tipped up at the sky
      K.P.cyl(0.18, 0.25, 5, 0xc8ccd2, x + 3.2, y + 2.5, z + s * 0.8); K.circ(x + 3.2, z + s * 0.8, 0.35, y + 5);
      K.P.add(new THREE.SphereGeometry(1.8, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), 0xeef1f4, x + 3.2, y + 5.6, z + s * 0.8, Math.PI + 0.6, 0, 0, 1, 0.5, 1);
      K.P.cyl(0.05, 0.05, 1.4, 0x8a8f96, x + 3.2, y + 6.1, z + s * 0.8 - s * 0.3, 0.5 * s);
      MGLOW.box(0.25, 0.25, 0.25, 0x3aff7a, x + 3.2, y + 6.8, z + s * 0.4);
    });
    // its sign
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#0c1a14'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#3aff7a'; g.lineWidth = 5; g.strokeRect(5, 5, 502, 86);
    g.font = '600 44px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#9dffc4'; g.fillText('SATELLITE CONTROL', 256, 50);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
    sg.position.set(x, heightAt(x, z) + 2.5, z + s * 0.7); sg.rotation.y = s > 0 ? 0 : Math.PI; scene.add(sg);
  }
  // while you look through the satellite your own gun stays quiet
  const _fw = fireWeapon; fireWeapon = function () { if (SATV.on) return; return _fw.apply(this, arguments); };
  addEventListener('keydown', satKey, true);
}
function satNearConsole() {
  if (!player.alive || player.vehicle || player.gv || player.turret || SATV.on || SPACEF.on) return null;
  const C = SATC[player.team]; if (!C) return null;
  return Math.hypot(player.pos.x - C.x, player.pos.z - C.z) < 3.4 && Math.abs(player.pos.y - heightAt(C.x, C.z)) < 2.5 ? C : null;
}
function satKey(e) {
  if (!MOON || e.repeat || !playing) return;
  if (SATV.on && (e.code === 'KeyE' || e.code === 'Escape')) { e.stopImmediatePropagation(); satLeave(); return; }
  if (e.code !== 'KeyE') return;
  const C = satNearConsole(); if (!C) return;
  e.stopImmediatePropagation();
  if (!SATS[player.team]) { showMessage('No satellite in orbit yet. Fly the space shuttle up into orbit and let the satellite go with the arm first', 4); return; }
  satEnter();
}
function satEnter() {
  const e = BASES[TEAMS.find(t => t !== player.team)] || { x: 0, z: 0 };
  SATV.on = true; SATV.team = player.team; SATV.x = e.x * 0.5; SATV.z = e.z * 0.5; SATV.cool = 0; SATV.click = true;
  if (!SATV.ring) {
    SATV.ring = new THREE.Group(); const gm = new THREE.MeshBasicMaterial({ color: 0x3aff7a, transparent: true, opacity: 0.85, depthTest: false, fog: false });
    for (const r of [7, 14]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r, 48), gm); m.rotation.x = -Math.PI / 2; SATV.ring.add(m); }
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 6), gm); m.rotation.x = -Math.PI / 2; m.rotation.z = k * Math.PI / 2; m.position.set(Math.sin(k * Math.PI / 2) * 10, 0, Math.cos(k * Math.PI / 2) * 10); SATV.ring.add(m); }
    SATV.ring.renderOrder = 20; SATV.ring.userData.kept = true; scene.add(SATV.ring);
  }
  SATV.ring.visible = true;
  if (!SATV.hud) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;background:radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,20,8,.55) 100%), repeating-linear-gradient(0deg, rgba(60,255,120,.05) 0 2px, rgba(0,0,0,0) 2px 4px);font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#9dffc4'; d.innerHTML = '<div id="satTxt" style="position:absolute;left:50%;top:7%;transform:translateX(-50%);text-align:center;background:rgba(0,0,0,.45);padding:8px 16px;border-radius:10px"></div>'; document.body.appendChild(d); SATV.hud = d; }
  SATV.hud.style.display = 'block';
  showMessage('Satellite view: move the mouse (or W/A/S/D) to aim, click to fire the laser. E to leave', 4);
}
function satLeave() { SATV.on = false; if (SATV.ring) SATV.ring.visible = false; if (SATV.hud) SATV.hud.style.display = 'none'; vmHolder.visible = true; }
function satLook(mx, my) { const k = 0.32; SATV.x = clamp(SATV.x + mx * k, -HALF + 60, HALF - 60); SATV.z = clamp(SATV.z + my * k, -HALF + 60, HALF - 60); }
// the laser: a fat green beam from the sky, a blinding core, a huge blast, a scorched crater
function satFire() {
  satBeamFx(SATV.x, SATV.z, player, false); SATV.cool = 4;
  if (typeof netFx === 'function') netFx(['sl', teamIdx(player.team), +SATV.x.toFixed(1), +SATV.z.toFixed(1)]);   // everyone online sees the beam come down
}
function satBeamFx(x, z, owner, ghost) {   // (also called when another player's laser comes in over the network: ghost, so only they score)
  const gy = heightAt(x, z), at = new THREE.Vector3(x, gy + 0.5, z);
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 900, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x3aff6a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 900, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8ffe8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(9, 18, 12), new THREE.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  outer.position.y = core.position.y = 450; g.add(outer, core, glow); g.position.copy(at); g.userData.kept = true; scene.add(g);
  SATV.beams.push({ g, outer, core, glow, t: 0, at: at.clone(), hit: false, owner, ghost });
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sawtooth', 1400, 90, 1.2, 0.12); if (typeof nz === 'function') nz('lowpass', 500, 1.4, 0.35); }
}
function updateSatBeams(dt) {
  for (let i = SATV.beams.length - 1; i >= 0; i--) {
    const B = SATV.beams[i]; B.t += dt;
    if (!B.hit && B.t > 0.12) {   // the blast, a moment after the beam strikes
      B.hit = true;
      explosion(B.at, 16, 60, B.owner || player, 520, !!B.ghost);
      if (typeof fxExplosion === 'function') { fxExplosion(B.at, 16); fxExplosion(B.at.clone().add(new THREE.Vector3(5, 2, -3)), 9); }
      if (typeof makeCrater === 'function') makeCrater(B.at, 12);
      for (let k = 0; k < 14; k++) smokePuff(B.at.clone().add(new THREE.Vector3(rand(-6, 6), rand(0, 4), rand(-6, 6))), k % 2 ? 0x8aff9a : 0x3a3a3a, rand(3, 6), 3, 2);
      camShake = Math.max(camShake, 0.18);
    }
    const k = clamp(1 - (B.t - 0.6) / 1.0, 0, 1), w = (0.6 + Math.sin(B.t * 60) * 0.12) * k;
    B.outer.scale.set(w, 1, w); B.core.scale.set(Math.max(0.01, w), 1, Math.max(0.01, w)); B.glow.scale.setScalar(0.5 + B.t * 2); B.glow.material.opacity = 0.6 * k;
    if (B.t > 1.7) { scene.remove(B.g); SATV.beams.splice(i, 1); }
  }
}

// ---------- every frame ----------
function updateMoonOrbit(dt) {
  if (!MOON) return;
  updateSatBeams(dt);
  for (const t in _satMarks) { const a = simTime * 0.05 + (t === 'blue' ? 0 : Math.PI); _satMarks[t].position.set(Math.cos(a) * 900, 700, Math.sin(a) * 900); }
  // the console prompt
  if (!_orbPrompt) { _orbPrompt = document.createElement('div'); _orbPrompt.style.cssText = 'position:fixed;left:50%;bottom:34%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,22,14,.8);color:#9dffc4;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(60,255,120,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(_orbPrompt); }
  const C = playing ? satNearConsole() : null;
  _orbPrompt.style.display = C ? 'block' : 'none';
  if (C) _orbPrompt.textContent = (IS_TOUCH ? 'Tap USE' : 'Press E') + (SATS[player.team] ? ': fire the laser satellite' : ': satellite control (no satellite in orbit yet)');
  // looking through the satellite: you stay at the console; the camera looks down on the target from high above
  if (SATV.on) {
    if (!player.alive || !started) { satLeave(); return; }
    const C2 = SATC[SATV.team]; player.pos.set(C2.x, heightAt(C2.x, C2.z) + 0.05, C2.z - teamSide(SATV.team) * 1.4); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0); vmHolder.visible = false;
    const pan = 140 * dt; SATV.x = clamp(SATV.x + ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * pan, -HALF + 60, HALF - 60); SATV.z = clamp(SATV.z + ((keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)) * pan, -HALF + 60, HALF - 60);
    const gy = heightAt(SATV.x, SATV.z);
    camera.position.set(SATV.x, gy + 260, SATV.z + 75); camera.up.set(0, 1, 0); camera.lookAt(SATV.x, gy, SATV.z);
    const fov = SET.fov || 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
    SATV.ring.position.set(SATV.x, gy + 0.6, SATV.z); SATV.ring.rotation.y += dt * 0.6;
    SATV.cool = Math.max(0, SATV.cool - dt);
    if (mouse.left && !SATV.click && SATV.cool <= 0) satFire(); SATV.click = mouse.left;
    const t = document.getElementById('satTxt'); if (t) t.innerHTML = `LASER SATELLITE &nbsp; ${SATV.cool > 0 ? 'Charging ' + Math.round((1 - SATV.cool / 4) * 100) + '%' : '<span style="color:#fff">READY: click to fire</span>'}<br><span style="opacity:.8;font-size:13px">Mouse or W A S D to aim &nbsp; E to leave</span>`;
  }
}
