// ===================== cockpits.js : a real cockpit for every aircraft =====================
// Each aircraft has its own cockpit, laid out like the real one: the right screens and dials in the right places,
// the right stick (centre or side), the right canopy frame and head-up display. The instrument panel is painted
// once onto a canvas (one draw call), and a few of its screens and dials are live: they are repainted a few times
// a second from the plane's real speed, height, heading, attitude, throttle and the aircraft around you.

const CK = { eye: new THREE.Vector3(0, 1.6, -0.3), S: null, n: 0, defs: {}, GY: 1.4 };

// ---------- the 2D toolkit the panels are painted with (1 pixel is about 1 mm) ----------
function ckFont(c, s, w) { c.font = `${w || 600} ${Math.max(6, s)}px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif`; }
function ckRR(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function ckPlate(c, x, y, w, h, col, r) {   // a panel plate with a lit top edge, a shadowed bottom edge and screws
  c.fillStyle = col; ckRR(c, x, y, w, h, r === undefined ? 6 : r); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4, y + 1.5); c.lineTo(x + w - 4, y + 1.5); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.moveTo(x + 4, y + h - 1); c.lineTo(x + w - 4, y + h - 1); c.stroke();
  if (w > 50 && h > 30) { c.fillStyle = 'rgba(0,0,0,0.5)'; for (const [sx, sy] of [[5, 5], [w - 5, 5], [5, h - 5], [w - 5, h - 5]]) { c.beginPath(); c.arc(x + sx, y + sy, 1.8, 0, 7); c.fill(); } }
}
function ckLabel(c, t, x, y, s, col, al) { ckFont(c, s || 9, 700); c.fillStyle = col || '#d6d8d4'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }
function ckLamp(c, x, y, w, h, t, col, on) {   // a warning light with its caption
  c.fillStyle = on ? col : '#1c1d1f'; ckRR(c, x, y, w, h, 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1; c.stroke();
  if (t) ckLabel(c, t, x + w / 2, y + h / 2 + 0.5, Math.min(h * 0.62, w / (t.length * 0.62)), on ? '#101010' : col);
}
function ckBtn(c, x, y, w, h, t, col) { c.fillStyle = col || '#55595f'; ckRR(c, x, y, w, h, 2.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 1.5, y + 1, w - 3, 1.5); if (t) ckLabel(c, t, x + w / 2, y + h / 2 + 0.5, Math.min(h * 0.6, w / (t.length * 0.66)), '#f0f0ea'); }
function ckKnob(c, x, y, r, col) { c.fillStyle = '#0b0b0c'; c.beginPath(); c.arc(x, y, r * 1.2, 0, 7); c.fill(); c.fillStyle = col || '#3d4045'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#e6e6e0'; c.lineWidth = Math.max(1, r * 0.18); c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.5, y - r * 0.8); c.stroke(); }
function ckSwitch(c, x, y, up, col) { c.fillStyle = '#0b0b0c'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.strokeStyle = col || '#c9ccd0'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + (up ? -8 : 8)); c.stroke(); c.lineCap = 'butt'; }
function ckSwitches(c, x, y, n, dx, lab) { for (let i = 0; i < n; i++) { ckSwitch(c, x + i * dx, y, (i * 7 + n) % 3 !== 0); if (lab && lab[i]) ckLabel(c, lab[i], x + i * dx, y + 17, 7, '#b9bcb8'); } }
function ckLcd(c, x, y, w, h, lines, col, s) {   // a small text display
  c.fillStyle = '#060a07'; ckRR(c, x, y, w, h, 3); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1; c.stroke();
  const n = lines.length, fs = s || Math.min(h / n * 0.74, 15); ckFont(c, fs, 700); c.fillStyle = col || '#7dff9a'; c.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const L = lines[i]; if (Array.isArray(L)) { c.textAlign = 'left'; c.fillText(L[0], x + 5, y + h * (i + 0.5) / n + 0.5); c.textAlign = 'right'; c.fillText(L[1], x + w - 5, y + h * (i + 0.5) / n + 0.5); } else { c.textAlign = 'center'; c.fillText(L, x + w / 2, y + h * (i + 0.5) / n + 0.5); } }
}
function ckKeypad(c, x, y, cols, rows, bw, bh, gap, keys, col) { let k = 0; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) ckBtn(c, x + i * (bw + gap), y + j * (bh + gap), bw, bh, keys ? keys[k++] : '', col); }
function ckHandle(c, x, y, len, kind) {   // the landing gear handle (a little wheel on a lever) or the arrestor hook handle
  c.strokeStyle = '#8a8d92'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke(); c.lineCap = 'butt';
  if (kind === 'hook') { c.strokeStyle = '#e8c020'; c.lineWidth = 8; c.beginPath(); c.arc(x - 9, y, 9, -0.2, Math.PI); c.stroke(); c.strokeStyle = '#151515'; c.lineWidth = 2; for (let a = 0.2; a < 3; a += 0.7) { c.beginPath(); c.arc(x - 9, y, 9, a, a + 0.3); c.stroke(); } }
  else { c.fillStyle = '#d8dadc'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.fillStyle = '#c0221c'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
}
// a screen with its bezel and the ring of push buttons round it. returns the rectangle of the glass
function ckMfd(c, x, y, w, h, o) {
  o = o || {}; const b = o.b === undefined ? Math.round(Math.min(w, h) * 0.115) : o.b, n = o.btn === undefined ? 5 : o.btn;
  c.fillStyle = o.bez || '#1c1e22'; ckRR(c, x, y, w, h, o.r === undefined ? 9 : o.r); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1.6; ckRR(c, x + 1, y + 1, w - 2, h - 2, o.r === undefined ? 9 : o.r); c.stroke();
  const r = { x: x + b, y: y + b, w: w - 2 * b, h: h - 2 * b };
  if (n) { c.fillStyle = o.btnCol || '#565a61'; const bl = Math.min(13, r.w / n * 0.6), bt = b * 0.5; for (let i = 0; i < n; i++) { const tx = r.x + r.w * (i + 0.5) / n - bl / 2, ty = r.y + r.h * (i + 0.5) / n - bl / 2; c.fillRect(tx, y + b * 0.22, bl, bt); c.fillRect(tx, y + h - b * 0.72, bl, bt); c.fillRect(x + b * 0.22, ty, bt, bl); c.fillRect(x + w - b * 0.72, ty, bt, bl); } }
  c.fillStyle = o.bg || '#030a06'; c.fillRect(r.x, r.y, r.w, r.h);
  return r;
}
function ckClip(c, r, f) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); c.translate(r.x, r.y); f(r.w, r.h); c.restore(); }
function ckGlare(c, r) { const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.35, 'rgba(255,255,255,0.0)'); c.fillStyle = g; c.fillRect(r.x, r.y, r.w, r.h); }

// ---------- pages a screen can show. S is the live state of the plane (see ckState) ----------
// attack radar: a square scope with a sweeping beam and a brick for every aircraft ahead of you
function pgRadar(c, r, col, S, title) {
  ckClip(c, r, (w, h) => {
    const x0 = w * 0.09, y0 = h * 0.1, sw = w * 0.82, sh = h * 0.8; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1, w / 120);
    c.globalAlpha = 0.35; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(x0 + sw * i / 4, y0); c.lineTo(x0 + sw * i / 4, y0 + sh); c.moveTo(x0, y0 + sh * i / 4); c.lineTo(x0 + sw, y0 + sh * i / 4); } c.stroke();
    c.globalAlpha = 1; c.strokeRect(x0, y0, sw, sh);
    const sx = x0 + sw * (0.5 + 0.47 * Math.sin(S.t * 1.9)); c.globalAlpha = 0.7; c.beginPath(); c.moveTo(sx, y0); c.lineTo(sx, y0 + sh); c.stroke(); c.globalAlpha = 1;
    for (const k of S.con) { const az = Math.atan2(k.r, k.f), rg = Math.hypot(k.r, k.f) / 3000; if (k.f <= 0 || Math.abs(az) > 1.05 || rg > 1) continue; const bx = x0 + sw * (0.5 + az / 2.1), by = y0 + sh * (1 - rg); if (k.foe) { c.fillRect(bx - w * 0.03, by - h * 0.012, w * 0.06, h * 0.03); } else { c.beginPath(); c.arc(bx, by, w * 0.022, 0, 7); c.stroke(); } }
    ckFont(c, h * 0.08, 700); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(title || 'RWS', w * 0.03, h * 0.05); c.textAlign = 'right'; c.fillText('40', w * 0.98, h * 0.05); c.textAlign = 'center'; c.fillText(String(Math.round(S.hdg / 10) * 10).padStart(3, '0'), w / 2, h * 0.95);
  });
}
// top-down picture of the sky round you: you in the middle, friends as circles, enemies as red triangles
function pgTsd(c, r, S, o) {
  o = o || {}; ckClip(c, r, (w, h) => {
    const cx = w / 2, cy = h * 0.62, R = Math.min(w * 0.46, h * 0.56), rng = o.rng || 3500;
    c.strokeStyle = o.ring || '#3fae6a'; c.lineWidth = Math.max(1, w / 150); c.globalAlpha = 0.7; for (const f of [0.5, 1]) { c.beginPath(); c.arc(cx, cy, R * f, 0, 7); c.stroke(); } c.globalAlpha = 1;
    c.save(); c.translate(cx, cy); c.rotate(S.yaw); ckFont(c, h * 0.075, 700); c.fillStyle = o.ring || '#3fae6a'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, a] of [['N', 0], ['E', 1.5708], ['S', 3.1416], ['W', 4.7124]]) c.fillText(t, Math.sin(a) * R * 1.1, -Math.cos(a) * R * 1.1); c.restore();
    for (const k of S.con) { const d = Math.hypot(k.r, k.f); if (d > rng) continue; const bx = cx + k.r / rng * R, by = cy - k.f / rng * R, s = Math.max(3, w * 0.03); if (k.foe) { c.fillStyle = o.foe || '#ff4a3a'; c.beginPath(); c.moveTo(bx, by - s); c.lineTo(bx + s, by + s); c.lineTo(bx - s, by + s); c.closePath(); c.fill(); } else { c.strokeStyle = o.friend || '#5ad0ff'; c.lineWidth = Math.max(1.2, w / 90); c.beginPath(); c.arc(bx, by, s * 0.85, 0, 7); c.stroke(); } }
    c.strokeStyle = o.own || '#ffffff'; c.lineWidth = Math.max(1.5, w / 80); const s = w * 0.045; c.beginPath(); c.moveTo(cx, cy - s * 1.4); c.lineTo(cx, cy + s); c.moveTo(cx - s, cy); c.lineTo(cx + s, cy); c.moveTo(cx - s * 0.5, cy + s); c.lineTo(cx + s * 0.5, cy + s); c.stroke();
    if (o.title) { ckFont(c, h * 0.075, 700); c.fillStyle = o.ring || '#3fae6a'; c.textAlign = 'left'; c.fillText(o.title, w * 0.03, h * 0.06); }
  });
}
// colour moving map: the real ground under you, turning as you turn, with your track ahead
const _ckMapC = new Map();
function ckMapCol(i, j, cell) { const k = i * 4099 + j; let v = _ckMapC.get(k); if (v === undefined) { if (_ckMapC.size > 6000) _ckMapC.clear(); const hh = ckGround(i * cell, j * cell); v = hh < 0.4 ? '#1d4d86' : hh < 12 ? '#4f8a3c' : hh < 30 ? '#6f9444' : hh < 60 ? '#9a9258' : hh < 110 ? '#a08a66' : '#d8d8d0'; _ckMapC.set(k, v); } return v; }
function pgMap(c, r, S, o) {
  o = o || {}; ckClip(c, r, (w, h) => {
    const cell = 160, cx = w / 2, cy = h * 0.64, px = w / 11, N = 9;
    c.fillStyle = '#0a1420'; c.fillRect(0, 0, w, h);
    c.save(); c.translate(cx, cy); c.rotate(S.yaw);
    const bx = Math.round(S.x / cell), bz = Math.round(S.z / cell), ox = (bx * cell - S.x) / cell * px, oz = (bz * cell - S.z) / cell * px;
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { if (i * i + j * j > N * N + 2) continue; c.fillStyle = ckMapCol(bx + i, bz + j, cell); c.fillRect(ox + i * px - px / 2 - 0.5, oz + j * px - px / 2 - 0.5, px + 1, px + 1); }
    c.restore();
    c.strokeStyle = o.ink || '#101010'; c.lineWidth = Math.max(1, w / 130); c.beginPath(); c.arc(cx, cy, w * 0.3, 0, 7); c.stroke(); c.setLineDash([w * 0.03, w * 0.03]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, 0); c.stroke(); c.setLineDash([]);
    for (const k of S.con) { const bx2 = cx + k.r / cell * px, by2 = cy - k.f / cell * px; c.fillStyle = k.foe ? '#ff3a2a' : '#30a0ff'; c.fillRect(bx2 - w * 0.02, by2 - w * 0.02, w * 0.04, w * 0.04); }
    c.fillStyle = '#ffffff'; c.strokeStyle = '#101010'; const s = w * 0.05; c.beginPath(); c.moveTo(cx, cy - s * 1.3); c.lineTo(cx + s * 0.8, cy + s); c.lineTo(cx, cy + s * 0.5); c.lineTo(cx - s * 0.8, cy + s); c.closePath(); c.fill(); c.stroke();
    ckFont(c, h * 0.085, 800); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Math.round(S.hdg)).padStart(3, '0') + '\u00b0', cx, h * 0.07);
  });
}
function ckGround(x, z) { try { return typeof heightAt === 'function' ? heightAt(x, z) - (typeof WATER_Y === 'number' ? WATER_Y : 0) : 10; } catch (e) { return 10; } }
// attitude: sky above, ground below, turning and sliding as the plane banks and pitches
function pgAdi(c, r, S, o) {
  o = o || {}; ckClip(c, r, (w, h) => {
    const k = h / 1.3; c.save(); c.translate(w / 2, h / 2); c.rotate(S.roll); c.translate(0, S.pitch * k);
    if (o.mono) { c.strokeStyle = o.mono; c.fillStyle = o.mono; }
    else { c.fillStyle = o.sky || '#2f7fd0'; c.fillRect(-w * 2, -h * 4, w * 4, h * 4); c.fillStyle = o.gnd || '#7a5230'; c.fillRect(-w * 2, 0, w * 4, h * 4); c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; }
    c.lineWidth = Math.max(1.2, w / 90); c.beginPath(); c.moveTo(-w * 2, 0); c.lineTo(w * 2, 0); c.stroke();
    ckFont(c, h * 0.075, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = -60; d <= 60; d += 10) { if (!d) continue; const y = -d * Math.PI / 180 * k, l = w * (d % 20 ? 0.09 : 0.16); c.beginPath(); c.moveTo(-l, y); c.lineTo(l, y); c.stroke(); if (d % 20 === 0) { c.fillText(Math.abs(d), -l - w * 0.07, y); c.fillText(Math.abs(d), l + w * 0.07, y); } }
    c.restore();
    c.strokeStyle = o.sym || '#ffd23a'; c.lineWidth = Math.max(2, w / 45); c.beginPath(); c.moveTo(w * 0.24, h / 2); c.lineTo(w * 0.42, h / 2); c.lineTo(w * 0.5, h * 0.56); c.lineTo(w * 0.58, h / 2); c.lineTo(w * 0.76, h / 2); c.stroke();
    if (o.tapes) { ckFont(c, h * 0.085, 800); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, h * 0.42, w * 0.2, h * 0.16); c.fillRect(w * 0.78, h * 0.42, w * 0.22, h * 0.16); c.fillStyle = o.tapes; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.round(S.spd), w * 0.1, h * 0.5); c.fillText(Math.round(S.alt), w * 0.89, h * 0.5); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(w * 0.38, 0, w * 0.24, h * 0.11); c.fillStyle = o.tapes; c.fillText(String(Math.round(S.hdg)).padStart(3, '0'), w / 2, h * 0.06); }
  });
}
// engines: one dial each with the percent under it, then fuel and nozzles
function pgEng(c, r, S, o) {
  o = o || {}; const col = o.col || '#7dff9a', n = o.n || 2; ckClip(c, r, (w, h) => {
    const rpm = 0.62 + 0.38 * S.thr, R = Math.min(w / (n * 2.5), h * 0.2); c.lineWidth = Math.max(1.5, w / 70); ckFont(c, h * 0.09, 800); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < n; i++) { const cx = w * (i + 0.5) / n, cy = h * 0.3; c.strokeStyle = col; c.globalAlpha = 0.5; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * 2.25); c.stroke(); c.globalAlpha = 1; c.strokeStyle = S.ab ? '#ffb030' : col; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * rpm)); c.stroke(); const a = Math.PI * (0.75 + 1.5 * rpm); c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9); c.stroke(); c.fillStyle = col; c.fillText(Math.round(rpm * 100), cx, cy + R * 1.45); }
    ckFont(c, h * 0.075, 700); c.fillStyle = col; c.textAlign = 'left'; const rows = [['RPM %', ''], ['TEMP', Math.round(380 + 520 * S.thr)], ['FUEL', Math.round(4200 + 5200 * (S.fuel === undefined ? 0.8 : S.fuel))], ['NOZ', S.ab ? 'OPEN' : Math.round(20 + 50 * S.thr) + '%'], ['HULL', Math.round(S.hp * 100) + '%']];
    for (let i = 1; i < rows.length; i++) { const y = h * (0.56 + i * 0.1); c.textAlign = 'left'; c.fillText(rows[i][0], w * 0.08, y); c.textAlign = 'right'; c.fillText(rows[i][1], w * 0.92, y); }
    if (o.title) { ckFont(c, h * 0.075, 700); c.textAlign = 'left'; c.fillText(o.title, w * 0.03, h * 0.06); }
  });
}
// weapon stations: the plane seen from above with a box under each pylon
function pgStores(c, r, col, S, o) {
  o = o || {}; ckClip(c, r, (w, h) => {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1.2, w / 100); const cx = w / 2;
    c.beginPath(); c.moveTo(cx, h * 0.1); c.lineTo(cx + w * 0.06, h * 0.3); c.lineTo(cx + w * 0.42, h * 0.52); c.lineTo(cx + w * 0.42, h * 0.6); c.lineTo(cx + w * 0.07, h * 0.56); c.lineTo(cx + w * 0.06, h * 0.72); c.lineTo(cx + w * 0.2, h * 0.82); c.lineTo(cx, h * 0.8); c.lineTo(cx - w * 0.2, h * 0.82); c.lineTo(cx - w * 0.06, h * 0.72); c.lineTo(cx - w * 0.07, h * 0.56); c.lineTo(cx - w * 0.42, h * 0.6); c.lineTo(cx - w * 0.42, h * 0.52); c.lineTo(cx - w * 0.06, h * 0.3); c.closePath(); c.stroke();
    ckFont(c, h * 0.07, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; const st = o.st || ['9X', '120', 'GBU', 'GBU', '120', '9X'];
    for (let i = 0; i < st.length; i++) { const x = w * (0.1 + 0.8 * i / (st.length - 1)), y = h * (0.66 + 0.1 * Math.abs(i - (st.length - 1) / 2) / st.length); c.strokeRect(x - w * 0.06, y, w * 0.12, h * 0.1); c.fillText(st[i], x, y + h * 0.055); }
    c.textAlign = 'left'; c.fillText(o.title || 'STORES', w * 0.03, h * 0.06); c.textAlign = 'right'; c.fillText('GUN ' + (o.gun || 578), w * 0.97, h * 0.06); c.textAlign = 'center'; c.fillText(S && S.bombs !== undefined ? 'RDY ' + S.bombs : 'RDY', cx, h * 0.94);
  });
}
// compass rose that turns with the plane
function pgHsi(c, r, S, o) {
  o = o || {}; const col = o.col || '#7dff9a'; ckClip(c, r, (w, h) => {
    const cx = w / 2, cy = h * 0.54, R = Math.min(w, h) * 0.4; c.save(); c.translate(cx, cy); c.rotate(S.yaw); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1, w / 120); ckFont(c, R * 0.2, 800); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 10) { const a = d * Math.PI / 180, l = d % 30 ? 0.08 : 0.15; c.beginPath(); c.moveTo(Math.sin(a) * R, -Math.cos(a) * R); c.lineTo(Math.sin(a) * R * (1 - l), -Math.cos(a) * R * (1 - l)); c.stroke(); if (d % 90 === 0) c.fillText('NESW'[d / 90], Math.sin(a) * R * 0.7, -Math.cos(a) * R * 0.7); else if (d % 30 === 0) c.fillText(d / 10, Math.sin(a) * R * 0.72, -Math.cos(a) * R * 0.72); }
    c.strokeStyle = o.crs || '#ff70d0'; c.lineWidth = Math.max(1.5, w / 80); c.beginPath(); c.moveTo(0, -R * 0.9); c.lineTo(0, R * 0.9); c.stroke(); c.restore();
    c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.5, w / 70); c.beginPath(); c.moveTo(cx, cy - R * 0.22); c.lineTo(cx, cy + R * 0.2); c.moveTo(cx - R * 0.2, cy); c.lineTo(cx + R * 0.2, cy); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - R * 1.02); c.lineTo(cx - R * 0.07, cy - R * 1.16); c.lineTo(cx + R * 0.07, cy - R * 1.16); c.fill();
    ckFont(c, h * 0.085, 800); c.textAlign = 'left'; c.fillText(String(Math.round(S.hdg)).padStart(3, '0') + '°', w * 0.04, h * 0.07); c.textAlign = 'right'; c.fillText(Math.round(S.spd) + ' KM/H', w * 0.96, h * 0.07);
  });
}
// a sensor picture: grey sky and ground with a tracking gate
function pgFlir(c, r, S, o) {
  o = o || {}; ckClip(c, r, (w, h) => {
    c.save(); c.translate(w / 2, h / 2); c.rotate(S.roll); c.translate(0, S.pitch * h * 0.9 + h * 0.12); const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#30363a'); g.addColorStop(1, '#8e979c'); c.fillStyle = g; c.fillRect(-w * 2, -h * 3, w * 4, h * 3); const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#5d6a5f'); g2.addColorStop(1, '#2a302b'); c.fillStyle = g2; c.fillRect(-w * 2, 0, w * 4, h * 3);
    c.fillStyle = 'rgba(210,220,210,0.5)'; for (let i = 0; i < 9; i++) c.fillRect(((i * 73) % 200 - 100) / 100 * w, (((i * 37) % 90) / 100 + 0.06) * h, w * 0.08, h * 0.03); c.restore();
    c.strokeStyle = o.col || '#e8ffe8'; c.lineWidth = Math.max(1, w / 110); const s = w * 0.1; c.strokeRect(w / 2 - s, h / 2 - s, s * 2, s * 2); c.beginPath(); c.moveTo(w / 2 - s * 2.4, h / 2); c.lineTo(w / 2 - s, h / 2); c.moveTo(w / 2 + s, h / 2); c.lineTo(w / 2 + s * 2.4, h / 2); c.moveTo(w / 2, h / 2 - s * 2.4); c.lineTo(w / 2, h / 2 - s); c.moveTo(w / 2, h / 2 + s); c.lineTo(w / 2, h / 2 + s * 2.4); c.stroke();
    ckFont(c, h * 0.075, 700); c.fillStyle = o.col || '#e8ffe8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(o.title || 'TGT IR', w * 0.03, h * 0.06); c.textAlign = 'right'; c.fillText('WHOT', w * 0.97, h * 0.06);
  });
}
function pgText(c, r, col, lines, s) { ckClip(c, r, (w, h) => { ckFont(c, s || h / (lines.length + 1) * 0.72, 700); c.fillStyle = col; c.textBaseline = 'middle'; for (let i = 0; i < lines.length; i++) { const L = lines[i], y = h * (i + 1) / (lines.length + 1); if (Array.isArray(L)) { c.textAlign = 'left'; c.fillText(L[0], w * 0.06, y); c.textAlign = 'right'; c.fillText(L[1], w * 0.94, y); } else { c.textAlign = 'center'; c.fillText(L, w / 2, y); } } }); }

