/* APP LOGIC: rendering and interaction. Data lives in /data. */

/* ---- helpers & state ---- */
const KWMAP = {}; KW.forEach(k => KWMAP[k[0]] = k);
const kb = id => {
  const k = KWMAP[id]; if (!k) return '';
  const cls = k[2]==='Weapon' ? ' kw-weapon' : k[2]==='Army' ? ' kw-army' : '';
  return `<a href="#kw-${id}" class="kw-btn${cls}">${k[1].toUpperCase()} <span class="kw-dot">ⓘ</span></a>`;
};
const L = t => (t||'').replace(/\[\[([a-z-]+)\|([^\]]+)\]\]/g,(m,i,x)=>`<a href="#kw-${i}" class="kw-btn">${x} <span class="kw-dot">ⓘ</span></a>`);
const has = (u,k) => u.k.includes(k);
let hyper = 'swarming';

/* ---- loadouts (uses OPTS from data/options.js) ---- */
const loadout = {};
const lo = u => loadout[u.id] || (loadout[u.id] = {pick:OPTS[u.id].def, sp:{}});
const spTotal = u => Object.values(lo(u).sp || {}).reduce((a,b)=>a+b,0);
const optPts = u => {
  const o = OPTS[u.id];
  return (o && o.pts) ? (o.pts[lo(u).pick] || 0) : 0;
};
function modelsOf(u) {
  const o = OPTS[u.id]; if (!o) return u.m;
  const l = lo(u), w = o.picks[l.pick][0];
  if (!o.specials) {
    return o.replaceWeapon ? u.m.replace(o.replaceWeapon, w) : `${u.m} (${w})`;
  }
  const sp = Object.keys(l.sp || {}).filter(k=>l.sp[k]>0).map(k=>`${l.sp[k]}x Termagant w/ ${k}`);
  return `${o.size - spTotal(u)}x Termagants: Chitinous claws and teeth, ${w}` + (sp.length ? '; ' + sp.join(', ')  : '');
}
function profsOf(u) {
  const o = OPTS[u.id]; if (!o) return u.prof;
  const l = lo(u), r = o.picks[l.pick].slice();
  if (!o.specials) {
    return u.prof.map(p => p.t === 'Ranged Weapons'
      ? { ...p, r: p.r.map(row => row[0] === o.replaceWeapon ? r : row) }
      : p);
  }
  const n = o.size - spTotal(u);
  const rows = [[`${r[0]} (x${n})`, ...r.slice(1)]].concat(Object.keys(l.sp || {}).filter(k=>l.sp[k]>0).map(k=>[`${o.specials[k][0]} (x${l.sp[k]})`, ...o.specials[k].slice(1)]));
  return u.prof.map(p => p.t === 'Ranged Weapons' ? {...p, r: rows} : p.t === 'Melee Weapons' ? {...p, r: [[`Chitinous claws and teeth (x${o.size})`, ...p.r[0].slice(1)]]} : p);
}
function optsHtml(u) {
  const o = OPTS[u.id]; if (!o) return ''; const l = lo(u);
  const picksHtml = `<div class="modal-section-label">${o.pickLabel}</div><div class="det-grid">${Object.keys(o.picks).map(k => {
    const pCost = (o.pts && o.pts[k]) ? ` (+${o.pts[k]} pts)` : '';
    return `<button type="button" class="det-btn${l.pick===k?' active':''}" onclick="setPick('${u.id}','${k}')"><strong>${o.picks[k][0]}${pCost}</strong><span>${o.picks[k][1]} · A${o.picks[k][2]} · S${o.picks[k][4]}</span></button>`;
  }).join('')}</div>`;
  const specialsHtml = o.specials
    ? `<div class="modal-section-label">Special weapons (0–2 each)</div>${Object.keys(o.specials).map(k => { const c = (l.sp || {})[k] || 0; return `<div class="selector-row"><div class="selector-left"><div class="selector-info"><span class="selector-name">Termagant w/ ${k}</span></div></div><div class="selector-right"><span class="stepper"><button type="button" class="step-btn" onclick="setSpecial('${u.id}','${k}',${c-1})" aria-label="Remove one">−</button><span class="step-count">${c}</span><button type="button" class="step-btn" onclick="setSpecial('${u.id}','${k}',${c+1})" aria-label="Add one">+</button></span></div></div>`; }).join('')}`
    : '';
  return `<div class="card-body">${picksHtml}${specialsHtml}</div>`;
}
function setPick(id, k) { lo({id}).pick = k; render(); }
function setSpecial(id, k, n) { const l = lo({id}); l.sp = l.sp || {}; n = Math.max(0, Math.min(2, n)); if (n > 0 && spTotal({id}) - (l.sp[k]||0) + n > OPTS[id].size) return; l.sp[k] = n; render(); }

