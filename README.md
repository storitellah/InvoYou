# InvoYou

Free invoices, quotations, pro forma invoices, receipts and credit notes for freelancers. No account. Everything stays in the browser, and it works offline.

Live at [invoyou.com](https://invoyou.com).

## What it does

- 32 templates, 16 colours plus any custom colour, A4 and US Letter
- 150 countries with currency, tax name, usual tax rates and tax ID label
- Documents in English, Kiswahili, French, Spanish, Portuguese, German, Italian and Dutch
- 32 trades with ready-made service lines, plus your own saved services and rates
- Payment details for M-Pesa, bank transfer, IBAN, UPI, Pix, PayPal and others
- PDFs with real text, compressed and usually under 40 KB
- Reports by year and currency, as PDF or CSV
- Several businesses, each with its own logo, numbering and payment details

## KRA eTIMS

Shown only once a business is saved with Kenya as its country, on the eTIMS page and in the invoice editor. Their invoices follow the eTIMS fields: seller and buyer PIN, date and time, tax types A to E, and tax per type.

InvoYou does not transmit to KRA. The seller enters the sale in eTIMS, then adds the control unit number, signature and QR link to the invoice. Only then is the PDF titled "Tax invoice". Until then it is an ordinary invoice. Sending invoices to KRA directly needs KRA approval as an integrator and a server.

## Changing the app

Edit the files in `src/`, then run:

```
node build.mjs
```

That writes `index.html`, the one file the site serves. Do not edit `index.html` by hand.

| File | Contents |
| --- | --- |
| `src/data.js` | Countries, tax rates, languages, services, terms, templates |
| `src/engine.js` | Page layout, preview and PDF writer |
| `src/app.js` | Screens, storage, eTIMS checks |
| `src/app.css` | Styles |
| `src/fonts/` | Font subsets |

Raise `VERSION` in `sw.js` with every release. Cloudflare Pages deploys `main` automatically, with no build command.

Tax rates change. Check `src/data.js` against [PwC's VAT table](https://taxsummaries.pwc.com/quick-charts/value-added-tax-vat-rates) from time to time.

## Fonts

Subsets of IBM Plex Sans, IBM Plex Mono, Source Serif 4, Manrope and Barlow Semi Condensed, all under the SIL Open Font License 1.1, renamed as the licence requires.