// ---------- round dials ----------
function ckNeedle(c, cx, cy, len, a, col, wd) { c.strokeStyle = col || '#f4f4ee'; c.lineWidth = wd || 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - Math.cos(a) * len * 0.18, cy - Math.sin(a) * len * 0.18); c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); c.stroke(); c.lineCap = 'butt'; }
function ckDial(c, cx, cy, R, o) {
  o = o || {}; const a0 = o.a0 === undefined ? -Math.PI * 1.25 : o.a0, a1 = o.a1 === undefined ? Math.PI * 0.25 : o.a1, n = o.n || 10, ink = o.ink || '#ecece4';
  c.fillStyle = o.rim || '#08090a'; c.beginPath(); c.arc(cx, cy, R * 1.14, 0, 7); c.fill(); c.strokeStyle = o.rimHi || 'rgba(255,255,255,0.20)'; c.lineWidth = 1.4; c.beginPath(); c.arc(cx, cy, R * 1.14, 0, 7); c.stroke();
  c.fillStyle = o.face || '#111214'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  if (o.arc) for (const [f0, f1, col] of o.arc) { c.strokeStyle = col; c.lineWidth = R * 0.09; c.beginPath(); c.arc(cx, cy, R * 0.93, a0 + (a1 - a0) * f0, a0 + (a1 - a0) * f1); c.stroke(); }
  c.strokeStyle = ink; for (let i = 0; i <= n * 2; i++) { const a = a0 + (a1 - a0) * i / (n * 2), l = i % 2 ? 0.1 : 0.2; c.lineWidth = i % 2 ? 1 : Math.max(1.4, R * 0.05); c.beginPath(); c.moveTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95); c.lineTo(cx + Math.cos(a) * R * (0.95 - l), cy + Math.sin(a) * R * (0.95 - l)); c.stroke(); }
  if (o.nums && R > 17) { ckFont(c, R * 0.26, 800); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; const st = o.step || 2; for (let i = 0; i <= n; i += st) { if (o.full && i === n) break; const a = a0 + (a1 - a0) * i / n; c.fillText(o.nums(i), cx + Math.cos(a) * R * 0.56, cy + Math.sin(a) * R * 0.56); } }
  if (o.label && R > 15) { ckFont(c, R * 0.2, 700); c.fillStyle = o.lab || '#bdbdb4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.label, cx, cy + R * (o.ly === undefined ? 0.34 : o.ly)); }
  if (o.v2 !== undefined) ckNeedle(c, cx, cy, R * 0.5, a0 + (a1 - a0) * o.v2, o.nc || '#f4f4ee', Math.max(2.5, R * 0.1));
  if (o.v !== undefined) ckNeedle(c, cx, cy, R * 0.82, a0 + (a1 - a0) * Math.max(0, Math.min(1, o.v)), o.nc || '#f4f4ee', Math.max(1.8, R * 0.06));
  c.fillStyle = '#34363a'; c.beginPath(); c.arc(cx, cy, R * 0.1, 0, 7); c.fill();
}
const CKA = { full: { a0: -Math.PI / 2, a1: Math.PI * 1.5, full: true } };
function dAsi(c, x, y, R, S, o) { ckDial(c, x, y, R, Object.assign({ n: 8, step: 1, nums: i => i * (o && o.max ? o.max / 8 : 100), v: S.spd / (o && o.max ? o.max : 800), label: (o && o.unit) || 'KM/H', a0: -Math.PI * 1.4, a1: Math.PI * 0.4, arc: [[0.12, 0.7, '#2fae4a'], [0.7, 0.86, '#e6c020'], [0.86, 1, '#d83a2a']] }, o)); }
function dAlt(c, x, y, R, S, o) { ckDial(c, x, y, R, Object.assign({ n: 10, step: 1, nums: i => i, v: (S.asl / 1000) % 1, v2: (S.asl / 10000) % 1, label: 'ALT', ly: 0.3 }, CKA.full, o)); }
function dVsi(c, x, y, R, S, o) { ckDial(c, x, y, R, Object.assign({ n: 8, step: 2, nums: i => Math.abs(i - 4), v: 0.5 + Math.max(-0.5, Math.min(0.5, S.vs / 60)), label: 'CLIMB', a0: Math.PI * 0.1, a1: Math.PI * 1.9 }, o)); }
function dRpm(c, x, y, R, S, o) { ckDial(c, x, y, R, Object.assign({ n: 10, step: 2, nums: i => i * 10, v: 0.3 + 0.62 * S.thr, label: 'RPM %', arc: [[0.9, 1, '#d83a2a']] }, o)); }
function dGauge(c, x, y, R, v, label, o) { ckDial(c, x, y, R, Object.assign({ n: 5, step: 1, nums: i => i, v, label }, o)); }
function dClock(c, x, y, R) { ckDial(c, x, y, R, Object.assign({ n: 12, step: 3, nums: i => i || 12, v: 0.13, v2: 0.82 }, CKA.full)); }
function dCompass(c, x, y, R, S, o) {   // a heading card turning behind a fixed lubber line
  o = o || {}; c.fillStyle = o.rim || '#08090a'; c.beginPath(); c.arc(x, y, R * 1.14, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = o.face || '#111214'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.save(); c.translate(x, y); c.rotate(S.yaw); c.strokeStyle = o.ink || '#ecece4'; c.fillStyle = o.ink || '#ecece4'; ckFont(c, R * 0.3, 800); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 15) { const a = d * Math.PI / 180, l = d % 30 ? 0.1 : 0.2; c.lineWidth = d % 30 ? 1 : 1.6; c.beginPath(); c.moveTo(Math.sin(a) * R * 0.95, -Math.cos(a) * R * 0.95); c.lineTo(Math.sin(a) * R * (0.95 - l), -Math.cos(a) * R * (0.95 - l)); c.stroke(); if (d % 90 === 0) c.fillText('NESW'[d / 90], Math.sin(a) * R * 0.55, -Math.cos(a) * R * 0.55); }
  c.restore(); c.fillStyle = o.lub || '#ffb020'; c.beginPath(); c.moveTo(x, y - R * 0.98); c.lineTo(x - R * 0.1, y - R * 0.72); c.lineTo(x + R * 0.1, y - R * 0.72); c.fill(); c.strokeStyle = o.lub || '#ffb020'; c.lineWidth = Math.max(1.5, R * 0.06); c.beginPath(); c.moveTo(x, y - R * 0.3); c.lineTo(x, y + R * 0.3); c.moveTo(x - R * 0.3, y + R * 0.05); c.lineTo(x + R * 0.3, y + R * 0.05); c.stroke();
}
function dBall(c, x, y, R, S, o) {   // the attitude ball: sky over ground, behind a fixed little aeroplane
  o = o || {}; c.fillStyle = o.rim || '#08090a'; c.beginPath(); c.arc(x, y, R * 1.14, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1.4; c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip(); c.translate(x, y); c.rotate(S.roll); c.translate(0, S.pitch * R * 1.5);
  c.fillStyle = o.sky || '#3d86cf'; c.fillRect(-R * 3, -R * 6, R * 6, R * 6); c.fillStyle = o.gnd || '#5a4026'; c.fillRect(-R * 3, 0, R * 6, R * 6);
  c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.2, R * 0.05); c.beginPath(); c.moveTo(-R * 3, 0); c.lineTo(R * 3, 0); for (const d of [-30, -20, -10, 10, 20, 30]) { const yy = -d * Math.PI / 180 * R * 1.5, l = R * (d % 20 ? 0.18 : 0.32); c.moveTo(-l, yy); c.lineTo(l, yy); } c.stroke(); c.restore();
  c.strokeStyle = o.sym || '#ffb020'; c.lineWidth = Math.max(2, R * 0.09); c.beginPath(); c.moveTo(x - R * 0.62, y); c.lineTo(x - R * 0.22, y); c.lineTo(x, y + R * 0.16); c.lineTo(x + R * 0.22, y); c.lineTo(x + R * 0.62, y); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - R); c.lineTo(x - R * 0.09, y - R * 0.8); c.lineTo(x + R * 0.09, y - R * 0.8); c.fill();
}
function dTurn(c, x, y, R, S, o) {   // turn and slip: a needle that leans into the turn over a ball in a curved tube
  o = o || {}; ckDial(c, x, y, R, Object.assign({ n: 2, a0: -Math.PI * 0.78, a1: -Math.PI * 0.22, label: 'TURN', ly: -0.42 }, o)); ckNeedle(c, x, y + R * 0.1, R * 0.7, -Math.PI / 2 - Math.max(-0.5, Math.min(0.5, S.roll * 0.8)), '#f4f4ee', Math.max(2, R * 0.08));
  c.strokeStyle = '#d8d8c8'; c.lineWidth = R * 0.2; c.beginPath(); c.arc(x, y - R * 0.5, R * 1.1, Math.PI * 0.38, Math.PI * 0.62); c.stroke(); c.fillStyle = '#101010'; c.beginPath(); c.arc(x - Math.max(-1, Math.min(1, S.roll * 0.6)) * R * 0.3, y + R * 0.585, R * 0.09, 0, 7); c.fill();
}
// vertical tape gauges (the F-14's engine instruments, a fuel gauge)
function ckTape(c, x, y, w, h, v, col, lab) { c.fillStyle = '#0a0b0c'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); c.fillStyle = col || '#ecece4'; const hh = (h - 4) * Math.max(0, Math.min(1, v)); c.fillRect(x + 2, y + h - 2 - hh, w - 4, hh); c.fillStyle = 'rgba(0,0,0,0.6)'; for (let i = 1; i < 8; i++) c.fillRect(x + 2, y + h * i / 8, w - 4, 1); if (lab) ckLabel(c, lab, x + w / 2, y + h + 8, 7, '#b9bcb8'); }