function setPick(id, k) { lo({id}).pick = k; render(); }
function setSpecial(id, k, n) { const l = lo({id}); n = Math.max(0, Math.min(2, n)); if (n > 0 && spTotal({id}) - (l.sp[k]||0) + n > OPTS[id].size) return; l.sp[k] = n; render(); }

const ROLES = ['Characters','Battleline','Infantry','Monsters'];
const counts = {}; UNITS.forEach(u => counts[u.id] = 0);
const open = {};
const groupOpen = {};
let warlord = null;
const enh = {};          // unit id -> enhancement id
let armyLimit = 1000;     // points limit for the battle size

/* ---- memory: save to / load from the browser's localStorage ---- */
const STORE_KEY = 'tyranids-manual-v1';
function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ counts, selIds, hyper, loadout, open, groupOpen, warlord, enh, armyLimit }));
  } catch (e) {}   // private mode or full storage: just skip saving
}
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!s) return;
    UNITS.forEach(u => { if (s.counts && s.counts[u.id] > 0) counts[u.id] = s.counts[u.id]; });
    if (Array.isArray(s.selIds)) selIds = s.selIds.filter(id => DET.some(d => d.id === id));
    if (HA[s.hyper]) hyper = s.hyper;
    Object.assign(loadout, s.loadout || {});
    Object.assign(open, s.open || {});
    Object.assign(groupOpen, s.groupOpen || {});
    if (typeof s.warlord === 'string') warlord = s.warlord;
    Object.assign(enh, s.enh || {});
    if ([500, 1000, 2000, 3000].includes(s.armyLimit)) armyLimit = s.armyLimit;
  } catch (e) {}
}
function resetState() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} location.reload(); }

/* ---- warlord: must be a selected unit with the Character keyword ---- */
/* Epic Heroes cannot be Warlords, except Deathleaper while Vanguard Onslaught is selected */
const canBeWarlord = u => u.k.includes('Character') &&
  (!u.k.includes('Epic Hero') || (u.n === 'Deathleaper' && selIds.includes('vanguard-onslaught')));
const eligibleWarlords = () => UNITS.filter(u => counts[u.id] > 0 && canBeWarlord(u));
function fixWarlord() {
  const el = eligibleWarlords();
  if (!el.some(u => u.id === warlord)) warlord = el.length ? el[0].id : null;
}
function setWarlord(id) { warlord = id; render(); }
function renderWarlord() {
  fixWarlord();
  const el = eligibleWarlords();
  document.getElementById('warlord-panel').innerHTML = el.length
    ? `<div class="rule-card warlord-card"><label class="modal-section-label" for="warlord-select">Warlord (required, Characters only)</label>
       <select id="warlord-select" class="warlord-select" onchange="setWarlord(this.value)">${el.map(u =>
         `<option value="${u.id}"${u.id === warlord ? ' selected' : ''}>${u.n} (${u.pts} pts)</option>`).join('')}</select></div>`
    : `<div class="rule-card warlord-card"><div class="modal-section-label">Warlord (required)</div><div class="rule-text">Add a Character in Section 6 to choose your Warlord.</div></div>`;
}

