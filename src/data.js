// ============================================================
// REFERENCE DATA: countries, labels, services, terms, templates
// ============================================================

// code | name | currency | tax name | standard rate, then other common rates | tax ID label | paper | invoice platform to check
const COUNTRY_ROWS = `
AL|Albania|ALL|VAT|20|NIPT||
AE|United Arab Emirates|AED|VAT|5|TRN||
AO|Angola|AOA|IVA|14,7,5|NIF||
AR|Argentina|ARS|IVA|21,10.5,27|CUIT||ARCA electronic invoicing
AM|Armenia|AMD|VAT|20|TIN||
AT|Austria|EUR|USt|20,13,10|UID||
AU|Australia|AUD|GST|10|ABN||
AZ|Azerbaijan|AZN|VAT|18|TIN||
BA|Bosnia and Herzegovina|BAM|PDV|17|PDV ID||
BB|Barbados|BBD|VAT|17.5|TIN|L|
BD|Bangladesh|BDT|VAT|15,10,7.5,5|BIN||
BE|Belgium|EUR|VAT|21,12,6|VAT no.||Peppol for business customers
BG|Bulgaria|EUR|VAT|20,9|VAT no.||
BH|Bahrain|BHD|VAT|10|VAT no.||
BI|Burundi|BIF|TVA|18|NIF||
BJ|Benin|XOF|TVA|18|IFU||e-MECeF
BO|Bolivia|BOB|IVA|13|NIT|L|SIN electronic invoicing
BR|Brazil|BRL|ISS|5,4,3,2|CNPJ / CPF||NFS-e
BS|Bahamas|BSD|VAT|10|TIN|L|
BW|Botswana|BWP|VAT|14|TIN||
BY|Belarus|BYN|VAT|20|UNP||
CA|Canada|CAD|GST/HST|5,13,14,15|GST/HST no.|L|
CD|DR Congo|CDF|TVA|16|NIF||
CG|Congo|XAF|TVA|18.9|NIU||
CH|Switzerland|CHF|MWST|8.1,3.8,2.6|UID||
CI|Côte d'Ivoire|XOF|TVA|18,9|NCC||FNE
CL|Chile|CLP|IVA|19|RUT|L|SII electronic invoicing
CM|Cameroon|XAF|TVA|19.25|NIU||
CN|China|CNY|VAT|6,9,13|USCC||fapiao
CO|Colombia|COP|IVA|19,5|NIT|L|DIAN electronic invoicing
CR|Costa Rica|CRC|IVA|13,4,2,1|Cédula|L|Hacienda electronic invoicing
CV|Cabo Verde|CVE|IVA|15|NIF||
CY|Cyprus|EUR|VAT|19,9,5|VAT no.||
CZ|Czechia|CZK|DPH|21,12|DIČ||
DE|Germany|EUR|MwSt.|19,7|USt-IdNr.||e-invoice formats for business customers
DK|Denmark|DKK|Moms|25|CVR||
DO|Dominican Republic|DOP|ITBIS|18,16|RNC|L|e-CF
DZ|Algeria|DZD|TVA|19,9|NIF||
EC|Ecuador|USD|IVA|15|RUC||SRI electronic invoicing
EE|Estonia|EUR|KM|24,13,9|KMKR||
EG|Egypt|EGP|VAT|14|TRN||ETA e-invoicing
ES|Spain|EUR|IVA|21,10,4|NIF||
ET|Ethiopia|ETB|VAT|15|TIN||
FI|Finland|EUR|ALV|25.5,10|Y-tunnus||
FR|France|EUR|TVA|20,10,5.5|N° TVA||
GA|Gabon|XAF|TVA|18|NIF||
GB|United Kingdom|GBP|VAT|20,5|VAT no.||
GE|Georgia|GEL|VAT|18|TIN||
GH|Ghana|GHS|VAT and levies|20,15|TIN||GRA E-VAT
GM|Gambia|GMD|VAT|15|TIN||
GN|Guinea|GNF|TVA|18|NIF||
GQ|Equatorial Guinea|XAF|IVA|15|NIF||
GR|Greece|EUR|ΦΠΑ|24,13,6|ΑΦΜ||myDATA
GT|Guatemala|GTQ|IVA|12|NIT|L|FEL
GY|Guyana|GYD|VAT|14|TIN|L|
HK|Hong Kong|HKD|Tax|0|BR no.||
HN|Honduras|HNL|ISV|15,18|RTN|L|
HR|Croatia|EUR|PDV|25,13,5|OIB||
HU|Hungary|HUF|ÁFA|27,18,5|Adószám||NAV online reporting
ID|Indonesia|IDR|PPN|12,11|NPWP||
IE|Ireland|EUR|VAT|23,13.5,9|VAT no.||
IL|Israel|ILS|VAT|18|VAT no.||allocation numbers for larger invoices
IN|India|INR|GST|18,5,40|GSTIN||IRP e-invoicing above the turnover threshold
IS|Iceland|ISK|VSK|24,11|VSK no.||
IT|Italy|EUR|IVA|22,10,5,4|P.IVA||SdI
JM|Jamaica|JMD|GCT|15|TRN|L|
JO|Jordan|JOD|GST|16|TIN||JoFotara
JP|Japan|JPY|JCT|10,8|T-number||
KE|Kenya|KES|VAT|16,8|KRA PIN||
KH|Cambodia|KHR|VAT|10|TIN||
KR|South Korea|KRW|VAT|10|BRN||
KW|Kuwait|KWD|Tax|0|Reg. no.||
KZ|Kazakhstan|KZT|VAT|16|BIN / IIN||
LA|Laos|LAK|VAT|10|TIN||
LB|Lebanon|LBP|VAT|11|TIN||
LC|Saint Lucia|XCD|VAT|12.5|TIN|L|
LI|Liechtenstein|CHF|MWST|8.1,3.8,2.6|UID||
LK|Sri Lanka|LKR|VAT|18|TIN||
LR|Liberia|LRD|VAT|13|TIN|L|
LS|Lesotho|LSL|VAT|15|TIN||
LT|Lithuania|EUR|PVM|21,12,5|PVM no.||
LU|Luxembourg|EUR|TVA|17,14,8|N° TVA||
LV|Latvia|EUR|PVN|21,12|PVN no.||
MA|Morocco|MAD|TVA|20,10|ICE||
MD|Moldova|MDL|TVA|20,8|IDNO||
ME|Montenegro|EUR|PDV|21,15,7|PIB||
MG|Madagascar|MGA|TVA|20|NIF||
MK|North Macedonia|MKD|DDV|18,10,5|EDB||
ML|Mali|XOF|TVA|18|NIF||
MN|Mongolia|MNT|VAT|10|TIN||
MR|Mauritania|MRU|TVA|16|NIF||
MT|Malta|EUR|VAT|18,7,5|VAT no.||
MU|Mauritius|MUR|VAT|15|BRN / TAN||
MW|Malawi|MWK|VAT|17.5|TIN||
MX|Mexico|MXN|IVA|16,8|RFC|L|CFDI
MY|Malaysia|MYR|SST|8,6|SST no.||MyInvois
MZ|Mozambique|MZN|IVA|16|NUIT||
NA|Namibia|NAD|VAT|15|TIN||
NE|Niger|XOF|TVA|19|NIF||
NG|Nigeria|NGN|VAT|7.5|TIN||
NI|Nicaragua|NIO|IVA|15|RUC|L|
NL|Netherlands|EUR|btw|21,9|Btw-id||
NO|Norway|NOK|MVA|25,15,12|Org. no.||
NP|Nepal|NPR|VAT|13|PAN||
NZ|New Zealand|NZD|GST|15|GST no.||
OM|Oman|OMR|VAT|5|VAT no.||
PA|Panama|USD|ITBMS|7,10|RUC|L|
PE|Peru|PEN|IGV|18|RUC||SUNAT electronic invoicing
PG|Papua New Guinea|PGK|GST|10|TIN||
PH|Philippines|PHP|VAT|12|TIN|L|
PK|Pakistan|PKR|Sales tax|18,16,15|NTN||
PL|Poland|PLN|VAT|23,8,5|NIP||KSeF
PR|Puerto Rico|USD|IVU|11.5,4|EIN|L|
PS|Palestine|ILS|VAT|16|Tax no.||
PT|Portugal|EUR|IVA|23,13,6|NIF||certified billing software
PY|Paraguay|PYG|IVA|10,5|RUC||
QA|Qatar|QAR|Tax|0|TIN||
RO|Romania|RON|TVA|21,11|CUI||RO e-Factura
RS|Serbia|RSD|PDV|20,10|PIB||SEF
RU|Russia|RUB|НДС|22,10|ИНН||
RW|Rwanda|RWF|VAT|18|TIN||EBM
SA|Saudi Arabia|SAR|VAT|15|VAT no.||ZATCA e-invoicing
SC|Seychelles|SCR|VAT|15|TIN||
SE|Sweden|SEK|Moms|25,12,6|VAT no.||
SG|Singapore|SGD|GST|9|UEN||
SI|Slovenia|EUR|DDV|22,9.5,5|ID za DDV||
SK|Slovakia|EUR|DPH|23,19,5|IČ DPH||
SL|Sierra Leone|SLE|GST|15|TIN||
SN|Senegal|XOF|TVA|18|NINEA||
SO|Somalia|USD|Sales tax|5|TIN||
SS|South Sudan|SSP|Sales tax|18|TIN||
SV|El Salvador|USD|IVA|13|NIT|L|DTE
SZ|Eswatini|SZL|VAT|15|TIN||
TD|Chad|XAF|TVA|18|NIF||
TG|Togo|XOF|TVA|18|NIF||
TH|Thailand|THB|VAT|7|Tax ID||
TN|Tunisia|TND|TVA|19,13,7|Matricule fiscal||
TR|Türkiye|TRY|KDV|20,10,1|VKN||e-Fatura and e-Arşiv
TT|Trinidad and Tobago|TTD|VAT|12.5|BIR no.|L|
TW|Taiwan|TWD|VAT|5|UBN||eGUI
TZ|Tanzania|TZS|VAT|18,16|TIN||EFD and VFD receipts
UA|Ukraine|UAH|VAT|20,14,7|EDRPOU||
UG|Uganda|UGX|VAT|18|TIN||EFRIS
US|United States|USD|Sales tax|0|EIN|L|
UY|Uruguay|UYU|IVA|22,10|RUT||CFE
UZ|Uzbekistan|UZS|VAT|12|TIN||
VE|Venezuela|VES|IVA|16,8|RIF|L|
VN|Vietnam|VND|VAT|10,8,5|MST||e-invoice via the tax authority
ZA|South Africa|ZAR|VAT|15|VAT no.||
ZM|Zambia|ZMW|VAT|16|TPIN||Smart Invoice
`.trim().split('\n').map(r => {
  const [cc, name, cur, tax, rates, id, paper, einv] = r.split('|');
  return { cc, name, cur, tax, rates: rates.split(',').map(Number), id, paper: paper === 'L' ? 'letter' : 'a4', einv };
}).sort((a, b) => a.name.localeCompare(b.name));
const COUNTRIES = Object.fromEntries(COUNTRY_ROWS.map(c => [c.cc, c]));
const CURRENCIES = [...new Set(COUNTRY_ROWS.map(c => c.cur))].sort();
// Symbols people expect on paper. Anything not listed uses the ISO code.
const SYMBOL = { KES:'KSh', USD:'$', EUR:'€', GBP:'£', NGN:'₦', GHS:'GH₵', UGX:'USh', TZS:'TSh', ZAR:'R', RWF:'FRw', INR:'₹', JPY:'¥', CNY:'¥', KRW:'₩', PHP:'₱', VND:'₫', TRY:'₺', UAH:'₴', ILS:'₪', KZT:'₸', PLN:'zł', CZK:'Kč', HUF:'Ft', RON:'lei', SEK:'kr', NOK:'kr', DKK:'kr', ISK:'kr', BRL:'R$', AUD:'A$', CAD:'C$', NZD:'NZ$', SGD:'S$', HKD:'HK$', TWD:'NT$', MXN:'MX$', CRC:'₡', PYG:'₲', LAK:'₭', MNT:'₮', RUB:'₽', XOF:'FCFA', XAF:'FCFA', ZMW:'K', MWK:'MK', BWP:'P', ETB:'Br', THB:'THB', MYR:'RM', IDR:'Rp', PEN:'S/' };