// ---------- the live state every instrument reads ----------
const _ckE = new THREE.Euler();
CK.S = { pitch: 0.03, roll: -0.08, yaw: 0.6, hdg: 326, spd: 640, alt: 1800, asl: 1850, vs: 4, thr: 0.8, ab: false, hp: 1, bombs: 2, t: 2.2, x: 0, z: 0, fuel: 0.8, gear: false, noz: 0, sweep: 0.3, con: [{ r: 300, f: 1500, foe: true }, { r: -700, f: 900, foe: false }, { r: 900, f: 2300, foe: true }] };
function ckState(pl) {
  const S = CK.S, e = _ckE.setFromQuaternion(pl.quat, 'YXZ'), now = typeof simTime === 'number' ? simTime : performance.now() / 1000, dtt = Math.max(0.03, now - (S._t || 0));
  S.pitch = e.x; S.roll = e.z; S.yaw = e.y; S.hdg = ((-e.y * 180 / Math.PI) % 360 + 360) % 360; S.spd = (pl.speed || 0) * 3.6; S.thr = pl.throttle === undefined ? 0.5 : pl.throttle; S.ab = !!pl.ab; S.hp = pl.maxHp ? Math.max(0, pl.hp / pl.maxHp) : 1; S.bombs = pl.bombs; S.t = now; S.x = pl.pos.x; S.z = pl.pos.z;
  const gy = typeof heightAt === 'function' ? heightAt(pl.pos.x, pl.pos.z) : 0; S.alt = Math.max(0, pl.pos.y - gy); S.asl = Math.max(0, pl.pos.y);
  if (S._t && dtt < 1.5) S.vs = lerp(S.vs, (pl.pos.y - S._y) / dtt, 0.5); S._y = pl.pos.y; S._t = now; S.gear = !!pl.onGround || (S.alt < 14 && S.spd < 250); S.noz = pl.hover ? 82 : 0; S.sweep = pl.kind === 'f14' ? clamp((S.spd - 420) / 600, 0, 1) : 0; S.fuel = pl.abFuel === undefined ? 0.8 : 0.35 + 0.6 * pl.abFuel;
  const con = S.con; con.length = 0; const sy = Math.sin(e.y), cy = Math.cos(e.y), team = pl.team;
  const add = (p, t) => { if (con.length >= 14) return; const dx = p.x - pl.pos.x, dz = p.z - pl.pos.z; if (dx * dx + dz * dz > 1.6e7) return; con.push({ f: -(dx * sy + dz * cy), r: dx * cy - dz * sy, foe: t !== team }); };
  if (typeof planes !== 'undefined') for (const p of planes) if (p !== pl && p.alive && !p.onGround) add(p.pos, p.team);
  if (typeof gvehicles !== 'undefined') for (const v of gvehicles) if (v !== pl.self && v.alive && v.T && v.T.heli && v.airborne) add(v.pos, v.team);
  return S;
}

// ---------- building a cockpit ----------
// K collects the pieces: K.S the solid structure, K.panel(...) the painted panel, K.live(...) the live instruments
function ckBuild(st) {
  const D = CK.defs[st] || CK.defs.prop, g = new THREE.Group(); g.userData.cockpit = true; g.userData.style = st; g.name = 'cockpit:' + st;
  const full = new THREE.Group(); g.add(full); g.full = full; g.tub = full; full.visible = false;
  const K = { st, g: full, S: new Part(), lives: [], glass: [], movers: {}, hud: null, D };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // a painted panel: a canvas W x H pixels shown on a flat board w x h metres at pos, tilted back by tilt
  K.panel = (W, H, w, h, pos, rot, paint, o) => {
    o = o || {}; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const P = { cv, c, W, H, w, h, grp: new THREE.Group(), lives: [] };
    P.grp.position.set(pos[0], pos[1], pos[2]); P.grp.rotation.set(rot[0], rot[1] || 0, rot[2] || 0, 'YXZ'); full.add(P.grp);
    // a live instrument: an area of this panel repainted from the plane's state
    P.live = (x, y, lw, lh, draw, res) => { c.save(); c.translate(x, y); draw(c, CK.S); c.restore(); P.lives.push({ x, y, w: lw, h: lh, draw, res: res || 1 }); };
    paint(c, P, CK.S);
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (o.pot === false) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, alphaTest: o.alpha ? 0.5 : 0, side: o.both ? THREE.DoubleSide : THREE.FrontSide })); P.grp.add(m); P.mesh = m;
    for (const L of P.lives) {
      const sc = Math.min(2, Math.max(0.5, 220 / Math.max(L.w, L.h))) * L.res, lc = document.createElement('canvas'); lc.width = Math.max(16, Math.round(L.w * sc)); lc.height = Math.max(16, Math.round(L.h * sc));
      const lt = new THREE.CanvasTexture(lc); lt.generateMipmaps = false; lt.minFilter = THREE.LinearFilter; L.cv = lc; L.c = lc.getContext('2d'); L.tex = lt; L.sc = lc.width / L.w; L.sy = lc.height / L.h;
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(L.w / W * w, L.h / H * h), new THREE.MeshBasicMaterial({ map: lt })); lm.position.set((L.x + L.w / 2) / W * w - w / 2, h / 2 - (L.y + L.h / 2) / H * h, 0.0015); lm.renderOrder = 2; P.grp.add(lm); L.mesh = lm; L.c.drawImage(cv, L.x, L.y, L.w, L.h, 0, 0, lc.width, lc.height); K.lives.push(L);
    }
    return P;
  };
  // a pane of tinted glass (head-up display, gunsight, windscreen)
  K.pane = (w, h, x, y, z, rx, col, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col === undefined ? 0x9fffc8 : col, transparent: true, opacity: op === undefined ? 0.07 : op, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.x = rx || 0; m.renderOrder = 6; full.add(m); return m; };
  // a part that moves (stick, throttle, control wheel): its own little mesh
  K.mover = (name, part, x, y, z) => { const m = new THREE.Mesh(part.build(), mat); m.position.set(x, y, z); full.add(m); K.movers[name] = m; m.userData.home = m.position.clone(); return m; };
  K.mat = mat;
  // a spinning propeller seen from behind: a faint disc
  K.disc = (r, x, y, z, col, op) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: col === undefined ? 0xd8d8d0 : col, transparent: true, opacity: op === undefined ? 0.1 : op, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.renderOrder = 5; full.add(m); return m; };
  D.build(K);
  const body = new THREE.Mesh(K.S.build(), mat); full.add(body);
  g.userData.hud = K.hud; g.userData.lives = K.lives; g.userData.movers = K.movers; g.userData.tick = D.tick || null; g.userData.eye = D.eye || null; g.userData.yoke = !!K.yoke;
  full.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.raycast = () => { }; o.userData.noFogCull = true; o.frustumCulled = false; } });
  g.visible = false; return g;
}
// every frame in the full cockpit: move the stick and throttle, and repaint one live instrument
function ckTick(pl, ck) {
  const U = ck.userData, S = ckState(pl), mv = U.movers; CK.n++;
  if (mv.stick) { const e = _ckE.setFromQuaternion(pl.quat, 'YXZ'), dy = pl.aimYaw === undefined ? 0 : wrapAngle(pl.aimYaw - e.y), dp = (pl.aimPitch || 0) - e.x; mv.stick.rotation.x = lerp(mv.stick.rotation.x, clamp(dp * 0.9 + (pl.inP || 0) * 0.2, -0.3, 0.3), 0.2); const rz = clamp(dy * 0.9 - (pl.inR || 0) * 0.2, -0.32, 0.32); if (U.yoke) { for (const k in mv) if (k.startsWith('wheel')) mv[k].rotation.z = lerp(mv[k].rotation.z, rz * 2.6, 0.2); for (const k in mv) if (k.startsWith('col')) mv[k].rotation.x = mv.stick.rotation.x; } else mv.stick.rotation.z = lerp(mv.stick.rotation.z, rz, 0.2); }
  if (mv.throttle) mv.throttle.position.z = mv.throttle.userData.home.z - 0.13 * S.thr;
  if (U.tick) U.tick(pl, ck, S);
  const L = U.lives, every = (typeof LITE !== 'undefined' && LITE) ? 4 : 2; if (!L.length || CK.n % every) return;
  const l = L[(CK.n / every | 0) % L.length]; l.c.setTransform(l.sc, 0, 0, l.sy, 0, 0); l.c.clearRect(0, 0, l.w, l.h); l.draw(l.c, S); l.tex.needsUpdate = true;
}

// ---------- shared structure ----------
// the tub of a jet fighter: floor, walls, canopy rails, side consoles, glare shield, ejection seat
function ckJetTub(K, o) {
  o = o || {}; const S = K.S, wall = o.wall || 0x3b4047, sill = o.sill || 0x5a6068, cons = o.cons || 0x2b2f35, dark = o.dark || 0x17191c, hw = o.hw || 0.6, gy = o.gy || CK.GY; K.hw = hw;
  S.box(hw * 2, 0.04, 2.5, 0x24272b, 0, 0.58, -0.45);
  for (const s of [-1, 1]) {
    S.box(0.04, 0.74, 2.5, wall, s * hw, 0.95, -0.45); S.box(0.1, 0.05, 2.5, sill, s * (hw - 0.03), 1.3, -0.45);
    S.box(0.25, 0.46, 1.35, cons, s * (hw - 0.17), 0.83, 0.0);
  }
  S.box(hw * 2, 0.74, 0.04, wall, 0, 0.95, -1.68);
  const gw = o.gw || 1.12;   // glare shield: a hood over the panel, a little arched
  S.box(gw * 0.56, 0.035, 0.44, dark, 0, gy, -1.18); S.box(gw * 0.56, 0.045, 0.05, dark, 0, gy - 0.006, -0.975);
  for (const s of [-1, 1]) { S.box(gw * 0.25, 0.035, 0.44, dark, s * gw * 0.385, gy - 0.027, -1.18, 0, 0, -s * 0.22); S.box(gw * 0.25, 0.045, 0.05, dark, s * gw * 0.385, gy - 0.033, -0.975, 0, 0, -s * 0.22); }
  // ejection seat behind you, with its striped handle between your knees
  S.box(0.5, 0.1, 0.5, 0x2c2e31, 0, 0.8, -0.12); S.box(0.5, 1.0, 0.1, 0x2c2e31, 0, 1.3, 0.2); S.box(0.3, 0.3, 0.12, 0x34373b, 0, 1.86, 0.18);
  if (!o.noHandle) { S.box(0.12, 0.03, 0.03, 0xe8c020, 0, 0.9, -0.36); for (const s of [-1, 1]) S.box(0.03, 0.03, 0.08, 0x151515, s * 0.045, 0.9, -0.33); }
  for (const s of [-1, 1]) S.box(0.12, 0.16, 0.03, 0x3a3d41, s * 0.2, 0.74, -1.35, 0.4, 0, 0);   // rudder pedals down in the dark
}
// where a jet's main panel sits: just under the glare shield, leaning back to face you
function ckPanelPos(h, gy) { const t = 0.3; return [[0, (gy || CK.GY) - 0.02 - h / 2 * Math.cos(t), -1.05 + h / 2 * Math.sin(t)], [-t, 0, 0]]; }
// the control stick (centre or on the right console) and the throttle on the left console
function ckStick(K, side, y) {
  const P = new Part(), y0 = y === undefined ? 0.54 : y;
  if (side) { P.box(0.03, 0.12, 0.03, 0x111214, 0, 0.06, 0); P.box(0.05, 0.13, 0.06, 0x1b1c1f, 0, 0.17, -0.005, -0.2, 0, 0); P.box(0.02, 0.02, 0.02, 0xc02020, 0.012, 0.235, -0.03); return K.mover('stick', P, (K.hw || 0.6) - 0.17, 1.06, -0.42); }
  P.box(0.035, 0.44, 0.035, 0x111214, 0, 0.22, 0); P.cyl(0.06, 0.075, 0.07, 0x1a1b1d, 0, 0.03, 0, 0, 0, 0, 1, 8); P.box(0.055, 0.15, 0.065, 0x1b1c1f, 0, 0.5, -0.008, -0.22, 0, 0); P.box(0.02, 0.02, 0.02, 0xc02020, 0.014, 0.575, -0.04); P.box(0.022, 0.03, 0.022, 0x8a8d92, -0.012, 0.58, -0.03);
  return K.mover('stick', P, 0, y0, -0.7);
}
function ckThrottle(K, n, x, y, z) { const P = new Part(); for (let i = 0; i < (n || 2); i++) { P.box(0.04, 0.1, 0.05, 0x1b1c1f, i * 0.05, 0.05, 0); P.box(0.045, 0.045, 0.1, 0x26282b, i * 0.05, 0.12, -0.01); } return K.mover('throttle', P, x === undefined ? -(K.hw || 0.6) + 0.14 : x, y === undefined ? 1.06 : y, z === undefined ? -0.3 : z); }
// the arch of the windscreen frame, with the little mirrors fighter pilots check their tail in
function ckBow(K, o) {
  o = o || {}; const S = K.S, col = o.col || 0x202327, r = o.r || (K.hw || 0.6) - 0.02, z = o.z === undefined ? -1.02 : o.z, y = o.y === undefined ? 1.3 : o.y, lean = o.lean === undefined ? 0.32 : o.lean, n = o.n || 16, tall = o.tall || 1.28, t = o.t || 0.024;
  const pt = a => [Math.cos(a) * r, Math.sin(a) * r * tall];
  for (let i = 0; i < n; i++) { const p0 = pt(Math.PI * i / n), p1 = pt(Math.PI * (i + 1) / n), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; S.box(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + t * 0.5, t, t * 1.6, col, mx, y + my * Math.cos(lean), z + my * Math.sin(lean), lean, 0, Math.atan2(p1[1] - p0[1], p1[0] - p0[0])); }
  if (o.mirrors) for (const mx of o.mirrors) { const a = Math.acos(mx / r), hy = Math.sin(a) * r * tall - 0.045, my = y + hy * Math.cos(lean), mz = z + hy * Math.sin(lean) + 0.03; S.box(0.1, 0.048, 0.02, 0x15171a, mx, my, mz, lean); S.box(0.085, 0.034, 0.01, 0x9fc4dc, mx, my - 0.003, mz + 0.012, lean); }
}
// the head-up display: a projector box on the glare shield and the angled glass above it
function ckHud(K, o) {
  o = o || {}; const S = K.S, w = o.w || 0.44, h = o.h || 0.4, z = o.z === undefined ? -1.04 : o.z, y = o.y === undefined ? CK.GY + 0.02 : o.y, col = o.col || 0x15171a;
  S.box(w * 0.8, 0.05, 0.2, col, 0, y, z - 0.06); S.box(w + 0.03, 0.02, 0.03, col, 0, y + 0.03, z);
  for (const s of [-1, 1]) S.box(0.014, h + 0.02, 0.022, col, s * (w / 2 + 0.008), y + 0.03 + h / 2, z, o.lean === undefined ? -0.12 : o.lean, 0, 0);
  if (o.top) S.box(w + 0.03, 0.014, 0.022, col, 0, y + 0.03 + h, z + Math.sin(o.lean === undefined ? 0.12 : -o.lean) * h / 2);
  K.pane(w, h, 0, y + 0.03 + h / 2, z, o.lean === undefined ? -0.12 : o.lean, o.tint === undefined ? 0x8cffb4 : o.tint, o.op === undefined ? 0.075 : o.op);
  K.hud = { x: 0, y: y + 0.03 + h / 2, z, w, h };
}
// side console tops for a jet: rows of switches and knobs, painted once
function ckConsoles(K, o) {
  o = o || {}; const hw = K.hw || 0.6;
  for (const s of [-1, 1]) K.panel(128, 512, 0.23, 0.92, [s * (hw - 0.17), 1.062, -0.02], [-Math.PI / 2, 0, 0], (c, P) => {
    c.fillStyle = o.col || '#26292e'; c.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 5; i++) { const y = 6 + i * 101; ckPlate(c, 5, y, 118, 95, o.plate || '#30343a', 4); const k = (i + (s > 0 ? 2 : 0)) % 4;
      if (k === 0) { ckSwitches(c, 24, y + 32, 4, 27); ckSwitches(c, 24, y + 70, 4, 27); }
      else if (k === 1) { ckKnob(c, 36, y + 34, 15); ckKnob(c, 92, y + 34, 15); ckLcd(c, 16, y + 62, 96, 24, [s > 0 ? '251.000' : 'COMM 1'], '#ffb040', 13); }
      else if (k === 2) { ckKeypad(c, 14, y + 14, 4, 3, 22, 20, 4, null, '#4a4e55'); }
      else { ckKnob(c, 34, y + 48, 20); ckSwitches(c, 76, y + 30, 2, 27); ckSwitches(c, 76, y + 66, 2, 27); } }
  });
}

