// ===================== covert.js : quiet guns for covert missions =====================
// Two suppressed guns for sale in the shop on every map: a Silenced Pistol and an AR-15 with a long suppressor and a
// red dot. Their shots are a soft cough instead of a bang, the flash is tiny, and on the night raid (Zero Dark
// Thirty) they hardly make any noise, so the compound does not wake up.
if (typeof WEAPONS !== 'undefined' && typeof zRifleModel === 'function' && !WEAPONS.some(w => w.id === 'ar15')) {
  const M = zGunMats(), blackM = Object.assign({}, M, { fde: M.blk });   // the AR-15 is all black (the raid rifle is tan)
  const add = (w, model) => { w.model = vmMerge(model); w.model.g.visible = false; vmHolder.add(w.model.g); WEAPONS.push(w); };
  add({ id: 'spistol', name: 'Silenced Pistol', build: 'pistol', type: 'hit', rate: 0.16, spread: 0.005, dmg: 38, force: 4, pellets: 1, recoil: 0.035, sfx: 'supp', mag: 15, reserve: 150, reloadT: 1.1, price: 300, tracer: 0xb8ffc8, quiet: true }, zPistolModel(M));
  add({ id: 'ar15', name: 'AR-15 (silenced)', build: 'm16', type: 'hit', rate: 0.11, spread: 0.006, dmg: 36, force: 5, pellets: 1, recoil: 0.02, sfx: 'supp', mag: 30, reserve: 210, reloadT: 1.8, price: 700, tracer: 0xb8ffc8, quiet: true }, zRifleModel(blackM));
}
// the quiet shot: a soft cough and the click of the action
if (typeof SFX !== 'undefined' && !SFX.supp) SFX.supp = (v = 1) => {
  if (typeof nz === 'function' && typeof tn === 'function') { nz('bandpass', 1500, 0.05, 0.32 * v, 1.3); nz('lowpass', 420, 0.08, 0.3 * v); tn('square', 2600, 1800, 0.015, 0.03 * v, 0.02); }
  else if (typeof noiseHit === 'function') noiseHit(1400, 0.06, 0.25 * v);
};