// KRA tax types used on eTIMS invoices
const KRA_TAX = {
  A: { rate:0,  name:'Exempt' },
  B: { rate:16, name:'VAT 16%' },
  C: { rate:0,  name:'Zero rated' },
  D: { rate:0,  name:'Non-VAT' },
  E: { rate:8,  name:'VAT 8%' }
};

const DOC_TYPES = {
  invoice:   { name:'Invoice',           prefix:'INV', statuses:['draft','sent','paid'] },
  quotation: { name:'Quotation',         prefix:'QUO', statuses:['draft','sent','accepted','declined'] },
  proforma:  { name:'Pro forma invoice', prefix:'PFI', statuses:['draft','sent','accepted'] },
  credit:    { name:'Credit note',       prefix:'CRN', statuses:['draft','sent'] },
  receipt:   { name:'Receipt',           prefix:'RCT', statuses:['draft','sent'] }
};

// ---- document languages ----
const LANGS = { en:'English', sw:'Kiswahili', fr:'Français', es:'Español', pt:'Português', de:'Deutsch', it:'Italiano', nl:'Nederlands' };
const L10N_KEYS = ['invoice','quotation','proforma','credit','receipt','billTo','preparedFor','from','details','number','date','due','validUntil','po','ref','description','qty','rate','tax','amount','subtotal','discount','total','amountDue','paid','withholding','terms','payTo','page','continued','authorized','received','incl'];
const L10N = {
  en:'Invoice|Quotation|Pro forma invoice|Credit note|Receipt|Billed to|Prepared for|From|Details|Number|Date|Due|Valid until|PO number|Reference|Description|Qty|Rate|Tax|Amount|Subtotal|Discount|Total|Amount due|Paid|Withholding tax|Terms|Payment details|Page {n} of {t}|continued|Authorised signature|Amount received|{tax} included',
  sw:'Ankara|Nukuu ya bei|Ankara ya awali|Hati ya mkopo|Risiti|Kwa|Imeandaliwa kwa|Kutoka|Maelezo|Nambari|Tarehe|Mwisho wa kulipa|Halali hadi|Nambari ya PO|Rejea|Maelezo ya huduma|Idadi|Bei|Kodi|Kiasi|Jumla ndogo|Punguzo|Jumla|Kiasi cha kulipa|Kilicholipwa|Kodi ya zuio|Masharti|Maelezo ya malipo|Ukurasa {n} wa {t}|inaendelea|Sahihi|Kiasi kilichopokelewa|{tax} imejumuishwa',
  fr:"Facture|Devis|Facture pro forma|Avoir|Reçu|Facturé à|Préparé pour|Émetteur|Détails|Numéro|Date|Échéance|Valable jusqu'au|Bon de commande|Référence|Désignation|Qté|Prix unitaire|Taxe|Montant|Sous-total|Remise|Total|Montant dû|Payé|Retenue à la source|Conditions|Coordonnées de paiement|Page {n} sur {t}|suite|Signature autorisée|Montant reçu|{tax} incluse",
  es:'Factura|Presupuesto|Factura proforma|Nota de crédito|Recibo|Facturado a|Preparado para|Emisor|Detalles|Número|Fecha|Vencimiento|Válido hasta|Orden de compra|Referencia|Descripción|Cant.|Precio|Impuesto|Importe|Subtotal|Descuento|Total|Importe a pagar|Pagado|Retención|Condiciones|Datos de pago|Página {n} de {t}|continuación|Firma autorizada|Importe recibido|{tax} incluido',
  pt:'Fatura|Orçamento|Fatura pró-forma|Nota de crédito|Recibo|Faturado a|Preparado para|Emitente|Detalhes|Número|Data|Vencimento|Válido até|Ordem de compra|Referência|Descrição|Qtd.|Preço|Imposto|Valor|Subtotal|Desconto|Total|Valor a pagar|Pago|Retenção na fonte|Condições|Dados de pagamento|Página {n} de {t}|continuação|Assinatura autorizada|Valor recebido|{tax} incluído',
  de:'Rechnung|Angebot|Proforma-Rechnung|Gutschrift|Quittung|Rechnung an|Angebot für|Von|Angaben|Nummer|Datum|Fällig am|Gültig bis|Bestellnummer|Referenz|Beschreibung|Menge|Preis|Steuer|Betrag|Zwischensumme|Rabatt|Gesamtbetrag|Zahlbetrag|Bezahlt|Quellensteuer|Bedingungen|Zahlungsangaben|Seite {n} von {t}|Fortsetzung|Unterschrift|Erhaltener Betrag|{tax} enthalten',
  it:'Fattura|Preventivo|Fattura proforma|Nota di credito|Ricevuta|Fatturato a|Preparato per|Da|Dettagli|Numero|Data|Scadenza|Valido fino al|Ordine di acquisto|Riferimento|Descrizione|Qtà|Prezzo|Imposta|Importo|Subtotale|Sconto|Totale|Importo dovuto|Pagato|Ritenuta|Condizioni|Dati di pagamento|Pagina {n} di {t}|continua|Firma autorizzata|Importo ricevuto|{tax} inclusa',
  nl:'Factuur|Offerte|Pro-formafactuur|Creditnota|Kwitantie|Factuur aan|Opgesteld voor|Van|Gegevens|Nummer|Datum|Vervaldatum|Geldig tot|Inkoopnummer|Referentie|Omschrijving|Aantal|Tarief|Btw|Bedrag|Subtotaal|Korting|Totaal|Te betalen|Betaald|Bronbelasting|Voorwaarden|Betaalgegevens|Pagina {n} van {t}|vervolg|Handtekening|Ontvangen bedrag|{tax} inbegrepen'
};
for (const k in L10N){ const v = L10N[k].split('|'); L10N[k] = Object.fromEntries(L10N_KEYS.map((key, i) => [key, v[i]])); }