// ---------- the cockpits ----------
// F/A-18C Hornet: a head-up display over an up-front keypad, a square green screen left and right (twenty buttons
// round each), a colour map screen low in the middle, the engine and fuel display low on the left and the little
// standby dials low on the right. Centre stick, two throttles.
CK.defs.f18 = {
  build(K) {
    ckJetTub(K); ckConsoles(K); ckStick(K); ckThrottle(K, 2); ckBow(K, { mirrors: [-0.3, 0, 0.3] }); ckHud(K);
    K.panel(1024, 512, 1.16, 0.566, ...ckPanelPos(0.566), (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2b2f35', 14);
      // up-front control: scratchpad, keypad, five option windows
      ckPlate(c, 414, 8, 196, 150, '#22252a', 6); ckLcd(c, 424, 16, 108, 24, ['1 3 0 . 0 0'], '#7dff9a', 15); ckKeypad(c, 424, 46, 3, 4, 32, 22, 4, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'ENT']);
      for (let i = 0; i < 5; i++) { ckLcd(c, 544, 16 + i * 28, 56, 22, [['TCN', 'ILS', 'D/L', 'BCN', 'ON'][i]], '#7dff9a', 12); }
      // master arm panel on the left of it, spin and emergency jettison on the right
      ckPlate(c, 356, 8, 54, 150, '#22252a', 5); ckLamp(c, 362, 16, 42, 22, 'A/A', '#7dff9a', true); ckLamp(c, 362, 44, 42, 22, 'A/G', '#7dff9a', false); ckSwitch(c, 383, 100, true, '#d04030'); ckLabel(c, 'MASTER', 383, 126, 8); ckLabel(c, 'ARM', 383, 137, 8);
      ckPlate(c, 614, 8, 54, 150, '#22252a', 5); ckBtn(c, 622, 20, 38, 38, 'JETT', '#d8c020'); ckSwitch(c, 641, 96, false); ckLabel(c, 'SPIN', 641, 122, 8); ckLabel(c, 'RCVY', 641, 133, 8);
      ckLamp(c, 300, 12, 50, 20, 'CAUTION', '#ffb020', false); ckLamp(c, 674, 12, 50, 20, 'FIRE', '#ff3a2a', false); ckLamp(c, 240, 12, 54, 20, 'FIRE', '#ff3a2a', false);
      // left and right screens
      const L = ckMfd(c, 136, 40, 214, 214), R = ckMfd(c, 674, 40, 214, 214);
      pgStores(c, L, '#52f07a', S);
      P.live(R.x, R.y, R.w, R.h, (c, S) => { c.fillStyle = '#030a06'; c.fillRect(0, 0, R.w, R.h); pgRadar(c, { x: 0, y: 0, w: R.w, h: R.h }, '#52f07a', S); });
      // colour map screen in the middle
      const M = ckMfd(c, 406, 166, 212, 212); P.live(M.x, M.y, M.w, M.h, (c, S) => pgMap(c, { x: 0, y: 0, w: M.w, h: M.h }, S));
      // engine and fuel display, low on the left
      ckPlate(c, 136, 262, 214, 150, '#1c1e22', 6);
      P.live(146, 270, 194, 134, (c, S) => { const rpm = Math.round(62 + 38 * S.thr); ckLcd(c, 0, 0, 194, 134, [['RPM', rpm + '  ' + rpm], ['TEMP', Math.round(380 + 520 * S.thr) + '  ' + Math.round(376 + 520 * S.thr)], ['FF', Math.round(8 + 60 * S.thr + (S.ab ? 240 : 0)) + '  ' + Math.round(8 + 61 * S.thr + (S.ab ? 240 : 0))], ['NOZ', (S.ab ? 90 : Math.round(70 - 50 * S.thr)) + '  ' + (S.ab ? 90 : Math.round(70 - 50 * S.thr))], ['FUEL', Math.round(3000 + 7800 * S.fuel) + ' T']], '#e8f0e0', 17); });
      // standby instruments, low on the right
      ckPlate(c, 674, 262, 214, 150, '#22252a', 6);
      P.live(680, 268, 202, 138, (c, S) => { c.fillStyle = '#22252a'; c.fillRect(0, 0, 202, 138); dBall(c, 52, 50, 40, S); dAsi(c, 150, 38, 30, S, { max: 1600 }); dAlt(c, 150, 104, 28, S); dVsi(c, 54, 114, 20, S, { label: '' }); });
      // landing gear handle and its three green lights
      ckPlate(c, 126, 420, 110, 80, '#22252a', 5); ckHandle(c, 160, 444, 40); for (let i = 0; i < 3; i++) ckLamp(c, 186 + (i % 2) * 22, 432 + (i > 1 ? 22 : 0) + (i === 2 ? 0 : 0), 18, 14, '', '#40e060', true); ckLabel(c, 'LDG GEAR', 200, 488, 9);
      ckPlate(c, 406, 386, 212, 118, '#22252a', 5); ckKnob(c, 446, 426, 16); ckKnob(c, 512, 426, 16); ckKnob(c, 578, 426, 16); ckSwitches(c, 440, 472, 6, 28);
      ckPlate(c, 780, 420, 118, 80, '#22252a', 5); ckHandle(c, 860, 444, 40, 'hook'); ckLabel(c, 'HOOK', 820, 488, 9); ckSwitches(c, 800, 446, 2, 24);
    });
  }
};

function ckCaution(c, x, y, cols, rows, w, h, lit) { const T = ['OIL', 'HYD', 'FUEL', 'GEN', 'BLEED', 'CABIN', 'CANOPY', 'OXY', 'NAV', 'IFF', 'ECM', 'STBY', 'BRAKE', 'TRIM', 'AFT', 'L/R']; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i, on = !!(lit && lit.includes(k)); ckLamp(c, x + i * (w + 2), y + j * (h + 2), w, h, T[k % T.length], on ? '#ffb020' : '#a87818', on); } }
// radar warning scope: who is looking at you, and from where
function ckRwr(c, x, y, R, S) {
  c.fillStyle = '#08090a'; c.beginPath(); c.arc(x, y, R * 1.14, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#04120a'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.strokeStyle = '#40e070'; c.lineWidth = 1; for (const f of [0.35, 0.78]) { c.beginPath(); c.arc(x, y, R * f, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x - R * 0.12, y); c.lineTo(x + R * 0.12, y); c.moveTo(x, y - R * 0.12); c.lineTo(x, y + R * 0.12); c.stroke();
  ckFont(c, R * 0.28, 800); c.fillStyle = '#40e070'; c.textAlign = 'center'; c.textBaseline = 'middle'; let n = 0; for (const k of S.con) { if (!k.foe || n > 5) continue; n++; const a = Math.atan2(k.r, k.f), d = Math.min(1, Math.hypot(k.r, k.f) / 4000); c.fillText(n % 2 ? '29' : 'F', x + Math.sin(a) * R * (0.3 + 0.55 * d), y - Math.cos(a) * R * (0.3 + 0.55 * d)); }
}
const ckR0 = r => ({ x: 0, y: 0, w: r.w, h: r.h });
// a live screen: paints its dark glass, then the page
function ckLiveScr(P, r, bg, page) { P.live(r.x, r.y, r.w, r.h, (c, S) => { c.fillStyle = bg; c.fillRect(0, 0, r.w, r.h); page(c, ckR0(r), S); }); }
function ckJetPanel(K, paint, o) { o = o || {}; return K.panel(1024, 512, 1.16, 0.566, ...ckPanelPos(0.566, o.gy), paint); }
function ckGear(c, x, y, lab, S) { ckPlate(c, x, y, 104, 92, '#22252a', 5); ckHandle(c, x + 30, y + 26, 40); for (let i = 0; i < 3; i++) ckLamp(c, x + 58 + (i === 1 ? 11 : i === 2 ? 22 : 0), y + 16 + (i === 1 ? 0 : 20), 18, 14, '', '#40e060', true); ckLabel(c, lab || 'LDG GEAR', x + 66, y + 74, 9); }

// AV-8B Harrier II (night attack): a head-up display over the up-front keypad with its option windows on the left,
// a colour screen each side, the round standby dials between them, and the engine panel (with the nozzle angle,
// the Harrier's own number) top right. Centre stick; one throttle with the nozzle lever beside it.
CK.defs.harrier = {
  build(K) {
    ckJetTub(K); ckConsoles(K); ckStick(K); ckThrottle(K, 1); ckBow(K, { mirrors: [-0.24, 0.24] }); ckHud(K);
    K.S.box(0.03, 0.13, 0.03, 0xd8d8d8, -K.hw + 0.24, 1.12, -0.38, 0.35, 0, 0); K.S.box(0.045, 0.04, 0.045, 0xd8d8d8, -K.hw + 0.24, 1.19, -0.36);   // the nozzle lever
    K.S.box(0.012, 0.12, 0.012, 0x202327, 0, CK.GY + 0.06, -1.75); K.S.box(0.012, 0.045, 0.1, 0xf0f0f0, 0, CK.GY + 0.13, -1.72);                     // the little wind vane on the nose
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2b2f35', 14);
      ckPlate(c, 414, 8, 196, 150, '#22252a', 6); ckLcd(c, 424, 16, 176, 24, ['2 4 3 . 0 0'], '#7dff9a', 15); ckKeypad(c, 424, 46, 4, 4, 30, 22, 4, ['1', '2', '3', 'TMR', '4', '5', '6', 'ALT', '7', '8', '9', 'IFF', 'CLR', '0', 'ENT', 'TCN']); ckKnob(c, 584, 66, 11); ckKnob(c, 584, 118, 11);
      ckPlate(c, 322, 8, 88, 150, '#22252a', 5); for (let i = 0; i < 5; i++) { ckBtn(c, 328, 15 + i * 28, 16, 22, ''); ckLcd(c, 348, 15 + i * 28, 56, 22, [['TOT', 'POS', 'WOF', 'BRG', 'CRS'][i]], '#7dff9a', 12); }
      ckPlate(c, 136, 8, 180, 52, '#22252a', 5); ckLamp(c, 144, 16, 40, 20, 'NAV', '#7dff9a', false); ckLamp(c, 188, 16, 44, 20, 'VSTOL', '#7dff9a', true); ckLamp(c, 236, 16, 40, 20, 'A/G', '#7dff9a', false); ckSwitch(c, 296, 30, true, '#d04030'); ckLabel(c, 'MASTER ARM', 220, 48, 8);
      ckPlate(c, 614, 8, 274, 52, '#22252a', 5);
      P.live(622, 13, 258, 42, (c, S) => { ckLcd(c, 0, 0, 126, 42, [['RPM', Math.round(62 + 38 * S.thr) + '%'], ['NOZ', S.noz + '°']], '#e8f0e0', 15); ckLcd(c, 132, 0, 126, 42, [['JPT', Math.round(380 + 300 * S.thr)], ['FF', Math.round(8 + 60 * S.thr)]], '#e8f0e0', 15); });
      const L = ckMfd(c, 136, 66, 214, 214), R = ckMfd(c, 674, 66, 214, 214);
      ckLiveScr(P, L, '#0a1420', (c, r, S) => pgMap(c, r, S)); ckLiveScr(P, R, '#0a0c0a', (c, r, S) => pgFlir(c, r, S, { title: 'NAVFLIR' }));
      ckPlate(c, 356, 162, 312, 244, '#22252a', 6);
      P.live(360, 166, 304, 236, (c, S) => { c.fillStyle = '#22252a'; c.fillRect(0, 0, 304, 236); dBall(c, 152, 58, 44, S); dAsi(c, 60, 46, 30, S, { max: 1200 }); dAlt(c, 244, 46, 30, S); dGauge(c, 60, 122, 24, 0.35 + S.pitch, 'AOA'); dVsi(c, 244, 122, 24, S, { label: '' }); dCompass(c, 152, 178, 44, S); });
      ckGear(c, 136, 290, 'LDG GEAR'); ckPlate(c, 246, 290, 104, 92, '#22252a', 5); ckLamp(c, 256, 300, 40, 18, 'H2O', '#40e060', false); ckLamp(c, 300, 300, 40, 18, 'STOL', '#40e060', true); ckSwitches(c, 268, 346, 3, 28, ['FLAP', 'H2O', 'LTS']);
      ckPlate(c, 674, 290, 214, 92, '#22252a', 5); ckLcd(c, 684, 300, 120, 70, [['FUEL L', '2100'], ['FUEL R', '2100'], ['BINGO', '800']], '#e8f0e0', 14); ckKnob(c, 846, 334, 18);
    });
  }
};

// F-16C Fighting Falcon: one clear bubble with no frame ahead, the keypad right under the head-up display with its
// little data display to the right and the round threat scope to the left, a square screen low on each side, and
// the flight dials stacked down the centre between your knees. The stick is on the RIGHT console.
CK.defs.f16 = {
  build(K) {
    ckJetTub(K, { wall: 0x41464c }); ckConsoles(K); ckStick(K, true); ckThrottle(K, 1); ckHud(K, { w: 0.46, h: 0.4, top: true });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512);
      ckPlate(c, 196, 4, 632, 346, '#2d3136', 14); ckPlate(c, 412, 120, 200, 388, '#2d3136', 8); ckPlate(c, 108, 126, 96, 300, '#272a2f', 8); ckPlate(c, 820, 126, 96, 300, '#272a2f', 8);
      ckPlate(c, 418, 8, 188, 120, '#22252a', 6); ckKeypad(c, 425, 13, 6, 1, 26, 17, 3.4, ['COM1', 'COM2', 'IFF', 'LIST', 'A-A', 'A-G']); ckKeypad(c, 425, 36, 4, 3, 30, 25, 4, ['1', '2', '3', 'RCL', '4', '5', '6', 'ENTR', '7', '8', '9', '0']); ckBtn(c, 566, 36, 32, 38, '▲'); ckBtn(c, 566, 80, 32, 38, '▼');
      ckLcd(c, 616, 20, 190, 68, [['UHF 292.30', 'STPT 4'], ['VHF 1', '10:25:33'], ['M1 3C 6400', 'T 75X']], '#7dff9a', 13);
      for (let i = 0; i < 6; i++) ckLamp(c, 616 + i * 32, 96, 30, 20, ['FIRE', 'ENG', 'HYD', 'FLCS', 'T/O', 'CNPY'][i], i < 2 ? '#ff3a2a' : '#ffb020', false);
      ckLamp(c, 372, 96, 40, 22, 'CAUT', '#ffb020', false);
      P.live(214, 8, 110, 110, (c, S) => { c.fillStyle = '#2d3136'; c.fillRect(0, 0, 110, 110); ckRwr(c, 55, 55, 46, S); }); ckKeypad(c, 332, 14, 1, 4, 30, 17, 3, ['HDLG', 'MSL', 'TGT', 'UNK']);
      const L = ckMfd(c, 212, 140, 194, 194), R = ckMfd(c, 618, 140, 194, 194);
      ckLiveScr(P, L, '#03080c', (c, r, S) => pgRadar(c, r, '#7fe0ff', S, 'CRM')); ckLiveScr(P, R, '#03080c', (c, r, S) => pgTsd(c, r, S, { ring: '#7fe0ff', title: 'HSD' }));
      P.live(416, 132, 192, 290, (c, S) => { c.fillStyle = '#2d3136'; c.fillRect(0, 0, 192, 290); dAsi(c, 42, 38, 28, S, { max: 1600 }); dAlt(c, 150, 38, 28, S); dBall(c, 96, 122, 46, S); ckTape(c, 8, 88, 14, 76, 0.4 + S.pitch, '#ecece4'); ckTape(c, 170, 88, 14, 76, 0.5 + Math.max(-0.5, Math.min(0.5, S.vs / 80)), '#ecece4'); dCompass(c, 96, 232, 44, S); });
      P.live(830, 136, 76, 250, (c, S) => { c.fillStyle = '#272a2f'; c.fillRect(0, 0, 76, 250); dGauge(c, 38, 32, 24, 0.62, 'OIL'); dGauge(c, 38, 94, 24, S.ab ? 0.95 : 0.2 + 0.3 * S.thr, 'NOZ'); dRpm(c, 38, 156, 24, S, { label: 'RPM' }); dGauge(c, 38, 218, 24, 0.3 + 0.55 * S.thr, 'FTIT'); });
      ckHandle(c, 156, 176, 44); for (let i = 0; i < 3; i++) ckLamp(c, 126 + i * 22, 250, 18, 14, '', '#40e060', true); ckLabel(c, 'LG', 156, 276, 10); ckSwitches(c, 130, 320, 3, 26, ['HOOK', 'BRK', 'LTS']); ckSwitches(c, 130, 380, 3, 26);
    });
  }
};

// F-14 Tomcat: a flat bullet-proof windscreen between two thick posts, weapon lights in a strip under it, then the
// two picture tubes one above the other (attitude on top, the compass and map under it), round dials and the
// engine tapes on the left with the wing-sweep gauge, standby dials and fuel on the right. Centre stick.
CK.defs.f14 = {
  build(K) {
    ckJetTub(K, { wall: 0x3f4347 }); ckConsoles(K); ckStick(K); ckThrottle(K, 2); ckBow(K, { mirrors: [-0.32, 0, 0.32], t: 0.028 });
    for (const s of [-1, 1]) K.S.box(0.04, 0.86, 0.045, 0x202327, s * 0.26, 1.7, -1.1, 0.75, 0, s * 0.12);
    K.S.box(0.035, 0.16, 0.035, 0x8a8d92, -K.hw + 0.08, 1.12, -0.5, 0.3, 0, 0); K.S.box(0.05, 0.035, 0.07, 0x1b1c1f, -K.hw + 0.08, 1.2, -0.47);   // the wing-sweep handle
    ckHud(K, { w: 0.4, h: 0.36, z: -1.08 });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2b2e32', 14);
      ckPlate(c, 392, 6, 240, 54, '#1f2125', 5); ckSwitch(c, 412, 32, true, '#d04030'); ckLamp(c, 432, 12, 56, 16, 'HOT TRIG', '#ff3a2a', false); for (let i = 0; i < 3; i++) ckLcd(c, 432 + i * 46, 32, 42, 22, [['SW', 'SP', 'PH'][i]], '#f0f0e0', 13); ckLamp(c, 574, 12, 50, 16, 'GUN', '#7dff9a', true); ckLabel(c, '676', 599, 43, 13, '#f0f0e0');
      ckLamp(c, 326, 12, 60, 22, 'CAUTION', '#ffb020', false); ckLamp(c, 638, 12, 60, 22, 'COLLISION', '#ff3a2a', false);
      const V = ckMfd(c, 412, 64, 200, 190, { btn: 0, b: 13, r: 16 }), Hh = ckMfd(c, 422, 258, 180, 172, { btn: 0, b: 12, r: 16 });
      ckLiveScr(P, V, '#101820', (c, r, S) => pgAdi(c, r, S, { sky: '#3a6f9a', gnd: '#5a4a34', tapes: '#d8ffd8' })); ckLiveScr(P, Hh, '#03100a', (c, r, S) => pgHsi(c, r, S, { col: '#62f08a' }));
      ckPlate(c, 222, 62, 186, 196, '#25282c', 6);
      P.live(226, 66, 178, 188, (c, S) => { c.fillStyle = '#25282c'; c.fillRect(0, 0, 178, 188); ckTape(c, 4, 12, 13, 100, 0.4 + S.pitch, '#ecece4', 'AOA'); dGauge(c, 54, 42, 28, Math.min(1, S.alt / 1500), 'RDR ALT'); dAsi(c, 132, 48, 40, S, { max: 1600, unit: 'MACH' }); dVsi(c, 50, 134, 28, S, { label: '' }); dAlt(c, 132, 140, 36, S); });
      ckPlate(c, 222, 262, 186, 150, '#25282c', 6);
      P.live(226, 266, 178, 142, (c, S) => { c.fillStyle = '#25282c'; c.fillRect(0, 0, 178, 142); const v = [0.62 + 0.36 * S.thr, 0.61 + 0.36 * S.thr, 0.35 + 0.5 * S.thr, 0.34 + 0.5 * S.thr, 0.1 + 0.5 * S.thr + (S.ab ? 0.35 : 0), 0.1 + 0.5 * S.thr + (S.ab ? 0.35 : 0)]; for (let i = 0; i < 6; i++) ckTape(c, 6 + i * 17 + (i >> 1) * 4, 8, 13, 100, v[i], i < 2 ? '#ecece4' : i < 4 ? '#ffd27a' : '#9fe0ff', i % 2 ? '' : ['RPM', 'TIT', 'FF'][i >> 1]); ckDial(c, 142, 60, 30, { n: 4, step: 1, nums: i => 20 + i * 12, v: S.sweep, label: 'SWEEP', a0: Math.PI, a1: Math.PI * 1.5, ly: 0.5 }); });
      ckPlate(c, 616, 62, 186, 196, '#25282c', 6);
      P.live(620, 66, 178, 188, (c, S) => { c.fillStyle = '#25282c'; c.fillRect(0, 0, 178, 188); dBall(c, 48, 46, 36, S); dClock(c, 132, 38, 24); dCompass(c, 54, 136, 38, S); dGauge(c, 136, 120, 28, 0.3 + Math.min(0.6, Math.abs(S.roll) * 0.5), 'G'); });
      ckPlate(c, 616, 262, 186, 150, '#25282c', 6); ckTape(c, 636, 274, 16, 96, 0.72, '#ecece4', 'L'); ckTape(c, 662, 274, 16, 96, 0.7, '#ecece4', 'R'); ckLcd(c, 692, 282, 96, 30, ['16200'], '#f0f0e0', 18); ckLabel(c, 'FUEL QTY', 740, 326, 9); ckKnob(c, 740, 366, 16);
      ckGear(c, 126, 262); ckPlate(c, 808, 262, 90, 120, '#22252a', 5); ckHandle(c, 866, 290, 44, 'hook'); ckLabel(c, 'HOOK', 846, 366, 9);
    });
  }
};

