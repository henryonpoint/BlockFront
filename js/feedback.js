// ===================== feedback.js : the Feature request box on the home screen =====================
// Ideas go on a shared list (the artifact's db, collection "requests") so Dad can read them and
// mark each one yes / maybe / no / done. When the list can't be written from this browser (signed out,
// or a copy of the game outside Claude), the idea is kept on this computer and sent the next time it can be.
const FEAT_LOCAL = 'bf_feat_local';
const FEAT_STATUS = { new: 'New', yes: 'Yes!', maybe: 'Maybe', no: 'Not now', done: 'Done' };
let featWhy = 'starting', featDb = null, featUser = null, featBoss = false, featShared = [], featStarted = false, featLive = false, featTimer = null, featSending = false;

const featLocal = () => { try { const a = JSON.parse(localStorage.getItem(FEAT_LOCAL) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const featKeep = a => { try { localStorage.setItem(FEAT_LOCAL, JSON.stringify(a.slice(-60))); } catch (e) { } };
const featClean = (s, n) => String(s || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const featId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function featMsg(t, bad) { const m = $('featMsg'); if (m) { m.textContent = t || ''; m.style.color = bad ? '#ff9a9a' : '#9ff0b8'; } }

let _featDone = null;
const featReady = () => _featDone || Promise.resolve();
function featStart() { if (!_featDone) _featDone = featStart2(); return _featDone; }
async function featStart2() {
  if (featStarted) return; featStarted = true;
  featRender();
  let t = 0;   // the Claude page API arrives a moment after the page loads (never in a plain copy of the game)
  while ((typeof claude === 'undefined' || !claude.use) && t < 40) { await new Promise(r => setTimeout(r, 100)); t++; }
  if (typeof claude === 'undefined' || !claude.use) { featWhy = 'no Claude page API (plain copy of the game)'; featRender(); return; }
  try { featDb = await claude.use('db'); } catch (e) { featDb = null; featWhy = 'db error ' + ((e && (e.code || e.message)) || e); }
  if (!featDb && featWhy === 'starting') featWhy = 'db not available (signed out?)';
  if (featDb) featWhy = 'connected';
  try { featUser = await claude.use('user'); } catch (e) { featUser = null; }
  if (featUser) { try { featBoss = !!(await featUser.isOwner()) || !!(await featUser.canEdit()); } catch (e) { featBoss = false; } }
  if (!featDb) { featRender(); return; }
  featTimer = setTimeout(() => { if (!featLive) { featTimer = null; featRender(); } }, 10000);
  try {
    featDb.collection('requests').orderBy('created', 'desc').limit(300).onSnapshot(snap => {
      featShared = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
      if (!snap.metadata.fromCache) { featLive = true; if (featTimer) { clearTimeout(featTimer); featTimer = null; } }
      featRender();
    }, () => { featLive = false; if (featTimer) { clearTimeout(featTimer); featTimer = null; } featRender(); });
  } catch (e) { featRender(); }
  featFlush();
}

// send any ideas that were kept on this computer
async function featFlush() {
  if (!featDb || featSending) return;
  const list = featLocal(); if (!list.length) return;
  featSending = true; const left = [];
  for (const r of list) {
    try { await featDb.collection('requests').doc(r.id).set(r); }
    catch (e) { featWhy = 'send refused: ' + ((e && (e.code || e.message)) || e); left.push(r); if (e && (e.code === 'invalid_argument' || e.code === 'quota_exceeded' || e.code === 'revoked')) { left.push(...list.slice(list.indexOf(r) + 1)); break; } }
  }
  featKeep(left); featSending = false; featRender();
}

async function featSend() {
  const text = featClean($('featText').value, 600), name = featClean($('featName').value, 16) || featClean($('nameIn').value, 16) || 'Someone';
  if (text.length < 3) { featMsg('Type your idea first.', true); return; }
  const r = { id: featId(), name, text, status: 'new', created: new Date().toISOString(), build: typeof GAME_BUILD !== 'undefined' ? GAME_BUILD : 0 };
  $('featSend').classList.add('wait');
  let shared = false;
  if (!featDb && featStarted) await featReady();
  if (featDb) { try { await featDb.collection('requests').doc(r.id).set(r); shared = true; } catch (e) { shared = false; featWhy = 'send refused: ' + ((e && (e.code || e.message)) || e); } }
  if (!shared) { const a = featLocal(); a.push(r); featKeep(a); }
  $('featSend').classList.remove('wait');
  $('featText').value = '';
  featMsg(shared ? 'Sent! Your idea is on the list.' : 'Saved on this computer. It goes on the list next time the game is opened in Claude while signed in. (' + featWhy + ')');
  featRender();
}

async function featSetStatus(id, st) {
  if (!featDb || !featBoss || !FEAT_STATUS[st]) return;
  try { await featDb.collection('requests').doc(id).update({ status: st }); } catch (e) { featMsg('Could not change that one. Try again.', true); }
}

function featRender() {
  const box = $('featList'); if (!box) return;
  const mine = featLocal(), seen = new Set(featShared.map(r => r.id));
  const rows = featShared.map(r => ({ r, local: false })).concat(mine.filter(r => !seen.has(r.id)).map(r => ({ r, local: true })));
  rows.sort((a, b) => String(b.r.created || '').localeCompare(String(a.r.created || '')));
  const cnt = $('featCount'); if (cnt) cnt.textContent = rows.length ? `(${rows.length})` : '';
  const dg = $('featDiag'); if (dg) dg.textContent = featWhy === 'connected' ? (featLive ? 'Shared list: connected' : 'Shared list: connecting...') : 'Shared list: ' + featWhy;
  box.textContent = '';
  if (!rows.length) {
    const p = document.createElement('p'); p.className = 'small';
    p.textContent = featDb && !featLive && featTimer ? 'Loading...' : 'No ideas yet. Be the first!';
    box.appendChild(p); return;
  }
  for (const { r, local } of rows) {
    const d = document.createElement('div'); d.className = 'idea';
    const t = document.createElement('div'); t.className = 't'; t.textContent = featClean(r.text, 600); d.appendChild(t);
    const m = document.createElement('div'); m.className = 'm';
    const who = document.createElement('span'); const when = r.created ? new Date(r.created) : null;
    who.textContent = (featClean(r.name, 16) || 'Someone') + (when && !isNaN(when) ? ' · ' + when.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''); m.appendChild(who);
    const st = FEAT_STATUS[r.status] ? r.status : 'new';
    const tag = document.createElement('span');
    if (local) { tag.className = 'tag local'; tag.textContent = 'Waiting to send'; }
    else { tag.className = 'tag ' + st; tag.textContent = FEAT_STATUS[st]; }
    m.appendChild(tag);
    if (featBoss && !local) {   // Dad's buttons: decide what gets built
      const pick = document.createElement('div'); pick.className = 'pick';
      for (const k of ['yes', 'maybe', 'no', 'done']) {
        const b = document.createElement('span'); b.textContent = FEAT_STATUS[k]; if (k === st) b.className = 'on';
        b.addEventListener('click', e => { e.stopPropagation(); featSetStatus(r.id, k === st ? 'new' : k); });
        pick.appendChild(b);
      }
      m.appendChild(pick);
    }
    d.appendChild(m); box.appendChild(d);
  }
}

(function () {
  const btn = $('featBtn'), panel = $('featPanel'); if (!btn || !panel) return;
  const close = () => panel.classList.remove('on');
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (typeof closeLobbyPanels === 'function') closeLobbyPanels();
    if (!$('featName').value) $('featName').value = featClean($('nameIn').value, 16);
    featMsg(''); panel.classList.add('on'); featStart(); featFlush(); featRender();
    setTimeout(() => $('featText').focus(), 50);
  });
  $('featBack').addEventListener('click', e => { e.stopPropagation(); close(); });
  $('featSend').addEventListener('click', e => { e.stopPropagation(); featSend(); });
  panel.addEventListener('click', e => { e.stopPropagation(); if (e.target === panel) close(); });
  for (const id of ['featName', 'featText']) $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); if (id === 'featText' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) featSend(); });
  if (featLocal().length) setTimeout(featStart, 1500);   // ideas kept from before: try to send them now
})();