const DUE_TEXT = { en:'Payment is due within {n} days of the invoice date.', sw:'Malipo yafanywe ndani ya siku {n} kuanzia tarehe ya ankara.', fr:'Paiement dû sous {n} jours à compter de la date de facture.', es:'Pago a {n} días desde la fecha de la factura.', pt:'Pagamento no prazo de {n} dias a contar da data da fatura.', de:'Zahlbar innerhalb von {n} Tagen ab Rechnungsdatum.', it:'Pagamento entro {n} giorni dalla data della fattura.', nl:'Betaling binnen {n} dagen na factuurdatum.' };
// unit translations, singular/plural
const UNIT_KEYS = ['day','half day','hour','item','project','month','week','word','page','night','session','trip'];
const UNIT_L10N = {
  sw:'siku|nusu siku|saa|kipande/vipande|mradi/miradi|mwezi/miezi|wiki|neno/maneno|ukurasa/kurasa|usiku|kipindi/vipindi|safari',
  fr:'jour/jours|demi-journée/demi-journées|heure/heures|unité/unités|projet/projets|mois|semaine/semaines|mot/mots|page/pages|nuit/nuits|séance/séances|trajet/trajets',
  es:'día/días|medio día/medios días|hora/horas|unidad/unidades|proyecto/proyectos|mes/meses|semana/semanas|palabra/palabras|página/páginas|noche/noches|sesión/sesiones|viaje/viajes',
  pt:'dia/dias|meio dia/meios dias|hora/horas|unidade/unidades|projeto/projetos|mês/meses|semana/semanas|palavra/palavras|página/páginas|noite/noites|sessão/sessões|viagem/viagens',
  de:'Tag/Tage|halber Tag/halbe Tage|Stunde/Stunden|Stück|Projekt/Projekte|Monat/Monate|Woche/Wochen|Wort/Wörter|Seite/Seiten|Nacht/Nächte|Sitzung/Sitzungen|Fahrt/Fahrten',
  it:'giorno/giorni|mezza giornata/mezze giornate|ora/ore|unità|progetto/progetti|mese/mesi|settimana/settimane|parola/parole|pagina/pagine|notte/notti|sessione/sessioni|viaggio/viaggi',
  nl:'dag/dagen|halve dag/halve dagen|uur|stuk/stuks|project/projecten|maand/maanden|week/weken|woord/woorden|pagina/pagina’s|nacht/nachten|sessie/sessies|rit/ritten'
};

