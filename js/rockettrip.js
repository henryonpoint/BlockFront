// ===================== rockettrip.js : the Houston rocket ride to the Moon =====================
// In Houston, walk up to the giant rocket at the Space Center and press E (solo games). Countdown, liftoff in clouds
// of smoke, the first stage drops away, then the second, the sky goes black, and the last stage carries you out past
// the Earth towards the Moon. Then the Moon map loads and you come down in a lunar lander beside your team's base,
// dust blowing up as it touches down.
// Online: whoever presses E first starts a 10 second boarding countdown that everyone in the game sees; anyone at the
// pad can press E to climb aboard too. Everybody watches the launch. The riders then go on together to a new online
// game on the Moon (the first rider hosts it, the others join it automatically), and each comes down in a lander.
// The rocket is back on its pad a little later for the next ride.
const RTRIP = { on: false, phase: '', t: 0, g: null, stages: [], y0: 0, h: 0, v: 0, drop: [], space: false, prompt: null, rider: false, leader: false, code: null, count: 5 };
const RT_W = 0xf2f2f0, RT_K = 0x1d1d22;
function rtRocket() {   // the moving rocket: three stages stacked like the one on the pad, each with its own engines and flame
  const H = H_ROCKET, g = new THREE.Group(); g.position.set(H.x, H.y, H.z);
  const W = new THREE.MeshLambertMaterial({ color: RT_W }), K = new THREE.MeshLambertMaterial({ color: RT_K }), M = new THREE.MeshLambertMaterial({ color: 0x5a5e66 });
  const flameMat = () => new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const mk = (geo, mat, parent, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const defs = [{ r: 5, L: 22, base: 1.5, band: 1.2, eng: 5 }, { r: 4.2, L: 18, base: 24.7, band: 1.0, eng: 1 }, { r: 3.4, L: 12, base: 43.7, band: 0, eng: 1 }];
  const stages = [];
  for (const [i, d] of defs.entries()) {
    const s = new THREE.Group(); g.add(s);
    mk(new THREE.CylinderGeometry(d.r, d.r, d.L, 24), W, s, 0, d.base + d.L / 2, 0);
    if (d.band) mk(new THREE.CylinderGeometry(d.r, d.r, d.band, 24), K, s, 0, d.base + d.L + d.band / 2, 0);
    for (let k = 0; k < 4; k++) mk(new THREE.BoxGeometry(d.r * 0.3, d.L * 0.12, 0.08), K, s, Math.cos(k * 1.57) * (d.r + 0.02), d.base + d.L * 0.7, Math.sin(k * 1.57) * (d.r + 0.02)).rotation.y = -k * 1.57;   // roll marks
    const bells = d.eng === 5 ? [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]] : [[0, 0]];
    const fl = new THREE.Group(); s.add(fl);
    for (const [bx, bz] of bells) { mk(new THREE.CylinderGeometry(0.5, 1.1, 1.8, 14), M, s, bx, d.base - 0.6, bz); const f = mk(new THREE.ConeGeometry(1.1, 9, 14, 1, true), flameMat(), fl, bx, d.base - 6, bz); f.rotation.x = Math.PI; }
    fl.visible = false;
    if (i === 0) for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; const f = mk(new THREE.BoxGeometry(0.4, 7, 3), K, s, Math.cos(a) * 5.6, 3.5, Math.sin(a) * 5.6); f.rotation.y = -a; }
    if (i === 2) { mk(new THREE.ConeGeometry(3.4, 8, 24), W, s, 0, d.base + d.L + 4, 0); mk(new THREE.CylinderGeometry(0.25, 0.25, 6, 6), W, s, 0, d.base + d.L + 11, 0); for (let k = 0; k < 3; k++) mk(new THREE.BoxGeometry(0.5, 0.4, 0.1), new THREE.MeshBasicMaterial({ color: 0x2a3a4a }), s, Math.sin(k - 1) * 3.0, d.base + d.L + 2.2, -Math.cos(k - 1) * 3.0).rotation.y = -(k - 1); }   // the nose, the escape tower, windows
    stages.push({ g: s, fl, d });
  }
  g.userData.kept = true; scene.add(g);
  return { g, stages };
}
function rtNear() {
  if (!HOUSTON || !H_ROCKET || RTRIP.rider || (RTRIP.on && RTRIP.phase !== 'count') || !player.alive || player.vehicle || player.gv || player.turret) return false;
  return Math.hypot(player.pos.x - H_ROCKET.x, player.pos.z - H_ROCKET.z) < 13 && player.pos.y < H_ROCKET.y + 6;
}
function rtLaunchSeq(code, count) {   // the rocket on the pad starts its countdown (here, or because someone online pressed E)
  const R = rtRocket(); Object.assign(RTRIP, { on: true, phase: 'count', t: 0, g: R.g, stages: R.stages, h: 0, v: 0, drop: [], space: false, stage: 0, last: 99, code, count, leaving: false, sky: null });
  for (const m of H_ROCKET.meshes) m.visible = false;
}
function rtBoard() {   // climb aboard
  RTRIP.rider = true; player.protUntil = simTime + 999; vmHolder.visible = false;
  showMessage(net.active ? `You're aboard! Anyone else at the pad can press E to come too. Launching in ${Math.ceil(RTRIP.count - RTRIP.t)}...` : 'All systems go! Launching in 5...', 2);
}
function rtStart() {
  if (!RTRIP.on) {
    const code = net.active ? newCode() : null;
    rtLaunchSeq(code, net.active ? 10 : 5); RTRIP.leader = true;
    if (net.active && typeof netFx === 'function') netFx(['rk', code]);
  }
  rtBoard();
}
function rtRemoteLaunch(code) { if (!HOUSTON || RTRIP.on || !H_ROCKET) return; rtLaunchSeq(code, 10); RTRIP.leader = false; RTRIP.rider = false; showMessage('The rocket to the Moon is boarding! Run to the Space Center pad and press E to ride along', 4); }
function rtReset() {   // (online: once it is gone, a fresh rocket stands on the pad again for the next ride)
  for (const S of RTRIP.stages) if (S.g.parent) S.g.parent.remove(S.g); for (const D of RTRIP.drop) if (D.g.parent) D.g.parent.remove(D.g); if (RTRIP.g && RTRIP.g.parent) RTRIP.g.parent.remove(RTRIP.g);
  if (scene.fog && RTRIP.sky && RTRIP.sky.fog) scene.fog.color.copy(RTRIP.sky.fog);
  Object.assign(RTRIP, { on: false, phase: '', rider: false, leader: false, code: null, space: false, drop: [], stages: [] });
  if (H_ROCKET) for (const m of H_ROCKET.meshes) m.visible = true;
}
function rtFlames(i, on) { const S = RTRIP.stages[i]; if (S) S.fl.visible = on; }
function updateRocketTrip(dt) {
  if (HOUSTON && H_ROCKET) {
    if (!RTRIP.prompt) { RTRIP.prompt = document.createElement('div'); RTRIP.prompt.style.cssText = 'position:fixed;left:50%;bottom:28%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(8,14,22,.78);color:#ffe2b0;font:600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid rgba(255,190,90,.6);pointer-events:none;z-index:6;display:none'; document.body.appendChild(RTRIP.prompt); }
    const n = playing && rtNear(); RTRIP.prompt.style.display = n ? 'block' : 'none'; if (n) RTRIP.prompt.textContent = (IS_TOUCH ? 'Tap USE' : 'Press E') + (RTRIP.on ? `: climb aboard! Launching in ${Math.max(1, Math.ceil(RTRIP.count - RTRIP.t))} s` : ': ride the rocket to the Moon!');
  }
  if (!RTRIP.on) return;
  const R = RTRIP, H = H_ROCKET; R.t += dt;
  const cam = R.rider;   // (only riders are held in the rocket and see it from the chase camera; everyone else just watches)
  if (cam) { player.pos.set(H.x, R.g.position.y + 60, H.z); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0); vmHolder.visible = false; }
  const top = () => R.g.position.y;
  if (R.phase === 'count') {
    const left = Math.ceil(R.count - R.t); if (left !== R.last && left > 0 && left <= 5 && (cam || Math.hypot(player.pos.x - H.x, player.pos.z - H.z) < 300)) { R.last = left; showMessage(`${left}...`, 0.9); }
    if (R.t > R.count - 1.5) { rtFlames(0, true); if (Math.random() < dt * 30) smokePuff(new THREE.Vector3(H.x + rand(-12, 12), H.y + 1, H.z + rand(-12, 12)), 0xdedad2, rand(4, 8), 3, 3); }
    if (cam) { camera.position.set(H.x + 70, H.y + 18, H.z + 70); camera.lookAt(H.x, H.y + 32, H.z); }
    if (R.t >= R.count) { R.phase = 'up'; R.t = 0; showMessage('LIFTOFF!', 2); camShake = Math.max(camShake, 0.15); if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sawtooth', 60, 40, 4, 0.2); if (typeof nz === 'function') nz('lowpass', 300, 5, 0.4); } }
    return;
  }
  if (R.phase === 'up') {
    R.v = Math.min(260, R.v + dt * (R.stage === 0 ? 14 : 22)); R.h += R.v * dt; R.g.position.y = H.y + R.h;
    R.g.rotation.z = Math.min(0.25, R.h / 6000);   // pitching over a little as it climbs
    if (R.stage === 0 && R.t < 6 && Math.random() < dt * 40) smokePuff(new THREE.Vector3(H.x + rand(-8, 8), H.y + rand(0, 6), H.z + rand(-8, 8)), 0xe8e4dc, rand(5, 10), 4, 4);
    for (const S of R.stages) for (const f of S.fl.children) f.scale.y = 0.8 + Math.random() * 0.5;
    // stage separation: the spent stage drops away, tumbling, and the next one lights up
    if ((R.stage === 0 && R.h > 520) || (R.stage === 1 && R.h > 1150)) {
      const S = R.stages[R.stage], wp = new THREE.Vector3(), wq = new THREE.Quaternion(); S.g.getWorldPosition(wp); S.g.getWorldQuaternion(wq); scene.add(S.g); S.g.position.copy(wp); S.g.quaternion.copy(wq); S.fl.visible = false;
      R.drop.push({ g: S.g, vy: R.v * 0.6, spin: 0.3 + Math.random() * 0.3 }); R.stage++; R.lightT = 0.7;
      showMessage(R.stage === 1 ? 'Stage 1 separation!' : 'Stage 2 separation! Third stage firing', 2); camShake = Math.max(camShake, 0.08);
    }
    if (R.lightT > 0) { R.lightT -= dt; if (R.lightT <= 0) rtFlames(R.stage, true); }
    for (const D of R.drop) { D.vy -= 9.8 * dt; D.g.position.y += D.vy * dt; D.g.rotation.x += D.spin * dt; D.g.rotation.z += D.spin * 0.5 * dt; }
    // the camera rides alongside, a little below, looking up past the rocket; the sky darkens towards space
    const k = clamp(R.h / 1600, 0, 1);
    if (!R.sky) R.sky = { bg: scene.background && scene.background.clone ? scene.background.clone() : null, fog: scene.fog ? scene.fog.color.clone() : null };
    if (cam) { camera.position.set(H.x + 55 - k * 20, top() + 12 - k * 6, H.z + 55 - k * 20); camera.lookAt(H.x, top() + 40, H.z); if (scene.fog) scene.fog.color.lerpColors(R.sky.fog, new THREE.Color(0x02030a), k); }
    if (R.h > 1650) { if (cam) rtToSpace(); else { R.on = false; setTimeout(rtReset, 25000); } }   // (watchers: it's gone; a new one stands on the pad soon)
    return;
  }
  if (R.phase === 'space') {   // out past the Earth, the Moon growing ahead
    const S = R.stages[2]; S.g.position.z -= dt * 120; SPACEF.moon.scale.setScalar(0.6 + R.t * 0.22); SPACEF.earth.position.z += dt * 60;
    for (const f of S.fl.children) f.scale.y = 0.8 + Math.random() * 0.5;
    const c = S.g.position.clone().add(new THREE.Vector3(0, 0, -55)); camera.position.set(c.x + 9, c.y + 8, c.z + 30); camera.up.set(0, 1, 0); camera.lookAt(c.x, c.y + 2, c.z - 45);   // (just behind the last stage, looking ahead to the Moon)
    SPACEF.stars.position.copy(camera.position);
    if (R.t > 7 && !R.leaving) {
      R.leaving = true; showMessage('Arriving at the Moon...', 3);
      const O = document.createElement('div'); O.style.cssText = 'position:fixed;inset:0;z-index:30;background:#fff;opacity:0;transition:opacity 1.2s;pointer-events:none'; document.body.appendChild(O); setTimeout(() => { O.style.opacity = '1'; }, 30);
      // online, the first rider hosts a new game on the Moon and the other riders join it a moment later
      const trip = { team: player.team, name: player.name }; if (R.code) { if (R.leader) trip.host = R.code; else trip.follow = R.code; }
      setTimeout(() => {
        try { sessionStorage.setItem('bf_moontrip', JSON.stringify(trip)); sessionStorage.setItem('bf_intro', '1'); sessionStorage.removeItem('bf_force'); } catch (e) { }
        saveBattle({ map: 'moon', mode: WORLD.mode === 'coop' || WORLD.mode === 'koth' ? 'conquest' : WORLD.mode });
        try { if (net.active && net.closeGame) net.closeGame(); } catch (e) { }
        document.body.classList.add('reloading'); location.reload();
      }, R.code && !R.leader ? 3400 : 1400);
    }
  }
}
function rtToSpace() {   // leaving the atmosphere: the last stage carries on through the deep space scene
  const R = RTRIP; spaceScene(); R.phase = 'space'; R.t = 0; R.space = true;
  const S = R.stages[2]; SPACEF.scene.add(S.g); S.g.position.set(0, 0, 55); S.g.rotation.set(-Math.PI / 2, 0, 0);   // (lying along the way to the Moon, its middle at the centre)
  SPACEF.astro.g.visible = false; SPACEF.pod.visible = false; if (typeof ORB !== 'undefined' && ORB.root) ORB.root.visible = false;
  SPACEF.earth.position.set(260, -420, -150); SPACEF.earth.scale.setScalar(2.4); SPACEF.moon.position.set(0, 150, -2600); SPACEF.moon.scale.setScalar(0.6);
  showMessage('Leaving Earth! Next stop: the Moon', 3);
}

