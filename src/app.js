// ============================================================
// APP
// ============================================================
const KEY = 'invoyou-v3', OLD_KEY = 'invoyou-storitellah-v2';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(3, '0');
const localISO = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString();
const today = () => localISO().slice(0, 10), nowTime = () => localISO().slice(11, 16);
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return localISO(d).slice(0, 10); };
const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setPath = (o, p, v) => { const k = p.split('.'), l = k.pop(); k.reduce((a, x) => a[x] ??= {}, o)[l] = v; };
const PIN = /^[AP]\d{9}[A-Z]$/;

const newProfile = (o = {}) => ({ id: uid(), name:'', contact:'', email:'', phone:'', web:'', address:'', country:'', taxId:'', regNo:'', vatReg: false, logo: null, logoScale: 100, hideName: false, signature: null, trade:'', pay: [], num: {}, ...o });
const PREFS = { template:'clean', color:'', paper:'a4', margin: 72, lang:'en', currency:'USD', taxMode:'none', rate: 0, dueDays: 14, quoteDays: 30, notes:'Payment is due within 14 days of the invoice date.', quoteNotes:'Prices hold until the date shown above and exclude anything not listed.' };
let S, cur = null, isNew = false, view = 'documents';

function guessCountry(){
  try { const r = new Intl.Locale(navigator.language).maximize().region, tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz === 'Africa/Nairobi' && !COUNTRIES[r]) return 'KE'; return tz === 'Africa/Nairobi' && ['US','GB'].includes(r) ? 'KE' : COUNTRIES[r] ? r : 'US'; } catch { return 'US'; }
}
function countryDefaults(cc){ const c = COUNTRIES[cc]; return { currency: c.cur, paper: c.paper, rate: c.rates[0] }; }

// Bring documents over from the previous version. The old copy is left untouched.
function migrate(o){
  const b = o.business || {}, s = o.settings || {}, d = o.design || {}, cc = /kenya|nairobi/i.test(b.address || '') || s.defCurrency === 'KES' ? 'KE' : ({ USD:'US', GBP:'GB', EUR:'DE' }[s.defCurrency] || guessCountry());
  const p = newProfile({ name: b.name || '', contact: b.contact || '', email: b.email || '', phone: b.phone || '', web: b.website || '', address: b.address || '', country: cc, taxId: b.vatNumber || '', vatReg: !!s.defVatOn, logo: b.logo || null, logoScale: Math.min(160, b.logoScale || 100), signature: b.signature || null,
    num: { invoice: { p: s.prefixInv || 'INV', n: s.nextInv || 1 }, quotation: { p: s.prefixQuo || 'QUO', n: s.nextQuo || 1 }, proforma: { p: s.prefixPro || 'PFI', n: s.nextPro || 1 } } });
  const tpl = TEMPLATE[d.layout] ? d.layout : 'clean', color = d.useCustom ? d.customAccent : '', kes = () => cc === 'KE';
  return { v: 3, profiles: [p], active: p.id, services: [],
    prefs: { ...PREFS, ...countryDefaults(cc), template: tpl, color, paper: s.pageSize || 'letter', currency: s.defCurrency || 'KES', taxMode: s.defVatOn ? 'ex' : 'none', rate: +s.defVat || 0, dueDays: +s.payDays || 0, quoteDays: +s.quoDays || 30, notes: s.invoiceNote || '', quoteNotes: s.quoteNote || '' },
    clients: (o.clients || []).map(c => ({ id: c.id || uid(), name: c.name || '', contact: c.contact || '', email: c.email || '', phone: c.phone || '', website: c.website || '', address: c.address || '', taxId:'', country:'' })),
    docs: (o.documents || []).map(x => ({ id: x.id, type: DOC_TYPES[x.type] ? x.type : 'invoice', no: x.number || '', biz: p.id, date: x.issueDate || today(), time: x.status === 'draft' ? nowTime() : '', due: x.dueDate || '', currency: x.currency || 'USD', client: { taxId:'', country:'', website:'', ...x.client }, po: x.clientPo || '', ref:'',
      items: (x.items || []).map(i => ({ id: i.id || uid(), d: i.description || '', q: i.quantity, u: i.unit || '', r: i.rate, t: kes(x.currency) ? (x.vatOn ? (+x.vatRate === 8 ? 'E' : +x.vatRate ? 'B' : 'C') : 'D') : x.vatOn ? +x.vatRate || 0 : 0 })),
      disc: x.discount || { type:'amount', value: 0 }, taxMode: x.vatOn ? 'ex' : 'none', wht: 0, paid: 0, notes: x.notes || '', template: tpl, color, lang:'en', status: x.status === 'overdue' ? 'sent' : x.status || 'draft', etims: { skip: x.status !== 'draft' }, created: x.createdAt, updated: x.updatedAt })) };
}
function load(){
  try { const r = localStorage.getItem(KEY); if (r) return normal(JSON.parse(r)); } catch (e){ console.warn(e); }
  try { const r = localStorage.getItem(OLD_KEY); if (r){ const o = JSON.parse(r); if ((o.documents || []).length || (o.clients || []).length || o.business?.email) return normal(migrate(o)); } } catch (e){ console.warn(e); }
  const cc = guessCountry(); const p = newProfile({ country: cc });
  return normal({ v: 3, fresh: true, profiles: [p], active: p.id, prefs: { ...PREFS, ...countryDefaults(cc) }, clients: [], services: [], docs: [] });
}
function normal(o){
  if (!o || !Array.isArray(o.profiles) || !o.profiles.length || !Array.isArray(o.docs)) throw new Error('This file is not an InvoYou backup.');
  o.profiles = o.profiles.map(p => newProfile(p)); o.prefs = { ...PREFS, ...o.prefs }; o.clients ||= []; o.services ||= [];
  o.docs.forEach(d => { d.items ||= []; d.disc ||= { type:'amount', value: 0 }; d.client ||= { name:'' }; d.etims ||= {}; if (!DOC_TYPES[d.type]) d.type = 'invoice'; if (!TEMPLATE[d.template]) d.template = 'clean'; }); if (!o.profiles.some(p => p.id === o.active)) o.active = o.profiles[0].id; return o;
}
let storageWarned = false;
function persist(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); storageWarned = false; return true; }
  catch (e){ if (!storageWarned) toast('This browser is out of storage, so changes are not being saved. Download a backup in Settings.', 9000); storageWarned = true; return false; }
}
const profile = () => S.profiles.find(p => p.id === S.active) || S.profiles[0];
const bizOf = d => S.profiles.find(p => p.id === d.biz) || profile();
const opts = () => ({ paper: S.prefs.paper, margin: +S.prefs.margin });

// ---- documents ----
const numFor = (p, type) => p.num[type] ??= { p: DOC_TYPES[type].prefix, n: 1 };
const makeNo = (p, type) => { const c = numFor(p, type); return `${c.p ? c.p + '-' : ''}${new Date().getFullYear()}-${pad(c.n)}`; };
const defTax = p => isKenyan(p) ? (p.vatReg ? 'B' : 'D') : S.prefs.taxMode === 'none' ? 0 : +S.prefs.rate || 0;
const newItem = (o = {}) => ({ id: uid(), d:'', q: 1, u:'day', r: 0, t: cur ? taxDefaultFor(cur) : defTax(profile()), ...o });
const taxDefaultFor = d => usesKraTax(d, bizOf(d)) ? (bizOf(d).vatReg ? 'B' : 'D') : +S.prefs.rate || 0;
function newDoc(type = 'invoice'){
  const p = profile(), P = S.prefs, q = type === 'quotation' || type === 'proforma';
  return { id: uid(), type, no: makeNo(p, type), biz: p.id, date: today(), time: nowTime(), due: addDays(today(), q ? +P.quoteDays : +P.dueDays), currency: P.currency, client: { name:'', contact:'', email:'', phone:'', website:'', address:'', taxId:'', country:'' }, po:'', ref:'', items: [{ id: uid(), d:'', q: 1, u:'day', r: 0, t: defTax(p) }], disc: { type:'percent', value: 0 }, taxMode: usesKraTax({ currency: P.currency }, p) && P.taxMode === 'none' ? 'ex' : P.taxMode, wht: 0, paid: 0, notes: type === 'quotation' ? P.quoteNotes : type === 'receipt' || type === 'credit' ? '' : P.notes, template: P.template, color: P.color, lang: P.lang, status:'draft', etims: {}, created: new Date().toISOString() };
}
const hasContent = d => d.client.name || d.items.some(i => i.d || +i.r);
let saveT;
function touch(){ $('#saved') && ($('#saved').textContent = 'Saving'); clearTimeout(saveT); saveT = setTimeout(saveCur, 500); queuePreview(); drawRules(); }
function saveCur(){
  clearTimeout(saveT); if (!cur) return;
  if (isNew && !hasContent(cur)){ $('#saved') && ($('#saved').textContent = 'New'); return; }
  cur.updated = new Date().toISOString(); const i = S.docs.findIndex(d => d.id === cur.id), copy = structuredClone(cur);
  if (i < 0){ S.docs.push(copy); const p = bizOf(cur), c = numFor(p, cur.type); if (cur.no === makeNo(p, cur.type)) c.n++; isNew = false; } else S.docs[i] = copy;
  const ok = persist(); $('#saved') && ($('#saved').textContent = ok ? 'Saved' : 'Not saved');
}
const shownStatus = d => d.type === 'invoice' && d.status === 'sent' && d.due && d.due < today() ? 'overdue' : d.status;
function openDoc(d, fresh){ saveCur(); cur = structuredClone(d); isNew = !!fresh; go('editor'); }
function derive(src, type){
  const d = structuredClone(src), n = newDoc(type); Object.assign(d, { id: n.id, type, no: n.no, date: n.date, time: n.time, due: n.due, status:'draft', etims: {}, paid: 0, supply: type === src.type ? '' : src.supply, fx: type === src.type ? '' : src.fx, created: n.created, ref: type === src.type ? '' : src.no });
  if (type !== src.type) d.notes = n.notes; if (type === 'receipt') d.wht = 0; d.items.forEach(i => i.id = uid()); return d;
}