// F-22 Raptor: no frame anywhere in the canopy, a wide head-up display, the keypad at the top with a small display
// each side of it, one big square screen in the middle and three smaller ones (left, right, and under it).
// Side stick on the right console, throttle on the left.
CK.defs.f22 = {
  build(K) {
    ckJetTub(K, { wall: 0x464b52, sill: 0x666c74 }); ckConsoles(K, { col: '#2a2d32' }); ckStick(K, true); ckThrottle(K, 1); ckHud(K, { w: 0.5, h: 0.42, top: true });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#2c3036'; c.beginPath(); c.moveTo(160, 4); c.lineTo(864, 4); c.lineTo(904, 110); c.lineTo(904, 508); c.lineTo(120, 508); c.lineTo(120, 110); c.closePath(); c.fill();
      ckPlate(c, 430, 8, 164, 92, '#22252a', 6); ckKeypad(c, 437, 14, 5, 3, 26, 22, 4.4, ['COM', 'NAV', 'STPT', 'ALT', 'IFF', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']);
      const U1 = ckMfd(c, 292, 12, 132, 92, { btn: 0, b: 9 }), U2 = ckMfd(c, 600, 12, 132, 92, { btn: 0, b: 9 });
      pgText(c, U1, '#7dff9a', [['COM1', '251.000'], ['COM2', '133.500'], ['NAV', 'T 75X'], ['IFF', 'M3 4000']]);
      ckLiveScr(P, U2, '#101820', (c, r, S) => pgAdi(c, r, S, { tapes: '#ffffff' }));
      const M = ckMfd(c, 402, 106, 220, 220, { btn: 6, b: 17 }), A = ckMfd(c, 222, 112, 174, 174, { btn: 5, b: 14 }), E = ckMfd(c, 628, 112, 174, 174, { btn: 5, b: 14 }), D = ckMfd(c, 425, 330, 174, 174, { btn: 5, b: 14 });
      ckLiveScr(P, M, '#02060a', (c, r, S) => pgTsd(c, r, S, { ring: '#4fc8ff', friend: '#40ff80', title: 'SIT' }));
      ckLiveScr(P, A, '#02060a', (c, r, S) => pgRadar(c, r, '#6fe0ff', S, 'ATK')); ckLiveScr(P, E, '#02060a', (c, r, S) => pgEng(c, r, S, { col: '#d8f0ff', title: 'ENG' }));
      pgStores(c, D, '#d8f0ff', S, { st: ['9X', '120', '120', '120', '120', '9X'], title: 'SMS', gun: 480 });
      ckGear(c, 126, 150); ckLamp(c, 134, 250, 88, 20, 'MASTER ARM', '#ffb020', false); ckSwitches(c, 146, 300, 3, 28, ['ARM', 'JETT', 'LTS']);
      ckPlate(c, 808, 150, 90, 190, '#22252a', 5); ckBtn(c, 820, 162, 66, 30, 'EMER', '#d8c020'); ckSwitches(c, 828, 226, 3, 24); ckKnob(c, 853, 296, 16);
    });
  }
};

// F-35 Lightning II: no head-up display at all (the pilot's helmet shows it, so the symbols float in front of
// you), and one single wide touch screen across the whole panel, split into windows. A small standby display
// under it. Side stick on the right, throttle on the left.
CK.defs.f35 = {
  build(K) {
    ckJetTub(K, { wall: 0x3f444a }); ckConsoles(K); ckStick(K, true); ckThrottle(K, 1); ckBow(K, { z: -0.95, lean: 0.26, t: 0.02 });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2b2f35', 14);
      const D = ckMfd(c, 210, 30, 604, 268, { btn: 0, b: 13, r: 12, bg: '#020406' });   // the panoramic display
      c.fillStyle = '#0c1620'; c.fillRect(D.x, D.y, D.w, 32); ckFont(c, 13, 700); c.textBaseline = 'middle'; c.textAlign = 'left'; const top = ['COM1 251.0', 'STPT 4  12 NM', 'FUEL 12.4', 'A/A  120 x4', 'GEAR UP', '10:25']; for (let i = 0; i < top.length; i++) { c.fillStyle = i === 4 ? '#40ff80' : '#cfe8ff'; c.fillText(top[i], D.x + 10 + i * (D.w / top.length), D.y + 17); }
      const pw = D.w / 4, py = D.y + 34, ph = D.h - 34, port = i => ({ x: D.x + i * pw + 1.5, y: py, w: pw - 3, h: ph });
      ckLiveScr(P, port(0), '#02060a', (c, r, S) => pgTsd(c, r, S, { ring: '#48d0ff', friend: '#40ff80', title: 'TSD' })); ckLiveScr(P, port(1), '#02060a', (c, r, S) => pgRadar(c, r, '#7dff9a', S, 'AESA'));
      ckLiveScr(P, port(2), '#0a0c0a', (c, r, S) => pgFlir(c, r, S, { title: 'DAS' })); ckLiveScr(P, port(3), '#02060a', (c, r, S) => pgEng(c, r, S, { col: '#e0f0ff', n: 1, title: 'ENG' }));
      c.strokeStyle = '#1c2a36'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(D.x + i * pw, py); c.lineTo(D.x + i * pw, py + ph); c.stroke(); }
      const sb = ckMfd(c, 456, 306, 112, 96, { btn: 0, b: 8 }); pgAdi(c, sb, S, { tapes: '#ffffff' });
      ckGear(c, 126, 306, 'GEAR'); ckBtn(c, 132, 150, 66, 26, 'HOOK', '#4a4e55'); ckBtn(c, 132, 186, 66, 26, 'STOVL', '#4a4e55'); ckSwitches(c, 148, 250, 2, 30);
      ckPlate(c, 826, 150, 72, 150, '#22252a', 5); ckBtn(c, 834, 160, 56, 30, 'JETT', '#d8c020'); ckSwitches(c, 846, 226, 2, 28); ckKnob(c, 862, 276, 14);
      ckLamp(c, 590, 312, 60, 20, 'CAUTION', '#ffb020', false); ckLamp(c, 374, 312, 60, 20, 'WARN', '#ff3a2a', false);
    });
  }
};

// Su-35S Flanker: blue-grey Russian cockpit, a wide head-up display with its control panel underneath, two big
// landscape screens side by side, a column of round standby dials on the right, and the search-and-track ball
// sitting on the nose in front of the windscreen. Centre stick, two throttles.
function ckRusTub(K) { ckJetTub(K, { wall: 0x4a6876, sill: 0x62828e, cons: 0x35505b, dark: 0x15181b }); ckConsoles(K, { col: '#2c444e', plate: '#3a5560' }); }
function ckRusCtl(c) { ckPlate(c, 402, 8, 220, 96, '#24383f', 6); ckLcd(c, 412, 14, 200, 30, [['РАДИО 124.0', 'ППМ 04']], '#7dff9a', 13); ckKeypad(c, 412, 52, 8, 2, 21, 20, 4.4, null, '#56727c'); ckLamp(c, 296, 14, 96, 24, 'ПОЖАР', '#ff3a2a', false); ckLamp(c, 632, 14, 96, 24, 'ТОПЛИВО', '#ffb020', false); }
CK.defs.su35 = {
  build(K) {
    ckRusTub(K); ckStick(K); ckThrottle(K, 2); ckBow(K, { mirrors: [-0.32, 0, 0.32] }); ckHud(K, { w: 0.5, h: 0.4, top: true });
    K.S.ball(0.085, 0x1a1c20, 0.17, CK.GY + 0.05, -1.62);
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#162228'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2e4852', 14); ckRusCtl(c);
      const o = { btn: 7, b: 19, bez: '#17262c', btnCol: '#6c8a96' }, L = ckMfd(c, 182, 110, 322, 244, o), R = ckMfd(c, 520, 110, 322, 244, o);
      P.live(L.x, L.y, L.w, L.h, (c, S) => { c.fillStyle = '#04080c'; c.fillRect(0, 0, L.w, L.h); pgAdi(c, { x: 0, y: 0, w: L.w * 0.56, h: L.h }, S, { tapes: '#ffffff' }); pgHsi(c, { x: L.w * 0.57, y: 0, w: L.w * 0.43, h: L.h }, S, { col: '#62f08a' }); }, 1.4);
      P.live(R.x, R.y, R.w, R.h, (c, S) => { c.fillStyle = '#04080c'; c.fillRect(0, 0, R.w, R.h); pgRadar(c, { x: 0, y: 0, w: R.w * 0.56, h: R.h }, '#62f08a', S, 'РЛС'); pgEng(c, { x: R.w * 0.57, y: 0, w: R.w * 0.43, h: R.h }, S, { col: '#e0f0e0' }); }, 1.4);
      ckPlate(c, 846, 110, 52, 244, '#24383f', 5); dBall(c, 872, 140, 20, S); dAsi(c, 872, 198, 20, S, { max: 1600, label: '' }); dAlt(c, 872, 256, 20, S, { label: '' }); dClock(c, 872, 314, 20);
      ckPlate(c, 126, 110, 52, 244, '#24383f', 5); ckHandle(c, 152, 150, 46); for (let i = 0; i < 3; i++) ckLamp(c, 134 + (i % 2) * 20, 232 + (i > 1 ? 18 : 0), 16, 12, '', '#40e060', true); ckLabel(c, 'ШАССИ', 152, 286, 9); ckSwitch(c, 152, 322, true);
      ckPlate(c, 300, 362, 424, 60, '#24383f', 5); ckSwitches(c, 326, 388, 12, 34);
    });
  }
};
// Su-75 Checkmate: the same Russian blue-grey, but a single wide screen across the panel with a small touch panel
// beside it, under a wide head-up display.
CK.defs.su75 = {
  build(K) {
    ckRusTub(K); ckStick(K); ckThrottle(K, 1); ckBow(K, {}); ckHud(K, { w: 0.5, h: 0.4, top: true });
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#162228'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 120, 4, 784, 500, '#2e4852', 14); ckRusCtl(c);
      const D = ckMfd(c, 216, 110, 624, 250, { btn: 10, b: 17, bez: '#17262c', btnCol: '#6c8a96' }), pw = D.w / 3, port = i => ({ x: D.x + i * pw + 1.5, y: D.y, w: pw - 3, h: D.h });
      ckLiveScr(P, port(0), '#04080c', (c, r, S) => pgTsd(c, r, S, { ring: '#62f08a', title: 'ОБСТ' })); ckLiveScr(P, port(1), '#101820', (c, r, S) => pgAdi(c, r, S, { tapes: '#ffffff' }));
      P.live(port(2).x, port(2).y, port(2).w, port(2).h, (c, S) => { const r = port(2); c.fillStyle = '#04080c'; c.fillRect(0, 0, r.w, r.h); pgRadar(c, { x: 0, y: 0, w: r.w, h: r.h * 0.6 }, '#62f08a', S, 'РЛС'); pgText(c, { x: 0, y: r.h * 0.6, w: r.w, h: r.h * 0.4 }, '#e0f0e0', [['ДВИГ %', Math.round(62 + 38 * S.thr)], ['ТОПЛ', Math.round(3000 + 7800 * S.fuel)], ['КОРП', Math.round(S.hp * 100) + '%']]); });
      const T = ckMfd(c, 126, 110, 84, 250, { btn: 0, b: 8, bez: '#17262c' }); pgText(c, T, '#7dff9a', ['СИСТ', 'ГИДР', 'ЭЛЕК', 'ТОПЛ', 'ОРУЖ', 'СВЯЗ', 'НАВ']);
      ckPlate(c, 846, 110, 52, 250, '#24383f', 5); ckHandle(c, 872, 150, 46); ckLabel(c, 'ШАССИ', 872, 232, 9); dBall(c, 872, 286, 20, S); dClock(c, 872, 336, 18);
      ckPlate(c, 300, 368, 424, 56, '#24383f', 5); ckSwitches(c, 326, 392, 12, 34);
    });
  }
};

// F-44 Black Reign (our own design): black and seamless. No frame, no head-up glass (the symbols float in the
// helmet), one glass wall of a panel lit in cyan, and thin lines of light along the canopy rails.
CK.defs.f44 = {
  build(K) {
    ckJetTub(K, { wall: 0x1b1d21, sill: 0x2a2d33, cons: 0x141619, dark: 0x0b0c0e }); ckConsoles(K, { col: '#101216', plate: '#181b20' }); ckStick(K, true); ckThrottle(K, 1);
    for (const s of [-1, 1]) K.pane(0.016, 2.2, s * (K.hw - 0.085), 1.327, -0.5, -Math.PI / 2, 0x40e8ff, 0.9);
    K.pane(0.9, 0.012, 0, CK.GY + 0.02, -0.955, 0, 0x40e8ff, 0.9);
    ckJetPanel(K, (c, P, S) => {
      c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#020508'; ckRR(c, 126, 8, 772, 420, 26); c.fill(); c.strokeStyle = '#40e8ff'; c.lineWidth = 2; ckRR(c, 126, 8, 772, 420, 26); c.stroke();
      c.strokeStyle = 'rgba(64,232,255,0.10)'; c.lineWidth = 1; for (let x = 150; x < 890; x += 28) { c.beginPath(); c.moveTo(x, 14); c.lineTo(x, 422); c.stroke(); } for (let y = 30; y < 420; y += 28) { c.beginPath(); c.moveTo(132, y); c.lineTo(892, y); c.stroke(); }
      const A = { x: 146, y: 56, w: 220, h: 230 }, M = { x: 382, y: 30, w: 260, h: 290 }, R = { x: 658, y: 56, w: 220, h: 230 };
      for (const r of [A, M, R]) { c.strokeStyle = 'rgba(64,232,255,0.7)'; c.lineWidth = 1.5; ckRR(c, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); c.stroke(); }
      ckLiveScr(P, A, '#020508', (c, r, S) => pgAdi(c, r, S, { sky: '#0f3a5c', gnd: '#3a1f4a', tapes: '#40e8ff', sym: '#ff5ad8' })); ckLiveScr(P, M, '#020508', (c, r, S) => pgTsd(c, r, S, { ring: '#40e8ff', friend: '#40ff9a', foe: '#ff3a6a', own: '#ffffff', title: 'F-44' })); ckLiveScr(P, R, '#020508', (c, r, S) => pgRadar(c, r, '#c07aff', S, 'SCAN'));
      P.live(146, 300, 732, 110, (c, S) => { c.fillStyle = '#020508'; c.fillRect(0, 0, 732, 110); ckFont(c, 30, 800); c.textBaseline = 'middle'; const it = [['SPEED', Math.round(S.spd)], ['HEIGHT', Math.round(S.alt)], ['HEADING', String(Math.round(S.hdg)).padStart(3, '0')], ['POWER', Math.round(S.thr * 100) + '%'], ['HULL', Math.round(S.hp * 100) + '%']]; for (let i = 0; i < it.length; i++) { const x = 73 + i * 146; c.textAlign = 'center'; ckFont(c, 13, 700); c.fillStyle = '#40e8ff'; c.fillText(it[i][0], x, 26); ckFont(c, 32, 800); c.fillStyle = '#ffffff'; c.fillText(it[i][1], x, 66); } c.fillStyle = S.ab ? '#ff5ad8' : '#40e8ff'; c.fillRect(20, 96, 692 * S.thr, 5); }, 1.4);
    });
  }
};

