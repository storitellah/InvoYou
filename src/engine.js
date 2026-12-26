// ============================================================
// DOCUMENT ENGINE
// Lays a document out once as pages of drawing operations (in points), then
// draws that same list twice: as SVG for the preview and as a native PDF.
// Text stays text. Fonts are subset to the characters actually used and every
// stream is compressed, so files stay small.
// ============================================================

// ---- fonts ----
const FONT = {};
function b64bytes(s){ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function parseFont(bytes){
  const dv = new DataView(bytes.buffer), tab = {}, n = dv.getUint16(4);
  for (let i = 0; i < n; i++){ const o = 12 + i * 16; tab[String.fromCharCode(...bytes.subarray(o, o + 4))] = [dv.getUint32(o + 8), dv.getUint32(o + 12)]; }
  const num = dv.getUint16(tab.maxp[0] + 4), nh = dv.getUint16(tab.hhea[0] + 34), long = dv.getInt16(tab.head[0] + 50);
  const adv = new Uint16Array(num); let last = 0;
  for (let i = 0; i < num; i++){ if (i < nh) last = dv.getUint16(tab.hmtx[0] + i * 4); adv[i] = last; }
  const cmap = new Map(), co = tab.cmap[0]; let best = 0;
  for (let i = 0, c = dv.getUint16(co + 2); i < c; i++){ const o = co + dv.getUint32(co + 8 + i * 8); if (dv.getUint16(o) === 4) best = o; }
  const sc = dv.getUint16(best + 6) / 2, e = best + 14, s = e + sc * 2 + 2, d = s + sc * 2, r = d + sc * 2;
  for (let i = 0; i < sc; i++){
    const end = dv.getUint16(e + i * 2), st = dv.getUint16(s + i * 2), dl = dv.getInt16(d + i * 2), ro = dv.getUint16(r + i * 2);
    for (let c = st; c <= end && c < 0xffff; c++){
      let g = ro ? dv.getUint16(r + i * 2 + ro + (c - st) * 2) : c;
      if (g || !ro) g = (g + dl) & 0xffff;
      if (g) cmap.set(c, g);
    }
  }
  const loca = i => long ? dv.getUint32(tab.loca[0] + i * 4) : dv.getUint16(tab.loca[0] + i * 2) * 2;
  return { bytes, dv, tab, num, adv, cmap, glyph: i => bytes.subarray(tab.glyf[0] + loca(i), tab.glyf[0] + loca(i + 1)),
    asc: dv.getInt16(tab.hhea[0] + 4), desc: dv.getInt16(tab.hhea[0] + 6), bbox: [0,2,4,6].map(k => dv.getInt16(tab.head[0] + 36 + k)) };
}
function loadFonts(){
  for (const k in FONT_DATA){
    const b = b64bytes(FONT_DATA[k]); FONT[k] = parseFont(b);
    const [fam, w] = k.split('-');
    try { const ff = new FontFace('IY' + fam, b.buffer, { weight: w === 'b' ? '600' : '400' }); document.fonts.add(ff); ff.load(); } catch (e){ console.warn(e); }
    delete FONT_DATA[k];
  }
}
const FB_CHAR = { '\u202f':'\u00a0', '\u2009':' ', '\u2003':' ', '\u2002':' ', '\u2010':'-', '\u2011':'-', '\u2012':'-', '\u2015':'—', '\u2264':'<=', '\u2265':'>=', '\u00ad':'', '\u200b':'', '\ufeff':'', '\t':'  ' };
let droppedChars = new Set();
function clean(s){ return String(s == null ? '' : s).normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u202f\u2009\u2003\u2002\u2010-\u2012\u2015\u2264\u2265\u00ad\u200b\ufeff\t]/g, c => FB_CHAR[c]); }
const fontKey = (f, b) => f === 'cond' ? 'cond-b' : f + (b ? '-b' : '-r');
// Split into runs so a character missing from one font falls back to the main sans.
function runsOf(str, f, b){
  const main = fontKey(f, b), alt = b ? 'sans-b' : 'sans-r', out = [];
  for (const ch of str){
    const cp = ch.codePointAt(0); let k = main;
    if (!FONT[main].cmap.has(cp)){ if (FONT[alt].cmap.has(cp)) k = alt; else { if (cp > 32) droppedChars.add(ch); continue; } }
    const l = out[out.length - 1];
    if (l && l.k === k) l.s += ch; else out.push({ k, s: ch });
  }
  return out;
}
const runW = (r, size) => { let w = 0; const F = FONT[r.k]; for (const ch of r.s) w += F.adv[F.cmap.get(ch.codePointAt(0))]; return w * size / 1000; };
const textW = (s, f, b, size) => runsOf(s, f, b).reduce((w, r) => w + runW(r, size), 0);
function wrap(text, f, b, size, maxW){
  const out = [];
  clean(text).split('\n').forEach(p => {
    if (!p.trim()){ out.push(''); return; }
    let line = '';
    for (let w of p.trim().split(/ +/)){
      const t = line ? line + ' ' + w : w;
      if (textW(t, f, b, size) <= maxW){ line = t; continue; }
      if (line) out.push(line);
      while (w.length > 1 && textW(w, f, b, size) > maxW){
        let i = 1; while (i < w.length - 1 && textW(w.slice(0, i + 1), f, b, size) <= maxW) i++;
        out.push(w.slice(0, i)); w = w.slice(i);
      }
      line = w;
    }
    if (line) out.push(line);
  });
  return out;
}

// ---- colour ----
const hexRgb = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = hexRgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const onColor = bg => lum(bg) > .36 ? '#15171b' : '#ffffff';

// ---- numbers and dates ----
const LOCALE = { en:'en-GB', sw:'en-GB', fr:'fr-FR', es:'es-ES', pt:'pt-PT', de:'de-DE', it:'it-IT', nl:'nl-NL' };
const digitsCache = {};
const curDigits = c => digitsCache[c] ??= (() => { try { return new Intl.NumberFormat('en', { style:'currency', currency:c }).resolvedOptions().maximumFractionDigits; } catch { return 2; } })();
const roundCur = (n, c) => { const m = 10 ** curDigits(c); return Math.round((n + Math.sign(n) * 1e-9) * m) / m; };
const symOf = c => SYMBOL[c] || c;
// Portuguese and Spanish number formats differ between Europe and Latin America, so the currency decides
const AMERICAS = { BRL:'pt-BR', MXN:'es-MX', ARS:'es-AR', CLP:'es-CL', COP:'es-CO', PEN:'es-PE', UYU:'es-UY', PYG:'es-PY', BOB:'es-BO', CRC:'es-CR', DOP:'es-DO', GTQ:'es-GT', HNL:'es-HN', NIO:'es-NI', PAB:'es-PA' };
const amLoc = (lang, c) => (lang === 'pt' || lang === 'es') && AMERICAS[c]?.startsWith(lang) ? AMERICAS[c] : '';
const locOf = (lang, c) => amLoc(lang, c) || LOCALE[lang];
const fmtNum = (n, c, lang = 'en') => clean(new Intl.NumberFormat(locOf(lang, c), { minimumFractionDigits: curDigits(c), maximumFractionDigits: curDigits(c), useGrouping: 'always' }).format(n || 0));
function money(n, c, lang = 'en'){
  const s = symOf(c), v = fmtNum(Math.abs(n), c, lang), neg = n < 0 ? '−' : '';
  if (['fr','es','pt','de','it'].includes(lang) && !amLoc(lang, c)) return neg + v + '\u00a0' + s;
  return neg + s + (/[A-Za-z]$/.test(s) ? '\u00a0' : '') + v;
}
function fmtDate(iso, lang = 'en', cc){
  if (!iso) return ''; const d = new Date(iso.slice(0, 10) + 'T00:00:00'); if (isNaN(d)) return '';
  return clean(d.toLocaleDateString(lang === 'en' && cc === 'US' ? 'en-US' : LOCALE[lang], { day: lang === 'pt' ? '2-digit' : 'numeric', month:'short', year:'numeric' }));
}