// ---- small UI pieces ----
let toastT; function toast(m, ms = 3200){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function dialog(title, body, { wide, foot = '', onclose } = {}){
  const d = document.createElement('dialog'); d.className = wide ? 'wide' : ''; d.innerHTML = `<form method="dialog"><header><h2>${title}</h2><button class="icon" value="close" aria-label="Close">${I.x}</button></header><div class="dbody">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</form>`;
  document.body.append(d); d.addEventListener('close', () => { onclose && onclose(d.returnValue); d.remove(); }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); $('form', d).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')){ const b = $('footer .primary', d); if (b){ e.preventDefault(); b.click(); } } }); d.showModal(); if (matchMedia('(min-width:821px)').matches) $('.dbody input:not([type=radio],[type=checkbox],[type=color]),.dbody select', d)?.focus(); return d;
}
const ask = (title, text, yes, danger) => new Promise(r => dialog(title, `<p>${text}</p>`, { foot: `<button class="btn" value="no">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" value="yes">${yes}</button>`, onclose: v => r(v === 'yes') }));
const ic = p => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = { x: ic('<path d="M5 5l10 10M15 5L5 15"/>'), plus: ic('<path d="M10 4v12M4 10h12"/>'), down: ic('<path d="M10 3v10M6 9.5l4 4 4-4M4 17h12"/>'), print: ic('<path d="M6 7V3h8v4M6 14H3V8h14v6h-3M6 12h8v5H6z"/>'), share: ic('<path d="M10 13V3M6.5 6L10 2.7 13.5 6M4 10v7h12v-7"/>'), look: ic('<rect x="3" y="3" width="14" height="14" rx="1.5"/><path d="M3 7.5h14M8 7.5V17"/>'), more: ic('<path d="M5 10h.01M10 10h.01M15 10h.01" stroke-width="2.6"/>'), up: ic('<path d="M5 12l5-5 5 5"/>'), dn: ic('<path d="M5 8l5 5 5-5"/>'), docs: ic('<path d="M5 2.5h7l3.5 3.5v11.500h-10.500zM8 10h5M8 13.500h5"/>'), people: ic('<circle cx="10" cy="7" r="3"/><path d="M4 17c.5-3.500 3-5 6-5s5.500 1.500 6 5"/>'), chart: ic('<path d="M4 17V10M10 17V4M16 17v-5"/>'), kra: ic('<path d="M4 4h4v4H4zM12 4h4v4h-4zM4 12h4v4H4zM12 12h1.500v1.500M16 12v4h-4"/>'), cog: ic('<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>') };
const options = (list, sel) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const countryOpts = (sel, blank) => (blank ? `<option value="">${blank}</option>` : '') + options(COUNTRY_ROWS.map(c => [c.cc, c.name]), sel);
const field = (label, html, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${html}</label>`;
const inp = (f, v, a = '') => `<input data-f="${f}" value="${esc(v ?? '')}" ${a}>`;
function menu(btn, items){
  $('.menu')?.remove(); const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = items.map(([l, , c], i) => `<button role="menuitem" data-i="${i}" class="${c || ''}">${l}</button>`).join(''); document.body.append(m);
  const r = btn.getBoundingClientRect(); m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px'; $('button', m).focus();
  const off = e => { if (e.type === 'keydown' && e.key !== 'Escape') return; if (e.type === 'pointerdown' && m.contains(e.target)) return; m.remove(); document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', off); }; setTimeout(() => { document.addEventListener('pointerdown', off); document.addEventListener('keydown', off); });
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.remove(); items[+b.dataset.i][1](); };
}

// ---- navigation ----
function go(v){
  if (view === 'editor' && v !== 'editor'){ saveCur(); cur = null; } view = v; $('.menu')?.remove();
  $$('nav [data-go]').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === v || v === 'editor' && b.dataset.go === 'documents'));
  document.body.dataset.view = v; ({ documents: viewDocs, clients: viewClients, reports: viewReports, settings: viewSettings, editor: viewEditor, etims: viewEtims })[v](); showKe(); scrollTo(0, 0);
}
const newMenu = b => menu(b, Object.entries(DOC_TYPES).map(([k, t]) => [t.name, () => openDoc(newDoc(k), true)]));

// ---- documents view ----
let docFilter = { type:'', status:'', q:'' };
const byCur = (docs, f) => { const o = {}; docs.forEach(d => { const v = f(d); if (v) o[d.currency] = (o[d.currency] || 0) + v; }); return o; };
const curList = o => Object.entries(o).map(([c, v]) => money(v, c)).join('  +  ') || '0';
const outstanding = d => d.type === 'invoice' && ['sent'].includes(d.status) ? calc(d, bizOf(d)).due : 0;
function viewDocs(){
  const docs = S.docs, late = docs.filter(d => shownStatus(d) === 'overdue');
  $('main').innerHTML = `<div class="page">${docs.length ? `<div class="figures"><div><b>${esc(curList(byCur(docs, outstanding)))}</b><span>Awaiting payment</span></div><div class="${late.length ? 'late' : ''}"><b>${esc(curList(byCur(late, outstanding)))}</b><span>Overdue</span></div><div><b>${docs.filter(d => d.status === 'draft').length}</b><span>Drafts</span></div></div>
  <div class="filters"><input id="q" type="search" placeholder="Search by client or number" value="${esc(docFilter.q)}" aria-label="Search"><select id="ft" aria-label="Type">${options([['', 'All types'], ...Object.entries(DOC_TYPES).map(([k, t]) => [k, t.name])], docFilter.type)}</select><select id="fs" aria-label="Status">${options([['', 'Any status'], 'draft', 'sent', 'overdue', 'paid', 'accepted', 'declined'].map(x => Array.isArray(x) ? x : [x, cap(x)]), docFilter.status)}</select></div><div id="list"></div>`
  : `<div class="empty"><h1>Create your first invoice</h1><p>Your documents stay in this browser. No account is needed.</p><div class="row"><button class="btn primary" data-act="first">New invoice</button><button class="btn" data-act="firstq">New quotation</button><button class="btn" data-act="restore">Restore a backup</button></div></div>`}</div>`;
  if (docs.length){ drawDocs(); $('#q').oninput = e => { docFilter.q = e.target.value; drawDocs(); }; $('#ft').onchange = e => { docFilter.type = e.target.value; drawDocs(); }; $('#fs').onchange = e => { docFilter.status = e.target.value; drawDocs(); }; }
}
const cap = s => s[0].toUpperCase() + s.slice(1);
function drawDocs(){
  const q = docFilter.q.toLowerCase(), l = S.docs.filter(d => (!docFilter.type || d.type === docFilter.type) && (!docFilter.status || shownStatus(d) === docFilter.status) && (!q || (d.client.name + ' ' + d.no).toLowerCase().includes(q))).sort((a, b) => (b.date + (b.created || '')).localeCompare(a.date + (a.created || '')));
  $('#list').innerHTML = l.length ? `<table class="list"><thead><tr><th>Number</th><th>Client</th><th class="hide">Date</th><th class="hide">Due</th><th>Status</th><th class="n">Total</th><th></th></tr></thead><tbody>${l.map(d => { const t = calc(d, bizOf(d)), s = shownStatus(d); return `<tr data-id="${d.id}" data-act="open"><td><button class="link" data-act="open">${esc(d.no || 'No number')}</button><small>${DOC_TYPES[d.type].name}</small></td><td>${esc(d.client.name || 'No client')}</td><td class="hide">${fmtDate(d.date)}</td><td class="hide">${['invoice','quotation','proforma'].includes(d.type) ? fmtDate(d.due) : ''}</td><td><button class="st ${s}" data-act="status">${cap(s)}</button></td><td class="n">${esc(money(t.total, d.currency))}</td><td class="n"><button class="icon" data-act="docmenu" aria-label="Actions">${I.more}</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="none">Nothing matches.</p>';
}
function setStatus(d, s){ d.status = s; if (s === 'paid') toast('Marked as paid'); d.updated = new Date().toISOString(); persist(); viewDocs(); }
function docMenu(btn, d){
  const it = [['Open', () => openDoc(d)], ['Download PDF', () => downloadDoc(d)], ['Print', () => output(d, 'print')]];
  if (d.type === 'quotation' || d.type === 'proforma') it.push(['Convert to invoice', () => { if (d.status !== 'draft') d.status = 'accepted'; const n = derive(d, 'invoice'); n.ref = d.no; openDoc(n, true); saveCur(); }]);
  if (d.type === 'invoice') it.push(['Create receipt', () => { d.status = 'paid'; openDoc(derive(d, 'receipt'), true); saveCur(); }], ['Create credit note', () => { openDoc(derive(d, 'credit'), true); saveCur(); }]);
  if (d.type === 'invoice' && d.status === 'sent') it.push(['Send a reminder', () => remind(d)]);
  it.push(['Duplicate', () => { openDoc(derive(d, d.type), true); saveCur(); }], ['Delete', async () => { if (await ask('Delete ' + esc(d.no) + '?', 'This cannot be undone.', 'Delete', true)){ S.docs = S.docs.filter(x => x.id !== d.id); persist(); if (view === 'editor') cur = null; go('documents'); } }, 'danger']); menu(btn, it);
}
function remind(d){ const p = bizOf(d), t = calc(d, p); location.href = `mailto:${encodeURIComponent(d.client.email || '')}?subject=${encodeURIComponent(`Invoice ${d.no}`)}&body=${encodeURIComponent(`Hello ${d.client.contact || d.client.name},\n\nInvoice ${d.no} for ${money(t.due, d.currency)} was due on ${fmtDate(d.due)}. Could you let me know when to expect payment?\n\nThank you,\n${p.contact || p.name}`)}`; }

// ---- editor ----
function viewEditor(){
  const p = bizOf(cur);
  $('main').innerHTML = `<div class="bar"><select id="dtype" aria-label="Document type">${options(Object.entries(DOC_TYPES).map(([k, t]) => [k, t.name]), cur.type)}</select>${S.profiles.length > 1 ? `<select id="dbiz" aria-label="Business">${options(S.profiles.map(x => [x.id, x.name || 'Unnamed business']), p.id)}</select>` : ''}<span id="saved">${isNew ? 'New' : 'Saved'}</span><i></i><div class="seg" id="mode"><button data-m="edit" aria-pressed="true">Edit</button><button data-m="see" aria-pressed="false">Preview</button></div><button class="btn" data-act="looks">${I.look}<span>Templates</span></button><button class="btn" data-act="print">${I.print}<span>Print</span></button>${navigator.canShare ? `<button class="btn" data-act="share">${I.share}<span>Share</span></button>` : ''}<button class="btn primary" data-act="pdf">${I.down}<span>Download PDF</span></button><button class="icon" data-act="curmenu" aria-label="More">${I.more}</button></div><div class="editor"><div class="form" id="form"></div><div class="desk"><div id="notes"></div><div id="sheets"></div><p id="size"></p></div></div>`;
  $('#mode').onclick = e => { const m = e.target.dataset.m; if (!m) return; document.body.classList.toggle('seeing', m === 'see'); $$('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }; document.body.classList.remove('seeing');
  $('#dtype').onchange = e => { const old = cur.type, was = isNew || cur.no === '' ; cur.type = e.target.value; const n = newDoc(cur.type); if (was || cur.no.startsWith(numFor(p, old).p + '-')) cur.no = isNew ? makeNo(p, cur.type) : (() => { const v = makeNo(p, cur.type); numFor(p, cur.type).n++; return v; })(); if (!cur.notes || Object.values([S.prefs.notes, S.prefs.quoteNotes]).includes(cur.notes)) cur.notes = n.notes; cur.due = n.due; if (!DOC_TYPES[cur.type].statuses.includes(cur.status)) cur.status = 'draft'; drawForm(); touch(); };
  if ($('#dbiz')) $('#dbiz').onchange = e => { cur.biz = e.target.value; S.active = cur.biz; if (isNew) cur.no = makeNo(bizOf(cur), cur.type); cur.items.forEach(i => { i.t = usesKraTax(cur, bizOf(cur)) ? kraKey(i.t) : rateOf(i.t); }); drawForm(); touch(); };
  drawForm(); preview();
}
const KRA_PLAIN = [['B', 'VAT 16%'], ['E', 'VAT 8%'], ['C', 'Zero rated'], ['A', 'Exempt'], ['D', 'No VAT']];
function taxCell(it){
  const p = bizOf(cur); if (usesKraTax(cur, p)) return p.vatReg || kraKey(it.t) !== 'D' ? `<select data-i="t" aria-label="VAT">${options(KRA_PLAIN, kraKey(it.t))}</select>` : '';
  if (cur.taxMode === 'none') return ''; const v = rateOf(it.t), rs = [...new Set([...(COUNTRIES[p.country]?.rates || []), 0, v])].sort((a, b) => b - a); return `<select data-i="t" aria-label="Tax rate">${options([...rs.map(r => [r, r + '%']), ['other', 'Other rate']], v)}</select>`;
}
const itemRow = it => `<div class="item" data-id="${it.id}"><textarea data-i="d" rows="1" placeholder="Service, then details on the next line" aria-label="Description">${esc(it.d)}</textarea><div class="nums"><input data-i="q" type="number" step="any" min="0" value="${esc(it.q)}" aria-label="Quantity"><input data-i="u" list="units" value="${esc(it.u)}" aria-label="Unit"><input data-i="r" type="number" step="any" value="${esc(+it.r ? it.r : '')}" placeholder="Rate" aria-label="Rate">${taxCell(it)}<output></output><button class="icon" data-act="itemmenu" aria-label="Line actions">${I.more}</button></div></div>`;
const opened = new Set();
const more = (k, title, body, on) => `<details data-k="${k}" ${on || opened.has(k) ? 'open' : ''}><summary>${title}</summary><div>${body}</div></details>`;
function drawForm(){
  const d = cur, p = bizOf(d), ke = usesKraTax(d, p), inv = d.type === 'invoice', dated = ['invoice','quotation','proforma'].includes(d.type), c = COUNTRIES[p.country], cc = COUNTRIES[d.client.country], fix = d.type === 'receipt' || d.type === 'credit', K = d.client, P0 = S.prefs;
  const formal = !!p.name && (inv || d.type === 'credit'), wantSupply = formal && supplyMaybe(p.country), wantFx = formal && p.vatReg && c && taxInLocal(p.country) && d.currency !== c.cur, supplyF = field('Date of supply', inp('supply', d.supply, 'type="date"'));
  $('#form').innerHTML = `
  ${p.name ? '' : `<div class="hint">Add your business details once and every document will use them. <button class="link" data-act="bizedit">Add details</button></div>`}
  <section><h2>Client</h2><div class="grid2">${field('Name', inp('client.name', K.name, 'list="clients" autocomplete="off"'))}${field('Email', inp('client.email', K.email, 'type="email"'))}</div>${field('Address', `<textarea data-f="client.address" rows="2">${esc(K.address)}</textarea>`)}
  ${more('client', 'Contact, phone, country and tax number', `<div class="grid2">${field('Contact person', inp('client.contact', K.contact))}${field('Phone', inp('client.phone', K.phone, 'type="tel"'))}${field('Country', `<select data-f="client.country">${countryOpts(K.country, 'Same as mine')}</select>`)}${field(ke && (!K.country || K.country === 'KE') ? 'KRA PIN' : (cc || c)?.id || 'Tax ID', inp('client.taxId', K.taxId))}${p.country === 'IN' ? field('Place of supply (state)', inp('pos', d.pos)) : ''}</div>`)}<button class="link" data-act="saveclient">Save to clients</button></section>
  <section><div class="h"><h2>Services</h2><button class="btn small" data-act="presets">Choose from list</button></div><div id="items">${d.items.map(itemRow).join('')}</div><button class="btn small" data-act="additem">${I.plus}Add line</button>
  ${more('sums', inv ? 'Discount, tax and part payment' : 'Discount and tax', `<div class="grid2">${field('Discount', `<span class="join">${inp('disc.value', d.disc.value || '', 'type="number" min="0" step="any" placeholder="0"')}<select data-f="disc.type" aria-label="Discount type">${options([['percent', '%'], ['amount', d.currency]], d.disc.type)}</select></span>`)}
  ${ke && !p.vatReg ? '' : field(ke ? 'Prices' : c?.tax || 'Tax', `<select data-f="taxMode">${options(ke ? [['ex', 'Before VAT'], ['inc', 'Including VAT']] : [['none', 'No tax'], ['ex', 'Added to prices'], ['inc', 'Included in prices']], d.taxMode)}</select>`)}
  ${inv ? field('Already paid', inp('paid', d.paid || '', 'type="number" min="0" step="any" placeholder="0"')) + field('Withholding tax %', inp('wht', d.wht || '', 'type="number" min="0" max="100" step="any" placeholder="0"')) : ''}</div>${p.country === 'IN' && d.taxMode !== 'none' ? `<label class="chk"><input type="checkbox" data-f="splitTax" ${d.splitTax ? 'checked' : ''}>Split into CGST and SGST</label>` : ''}${!ke && (inv || d.type === 'credit') && p.name ? field('If no tax is charged, say why', `<select data-act2="why" aria-label="Reason"><option value="">Choose a reason</option>${noTaxNotes(p, d.lang).map(([a, b]) => `<option value="${esc(b)}">${esc(a)}</option>`).join('')}</select>`) + `<textarea data-f="taxNote" rows="2" aria-label="Text printed on the invoice">${esc(d.taxNote)}</textarea>` : ''}`)}<dl id="totals"></dl></section>
  <section><h2>Dates and currency</h2><div class="grid3">${field('Date', inp('date', d.date, 'type="date"'))}${dated ? field(inv ? 'Due' : 'Valid until', inp('due', d.due, 'type="date"')) : ''}${field('Currency', `<select data-f="currency">${options(CURRENCIES, d.currency)}</select>`)}${wantSupply ? supplyF : ''}${wantFx ? field(`1 ${d.currency} in ${c.cur}`, inp('fx', d.fx, 'type="number" min="0" step="any"')) : ''}</div>
  ${more('nums', fix ? 'Number, invoice number and status' : 'Number, PO number and status', `<div class="grid3">${field('Number', inp('no', d.no))}${field(fix ? 'Invoice number' : 'Client PO number', inp(fix ? 'ref' : 'po', fix ? d.ref : d.po))}${field('Status', `<select data-f="status">${options(DOC_TYPES[d.type].statuses.map(s => [s, cap(s)]), d.status)}</select>`)}${!wantSupply && (inv || d.type === 'credit') ? supplyF : ''}</div>`)}</section>
  ${inv || d.type === 'proforma' ? `<section><div class="h"><h2>How to pay you</h2><button class="btn small" data-act="addpay">${I.plus}Add method</button></div>${p.pay.length ? p.pay.map(m => `<div class="payrow"><label class="chk"><input type="checkbox" data-pay="${m.id}" ${!d.payIds || d.payIds.includes(m.id) ? 'checked' : ''}><span>${esc(PAY_KINDS[m.kind][0])}</span><em>${esc(m.v.filter(Boolean).join(', '))}</em></label><button class="link" data-act="editpay" data-id="${m.id}">Edit</button></div>`).join('') : `<p class="none">Add ${p.country === 'KE' ? 'M-Pesa, ' : ''}a bank account or a payment link once and it prints on every invoice.</p>`}</section>` : ''}
  <section><div class="h"><h2>Terms</h2><button class="btn small" data-act="terms">Choose terms</button></div><textarea data-f="notes" rows="3" aria-label="Terms">${esc(d.notes)}</textarea>
  ${more('page', 'Language, paper and margins', `<div class="grid2">${field('Language', `<select data-f="lang">${options(Object.entries(LANGS), d.lang)}</select>`)}${field('Paper', `<select data-p="paper">${options([['a4', 'A4'], ['letter', 'US Letter']], P0.paper)}</select>`)}${field('Margins', `<select data-p="margin">${options([[72, 'Standard, 1 in'], [43, 'Narrow, 0.6 in']], P0.margin)}</select>`)}${p.signature ? field('Signature', `<select data-f="sign">${options([['yes', 'Show'], ['no', 'Hide']], d.sign === false ? 'no' : 'yes')}</select>`) : ''}</div>`)}</section>
  ${ke && (inv || d.type === 'credit') ? '<section id="kra"></section>' : formal ? '<section id="rules"></section>' : ''}`;
  $$('#form details').forEach(x => x.ontoggle = () => opened[x.open ? 'add' : 'delete'](x.dataset.k)); $$('#items textarea').forEach(grow); sums(); drawKra(); drawRules();
}
// ---- invoice check ----
function drawRules(){
  const el = $('#rules'); if (!el || !cur) return; const p = bizOf(cur), n = esc(COUNTRIES[p.country].name), l = ruleIssues(cur, p), pt = platformText(p.country);
  const h = `<h2>Check for ${n}</h2>${l.length ? `<ul>${l.map(([s, f]) => `<li>${esc(s)}${f ? ` <button class="link" data-act="rulefix" data-id="${esc(f)}">Fix</button>` : ''}</li>`).join('')}</ul>` : rulesChecked(p.country) && PLATFORM[p.country]?.k !== 'all' ? '<p class="state ok">Nothing missing.</p>' : '<p>The basic details are there.</p>'}${pt ? `<p class="hint">${esc(pt)}</p>` : ''}<p class="none">${rulesChecked(p.country) ? 'This checks the usual invoice rules. It is not tax advice.' : `This checks the basics only. Ask your tax office or accountant what else ${n} requires.`}</p>`;
  if (el.innerHTML !== h && el.dataset.h !== h){ el.innerHTML = h; el.dataset.h = h; }
}
function ruleFix(f){
  if (f === 'biz') return bizEdit(bizOf(cur));
  if (f === '!reverse'){ cur.items.forEach(i => i.t = 0); cur.taxNote = REVERSE_NOTE[cur.lang] || REVERSE_NOTE.en; drawForm(); return touch(); }
  if (f === '!frterms'){ cur.notes = [cur.notes, FR_TERMS].filter(Boolean).join('\n'); drawForm(); return touch(); }
  const el = $(`#form [data-f="${f}"]`); if (!el) return; const dt = el.closest('details'); if (dt) dt.open = true; el.scrollIntoView({ block:'center' }); el.focus();
}
// Asked once for each document, and once for each business where a government system is needed.
async function ruleGate(d){
  const p = bizOf(d); if (!p.name || usesKraTax(d, p) || d.type !== 'invoice' && d.type !== 'credit') return true;
  if (PLATFORM[p.country]?.k === 'all' && !p.ackPlatform){ if (!await ask('This PDF is not the official invoice', esc(platformText(p.country)), 'Continue')) return false; p.ackPlatform = true; persist(); }
  const l = rulesChecked(p.country) && !d.okRules ? ruleIssues(d, p) : []; if (!l.length) return true;
  if (!await ask(`Check before you send`, l.map(x => esc(x[0])).join('.<br>') + '.', 'Continue anyway')) return false; d.okRules = true; return true;
}

const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
function sums(){
  const t = calc(cur, bizOf(cur)), c = cur.currency; $$('#items .item').forEach((r, i) => { $('output', r).textContent = fmtNum(t.lines[i], c); });
  const r = [['Subtotal', t.sub]]; if (t.disc) r.push(['Discount', -t.disc]); if (t.tax) r.push([t.inc ? 'Tax included' : 'Tax', t.tax]); if (t.wht && cur.type === 'invoice') r.push(['Withholding tax', -t.wht]); if (t.paid && cur.type === 'invoice') r.push(['Paid', -t.paid]); r.push([cur.type === 'invoice' ? 'Amount due' : 'Total', cur.type === 'invoice' ? t.due : t.total]); $('#totals').innerHTML = r.map(([k, v], i) => `<div${i === r.length - 1 ? ' class="big"' : ''}><dt>${k}</dt><dd>${esc(money(v, c))}</dd></div>`).join('');
}

// ---- KRA eTIMS ----
const looksKra = u => { try { return /(^|\.)kra\.go\.ke$/.test(new URL(u).hostname); } catch { return false; } };
function kraIssues(d){
  const p = bizOf(d), r = []; if (!PIN.test((p.taxId || '').trim().toUpperCase())) r.push(['Your KRA PIN is missing or not valid', 'bizedit']); if (!(p.name || '').trim()) r.push(['Your business name is missing', 'bizedit']); if (!(p.address || '').trim()) r.push(['Your address is missing', 'bizedit']);
  if (d.client.taxId && (!d.client.country || d.client.country === 'KE') && !PIN.test(d.client.taxId.trim().toUpperCase())) r.push(['The client’s KRA PIN is not valid']); if (!d.client.name) r.push(['The client’s name is missing']); if (!d.time) r.push(['The time of issue is missing']);
  if (!d.items.some(i => (i.d || '').trim() && +i.r)) r.push(['Add at least one service with a rate']); if (!p.vatReg && d.items.some(i => 'BE'.includes(i.t))) r.push(['VAT is charged, but your business details say you do not charge VAT', 'bizedit']); if (d.type === 'credit' && !d.ref) r.push(['Add the invoice number this credit note corrects']); return r;
}
const kraState = d => d.etims?.skip ? 'Not needed' : d.etims?.cuInv && d.etims?.qr ? 'Registered' : d.etims?.cuInv ? 'QR code missing' : 'To register';
function drawKra(){
  const el = $('#kra'); if (el) el.innerHTML = `<div class="h"><h2>KRA eTIMS</h2><button class="btn small" data-act="krasteps">${kraState(cur) === 'To register' ? 'Register' : 'Open'}</button></div><p class="${kraState(cur) === 'Registered' ? 'state ok' : 'none'}">${{ 'Not needed':'Marked as not needed for this document.', Registered:'Registered with KRA.', 'QR code missing':'Add the QR link from your eTIMS receipt.', 'To register':'Finish the invoice first, then register it with KRA.' }[kraState(cur)]}</p>`;
  if ($('#kraf')) drawSteps();
}
function kraDialog(){ const d = dialog('Register with KRA eTIMS', '<div id="kraf"></div>', { foot: '<button class="btn primary" value="ok">Done</button>', onclose: () => { saveCur(); if (view === 'editor') drawKra(); } }); drawSteps(); return d; }
function drawSteps(){
  const E = cur.etims ||= {}, iss = kraIssues(cur), done = kraState(cur) === 'Registered';
  $('#kraf').innerHTML = E.skip ? '' : `${done ? '<p class="state ok">Registered. The PDF is now a tax invoice with the KRA QR code.</p>' : ''}
  <h3>1. Check the invoice</h3>${iss.length ? `<ul>${iss.map(([t, a]) => `<li>${t}${a ? ` <button type="button" class="link" data-act="${a}">Fix</button>` : ''}</li>`).join('')}</ul>` : '<p class="none">Everything KRA asks for is there.</p>'}
  <h3>2. Enter the sale in eTIMS</h3><div class="row"><button type="button" class="btn small" data-act="kracopy">Copy the details</button><a class="btn small" href="https://ecitizen.kra.go.ke/" target="_blank" rel="noopener">Open eTIMS Lite</a><a class="btn small" href="https://etims.kra.go.ke/basic/login/indexLogin" target="_blank" rel="noopener">Open eTIMS portal</a></div>
  <h3>3. Paste what KRA gives you</h3><div class="grid2">${field('CU invoice number', inp('etims.cuInv', E.cuInv))}${field('QR code link', inp('etims.qr', E.qr, 'type="url"'))}</div>${'BarcodeDetector' in window ? '<button type="button" class="btn small" data-act="kraqr">Read the QR code from a photo</button>' : ''}${E.qr && !looksKra(E.qr) ? '<p class="state">This link is not on kra.go.ke. Check that it is the one on your eTIMS receipt.</p>' : ''}
  ${more('kra', 'Other details on the receipt', `<div class="grid2">${field('CU serial number', inp('etims.cuSerial', E.cuSerial))}${field('Receipt signature', inp('etims.sig', E.sig))}${field('Internal data', inp('etims.internal', E.internal))}${field('Receipt date and time', inp('etims.cuDate', E.cuDate))}${field('Time of issue', inp('time', cur.time, 'type="time"'))}</div>`)}`;
  $('#kraf').insertAdjacentHTML('beforeend', `<label class="chk"><input type="checkbox" data-act="kraskip" ${E.skip ? 'checked' : ''}>This document does not need eTIMS</label>${E.skip ? '<p class="none">Use this only for sales the law excludes, or documents from before you joined eTIMS.</p>' : ''}`);
  $$('#kraf details').forEach(x => x.ontoggle = () => opened[x.open ? 'add' : 'delete'](x.dataset.k));
}
function viewEtims(){
  const l = S.docs.filter(d => (d.type === 'invoice' || d.type === 'credit') && isKenyan(bizOf(d)) && !d.etims?.skip).sort((a, b) => (kraState(a) === 'Registered') - (kraState(b) === 'Registered') || b.date.localeCompare(a.date)), p = S.profiles.find(isKenyan);
  $('main').innerHTML = `<div class="page"><div class="h"><h1>eTIMS for Kenyan suppliers</h1></div><section><p>KRA asks every business in Kenya to register its invoices on eTIMS. Your client needs a registered invoice to claim the expense. InvoYou cannot send invoices to KRA for you, so you enter each sale there and paste back the number and QR code.</p>${p ? `<div class="payrow"><span>KRA PIN</span><em>${PIN.test((p.taxId || '').trim().toUpperCase()) ? esc(p.taxId) : 'Missing or not valid'}</em><button class="link" data-act="bizone" data-id="${p.id}">Edit</button></div><div class="payrow"><span>VAT</span><em>${p.vatReg ? 'Registered' : 'Not registered'}</em><button class="link" data-act="bizone" data-id="${p.id}">Edit</button></div>` : ''}<div class="row"><a class="btn small" href="https://ecitizen.kra.go.ke/" target="_blank" rel="noopener">Open eTIMS Lite</a><a class="btn small" href="https://www.kra.go.ke/helping-tax-payers/faqs/learn-about-etims" target="_blank" rel="noopener">KRA’s eTIMS guide</a></div></section>
  ${l.length ? `<table class="list" id="kl"><thead><tr><th>Number</th><th>Client</th><th class="hide">Date</th><th class="n">Total</th><th class="n">eTIMS</th></tr></thead><tbody>${l.map(d => `<tr data-id="${d.id}" data-act="kraopen"><td><button class="link" data-act="kraopen">${esc(d.no)}</button></td><td>${esc(d.client.name || 'No client')}</td><td class="hide">${fmtDate(d.date)}</td><td class="n">${esc(money(calc(d, bizOf(d)).total, d.currency))}</td><td class="n">${kraState(d) === 'Registered' ? '<span class="st paid">Registered</span>' : `<button class="btn small" data-act="kraopen">${kraState(d) === 'To register' ? 'Register' : 'Add QR code'}</button>`}</td></tr>`).join('')}</tbody></table>` : '<p class="none">Invoices you create appear here until they are registered.</p>'}</div>`;
}
const showKe = () => { const b = $('nav [data-go=etims]'); b.hidden = !S.profiles.some(isKenyan); if (b.hidden && view === 'etims') go('documents'); };
function kraText(d){ const p = bizOf(d), t = calc(d, p); return [`${DOC_TYPES[d.type].name} ${d.no}`, `Date: ${d.date} ${d.time}`, `Seller: ${p.name}, PIN ${p.taxId}`, `Buyer: ${d.client.name}${d.client.taxId ? ', PIN ' + d.client.taxId : ''}`, d.ref ? `Original invoice: ${d.ref}` : '', ...d.items.map((i, n) => `${n + 1}. ${i.d.split('\n')[0]} | qty ${i.q} ${i.u} | rate ${fmtNum(+i.r, d.currency)} | tax type ${i.t} | ${fmtNum(t.lines[n], d.currency)}`), ...t.groups.map(g => `Tax type ${g.key} (${KRA_TAX[g.key].name}): taxable ${fmtNum(g.taxable, d.currency)}, tax ${fmtNum(g.tax, d.currency)}`), t.disc ? `Discount: ${fmtNum(t.disc, d.currency)}` : '', `Total: ${d.currency} ${fmtNum(t.total, d.currency)}`].filter(Boolean).join('\n'); }

// ---- preview and output ----
let pvT; function queuePreview(){ cancelAnimationFrame(pvT); pvT = requestAnimationFrame(preview); }
let sizeT; function preview(){
  if (view !== 'editor' || !cur) return; const m = layoutDoc(cur, bizOf(cur), opts()); $('#sheets').innerHTML = m.pages.map(p => pageSVG(m, p)).join(''); $('#notes').innerHTML = m.warnings.map(w => `<p>${esc(w)}</p>`).join('');
  clearTimeout(sizeT); sizeT = setTimeout(async () => { if (!cur) return; const b = await buildPdf(m, { author: bizOf(cur).name }).catch(() => null); if (b && $('#size')) $('#size').textContent = `${S.prefs.paper === 'a4' ? 'A4' : 'US Letter'}, ${m.pages.length} ${m.pages.length > 1 ? 'pages' : 'page'}, ${kb(b.length)}`; }, 700);
}
window.onDocImage = () => { queuePreview(); };
const kb = n => n < 1024 ? n + ' bytes' : Math.round(n / 1024) + ' KB';
const fileName = d => `${(d.no || DOC_TYPES[d.type].name).replace(/[^\w.-]+/g, '-')}${d.client.name ? ' ' + d.client.name.replace(/[\\/:*?"<>|]+/g, '') : ''}.pdf`;
async function pdfOf(d){ const p = bizOf(d); await imagesReady([p.logo, p.signature]); const m = layoutDoc(d, p, opts()); return new Blob([await buildPdf(m, { author: p.name })], { type:'application/pdf' }); }
function saveBlob(b, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
async function kraGate(d){ if (!isKra(d, bizOf(d)) || d.etims?.cuInv) return true; return ask('Not registered with KRA yet', 'You can still send this as an ordinary invoice. Register it on eTIMS so your client can claim the expense.', 'Continue'); }
async function output(d, how){
  if (!await kraGate(d) || !await ruleGate(d)) return; try { if (how === 'print' && desktopChrome()) return await printPages(d);
    const b = await pdfOf(d), n = fileName(d);
    if (how === 'share'){ const f = new File([b], n, { type:'application/pdf' }); if (navigator.canShare({ files: [f] })){ await navigator.share({ files: [f], title: n }); return; } }
    if (how === 'print') return printPdf(b, n); saveBlob(b, n); toast(`Saved ${n}, ${kb(b.size)}`);
  } catch (e){ if (e.name !== 'AbortError'){ console.error(e); toast('The PDF could not be made: ' + e.message, 6000); } }
}
const downloadDoc = d => output(d, 'save');
// Chrome prints a PDF at full size on whatever paper the printer used last, so an invoice is cut off on small paper.
// Printing the same page drawing instead lets it scale to the chosen paper.
const desktopChrome = () => /Chrome\//.test(navigator.userAgent) && !/Mobi|Android/.test(navigator.userAgent);
async function printPages(d){
  const p = bizOf(d); await imagesReady([p.logo, p.signature]); const m = layoutDoc(d, p, opts()), title = document.title;
  $('#print')?.remove(); const el = document.createElement('div'); el.id = 'print'; el.innerHTML = m.pages.map(x => pageSVG(m, x)).join(''); document.body.append(el);
  await document.fonts.ready; await Promise.all([...new Set($$('image', el).map(i => i.getAttribute('href')))].map(src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); }));
  addEventListener('afterprint', () => { el.remove(); document.title = title; }, { once: true }); document.title = fileName(d).replace(/\.pdf$/, ''); print();
}
function printPdf(b, n){
  const u = URL.createObjectURL(b), ua = navigator.userAgent; if (/Mobi|Android|iP(hone|ad)|Firefox/.test(ua) || /Safari/.test(ua) && !/Chrome/.test(ua)){ if (!window.open(u, '_blank')) saveBlob(b, n); return; }
  $('#pf')?.remove(); const f = document.createElement('iframe'); f.id = 'pf'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { window.open(u, '_blank'); } }, 300); f.src = u; document.body.append(f);
}

// ---- template picker ----
const SAMPLE_BIZ = () => { const p = { ...bizOf(cur || newDoc()) }; if (!p.name){ p.name = 'Your business'; p.address = 'Street address, City'; p.email = 'you@example.com'; } return p; };
function sampleDoc(){ const d = structuredClone(cur || newDoc()); if (!hasContent(d)){ d.client = { ...d.client, name:'Client name', address:'Street address, City' }; const t = d.items[0]?.t ?? 0; d.items = [['Photography, full day\nUp to 8 hours on location', 2, 'day', 800], ['Photo editing and retouching', 24, 'item', 15], ['Travel and transport', 1, 'trip', 120]].map(([a, q, u, r]) => ({ id: uid(), d: a, q, u, r, t })); } return d; }
let lookGroup = 'All';
function looks(){
  const target = cur || S.prefs, d = dialog('Templates', `<div class="looktop"><div class="seg" id="lg">${['All','Simple','Bold','Formal'].map(g => `<button type="button" aria-pressed="${g === lookGroup}">${g}</button>`).join('')}</div><div class="sw" id="sw"></div></div><div class="gallery" id="gal"></div>`, { wide: true, foot: `<label class="chk"><input type="checkbox" id="lookdef" checked>Use for new documents too</label><button class="btn primary" value="ok">Done</button>`, onclose: () => { if ($('#lookdef')?.checked ?? true) {} } });
  let def = true; $('#lookdef', d).onchange = e => def = e.target.checked;
  const apply = () => { if (def){ S.prefs.template = target.template; S.prefs.color = target.color; persist(); } if (cur) touch(); };
  const sw = () => { $('#sw', d).innerHTML = `<button type="button" class="auto" data-c="" aria-pressed="${!target.color}">Original</button>` + Object.entries(PALETTES).map(([n, [a]]) => `<button type="button" title="${n}" aria-label="${n}" data-c="${n}" style="--c:${a}" aria-pressed="${target.color === n}"></button>`).join('') + `<input type="color" aria-label="Custom colour" value="${/^#/.test(target.color) ? target.color : '#3646D3'}">`; };
  const draw = () => { const s = sampleDoc(), b = SAMPLE_BIZ(); $('#gal', d).innerHTML = TEMPLATES.filter(t => lookGroup === 'All' || t.group === lookGroup).map(t => { const m = layoutDoc({ ...s, template: t.id, color: target.color || '' }, b, opts()); return `<button type="button" data-t="${t.id}" aria-pressed="${target.template === t.id}">${pageSVG(m, m.pages[0])}<span>${t.name}</span></button>`; }).join(''); };
  sw(); draw();
  $('#lg', d).onclick = e => { if (e.target.tagName !== 'BUTTON') return; lookGroup = e.target.textContent; $$('#lg button', d).forEach(b => b.setAttribute('aria-pressed', b === e.target)); draw(); };
  $('#sw', d).onclick = e => { const b = e.target.closest('button'); if (b){ target.color = b.dataset.c; apply(); sw(); draw(); } }; $('#sw', d).onchange = e => { if (e.target.type === 'color'){ target.color = e.target.value; apply(); sw(); draw(); } };
  $('#gal', d).onclick = e => { const b = e.target.closest('button'); if (b){ target.template = b.dataset.t; apply(); $$('#gal button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); } };
}

// ---- service and terms pickers ----
function presets(){
  const p = bizOf(cur); let trade = S.services.length ? 'My services' : p.trade || 'Photography'; const names = ['My services', ...Object.keys(TRADES)];
  const d = dialog('Services', `<div class="pick"><select id="tr" aria-label="Trade">${options(names, trade)}</select><div id="sv"></div></div>`, { foot: `<button class="btn" value="no">Cancel</button><button class="btn primary" value="yes">Add selected</button>`, onclose: v => { if (v !== 'yes' || !chosen.length) return; cur.items = cur.items.filter(i => i.d || +i.r); chosen.forEach(s => cur.items.push(newItem({ d: s.d, u: s.u, r: s.r || 0 }))); drawForm(); touch(); } });
  let chosen = [];
  const draw = () => { chosen = []; const l = trade === 'My services' ? S.services : TRADES[trade].map(x => { const [a, b, u] = x.split('|'); return { d: b ? a + '\n' + b : a, u }; }); $('#sv', d).innerHTML = l.length ? l.map((s, i) => `<label class="chk"><input type="checkbox" data-n="${i}"><span>${esc(s.d.split('\n')[0])}</span><em>${esc([s.d.split('\n')[1], 'per ' + s.u, s.r ? money(+s.r, s.c || cur.currency) : ''].filter(Boolean).join(', '))}</em></label>`).join('') : '<p class="none">Save a line from its menu to reuse it here with your own rate.</p>'; $('#sv', d).onchange = () => { chosen = $$('#sv input:checked', d).map(x => l[+x.dataset.n]); }; };
  $('#tr', d).onchange = e => { trade = e.target.value; if (TRADES[trade]){ p.trade = trade; persist(); } draw(); }; draw();
}
function termsPick(){ dialog('Terms', TERMS.map(([n, t], i) => `<label class="chk"><input type="checkbox" data-n="${i}"><span>${n}</span><em>${esc(t)}</em></label>`).join(''), { foot: `<button class="btn" value="no">Cancel</button><button class="btn primary" value="yes">Add selected</button>`, onclose: function (v){ if (v !== 'yes') return; const c = $$('dialog input:checked').map(x => TERMS[+x.dataset.n]); if (!c.length) return; const daysT = c.find(x => x[2] != null); let lines = cur.notes.split('\n'); if (daysT){ cur.due = addDays(cur.date, daysT[2]); lines = lines.filter(l => !TERMS.some(t => t[2] != null && t[1] === l.trim())); } cur.notes = [...lines, ...c.map(x => x[1])].join('\n').trim(); drawForm(); touch(); } }); }
function payEdit(m, p = cur ? bizOf(cur) : profile()){
  const kinds = Object.entries(PAY_KINDS).sort((a, b) => (b[1][2].split(' ').includes(p.country) ? 1 : 0) - (a[1][2].split(' ').includes(p.country) ? 1 : 0)), isN = !m; m = m ? structuredClone(m) : { id: uid(), kind: kinds[0][0], v: [] };
  const d = dialog(isN ? 'Add payment method' : 'Payment method', `${field('Method', `<select id="pk">${options(kinds.map(([k, v]) => [k, v[0]]), m.kind)}</select>`)}<div id="pv"></div>`, { foot: `${isN ? '' : '<button class="btn danger" value="del">Remove</button><i></i>'}<button class="btn" value="no">Cancel</button><button class="btn primary" value="yes">Save</button>`, onclose: v => { if (v === 'yes'){ m.v = $$('#pv input', d).map(i => i.value.trim()); const i = p.pay.findIndex(x => x.id === m.id); if (i < 0) p.pay.push(m); else p.pay[i] = m; if (cur?.payIds && isN) cur.payIds.push(m.id); } else if (v === 'del') p.pay = p.pay.filter(x => x.id !== m.id); else return; persist(); refresh(); } });
  const draw = () => { $('#pv', d).innerHTML = PAY_KINDS[m.kind][1].map((f, i) => field(f, `<input value="${esc(m.v[i] || '')}">`)).join(''); }; $('#pk', d).onchange = e => { m.kind = e.target.value; draw(); }; draw();
}
const refresh = () => { if (view === 'editor'){ drawForm(); touch(); } else go(view); };

// ---- business profile ----
function trim(c){   // cut empty edges so logos line up with the margin
  const x = c.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data; let l = w, r = -1, t = h, b = -1;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 12){ if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0 || r - l + 1 === w && b - t + 1 === h) return; const k = x.getImageData(l, t, r - l + 1, b - t + 1); c.width = k.width; c.height = k.height; c.getContext('2d').putImageData(k, 0, 0);
}
function shrink(file, max){ return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.naturalWidth || max, im.naturalHeight || max)), c = document.createElement('canvas'); c.width = Math.max(1, (im.naturalWidth || max) * k); c.height = Math.max(1, (im.naturalHeight || max) * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); trim(c); const png = c.toDataURL('image/png'), j = /jpe?g/.test(file.type) ? c.toDataURL('image/jpeg', .88) : png; res(j.length < png.length ? j : png); }; im.onerror = () => rej(new Error('That file is not an image this browser can read.')); im.src = u; }); }
function bizEdit(src, fresh){
  const p = structuredClone(src), c0 = p.country;
  const body = () => { const c = COUNTRIES[p.country] || COUNTRIES.KE; return `<div class="grid2">${field('Business or your name', inp('name', p.name))}${field('Country', `<select data-f="country">${countryOpts(p.country)}</select>`)}${field('Email', inp('email', p.email, 'type="email"'))}${field('Phone', inp('phone', p.phone, 'type="tel"'))}${field('Address', `<textarea data-f="address" rows="2">${esc(p.address)}</textarea>`)}${field(c.id, inp('taxId', p.taxId))}</div>
  <label class="chk"><input type="checkbox" data-f="vatReg" ${p.vatReg ? 'checked' : ''}>I charge ${esc(c.tax)}</label>${more('biz', 'Contact person, website and registration number', `<div class="grid2">${field('Contact person', inp('contact', p.contact))}${field('Website', inp('web', p.web))}${field('Registration number', inp('regNo', p.regNo))}</div>`)}${platformText(p.country) && !fresh ? `<p class="hint">${esc(platformText(p.country))}</p>` : ''}
  <div class="grid2">${['logo', 'signature'].map(k => `<div class="up"><h3>${cap(k)}</h3>${p[k] ? `<img src="${esc(p[k])}" alt="">` : ''}<div class="row"><button type="button" class="btn small" data-up="${k}">${p[k] ? 'Replace' : 'Upload'}</button>${p[k] ? `<button type="button" class="btn small" data-rm="${k}">Remove</button>` : ''}</div>${k === 'logo' && p.logo ? `${field('Logo size', `<input type="range" min="50" max="180" step="5" data-f="logoScale" value="${p.logoScale}">`)}<label class="chk"><input type="checkbox" data-f="hideName" ${p.hideName ? 'checked' : ''}>Logo already includes the name</label>` : ''}</div>`).join('')}</div>`; };
  const d = dialog(fresh ? 'Your business' : 'Business details', `<div id="bz">${body()}</div>`, { foot: `<button class="btn" value="no">${fresh ? 'Skip for now' : 'Cancel'}</button><button class="btn primary" value="yes">Save</button>`, onclose: v => { delete S.fresh; if (v !== 'yes'){ persist(); return; } if ((COUNTRIES[p.country] || {}).cc === 'KE' && p.taxId) p.taxId = p.taxId.trim().toUpperCase(); const i = S.profiles.findIndex(x => x.id === p.id); if (i < 0){ S.profiles.push(p); S.active = p.id; } else S.profiles[i] = { ...p, pay: S.profiles[i].pay, num: S.profiles[i].num };
    if (p.country !== c0 || fresh){ const D = countryDefaults(p.country); Object.assign(S.prefs, D, { taxMode: p.vatReg && D.rate ? 'ex' : p.country === 'KE' ? 'ex' : 'none' }); if (cur && isNew && !hasContent(cur)){ const n = newDoc(cur.type); Object.assign(cur, { currency: n.currency, taxMode: n.taxMode, items: n.items }); } }
    if (cur) cur.items.forEach(x => { x.t = usesKraTax(cur, bizOf(cur)) ? (KRA_TAX[x.t] ? x.t : taxDefaultFor(cur)) : rateOf(x.t); }); persist(); showKe(); refresh(); } });
  const el = $('#bz', d), redraw = () => { el.innerHTML = body(); };
  el.addEventListener('input', e => { const f = e.target.dataset.f; if (f) p[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; }); el.addEventListener('change', e => { if (e.target.dataset.f === 'country') redraw(); });
  el.addEventListener('click', e => { const u = e.target.dataset.up, r = e.target.dataset.rm; if (r){ p[r] = null; redraw(); } if (u) pickFile('image/*', async f => { try { p[u] = await shrink(f, u === 'logo' ? 900 : 700); redraw(); } catch (x){ toast(x.message); } }); });
}
function pickFile(accept, cb){ const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }

// ---- clients ----
function viewClients(){
  const tot = n => S.docs.filter(d => d.type === 'invoice' && d.client.name === n);
  $('main').innerHTML = `<div class="page"><div class="h"><h1>Clients</h1><button class="btn" data-act="newclient">${I.plus}Add client</button></div>${S.clients.length ? `<table class="list"><thead><tr><th>Name</th><th class="hide">Email</th><th class="n">Invoices</th><th class="n">Awaiting payment</th><th></th></tr></thead><tbody>${[...S.clients].sort((a, b) => a.name.localeCompare(b.name)).map(c => { const ds = tot(c.name); return `<tr data-id="${c.id}" data-act="editclient"><td><button class="link" data-act="editclient">${esc(c.name)}</button><small>${esc(c.contact || '')}</small></td><td class="hide">${esc(c.email || '')}</td><td class="n">${ds.length}</td><td class="n">${esc(curList(byCur(ds, outstanding)))}</td><td class="n"><button class="btn small" data-act="invclient">New invoice</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="none">Clients you save from an invoice appear here, ready to reuse.</p>'}</div>`;
}
function clientEdit(c){
  const n = !c, x = { id: uid(), name:'', contact:'', email:'', phone:'', website:'', address:'', taxId:'', country:'', ...c }; const F = (l, k, a) => field(l, inp(k, x[k], a));
  const d = dialog(n ? 'Add client' : 'Client', `<div class="grid2">${F('Name', 'name')}${F('Contact person', 'contact')}${F('Email', 'email', 'type="email"')}${F('Phone', 'phone', 'type="tel"')}${F('Website', 'website')}${field('Country', `<select data-f="country">${countryOpts(x.country, 'Same as mine')}</select>`)}${field('Address', `<textarea data-f="address" rows="3">${esc(x.address)}</textarea>`)}${F('Tax ID', 'taxId')}</div>`, { foot: `${n ? '' : '<button class="btn danger" value="del">Delete</button><i></i>'}<button class="btn" value="no">Cancel</button><button class="btn primary" value="yes">Save</button>`, onclose: v => { if (v === 'del') S.clients = S.clients.filter(k => k.id !== x.id); else if (v === 'yes'){ $$('[data-f]', d).forEach(i => x[i.dataset.f] = i.value.trim()); if (!x.name) return toast('A client needs a name'); const i = S.clients.findIndex(k => k.id === x.id); if (i < 0) S.clients.push(x); else S.clients[i] = x; } else return; persist(); go('clients'); } });
}

// ---- reports ----
let repYear = String(new Date().getFullYear());
function repData(){
  const inR = d => repYear === 'all' || d.date.startsWith(repYear), docs = S.docs.filter(d => (d.type === 'invoice' || d.type === 'credit') && d.status !== 'draft' && inR(d)).sort((a, b) => a.date.localeCompare(b.date)), C = {};
  for (const d of docs){ const t = calc(d, bizOf(d)), k = C[d.currency] ??= { inv: 0, got: 0, open: 0, late: 0, tax: 0, wht: 0, m: Array.from({ length: 12 }, () => [0, 0]), cl: {}, n: 0 }, sg = d.type === 'credit' ? -1 : 1, mo = +d.date.slice(5, 7) - 1; k.n++; k.inv += sg * t.total; k.tax += sg * t.tax; k.m[mo][0] += sg * t.total; k.cl[d.client.name || 'No client'] = (k.cl[d.client.name || 'No client'] || 0) + sg * t.total; if (d.type === 'credit') continue; const got = d.status === 'paid' ? t.total - t.wht : t.paid; k.wht += t.wht; k.got += got; k.m[mo][1] += got; if (d.status !== 'paid'){ k.open += t.due; if (shownStatus(d) === 'overdue') k.late += t.due; } }
  return { docs, C };
}
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function viewReports(){
  const { docs, C } = repData(), yrs = [...new Set([String(new Date().getFullYear()), ...S.docs.map(d => d.date.slice(0, 4))])].sort().reverse();
  $('main').innerHTML = `<div class="page"><div class="h"><h1>Reports</h1><div class="row"><select id="ry" aria-label="Year">${options([...yrs, ['all', 'All years']], repYear)}</select><button class="btn" data-act="csv" ${docs.length ? '' : 'disabled'}>Download CSV</button><button class="btn primary" data-act="reppdf" ${docs.length ? '' : 'disabled'}>${I.down}Download PDF</button></div></div>${Object.entries(C).map(([c, k]) => { const mx = Math.max(1, ...k.m.map(x => x[0])); return `<section class="rep"><h2>${c}</h2><div class="figures">${[['Invoiced', k.inv], ['Received', k.got], ['Awaiting payment', k.open], ['Overdue', k.late], ['Tax charged', k.tax]].map(([l, v]) => `<div class="${l === 'Overdue' && v ? 'late' : ''}"><b>${esc(money(v, c))}</b><span>${l}</span></div>`).join('')}</div><div class="bars" role="img" aria-label="Invoiced and received by month">${k.m.map((x, i) => `<div title="${MON[i]}: ${esc(money(x[0], c))} invoiced, ${esc(money(x[1], c))} received"><i style="height:${Math.max(0, x[0]) / mx * 100}%"><u style="height:${x[0] > 0 ? Math.min(100, x[1] / x[0] * 100) : 0}%"></u></i><span>${MON[i]}</span></div>`).join('')}</div><p class="key"><i></i>Invoiced <u></u>Received</p><table class="list"><thead><tr><th>Client</th><th class="n">Invoiced</th></tr></thead><tbody>${Object.entries(k.cl).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, v]) => `<tr><td>${esc(n)}</td><td class="n">${esc(money(v, c))}</td></tr>`).join('')}</tbody></table></section>`; }).join('') || '<p class="none">Invoices marked as sent or paid are counted here.</p>'}</div>`;
  $('#ry').onchange = e => { repYear = e.target.value; viewReports(); };
}
function csv(){ const { docs } = repData(), q = v => { v = String(v ?? ''); if (/^[=+@\-]/.test(v) && isNaN(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }, rows = [['Type','Number','Date','Due','Client','Client tax ID','Currency','Net','Tax','Total','Withholding','Paid','Status', ...(S.profiles.some(isKenyan) ? ['CU invoice number'] : [])], ...docs.map(d => { const t = calc(d, bizOf(d)); return [DOC_TYPES[d.type].name, d.no, d.date, d.due, d.client.name, d.client.taxId, d.currency, t.base, t.tax, t.total, t.wht, d.status === 'paid' ? roundCur(t.total - t.wht, d.currency) : t.paid, shownStatus(d), ...(S.profiles.some(isKenyan) ? [d.etims?.cuInv] : [])]; })]; saveBlob(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type:'text/csv' }), `InvoYou ${repYear === 'all' ? 'all years' : repYear}.csv`); }
async function reportPdf(){
  const { docs, C } = repData(), K = makeKit(S.prefs.paper, 54), p = profile(), ink = '#171C33', mu = '#5d6270', hair = '#dfe1e8', per = repYear === 'all' ? 'All years' : repYear; droppedChars = new Set(); let y;
  const pg = () => { K.page(); K.text(p.name || 'Income report', K.L, 66, { b: 1, size: 10, color: ink }); K.text('Income report, ' + per, K.R, 66, { size: 9, color: mu, align:'right' }); K.line(K.L, 74, K.R, 74, ink, .8); y = 92; }; pg();
  const need = h => { if (y + h > K.H - 60) pg(); };
  for (const [c, k] of Object.entries(C)){
    need(170); K.text(c, K.L, y + 8, { b: 1, size: 13, color: ink }); y += 20; const w = K.CW / 5; [['Invoiced', k.inv], ['Received', k.got], ['Awaiting payment', k.open], ['Overdue', k.late], ['Tax charged', k.tax]].forEach(([l, v], i) => { const s = money(v, c); K.text(s, K.L + i * w, y + 10, { b: 1, size: K.fit(s, 'sans', 1, 11.5, w - 8), color: ink }); K.text(l, K.L + i * w, y + 22, { size: 8, color: mu }); }); y += 38;
    if (repYear !== 'all'){ const mx = Math.max(1, ...k.m.map(x => x[0])), bw = K.CW / 12; k.m.forEach((x, i) => { const h = Math.max(0, x[0]) / mx * 62, g = Math.min(h, Math.max(0, x[1]) / mx * 62); if (h) K.rect(K.L + i * bw + 3, y + 62 - h, bw - 6, h, '#c9cef5'); if (g) K.rect(K.L + i * bw + 3, y + 62 - g, bw - 6, g, '#3646D3'); K.text(MON[i], K.L + i * bw + bw / 2, y + 73, { size: 7.5, color: mu, align:'center' }); }); y += 82; K.text('Full bar: invoiced. Dark part: received.', K.L, y, { size: 7.5, color: mu }); y += 14; }
    const cols = [K.L, K.L + 88, K.L + 150, K.R - 150, K.R - 75, K.R], hd = () => { ['Number','Date','Client','Tax','Total','Status'].forEach((h, i) => K.text(h, cols[i], y + 8, { b: 1, size: 8, color: ink, align: i > 2 ? 'right' : 'left' })); y += 13; K.line(K.L, y, K.R, y, ink, .6); }; hd();
    for (const d of docs.filter(d => d.currency === c)){ if (y + 14 > K.H - 60){ pg(); hd(); } const t = calc(d, bizOf(d)), sg = d.type === 'credit' ? -1 : 1, cl = wrap(d.client.name || 'No client', 'sans', 0, 8, cols[3] - cols[2] - 60); [d.no, fmtDate(d.date), cl[0] + (cl[1] ? '…' : ''), fmtNum(sg * t.tax, c), fmtNum(sg * t.total, c), cap(shownStatus(d))].forEach((v, i) => K.text(v, cols[i], y + 10, { size: 8, color: ink, align: i > 2 ? 'right' : 'left' })); y += 14; K.line(K.L, y, K.R, y, hair, .4); } y += 22;
  }
  K.pages.forEach((g, i) => { K.ops = g.ops; K.text(`Page ${i + 1} of ${K.pages.length}`, K.R, K.H - 40, { size: 7.5, color: mu, align:'right' }); }); saveBlob(new Blob([await buildPdf({ W: K.W, H: K.H, pages: K.pages, title: 'Income report ' + per }, { author: p.name })], { type:'application/pdf' }), `Income report ${per}.pdf`);
}

// ---- settings ----
function viewSettings(){
  const p = profile(), P = S.prefs, old = localStorage.getItem(OLD_KEY), c = COUNTRIES[p.country] || COUNTRIES.KE;
  $('main').innerHTML = `<div class="page settings"><section><div class="h"><h2>Businesses</h2><button class="btn small" data-act="addbiz">${I.plus}Add business</button></div>${S.profiles.map(x => `<div class="payrow"><label class="chk"><input type="radio" name="act" value="${x.id}" ${x.id === S.active ? 'checked' : ''}><span>${esc(x.name || 'Unnamed business')}</span><em>${esc(COUNTRIES[x.country]?.name || '')}</em></label><button class="link" data-act="bizone" data-id="${x.id}">Edit</button>${S.profiles.length > 1 ? `<button class="link" data-act="bizdel" data-id="${x.id}">Remove</button>` : ''}</div>`).join('')}</section>
  <section><h2>New documents</h2><div class="grid3">${field('Currency', `<select data-p="currency">${options(CURRENCIES, P.currency)}</select>`)}${field(c.tax, `<select data-p="taxMode">${options([['none', 'No tax'], ['ex', 'Added to prices'], ['inc', 'Included in prices']], P.taxMode)}</select>`)}${field('Tax rate %', `<input type="number" step="any" min="0" data-p="rate" value="${P.rate}">`)}${field('Invoices due after, days', `<input type="number" min="0" data-p="dueDays" value="${P.dueDays}">`)}${field('Quotations valid for, days', `<input type="number" min="0" data-p="quoteDays" value="${P.quoteDays}">`)}${field('Language', `<select data-p="lang">${options(Object.entries(LANGS), P.lang)}</select>`)}${field('Paper', `<select data-p="paper">${options([['a4', 'A4'], ['letter', 'US Letter']], P.paper)}</select>`)}${field('Margins', `<select data-p="margin">${options([[72, 'Standard, 1 in'], [43, 'Narrow, 0.6 in']], P.margin)}</select>`)}${field('Template', `<button class="btn" data-act="looks">${TEMPLATE[P.template]?.name || 'Clean'}</button>`)}</div><div class="grid2">${field('Invoice terms', `<textarea rows="3" data-p="notes">${esc(P.notes)}</textarea>`)}${field('Quotation terms', `<textarea rows="3" data-p="quoteNotes">${esc(P.quoteNotes)}</textarea>`)}</div></section>
  <section><h2>Numbering for ${esc(p.name || 'this business')}</h2><table class="plain"><thead><tr><th></th><th>Prefix</th><th>Next number</th><th>Looks like</th></tr></thead><tbody>${Object.keys(DOC_TYPES).map(k => { const n = numFor(p, k); return `<tr data-k="${k}"><td>${DOC_TYPES[k].name}</td><td><input data-n="p" value="${esc(n.p)}" aria-label="Prefix"></td><td><input data-n="n" type="number" min="1" value="${n.n}" aria-label="Next number"></td><td>${esc(makeNo(p, k))}</td></tr>`; }).join('')}</tbody></table></section>
  <section><div class="h"><h2>Payment details</h2><button class="btn small" data-act="addpay">${I.plus}Add method</button></div>${p.pay.map(m => `<div class="payrow"><span>${esc(PAY_KINDS[m.kind][0])}</span><em>${esc(m.v.filter(Boolean).join(', '))}</em><button class="link" data-act="editpay" data-id="${m.id}">Edit</button></div>`).join('') || '<p class="none">None yet.</p>'}</section>
  <section><h2>Saved services</h2>${S.services.map((s, i) => `<div class="payrow"><span>${esc(s.d.split('\n')[0])}</span><em>${esc((s.r ? money(+s.r, s.c || P.currency) + ' ' : '') + 'per ' + s.u)}</em><button class="link" data-act="svcdel" data-n="${i}">Remove</button></div>`).join('') || '<p class="none">Save a line from any document to reuse it with its rate.</p>'}</section>
  <section><h2>Your data</h2><p>Everything is stored in this browser only. Download a backup regularly, and before you clear browsing data or change device.</p><div class="row"><button class="btn primary" data-act="backup">Download backup</button><button class="btn" data-act="restore">Restore a backup</button>${old ? '<button class="btn" data-act="oldcopy">Download old version’s data</button><button class="btn" data-act="olddel">Delete old version’s copy</button>' : ''}<button class="btn danger" data-act="wipe">Erase everything</button></div></section>
  <section id="inst" hidden><h2>Install InvoYou</h2><p>Open it like any other app, even without internet.</p><button class="btn" data-act="install">Install</button></section>
  <section><h2>Tip the creator</h2><p>InvoYou is free. It is made in Nairobi by Brian Otieno, Storitellah. A tip helps keep it running.</p><div class="row"><a class="btn kofi" href="https://ko-fi.com/P5P41FCK5" target="_blank" rel="noopener">Tip on Ko-fi</a><a class="btn" href="https://www.patreon.com/c/kiberastories" target="_blank" rel="noopener">Join on Patreon</a></div></section></div>`; showInstall();
}
function backup(){ saveCur(); saveBlob(new Blob([JSON.stringify(S)], { type:'application/json' }), `InvoYou backup ${today()}.json`); }
function restore(){ pickFile('.json,application/json', async f => { try { let o = JSON.parse(await f.text()); if (o.state) o = o.state; const n = normal(o.v === 3 ? o : o.documents ? migrate(o) : o); if (S.docs.length && !await ask('Replace what is here?', `The backup has ${n.docs.length} documents and ${n.clients.length} clients. It replaces the ${S.docs.length} documents in this browser.`, 'Replace')) return; S = n; delete S.fresh; cur = null; persist(); go('documents'); toast('Backup restored'); } catch (e){ toast('That backup could not be read. ' + e.message, 6000); } }); }

// ---- actions ----
const A = {
  open: (e, id) => openDoc(S.docs.find(d => d.id === id)), docmenu: (e, id, b) => docMenu(b, S.docs.find(d => d.id === id)), curmenu: (e, id, b) => { saveCur(); const d = S.docs.find(x => x.id === cur.id); if (!d) return toast('Add a client or a service first'); docMenu(b, d); },
  status: (e, id, b) => { const d = S.docs.find(x => x.id === id); menu(b, DOC_TYPES[d.type].statuses.map(s => [cap(s), () => setStatus(d, s)])); },
  first: () => openDoc(newDoc('invoice'), true), firstq: () => openDoc(newDoc('quotation'), true), new: (e, id, b) => newMenu(b), pdf: () => { saveCur(); output(cur, 'save'); }, print: () => { saveCur(); output(cur, 'print'); }, share: () => { saveCur(); output(cur, 'share'); }, looks, presets, terms: termsPick,
  additem: () => { cur.items.push(newItem({ u: cur.items.at(-1)?.u || 'day' })); drawForm(); $$('#items textarea').at(-1).focus(); touch(); },
  itemmenu: (e, id, b) => { const i = cur.items.findIndex(x => x.id === id), it = cur.items[i], mv = n => { cur.items.splice(i, 1); cur.items.splice(i + n, 0, it); drawForm(); touch(); }, m = []; if (i) m.push(['Move up', () => mv(-1)]); if (i < cur.items.length - 1) m.push(['Move down', () => mv(1)]); m.push(['Duplicate', () => { cur.items.splice(i + 1, 0, { ...it, id: uid() }); drawForm(); touch(); }], ['Save to my services', () => { if (!it.d) return toast('Describe the service first'); S.services = S.services.filter(s => s.d !== it.d); S.services.push({ d: it.d, u: it.u, r: +it.r || 0, c: cur.currency }); persist(); toast('Saved to your services'); }], ['Remove', () => { cur.items.splice(i, 1); if (!cur.items.length) cur.items.push(newItem()); drawForm(); touch(); }, 'danger']); menu(b, m); },
  saveclient: () => { const c = cur.client; if (!c.name) return toast('Enter the client’s name first'); const o = S.clients.find(x => x.name.toLowerCase() === c.name.toLowerCase()); if (o) Object.assign(o, c); else S.clients.push({ id: uid(), ...c }); persist(); clientList(); toast(o ? 'Client updated' : 'Client saved'); },
  bizedit: () => bizEdit(cur ? bizOf(cur) : profile()), bizone: (e, id) => bizEdit(S.profiles.find(p => p.id === id)), addbiz: () => bizEdit(newProfile({ country: profile().country })), bizdel: async (e, id) => { const n = S.docs.filter(d => d.biz === id).length; if (n) return toast(`${n} documents use this business. Delete them first.`); if (await ask('Remove this business?', 'Its details, logo and payment methods will be deleted.', 'Remove', true)){ S.profiles = S.profiles.filter(p => p.id !== id); if (S.active === id) S.active = S.profiles[0].id; persist(); viewSettings(); } },
  addpay: () => payEdit(null), editpay: (e, id) => payEdit((cur ? bizOf(cur) : profile()).pay.find(m => m.id === id)), svcdel: (e, id, b) => { S.services.splice(+b.dataset.n, 1); persist(); viewSettings(); },
  newclient: () => clientEdit(), editclient: (e, id) => clientEdit(S.clients.find(c => c.id === id)), invclient: (e, id) => { const { id: _, ...c } = S.clients.find(x => x.id === id), d = newDoc('invoice'); d.client = { ...d.client, ...c }; openDoc(d, true); saveCur(); },
  krasteps: kraDialog, rulefix: (e, id) => ruleFix(id), kraopen: (e, id) => { openDoc(S.docs.find(d => d.id === id)); kraDialog(); }, kraskip: (e, id, b) => { cur.etims.skip = b.checked; drawKra(); touch(); }, kracopy: async () => { try { await navigator.clipboard.writeText(kraText(cur)); toast('Copied. Enter these details in eTIMS.'); } catch { dialog('Invoice details', `<pre>${esc(kraText(cur))}</pre>`); } },
  kraqr: () => pickFile('image/*', async f => { try { const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(await createImageBitmap(f)); if (!r.length) return toast('No QR code found in that picture'); cur.etims.qr = r[0].rawValue; drawKra(); touch(); toast('QR code read'); } catch { toast('This browser could not read the QR code. Paste the link instead.'); } }),
  csv, reppdf: reportPdf, backup, restore, oldcopy: () => saveBlob(new Blob([localStorage.getItem(OLD_KEY)], { type:'application/json' }), 'InvoYou old version data.json'), olddel: async () => { if (await ask('Delete the old copy?', 'Your current documents are not affected. Files you attached in the old version exist only in that copy.', 'Delete', true)){ localStorage.removeItem(OLD_KEY); viewSettings(); } },
  wipe: async () => { if (await ask('Erase everything?', 'All documents, clients and settings in this browser will be deleted. This cannot be undone.', 'Erase', true)){ localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); cur = null; S = load(); persist(); go('documents'); } }, install: () => doInstall()
};
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go); const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; if (b.tagName !== 'INPUT' && b.tagName !== 'A') e.preventDefault(); A[b.dataset.act]?.(e, b.dataset.id || b.closest('[data-id]')?.dataset.id, b); });
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest('#form,#kraf') || !cur) return; const v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.dataset.i){ const it = cur.items.find(x => x.id === t.closest('.item').dataset.id), k = t.dataset.i; if (k === 't' && v === 'other'){ const r = prompt('Tax rate, %', ''); it.t = +r || 0; drawForm(); return touch(); } it[k] = v; if (k === 'd') grow(t); }
  else if (t.dataset.f === 'sign') cur.sign = v === 'yes'; else if (t.dataset.f){ setPath(cur, t.dataset.f, v); if (t.dataset.f === 'client.name'){ const c = S.clients.find(x => x.name === v); if (c){ const { id, ...r } = c; cur.client = { ...cur.client, ...r }; drawForm(); } } }
  else if (t.dataset.pay){ const all = bizOf(cur).pay.map(p => p.id), s = new Set(cur.payIds || all); v ? s.add(t.dataset.pay) : s.delete(t.dataset.pay); cur.payIds = all.filter(x => s.has(x)); } else if (!t.dataset.p) return; sums(); touch();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.p){ const n = ['rate','dueDays','quoteDays','margin'].includes(t.dataset.p); S.prefs[t.dataset.p] = n ? +t.value || 0 : t.value; persist(); if (cur) queuePreview(); }
  if (t.name === 'act'){ S.active = t.value; persist(); viewSettings(); } if (t.dataset.n && t.closest('tr[data-k]')){ const c = numFor(profile(), t.closest('tr').dataset.k); c[t.dataset.n] = t.dataset.n === 'n' ? Math.max(1, +t.value || 1) : t.value.trim(); persist(); viewSettings(); }
  if (!cur || !t.closest('#form,#kraf')) return; if (t.dataset.act2 === 'why'){ if (t.value){ cur.taxNote = t.value; $('#form [data-f=taxNote]').value = t.value; t.value = ''; touch(); } return; } const f = t.dataset.f;
  if (f === 'currency'){ const kra = usesKraTax(cur, bizOf(cur)); cur.items.forEach(i => { i.t = kra ? kraKey(i.t) : rateOf(i.t); }); if (kra && cur.taxMode === 'none') cur.taxMode = 'ex'; } if (f === 'taxMode' && t.value !== 'none' && !usesKraTax(cur, bizOf(cur)) && cur.items.every(i => !+i.t)) cur.items.forEach(i => i.t = +S.prefs.rate || COUNTRIES[bizOf(cur).country]?.rates[0] || 0);
  if (f === 'lang'){ for (const l in DUE_TEXT){ const m = new RegExp('^' + DUE_TEXT[l].replace('.', '\\.').replace('{n}', '(\\d+)') + '$', 'm').exec(cur.notes); if (m){ cur.notes = cur.notes.replace(m[0], DUE_TEXT[cur.lang].replace('{n}', m[1])); drawForm(); break; } } } if (f === 'date' && ['invoice','quotation','proforma'].includes(cur.type)) cur.due = addDays(cur.date || today(), cur.type === 'invoice' ? +S.prefs.dueDays : +S.prefs.quoteDays); if (f === 'client.taxId' || f === 'etims.cuInv' || f === 'etims.qr') setPath(cur, f, t.value.trim());
  if (['currency','taxMode','client.country','date'].includes(f)) drawForm(); else if (f?.startsWith('etims.') || f?.startsWith('client.') || f === 'time' || t.dataset.i) drawKra(); touch();
});
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && cur && !$('dialog[open]')){ if (e.key === 'p'){ e.preventDefault(); A.print(); } if (e.key === 's'){ e.preventDefault(); saveCur(); toast('Saved'); } } });
addEventListener('pagehide', () => saveCur()); document.addEventListener('visibilitychange', () => { if (document.hidden) saveCur(); });
// Another tab saved: pick up its changes unless this tab is mid-edit.
addEventListener('storage', e => { if (e.key === KEY && e.newValue){ try { const mine = cur && !isNew ? cur : null; S = normal(JSON.parse(e.newValue)); if (mine) return; if (view !== 'editor') go(view); } catch {} } });
function clientList(){ $('#clients').innerHTML = S.clients.map(c => `<option value="${esc(c.name)}">`).join(''); }