// Stealth bomber: a wide flight deck for two under a roof, four panes of windscreen, and for each pilot four
// screens in a T (three across, one under the middle one). Engines and warnings in the centre. No head-up display.
CK.defs.stealth = {
  build(K) {
    const S = K.S, cx = 0.55, wall = 0x3f444a, dark = 0x17191c, frame = 0x202327, gy = CK.GY; K.hw = 0.6;
    S.box(2.5, 0.04, 2.6, 0x24272b, cx, 0.58, -0.45); for (const x of [-0.7, 1.8]) { S.box(0.04, 0.74, 2.6, wall, x, 0.95, -0.45); S.box(0.1, 0.05, 2.6, 0x5a6068, x + (x < 0 ? 0.03 : -0.03), 1.3, -0.45); }
    S.box(2.5, 0.74, 0.04, wall, cx, 0.95, -1.7); S.box(2.44, 0.035, 0.46, dark, cx, gy, -1.19); S.box(2.44, 0.06, 0.05, dark, cx, gy - 0.014, -0.975);
    for (const x of [0, 1.1]) { S.box(0.5, 0.1, 0.5, 0x2c2e31, x, 0.8, -0.12); S.box(0.5, 1.0, 0.1, 0x2c2e31, x, 1.3, 0.2); S.box(0.3, 0.3, 0.12, 0x34373b, x, 1.86, 0.18); }
    S.box(0.34, 0.4, 1.3, 0x2b2f35, cx, 0.78, -0.3); S.box(0.26, 0.5, 1.3, 0x2b2f35, -0.56, 0.83, 0); S.box(0.26, 0.5, 1.3, 0x2b2f35, 1.66, 0.83, 0);
    ckStick(K); { const P2 = new Part(); P2.box(0.035, 0.44, 0.035, 0x111214, 0, 0.22, 0); P2.box(0.055, 0.15, 0.065, 0x1b1c1f, 0, 0.5, -0.008, -0.22, 0, 0); K.mover('col1', P2, 1.1, 0.54, -0.7); }
    ckThrottle(K, 4, cx - 0.075, 0.98, -0.35);
    for (const x of [-0.68, cx, 1.78]) S.box(0.035, 0.9, 0.04, frame, x, gy + 0.36, -1.14, 0.55, 0, 0);   // windscreen posts, none in front of either pilot
    S.box(2.5, 0.05, 0.06, frame, cx, gy + 0.72, -0.86); S.box(2.5, 0.05, 1.7, wall, cx, gy + 0.74, 0.0);
    for (let i = 0; i < 9; i++) S.box(0.05, 0.02, 0.05, i % 3 ? 0x7dffb0 : 0xffc060, 0.1 + i * 0.11, gy + 0.705, -0.5);
    K.panel(2048, 512, 2.36, 0.59, [cx, gy - 0.03 - 0.295 * Math.cos(0.3), -1.055 + 0.295 * Math.sin(0.3)], [-0.3, 0, 0], (c, P, S) => {
      c.fillStyle = '#1d2024'; c.fillRect(0, 0, 2048, 512); ckPlate(c, 40, 4, 1968, 500, '#2b2f35', 14);
      const seat = (px, live) => {
        ckPlate(c, px - 246, 8, 492, 46, '#22252a', 5); ckLcd(c, px - 236, 14, 110, 34, [['HDG', '326'], ['ALT', '12000']], '#7dff9a', 12); ckKeypad(c, px - 116, 16, 8, 1, 28, 30, 4, ['AP', 'HDG', 'NAV', 'ALT', 'SPD', 'APP', 'TF', 'OFF']); ckLamp(c, px + 150, 16, 86, 30, 'CAUTION', '#ffb020', false);
        const o = { btn: 5, b: 15 }, a = ckMfd(c, px - 246, 60, 158, 158, o), b = ckMfd(c, px - 79, 60, 158, 158, o), d = ckMfd(c, px + 88, 60, 158, 158, o), e = ckMfd(c, px - 79, 226, 158, 158, o);
        if (live) { ckLiveScr(P, a, '#0a1420', (c, r, S) => pgMap(c, r, S)); ckLiveScr(P, b, '#101820', (c, r, S) => pgAdi(c, r, S, { tapes: '#ffffff' })); ckLiveScr(P, d, '#02060a', (c, r, S) => pgRadar(c, r, '#7dff9a', S, 'SAR')); ckLiveScr(P, e, '#03100a', (c, r, S) => pgHsi(c, r, S)); }
        else { pgStores(c, a, '#7dff9a', S, { st: ['B', 'B', 'B', 'B'], title: 'BAY', gun: '--' }); pgAdi(c, b, S, { tapes: '#ffffff' }); pgTsd(c, d, S, { title: 'DEF' }); pgText(c, e, '#7dff9a', [['FUEL', '76000'], ['CG', '31.2'], ['BAY', 'CLOSED'], ['EMCON', '2']]); }
        ckPlate(c, px - 246, 226, 160, 158, '#22252a', 5); ckSwitches(c, px - 226, 262, 5, 30); ckSwitches(c, px - 226, 322, 5, 30); ckPlate(c, px + 88, 226, 158, 158, '#22252a', 5); ckKnob(c, px + 130, 270, 18); ckKnob(c, px + 200, 270, 18); ckSwitches(c, px + 112, 340, 4, 32);
      };
      seat(547, true); seat(1501, false);
      const E = ckMfd(c, 944, 60, 160, 158, { btn: 5, b: 15 }); ckLiveScr(P, E, '#02060a', (c, r, S) => pgEng(c, r, S, { n: 4, title: 'ENG' }));
      ckCaution(c, 838, 60, 2, 6, 48, 22, [3]); ckCaution(c, 1112, 60, 2, 6, 48, 22, []); ckPlate(c, 838, 226, 372, 158, '#22252a', 5); ckHandle(c, 890, 256, 50); for (let i = 0; i < 3; i++) ckLamp(c, 930 + i * 24, 262, 20, 16, '', '#40e060', true); ckLabel(c, 'LDG GEAR', 956, 300, 10); ckSwitches(c, 1040, 270, 5, 32); ckSwitches(c, 930, 344, 8, 32);
    });
  }
};

// Second World War fighter: grey-green paint inside, a black panel crowded with round dials (flight dials in the
// white-lined group in the middle and left, engine dials on the right), a reflector gunsight on top, the throttle
// on the left wall, a framed windscreen with a flat armoured-glass front and the long nose ahead with the propeller.
CK.defs.prop = {
  build(K) {
    const S = K.S, green = 0x66755a, dk = 0x48553f, blk = 0x161718, frame = 0x2c3028, hw = 0.47, gy = CK.GY; K.hw = hw;
    S.box(hw * 2, 0.04, 2.4, 0x3c4138, 0, 0.6, -0.4);
    for (const s of [-1, 1]) { S.box(0.04, 0.72, 2.4, green, s * hw, 0.95, -0.4); S.box(0.08, 0.05, 2.4, dk, s * (hw - 0.02), 1.3, -0.4); for (let i = 0; i < 5; i++) S.box(0.03, 0.7, 0.03, dk, s * (hw - 0.03), 0.95, 0.6 - i * 0.45); S.box(0.03, 0.03, 2.4, dk, s * (hw - 0.03), 1.0, -0.4); }
    S.box(hw * 2, 0.72, 0.04, green, 0, 0.95, -1.6);
    S.box(0.13, 0.2, 0.42, blk, -hw + 0.09, 0.98, -0.55); S.cyl(0.075, 0.075, 0.03, 0x2a2a2a, -hw + 0.06, 0.98, -0.05, 0, 0, Math.PI / 2, 1, 12); S.cyl(0.06, 0.06, 0.03, 0x2a2a2a, -hw + 0.06, 0.98, 0.14, 0, 0, Math.PI / 2, 1, 12);   // throttle box, trim wheels
    S.box(0.14, 0.2, 0.34, blk, hw - 0.1, 0.98, -0.5); S.box(0.1, 0.12, 0.2, 0x2a2c2a, hw - 0.08, 1.08, -0.05); S.cyl(0.05, 0.05, 0.03, 0x8a8d92, hw - 0.05, 1.0, -0.85, 0, 0, Math.PI / 2, 1, 10);   // radio boxes, canopy crank
    { const P = new Part(); P.box(0.022, 0.16, 0.022, 0x8a8d92, 0, 0.08, 0); P.ball(0.03, 0x1a1a1a, 0, 0.17, 0); K.mover('throttle', P, -hw + 0.1, 1.06, -0.5); }
    S.box(0.9, 0.035, 0.36, blk, 0, gy, -1.15); S.box(0.9, 0.06, 0.05, blk, 0, gy - 0.014, -0.975);
    S.box(0.46, 0.08, 0.46, 0x4c5246, 0, 0.8, -0.1); S.box(0.46, 0.9, 0.06, 0x4c5246, 0, 1.25, 0.2); S.box(0.5, 0.5, 0.03, 0x343a30, 0, 1.78, 0.25);
    ckStick(K); for (const s of [-1, 1]) S.box(0.12, 0.16, 0.03, 0x3a3d41, s * 0.2, 0.76, -1.3, 0.4, 0, 0);
    S.box(0.13, 0.1, 0.17, blk, 0, gy + 0.065, -1.07); S.box(0.11, 0.045, 0.05, 0x5a3c22, 0, gy + 0.1, -0.975); for (const s of [-1, 1]) S.box(0.008, 0.13, 0.012, blk, s * 0.07, gy + 0.18, -1.09, -0.5, 0, 0); K.pane(0.13, 0.13, 0, gy + 0.18, -1.09, -0.5, 0xffe2a0, 0.2);   // reflector gunsight with its leather pad
    for (const s of [-1, 1]) S.box(0.035, 0.66, 0.04, frame, s * 0.24, gy + 0.3, -1.2, 0.6, 0, s * 0.09);   // the flat armoured windscreen and the arch behind it
    S.box(0.44, 0.035, 0.04, frame, 0, gy + 0.57, -1.01); ckBow(K, { r: hw - 0.01, z: -0.92, lean: 0.22, tall: 1.34, t: 0.03, col: frame, n: 14 });
    S.cyl(0.34, 0.5, 3.5, 0x4a5238, 0, 0.9, -3.35, -Math.PI / 2, 0, 0, 1, 16); S.cyl(0.02, 0.2, 0.5, 0x8a8d92, 0, 0.9, -5.35, -Math.PI / 2, 0, 0, 1, 12);   // the long nose (olive on top against the glare) and the spinner
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) S.box(0.06, 0.05, 0.12, 0x2a2622, s * 0.44, 1.08, -2.2 - i * 0.26);
    K.disc(1.6, 0, 0.9, -5.2, 0xd8d8cc, 0.09);
    K.panel(1024, 512, 0.92, 0.46, [0, gy - 0.03 - 0.23 * Math.cos(0.28), -1.05 + 0.23 * Math.sin(0.28)], [-0.28, 0, 0], (c, P, S) => {
      c.fillStyle = '#262b24'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 60, 6, 904, 430, '#131415', 18);
      c.strokeStyle = '#e8e4d0'; c.lineWidth = 2.5; ckRR(c, 270, 24, 372, 290, 16); c.stroke();
      P.live(276, 30, 360, 278, (c, S) => { c.fillStyle = '#131415'; c.fillRect(0, 0, 360, 278); dAsi(c, 64, 72, 50, S, { max: 800, unit: 'KM/H' }); dCompass(c, 180, 72, 50, S); dBall(c, 296, 72, 50, S); dAlt(c, 64, 206, 50, S); dTurn(c, 180, 206, 50, S); dVsi(c, 296, 206, 50, S); }, 1.5);
      P.live(654, 30, 290, 278, (c, S) => { c.fillStyle = '#131415'; c.fillRect(0, 0, 290, 278); ckDial(c, 72, 72, 50, { n: 10, step: 2, nums: i => 10 + i * 6, v: 0.25 + 0.6 * S.thr, label: 'BOOST', arc: [[0.85, 1, '#d83a2a']] }); dRpm(c, 212, 72, 50, S, { nums: i => i * 4, label: 'RPM x100' }); dGauge(c, 60, 206, 40, 0.5 + 0.2 * S.thr, 'COOLANT', { arc: [[0.4, 0.75, '#2fae4a'], [0.9, 1, '#d83a2a']] }); dGauge(c, 150, 206, 40, 0.6, 'OIL', { arc: [[0.4, 0.8, '#2fae4a']] }); dGauge(c, 240, 206, 40, S.fuel, 'FUEL'); }, 1.5);
      dClock(c, 170, 96, 44); dGauge(c, 170, 220, 36, 0.55, 'SUCTION'); dGauge(c, 110, 290, 26, 0.4, 'O2'); ckKnob(c, 110, 60, 18); ckLabel(c, 'MAGNETO', 110, 92, 10); ckLamp(c, 218, 290, 22, 18, '', '#40e060', true); ckLamp(c, 190, 290, 22, 18, '', '#ff3a2a', false); ckLabel(c, 'WHEELS', 204, 320, 10);
      ckPlate(c, 240, 330, 544, 96, '#1b1c1d', 6); ckSwitches(c, 280, 364, 12, 42, ['GEN', 'BATT', 'PITOT', 'GUNS', 'CAMERA', 'LIGHTS', 'NAV', 'LAND', 'START', 'PRIME', 'COOL', 'OIL']);
      ckKnob(c, 512, 474, 26); ckLabel(c, 'FUEL TANKS', 512, 444, 10); c.fillStyle = '#c0221c'; ckRR(c, 820, 350, 60, 22, 6); c.fill(); ckLabel(c, 'BRAKE', 850, 362, 10, '#ffffff');
    });
  }
};