// ---- totals ----
const isKra = (doc, biz) => usesKraTax(doc, biz) && !doc.etims?.skip && (doc.type === 'invoice' || doc.type === 'credit');
// Kenyan suppliers only: a saved business with Kenya as its country, never a guess from the browser
const isKenyan = biz => biz.country === 'KE' && !!(biz.name || '').trim();
const usesKraTax = (doc, biz) => isKenyan(biz);
const rateOf = t => KRA_TAX[t] ? KRA_TAX[t].rate : +t || 0;
const kraKey = t => KRA_TAX[t] ? t : +t === 16 ? 'B' : +t === 8 ? 'E' : 'D';
function calc(doc, biz){
  const cur = doc.currency, kra = usesKraTax(doc, biz), R = n => roundCur(n, cur);
  const lines = doc.items.map(it => R((+it.q || 0) * (+it.r || 0)));
  const sub = R(lines.reduce((a, b) => a + b, 0));
  let disc = doc.disc.type === 'percent' ? sub * (+doc.disc.value || 0) / 100 : +doc.disc.value || 0;
  disc = R(Math.min(Math.max(disc, 0), Math.max(sub, 0)));
  const k = sub ? (sub - disc) / sub : 1, G = {};
  doc.items.forEach((it, i) => {
    let key, rate;
    if (kra){ key = kraKey(it.t); rate = KRA_TAX[key].rate; }
    else { rate = doc.taxMode === 'none' ? 0 : rateOf(it.t); key = String(rate); }
    const g = G[key] ??= { key, rate, gross: 0 }; g.gross += lines[i] * k;
  });
  const inc = doc.taxMode === 'inc';
  const groups = Object.values(G).map(g => {
    const taxable = inc ? R(g.gross / (1 + g.rate / 100)) : R(g.gross), tax = inc ? R(g.gross) - taxable : R(taxable * g.rate / 100);
    return { ...g, taxable, tax: R(tax) };
  }).sort((a, b) => kra ? a.key.localeCompare(b.key) : b.rate - a.rate);
  const tax = R(groups.reduce((a, g) => a + g.tax, 0)), net = R(sub - disc);
  const total = inc ? net : R(net + tax), base = inc ? R(net - tax) : net;
  const wht = R(base * (+doc.wht || 0) / 100), paid = R(+doc.paid || 0);
  return { lines, sub, disc, groups, tax, net, total, base, wht, paid, due: R(total - wht - paid), inc, kra };
}

// ---- images ----
const IMG = {};
function imgInfo(src){
  if (!src) return null;
  if (IMG[src]) return IMG[src].w ? IMG[src] : null;
  IMG[src] = { w: 0, h: 0 }; const im = new Image();
  im.onload = () => { IMG[src] = { w: im.naturalWidth || 1, h: im.naturalHeight || 1, im, tone: imgTone(im) }; window.onDocImage && window.onDocImage(); };
  im.onerror = () => { IMG[src] = { w: 0, failed: true }; };
  im.src = src; return null;
}
// Average lightness of the visible pixels, to keep a logo readable on a coloured band.
function imgTone(im){
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 32, 32);
  const d = x.getImageData(0, 0, 32, 32).data; let s = 0, n = 0, clear = 0; for (let i = 0; i < d.length; i += 4){ if (d[i + 3] < 128){ clear++; continue; } s += (.21 * d[i] + .72 * d[i + 1] + .07 * d[i + 2]) / 255; n++; }
  return clear > 20 && n ? s / n : null;
}
const imagesReady = srcs => Promise.all(srcs.filter(Boolean).map(async s => { imgInfo(s); for (let i = 0; i < 80 && !IMG[s].w && !IMG[s].failed; i++) await new Promise(r => setTimeout(r, 40)); }));