// ---------- arriving on the Moon: the lunar lander comes down beside your base ----------
function rtLanderModel() {
  const g = new THREE.Group(), P = new Part(), GOLD = 0xd8a838, SIL = 0xc8ccd2, DK = 0x2a2d32;
  P.cyl(2.3, 2.3, 1.7, GOLD, 0, 1.9, 0, 0, Math.PI / 8, 0, 1, 8);                                   // the gold foil descent stage
  for (let k = 0; k < 8; k++) P.box(0.05, 1.5, 0.8, 0xb88a28, Math.cos(k * 0.785) * 2.15, 1.9, Math.sin(k * 0.785) * 2.15, 0, -k * 0.785, 0);   // crinkles in the foil
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    const leg = new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6); leg.rotateZ(0.6); leg.rotateY(-a); P.add(leg, SIL, c * 3.1, 1.3, s * 3.1);   // legs splayed out
    P.cyl(0.55, 0.6, 0.15, SIL, c * 3.9, 0.08, s * 3.9, 0, 0, 0, 1, 12); }                                  // footpads
  P.cyl(1.7, 1.9, 1.9, SIL, 0, 3.7, 0, 0, Math.PI / 6, 0, 1, 6);                                    // the ascent stage, where the crew rides
  for (const a of [-0.45, 0.45]) P.box(0.6, 0.55, 0.06, 0x1a2a3a, Math.sin(a) * 1.75, 4.0, -Math.cos(a) * 1.75, 0.3, -a, 0);   // its two triangle-ish windows
  P.box(0.9, 0.9, 0.06, DK, 0, 3.3, -1.9);                                                        // the hatch
  P.cyl(0.04, 0.04, 1.4, SIL, 0.9, 5.2, 0.4); P.add(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, 1.0), 0xeeeeee, 0.9, 5.9, 0.4, Math.PI, 0, 0);   // the dish
  for (let k = 0; k < 4; k++) P.box(0.3, 0.3, 0.3, DK, Math.cos(k * 1.57) * 1.9, 4.4, Math.sin(k * 1.57) * 1.9);   // thruster quads
  P.cyl(0.5, 0.9, 1.0, DK, 0, 0.75, 0, 0, 0, 0, 1, 12);                                            // the descent engine
  g.add(new THREE.Mesh(P.build(), VEH_MAT));
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  fl.rotation.x = Math.PI; fl.position.y = -2.2; g.add(fl); g.userData.flame = fl;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.kept = true; scene.add(g);
  return g;
}
const RTL = { on: false, g: null, t: 0, x: 0, z: 0, gy: 0 };
function rtLanderStart() {
  const B = BASES[player.team], s = teamSide(player.team); let x = B.x + 55, z = B.z - s * 30;
  if (typeof moonSpot === 'function') { const p = moonSpot(x, z, 9); if (p) { x = p.x; z = p.z; } }
  Object.assign(RTL, { on: true, g: rtLanderModel(), t: 0, x, z, gy: heightAt(x, z) });
  player.protUntil = simTime + 999; vmHolder.visible = false;
  showMessage('Lunar lander, coming in to land beside your base...', 4);
}
function updateLander(dt) {
  if (!RTL.on) return;
  const L = RTL, T = 13; L.t += dt; const k = Math.min(1, L.t / T), alt = 240 * Math.pow(1 - k, 2.2);
  L.g.position.set(L.x + (1 - k) * 60, L.gy + alt, L.z + (1 - k) * 40); L.g.rotation.z = (1 - k) * 0.25;
  const fl = L.g.userData.flame; fl.visible = k < 1; fl.scale.y = 0.7 + Math.random() * 0.4 + (alt < 30 ? 0.4 : 0);
  if (alt < 28 && k < 1 && Math.random() < dt * 30) { const a = Math.random() * 6.28, r = 3 + Math.random() * 10; smokePuff(new THREE.Vector3(L.x + Math.cos(a) * r, L.gy + 0.6, L.z + Math.sin(a) * r), 0xa8a6a0, rand(2, 4), 2.5, 2.5); }   // dust blasting out
  player.pos.set(L.g.position.x, L.g.position.y + 2, L.g.position.z); player.velY = 0; if (player.vel) player.vel.set(0, 0, 0); vmHolder.visible = false;
  const p = L.g.position; camera.position.set(p.x + 22, p.y + 9, p.z + 22); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + 2, p.z);
  if (k >= 1) {
    L.on = false; if (typeof addCircle === 'function') addCircle(L.x, L.z, 2.6, L.gy + 5);
    player.pos.set(L.x + 5, L.gy + 0.1, L.z + 5); player.yaw = Math.atan2(5, 5); player.protUntil = simTime + 3; vmHolder.visible = true;
    showMessage('Touchdown! Welcome to the Moon', 4); camShake = Math.max(camShake, 0.05);
  }
}
addEventListener('keydown', e => {
  if (e.code !== 'KeyE' || e.repeat || !playing || !rtNear()) return;
  e.stopImmediatePropagation(); rtStart();
}, true);
// after the reload into the Moon map: start straight away and come down in the lander
(function () {
  if (!MOON) return;
  let trip = null; try { trip = JSON.parse(sessionStorage.getItem('bf_moontrip') || 'null'); sessionStorage.removeItem('bf_moontrip'); } catch (e) { }
  if (!trip) return;
  const land = () => setTimeout(() => { player.spawnPref = 'base'; deployPlayer(); rtLanderStart(); }, 700);
  setTimeout(async () => {
    try { if (trip.name) document.getElementById('nameIn').value = trip.name; if (trip.team) teamPref = trip.team; } catch (e) { }
    if (trip.host) { await launch('host', { code: trip.host, pub: false, name: (trip.name || 'Soldier') + "'s Moon trip", label: 'Setting up the Moon game for the riders...' }); land(); }
    else if (trip.follow) {   // join the first rider's game: one long wait for it to come up (trying again and again left half-open connections behind)
      await new Promise(r => setTimeout(r, 3000));
      net.joinWaitN = 240;   // up to a minute
      await launch('join', { code: trip.follow, label: 'Joining the other riders on the Moon...' });
      if (!started) { showMessage('Could not find the other riders\' game, so this is a solo trip', 4); await launch('solo'); }
      land();
    } else { await launch('solo'); land(); }
  }, 500);
})();
