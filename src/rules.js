// ============================================================
// INVOICE RULES BY COUNTRY. Last checked 26 December 2026.
// "Checked" countries have rules taken from the sources in README. All others get basic checks only.
// ============================================================
const inList = s => { const x = new Set(s.split(' ')); return c => x.has(c); };
const inEU = inList('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE');
const rulesChecked = c => inEU(c) || 'GB AU NZ SG AE BH OM TH IN ZA CA JP CH NO KE'.split(' ').includes(c);
// must be headed "Tax invoice" when tax is charged
const taxInvoiceTitle = inList('AU SG AE BH OM TH IN ZA');
// tax also has to be shown in the country's own currency
const taxInLocal = c => inEU(c) || 'GB AE BH OM SG TH NO'.split(' ').includes(c);
// date of supply: always asked for, or only when it differs from the invoice date
const supplyAlways = inList('DE FR GB NO JP');
const supplyMaybe = c => inEU(c) || 'GB AE BH CH JP NO'.split(' ').includes(c);
const buyerAddress = c => inEU(c) || 'GB AE BH OM SG TH IN ZA CH NO'.split(' ').includes(c);
const reasonNeeded = c => inEU(c) || 'GB AE BH NO'.split(' ').includes(c);
const ID_FORMAT = {
  AU: /^\d{11}$/, IN: /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/, JP: /^T\d{13}$/, AE: /^1\d{14}$/, ZA: /^4\d{9}$/, TH: /^\d{13}$/, NO: /^\d{9}(MVA)?$/, NZ: /^\d{8,9}$/, CA: /^\d{9}RT\d{4}$/,
  CH: /^CHE\d{9}(MWST|TVA|IVA)?$/, GB: /^(GB)?(\d{9}|\d{12})$/, IT: /^(IT)?\d{11}$/, PL: /^(PL)?\d{10}$/, PT: /^(PT)?\d{9}$/, BE: /^(BE)?[01]\d{9}$/, AT: /^ATU\d{8}$/, NL: /^NL\d{9}B\d{2}$/, FR: /^FR[0-9A-Z]{2}\d{9}$/, LU: /^LU\d{8}$/, SE: /^SE\d{12}$/, DK: /^(DK)?\d{8}$/, FI: /^(FI)?\d{8}$/
};
const idNorm = s => (s || '').toUpperCase().replace(/[\s.\-\/·]/g, '');
// Wording for invoices without tax. The seller chooses one and can edit it.
const SMALL_NOTE = {
  DE:'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.', FR:'TVA non applicable, art. 293 B du code général des impôts.', AT:'Umsatzsteuerfrei aufgrund der Kleinunternehmerregelung (§ 6 Abs. 1 Z 27 UStG).',
  IT:"Operazione effettuata ai sensi dell'articolo 1, commi da 54 a 89, della Legge n. 190/2014, regime forfettario.", NL:'Vrijgesteld van btw op grond van de kleineondernemersregeling (KOR).', PT:'IVA - regime de isenção (artigo 53.º do CIVA).',
  BE:'Special exemption scheme for small enterprises.'
};
const REVERSE_NOTE = { en:'Reverse charge', fr:'Autoliquidation', de:'Steuerschuldnerschaft des Leistungsempfängers', es:'Inversión del sujeto pasivo', it:'Inversione contabile', nl:'Btw verlegd', pt:'IVA - autoliquidação' };
const isReverse = s => /reverse.?charge|auto.?liquida|steuerschuldnerschaft|inversi[oó]n|btw verlegd/i.test(s || '');
function noTaxNotes(biz, lang){
  const c = COUNTRIES[biz.country], T = c?.tax || 'tax', r = [];
  if (!biz.vatReg && (SMALL_NOTE[biz.country] || inEU(biz.country))) r.push(['Small business, not charging ' + T, SMALL_NOTE[biz.country] || 'Exempt from VAT under the small enterprise scheme (Article 284, Directive 2006/112/EC).']);
  r.push(['Client accounts for the tax (reverse charge)', REVERSE_NOTE[lang] || REVERSE_NOTE.en]);
  r.push(['Client is in another country', biz.country === 'IN' ? 'SUPPLY MEANT FOR EXPORT UNDER BOND OR LETTER OF UNDERTAKING WITHOUT PAYMENT OF INTEGRATED TAX' : `Supplied to a client outside ${c?.name || 'the country'}. No ${T} charged.`]);
  r.push(['This service is exempt', `Exempt from ${T}.`]); return r;
}
const FR_TERMS = "Escompte pour paiement anticipé : néant. Pénalités de retard : trois fois le taux d'intérêt légal. Indemnité forfaitaire pour frais de recouvrement : 40 €.";