/* ---- enhancements: one per eligible model, each used once per army, cost added to the unit ---- */
function enhEligible(u, e) {           // could this unit bear this enhancement? (ignores budget and who already has it)
  if (u.k.includes('Epic Hero')) return false;
  const r = e.req || {};
  if (!r.noChar && !u.k.includes('Character')) return false;
  if (r.kw && !r.kw.every(k => u.k.includes(k))) return false;
  if (r.notKw && r.notKw.some(k => u.k.includes(k))) return false;
  if (r.name && !new RegExp(r.name, 'i').test(u.n)) return false;
  return true;
}
const enhOf = uid => ENH.find(e => e.id === enh[uid]);
const enhPts = uid => (enhOf(uid) || { pts: 0 }).pts;

const unitTotal = u => (u.pts + optPts(u)) * counts[u.id] + enhPts(u.id);
function fixEnh() {                    // drop enhancements that are no longer legal
  const used = new Set();
  Object.keys(enh).forEach(uid => {
    const u = UNITS.find(x => x.id === uid), e = ENH.find(x => x.id === enh[uid]);
    if (!u || !e || counts[uid] < 1 || !selIds.includes(e.det) || !enhEligible(u, e) || used.has(e.id)) delete enh[uid];
    else used.add(e.id);
  });
}
function setEnh(uid, id) { if (id) enh[uid] = id; else delete enh[uid]; render(); }
function setLimit(v) { armyLimit = Number(v); render(); }
function enhHtml(u) {
  if (u.k.includes('Epic Hero')) return `<div class="card-body"><div class="modal-section-label">Enhancement</div><div class="rule-sub">Epic Heroes cannot take enhancements.</div></div>`;
  const cands = ENH.filter(e => selIds.includes(e.det) && enhEligible(u, e));
  if (!cands.length && !u.k.includes('Character')) return '';
  const cur = enhOf(u.id), used = {};
  Object.keys(enh).forEach(k => used[enh[k]] = k);
  const total = UNITS.filter(x => counts[x.id] > 0).reduce((s, x) => s + unitTotal(x), 0);
  const left = armyLimit - total + (cur ? cur.pts : 0);
  const opts = cands.map(e => {
    const taken = used[e.id] && used[e.id] !== u.id, over = e.pts > left, off = (taken || over) && !(cur && cur.id === e.id);
    return `<option value="${e.id}"${cur && cur.id === e.id ? ' selected' : ''}${off ? ' disabled' : ''}>${e.n} (+${e.pts} pts)${taken ? ' · already used' : over ? ' · not enough points' : ''}</option>`;
  }).join('');
  return `<div class="card-body"><div class="modal-section-label">Enhancement (max 1)</div>` + (cands.length
    ? `<select class="warlord-select" onchange="setEnh('${u.id}', this.value)"><option value="">No enhancement</option>${opts}</select>`
      + (cur ? `<div class="ability-item"><span class="ability-title">${cur.n}:</span> ${cur.fx} <span class="rule-sub">${cur.restr}</span></div>` : '')
      + (counts[u.id] > 1 ? `<div class="rule-sub">You have ${counts[u.id]} copies: the enhancement is for one of them.</div>` : '')
    : `<div class="rule-sub">No enhancements from your selected detachments fit this model.</div>`) + `</div>`;
}
function enhRef(d) {                   // reference list inside the detachment dropdown
  const es = ENH.filter(e => e.det === d.id);
  return es.length ? `<div class="rule-card"><div class="rule-title">${d.name} enhancements</div>${es.map(e =>
    `<details class="sub-details"><summary>${e.n} <span class="cp-badge">${e.pts} pts</span></summary><div class="card-body"><div class="ability-item">${L(e.fx)}</div><div class="rule-sub">Bearer: ${e.restr}${(e.req||{}).noChar ? ' (does not need Character)' : ''}</div></div></details>`).join('')}</div>` : '';
}
function stratsHtml(d) {
  const ss = STRATS.filter(s => s.det === d.id);
  return `<div class="rule-card"><div class="rule-title">${d.name} stratagems</div>${ss.map(s =>
    `<details class="sub-details"><summary>${s.n} <span class="cp-badge">${s.cp} CP</span> <span class="tag tag-role">${s.phase}</span></summary><div class="card-body"><div class="ability-item"><span class="ability-title">Target:</span> ${s.target}</div><div class="ability-item"><span class="ability-title">Effect:</span> ${L(s.fx)}</div></div></details>`).join('')}</div>`;
}
function renderArmy(total) {
  const left = armyLimit - total;
  document.getElementById('army-panel').innerHTML = `<div class="rule-card"><div class="rule-title">Army points: <span style="color:${left < 0 ? '#f87171' : 'inherit'}">${total} / ${armyLimit}</span> <span class="cp-badge">${left >= 0 ? left + ' left' : -left + ' over'}</span></div>
    <div class="pts-bar"><div class="pts-fill" style="width:${Math.min(100, total / armyLimit * 100)}%;${left < 0 ? 'background:#f87171' : ''}"></div></div>
    <label class="modal-section-label" for="limit-select">Battle size</label>
    <select id="limit-select" class="warlord-select" onchange="setLimit(this.value)">${[[500, 'Combat Patrol'], [1000, 'Incursion'], [2000, 'Strike Force'], [3000, 'Onslaught']].map(x =>
      `<option value="${x[0]}"${x[0] === armyLimit ? ' selected' : ''}>${x[1]} (${x[0]} pts)</option>`).join('')}</select></div>`;
}