// ---- QR code (byte mode, medium error correction) ----
function qrMatrix(text){
  const data = new TextEncoder().encode(text);
  const ECC = [0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26], BLK = [0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16];
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1){ const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; };
  let v = 1; const cap = v => (raw(v) >> 3) - ECC[v] * BLK[v];
  while (v <= 20 && 4 + (v < 10 ? 8 : 16) + data.length * 8 > cap(v) * 8) v++;
  if (v > 20) return null;
  const bits = [], push = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  push(4, 4); push(data.length, v < 10 ? 8 : 16); data.forEach(b => push(b, 8));
  push(0, Math.min(4, cap(v) * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; cw.length < cap(v); p ^= 0xec ^ 0x11) cw.push(p);
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--){ z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (y >>> i & 1) * x; } return z; };
  const div = Array(ECC[v]).fill(0); div[ECC[v] - 1] = 1; let root = 1;
  for (let i = 0; i < ECC[v]; i++){ for (let j = 0; j < ECC[v]; j++){ div[j] = mul(div[j], root); if (j + 1 < ECC[v]) div[j] ^= div[j + 1]; } root = mul(root, 2); }
  const nb = BLK[v], tot = raw(v) >> 3, short = nb - tot % nb, sl = Math.floor(tot / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++){
    const d = cw.slice(k, k += sl - ECC[v] + (i < short ? 0 : 1)), rem = Array(ECC[v]).fill(0);
    d.forEach(b => { const f = b ^ rem.shift(); rem.push(0); div.forEach((c, j) => rem[j] ^= mul(c, f)); });
    if (i < short) d.push(-1); blocks.push(d.concat(rem));
  }
  const all = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach(b => b[i] >= 0 && all.push(b[i]));
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(false)), fn = m.map(r => r.map(() => false));
  const set = (x, y, b) => { if (x >= 0 && y >= 0 && x < n && y < n){ m[y][x] = b; fn[y][x] = true; } };
  for (let i = 0; i < n; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3,3],[n-4,3],[3,n-4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){ const q = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, q !== 2 && q !== 4); } });
  if (v > 1){
    const na = Math.floor(v / 7) + 2, st = Math.floor((v * 8 + na * 3 + 5) / (na * 4 - 4)) * 2, pos = [6]; for (let p = n - 7; pos.length < na; p -= st) pos.splice(1, 0, p);
    pos.forEach((x, i) => pos.forEach((y, j) => { if (i === 0 && j === 0 || i === 0 && j === na - 1 || i === na - 1 && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  }
  const format = mask => {
    let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (mask << 10 | r) ^ 0x5412, g = i => (b >>> i & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, true);
  };
  format(0);
  if (v > 6){ let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++){ const c = (b >>> i & 1) === 1, a = n - 11 + i % 3, q = Math.floor(i / 3); set(a, q, c); set(q, a, c); } }
  let i = 0;
  for (let rt = n - 1; rt >= 1; rt -= 2){ if (rt === 6) rt = 5; for (let ve = 0; ve < n; ve++) for (let j = 0; j < 2; j++){ const x = rt - j, up = (rt + 1 & 2) === 0, y = up ? n - 1 - ve : ve; if (!fn[y][x] && i < all.length * 8){ m[y][x] = (all[i >>> 3] >>> 7 - (i & 7) & 1) === 1; i++; } } }
  const MF = [(x,y)=>(x+y)%2, (x,y)=>y%2, (x)=>x%3, (x,y)=>(x+y)%3, (x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2, (x,y)=>x*y%2+x*y%3, (x,y)=>(x*y%2+x*y%3)%2, (x,y)=>((x+y)%2+x*y%3)%2];
  const apply = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && MF[k](x, y) === 0) m[y][x] = !m[y][x]; };
  const score = () => {
    let s = 0, dark = 0; const L = [...m, ...m.map((_, x) => m.map(r => r[x]))];
    L.forEach(r => { let run = 1; for (let x = 1; x <= n; x++){ if (x < n && r[x] === r[x-1]) run++; else { if (run >= 5) s += run - 2; run = 1; } } const t = r.map(b => b ? 1 : 0).join(''); for (const p of ['10111010000','00001011101']) for (let k = t.indexOf(p); k >= 0; k = t.indexOf(p, k + 1)) s += 40; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ if (m[y][x]) dark++; if (x && y && m[y][x] === m[y-1][x] && m[y][x] === m[y][x-1] && m[y][x] === m[y-1][x-1]) s += 3; }
    return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  };
  let bm = 0, bs = 1e9; for (let k = 0; k < 8; k++){ apply(k); format(k); const s = score(); if (s < bs){ bs = s; bm = k; } apply(k); }
  apply(bm); format(bm); return m;
}

// ---- drawing kit shared by documents and reports ----
const PAPER = { letter: [612, 792], a4: [595.28, 841.89] };
function makeKit(paper, margin){
  const [W, H] = PAPER[paper] || PAPER.a4, K = { W, H, M: margin, L: margin, R: W - margin, pages: [], ops: null };
  K.CW = K.R - K.L;
  K.page = () => { K.ops = []; K.pages.push({ ops: K.ops }); };
  K.text = (s, x, y, o = {}) => {
    s = clean(s); if (!s.trim()) return 0;
    const runs = runsOf(s, o.f || 'sans', o.b), size = o.size || 9, w = runs.reduce((a, r) => a + runW(r, size), 0);
    let cx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    for (const r of runs){ K.ops.push({ t:'text', k: r.k, s: r.s, x: cx, y, size, color: o.color || '#111' }); cx += runW(r, size); }
    return w;
  };
  K.rect = (x, y, w, h, fill) => K.ops.push({ t:'rect', x, y, w, h, fill });
  K.line = (x1, y1, x2, y2, color, w = .6, dash) => K.ops.push({ t:'line', x1, y1, x2, y2, color, w, dash });
  K.image = (src, x, y, w, h) => K.ops.push({ t:'img', src, x, y, w, h });
  K.base = (top, lh, size) => top + lh / 2 + size * .35;
  K.para = (lines, x, top, o) => { const lh = o.lh || o.size * 1.4; lines.forEach((l, i) => K.text(l, x, K.base(top + i * lh, lh, o.size), o)); return top + lines.length * lh; };
  K.fit = (s, f, b, size, max, min = 6) => { while (size > min && textW(clean(s), f, b, size) > max) size -= .25; return size; };
  return K;
}

function docColors(doc){
  const T = TEMPLATE[doc.template] || TEMPLATES[0], c = doc.color || T.c;
  let [accent, ink] = PALETTES[c] || [c, '#1b1d22'];
  if (!/^#[0-9a-f]{6}$/i.test(accent)) accent = '#3646D3';
  return { ink, accent, onAccent: onColor(accent), accentText: lum(accent) > .3 ? mix(accent, '#000000', .5) : accent, muted: mix(ink, '#ffffff', .38), hair: mix(ink, '#ffffff', .82), tint: mix(accent, '#ffffff', .88), zebra: mix(accent, '#ffffff', .94) };
}
const docTitle = (doc, biz, lang) => doc.type === 'invoice' && (isKra(doc, biz) && doc.etims?.cuInv || biz.vatReg && taxInvoiceTitle(biz.country) && calc(doc, biz).tax > 0) ? 'Tax invoice' : L10N[lang][doc.type];
const unitText = (u, q, lang) => { u = u || ''; const k = UNIT_KEYS.indexOf(u); if (UNIT_L10N[lang] && k >= 0){ const [a, b] = UNIT_L10N[lang].split('|')[k].split('/'); return q === 1 ? a : b || a; } if (lang !== 'en' || !UNITS.includes(u) || q === 1) return u; return u + 's'; };

function layoutDoc(doc, biz, opt = {}){
  droppedChars = new Set();
  const tries = [0, 1, 2, 3], LV = [
    { fs:9.4, sub:8.2, pad:7 }, { fs:9, sub:7.9, pad:5.6 }, { fs:8.6, sub:7.6, pad:4.4 }, { fs:8.2, sub:7.3, pad:3.4 },
    { fs:7.8, sub:7, pad:2.7 }, { fs:7.4, sub:6.7, pad:2.1 }, { fs:7, sub:6.4, pad:1.6 }];
  let out;
  for (const i of tries){ out = compose(doc, biz, LV[i], opt); if (out.pages.length === 1) return finish(out); }
  for (const lv of LV){ out = compose(doc, biz, lv, opt); if (!out.split) return finish(out); }
  out = compose(doc, biz, LV[1], opt); out.warnings.push('There are too many lines for one page, so the table continues on page 2.');
  return finish(out);
  function finish(o){ if (droppedChars.size) o.warnings.push('These characters cannot be printed and were left out: ' + [...droppedChars].slice(0, 12).join(' ')); return o; }
}

function compose(doc, biz, lv, opt){
  const T = TEMPLATE[doc.template] || TEMPLATES[0], C = docColors(doc), lang = LANGS[doc.lang] ? doc.lang : 'en', X = L10N[lang];
  const K = makeKit(opt.paper || 'a4', opt.margin || 72), { L, R, CW, M } = K, TOP = M, F = T.f, HF = T.h;
  const { text, rect, line, image, para, base, fit } = K;
  const t = calc(doc, biz), cur = doc.currency, mny = n => money(n, cur, lang), sym = symOf(cur);
  const kra = isKra(doc, biz), title = docTitle(doc, biz, lang), warnings = [];
  const isInv = doc.type === 'invoice', isRec = doc.type === 'receipt', dueWord = isRec ? X.received : isInv ? X.amountDue : X.total;
  const grand = isRec ? t.total : isInv ? t.due : t.total;
  const FOOT = opt.multi ? 24 : 0; let BOTTOM = K.H - M - FOOT, y = 0, split = false;
  const S = 8.4, LH = 11.8;
  const small = (s, x, top, w, o = {}) => para(wrap(s, F, o.b, o.size || S, w), x, top, { f: F, size: S, lh: LH, color: C.ink, ...o });
  const head = (s, x, top, o = {}) => { text(s, x, base(top, 13, 9), { f: F, b: 1, size: 9, color: C.ink, ...o }); return top + 14; };

  const nz = v => clean(v).trim();
  const addr = nz(biz.address).split('\n').map(s => s.trim()).filter(Boolean).join(', ');
  const taxLine = biz.taxId ? (COUNTRIES[biz.country]?.id || 'Tax ID') + ' ' + nz(biz.taxId) + (biz.vatReg && biz.country === 'NO' && !/mva/i.test(biz.taxId) ? ' MVA' : biz.vatReg && biz.country === 'CH' && !/mwst|tva|iva/i.test(biz.taxId) ? ' MWST' : '') : '';
  const regNo = nz(biz.regNo) && (biz.country === 'FR' && /^[\d ]+$/.test(biz.regNo) ? 'SIREN ' : '') + nz(biz.regNo);
  const sellerLines = [addr, [biz.email, biz.phone, biz.web].map(nz).filter(Boolean).join('  ·  '), [taxLine, regNo].filter(Boolean).join('  ·  ')].filter(Boolean);
  const sellerList = [...nz(biz.address).split('\n'), biz.email, biz.phone, biz.web, taxLine, regNo].map(nz).filter(Boolean);

  // logo and name on one row when they fit, so the header stays short
  function identity(x, top, w, align = 'left', o = {}){
    const col = o.color || C.ink, soft = o.soft || C.muted, info = imgInfo(biz.logo), scale = (biz.logoScale || 100) / 100;
    let yy = top, size = o.size || 14.5; const nm = nz(biz.name) || 'Your business name', b = 1;
    if (info){
      let h = 30 * scale, lw = info.w * h / info.h; const mx = Math.min(w, 150 * scale); if (lw > mx){ lw = mx; h = info.h * lw / info.w; }
      let plate = 0; const beside = align === 'left' && !biz.hideName && w - lw - 10 > 90 && textW(nm, HF, b, size) <= w - lw - 10;
      if (o.band && info.tone != null && Math.abs(info.tone - (.21 * hexRgb(o.band)[0] + .72 * hexRgb(o.band)[1] + .07 * hexRgb(o.band)[2]) / 255) < .35) { rect(x - 4, yy - 4, lw + 8, h + 8, info.tone > .6 ? '#15171b' : '#ffffff'); plate = 5; }
      image(biz.logo, align === 'right' ? x - lw : align === 'center' ? x - lw / 2 : x, yy, lw, h);
      if (beside){ text(nm, x + lw + 10, base(yy, h, size), { f: HF, b, size, color: col }); yy += h + 5; }
      else { yy += h + 5 + plate; if (!biz.hideName) yy = para(wrap(nm, HF, b, size, w), x, yy, { f: HF, b, size, lh: size * 1.2, color: col, align }) + 1; }
    } else yy = para(wrap(nm, HF, b, size, w), x, yy, { f: HF, b, size, lh: size * 1.2, color: col, align }) + 1;
    if (o.lines) for (const l of o.lines) yy = small(l, x, yy, w, { color: soft, align });
    return yy;
  }
  const facts = () => {
    const r = [];
    if (!T.numInTitle) r.push([X.number, nz(doc.no)]);
    r.push([X.date, fmtDate(doc.date, lang, biz.country) + (kra && doc.time ? ' ' + doc.time : '')]);
    if (doc.supply && (isInv || doc.type === 'credit')) r.push([X.supplied, fmtDate(doc.supply, lang, biz.country)]);
    if (doc.due && isInv) r.push([X.due, fmtDate(doc.due, lang, biz.country)]);
    if (doc.due && (doc.type === 'quotation' || doc.type === 'proforma')) r.push([X.validUntil, fmtDate(doc.due, lang, biz.country)]);
    if (nz(doc.po)) r.push([X.po, nz(doc.po)]);
    if (nz(doc.ref)) r.push([X.ref, nz(doc.ref)]);
    return r;
  };
  function factRows(x0, x1, top, o = {}){
    const rows = o.rows || facts(), lh = 12.6;
    rows.forEach(([k, v], i) => {
      const by = base(top + i * lh, lh, S), vs = fit(v, F, 1, S, (x1 - x0) * .66);
      if (o.tight){ const w = textW(v, F, 1, vs); text(k, x1 - Math.max(o.vw || 0, w) - 10, by, { f: F, size: S, color: o.soft || C.muted, align: 'right' }); }
      else text(k, x0, by, { f: F, size: S, color: o.soft || C.muted });
      text(v, x1, by, { f: F, b: 1, size: vs, color: o.color || C.ink, align: 'right' });
    });
    return top + rows.length * lh;
  }
  const tightFacts = (x1, top, w, o = {}) => { const rows = o.rows || facts(), vw = Math.max(...rows.map(r => textW(r[1], F, 1, S))); return factRows(x1 - w, x1, top, { ...o, rows, tight: 1, vw }); };
  function client(x, top, w, o = {}){
    const c = doc.client, cc = COUNTRIES[c.country] || COUNTRIES[biz.country];
    let yy = head(isInv || isRec || doc.type === 'credit' ? X.billTo : X.preparedFor, x, top, o);
    const put = (s, col, b) => { s = nz(s); if (s) yy = small(s, x, yy, w, { color: col || C.ink, b }); };
    put(c.name || '—'); put(c.contact);
    put(nz(c.address).split('\n').map(s => s.trim()).filter(Boolean).join(', '), C.muted);
    const e = nz(c.email), p = nz(c.phone);
    if (e && p && textW(e + '  ·  ' + p, F, 0, S) <= w) put(e + '  ·  ' + p, C.muted); else { put(e, C.muted); put(p, C.muted); }
    put(c.website, C.muted); if (nz(c.taxId)) put((kra || usesKraTax(doc, biz) ? 'KRA PIN' : cc?.id || 'Tax ID') + ' ' + nz(c.taxId), C.muted);
    return yy;
  }
  function seller(x, top, w){ let yy = head(X.from, x, top); for (const l of sellerList) yy = small(l, x, yy, w, { color: C.muted }); return yy; }
  function threeCol(top){
    const g = 18, w = (CW - g * 2) / 3, a = seller(L, top, w), b = client(L + w + g, top, w); head(X.details, L + (w + g) * 2, top);
    return Math.max(a, b, factRows(L + (w + g) * 2, R, top + 14));
  }
  const heading = (s, x, top, size, o = {}) => { const z = fit(s, HF, 1, size, o.w || CW, 9); text(s, x, base(top, z * 1.2, z), { f: HF, b: 1, size: z, color: o.color || C.ink, align: o.align }); return top + z * 1.2; };

  let TL = L, TR = R;   // table bounds on the current page
  const HEAD = {
    split(){
      const rw = 170, a = identity(L, TOP, CW - rw - 20, 'left', { lines: sellerLines });
      let b = heading(title, R, TOP, 17, { align: 'right', w: rw }) + 3; b = tightFacts(R, b, rw);
      return client(L, Math.max(a, b) + 16, CW * .6);
    },
    stripe(){
      rect(L, TOP, CW, 3, C.accent); const rw = 170, tp = TOP + 14, a = identity(L, tp, CW - rw - 20, 'left', { lines: sellerLines });
      let b = heading(title, R, tp, 17, { align: 'right', w: rw, color: C.accentText }) + 3; b = tightFacts(R, b, rw);
      return client(L, Math.max(a, b) + 16, CW * .6);
    },
    band(){
      const at = K.ops.length, tp = TOP + 13, a = identity(L + 16, tp, CW * .58, 'left', { color: C.onAccent, band: C.accent });
      const b = heading(title, R - 16, tp, 15, { align: 'right', w: CW * .34, color: C.onAccent }), h = Math.max(a, b) + 11 - TOP;
      K.ops.splice(at, 0, { t:'rect', x: L, y: TOP, w: CW, h, fill: C.accent }); return threeCol(TOP + h + 16);
    },
    center(){
      const cx = (L + R) / 2, a = identity(cx, TOP, CW * .8, 'center', { lines: sellerLines, size: 16 }) + 16;
      const l = client(L, a, CW * .5); let r = heading(title, R, a - 3, 14, { align: 'right', w: CW * .42 }) + 2;
      return Math.max(l, tightFacts(R, r, CW * .42));
    },
    title(){
      const a = heading(title, L, TOP - 4, HF === 'cond' ? 36 : 28, { w: CW * .55, color: C.accentText });
      const b = identity(R, TOP, CW * .42, 'right', { size: 12.5 }); return threeCol(Math.max(a, b) + 14);
    },
    form(){
      const mid = L + CW * .54, p = 10, h = C.ink, tp = TOP; const at = K.ops.length;
      const a = identity(L + p, tp + p, mid - L - p * 2, 'left', { lines: sellerLines, size: 13 }), z = heading(title, mid + p, tp + p - 2, 15, { w: R - mid - p * 2 }) + 3, b = factRows(mid + p, R - p, z);
      const y1 = Math.max(a, b) + p, c = client(L + p, y1 + p - 2, mid - L - p * 2); heading(mny(grand), mid + p, y1 + p - 2, 17, { w: R - mid - p * 2 }); small(dueWord, mid + p, y1 + p + 20, 150, { color: C.muted });
      const y2 = Math.max(c, y1 + 44) + p;
      const Ls = [[L,tp,R,tp],[L,y1,R,y1],[L,y2,R,y2],[L,tp,L,y2],[mid,tp,mid,y2],[R,tp,R,y2]].map(q => ({ t:'line', x1:q[0], y1:q[1], x2:q[2], y2:q[3], color: mix(h, '#ffffff', .45), w:.7 }));
      K.ops.splice(at, 0, { t:'rect', x: mid, y: tp, w: R - mid, h: y1 - tp, fill: C.zebra }, ...Ls); return y2 - 8;
    },
    amount(){
      const a0 = heading(mny(grand), L, TOP - 4, HF === 'cond' ? 34 : 27, { w: CW * .55, color: C.accentText });
      const lab = dueWord + (isInv && doc.due ? ', ' + fmtDate(doc.due, lang, biz.country) : ''), a = small(lab, L, a0 + 1, CW * .5, { size: 9.4, lh: 13 });
      const b = identity(R, TOP, CW * .42, 'right', { size: 12.5 }), b2 = heading(title, R, b + 1, 10, { align: 'right', w: CW * .4 }); return threeCol(Math.max(a, b2) + 14);
    },
    letter(){
      const a = identity(L, TOP, CW, 'left', { lines: sellerLines, size: 13 }) + 7; line(L, a, R, a, C.accent, 1.1);
      const b = client(L, a + 13, CW * .52), c = tightFacts(R, a + 14, CW * .42); return heading(title + ' ' + nz(doc.no), L, Math.max(b, c) + 12, 14) - 8;
    },
    block(){
      const w = 178, x = R - w, p = 13, at = K.ops.length, z = heading(title, x + p, TOP + p - 3, HF === 'cond' ? 21 : 16, { w: w - p * 2, color: C.onAccent }) + 3;
      const b = factRows(x + p, R - p, z, { color: C.onAccent, soft: mix(C.onAccent, C.accent, .18) }) + p - 2;
      K.ops.splice(at, 0, { t:'rect', x, y: TOP, w, h: b - TOP, fill: C.accent });
      const a = identity(L, TOP, CW - w - 22, 'left', { lines: sellerLines }); return Math.max(client(L, a + 12, CW - w - 22), b);
    },
    rail(tint){
      const w = 132, p = tint ? 11 : 0; if (tint) rect(L, TOP, w, BOTTOM - TOP, C.tint);
      let a = identity(L + p, TOP + p, w - p * 2, 'left', { size: 13 }) + 4; for (const l of sellerList) a = small(l, L + p, a, w - p * 2, { color: C.muted, size: 7.9 });
      a = client(L + p, a + 14, w - p * 2) + 14; head(X.details, L + p, a); a += 14;
      for (const [k, v] of facts()){ a = small(k, L + p, a, w - p * 2, { color: C.muted }); a = small(v, L + p, a - 1, w - p * 2, { b: 1 }) + 3; }
      if (!tint) line(L + w + 9, TOP, L + w + 9, Math.max(a, TOP + 200), C.hair, .7);
      TL = L + w + (tint ? 16 : 20); const z = heading(title, TL, TOP - 2, 22, { w: R - TL, color: C.accentText }); const q = small(mny(grand) + '  ' + dueWord.toLowerCase(), TL, z + 1, R - TL, { size: 9.6, lh: 14 }); HEAD.railEnd = a; return q - 6;
    },
    railtint(){ return HEAD.rail(true); }
  };

  function nextPage(){
    K.page(); TL = L; TR = R; text(nz(biz.name), L, base(TOP, 12, 9), { f: F, b: 1, size: 9, color: C.ink });
    text(title + ' ' + nz(doc.no) + ' (' + X.continued + ')', R, base(TOP, 12, 8.2), { f: F, size: 8.2, color: C.muted, align: 'right' }); y = TOP + 28; fresh = true;
  }
  let fresh = false;
  const room = h => { if (y + h > BOTTOM && !fresh) nextPage(); fresh = false; };

  // ---- page one ----
  K.page(); y = HEAD[T.head]() + 18;

  // ---- line items ----
  const st = T.table, PX = st === 'grid' || st === 'fill' || st === 'zebra' ? 7 : 0;
  const items = doc.items.filter(i => nz(i.d) || +i.r), rates = new Set(t.groups.map(g => g.key)), showTax = t.kra ? kra && (rates.size > 1 || biz.vatReg) : doc.taxMode !== 'none' && rates.size > 1;
  const cells = items.map(it => { const q = +it.q || 0, i = doc.items.indexOf(it); return { it, q: clean(q.toLocaleString(locOf(lang, cur), { maximumFractionDigits: 3 })), u: unitText(it.u, q, lang), r: fmtNum(+it.r || 0, cur, lang), t: t.kra && doc.etims?.cuInv ? kraKey(it.t) : rateOf(it.t).toLocaleString(LOCALE[lang]) + '%', a: fmtNum(t.lines[i], cur, lang) }; });
  const HS = Math.min(8.2, lv.fs), cw = (h, vals, b) => Math.max(textW(h, F, 1, HS), ...vals.map(v => textW(v, F, b, lv.fs)), 0);
  const hR = `${X.rate} (${sym})`, hA = `${X.amount} (${sym})`;
  const wA = cw(hA, cells.map(c => c.a), 1), wR = cw(hR, cells.map(c => c.r)), wT = showTax ? cw(X.tax, cells.map(c => c.t)) + 14 : 0, wQ = Math.min(80, cw(X.qty, cells.map(c => c.q + ' ' + c.u)));
  const cols = () => { const a = TR - PX, r = a - wA - 14, tx = r - wR - 14, q = tx - wT; return { a, r, tx, q, dW: q - wQ - 14 - TL - PX }; };
  function rowsOf(c, W){ const p = nz(c.it.d).split('\n'); return { m: wrap(p[0] || '—', F, 1, lv.fs, W), s: p.length > 1 ? wrap(p.slice(1).join('\n'), F, 0, lv.sub, W) : [] }; }
  const lhM = lv.fs * 1.32, lhS = lv.sub * 1.36;
  function thead(){
    const c = cols(), h = lv.pad * 1.1 + 13, col = st === 'fill' ? C.onAccent : C.ink, by = base(y, h, HS), o = { f: F, b: 1, size: HS, color: col };
    if (st === 'fill') rect(TL, y, TR - TL, h, C.accent); if (st === 'grid') rect(TL, y, TR - TL, h, C.tint);
    if (st === 'rules') line(TL, y, TR, y, C.ink, 1); if (st === 'heavy') line(TL, y, TR, y, C.ink, 2.4);
    text(X.description, TL + PX, by, o); text(X.qty, c.q, by, { ...o, align: 'right' }); text(hR, c.r, by, { ...o, align: 'right' }); if (showTax) text(X.tax, c.tx, by, { ...o, align: 'right' }); text(hA, c.a, by, { ...o, align: 'right' });
    gridTop = y; y += h; if (['hair','zebra','rules','heavy'].includes(st)) line(TL, y, TR, y, C.ink, .7); if (st === 'dots') line(TL, y, TR, y, C.ink, .8, [1, 2.2]);
  }
  let gridTop = 0; const gridEnd = () => {
    if (st === 'grid'){ const c = cols(), g = mix(C.ink, '#ffffff', .5); for (const x of [TL, c.q - wQ - 7, c.tx + 7 - (showTax ? 0 : 0), c.r + 7, TR].concat(showTax ? [c.q + 7] : [])) line(x, gridTop, x, y, g, .6); line(TL, gridTop, TR, gridTop, g, .6); line(TL, y, TR, y, g, .6); }
    if (st === 'rules') line(TL, y, TR, y, C.ink, 1); if (st === 'heavy') line(TL, y, TR, y, C.ink, 2.4); if (st === 'fill') line(TL, y, TR, y, C.accent, 1);
  };
  thead();
  cells.forEach((cell, i) => {
    let c = cols(), rw = rowsOf(cell, c.dW), h = lv.pad * 2 + rw.m.length * lhM + (rw.s.length ? 1.5 + rw.s.length * lhS : 0);
    if (y + h > BOTTOM){ split = true; gridEnd(); nextPage(); fresh = false; thead(); c = cols(); rw = rowsOf(cell, c.dW); h = lv.pad * 2 + rw.m.length * lhM + (rw.s.length ? 1.5 + rw.s.length * lhS : 0); }
    if (st === 'zebra' && i % 2) rect(TL, y, TR - TL, h, C.zebra);
    const yy = y + lv.pad, by = base(yy, lhM, lv.fs), o = { f: F, size: lv.fs, color: C.ink };
    para(rw.m, TL + PX, yy, { ...o, b: 1, lh: lhM }); if (rw.s.length) para(rw.s, TL + PX, yy + rw.m.length * lhM + 1.5, { f: F, size: lv.sub, lh: lhS, color: C.muted });
    const uw = cell.u ? textW(' ' + cell.u, F, 0, lv.fs) : 0; if (cell.u) text(cell.u, c.q, by, { ...o, color: C.muted, align: 'right' }); text(cell.q, c.q - uw, by, { ...o, align: 'right' });
    text(cell.r, c.r, by, { ...o, align: 'right' }); if (showTax) text(cell.t, c.tx, by, { ...o, align: 'right' }); text(cell.a, c.a, by, { ...o, b: 1, align: 'right' });
    y += h; const last = i === cells.length - 1;
    if (['hair','fill','rules'].includes(st) && !(last && st !== 'hair')) line(TL, y, TR, y, C.hair, .5); if (st === 'grid' && !last) line(TL, y, TR, y, mix(C.ink, '#ffffff', .5), .5); if (st === 'dots') line(TL, y, TR, y, C.muted, .7, [1, 2.2]);
  });
  if (!cells.length){ text('Add a line to see it here', (TL + TR) / 2, y + 22, { f: F, size: 9, color: C.muted, align: 'center' }); y += 36; }
  gridEnd();

  // ---- totals, with payment details beside them ----
  const taxName = doc.taxLabel || COUNTRIES[biz.country]?.tax || 'Tax', rs = [], pct = n => (+n).toLocaleString(locOf(lang, doc.currency), { maximumFractionDigits: 2 }) + '%';
  const many = !t.kra && doc.taxMode !== 'none' && t.groups.length > 1 && t.tax, taxed = t.groups.filter(g => g.rate || many || kra && doc.etims?.cuInv), extra = t.disc || taxed.length || t.wht || t.paid;
  if (extra) rs.push([X.subtotal, mny(t.sub)]);
  if (t.disc) rs.push([X.discount + (doc.disc.type === 'percent' ? ' ' + pct(doc.disc.value) : ''), mny(-t.disc)]);
  for (const g of taxed){
    const name = t.kra ? KRA_TAX[g.key].name : taxName + ' ' + pct(g.rate) + (many ? ' × ' + mny(g.taxable) : '');
    if (!t.kra && doc.splitTax && biz.country === 'IN'){ rs.push(['CGST ' + pct(g.rate / 2), mny(g.tax / 2)], ['SGST ' + pct(g.rate / 2), mny(g.tax / 2)]); continue; }
    rs.push([t.inc && g.rate ? X.incl.replace('{tax}', name) : name, mny(g.tax)]);
  }
  if (isInv && (t.wht || t.paid)) rs.push([X.total, mny(t.total)]);
  if (isInv && t.wht) rs.push([X.withholding + ' ' + pct(doc.wht), mny(-t.wht)]); if (isInv && t.paid) rs.push([X.paid, mny(-t.paid)]);
  const wide = TR - TL > 380, tw = Math.min(wide ? 208 : TR - TL, TR - TL), GH = 25, totH = rs.length * 15 + 5 + GH;
  const pays = isInv || doc.type === 'proforma' ? (biz.pay || []).filter(p => !doc.payIds || doc.payIds.includes(p.id)) : [];
  const payRows = pays.map(p => ({ h: PAY_KINDS[p.kind]?.[0] || 'Payment', r: (PAY_KINDS[p.kind]?.[1] || []).map((f, i) => [f, nz(p.v[i])]).filter(r => r[1]) })).filter(p => p.r.length);
  function payBlock(x, top, w, draw){
    if (!payRows.length) return top; let yy = top; if (draw) head(X.payTo, x, yy); yy += 15;
    for (const p of payRows){ if (draw) text(p.h, x, base(yy, LH, S), { f: F, size: S, color: C.ink }); yy += LH; for (const [k, v] of p.r){ const kw = textW(k + '  ', F, 0, S), ls = wrap(v, F, 1, S, w - kw); if (draw){ text(k, x, base(yy, LH, S), { f: F, size: S, color: C.muted }); para(ls, x + kw, yy, { f: F, b: 1, size: S, lh: LH, color: C.ink }); } yy += ls.length * LH; } yy += 4; }
    return yy;
  }
  const payW = wide ? TR - TL - tw - 26 : TR - TL, payH = payBlock(0, 0, payW);
  if (y + 13 + totH > BOTTOM) nextPage(); else y += 13; fresh = false;
  const T0 = y, onW = TR - TL > 380 ? 208 : TR - TL, TX = TR - onW, ins = T.tot === 'fill' || T.tot === 'tint' ? 9 : 0;
  for (const [k, v] of rs){ text(k, TX + ins, base(y, 15, 8.8), { f: F, size: 8.8, color: C.muted }); text(v, TR - ins, base(y, 15, 8.8), { f: F, size: 8.8, color: C.ink, align: 'right' }); y += 15; }
  y += 5; const gs = fit(mny(grand), HF, 1, 13.5, onW * .62), gc = T.tot === 'fill' ? C.onAccent : C.ink;
  if (T.tot === 'fill') rect(TX, y, onW, GH, C.accent); if (T.tot === 'tint') rect(TX, y, onW, GH, C.tint); if (T.tot === 'line') line(TX, y, TR, y, C.ink, .9);
  text(dueWord, TX + ins, base(y, GH, 9.8), { f: F, b: 1, size: 9.8, color: gc }); text(mny(grand), TR - ins, base(y, GH, gs), { f: HF, b: 1, size: gs, color: gc, align: 'right' }); y += GH;
  if (payRows.length){
    if (wide && TR - TL > 380 && T0 + payH <= BOTTOM) y = Math.max(y, payBlock(TL, T0, payW, true)); else { y += 16; room(payH); y = payBlock(TL, y, Math.min(TR - TL, 300), true); }
  }

  // ---- terms ----
  const terms = nz(doc.notes);
  if (terms){
    let ls = wrap(terms, F, 0, S, TR - TL); const h = 15 + ls.length * LH;
    if (y + 15 + h <= BOTTOM) y += 15; else if (h <= BOTTOM - TOP - 28 || y + 60 > BOTTOM){ nextPage(); ls = wrap(terms, F, 0, S, TR - TL); } else y += 15;
    fresh = false; y = head(X.terms, TL, y) + 1; // wrap paragraph by paragraph so text carried to the next page uses that page's full width
    let queue = terms.split('\n'); while (queue.length){ const w = wrap(queue.shift(), F, 0, S, TR - TL); while (w.length){ if (y + LH > BOTTOM){ const wasW = TR - TL; nextPage(); fresh = false; if (TR - TL !== wasW){ queue.unshift(w.join(' ')); break; } } text(w[0], TL, base(y, LH, S), { f: F, size: S, color: C.ink }); w.shift(); y += LH; } }
  }
  // ---- statements the seller's country asks for ----
  const legal = [], home = COUNTRIES[biz.country]?.cur;
  if (isInv || doc.type === 'credit'){
    if (nz(doc.taxNote) && !t.tax) legal.push(nz(doc.taxNote));
    if (+doc.fx > 0 && home && home !== cur && t.tax) legal.push(`${taxName}: ${money(roundCur(t.tax * doc.fx, home), home, lang)} · ${X.total}: ${money(roundCur(t.total * doc.fx, home), home, lang)} (1 ${cur} = ${(+doc.fx).toLocaleString(LOCALE[lang], { maximumFractionDigits: 6 })} ${home})`);
    if (biz.country === 'IN' && nz(doc.pos)) legal.push('Place of supply: ' + nz(doc.pos)); if (biz.country === 'IN' && biz.vatReg) legal.push('Tax payable under reverse charge: ' + (isReverse(doc.taxNote) ? 'Yes' : 'No'));
  }
  if (legal.length){ const ls = legal.flatMap(l => wrap(l, F, 0, S, TR - TL)); y += 10; room(ls.length * LH); for (const l of ls){ text(l, TL, base(y, LH, S), { f: F, size: S, color: C.ink }); y += LH; } }
  // ---- signature ----
  const sig = doc.sign !== false && imgInfo(biz.signature);
  if (sig){ let h = 36, w = sig.w * h / sig.h; if (w > 150){ w = 150; h = sig.h * w / sig.w; } y += 14; room(h + 28); image(biz.signature, TL, y, w, h); y += h + 3; y = small(nz(biz.contact) || nz(biz.name), TL, y, 200, { b: 1 }); y = small(X.authorized, TL, y, 200, { color: C.muted }); }

  // ---- KRA eTIMS ----
  if (kra && !isRec){
    const E = doc.etims || {}, rows = [['CU serial number', E.cuSerial], ['CU invoice number', E.cuInv], ['Date and time', E.cuDate], ['Internal data', E.internal], ['Receipt signature', E.sig]].map(r => [r[0], nz(r[1])]).filter(r => r[1]);
    if (nz(E.cuInv)){
      const qr = nz(E.qr) && qrMatrix(nz(E.qr)), qs = 68, h = Math.max(qr ? qs + 4 : 0, 15 + rows.length * LH) + 4; y += 15; room(h);
      let x = TL; if (qr){ const n = qr.length, u = qs / n; K.ops.push({ t:'qr', x, y, u, m: qr }); x += qs + 13; }
      let yy = head('KRA eTIMS', x, y) + 1; const kw = Math.max(...rows.map(r => textW(r[0], F, 0, S))) + 12; for (const [k, v] of rows){ text(k, x, base(yy, LH, S), { f: F, size: S, color: C.muted }); yy = para(wrap(v, F, 0, S, TR - x - kw), x + kw, yy, { f: F, size: S, lh: LH, color: C.ink }); } y = Math.max(y + (qr ? qs : 0), yy);
    }
  }

  if (K.pages.length > 1 && !opt.multi) return compose(doc, biz, lv, { ...opt, multi: 1 });
  if (opt.multi) K.pages.forEach((p, i) => { K.ops = p.ops; text(nz(biz.name) + '  ·  ' + title + ' ' + nz(doc.no), L, K.H - M - 3, { f: F, size: 7.4, color: C.muted }); text(X.page.replace('{n}', i + 1).replace('{t}', K.pages.length), R, K.H - M - 3, { f: F, size: 7.4, color: C.muted, align: 'right' }); });
  return { W: K.W, H: K.H, pages: K.pages, warnings, split, lang, title: title + ' ' + nz(doc.no) };
}

// ============================================================
// PREVIEW (SVG)
// ============================================================
const n2 = n => String(Math.round(n * 100) / 100);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
function pageSVG(m, pg){
  const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n2(m.W)} ${n2(m.H)}" class="sheet"><rect width="100%" height="100%" fill="#fff"/>`];
  for (const p of pg.ops){
    if (p.t === 'rect') o.push(`<rect x="${n2(p.x)}" y="${n2(p.y)}" width="${n2(p.w)}" height="${n2(p.h)}" fill="${p.fill}"/>`);
    else if (p.t === 'line') o.push(`<path d="M${n2(p.x1)} ${n2(p.y1)}L${n2(p.x2)} ${n2(p.y2)}" stroke="${p.color}" stroke-width="${p.w}"${p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : ''}/>`);
    else if (p.t === 'img') o.push(`<image href="${esc(p.src)}" x="${n2(p.x)}" y="${n2(p.y)}" width="${n2(p.w)}" height="${n2(p.h)}" preserveAspectRatio="none"/>`);
    else if (p.t === 'qr') o.push(`<path fill="#000" d="${qrRects(p).map(r => `M${n2(r[0])} ${n2(r[1])}h${n2(r[2])}v${n2(r[3])}h-${n2(r[2])}z`).join('')}"/>`);
    else { const [f, w] = p.k.split('-'); o.push(`<text x="${n2(p.x)}" y="${n2(p.y)}" font-family="IY${f}" font-weight="${w === 'b' ? 600 : 400}" font-size="${p.size}" fill="${p.color}" xml:space="preserve">${esc(p.s)}</text>`); }
  }
  return o.join('') + '</svg>';
}
function qrRects(p){ const r = []; p.m.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x]){ let e = x; while (row[e + 1]) e++; r.push([p.x + x * p.u, p.y + y * p.u, (e - x + 1) * p.u, p.u]); x = e; } }); return r; }

