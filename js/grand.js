// ===================== grand.js : the world beyond the edge of the map =====================
// Every map used to stop at a thin wall of hills with nothing behind it. Now the land carries on: foothills rise
// straight out of the border, then a main range, then far peaks standing clear above the haze (or mesas, a far
// shore, a ruined skyline, islands and a volcano, depending on the map). You cannot walk there; it is there to be
// looked at, from the ground and from the air. It is one mesh and one draw call, a few thousand triangles, with its
// own haze so that it fades into exactly the same horizon colour as the sky.
const GRAND = { mesh: null };
if (typeof buildWonders === 'function') unseeded(buildWonders);   // the landmark on this map (wonders.js)
(function () {
  if (DOGFIGHT) return;   // the dogfight maps are already 3.6 km of mountains
  const C = h => new THREE.Color(h), ALP = { H: [80, 320, 600], low: C(0x4a7a3c), mid: C(0x5c7852), rock: C(0x7c8088), snow: C(0xf2f5f8), snowAt: 0.6, clear: 0.7 };
  const TH = {
    green: ALP,
    dam: { H: [130, 400, 680], low: C(0x4a7a3c), mid: C(0x586f50), rock: C(0x7a7e86), snow: C(0xf4f6f9), snowAt: 0.52, clear: 0.7 },
    snow: { H: [0, 380, 700], low: C(0xdfe6ee), mid: C(0xd4dde8), rock: C(0x66707e), snow: C(0xffffff), snowAt: 0.0, clear: 0.55, sink: -95 },
    desert: { H: [50, 170, 300], low: C(0xe2c690), mid: C(0xcf8748), rock: C(0xb5602e), top: C(0xdb9c5c), mesa: true, clear: 0.7 },
    afghan: { H: [22, 90, 420], low: C(0xd9c08c), mid: C(0xc6a676), rock: C(0x97826a), snow: C(0xeae4d8), snowAt: 0.8, clear: 0.65 },
    normandy: { H: [10, 26, 36], low: C(0x5d8a46), mid: C(0x6d9450), rock: C(0x75885f), clear: 0.6, flat: true, land: (x, z) => smooth(330, 170, z) },   // gentle farm country behind the beaches, as it really is
    europe: { H: [4, 10, 16], low: C(0x5c5248), mid: C(0x64594e), rock: C(0x6a5f54), clear: 0.5, city: 'ruin', flat: true },   // Berlin stands on a plain: no hills, the ruined city just carries on
    houston: { H: [4, 9, 14], low: C(0x6a9a48), mid: C(0x62904a), rock: C(0x66785f), clear: 0.6, city: 'towers', flat: true },
    wake: { open: true },   // the real Wake is alone in the ocean: nothing on the horizon but water
    pacific: { H: [0, 120, 210], low: C(0xe8dca6), mid: C(0x4f8a3c), rock: C(0x5a5f58), clear: 0.7, isles: true, cone: { a: -0.6, s: 1000, r: 460, h: 360 } },
    reef: { open: true },   // open sea all round
    canyon: { H: [50, 150, 260], low: C(0xd9a26a), mid: C(0xc98a52), rock: C(0xa8532c), top: C(0xd9915a), clear: 0.75, mesa: true, base: 100 },   // the plateau carries on, with more flat-topped mesas standing on it
    moon: { H: [30, 300, 560], low: C(0x77787c), mid: C(0x8a8b90), rock: C(0x9a9ba0), clear: 1 },   // the far wall of the great crater: bare grey rock, sharp against the black (no air, no haze)
    zd30: { H: [60, 240, 480], low: C(0x0b1017), mid: C(0x0e141d), rock: C(0x121a26), snow: C(0x1d2836), snowAt: 0.7, clear: 0.75 },
  };
  const T = TH[WORLD.map] || ALP; if (T.open) return;
  const Hmax = Math.max(T.H[1], T.H[2]);
  const ridge = (x, z, f, ox) => 1 - Math.abs(vnoise(x * f + ox, z * f - ox * 0.7) * 2 - 1);
  const SV = [0, 22, 55, 100, 160, 240, 340, 460, 600, 760, 940, 1140, 1360, 1600, 1850, 2080], NA = 192, NR = SV.length;
  // the height of the land beyond the border, s metres out from it along the direction (ux, uz)
  function beyondH(x, z, s, h0) {
    if (T.isles) {   // open ocean: a few far islands, and one big volcano
      const n = vnoise(x * 0.0016 + 7, z * 0.0016 - 4), isl = smooth(0.6, 0.78, n) * smooth(340, 620, s) * (1 - smooth(1500, 1950, s));
      let h = -14 + isl * (30 + ridge(x, z, 0.004, 3) * T.H[1]);
      if (T.cone) { const K = T.cone, cx = Math.cos(K.a) * (HALF + K.s), cz = Math.sin(K.a) * (HALF + K.s), d = Math.hypot(x - cx, z - cz); if (d < K.r) { const c = Math.pow(1 - d / K.r, 1.35) * K.h; h = Math.max(h, d < K.r * 0.09 ? K.h * 0.82 - (K.r * 0.09 - d) * 0.8 : Math.min(c, K.h * 0.82)); } }
      return h;
    }
    const land = T.land ? T.land(x, z) : 1;
    const big = 0.55 + 0.45 * vnoise(x * 0.0011 + 3, z * 0.0011 - 8);             // some stretches of the range stand taller than others
    let amp;
    const near = Math.min(T.H[0], 12);   // the first 300 m stay low: a plane that overshoots the border has to turn back over open ground, not through a hillside
    if (s < 300) amp = lerp(0, near, smooth(0, 110, s));
    else if (s < 720) amp = lerp(near, T.H[1], smooth(300, 720, s));
    else if (s < 1250) amp = lerp(T.H[1], T.H[1] * 0.62, smooth(720, 1250, s));
    else amp = lerp(T.H[1] * 0.62, T.H[2], smooth(1250, 1750, s)) * (1 - 0.55 * smooth(1850, 2080, s));
    let h;
    if (T.mesa) {   // flat-topped mesas and buttes standing on a sandy plain
      const m = smooth(0.5, 0.58, vnoise(x * 0.0042 + 11, z * 0.0042 + 5)) * smooth(300, 460, s);
      h = (T.base || 8) + vnoise(x * 0.01, z * 0.01) * 10 + m * amp * (0.7 + 0.3 * vnoise(x * 0.002, z * 0.002 + 9)) + smooth(1250, 1800, s) * ridge(x, z, 0.0022, 5) * T.H[2] * 0.8;
    } else if (T.flat) h = 2 + vnoise(x * 0.006, z * 0.006) * amp;
    else h = amp * big * (0.22 + 0.78 * Math.pow(ridge(x, z, 0.0034, 5) * 0.72 + ridge(x, z, 0.011, 9) * 0.28, 1.5)) + vnoise(x * 0.03, z * 0.03) * 6 * smooth(0, 200, s);
    if (T.sink) h = lerp(h, T.sink + h, smooth(40, 260, s)) * 1 + (s < 600 ? 0 : 0);   // the snow map sits on a mountain top: the land falls away, then far ranges rise
    h = lerp(h0, h, smooth(0, 90, s));                                              // joins the map's own border hills
    return lerp(-10, h, land);
  }
  const pts = new Float32Array(NA * NR * 3), sun = SUN_DIR;
  for (let i = 0; i < NA; i++) {
    const a = i / NA * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a), b = HALF / Math.max(Math.abs(ux), Math.abs(uz)) - 2;
    const h0 = T.isles ? -14 : heightAt(clamp(ux * b, -HALF + 2, HALF - 2), clamp(uz * b, -HALF + 2, HALF - 2)) - 0.6;
    for (let j = 0; j < NR; j++) { const r = b + SV[j], x = ux * r, z = uz * r, k = (i * NR + j) * 3; pts[k] = x; pts[k + 1] = beyondH(x, z, SV[j], h0); pts[k + 2] = z; }
  }
  const P = (i, j) => (((i + NA) % NA) * NR + clamp(j, 0, NR - 1)) * 3, pos = [], col = [], cA = new THREE.Color(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const colour = (k, out) => {   // what the land is made of at this corner, lit by the sun
    const y = pts[k + 1], hn = clamp(y / Hmax, 0, 1); n.set(0, 0, 0);
    out.copy(T.low).lerp(T.mid, smooth(0.04, 0.26, hn));
    return hn;
  };
  const tri = (ka, kb, kc) => {
    e1.set(pts[kb] - pts[ka], pts[kb + 1] - pts[ka + 1], pts[kb + 2] - pts[ka + 2]); e2.set(pts[kc] - pts[ka], pts[kc + 1] - pts[ka + 1], pts[kc + 2] - pts[ka + 2]); n.crossVectors(e1, e2).normalize(); if (n.y < 0) n.negate();
    const steep = 1 - n.y, shade = clamp(0.5 + 0.62 * Math.max(0, n.dot(sun)) + 0.1 * n.y, 0.35, 1.18);
    for (const k of [ka, kb, kc]) {
      const y = pts[k + 1], hn = clamp(y / Hmax, 0, 1); cA.copy(T.low).lerp(T.mid, smooth(0.04, 0.26, hn));
      if (T.mesa) { cA.lerp(T.rock, smooth(0.1, 0.35, steep) * (0.55 + 0.45 * Math.sin(y * 0.16))); if (steep < 0.06 && y > 30) cA.lerp(T.top, 0.7); }
      else if (T.isles) { cA.copy(T.low).lerp(T.mid, smooth(2, 9, y)).lerp(T.rock, smooth(0.25, 0.6, hn) + smooth(0.3, 0.6, steep) * 0.5); if (y < 0) cA.setRGB(0.16, 0.42, 0.55); }
      else { cA.lerp(T.rock, clamp(smooth(0.28, 0.55, hn) + smooth(0.25, 0.55, steep) * 0.7, 0, 1)); if (T.snow) cA.lerp(T.snow, smooth(T.snowAt, T.snowAt + 0.16, hn) * (1 - smooth(0.45, 0.8, steep) * 0.7)); }
      pos.push(pts[k], pts[k + 1], pts[k + 2]); col.push(cA.r * shade, cA.g * shade, cA.b * shade);
    }
  };
  for (let i = 0; i < NA; i++) for (let j = 0; j < NR - 1; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1); tri(a, c, b); tri(b, c, d); }
  // a far skyline: towers on the plain round Houston, the broken shell of the city round Berlin
  const box = (x, z, w, d, y0, h, c, lit) => {
    const X = [x - w / 2, x + w / 2], Z = [z - d / 2, z + d / 2], Y = [y0, y0 + h], f = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, s) => { for (const v of [[ax, ay, az], [bx, by, bz], [cx, cy, cz], [ax, ay, az], [cx, cy, cz], [dx, dy, dz]]) { pos.push(v[0], v[1], v[2]); col.push(c.r * s, c.g * s, c.b * s); } };
    f(X[0], Y[0], Z[1], X[1], Y[0], Z[1], X[1], Y[1], Z[1], X[0], Y[1], Z[1], 0.82 * lit); f(X[1], Y[0], Z[0], X[0], Y[0], Z[0], X[0], Y[1], Z[0], X[1], Y[1], Z[0], 0.6 * lit);
    f(X[1], Y[0], Z[1], X[1], Y[0], Z[0], X[1], Y[1], Z[0], X[1], Y[1], Z[1], lit); f(X[0], Y[0], Z[0], X[0], Y[0], Z[1], X[0], Y[1], Z[1], X[0], Y[1], Z[0], 0.68 * lit); f(X[0], Y[1], Z[1], X[1], Y[1], Z[1], X[1], Y[1], Z[0], X[0], Y[1], Z[0], 1.05 * lit);
  };
  let seed = 90210; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // the same skyline on every computer
  if (T.city === 'towers') {
    const glass = [C(0x6f8fa8), C(0x8aa0b0), C(0x5a7488), C(0xa7b4bd), C(0x4d6a80)];
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.35, r = HALF * 1.5 + 420 + rnd() * 900, cx = Math.cos(a) * r, cz = Math.sin(a) * r, nT = 5 + Math.floor(rnd() * 8);
      for (let t = 0; t < nT; t++) { const w = 26 + rnd() * 30, h = 60 + rnd() * rnd() * 230; box(cx + (rnd() - 0.5) * 260, cz + (rnd() - 0.5) * 260, w, w * (0.7 + rnd() * 0.6), 0, h, glass[Math.floor(rnd() * glass.length)], 1); } }
    for (let k = 0; k < 150; k++) { const a = rnd() * Math.PI * 2, r = HALF * 1.45 + 60 + rnd() * 1200; box(Math.cos(a) * r, Math.sin(a) * r, 30 + rnd() * 50, 30 + rnd() * 50, 0, 8 + rnd() * 22, C(0x9a9c98), 0.95); }
  } else if (T.city === 'ruin') {
    const brick = [C(0x5c4e44), C(0x685c50), C(0x50463e), C(0x74685c)];
    for (let k = 0; k < 230; k++) { const a = rnd() * Math.PI * 2, s = 60 + rnd() * rnd() * 900, b = HALF / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r = b + s, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 18 + rnd() * 26, d = 18 + rnd() * 26, h = 14 + rnd() * 34, y0 = beyondH(x, z, s, 2) - 6, c = brick[Math.floor(rnd() * 4)];
      box(x, z, w, d, y0, h, c, 1); if (rnd() < 0.6) box(x + w * 0.22, z - d * 0.2, w * 0.5, d * 0.55, y0 + h, 6 + rnd() * 16, c, 0.9);   // a jagged stump of an upper floor
      if (rnd() < 0.08) box(x, z, 5, 5, y0 + h, 30 + rnd() * 30, C(0x48403a), 1); }                                                          // a chimney or a spire still standing
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const fog = scene.fog, exp = !!fog.isFogExp2;
  const mat = new THREE.ShaderMaterial({
    fog: false, vertexColors: true, side: THREE.DoubleSide,
    uniforms: { hor: { value: fog.color }, hn: { value: exp ? 60 : (fog.near || 100) * 1.2 }, hf: { value: exp ? 900 : (fog.far || 520) * 1.7 }, clear: { value: T.clear }, h0: { value: 8 }, h1: { value: Math.max(Hmax * 0.5, 40) } },
    vertexShader: 'varying vec3 vC, vW; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    // haze by the real distance from your eye: thick down low, thinner up high, so far peaks stand clear above it
    // (far high ground fades towards a deeper, bluer air colour rather than the bright horizon, as real ranges do)
    fragmentShader: 'uniform vec3 hor; uniform float hn, hf, clear, h0, h1; varying vec3 vC, vW; void main(){ float up = smoothstep(h0, h1, vW.y), hz = smoothstep(hn, hf, distance(vW, cameraPosition)) * (1.0 - clear * up); gl_FragColor = vec4(mix(vC, mix(hor, hor * vec3(0.66, 0.76, 0.9), up), hz), 1.0); }',
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => { }; m.userData.noFogCull = true; m.userData.kept = true; m.userData.settleSkip = true; m.matrixAutoUpdate = false; scene.add(m); GRAND.mesh = m; GRAND.tris = pos.length / 9;
  for (const nm of ['outerRing', 'outerSkirt']) { const o = scene.getObjectByName(nm); if (o) o.visible = false; }   // the old flat ring and wall that hid the edge
  if (camera.far < 4400) { camera.far = 4400; camera.updateProjectionMatrix(); }
})();