// ---- services by trade: "description | detail | unit" ----
const UNITS = ['day','half day','hour','item','project','month','week','word','page','km','night','set','session','trip'];
const TRADES = {
  'Photography': ['Photography, full day|Up to 8 hours on location|day','Photography, half day|Up to 4 hours on location|half day','Photo editing and retouching||item','Image licence|Usage, territory and duration as agreed|item','Second photographer||day','Photo assistant||day','Equipment hire|Lighting and grip|day','Travel and transport||trip','Accommodation and per diem||night','Archive and delivery|Online gallery and full-resolution files|project'],
  'Film and video': ['Filming, full day|Camera operator with kit|day','Filming, half day||half day','Director of photography||day','Sound recordist||day','Video editing||day','Colour grading||project','Sound mix||project','Subtitles and captions|Per finished minute|item','Drone filming|Licensed pilot and aircraft|day','Script and pre-production||day','Travel and transport||trip'],
  'Graphic design': ['Logo design|Three concepts, two rounds of changes|project','Brand identity|Logo, colour, type and guidelines|project','Report layout||page','Social media graphics||item','Poster or flyer||item','Presentation design||page','Packaging design||project','Extra round of changes||hour'],
  'Web development': ['Website design and build||project','Front-end development||day','Back-end development||day','Online shop setup||project','Bug fixing and maintenance||hour','Hosting and domain|Twelve months|item','Website care plan||month','Performance and security review||project'],
  'Mobile apps': ['App design||project','App development||day','API integration||day','App store submission||item','Support and updates||month'],
  'Product and UX design': ['User research|Interviews and findings|day','Wireframes and prototypes||project','Interface design||day','Usability testing||session','Design system||project'],
  'Writing and editing': ['Article||item','Copywriting||word','Copy-editing||word','Proofreading||page','Report writing||day','Interview and transcription||hour','Extra round of changes||hour'],
  'Journalism': ['Reported feature||item','Reporting day||day','Fixing and local production||day','Research and fact-checking||day','Photographs with text|First-use licence|set','Travel expenses||trip','Kill fee|Percentage of agreed fee|item'],
  'Translation': ['Translation||word','Translation review||word','Interpreting, consecutive||hour','Interpreting, simultaneous||day','Transcription||hour','Certified translation||page'],
  'Social media': ['Account management||month','Content plan||month','Posts, designed and written||item','Short video||item','Community management||month','Monthly report||item','Advertising spend|Passed on at cost|month'],
  'Marketing': ['Marketing strategy||project','Search optimisation||month','Email campaign||item','Ad campaign setup||project','Ad campaign management||month','Performance report||item'],
  'Consulting': ['Consulting||day','Workshop facilitation||day','Research and analysis||day','Strategy document||project','Project management||month','Travel and accommodation||trip'],
  'Monitoring and evaluation': ['Inception report||project','Survey design||day','Field data collection||day','Data cleaning and analysis||day','Focus group||session','Final evaluation report||project','Enumerators||day'],
  'Training and teaching': ['Training delivery||day','Curriculum development||project','Private lesson||hour','Training materials||set','Participant assessment||item','Venue and refreshments||day'],
  'Illustration': ['Illustration, full page||item','Illustration, spot||item','Cover illustration||item','Character design||project','Storyboard||page','Licence extension||item'],
  'Animation and motion': ['Storyboard and style frames||project','2D animation|Per finished second|item','Motion graphics||day','3D modelling||day','Rendering||item','Voice-over||item'],
  'Audio and podcasts': ['Podcast episode production||item','Recording session||hour','Editing and mixing||item','Mastering||item','Original music||project','Studio hire||hour'],
  'Music and performance': ['Performance fee||item','DJ set||hour','MC and hosting||item','Rehearsal||hour','Sound system hire||day','Travel and accommodation||trip'],
  'Events': ['Event planning||project','Event coordination on the day||day','Decor and styling||project','Venue booking||item','Catering coordination||project','Supplier management||project'],
  'Hair and make-up': ['Bridal make-up||item','Make-up for camera||day','Hair styling||item','Trial session||session','Travel to location||trip'],
  'Architecture and interiors': ['Concept design||project','Architectural drawings||set','Interior design||project','3D visualisation||item','Site visit||item','Bill of quantities||item'],
  'Construction and repairs': ['Labour||day','Materials||item','Painting||item','Tiling||item','Carpentry||day','Site clearance||item','Transport||trip'],
  'Plumbing and electrical': ['Call-out||item','Labour||hour','Installation||item','Repair||item','Parts and materials||item','Inspection and certificate||item'],
  'IT support': ['Remote support||hour','On-site support||hour','Computer setup||item','Network installation||project','Data backup and recovery||item','Support contract||month'],
  'Data and research': ['Data collection||day','Data cleaning||hour','Analysis||day','Dashboard||project','Mapping and GIS||day','Report||project'],
  'Virtual assistance': ['Administrative support||hour','Inbox and calendar management||month','Data entry||hour','Travel booking||item','Customer support||hour'],
  'Bookkeeping': ['Monthly bookkeeping||month','Payroll processing||month','Tax return preparation||item','Accounts clean-up||hour','Financial statements||item'],
  'Health and fitness': ['Personal training||session','Group class||session','Programme design||item','Physiotherapy||session','Nutrition consultation||session'],
  'Fashion and tailoring': ['Garment design||item','Tailoring||item','Alterations||item','Fabric and trims||item','Styling||day'],
  'Food and catering': ['Catering|Per guest|item','Menu development||project','Private chef||day','Cake||item','Serving staff||day','Equipment hire||day'],
  'Driving and delivery': ['Delivery||trip','Vehicle hire with driver||day','Distance||km','Waiting time||hour','Fuel||item'],
  'Cleaning and gardening': ['House cleaning||session','Office cleaning||month','Deep clean||item','Garden maintenance||month','Supplies||item']
};