// ============================================================
// PDF WRITER
// ============================================================
const latin1 = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
async function deflate(bytes){
  if (typeof CompressionStream === 'undefined') return null;
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}
function subsetFont(F, chars){
  const map = new Map([[0, 0]]), order = [0], add = g => { if (!map.has(g)){ map.set(g, order.length); order.push(g); } return map.get(g); };
  const uni = new Map(); for (const c of chars){ const n = add(F.cmap.get(c)); if (!uni.has(n)) uni.set(n, c); }
  const glyphs = [];
  for (let i = 0; i < order.length; i++){
    const g = F.glyph(order[i]).slice();
    if (g.length > 10){ const d = new DataView(g.buffer); if (d.getInt16(0) < 0){ let o = 10, fl; do { fl = d.getUint16(o); d.setUint16(o + 2, add(d.getUint16(o + 2))); o += 4 + (fl & 1 ? 4 : 2) + (fl & 8 ? 2 : fl & 64 ? 4 : fl & 128 ? 8 : 0); } while (fl & 32); } }
    glyphs.push(g);
  }
  const n = order.length, loca = new DataView(new ArrayBuffer((n + 1) * 4)); let off = 0; const pads = glyphs.map((g, i) => { loca.setUint32(i * 4, off); off += g.length + 3 & ~3; return [g, off]; }); loca.setUint32(n * 4, off);
  const glyf = new Uint8Array(off); let q = 0; pads.forEach(([g, e]) => { glyf.set(g, q); q = e; });
  const T = k => F.bytes.slice(F.tab[k][0], F.tab[k][0] + F.tab[k][1]), head = T('head'), hhea = T('hhea'), maxp = T('maxp'), hmtx = new DataView(new ArrayBuffer(n * 4));
  new DataView(head.buffer).setInt16(50, 1); new DataView(hhea.buffer).setUint16(34, n); new DataView(maxp.buffer).setUint16(4, n);
  const nh = F.dv.getUint16(F.tab.hhea[0] + 34); order.forEach((g, i) => { hmtx.setUint16(i * 4, F.adv[g]); hmtx.setInt16(i * 4 + 2, g < nh ? F.dv.getInt16(F.tab.hmtx[0] + g * 4 + 2) : F.dv.getInt16(F.tab.hmtx[0] + nh * 4 + (g - nh) * 2)); });
  const tabs = [['glyf', glyf], ['head', head], ['hhea', hhea], ['hmtx', new Uint8Array(hmtx.buffer)], ['loca', new Uint8Array(loca.buffer)], ['maxp', maxp]];
  let size = 12 + tabs.length * 16; const pos = tabs.map(t => { const p = size; size += t[1].length + 3 & ~3; return p; }), out = new Uint8Array(size), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x10000); dv.setUint16(4, tabs.length); dv.setUint16(6, 64); dv.setUint16(8, 2); dv.setUint16(10, 32);
  tabs.forEach(([k, d], i) => { const o = 12 + i * 16; out.set(latin1(k), o); out.set(d, pos[i]); let s = 0; for (let j = 0; j < d.length; j += 4) s = s + dv.getUint32(pos[i] + j) >>> 0; dv.setUint32(o + 4, s); dv.setUint32(o + 8, pos[i]); dv.setUint32(o + 12, d.length); });
  return { data: out, map: c => map.get(F.cmap.get(c)), widths: order.map(g => F.adv[g]), uni };
}
// Scale to 220 dpi at the printed size, then keep whichever encoding is smaller.
async function packImage(op){
  await imagesReady([op.src]); const info = IMG[op.src]; if (!info?.im) return null;
  const k = Math.min(1, op.w / 72 * 220 / info.w), w = Math.max(1, Math.round(info.w * k)), h = Math.max(1, Math.round(info.h * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(info.im, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, rgb = new Uint8Array((w * 3 + 1) * h), al = new Uint8Array((w + 1) * h); let clear = false;
  for (let y = 0; y < h; y++){
    const r = y * (w * 3 + 1), a = y * (w + 1); rgb[r] = al[a] = 2;
    for (let i = 0; i < w; i++) for (let j = 0; j < 4; j++){ const p = (y * w + i) * 4, v = j < 3 && !px[p + 3] ? 255 : px[p + j], up = y ? (j < 3 && !px[p - w * 4 + 3] ? 255 : px[p - w * 4 + j]) : 0; if (j < 3) rgb[r + 1 + i * 3 + j] = v - up; else { al[a + 1 + i] = v - up; if (v < 255) clear = true; } }
  }
  const flat = await deflate(rgb), mask = clear ? await deflate(al) : null;
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); const jpg = b64bytes(c.toDataURL('image/jpeg', .82).split(',')[1]);
  return { w, h, mask, jpg: !flat || jpg.length < flat.length * .8 && !(clear && flat.length < 30000), data: null, flat, j: jpg };
}
async function buildPdf(m, info = {}){
  const parts = [], offs = []; let len = 0; const put = d => { const b = typeof d === 'string' ? latin1(d) : d; parts.push(b); len += b.length; };
  const obj = (n, d) => { offs[n] = len; put(n + ' 0 obj\n'); [].concat(d).forEach(put); put('\nendobj\n'); };
  const stream = async (n, dict, bytes) => { const z = await deflate(bytes), use = z && z.length < bytes.length; obj(n, [`<<${dict}${use ? '/Filter/FlateDecode' : ''}/Length ${use ? z.length : bytes.length}>>stream\n`, use ? z : bytes, '\nendstream']); };
  put('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n'); let n = 3;
  const used = {}; m.pages.forEach(p => p.ops.forEach(o => { if (o.t === 'text'){ const s = used[o.k] ??= new Set(); for (const c of o.s) s.add(c.codePointAt(0)); } }));
  const fonts = {}, res = []; let fi = 0; const hex = v => v.toString(16).padStart(4, '0');
  for (const k in used){
    const F = FONT[k], sub = subsetFont(F, [...used[k]].sort((a, b) => a - b)), name = 'INVOYU+' + k.replace('-', ''), id = { t0: n++, cid: n++, desc: n++, file: n++, uni: n++ };
    fonts[k] = { r: 'F' + ++fi, map: sub.map }; res.push(`/F${fi} ${id.t0} 0 R`);
    obj(id.t0, `<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${id.cid} 0 R]/ToUnicode ${id.uni} 0 R>>`);
    obj(id.cid, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${id.desc} 0 R/CIDToGIDMap/Identity/W[0[${sub.widths.join(' ')}]]>>`);
    obj(id.desc, `<</Type/FontDescriptor/FontName/${name}/Flags 4/FontBBox[${F.bbox.join(' ')}]/ItalicAngle 0/Ascent ${F.asc}/Descent ${F.desc}/CapHeight 700/StemV 80/FontFile2 ${id.file} 0 R>>`);
    await stream(id.file, `/Length1 ${sub.data.length}`, sub.data);
    const rows = [...sub.uni].map(([g, c]) => `<${hex(g)}><${[...String.fromCodePoint(c)].join('').split('').map(x => hex(x.charCodeAt(0))).join('')}>`), ch = []; for (let i = 0; i < rows.length; i += 100) ch.push(rows.slice(i, i + 100));
    await stream(id.uni, '', latin1(`/CIDInit/ProcSet findresource begin 12 dict begin begincmap/CMapName/U def/CMapType 2 def 1 begincodespacerange<0000><ffff>endcodespacerange ${ch.map(c => `${c.length} beginbfchar\n${c.join('\n')}\nendbfchar`).join('\n')} endcmap end end`));
  }
  const imgs = {}, xo = []; let ii = 0;
  for (const o of m.pages.flatMap(p => p.ops)) if (o.t === 'img' && !(o.src in imgs)){
    const im = await packImage(o).catch(() => null); if (!im){ imgs[o.src] = null; continue; }
    let ms = ''; if (im.mask){ const id = n++; ms = `/SMask ${id} 0 R`; obj(id, [`<</Type/XObject/Subtype/Image/Width ${im.w}/Height ${im.h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Columns ${im.w}>>/Length ${im.mask.length}>>stream\n`, im.mask, '\nendstream']); }
    const id = n++, d = im.jpg ? im.j : im.flat; imgs[o.src] = 'I' + ++ii; xo.push(`/I${ii} ${id} 0 R`);
    obj(id, [`<</Type/XObject/Subtype/Image/Width ${im.w}/Height ${im.h}/ColorSpace/DeviceRGB/BitsPerComponent 8${ms}${im.jpg ? '/Filter/DCTDecode' : `/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/Columns ${im.w}>>`}/Length ${d.length}>>stream\n`, d, '\nendstream']);
  }
  const H = m.H, col = (h, op) => hexRgb(h).map(v => +(v / 255).toFixed(3)).join(' ') + ' ' + op, kids = [];
  for (const pg of m.pages){
    const c = []; let fill = '', font = ''; const setFill = h => { if (h !== fill){ c.push(col(h, 'rg')); fill = h; } };
    for (const o of pg.ops){
      if (o.t === 'rect'){ setFill(o.fill); c.push(`${n2(o.x)} ${n2(H - o.y - o.h)} ${n2(o.w)} ${n2(o.h)} re f`); }
      else if (o.t === 'line') c.push(`${o.dash ? `[${o.dash.join(' ')}] 0 d ` : ''}${col(o.color, 'RG')} ${o.w} w ${n2(o.x1)} ${n2(H - o.y1)} m ${n2(o.x2)} ${n2(H - o.y2)} l S${o.dash ? ' [] 0 d' : ''}`);
      else if (o.t === 'qr'){ setFill('#000000'); c.push(qrRects(o).map(r => `${r[0].toFixed(3)} ${(H - r[1] - r[3]).toFixed(3)} ${r[2].toFixed(3)} ${r[3].toFixed(3)} re`).join(' ') + ' f'); }
      else if (o.t === 'img'){ if (imgs[o.src]) c.push(`q ${n2(o.w)} 0 0 ${n2(o.h)} ${n2(o.x)} ${n2(H - o.y - o.h)} cm /${imgs[o.src]} Do Q`); }
      else { setFill(o.color); const f = fonts[o.k], fs = `/${f.r} ${o.size} Tf`; let h = ''; for (const ch of o.s) h += hex(f.map(ch.codePointAt(0))); c.push(`BT ${fs === font ? '' : fs + ' '}${n2(o.x)} ${n2(H - o.y)} Td <${h}> Tj ET`); font = fs; }
    }
    const id = n++, ci = n++; kids.push(id + ' 0 R');
    obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n2(m.W)} ${n2(m.H)}]/Resources<</Font<<${res.join('')}>>${xo.length ? `/XObject<<${xo.join('')}>>` : ''}>>/Contents ${ci} 0 R>>`); await stream(ci, '', latin1(c.join('\n')));
  }
  const u16 = s => { let h = 'feff'; for (let i = 0; i < s.length; i++) h += hex(s.charCodeAt(i)); return `<${h}>`; }, z = v => String(v).padStart(2, '0'), d = new Date(), inf = n++;
  obj(1, `<</Type/Catalog/Pages 2 0 R/Lang(${m.lang || 'en'})/ViewerPreferences<</DisplayDocTitle true>>>>`); obj(2, `<</Type/Pages/Count ${kids.length}/Kids[${kids.join(' ')}]>>`);
  obj(inf, `<</Title${u16(m.title)}/Author${u16(info.author || '')}/Producer(InvoYou)/CreationDate(D:${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())})>>`);
  const xr = len; put(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) put(String(offs[i]).padStart(10, '0') + ' 00000 n \n'); put(`trailer\n<</Size ${n}/Root 1 0 R/Info ${inf} 0 R>>\nstartxref\n${xr}\n%%EOF\n`);
  const out = new Uint8Array(len); let p = 0; for (const b of parts){ out.set(b, p); p += b.length; } return out;
}
