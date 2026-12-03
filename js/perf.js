// ===================== perf.js : draw less of what can't be seen =====================
// 1. Anything past the far edge of the haze is drawn in the haze colour, so it is invisible unless it stands up
//    against the sky. Those things, and things too small to cover a few pixels, are skipped before they are drawn.
// 2. Trees, bushes, rocks and grass are drawn in big batches. A batch used to cover the whole map, so every tree
//    on the map was drawn every frame. Each batch is now split into squares of ground with their own draw distance,
//    so only the squares in view and in range are drawn.
const PERF = { on: true, cell: 280, smallCell: 140, culled: 0 };
(function () {
  const _s = new THREE.Sphere();
  THREE.Frustum.prototype.intersectsObject = function (object) {
    const geometry = object.geometry;
    if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
    _s.copy(geometry.boundingSphere).applyMatrix4(object.matrixWorld);
    if (PERF.on && PERF.main && _s.radius < 150) {
      const cp = camera.position, dx = _s.center.x - cp.x, dy = _s.center.y - cp.y, dz = _s.center.z - cp.z, d2 = dx * dx + dy * dy + dz * dz, r = _s.radius;
      const cd = object.userData.cullDist;
      if (cd !== undefined) { if (d2 > (cd + r) * (cd + r)) return false; }   // a square of scenery with its own draw distance
      else if (r < d2 * 3.2e-6 / r && d2 > 900) return false;                    // (r / d) < 0.0018: under about three pixels across
      const far = PERF.far;
      if (far && d2 > (far + r) * (far + r) && !object.userData.noFogCull) {
        const m = object.material;
        if (m && m.fog !== false && (dy + r) < Math.sqrt(d2) * 0.05) return false;   // fully hazed and not above the horizon: can't be seen
      }
    }
    return this.intersectsSphere(_s);
  };
})();
// a geometry that shares another's data on the graphics card but has its own bounds (so each square can be culled on its own)
function sharedGeo(g) {
  const n = new THREE.BufferGeometry(); n.index = g.index;
  for (const k in g.attributes) n.attributes[k] = g.attributes[k];
  for (const gr of g.groups) n.addGroup(gr.start, gr.count, gr.materialIndex);
  return n;
}
function chunkInstanced(im) {
  im.userData.chunked = true;
  const n = im.count; if (!n) return;
  const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color();
  im.updateMatrixWorld(true);
  // how big one of these looks decides how far away its squares are still drawn
  let maxS = 0; const P = [];
  for (let i = 0; i < n; i++) { im.getMatrixAt(i, m4); m4.decompose(p, q, sc); const s = Math.max(sc.x, sc.y, sc.z); if (s > maxS) maxS = s; P.push(p.x, p.y, p.z, s); }
  const rEff = (g.boundingSphere.radius + g.boundingSphere.center.length()) * maxS;
  const fogFar = PERF.far || 600, big = rEff >= 2.2;
  const cullDist = big ? Math.max(fogFar, 400) : Math.max(170, Math.min(fogFar, rEff * 200));
  const cs = n < 60 ? 1e9 : big ? PERF.cell : PERF.smallCell;
  const cells = new Map();
  for (let i = 0; i < n; i++) { const k = Math.floor(P[i * 4] / cs) + ',' + Math.floor(P[i * 4 + 2] / cs); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(i); }
  const made = [];
  for (const list of cells.values()) {
    const cg = sharedGeo(g), cm = new THREE.InstancedMesh(cg, im.material, list.length);
    let cx = 0, cy = 0, cz = 0; for (const i of list) { cx += P[i * 4]; cy += P[i * 4 + 1]; cz += P[i * 4 + 2]; } cx /= list.length; cy /= list.length; cz /= list.length;
    let r = 0;
    list.forEach((i, j) => {
      im.getMatrixAt(i, m4); cm.setMatrixAt(j, m4);
      if (im.instanceColor) { im.getColorAt(i, col); cm.setColorAt(j, col); }
      r = Math.max(r, Math.hypot(P[i * 4] - cx, P[i * 4 + 1] - cy, P[i * 4 + 2] - cz) + (g.boundingSphere.radius + g.boundingSphere.center.length()) * P[i * 4 + 3]);
    });
    cg.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), r + 3);   // (a little slack: craters can lower things)
    cm.castShadow = im.castShadow; cm.receiveShadow = im.receiveShadow; cm.renderOrder = im.renderOrder; cm.frustumCulled = true;
    Object.assign(cm.userData, im.userData, { chunked: true, cullDist });
    cm.matrix.copy(im.matrix); cm.matrixAutoUpdate = im.matrixAutoUpdate; cm.position.copy(im.position); cm.quaternion.copy(im.quaternion); cm.scale.copy(im.scale);
    im.parent.add(cm); cm.updateMatrixWorld(true); made.push(cm);
  }
  // the whole-map batch of tree trunks was on the bullet-stopping list, but its bounds sat at the middle of the map, so in practice
  // bullets only ever tested it there. Testing every trunk in range for every shot would cost far more than it is worth, so it comes off.
  if (typeof solidMeshes !== 'undefined') { const k = solidMeshes.indexOf(im); if (k >= 0) solidMeshes.splice(k, 1); }
  if (typeof treeTrunks !== 'undefined' && treeTrunks) { const k = treeTrunks.indexOf(im); if (k >= 0) treeTrunks.splice(k, 1, ...made); }
  im.parent.remove(im);
  PERF.cells = (PERF.cells || 0) + made.length;
}
function chunkScenery() {
  PERF.far = scene.fog && scene.fog.far ? scene.fog.far : 0;
  if (PERF.far > 700) { PERF.cell = PERF.far * 0.5; PERF.smallCell = 200; }   // the huge dogfight maps: bigger squares
  for (const o of [...scene.children]) {
    if (!o.isInstancedMesh || o.userData.chunked || o.userData.settleSkip || o.frustumCulled || !o.count) continue;
    if (o.material && o.material.transparent) continue;
    try { chunkInstanced(o); } catch (e) { o.userData.chunked = true; console.warn('chunk failed', e); }
  }
}
// the distance rules are measured from the player's own camera, so they only apply while that camera is the one drawing
// (not the overhead map view, or any other special view)
{ const _rr = renderer.render; renderer.render = function (sc, cam) { PERF.main = cam === camera; try { return _rr.apply(this, arguments); } finally { PERF.main = false; } }; }
chunkScenery();
// later builders (ships, city blocks) can add more: look again now and then
{ const _render0 = render; let _pf = 0; render = function (dt) { if ((++_pf & 127) === 0) chunkScenery(); return _render0(dt); }; }