const TERMS = [
  ['Due on receipt', 'Payment is due on receipt of this invoice.', 0],
  ['7 days', 'Payment is due within 7 days of the invoice date.', 7],
  ['14 days', 'Payment is due within 14 days of the invoice date.', 14],
  ['30 days', 'Payment is due within 30 days of the invoice date.', 30],
  ['60 days', 'Payment is due within 60 days of the invoice date.', 60],
  ['50% deposit', 'A 50% deposit confirms the booking. The balance is due on delivery.', null],
  ['Three stages', 'Payable in three parts: 40% to start, 30% at the first draft, 30% on completion.', null],
  ['Late payment', 'Overdue balances may be charged interest at the rate allowed by law.', null],
  ['Licence on payment', 'Usage rights transfer when this invoice is paid in full.', null],
  ['Cancellation', 'Work cancelled less than 48 hours before the agreed date is charged at 50% of the fee.', null],
  ['Expenses at cost', 'Travel and third-party costs are charged at cost, with receipts available on request.', null],
  ['Bank charges', 'All bank and transfer charges are paid by the client.', null],
  ['Withholding tax', 'If you withhold tax, please send the withholding certificate with your payment advice.', null],
  ['Quote validity', 'Prices hold until the date shown above and exclude anything not listed.', null],
  ['EU reverse charge', 'Reverse charge: VAT to be accounted for by the recipient.', null],
  ['Quote the number', 'Please use the invoice number as your payment reference.', null]
];