// ---- install and offline ----
let prompt0 = null; const UA = navigator.userAgent, iOS = /iP(hone|ad|od)/.test(UA) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, macSafari = !iOS && /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(UA), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function showInstall(){ const on = !standalone && (prompt0 || iOS || macSafari); $$('#inst,#inst2').forEach(b => b.hidden = !on); }
async function doInstall(){ if (prompt0){ prompt0.prompt(); await prompt0.userChoice; prompt0 = null; showInstall(); } else toast(iOS ? 'Tap the Share button, then Add to Home Screen' : 'In Safari, choose File, then Add to Dock', 6000); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt0 = e; showInstall(); }); addEventListener('appinstalled', () => { prompt0 = null; showInstall(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(e => console.warn(e)));

// ---- start ----
loadFonts(); S = load(); persist(); clientList(); showInstall();
$('#units').innerHTML = UNITS.map(u => `<option value="${u}">`).join('');
{ const q = new URLSearchParams(location.search), a = q.get('action'), v = q.get('view'); if (location.search) history.replaceState({}, '', location.pathname);
  if (a === 'new-invoice') openDoc(newDoc('invoice'), true); else if (a === 'new-quote') openDoc(newDoc('quotation'), true); else go({ history:'documents', insights:'reports', design:'settings' }[v] || (['clients','reports','settings'].includes(v) ? v : 'documents'));
  if (S.fresh) bizEdit(profile(), true); navigator.storage?.persist?.(); }
