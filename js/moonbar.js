// ===================== moonbar.js : power-up drinks at the Tranquility Bar (inside the Mega Dozer) =====================
// Walk up to the bar in the Mega Dozer's lounge and press E: the barman's menu of power-up drinks. Each costs money and
// lasts a while: Rocket Fuel (run much faster), Moon Jump Mojito (huge jumps), Force Field Fizz (take half damage),
// Starlight Spritz (full health and full ammo straight away). Press 1 to 4 (or click) to buy, E to close.
const BAR_DRINKS = [
  { key: 'speed', name: 'Rocket Fuel', desc: 'Run super fast for 45 seconds', price: 150, col: '#ff8a3a', time: 45 },
  { key: 'jump', name: 'Moon Jump Mojito', desc: 'Giant jumps for 45 seconds', price: 150, col: '#7dff9a', time: 45 },
  { key: 'shield', name: 'Force Field Fizz', desc: 'Take half damage for 45 seconds', price: 200, col: '#7ad0ff', time: 45 },
  { key: 'heal', name: 'Starlight Spritz', desc: 'Full health and full ammo now', price: 100, col: '#ffd86a', time: 0 },
];
const BAR = { open: false, el: null, fx: {}, chip: null };
function openBarMenu() {
  if (!BAR.el) {
    const d = document.createElement('div'); d.id = 'barMenu';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);background:rgba(250,248,242,.97);color:#1c2230;border:2px solid #d4af37;border-radius:16px;padding:16px 18px;font:500 15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;z-index:20;box-shadow:0 10px 40px rgba(0,0,0,.5)';
    document.body.appendChild(d); BAR.el = d;
    d.addEventListener('pointerdown', e => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); e.stopPropagation(); barBuy(+b.dataset.i); } else if (e.target.closest('[data-close]')) { e.preventDefault(); closeBarMenu(); } });
  }
  BAR.open = true; barDraw(); BAR.el.style.display = 'block';
  if (!IS_TOUCH && document.exitPointerLock) document.exitPointerLock();
}
function barDraw() {
  const rows = BAR_DRINKS.map((D, i) => `<div data-i="${i}" style="display:flex;align-items:center;gap:12px;padding:10px 12px;margin:6px 0;border-radius:10px;background:#fff;border:1px solid #e4dccb;cursor:pointer">
    <span style="flex:none;width:30px;height:30px;border-radius:50%;background:${D.col};display:flex;align-items:center;justify-content:center;font-weight:800;color:#1c2230">${i + 1}</span>
    <span style="flex:1"><b>${D.name}</b><br><span style="color:#5a6070;font-size:13px">${D.desc}</span></span><span style="font-weight:700">$${D.price}</span></div>`).join('');
  BAR.el.innerHTML = `<div style="font-size:19px;font-weight:700;margin-bottom:2px">The Tranquility Bar</div><div style="color:#5a6070;margin-bottom:6px">Power-up drinks. You have <b>$${player.money}</b></div>${rows}
    <div data-close style="text-align:center;margin-top:8px;padding:8px;border-radius:10px;background:#1c2230;color:#fff;cursor:pointer">Close (E)</div>`;
}
function closeBarMenu() { BAR.open = false; if (BAR.el) BAR.el.style.display = 'none'; if (!IS_TOUCH && typeof lockPointer === 'function' && playing) lockPointer(); }
function barBuy(i) {
  const D = BAR_DRINKS[i]; if (!D) return;
  if (player.money < D.price) { showMessage(`Not enough money for a ${D.name} ($${D.price})`, 2); return; }
  player.money -= D.price;
  if (D.key === 'heal') { player.hp = 100; refillAmmo(); }
  else BAR.fx[D.key] = D.time;
  barApply();
  showMessage(`${D.name}! ${D.desc}`, 2.5);
  if (typeof tn === 'function' && typeof actx !== 'undefined' && actx) { tn('sine', 520, 980, 0.25, 0.1); tn('sine', 780, 1400, 0.25, 0.08, 0.1); }
  const fl = document.createElement('div'); fl.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:9;background:${D.col};opacity:.35;transition:opacity .8s`; document.body.appendChild(fl); setTimeout(() => { fl.style.opacity = '0'; }, 30); setTimeout(() => fl.remove(), 900);
  barDraw();
}
function barApply() {
  player.speedMul = BAR.fx.speed > 0 ? 1.8 : 1;
  player.jumpMul = BAR.fx.jump > 0 ? 2.6 : 1;
  player.dmgMul = BAR.fx.shield > 0 ? 0.5 : 0;
}
function updateMoonBar(dt) {
  let any = false, html = '';
  for (const D of BAR_DRINKS) { const t = BAR.fx[D.key]; if (!(t > 0)) continue; BAR.fx[D.key] = t - dt; any = true; html += `<span style="display:inline-block;margin:0 4px;padding:3px 9px;border-radius:9px;background:rgba(0,0,0,.5);border:1px solid ${D.col};color:${D.col}">${D.name} ${Math.ceil(t)}s</span>`; if (BAR.fx[D.key] <= 0) { barApply(); showMessage(`Your ${D.name} wore off`, 1.5); } }
  if (!player.alive && any) { BAR.fx = {}; barApply(); }   // (drinks don't last past a respawn)
  if (!BAR.chip) { BAR.chip = document.createElement('div'); BAR.chip.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);font:600 13px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;pointer-events:none;z-index:6'; document.body.appendChild(BAR.chip); }
  BAR.chip.innerHTML = html; BAR.chip.style.display = html ? 'block' : 'none';
  if (BAR.open && !player.alive) closeBarMenu();
}
addEventListener('keydown', e => {
  if (!BAR.open || e.repeat) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= BAR_DRINKS.length) { e.stopImmediatePropagation(); barBuy(n - 1); }
  else if (e.code === 'KeyE' || e.code === 'Escape') { e.stopImmediatePropagation(); closeBarMenu(); }
}, true);
