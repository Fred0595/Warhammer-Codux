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
const spTotal = u => Object.values(lo(u).sp).reduce((a,b)=>a+b,0);
function modelsOf(u) {
  const o = OPTS[u.id]; if (!o) return u.m;
  const l = lo(u), w = o.picks[l.pick][0], sp = Object.keys(l.sp).filter(k=>l.sp[k]>0).map(k=>`${l.sp[k]}x Termagant w/ ${k}`);
  return `${o.size - spTotal(u)}x Termagants: Chitinous claws and teeth, ${w}` + (sp.length ? '; ' + sp.join(', ')  : '');
}
function profsOf(u) {
  const o = OPTS[u.id]; if (!o) return u.prof;
  const l = lo(u), n = o.size - spTotal(u), r = o.picks[l.pick].slice();
  const rows = [[`${r[0]} (x${n})`, ...r.slice(1)]].concat(Object.keys(l.sp).filter(k=>l.sp[k]>0).map(k=>[`${o.specials[k][0]} (x${l.sp[k]})`, ...o.specials[k].slice(1)]));
  return u.prof.map(p => p.t === 'Ranged Weapons' ? {...p, r: rows} : p.t === 'Melee Weapons' ? {...p, r: [[`Chitinous claws and teeth (x${o.size})`, ...p.r[0].slice(1)]]} : p);
}
function optsHtml(u) {
  const o = OPTS[u.id]; if (!o) return ''; const l = lo(u);
  return `<div class="card-body"><div class="modal-section-label">${o.pickLabel}</div><div class="det-grid">${Object.keys(o.picks).map(k =>
    `<button type="button" class="det-btn${l.pick===k?' active':''}" onclick="setPick('${u.id}','${k}')"><strong>${o.picks[k][0]}</strong><span>${o.picks[k][1]} · A${o.picks[k][2]} · S${o.picks[k][4]}</span></button>`).join('')}</div>
    <div class="modal-section-label">Special weapons (0–2 each)</div>${Object.keys(o.specials).map(k => { const c = l.sp[k] || 0; return `<div class="selector-row"><div class="selector-left"><div class="selector-info"><span class="selector-name">Termagant w/ ${k}</span></div></div><div class="selector-right"><span class="stepper"><button type="button" class="step-btn" onclick="setSpecial('${u.id}','${k}',${c-1})" aria-label="Remove one">−</button><span class="step-count">${c}</span><button type="button" class="step-btn" onclick="setSpecial('${u.id}','${k}',${c+1})" aria-label="Add one">+</button></span></div></div>`; }).join('')}</div>`;
}
function setPick(id, k) { lo({id}).pick = k; render(); }
function setSpecial(id, k, n) { const l = lo({id}); n = Math.max(0, Math.min(2, n)); if (n > 0 && spTotal({id}) - (l.sp[k]||0) + n > OPTS[id].size) return; l.sp[k] = n; render(); }

const ROLES = ['Characters','Battleline','Infantry','Monsters'];
const counts = {}; UNITS.forEach(u => counts[u.id] = 0);
const open = {};
const groupOpen = {};
let warlord = null;

/* ---- memory: save to / load from the browser's localStorage ---- */
const STORE_KEY = 'tyranids-manual-v1';
function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ counts, selIds, hyper, loadout, open, groupOpen, warlord }));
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
  } catch (e) {}
}
function resetState() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} location.reload(); }

/* ---- warlord: must be a selected unit with the Character keyword ---- */
const eligibleWarlords = () => UNITS.filter(u => counts[u.id] > 0 && u.k.includes('Character'));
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

/* ---- left sidebar: your list, grouped by role; tapping a name opens that unit ---- */
function openUnit(id) {
  const d = document.getElementById('unit-' + id);
  if (d) { d.open = true; open[id] = true; }
}
function renderSidebar(sel) {
  document.getElementById('sidebar-list').innerHTML = sel.length ? ROLES.map(r => {
    const us = sel.filter(u => roleOf(u) === r);
    return us.length ? `<div class="side-role">${r}</div>` + us.map(u =>
      `<a class="side-link" href="#unit-${u.id}" onclick="openUnit('${u.id}')"><span style="color:inherit;font-size:inherit">${u.id === warlord ? '★ ' : ''}${u.n}${counts[u.id] > 1 ? ' ×' + counts[u.id] : ''}</span><span>${u.pts * counts[u.id]}</span></a>`).join('') : '';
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
  const sel = UNITS.filter(u => counts[u.id] > 0);
  const total = sel.reduce((s,u) => s + u.pts * counts[u.id], 0);
  document.getElementById('top-pts-badge').textContent = `${detLabel()} • ${total} pts`;
  document.getElementById('builder-total').textContent = `${total} pts`;
  renderWarlord();
  renderSidebar(sel);
  renderWeaponModals(sel);

  document.getElementById('datasheets-container').innerHTML = sel.length ? sel.map(u => `
    <details class="unit-card" id="unit-${u.id}" data-id="${u.id}" ${open[u.id]?'open':''}>
    <summary class="unit-header"><span class="unit-title-wrap"><span class="fold-caret">▸</span><span class="unit-name">${u.n}</span></span>
    <span class="unit-meta">${u.id===warlord?'<span class="tag tag-warlord">Warlord</span>':''}${counts[u.id]>1?`<span class="tag tag-qty">×${counts[u.id]}</span>`:''}<span class="tag tag-role">${roleOf(u)}</span><span class="tag tag-pts">${u.pts*counts[u.id]} pts</span></span></summary>
    <div class="card-body"><div class="modal-section-label">Models</div>${modelsOf(u)}</div>
    ${optsHtml(u)}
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
      <div class="selector-right"><span class="selector-pts">${u.pts*c} pts</span>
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
    d.rules.map(r => `<div class="rule-card"><div class="rule-title">${r[0]}</div><div class="rule-sub">${d.name} · ${r[1]}</div><div class="rule-text">${r[2].map(l=>`<div class="rule-line"><strong>${l[0]}:</strong> ${L(l[1])}</div>`).join('')}</div></div>`).join('')).join('')
    : '<div class="rule-card"><div class="rule-text">No detachment selected. Pick one above.</div></div>';
  document.getElementById('detachment-strats').innerHTML = sel.length ? sel.map(d => `<div class="rule-card"><div class="rule-title">${d.name} Command-phase stratagems</div><div class="rule-text">${d.strats.map(x=>`<div class="strat-row"><span>${x[0]}</span><span class="cp-badge">${x[1]} CP</span></div>`).join('') || '<div class="rule-sub">None beyond the shared ones.</div>'}</div></div>`).join('')
    + `<div class="rule-card"><div class="rule-title">Shared Command-phase stratagems</div><div class="rule-text">${BASE.map(x=>`<div class="strat-row"><span>${x[0]}</span><span class="cp-badge">${x[1]} CP</span></div>`).join('')}</div><div class="rule-sub">Names and costs only; full text not added yet.</div></div>` : '';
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