// B-17 Flying Fortress: two pilots side by side behind control wheels, a wide black panel (flight dials in front
// of the pilot, a wall of engine dials in the middle, each with two needles), the stand between the seats with
// its four throttles, the framed windscreen, and the engines and propellers out on the wings.
CK.defs.b17 = {
  build(K) {
    const S = K.S, cx = 0.47, zinc = 0x6d7b58, dk = 0x4c5840, blk = 0x161718, frame = 0x33382c, od = 0x4a5238, gy = CK.GY; K.hw = 0.5; K.yoke = true;
    S.box(2.0, 0.04, 2.6, 0x3c4138, cx, 0.6, -0.4);
    for (const s of [-1, 1]) { const x = cx + s * 1.0; S.box(0.04, 0.72, 2.6, zinc, x, 0.95, -0.4); S.box(0.08, 0.05, 2.6, dk, x - s * 0.02, 1.3, -0.4); for (let i = 0; i < 5; i++) S.box(0.03, 0.7, 0.03, dk, x - s * 0.03, 0.95, 0.7 - i * 0.5); }
    S.box(2.0, 0.72, 0.04, zinc, cx, 0.95, -1.62); S.box(1.96, 0.035, 0.4, blk, cx, gy, -1.17); S.box(1.96, 0.06, 0.05, blk, cx, gy - 0.014, -0.975);
    for (const x of [0, 0.94]) { S.box(0.48, 0.1, 0.48, 0x5a4630, x, 0.8, -0.1); S.box(0.48, 0.85, 0.08, 0x5a4630, x, 1.24, 0.2); S.box(0.52, 0.5, 0.03, 0x343a30, x, 1.75, 0.26); for (const s of [-1, 1]) S.box(0.12, 0.16, 0.03, 0x3a3d41, x + s * 0.2, 0.76, -1.3, 0.4, 0, 0); }
    S.box(0.28, 0.52, 0.8, blk, cx, 0.9, -0.6); for (let i = 0; i < 4; i++) { S.box(0.02, 0.1, 0.02, 0xc8a040, cx - 0.09 + i * 0.06, 1.2, -0.3); S.box(0.02, 0.09, 0.02, 0xd8d8d8, cx - 0.09 + i * 0.06, 1.2, -0.42); }
    { const P = new Part(); for (let i = 0; i < 4; i++) { P.box(0.02, 0.15, 0.02, 0x8a8d92, i * 0.055, 0.075, 0); P.box(0.045, 0.03, 0.03, 0x1a1a1a, i * 0.055, 0.16, 0); } K.mover('throttle', P, cx - 0.083, 1.16, -0.6); }
    const yoke = (name, x) => { const C = new Part(); C.box(0.05, 0.62, 0.05, 0x1a1b1c, 0, 0.31, 0); const col = K.mover(name, C, x, 0.6, -0.88); const W = new Part(); W.add(new THREE.TorusGeometry(0.16, 0.017, 6, 20, Math.PI * 1.5), 0x15161a, 0, 0, 0, 0, 0, Math.PI * 0.75); W.box(0.31, 0.03, 0.025, 0x15161a, 0, 0, 0); W.cyl(0.05, 0.05, 0.03, 0x9a7a30, 0, 0, 0.012, Math.PI / 2, 0, 0, 1, 12); const wm = new THREE.Mesh(W.build(), K.mat); wm.position.set(0, 0.64, 0.035); col.add(wm); K.movers['wheel' + name] = wm; };
    yoke('stick', 0); yoke('col1', 0.94);
    for (const x of [cx - 0.98, cx, cx + 0.98]) S.box(0.045, 0.8, 0.05, frame, x, gy + 0.33, -1.14, 0.55, 0, 0);
    S.box(2.0, 0.05, 0.06, frame, cx, gy + 0.67, -0.93); S.box(2.0, 0.05, 1.6, zinc, cx, gy + 0.69, -0.1); for (const s of [-1, 1]) { S.box(0.045, 0.72, 0.05, frame, cx + s * 0.99, 1.66, -0.2); S.box(0.045, 0.05, 1.6, frame, cx + s * 0.99, 2.02, -0.2); }
    S.box(1.5, 0.3, 2.4, od, cx, 1.0, -2.85, 0.05, 0, 0); S.dome(0.22, 0xa8c0cc, cx, 1.14, -2.5);   // the nose ahead with the navigator's dome
    S.box(15, 0.26, 3.4, od, cx, 0.7, 0.9);   // the wing, and four engines with their propellers
    for (const dx of [-5.3, -2.75, 2.75, 5.3]) { S.cyl(0.52, 0.6, 2.2, od, cx + dx, 0.82, -1.5, -Math.PI / 2, 0, 0, 1, 14); S.cyl(0.6, 0.6, 0.3, 0x2a2c2a, cx + dx, 0.82, -2.7, Math.PI / 2, 0, 0, 1, 14); S.cyl(0.03, 0.16, 0.35, 0x8a8d92, cx + dx, 0.82, -3.0, -Math.PI / 2, 0, 0, 1, 10); K.disc(1.75, cx + dx, 0.82, -2.95, 0xd8d8cc, 0.11); }
    K.panel(2048, 512, 1.9, 0.475, [cx, gy - 0.03 - 0.2375 * Math.cos(0.28), -1.05 + 0.2375 * Math.sin(0.28)], [-0.28, 0, 0], (c, P, S) => {
      c.fillStyle = '#262b24'; c.fillRect(0, 0, 2048, 512); ckPlate(c, 40, 6, 1968, 440, '#131415', 16);
      c.strokeStyle = '#e8e4d0'; c.lineWidth = 2.5; ckRR(c, 262, 40, 492, 292, 14); c.stroke();
      P.live(268, 46, 480, 280, (c, S) => { c.fillStyle = '#131415'; c.fillRect(0, 0, 480, 280); dAlt(c, 62, 72, 50, S); dAsi(c, 180, 72, 50, S, { max: 640, unit: 'KM/H' }); dBall(c, 298, 72, 50, S); dCompass(c, 416, 72, 50, S); dTurn(c, 62, 208, 50, S); dVsi(c, 180, 208, 50, S); dGauge(c, 298, 208, 50, 0.3, 'RADIO COMPASS', CKA.full); dClock(c, 416, 208, 44); }, 1.5);
      P.live(790, 46, 590, 280, (c, S) => { c.fillStyle = '#131415'; c.fillRect(0, 0, 590, 280); const t = S.thr, two = (x, y, v, lab, o) => ckDial(c, x, y, 48, Object.assign({ n: 10, step: 2, nums: i => i, v, v2: v * 0.96 + 0.02, label: lab }, o)); two(60, 72, 0.25 + 0.6 * t, 'MANIFOLD 1-2', { arc: [[0.85, 1, '#d83a2a']] }); two(176, 72, 0.25 + 0.6 * t, 'MANIFOLD 3-4', { arc: [[0.85, 1, '#d83a2a']] }); two(292, 72, 0.3 + 0.6 * t, 'RPM 1-2'); two(408, 72, 0.3 + 0.6 * t, 'RPM 3-4'); two(524, 72, 0.2 + 0.6 * t, 'FUEL FLOW'); two(60, 208, 0.55, 'FUEL PRESS'); two(176, 208, 0.62, 'OIL PRESS'); two(292, 208, 0.5, 'OIL TEMP'); two(408, 208, 0.45 + 0.25 * t, 'CYL TEMP'); two(524, 208, 0.45 + 0.25 * t, 'CYL TEMP'); }, 1.6);
      for (let i = 0; i < 8; i++) dGauge(c, 1462 + (i % 4) * 124, 110 + Math.floor(i / 4) * 130, 44, [0.2, 0.6, 0.7, 0.4, 0.7, 0.68, 0.72, 0.66][i], ['FLAPS', 'HYDRAULIC', 'SUCTION', 'AIR TEMP', 'FUEL 1', 'FUEL 2', 'FUEL 3', 'FUEL 4'][i]);
      dGauge(c, 130, 110, 44, 0.5, 'DE-ICER'); dGauge(c, 130, 240, 44, 0.7, 'OXYGEN'); ckLamp(c, 880, 14, 130, 24, 'BOMB DOORS', '#ffb020', false); ckLamp(c, 1040, 14, 130, 24, 'BOMBS AWAY', '#ff3a2a', false);
      ckPlate(c, 780, 340, 620, 96, '#1b1c1d', 6); ckSwitches(c, 820, 374, 14, 42, ['MAG 1', 'MAG 2', 'MAG 3', 'MAG 4', 'BATT', 'GEN', 'PITOT', 'LIGHTS', 'NAV', 'LAND', 'START', 'PRIME', 'FUEL', 'ALARM']);
    });
  }
};

// First World War: an open cockpit of wood, wire and doped linen. A padded leather rim, a wicker seat, a little
// wooden board with a few brass dials, two machine guns right in front of your face with a ring and bead sight,
// the top wing overhead on its struts and wires. The triplane is red, barer still, with the middle wing at your elbows.
function ckWW1(K, tri) {
  const S = K.S, linen = tri ? 0xb8221a : 0x8c7a4c, wood = 0x7a5630, dkw = 0x553a20, leather = 0x3a2416, wing = tri ? 0xc42a20 : 0xd9ceb0, metal = 0x8a8c90, hw = 0.42, dy = 1.33; K.hw = hw;
  S.box(hw * 2, 0.04, 2.3, wood, 0, 0.62, -0.3);
  for (const s of [-1, 1]) { S.box(0.04, 0.66, 2.3, linen, s * hw, 0.97, -0.3); S.box(0.05, 0.05, 2.3, dkw, s * (hw - 0.03), 0.92, -0.3); S.box(0.05, 0.05, 2.3, dkw, s * (hw - 0.03), 1.26, -0.3); S.box(0.11, 0.08, 1.45, leather, s * (hw - 0.01), dy, -0.2); for (let i = 0; i < 5; i++) S.box(0.03, 0.64, 0.03, dkw, s * (hw - 0.03), 0.96, 0.6 - i * 0.42); for (let i = 0; i < 4; i++) S.box(0.006, 0.7, 0.006, 0xa8a8a8, s * (hw - 0.035), 0.96, 0.4 - i * 0.42, 0.55, 0, 0); }
  S.box(hw * 2 + 0.1, 0.08, 0.11, leather, 0, dy, 0.52); S.box(0.46, 0.07, 0.44, 0x9a7a48, 0, 0.84, -0.05); S.box(0.46, 0.5, 0.06, 0x9a7a48, 0, 1.12, 0.2);
  { const P = new Part(); P.box(0.03, 0.5, 0.03, 0x2a2a2a, 0, 0.25, 0); if (tri) { P.box(0.17, 0.03, 0.03, 0x2a2a2a, 0, 0.5, 0); for (const s of [-1, 1]) P.box(0.03, 0.09, 0.03, 0x5a3e22, s * 0.07, 0.55, 0); } else P.add(new THREE.TorusGeometry(0.055, 0.013, 5, 14), 0x2a2a2a, 0, 0.56, 0); K.mover('stick', P, 0, 0.64, -0.62); }
  S.box(0.6, 0.04, 0.06, wood, 0, 0.7, -1.2);
  S.box(hw * 2, 0.06, 0.62, tri ? linen : metal, 0, dy - 0.01, -1.24); S.cyl(0.5, 0.52, 1.5, linen, 0, 0.8, -2.0, -Math.PI / 2, 0, 0, 1, 14); S.cyl(0.56, 0.56, 0.5, metal, 0, 0.8, -3.0, Math.PI / 2, 0, 0, 1, 16);   // decking, body and engine cowl ahead
  for (const x of [-0.13, 0.13]) { S.box(0.09, 0.13, 0.36, 0x26282a, x, dy + 0.1, -1.14); S.cyl(0.042, 0.042, 0.95, 0x1c1d1f, x, dy + 0.12, -1.78, Math.PI / 2, 0, 0, 1, 10); for (let i = 0; i < 6; i++) S.box(0.09, 0.012, 0.03, 0x34363a, x, dy + 0.12, -1.4 - i * 0.14); S.box(0.03, 0.04, 0.06, 0x9a7a30, x + Math.sign(x) * 0.06, dy + 0.12, -1.0); }   // the two machine guns
  S.add(new THREE.TorusGeometry(0.07, 0.006, 4, 18), 0x151515, 0, 1.6, -1.32); S.box(0.006, 0.14, 0.006, 0x151515, 0, 1.6, -1.32); S.box(0.14, 0.006, 0.006, 0x151515, 0, 1.6, -1.32); S.box(0.008, 0.14, 0.008, 0x151515, 0, 1.49, -1.32); S.box(0.008, 0.19, 0.008, 0x151515, 0, 1.5, -2.2); S.ball(0.012, 0x151515, 0, 1.6, -2.2);   // ring and bead
  S.box(0.44, 0.012, 0.012, dkw, 0, dy + 0.06, -0.98); K.pane(0.42, 0.17, 0, dy + 0.15, -1.02, -0.4, 0xcfe8f4, 0.14);
  const ty = tri ? 2.2 : 2.32; S.box(7.6, 0.08, 1.3, wing, 0, ty, -1.5); K.pane(7.6, 1.3, 0, ty - 0.045, -1.5, Math.PI / 2, tri ? 0x8a1a14 : 0xbdb294, 1);   // top wing on its struts, braced with wires (its underside is lit through the linen)
  for (const s of [-1, 1]) { for (const z of [-1.95, -1.0]) S.box(0.045, ty - dy + 0.05, 0.05, dkw, s * 0.4, (ty + dy) / 2, z, 0, 0, s * -0.1); S.box(0.007, 1.6, 0.007, 0xb0b0b0, s * 1.05, 1.78, -1.5, 0, 0, s * 1.05); for (const z of [-1.95, -1.05]) S.box(0.06, ty - 0.55, 0.1, dkw, s * 2.9, (ty + 0.62) / 2, z); S.box(0.007, 3.3, 0.007, 0xb0b0b0, s * 1.75, 1.46, -1.5, 0, 0, s * 1.02); }
  S.box(7.2, 0.08, 1.3, wing, 0, 0.62, -1.0); if (tri) for (const s of [-1, 1]) S.box(2.9, 0.08, 1.1, wing, s * (hw + 1.5), dy - 0.04, -1.42);
  K.disc(1.35, 0, 0.8, -3.3, 0xd8c8a0, 0.11);
  K.panel(512, 256, 0.74, 0.37, [0, dy - 0.045 - 0.185 * Math.cos(0.22), -0.94 + 0.185 * Math.sin(0.22)], [-0.22, 0, 0], (c, P, S) => {
    c.fillStyle = '#7a5630'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 26; i++) { c.strokeStyle = i % 3 ? 'rgba(60,36,14,0.25)' : 'rgba(150,110,60,0.25)'; c.lineWidth = 1 + (i % 3); c.beginPath(); c.moveTo(0, 6 + i * 10); c.bezierCurveTo(140, 2 + i * 10 + (i % 5), 330, 12 + i * 10 - (i % 4), 512, 6 + i * 10); c.stroke(); }
    const B = { rim: '#b08d3a', rimHi: 'rgba(255,240,180,0.6)', face: '#efe6c8', ink: '#1c1a16', lab: '#3a3020', nc: '#1c1a16' };
    const bg = document.createElement('canvas'); bg.width = 512; bg.height = 200; bg.getContext('2d').drawImage(P.cv, 0, 0);   // the bare wood, kept to repaint behind the dials
    P.live(0, 0, 512, 200, (c, S) => {
      c.drawImage(bg, 0, 0);
      if (tri) { ckDial(c, 256, 100, 66, Object.assign({ n: 8, step: 1, nums: i => i * 2, v: 0.3 + 0.6 * S.thr, label: 'U/MIN x100' }, B)); ckDial(c, 104, 100, 44, Object.assign({ n: 4, step: 1, nums: i => ['0', '¼', '½', '¾', '1'][i], v: S.fuel, label: 'BENZIN' }, B)); dCompass(c, 410, 104, 48, S, { rim: '#b08d3a', face: '#efe6c8', ink: '#1c1a16', lub: '#a01810' }); }
      else { ckDial(c, 84, 100, 60, Object.assign({ n: 8, step: 1, nums: i => i * 2, v: 0.3 + 0.6 * S.thr, label: 'RPM x100' }, B)); dAsi(c, 222, 86, 50, S, Object.assign({ max: 320, unit: 'KM/H', arc: null }, B)); dAlt(c, 346, 86, 50, S, B); dCompass(c, 456, 136, 38, S, { rim: '#b08d3a', face: '#efe6c8', ink: '#1c1a16', lub: '#a01810' }); c.strokeStyle = '#b08d3a'; c.lineWidth = 16; c.beginPath(); c.arc(284, 60, 150, Math.PI * 0.42, Math.PI * 0.58); c.stroke(); c.strokeStyle = '#dfe8c8'; c.lineWidth = 10; c.beginPath(); c.arc(284, 60, 150, Math.PI * 0.425, Math.PI * 0.575); c.stroke(); c.fillStyle = '#1c1a16'; c.beginPath(); c.arc(284 - Math.max(-1, Math.min(1, S.roll)) * 26, 210 - Math.abs(Math.max(-1, Math.min(1, S.roll))) * 3, 5, 0, 7); c.fill(); }
    }, 1.6);
    for (const x of tri ? [60, 100] : [420, 470]) { c.fillStyle = '#b08d3a'; c.beginPath(); c.arc(x, tri ? 206 : 46, 13, 0, 7); c.fill(); c.strokeStyle = '#3a3020'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, tri ? 206 : 46); c.lineTo(x + 5, (tri ? 206 : 46) - 15); c.stroke(); c.lineCap = 'butt'; }
    ckLabel(c, tri ? 'ZUNDUNG' : 'MAGNETOS', tri ? 80 : 445, tri ? 234 : 74, 10, '#2a2010');
  }, { pot: true });
}
CK.defs.biplane = { build(K) { ckWW1(K, false); } };
CK.defs.triplane = { build(K) { ckWW1(K, true); } };

