<div align="center">

<img src="icons/icon-192.png" width="72" height="72" alt="">

# InvoYou

Free invoices, quotations and receipts for freelancers.<br>
No account, no watermark, and it works offline.

### [Open InvoYou](https://invoyou.com)

<a href="https://invoyou.com"><img src="screenshots/readme-app.png" alt="An invoice being edited in InvoYou on a computer, with the finished page beside the form, and the same invoice on a phone"></a>

</div>

## Your first invoice

1. Add your business name and country. InvoYou fills in the currency, tax name and paper size.
2. Add the client and pick your services from a list, or type your own.
3. Download the PDF and send it.

The page updates beside the form as you type. The next invoice takes less time, because your clients, rates and payment details are already saved.

## 32 templates

<img src="screenshots/readme-templates.png" alt="Twelve of the InvoYou templates: Studio, Classic, Agency, Side column, Poster, Editorial, Signal, Till roll, Atelier, Tinted column, Press and Launch">

Each one works with your logo and signature, in 16 colours or your own brand colour, on A4 or US Letter. Change template at any time without retyping anything.

## Built for clients in other countries

<img src="screenshots/readme-world.png" alt="Four invoices: Japan in yen, Brazil in reais and Portuguese, Germany in euros and German, Kenya in shillings and Kiswahili">

| Included | Details |
| --- | --- |
| **150 countries** | Local currency, tax name, usual tax rates and tax number |
| **113 currencies** | Amounts written with the right symbol and decimals |
| **8 languages** | English, Kiswahili, French, Spanish, Portuguese, German, Italian and Dutch |
| **21 ways to be paid** | Bank transfer, IBAN, M-Pesa, PayPal, Wise, UPI, Pix, Zelle, payment links and more |

## Everything between the quote and the payment

- **Five documents.** Quotation, pro forma, invoice, receipt and credit note. Turn a quotation into an invoice, or a paid invoice into a receipt, without retyping it.
- **Ready-made services.** Common service lines for 32 trades, from photography and design to plumbing and translation, plus your own saved rates.
- **The details clients ask for.** PO numbers, discounts, part payments, withholding tax and standard payment terms.
- **What you are owed.** Unpaid and overdue totals, and yearly reports by currency as PDF or CSV.
- **More than one business.** Each has its own logo, numbering and payment details.

## Small PDFs with real text

A typical invoice is 10 to 40 KB, small enough for any inbox or WhatsApp chat. Clients can select, search and copy the text, so an account number never has to be typed out by hand.

## Your records stay with you

Documents are saved in your browser and are not uploaded to a server. That also means nobody can recover them for you, so download a backup file from Settings now and then. The same file moves everything to another device.

## For suppliers in Kenya

Set your country to Kenya and InvoYou adds an eTIMS page. It checks the KRA PINs and details, lists the invoices that still need registering, and prints the control unit number and QR code once KRA has issued them.

InvoYou does not send invoices to KRA. You register each sale in eTIMS, then paste the result back.

## For developers

InvoYou is plain JavaScript with no framework and no dependencies. It has its own layout engine and PDF writer, and builds into one HTML file that makes no outside requests.

```
node build.mjs
```

This joins the files in `src/` into `index.html`. Edit `src/`, never `index.html`.

| File | Contents |
| --- | --- |
| `src/data.js` | Countries, tax rates, languages, services, terms, templates |
| `src/engine.js` | Page layout, preview and PDF writer |
| `src/app.js` | Screens, storage and eTIMS checks |
| `src/app.css` | Styles |
| `src/fonts/` | Font subsets |

<details>
<summary>Releasing and maintenance</summary>

- Raise `VERSION` in `sw.js` with every release.
- Cloudflare Pages deploys `main` automatically, with no build command, so commit the built `index.html`.
- Tax rates change. Check `src/data.js` against [PwC's VAT table](https://taxsummaries.pwc.com/quick-charts/value-added-tax-vat-rates) from time to time.
- Chinese, Japanese, Korean and Arabic text cannot be printed yet. The app warns when it leaves characters out.
- Fonts are subsets of IBM Plex Sans, IBM Plex Mono, Source Serif 4, Manrope and Barlow Semi Condensed, under the SIL Open Font License 1.1, renamed as the licence requires.

</details>

## Tip the creator

InvoYou is made in Nairobi by [Brian Otieno, Storitellah](https://storitellah.com). It is free to use. If it saves you time, you can [leave a tip on Ko-fi](https://ko-fi.com/P5P41FCK5).

Found a mistake or a wrong tax rate? [Open an issue](https://github.com/storitellah/InvoYou/issues).
