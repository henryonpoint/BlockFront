// ===================== planebreak.js : planes that come apart =====================
// Every plane can lose a wing, its tail, or have its engine hit, and still fly (badly):
//   - a hit that doesn't shoot it down can break a part off; the part tumbles away trailing smoke
//   - a wingtip or the tail clipping the ground, a building, a tree or a rock tears that part off (only the body
//     hitting something is a crash)
//   - no left wing: it pulls hard to the left, sinks and is slower (steer against it); no right wing: the same to the
//     right; both wings gone: it falls out of the sky
//   - no tail: it wobbles and turns badly; a hit engine: much less power and a trail of black smoke
// The plane is cut into a body, two wings and a tail the first time anything breaks (the cut follows the plane's own
// shape, so a wing comes off cleanly at its root). Online, everyone sees the parts come off.
const PB_PARTS = { L: 'left wing', R: 'right wing', T: 'tail', E: 'engine' };
const _pbSize = {};
const PB_DEBRIS = [];
function pbMeshes(pl) {   // the plane's own painted meshes (not the cockpit, propeller, bombs or flames)
  const g = pl.model.g, out = [], skip = new Set([pl.model.prop, pl.model.bomb, g.userData.ab].filter(Boolean));
  const walk = o => { if (skip.has(o) || (o.userData && o.userData.cockpit)) return; if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.userData.pbDebris) out.push(o); for (const c of o.children) walk(c); };
  for (const c of g.children) walk(c);
  return out;
}
function pbRel(g, m) { g.updateMatrixWorld(true); return new THREE.Matrix4().copy(g.matrixWorld).invert().multiply(m.matrixWorld); }
function pbBounds(pl) {   // the plane's size: wingspan, length, where its wings and tail are (the same for every plane of a kind)
  const k = pl.kind || 'prop'; if (_pbSize[k]) return _pbSize[k];
  const g = pl.model.g, q0 = g.quaternion.clone(), p0 = g.position.clone(); g.position.set(0, 0, 0); g.quaternion.identity();
  const b = new THREE.Box3(), v = new THREE.Vector3();
  for (const m of pbMeshes(pl)) { const M = pbRel(g, m), P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(M); b.expandByPoint(v); } }
  g.position.copy(p0); g.quaternion.copy(q0); g.updateMatrixWorld(true);
  const span = Math.max(4, b.max.x - b.min.x), len = Math.max(4, b.max.z - b.min.z);
  return (_pbSize[k] = { span, len, W: Math.max(0.7, span * 0.12), tailZ: b.max.z - len * 0.22, minX: b.min.x, maxX: b.max.x, maxZ: b.max.z, maxY: b.max.y });
}
// cut the plane's meshes into body, left wing, right wing and tail, clipping triangles at the cut lines
function pbSplit(pl) {
  if (pl.pb && pl.pb.split) return;
  const S = pbBounds(pl), g = pl.model.g, q0 = g.quaternion.clone(), p0 = g.position.clone(); g.position.set(0, 0, 0); g.quaternion.identity();
  const parts = { B: [], L: [], R: [], T: [] };
  for (const m of pbMeshes(pl)) {
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, M = pbRel(g, m), names = Object.keys(src.attributes).filter(n => ['position', 'normal', 'color', 'uv'].includes(n));
    const out = { B: {}, L: {}, R: {}, T: {} }; for (const r in out) for (const n of names) out[r][n] = [];
    const A = names.map(n => src.attributes[n]);
    const vert = i => { const o = { a: A.map(at => { const a = []; for (let c = 0; c < at.itemSize; c++) a.push(at.array[i * at.itemSize + c]); return a; }) }; o.g = new THREE.Vector3(o.a[0][0], o.a[0][1], o.a[0][2]).applyMatrix4(M); return o; };
    const lerpV = (p, q, t) => ({ a: p.a.map((arr, k) => arr.map((x, c) => x + (q.a[k][c] - x) * t)), g: p.g.clone().lerp(q.g, t) });
    const clip = (poly, axis, val, keepAbove) => {   // keep the part of a polygon on one side of a cut line
      const res = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = p.g[axis] - val, dq = q.g[axis] - val, ip = keepAbove ? dp >= 0 : dp <= 0, iq = keepAbove ? dq >= 0 : dq <= 0;
        if (ip) res.push(p); if (ip !== iq) res.push(lerpV(p, q, dp / (dp - dq))); }
      return res;
    };
    const emit = (r, poly) => { for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) names.forEach((n, k) => out[r][n].push(...v.a[k])); };
    const cnt = src.attributes.position.count;
    for (let i = 0; i < cnt; i += 3) {
      const tri = [vert(i), vert(i + 1), vert(i + 2)];
      const tail = clip(tri, 'z', S.tailZ, true), front = clip(tri, 'z', S.tailZ, false);
      if (tail.length >= 3) emit('T', tail);
      if (front.length < 3) continue;
      const left = clip(front, 'x', -S.W, false), rest = clip(front, 'x', -S.W, true);
      if (left.length >= 3) emit('L', left);
      if (rest.length < 3) continue;
      const right = clip(rest, 'x', S.W, true), body = clip(rest, 'x', S.W, false);
      if (right.length >= 3) emit('R', right); if (body.length >= 3) emit('B', body);
    }
    for (const r in out) {
      if (!out[r].position.length) continue;
      const geo = new THREE.BufferGeometry(); names.forEach((n, k) => geo.setAttribute(n, new THREE.Float32BufferAttribute(out[r][n], A[k].itemSize)));
      const nm = new THREE.Mesh(geo, m.material); nm.position.copy(m.position); nm.quaternion.copy(m.quaternion); nm.scale.copy(m.scale); nm.castShadow = m.castShadow; nm.receiveShadow = m.receiveShadow; nm.userData = Object.assign({}, m.userData); nm.visible = m.visible;
      m.parent.add(nm); parts[r].push(nm);
    }
    m.parent.remove(m);
  }
  g.position.copy(p0); g.quaternion.copy(q0); g.updateMatrixWorld(true);
  pl.pb = pl.pb || { broken: {} }; pl.pb.split = true; pl.pb.parts = parts;
}
// break a part off: hide it, throw a copy of it away tumbling and smoking
function pbBreak(pl, part, fromNet) {
  if (!pl.alive || !PB_PARTS[part] || pl.kind === 'shuttle') return;
  pl.pb = pl.pb || { broken: {} }; if (pl.pb.broken[part]) return;
  pl.pb.broken[part] = true;
  if (!fromNet && net.active && typeof netFx === 'function') netFx(['pb', planes.indexOf(pl), part]);
  if (pl.pilot === player) showMessage(part === 'L' ? 'Your LEFT wing is gone! The plane pulls left: steer against it' : part === 'R' ? 'Your RIGHT wing is gone! The plane pulls right: steer against it' : part === 'T' ? 'Your tail is gone! The plane wobbles and turns badly' : 'Your engine is hit! Much less power', 3.5);
  if (part !== 'E') {
    try { pbSplit(pl); } catch (e) { }
    const meshes = (pl.pb.parts && pl.pb.parts[part]) || [];
    const fwd = planeFwd(pl), right = new THREE.Vector3(1, 0, 0).applyQuaternion(pl.quat), side = part === 'L' ? -1 : part === 'R' ? 1 : 0;
    pl.model.g.position.copy(pl.pos); pl.model.g.quaternion.copy(pl.quat); pl.model.g.updateMatrixWorld(true);
    const at = pl.pos.clone().addScaledVector(right, side * pbBounds(pl).span * 0.3).addScaledVector(planeFwd(pl), part === 'T' ? -pbBounds(pl).len * 0.4 : 0);
    const grp = new THREE.Group(); grp.position.copy(at); scene.add(grp); grp.userData.kept = true;   // (the piece turns about its own middle)
    for (const m of meshes) { const c = new THREE.Mesh(m.geometry, m.material); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.position.sub(at); c.userData.pbDebris = true; c.castShadow = true; grp.add(c); m.visible = false; }
    PB_DEBRIS.push({ g: grp, v: fwd.multiplyScalar(pl.speed * 0.5).addScaledVector(right, side * 6).add(new THREE.Vector3(0, 4, 0)), spin: new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), t: 0 });
    burst(at, 14, 0x2a2a2a, 10, 1.6, 0.3); burst(at, 10, 0xffa030, 12, 0.8, 0.3);
  } else burst(pl.pos.clone(), 10, 0x2a2a2a, 8, 1.4, 0.3);
  if (pl.pb.broken.L && pl.pb.broken.R && !fromNet && (!net.active || net.isHost || pl.pilot === player)) destroyPlane(pl, pl.lastAttacker);   // no wings at all: down it goes
}
function pbRestore(pl) {   // a new plane: everything back on
  if (!pl.pb) return;
  if (pl.pb.parts) for (const r in pl.pb.parts) for (const m of pl.pb.parts[r]) m.visible = true;
  pl.pb.broken = {};
}
// a hit that doesn't shoot the plane down may break something off
const _pbDamage = damagePlane;
damagePlane = function (pl, amt, attacker) {
  const was = pl.alive;
  _pbDamage.apply(this, arguments);
  if (!was || !pl.alive || pl.kind === 'shuttle' || pl.remote || (net.active && !net.isHost && pl.pilot !== player)) return;
  if (Math.random() < clamp(amt / (pl.maxHp || 300) * 2.4, 0.05, 0.6)) {
    const r = Math.random(), part = r < 0.32 ? 'L' : r < 0.64 ? 'R' : r < 0.84 ? 'T' : 'E';
    pbBreak(pl, part);
  }
};
const _pbReset = resetPlane;
resetPlane = function (pl) { pbRestore(pl); return _pbReset.apply(this, arguments); };
// every frame: the effects of what is broken, wingtips and tail hitting things, the falling pieces
const _pbUpd = updatePlanes, _pbQ = new THREE.Quaternion(), _pbE = new THREE.Euler(), _pbV = new THREE.Vector3();
updatePlanes = function (dt) {
  _pbUpd.apply(this, arguments);
  for (const pl of planes) {
    if (pl.alive && pl._pbDead && pl.pb) pbRestore(pl); pl._pbDead = !pl.alive;   // (online: a plane that came back)
    if (!pl.alive || pl.kind === 'shuttle' || pl.orbit) continue;
    const B = pl.pb && pl.pb.broken; let roll = 0;
    if (B && !pl.remote && !pl.onGround) {
      const side = (B.R ? 1 : 0) - (B.L ? 1 : 0);
      if (side) {   // a wing gone: it pulls towards that side and sinks
        if (pl.aimYaw !== undefined && (pl.pilot === player ? mouseFly() : true)) pl.aimYaw -= side * 0.32 * dt; else pl.quat.premultiply(_pbQ.setFromAxisAngle(UPV, -side * 0.32 * dt));
        if (pl.aiYaw !== undefined && pl.pilot !== player) pl.aiYaw -= side * 0.32 * dt;
        pl.pos.y -= 3.5 * dt; pl.speed = Math.min(pl.speed, 70 * (pl.spdMul || 1) * 0.85); roll = side * 0.55;
      }
      if (B.T) { if (pl.aimPitch !== undefined) pl.aimPitch += Math.sin(simTime * 3.1 + pl.idx) * 0.35 * dt; if (pl.aimYaw !== undefined) pl.aimYaw += Math.sin(simTime * 2.3) * 0.25 * dt; roll += Math.sin(simTime * 4) * 0.12; }
      if (B.E) { pl.speed = Math.min(pl.speed, 45 * (pl.spdMul || 1)); if (Math.random() < dt * 14) smokePuff(pl.pos.clone(), 0x222222, 1.4, 2.5, 0.6); }
    }
    // the wingtips and the tail: if one touches the ground or anything solid it is torn off (the body hitting is a crash, as before)
    if (!pl.remote && !pl.onGround && pl.speed > 8 && (!net.active || net.isHost || pl.pilot === player)) {
      const S = pbBounds(pl);
      for (const [part, lx, ly, lz] of [['L', S.minX * 0.9, 0, 0], ['R', S.maxX * 0.9, 0, 0], ['T', 0, S.maxY * 0.8, S.maxZ * 0.9]]) {
        if (B && B[part]) continue;
        _pbV.set(lx, ly, lz).applyQuaternion(pl.quat).add(pl.pos);
        let hit = _pbV.y < planeGroundH(_pbV.x, _pbV.z) + 0.2;
        if (!hit) for (const o of nearbyColliders(_pbV.x, _pbV.z)) {
          if (o.kind === 'box') { if (_pbV.x > o.minX && _pbV.x < o.maxX && _pbV.z > o.minZ && _pbV.z < o.maxZ && _pbV.y < o.maxY && (o.minY === undefined || _pbV.y > o.minY)) { hit = true; break; } }
          else if (Math.hypot(_pbV.x - o.x, _pbV.z - o.z) < (o.r || 0) && _pbV.y < o.top) { hit = true; break; }
        }
        if (hit) { pbBreak(pl, part); if (!pl.alive) break; pl.pos.y += 0.8; pl.speed *= 0.85; camShake = pl.pilot === player ? Math.max(camShake, 0.12) : camShake; }
      }
    }
    if (roll && !pl.remote) { pl.model.g.quaternion.copy(pl.quat).multiply(_pbQ.setFromEuler(_pbE.set(0, 0, -roll))); }   // (it flies leaning towards the missing wing)
  }
  for (let i = PB_DEBRIS.length - 1; i >= 0; i--) {   // the broken-off pieces tumble down and lie there a while
    const D = PB_DEBRIS[i]; D.t += dt;
    if (!D.landed) { D.v.y -= 9.8 * (typeof MOON !== 'undefined' && MOON ? 0.17 : 1) * dt; D.g.position.addScaledVector(D.v, dt); D.g.rotation.x += D.spin.x * dt; D.g.rotation.y += D.spin.y * dt; D.g.rotation.z += D.spin.z * dt;
      if (Math.random() < dt * 10) smokePuff(D.g.position.clone(), 0x333333, 1.2, 2, 0.5);
      const p = D.g.position; if (p.y < planeGroundH(p.x, p.z) + 0.3 || D.t > 20) { D.landed = true; burst(p, 8, 0x8a7a5a, 8, 1, 0.3); } }
    if (D.t > 30) { scene.remove(D.g); PB_DEBRIS.splice(i, 1); }
  }
};