// ---------- helicopters ----------
// what both helicopters share: the cyclic stick between your knees, the collective lever on the left, pedals,
// and the blur of the rotor overhead
function ckHeliBits(K, x, seatCol) {
  const S = K.S; { const P = new Part(); P.box(0.03, 0.42, 0.03, 0x111214, 0, 0.21, 0, -0.12, 0, 0); P.box(0.055, 0.16, 0.065, 0x1b1c1f, 0, 0.5, -0.03, -0.3, 0, 0); P.box(0.02, 0.02, 0.02, 0xc02020, 0.014, 0.58, -0.07); K.mover('stick', P, x, 0.6, -0.62); }
  S.box(0.04, 0.05, 0.5, 0x1b1c1f, x - 0.33, 0.98, -0.2, 0.35, 0, 0); S.box(0.06, 0.06, 0.14, 0x26282b, x - 0.33, 1.08, -0.44, 0.35, 0, 0);
  S.box(0.5, 0.1, 0.5, seatCol, x, 0.8, -0.12); S.box(0.5, 1.0, 0.1, seatCol, x, 1.3, 0.2); for (const s of [-1, 1]) S.box(0.12, 0.16, 0.03, 0x3a3d41, x + s * 0.2, 0.76, -1.3, 0.4, 0, 0);
  const d = K.disc(6, x, 2.75, 0.4, 0xd0d4d8, 0.06); d.rotation.x = -Math.PI / 2;
}
// attack helicopter (Apache style): a narrow cockpit under flat panes of glass in heavy frames, a square screen
// left and right with buttons all round, warning lights and a little text display between them at the top, the
// standby dials under those, and the keyboard below.
CK.defs.heli_apache = {
  build(K) {
    const S = K.S, hw = 0.45, wall = 0x3a3f36, frame = 0x23261f, dark = 0x15171a, gy = CK.GY; K.hw = hw;
    S.box(hw * 2, 0.04, 2.4, 0x24272b, 0, 0.58, -0.45); for (const s of [-1, 1]) { S.box(0.04, 0.74, 2.4, wall, s * hw, 0.95, -0.45); S.box(0.09, 0.05, 2.4, 0x4c5246, s * (hw - 0.03), 1.3, -0.45); S.box(0.2, 0.46, 1.3, 0x2b2f2a, s * (hw - 0.14), 0.83, 0); }
    S.box(hw * 2, 0.74, 0.04, wall, 0, 0.95, -1.6); S.box(0.86, 0.035, 0.4, dark, 0, gy, -1.16); S.box(0.86, 0.05, 0.05, dark, 0, gy - 0.01, -0.975);
    ckHeliBits(K, 0, 0x2c2e31);
    for (const s of [-1, 1]) { S.box(0.04, 0.8, 0.045, frame, s * 0.36, gy + 0.34, -1.2, 0.5, 0, s * 0.05); S.box(0.04, 0.045, 1.5, frame, s * (hw - 0.02), gy + 0.66, -0.25); S.box(0.04, 0.72, 0.045, frame, s * (hw - 0.02), 1.68, -0.15); }
    S.box(0.78, 0.045, 0.05, frame, 0, gy + 0.68, -1.0); S.box(0.9, 0.04, 1.5, wall, 0, gy + 0.72, -0.2);
    S.box(0.34, 0.2, 1.4, 0x3d4338, 0, 1.05, -2.3, 0.1, 0, 0); S.cyl(0.07, 0.07, 0.5, 0x1c1d1f, 0, 0.92, -3.0, Math.PI / 2, 0, 0, 1, 8);   // the nose ahead with the gun's barrel under it
    K.panel(1024, 512, 0.9, 0.45, [0, gy - 0.025 - 0.225 * Math.cos(0.28), -1.05 + 0.225 * Math.sin(0.28)], [-0.28, 0, 0], (c, P, S) => {
      c.fillStyle = '#1b1d1a'; c.fillRect(0, 0, 1024, 512); ckPlate(c, 40, 4, 944, 500, '#2a2d28', 14);
      const o = { btn: 6, b: 24 }, L = ckMfd(c, 60, 30, 330, 330, o), R = ckMfd(c, 634, 30, 330, 330, o);
      ckLiveScr(P, L, '#0a1420', (c, r, S) => pgMap(c, r, S)); ckLiveScr(P, R, '#0a0c0a', (c, r, S) => { pgFlir(c, r, S, { title: 'TADS', col: '#8cff9a' }); ckFont(c, r.h * 0.07, 800); c.fillStyle = '#8cff9a'; c.textAlign = 'center'; c.fillText(Math.round(S.spd) + ' KM/H   ' + Math.round(S.alt) + ' M', r.w / 2, r.h * 0.93); });
      ckLamp(c, 404, 18, 104, 34, 'MASTER CAUT', '#ffb020', false); ckLamp(c, 516, 18, 104, 34, 'MASTER WARN', '#ff3a2a', false);
      P.live(404, 60, 216, 60, (c, S) => ckLcd(c, 0, 0, 216, 60, [['FUEL', Math.round(600 + 1500 * S.fuel) + ' KG'], ['HULL', Math.round(S.hp * 100) + '%']], '#7dff9a', 18));
      ckPlate(c, 400, 128, 224, 232, '#22241f', 6);
      P.live(404, 132, 216, 224, (c, S) => { c.fillStyle = '#22241f'; c.fillRect(0, 0, 216, 224); dBall(c, 108, 58, 48, S); dAsi(c, 56, 166, 42, S, { max: 400 }); dAlt(c, 160, 166, 42, S); }, 1.3);
      ckPlate(c, 300, 370, 424, 134, '#22241f', 6); ckKeypad(c, 314, 382, 11, 3, 31, 30, 5, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456'.split(''), '#474b43');
      ckPlate(c, 60, 370, 230, 134, '#22241f', 5); ckSwitches(c, 90, 404, 6, 34); ckSwitches(c, 90, 462, 6, 34); ckPlate(c, 734, 370, 230, 134, '#22241f', 5); ckKnob(c, 790, 420, 22); ckKnob(c, 870, 420, 22); ckSwitches(c, 770, 478, 5, 36);
    });
  }
};
// utility helicopter: two seats side by side under a big windscreen, an instrument panel on a stand in the
// middle with clear glass down to your feet on either side of it, round flight dials in front of the pilot,
// the engine and rotor dials and the warning lights in the centre, and the radios on the stand between the seats.
CK.defs.heli_utility = {
  build(K) {
    const S = K.S, cx = -0.47, wall = 0x3a4038, frame = 0x23261f, dark = 0x15171a, gy = CK.GY - 0.03; K.hw = 0.5;
    S.box(2.0, 0.04, 1.9, 0x24272b, cx, 0.58, -0.05); S.box(0.9, 0.04, 0.9, 0x24272b, cx, 0.58, -1.25);   // the floor stops short at the sides: glass down by your feet
    for (const s of [-1, 1]) { const x = cx + s * 1.0; S.box(0.04, 0.74, 1.9, wall, x, 0.95, -0.05); S.box(0.09, 0.05, 1.9, 0x4c5246, x - s * 0.03, 1.3, -0.05); S.box(0.04, 0.045, 0.75, frame, x, 1.3, -1.33, 0, 0, 0); S.box(0.04, 0.045, 0.8, frame, x, 0.6, -1.33); S.box(0.045, 0.74, 0.045, frame, x, 0.95, -1.7); }
    S.box(2.0, 0.045, 0.045, frame, cx, 0.6, -1.7); S.box(0.9, 0.74, 0.04, wall, cx, 0.95, -1.68);
    S.box(1.42, 0.035, 0.4, dark, cx, gy, -1.16); S.box(1.42, 0.05, 0.05, dark, cx, gy - 0.01, -0.975); S.box(1.3, 0.5, 0.06, 0x2a2d28, cx, gy - 0.3, -1.3);   // the hooded panel on its stand
    S.box(0.3, 0.44, 1.2, 0x2a2d28, cx, 0.82, -0.35); for (let i = 0; i < 4; i++) S.box(0.24, 0.012, 0.22, [0x1c1d1f, 0x23261f][i % 2], cx, 1.046, 0.1 - i * 0.26);
    ckHeliBits(K, 0, 0x4a4230); S.box(0.5, 0.1, 0.5, 0x4a4230, -0.94, 0.8, -0.12); S.box(0.5, 1.0, 0.1, 0x4a4230, -0.94, 1.3, 0.2); { const P2 = new Part(); P2.box(0.03, 0.42, 0.03, 0x111214, 0, 0.21, 0, -0.12, 0, 0); P2.box(0.055, 0.16, 0.065, 0x1b1c1f, 0, 0.5, -0.03, -0.3, 0, 0); K.mover('col1', P2, -0.94, 0.6, -0.62); }
    for (const x of [cx - 0.99, cx, cx + 0.99]) S.box(0.045, 0.86, 0.05, frame, x, gy + 0.37, -1.3, 0.5, 0, 0);
    S.box(2.0, 0.05, 0.06, frame, cx, gy + 0.74, -1.08); S.box(2.0, 0.05, 1.9, wall, cx, gy + 0.76, -0.15); S.box(0.5, 0.03, 0.7, 0x2a2d28, cx, gy + 0.72, -0.5); for (let i = 0; i < 10; i++) S.box(0.03, 0.03, 0.03, i % 3 ? 0xd8d8d8 : 0xd04030, cx - 0.18 + (i % 5) * 0.09, gy + 0.7, -0.35 - Math.floor(i / 5) * 0.3);   // overhead switches
    for (const s of [-1, 1]) { S.box(0.045, 0.74, 0.05, frame, cx + s * 1.0, 1.68, -0.2); S.box(0.045, 0.05, 1.9, frame, cx + s * 1.0, 2.04, -0.15); }
    K.panel(2048, 512, 1.4, 0.35, [cx, gy - 0.025 - 0.175 * Math.cos(0.25), -1.05 + 0.175 * Math.sin(0.25)], [-0.25, 0, 0], (c, P, S) => {
      c.fillStyle = '#1b1d1a'; c.fillRect(0, 0, 2048, 512); ckPlate(c, 20, 4, 2008, 500, '#262924', 14);
      const px = 1024 + 0.47 / 1.4 * 2048;   // the pilot sits on the right
      P.live(px - 250, 20, 500, 400, (c, S) => { c.fillStyle = '#262924'; c.fillRect(0, 0, 500, 400); dAsi(c, 84, 104, 74, S, { max: 400 }); dBall(c, 250, 104, 78, S); dAlt(c, 416, 104, 74, S); dTurn(c, 84, 300, 70, S); dCompass(c, 250, 300, 78, S); dVsi(c, 416, 300, 70, S); }, 1.6);
      P.live(770, 20, 500, 250, (c, S) => { c.fillStyle = '#262924'; c.fillRect(0, 0, 500, 250); const q = Math.min(1, 0.35 + S.spd / 260); ckDial(c, 90, 110, 80, { n: 10, step: 2, nums: i => i * 12, v: 0.82, v2: 0.8, label: 'ROTOR / ENG RPM', arc: [[0.74, 0.88, '#2fae4a'], [0.88, 1, '#d83a2a']] }); ckDial(c, 260, 86, 62, { n: 10, step: 2, nums: i => i * 10, v: q * 0.8, label: 'TORQUE %', arc: [[0, 0.8, '#2fae4a'], [0.8, 1, '#d83a2a']] }); ckDial(c, 410, 86, 62, { n: 10, step: 2, nums: i => i, v: 0.4 + q * 0.3, label: 'TGT', arc: [[0.8, 1, '#d83a2a']] }); dGauge(c, 250, 206, 36, S.fuel, 'FUEL'); dGauge(c, 340, 206, 36, 0.6, 'OIL'); dGauge(c, 430, 206, 36, 0.55, 'HYD'); }, 1.5);
      ckCaution(c, 780, 290, 6, 5, 76, 30, [7]); ckLamp(c, 780, 458, 150, 36, 'MASTER CAUTION', '#ffb020', false); ckLamp(c, 944, 458, 150, 36, 'FIRE', '#ff3a2a', false);
      const cp = 1024 - 0.47 / 1.4 * 2048; dAsi(c, cp - 166, 124, 74, S, { max: 400 }); dBall(c, cp, 124, 78, S); dAlt(c, cp + 166, 124, 74, S); dTurn(c, cp - 166, 320, 70, S); dCompass(c, cp, 320, 78, S); dVsi(c, cp + 166, 320, 70, S); ckLcd(c, 1110, 458, 150, 36, ['118.300'], '#ffb040', 22);
    });
  }
};
// which cockpit a helicopter gets (the hoverboard, balloon and blimp have none)
function heliCockpitStyle(v) { return v.type === 'apache' ? 'heli_apache' : v.type === 'heli' || v.type === 'blackhawk' ? 'heli_utility' : null; }
const _heliCk = {}; CK.heliPl = { quat: new THREE.Quaternion(), pos: null, speed: 0, throttle: 0.5, hp: 1, maxHp: 1, team: '', kind: 'heli' };
// put the cockpit round the pilot of this helicopter and keep its instruments alive; returns it (or null)
function heliCockpit(v) {
  const st = heliCockpitStyle(v); if (!st) return null;
  const ck = _heliCk[st] || (_heliCk[st] = ckBuild(st));
  if (ck.parent !== v.model.g) { v.model.g.add(ck); ck.position.set(0 - CK.eye.x, 1.95 - CK.eye.y, -2.0 - CK.eye.z); }
  ck.visible = true; ck.full.visible = true;
  const pl = CK.heliPl; pl.quat.copy(vehicleQuat(v)); pl.pos = v.pos; pl.speed = Math.abs(v.speed || 0); pl.throttle = clamp(0.45 + pl.speed / (v.T.maxSpeed || 50) * 0.55, 0, 1); pl.hp = v.hp; pl.maxHp = v.T.hp; pl.team = v.team; pl.self = v; pl.aimYaw = undefined; pl.aimPitch = v.pitch - (v.steer || 0) * 0; pl.inR = -(v.steer || 0) * 1.5;
  ckTick(pl, ck); return ck;
}
function heliCockpitOff(v) { for (const k in _heliCk) { const ck = _heliCk[k]; if (ck.parent === v.model.g) { ck.visible = false; v.model.g.remove(ck); } } }

// ---------- the head-up display drawn on the glass ----------
// where the glass is on the screen: centre, half width and height in pixels, and how far it is tilted
const _ckV = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function ckHudFrame(pl, W, H) {
  const ck = typeof _cockpit !== 'undefined' && _cockpit, hud = ck && ck.userData.hud; if (!hud || !ck.visible || !ck.parent) return null;
  if (typeof MC !== 'undefined' && MC) return { off: true };   // riding a missile: the camera is not in the cockpit
  camera.updateMatrixWorld(); ck.updateWorldMatrix(true, false);
  const m = ck.matrixWorld, p = (i, x, y, z) => _ckV[i].set(x, y, z).applyMatrix4(m).project(camera);
  const c0 = p(0, hud.x, hud.y, hud.z), r = p(1, hud.x + hud.w / 2, hud.y, hud.z), t = p(2, hud.x, hud.y + hud.h / 2, hud.z);
  if (c0.z > 1 || Math.abs(c0.x) > 1.25 || Math.abs(c0.y) > 1.25) return { off: true };
  const x = (c0.x + 1) / 2 * W, y = (1 - c0.y) / 2 * H, rx = (r.x + 1) / 2 * W - x, ry = (1 - r.y) / 2 * H - y, tx = (t.x + 1) / 2 * W - x, ty = (1 - t.y) / 2 * H - y;
  return { x, y, hw: Math.hypot(rx, ry), hh: Math.hypot(tx, ty), ang: Math.atan2(ry, rx) };
}
// horizon and pitch ladder true to the world but only seen through the glass; speed, height and heading fixed on it
function ckDrawHud(c, pl, G, e, W, H, green) {
  const cx = W / 2, cy = H / 2, f = (H / 2) / Math.tan(camera.fov * Math.PI / 360), s = clamp(G.hw / 135, 0.66, 1.7), HW = G.hw / s, HH = G.hh / s, font = (w, px) => `${w} ${px}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  c.strokeStyle = green; c.fillStyle = green; c.lineWidth = 1.5 * Math.max(1, s); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.save(); c.translate(G.x, G.y); c.rotate(G.ang); c.beginPath(); c.rect(-G.hw, -G.hh, G.hw * 2, G.hh * 2); c.restore(); c.save(); c.clip();
  const dx = G.x - cx, dy = G.y - cy, ce = Math.cos(e.z), se = Math.sin(e.z), gx = dx * ce + dy * se, gy = -dx * se + dy * ce;
  c.save(); c.translate(cx, cy); c.rotate(e.z); c.font = font(600, Math.round(11 * s));
  for (let d = -80; d <= 80; d += 10) {
    const a = e.x - d * Math.PI / 180; if (Math.abs(a) > 1.2) continue; const y = Math.tan(a) * f; if (Math.abs(y - gy) > G.hh * 1.3 || (d && Math.abs(y - gy) < 22 * s)) continue;
    const w0 = 24 * s, w1 = d === 0 ? G.hw * 1.2 : 52 * s; c.setLineDash(d < 0 ? [6, 5] : []); c.beginPath(); c.moveTo(gx - w1, y); c.lineTo(gx - w0, y); c.moveTo(gx + w0, y); c.lineTo(gx + w1, y); c.stroke();
    if (d) { c.fillText(Math.abs(d), gx - w1 - 10 * s, y); c.fillText(Math.abs(d), gx + w1 + 10 * s, y); }
  }
  c.setLineDash([]); c.restore();
  const nose = pl.pos.clone().addScaledVector(planeFwd(pl), 400).project(camera);   // the gun cross: where the nose points
  if (nose.z < 1) { const nx = (nose.x + 1) / 2 * W, ny = (1 - nose.y) / 2 * H, q = 7 * s; c.beginPath(); c.arc(nx, ny, q, 0, Math.PI * 2); c.moveTo(nx - q * 2.6, ny); c.lineTo(nx - q, ny); c.moveTo(nx + q, ny); c.lineTo(nx + q * 2.6, ny); c.moveTo(nx, ny - q); c.lineTo(nx, ny - q * 1.9); c.stroke(); }
  c.restore();
  c.save(); c.translate(G.x, G.y); c.rotate(G.ang); c.scale(s, s); c.lineWidth = 1.5;
  const hdg = ((-e.y * 180 / Math.PI) % 360 + 360) % 360, ty = -HH + 22, tw = HW * 0.62;   // heading tape along the top of the glass
  c.beginPath(); c.moveTo(-tw, ty + 10); c.lineTo(tw, ty + 10); c.stroke(); c.font = font(600, 11);
  for (let d = Math.ceil((hdg - 40) / 5) * 5; d <= hdg + 40; d += 5) {
    const x = (d - hdg) * 3; if (Math.abs(x) > tw) continue; c.beginPath(); c.moveTo(x, ty + 10); c.lineTo(x, ty + (d % 10 ? 6 : 2)); c.stroke();
    if (d % 30 === 0) { const n = ((d % 360) + 360) % 360; c.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[n] || String(n / 10).padStart(2, '0'), x, ty - 6); }
  }
  c.beginPath(); c.moveTo(0, ty + 12); c.lineTo(-4, ty + 19); c.lineTo(4, ty + 19); c.closePath(); c.fill();
  const bx = HW - 36, box = (x, label, val, sub) => { c.fillStyle = 'rgba(0,16,6,0.32)'; c.fillRect(x - 31, -12, 62, 24); c.strokeRect(x - 31, -12, 62, 24); c.fillStyle = green; c.font = font(700, 15); c.fillText(val, x, 0.5); c.font = font(600, 9); c.fillText(label, x, -19); c.font = font(600, 10); c.fillText(sub, x, 21); };
  const alt = Math.round(pl.pos.y - heightAt(pl.pos.x, pl.pos.z));
  box(-bx, 'KM/H', Math.round(pl.speed * 3.6), 'THR ' + Math.round(pl.throttle * 100) + (pl.ab ? ' AB' : '')); box(bx, 'HEIGHT', alt, Math.round(pl.hp / pl.maxHp * 100) + '% hull');
  if (pl.abFuel !== undefined && isFighterJet(pl.kind)) { c.strokeRect(-bx - 31, 29, 62, 5); c.fillRect(-bx - 31, 29, 62 * pl.abFuel, 5); }
  if (pl.pullUp) { c.font = font(800, 18); c.fillText('PULL UP', 0, HH * 0.56); }
  else if (pl.locked) { c.font = font(800, 16); c.fillStyle = '#ffd54f'; c.fillText('MISSILE LOCK', 0, HH * 0.56); }
  c.restore();
}

// ---------- plugging into the game ----------
{
  const oldStyle = cockpitStyle, oldBuild = buildCockpit;
  Object.assign(CK.defs, { p38: CK.defs.prop, me262: CK.defs.prop, f4: CK.defs.f14, a10: CK.defs.f16, sr71: CK.defs.f14 });   // the newer planes borrow the closest cockpit (planes2.js)
  cockpitStyle = function (pl) { const k = pl && pl.kind; return CK.defs[k] ? k : oldStyle(pl); };
  buildCockpit = function (st) { return CK.defs[st] ? ckBuild(st) : oldBuild(st); };
}