// kind: [label, fields, countries that see it first]
const PAY_KINDS = {
  bank:    ['Bank transfer', ['Bank','Account name','Account number','Branch','SWIFT / BIC'], '*'],
  iban:    ['IBAN transfer', ['Account name','IBAN','BIC','Bank'], 'DE FR ES IT NL BE AT IE PT FI SE NO DK PL CZ GR CH LU EE LV LT SK SI HR HU RO BG CY MT IS GB AE SA'],
  paybill: ['M-Pesa Paybill', ['Paybill number','Account number'], 'KE'],
  till:    ['M-Pesa Till', ['Till number','Till name'], 'KE'],
  mpesa:   ['M-Pesa phone number', ['Phone number','Name'], 'KE TZ MZ LS CD'],
  momo:    ['Mobile money', ['Network','Phone number','Name'], 'UG RW GH TZ ZM CM CI SN BJ MW NG ET'],
  sort:    ['UK bank transfer', ['Account name','Sort code','Account number'], 'GB'],
  ach:     ['ACH or wire', ['Account name','Routing number','Account number','Bank'], 'US'],
  zelle:   ['Zelle', ['Email or phone'], 'US'],
  interac: ['Interac e-Transfer', ['Email'], 'CA'],
  upi:     ['UPI', ['UPI ID','Name'], 'IN'],
  ifsc:    ['Indian bank transfer', ['Account name','Account number','IFSC','Bank'], 'IN'],
  pix:     ['Pix', ['Pix key','Name'], 'BR'],
  payid:   ['PayID', ['PayID','Name'], 'AU'],
  bsb:     ['Australian bank transfer', ['Account name','BSB','Account number'], 'AU'],
  paynow:  ['PayNow', ['UEN or mobile'], 'SG'],
  clabe:   ['SPEI transfer', ['Account name','CLABE','Bank'], 'MX'],
  paypal:  ['PayPal', ['Email or link'], '*'],
  wise:    ['Wise', ['Email or link'], '*'],
  link:    ['Payment link', ['Link'], '*'],
  cash:    ['Cash or cheque', ['Payable to'], '*']
};