// Government systems. all: every invoice; b2b: invoices to businesses; some: depends on size or VAT status; soon: date set
const PLATFORM = Object.fromEntries(`
AL|all|the tax authority's fiscalisation system
AO|some|software approved by AGT
AR|all|ARCA
AM|all|the tax service's e-invoicing system
AZ|all|the tax authority's e-invoice portal
BE|b2b|Peppol
BI|some|the EBMS billing system
BJ|all|e-MECeF
BO|some|the SIN online billing system
BR|all|NFS-e, the national service invoice
BY|some|the state VAT e-invoice portal
CD|some|a DGI fiscal device
CG|some|SFEC
CI|all|FNE
CL|all|SII
CN|all|the official fapiao system
CO|all|DIAN
CR|all|Hacienda
CV|some|e-Fatura
DE|soon|e-invoices between businesses, in stages in 2027 and 2028. You must already be able to receive them
DO|all|e-CF
EC|all|SRI
EG|all|the ETA e-invoicing system
ES|soon|certified invoicing software, and later e-invoices between businesses, in stages from 2027
ET|some|the Ministry of Revenues e-invoicing system
FR|soon|e-invoices through an approved platform from September 2027 for small businesses. Larger ones started in September 2026
GA|some|E-Fact
GH|some|the GRA E-VAT system
GR|all|myDATA or a licensed e-invoice provider
GT|all|FEL
HN|all|SAR, which authorises the number range (CAI)
HR|b2b|eRačun
HU|all|NAV Online Számla, where invoice data is reported
ID|some|Coretax e-Faktur
IL|some|the tax authority, for an allocation number on larger VAT invoices
IN|some|the GST invoice portal (IRP), above ₹5 crore turnover
IT|all|SdI
JO|all|JoFotara
KR|some|the NTS e-tax invoice system
KZ|all|the ESF e-invoice system
LR|some|a fiscal device
LS|some|Lekuka
LV|soon|e-invoices between businesses from January 2028
ME|all|the tax authority's fiscalisation system
MG|some|the DGI e-invoicing system
ML|some|the DGI standard invoice
MN|all|e-Barimt
MU|some|the MRA fiscalisation platform
MW|some|the MRA e-invoicing system
MX|all|SAT, as a CFDI
MY|some|MyInvois
MZ|some|a fiscal device or approved software
NE|some|SECeF
NG|some|the NRS e-invoicing platform
NI|all|billing software or printed invoices authorised by DGI
NO|soon|e-invoices between businesses from January 2027
NP|some|billing software linked to the tax office
OM|soon|the Fawtara system, starting with larger businesses
PA|some|SFEP or an authorised provider
PE|all|SUNAT
PH|some|the BIR e-invoicing system. Other invoices must be registered with the BIR
PK|some|FBR digital invoicing
PL|b2b|KSeF. The smallest businesses start in January 2027
PT|some|certified billing software
PY|some|SIFEN
RO|all|RO e-Factura
RS|b2b|SEF
RW|all|EBM
SA|all|ZATCA e-invoicing
SG|some|InvoiceNow, for newer voluntary GST registrations
SI|soon|e-invoices between businesses from January 2028
SK|soon|e-invoices between businesses from January 2027
SL|some|an NRA fiscal device
SV|some|the DTE system
SZ|some|the ERS fiscal system
TD|some|the DGI standard e-invoice
TN|some|the national e-invoicing system
TR|some|e-Fatura or e-Arşiv
TW|some|the government uniform invoice (eGUI)
TZ|some|a TRA fiscal device or virtual device
AE|soon|e-invoices through an accredited provider, in stages from January 2027
UA|some|the state register of VAT invoices
UG|some|EFRIS
UY|all|the CFE system
UZ|all|the tax committee's e-invoice system
VE|some|invoice forms or systems authorised by SENIAT
VN|all|the tax authority's e-invoice system
ZM|some|Smart Invoice`.trim().split('\n').map(l => { const [c, k, s] = l.split('|'); return [c, { k, s }]; }));
function platformText(cc){
  const p = PLATFORM[cc], n = COUNTRIES[cc]?.name; if (!p) return '';
  if (p.k === 'all') return `Invoices in ${n} have to go through ${p.s}. InvoYou cannot do that for you, so treat this PDF as a copy for your client, not the official invoice.`;
  if (p.k === 'b2b') return `Invoices between businesses in ${n} have to go through ${p.s}. InvoYou cannot send them there.`;
  if (p.k === 'some') return `Some businesses in ${n} have to use ${p.s}. Check whether that includes you. InvoYou does not connect to it.`;
  return `${n} is bringing in ${p.s}. InvoYou does not make these yet.`;
}