/* ---- left sidebar: your list, grouped by role; tapping a name opens that unit ---- */
function openUnit(id) {
  const d = document.getElementById('unit-' + id);
  if (d) { d.open = true; open[id] = true; }
}
function renderSidebar(sel) {
  document.getElementById('sidebar-list').innerHTML = sel.length ? ROLES.map(r => {
    const us = sel.filter(u => roleOf(u) === r);
    return us.length ? `<div class="side-role">${r}</div>` + us.map(u =>
      `<a class="side-link" href="#unit-${u.id}" onclick="openUnit('${u.id}')"><span style="color:inherit;font-size:inherit">${u.id === warlord ? '★ ' : ''}${u.n}${counts[u.id] > 1 ? ' ×' + counts[u.id] : ''}</span><span>${unitTotal(u)}</span></a>`).join('') : '';
  }).join('') : '<div class="side-empty">No units yet. Add some in Section 6.</div>';
}

/* ---- weapon chips + popups (one popup per weapon row) ---- */
function weaponsOf(u) {
  const out = [];
  profsOf(u).forEach(p => { if (p.h.includes('Range')) p.r.forEach(r => out.push({ p, r })); });
  return out;
}
function weaponChips(u) {
  const ws = weaponsOf(u);
  return ws.length ? `<div class="card-body"><div class="modal-section-label">Weapons (tap for stats)</div>${ws.map((w, i) =>
    `<a href="#wp-${u.id}-${i}" class="kw-btn kw-weapon">${w.r[0]} <span class="kw-dot">ⓘ</span></a>`).join('')}</div>` : '';
}
function renderWeaponModals(sel) {
  document.getElementById('weapon-modal-container').innerHTML = sel.map(u => weaponsOf(u).map((w, i) => {
    const kwi = w.p.h.indexOf('Keywords');
    const heads = w.p.h.filter((h, j) => j !== kwi);
    const vals = w.r.slice(1).filter((v, j) => j !== kwi);
    const kws = kwi >= 0 ? w.r[kwi + 1] : '';
    return `<div id="wp-${u.id}-${i}" class="kw-modal"><a href="#close" class="modal-backdrop-link" aria-label="Close"></a>
<div class="modal-card"><div class="modal-header"><div class="modal-title-group"><span class="modal-category">${u.n} · ${w.p.t.replace(' Weapons', ' weapon')}</span><span class="modal-title">${w.r[0]}</span></div><a href="#close" class="modal-close" aria-label="Close">✕</a></div>
<div class="modal-body"><div class="stat-grid" style="grid-template-columns:repeat(${heads.length},1fr)">${heads.map((h, j) =>
  `<div class="stat-cell"><div class="stat-label">${h}</div><div class="stat-val">${vals[j] ?? ''}</div></div>`).join('')}</div>
${kws ? `<div class="modal-section-label" style="margin-top:12px">Keywords</div>${kwList(kws)}` : ''}</div>
<div class="modal-footer"><a href="#close" class="modal-done-btn">Done</a></div></div></div>`;
  }).join('')).join('');
}
const kid = n => { n = n.toLowerCase().trim(); if (n.startsWith('anti-')) return 'anti';
  return n.replace(/\s+(\d+\+?|x\+?|d\d(\+\d)?|\d+")$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); };
const kbn = n => KWMAP[kid(n)] ? kb(kid(n)) : `<span class="tag tag-role">${n}</span>`;
const kwList = s => s ? s.split(/,\s*/).filter(Boolean).map(kbn).join('') : '';

function profHtml(p) {
  if (p.t === 'Unit') return p.r.map(r => `<div class="stat-sublabel">${r[0]}</div><div class="stat-grid">${r.slice(1).map((v,i) =>
    `<div class="stat-cell"><div class="stat-label">${p.h[i]}</div><div class="stat-val${p.h[i]==='InSv'?' stat-inv':''}" style="${p.h[i]==='Base'?'font-size:.7rem':''}">${v}</div></div>`).join('')}</div>`).join('');
  if (p.h.length === 1) return `<div class="card-body"><div class="modal-section-label">${p.t}</div>${p.r.map(r =>
    `<div class="ability-item"><span class="ability-title">${r[0]}</span>${r[1]?': '+r[1]:''}</div>`).join('')}</div>`;
  const kwi = p.h.indexOf('Keywords');
  return `<div class="table-wrap"><table class="weapons"><tr><th>${p.t}</th>${p.h.map(h=>`<th>${h}</th>`).join('')}</tr>${p.r.map(r =>
    `<tr><td><span class="w-name">${r[0]}</span>${kwi>=0?kwList(r[kwi+1]):''}</td>${r.slice(1).map((v,i)=>i===kwi?'<td></td>':`<td>${v}</td>`).join('')}</tr>`).join('')}</table></div>`;
}

function render() {
  fixEnh();
  const sel = UNITS.filter(u => counts[u.id] > 0);
  const total = sel.reduce((s,u) => s + unitTotal(u), 0);
  document.getElementById('top-pts-badge').textContent = `${detLabel()} • ${total} / ${armyLimit} pts`;
  document.getElementById('builder-total').textContent = `${total} pts`;
  renderWarlord();
  renderArmy(total);
  renderSidebar(sel);
  renderWeaponModals(sel);

  document.getElementById('datasheets-container').innerHTML = sel.length ? sel.map(u => `
    <details class="unit-card" id="unit-${u.id}" data-id="${u.id}" ${open[u.id]?'open':''}>
    <summary class="unit-header"><span class="unit-title-wrap"><span class="fold-caret">▸</span><span class="unit-name">${u.n}</span></span>
    <span class="unit-meta">${u.id===warlord?'<span class="tag tag-warlord">Warlord</span>':''}${counts[u.id]>1?`<span class="tag tag-qty">×${counts[u.id]}</span>`:''}<span class="tag tag-role">${roleOf(u)}</span>${enh[u.id]?`<span class="tag tag-qty">◆ ${enhOf(u.id).n}</span>`:''}<span class="tag tag-pts">${unitTotal(u)} pts</span></span></summary>
    <div class="card-body"><div class="modal-section-label">Models</div>${modelsOf(u)}</div>
    ${optsHtml(u)}
    ${enhHtml(u)}
    ${weaponChips(u)}
    <details class="sub-details"><summary>Datasheet: stats, abilities &amp; keywords</summary>
    ${profsOf(u).map(profHtml).join('')}
    <div class="kw-bar"><span class="kw-bar-label">Keywords:</span>${u.k.map(kbn).join('')}${grants(u).flatMap(g=>(g.k||[]).map(x=>kbn(x)+'<span class="tag tag-qty">'+g.det.short+'</span>')).join('')}</div>${grants(u).length?`<div class="card-body"><div class="modal-section-label">Detachment effects</div>${grants(u).map(g=>`<div class="ability-item"><span class="ability-title">${g.det.short}:</span> ${L(g.n)}</div>`).join('')}</div>`:''}</details></details>`).join('')
    : '<div class="rule-card"><div class="rule-text">No units selected. Add some in Section 6.</div></div>';
  document.querySelectorAll('details.unit-card').forEach(d =>
    d.addEventListener('toggle', () => { open[d.dataset.id] = d.open; }));

  document.getElementById('selector-container').innerHTML = ROLES.map(r => {
    const us = UNITS.filter(u => roleOf(u) === r);
    const nSel = us.filter(u => counts[u.id] > 0).length;
    return `<details class="role-group" data-role="${r}" ${groupOpen[r]?'open':''}><summary class="role-group-header"><span class="role-caret">▸</span><span class="role-title">${r} <span class="role-count">${nSel}/${us.length} selected</span></span>
    <span class="heading-actions"><button type="button" class="mini-btn" onclick="setGroup(event,'${r}',true)">Select all</button><button type="button" class="mini-btn" onclick="setGroup(event,'${r}',false)">Deselect all</button></span></summary>${us.map(u => {
      const c = counts[u.id];
      return `<div class="selector-row${c>0?' selected':''}"><div class="selector-left">
      <input type="checkbox" class="selector-checkbox" ${c>0?'checked':''} onchange="setCount('${u.id}', this.checked?1:0)" aria-label="Include ${u.n}">
      <div class="selector-info"><span class="selector-name" onclick="setCount('${u.id}', ${c>0?0:1})">${u.n}</span><span class="selector-sub">${u.m}</span></div></div>
      <div class="selector-right"><span class="selector-pts">${(u.pts + optPts(u)) * c} pts</span>
      <span class="stepper"><button type="button" class="step-btn" onclick="setCount('${u.id}', ${c-1})" aria-label="Remove one">−</button><span class="step-count">${c}</span><button type="button" class="step-btn" onclick="setCount('${u.id}', ${c+1})" aria-label="Add one">+</button></span></div></div>`;
    }).join('')}</details>`;
  }).join('');
  document.querySelectorAll('details.role-group').forEach(d =>
    d.addEventListener('toggle', () => { groupOpen[d.dataset.role] = d.open; }));
  saveState();
}

function setGroup(e, role, on) {
  e.preventDefault(); e.stopPropagation();
  UNITS.filter(u => roleOf(u) === role).forEach(u => counts[u.id] = on ? Math.max(1, counts[u.id]) : 0);
  groupOpen[role] = true;
  render();
}

function setCount(id, n) { counts[id] = Math.max(0, Math.min(9, n)); render(); }
function toggleAllSheets(state) {
  UNITS.forEach(u => open[u.id] = state);
  document.querySelectorAll('details.unit-card').forEach(d => d.open = state);
}
function openFromHash() {
  const d = location.hash.startsWith('#unit-') && document.querySelector(location.hash);
  if (d && d.tagName === 'DETAILS') { d.open = true; open[d.dataset.id] = true; }
}
window.addEventListener('hashchange', openFromHash);

/* ---- detachments (uses DET from data/detachments.js) ---- */
let selIds = ['invasion-fleet'];
const MAXDP = 3;
const SEL = () => DET.filter(d => selIds.includes(d.id));
const usedDP = () => SEL().reduce((n,d) => n + d.dp, 0);
const detLabel = () => SEL().length ? SEL().map(d => d.name).join(' + ') : 'No detachment';
const grants = u => SEL().flatMap(d => (d.grants || []).filter(g => g.f(u)).map(g => ({k:g.k, n:g.n, role:g.role, det:d})));
const roleOf = u => { const g = grants(u).find(g => g.role); return g ? g.role : u.role; };

function renderDet() {
  const used = usedDP(), sel = SEL();
  document.getElementById('top-det-label').textContent = detLabel() + ' · ' + used + '/' + MAXDP + ' DP';
  document.getElementById('detachment-picker').innerHTML = `<div class="rule-sub" style="grid-column:1/-1;margin:0">Detachment Points: <strong>${used}/${MAXDP}</strong> used. Tap to add or remove; each detachment can be taken once.</div>` + DET.map(x => {
    const on = selIds.includes(x.id), blocked = !on && used + x.dp > MAXDP;
    return `<button type="button" class="det-btn${on?' active':''}" ${blocked?'disabled style="opacity:.4;cursor:not-allowed"':''} onclick="toggleDet('${x.id}')"><strong>${x.name}</strong><span>${x.dp} Detachment Point${x.dp>1?'s':''}${on?' · selected':''}</span></button>`;
  }).join('');
  const hp = `<div class="rule-card"><div class="rule-title">Choose your Hyper-adaptation</div><div style="margin-top:8px">${Object.keys(HA).map(k =>
    `<button type="button" class="det-btn${k===hyper?' active':''}" style="display:block;width:100%;margin-bottom:6px" onclick="setHyper('${k}')"><strong>${HA[k][0]}</strong><span style="font-size:.78rem;color:inherit">${L(HA[k][1])}</span></button>`).join('')}</div></div>`;
  document.getElementById('detachment-rules').innerHTML = sel.length ? sel.map(d =>
    `<div class="rule-card"><div class="rule-title">${d.name} <span class="cp-badge">${d.dp} DP</span></div><div style="margin-top:6px">${d.tags.map(t=>`<span class="tag tag-role">${t}</span>`).join(' ')}</div></div>` + (d.hyper ? hp : '') +
    d.rules.map(r => `<div class="rule-card"><div class="rule-title">${r[0]}</div><div class="rule-sub">${d.name} · ${r[1]}</div><div class="rule-text">${r[2].map(l=>`<div class="rule-line"><strong>${l[0]}:</strong> ${L(l[1])}</div>`).join('')}</div></div>`).join('') + enhRef(d)).join('')
    : '<div class="rule-card"><div class="rule-text">No detachment selected. Pick one above.</div></div>';
  document.getElementById('detachment-strats').innerHTML = sel.length ? sel.map(stratsHtml).join('')
    + `<div class="rule-card"><div class="rule-title">Shared stratagems</div><div class="rule-text">${BASE.map(x=>`<div class="strat-row"><span>${x[0]}</span><span class="cp-badge">${x[1]} CP</span></div>`).join('')}</div><div class="rule-sub">Names and costs only; full text not added yet.</div></div>` : '';
  document.querySelectorAll('[data-det]').forEach(e => e.style.display = selIds.includes(e.dataset.det) ? '' : 'none');
}
function refresh() { renderDet(); renderModals(); render(); }
function toggleDet(id) {
  const d = DET.find(x => x.id === id);
  if (selIds.includes(id)) selIds = selIds.filter(x => x !== id);
  else if (usedDP() + d.dp <= MAXDP) selIds.push(id);
  refresh();
}
function setHyper(k) { hyper = k; refresh(); }

/* Keyword modals (pure CSS :target); notes from every selected detachment */
function renderModals() {
  const notes = {};
  SEL().forEach(d => { const n = d.kwn || {}; Object.keys(n).forEach(k => (notes[k] = notes[k] || []).push([d.name, n[k]])); });
  document.getElementById('modal-container').innerHTML = KW.map(k => `
<div id="kw-${k[0]}" class="kw-modal"><a href="#close" class="modal-backdrop-link" aria-label="Close"></a>
<div class="modal-card"><div class="modal-header"><div class="modal-title-group"><span class="modal-category">${k[2]} keyword</span><span class="modal-title">${k[1]}</span></div><a href="#close" class="modal-close" aria-label="Close">✕</a></div>
<div class="modal-body"><div class="modal-section-label">Rule</div><div class="modal-rule-text">${k[3]}</div>
<div class="modal-example"><div class="modal-example-label">Example</div><div class="modal-example-text">${k[4]}</div></div>
${(notes[k[0]]||[]).map(n => `<div class="modal-example"><div class="modal-example-label">In ${n[0]}</div><div class="modal-example-text">${n[1]}</div></div>`).join('')}</div>
<div class="modal-footer"><a href="#close" class="modal-done-btn">Done</a></div></div></div>`).join('');
}

loadState();
renderDet(); renderModals(); render();