// ---- colour presets: accent, ink ----
const PALETTES = {
  Indigo:['#3646D3','#171C33'], Black:['#1A1A1A','#1A1A1A'], Navy:['#1D3557','#16233A'], Cobalt:['#1457D9','#12203A'],
  Teal:['#0F766E','#10302E'], Green:['#1F7A3D','#152B1C'], Olive:['#66701F','#25280F'], Yellow:['#F5C518','#1C1A12'],
  Orange:['#D9560B','#2B1A10'], Rust:['#A63D1E','#2C1711'], Red:['#C4202F','#2A1215'], Burgundy:['#7A1F3D','#2A1019'],
  Pink:['#C2387A','#2C1420'], Purple:['#6B3FA0','#211533'], Brown:['#6B4A2B','#261B11'], Grey:['#5A6472','#1D2126']
};

// ---- templates ----
// head: page-one arrangement · table: line-item style · tot: total style · f/h: body and heading font · c: default colour
const TEMPLATES = [
  ['clean','Clean','Simple','split','hair','plain','sans','sans','Indigo'],
  ['plain','Plain','Simple','split','none','plain','sans','sans','Black'],
  ['studio','Studio','Bold','band','zebra','tint','sans','sans','Yellow'],
  ['classic','Classic','Formal','center','none','plain','serif','serif','Black'],
  ['modern','Modern','Bold','stripe','fill','fill','round','round','Indigo'],
  ['editorial','Editorial','Formal','title','hair','line','sans','serif','Burgundy'],
  ['ledger','Ledger','Formal','form','grid','line','sans','sans','Navy'],
  ['column','Side column','Simple','rail','hair','line','sans','sans','Teal'],
  ['amount','Amount first','Bold','amount','hair','plain','round','round','Green'],
  ['letter','Business letter','Formal','letter','rules','line','sans','sans','Grey'],
  ['poster','Poster','Bold','title','heavy','line','sans','cond','Red'],
  ['block','Block','Bold','block','zebra','fill','sans','cond','Cobalt'],
  ['typewriter','Typewriter','Simple','split','dots','line','mono','mono','Black'],
  ['invoicebook','Invoice book','Formal','form','grid','fill','serif','serif','Green'],
  ['gallery','Gallery','Simple','center','hair','line','round','round','Grey'],
  ['column2','Tinted column','Bold','railtint','hair','fill','round','round','Purple'],
  ['press','Press','Formal','title','heavy','plain','serif','serif','Black'],
  ['agency','Agency','Bold','band','heavy','plain','round','round','Black'],
  ['workshop','Workshop','Bold','block','grid','tint','sans','cond','Orange'],
  ['receiptroll','Till roll','Simple','center','dots','line','mono','mono','Black'],
  ['consult','Consultant','Formal','stripe','rules','line','sans','serif','Navy'],
  ['fieldwork','Fieldwork','Simple','letter','zebra','tint','sans','sans','Olive'],
  ['atelier','Atelier','Simple','title','none','plain','serif','serif','Rust'],
  ['signal','Signal','Bold','amount','fill','fill','sans','cond','Red'],
  ['accounts','Accounts','Formal','form','zebra','tint','sans','sans','Cobalt'],
  ['notebook','Notebook','Simple','rail','dots','plain','mono','mono','Rust'],
  ['practice','Practice','Formal','center','rules','line','sans','serif','Teal'],
  ['launch','Launch','Bold','block','hair','fill','round','round','Pink'],
  ['quarter','Quarter','Bold','railtint','zebra','tint','sans','cond','Navy'],
  ['margin','Margin','Simple','amount','none','line','serif','serif','Brown'],
  ['compact','Compact','Simple','stripe','zebra','plain','sans','sans','Teal'],
  ['counsel','Counsel','Formal','letter','hair','line','serif','serif','Burgundy']
].map(([id,name,group,head,table,tot,f,h,c]) => ({ id,name,group,head,table,tot,f,h,c }));
const TEMPLATE = Object.fromEntries(TEMPLATES.map(t => [t.id, t]));