// What is missing: [text, field or action]. Only facts the app can see.
function ruleIssues(d, p){
  const c = p.country, C = COUNTRIES[c], T = C.tax, t = calc(d, p), taxed = t.tax > 0, has = s => !!(s || '').trim(), out = [], add = (s, f) => out.push([s, f]);
  if (!has(p.address)) add('Your address is missing', 'biz'); if (!has(d.no)) add('The invoice number is missing', 'no'); if (!d.date) add('The invoice date is missing', 'date');
  if (!has(d.client.name)) add('The client’s name is missing', 'client.name'); else if (buyerAddress(c) && !has(d.client.address)) add('The client’s address is missing', 'client.address');
  if (d.items.some(i => +i.r && !has(i.d))) add('A line has no description', ''); if (taxed && !has(p.taxId)) add(`Your ${C.id} is missing`, 'biz');
  if (taxed && !p.vatReg && c !== 'US') add(`This invoice charges ${T}, but your details say you do not charge it`, 'biz');
  if (has(p.taxId) && p.vatReg && ID_FORMAT[c] && !ID_FORMAT[c].test(idNorm(p.taxId)) && !(c === 'DE')) add(`Your ${C.id} is not in the usual format`, 'biz');
  if (!taxed && t.total > 0 && !has(d.taxNote) && (p.vatReg ? reasonNeeded(c) : inEU(c))) add(`Say why no ${T} is charged`, 'taxNote');
  if (isReverse(d.taxNote) && !has(d.client.taxId)) add('The client’s tax number is needed for reverse charge', 'client.taxId');
  if (inEU(c) && inEU(d.client.country) && d.client.country !== c && has(d.client.taxId) && taxed) add('For services to a business in another EU country, the client usually accounts for the VAT', '!reverse');
  if (taxed && d.currency !== C.cur && taxInLocal(c) && !(+d.fx > 0)) add(`Add the exchange rate so the ${T} also shows in ${C.cur}`, 'fx');
  if (supplyAlways(c) && !d.supply) add('Add the date the work was done', 'supply');
  if (c === 'FR' && !/40\s*(€|eur)/i.test(d.notes)) add('Late payment terms are missing', '!frterms'); if (c === 'FR' && !/\d{9}/.test(idNorm(p.regNo) + ' ' + idNorm(p.taxId))) add('Your SIREN number is missing. Add it as the registration number', 'biz');
  if (c === 'NO' && !d.due) add('The due date is missing', 'due'); if (c === 'CA' && t.total >= 500 && !d.due && !has(d.notes)) add('Payment terms are missing', 'notes');
  if (c === 'IN' && p.vatReg){
    if (d.items.some(i => +i.r && !/\b99\d{2,4}\b/.test(i.d))) add('Add the SAC code to each service, for example SAC 998381', ''); if (!has(d.pos)) add('Add the place of supply', 'pos');
    if ((d.no || '').length > 16) add('The invoice number is longer than 16 characters', 'no'); if (!p.signature) add('Your signature is missing', 'biz');
  }
  return out;
}
