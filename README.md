# Oman Fawtara Readiness Checker

An independent, unofficial client-side planning tool for Oman's e-invoicing rollout. It is not tax or legal advice: check the [Oman Tax Authority's official potential implementation period checker](https://tms.taxoman.gov.om/portal/potential-rollout-checking) and confirm applicability, dates, qualifying supplies and technical requirements with the Authority or a qualified adviser.

The timeline is based on Oman Tax Authority Decision No. 189/2026; see the [Oman News Agency announcement](https://omannews.gov.om/topics/en/80/show/130047/). The estimate considers VAT status and reported total supplies for 1 April 2026–31 March 2027 and expected supplies for 1 April 2027–31 March 2028, following [BDO's rollout summary](https://www.bdo.com.om/en-gb/insights/oman-e-invoicing-2027-new-vat-requirements-and-implementation-deadlines). Either amount exceeding RO 5 million suggests the earlier phase for a VAT-registered business; otherwise the later phase is presented as a possibility, not a determination. Once in scope, an e-invoicing obligation continues even if annual supplies later fall below RO 5 million. If the Authority has notified your business directly, for example as a pilot participant, follow the dates in that notification. The RO 38,500 warning for unregistered businesses is a prompt to check VAT registration, not a registration decision; see [Gov.om](https://gov.om/en/w/register-for-vat). Registration tests and qualifying periods may differ from the supplies used for the phase estimate.

Amounts are entered without grouping separators, as non-negative Omani rial (RO) values with up to three decimal places. They are calculated in whole baisa to avoid floating-point rounding; the maximum supported amount is RO 9,007,199,254,740.991.

## Run and test

The site has no runtime dependencies. Serve the repository over HTTP (ES modules may not work from a `file://` URL), for example `python3 -m http.server 8000`, and open `http://localhost:8000/`. All asset paths are relative for GitHub Pages project sites.

Run `npm test` with Node.js 18 or later. The suite includes rule tests and an interaction test using a locally installed Chrome or Chromium browser. Set `CHROME_BIN` to its executable if it is not on the path; the browser test reports a skip when none is available.

`index.html` contains the accessible structure, `styles.css` the presentation, `readiness.js` the pure validation and assessment rules, and `app.js` the form and results rendering. Review the sourced rules and dates whenever guidance changes.

Version 2 provides a personalised checklist, progress summary and print view in English, Arabic and Malayalam. Arabic and Malayalam translations should be reviewed by native speakers before relying on them. The estimated deadline may be superseded by direct notification from the Authority.

The selected language, answers and checklist ticks are stored only in this browser's localStorage, so ticks can be restored with the same assessment on this device. Editing an answer clears the saved assessment and ticks. If storage is blocked, the checker still works but cannot remember progress. No assessment data is sent automatically. Official links and the optional WhatsApp help button open external sites only when selected; the WhatsApp link includes the pending count and a prefilled message, not the answers or checklist contents. To change the help number, update `WHATSAPP_NUMBER` in `config.js`.

The site's [sitemap](./sitemap.xml) lists the canonical GitHub Pages URL. The share button sends only a generic message and that URL, never assessment answers.

To regenerate the social preview, use Chrome with internet access (the page loads Plus Jakarta Sans, Inter, IBM Plex Sans Arabic and Noto Sans Malayalam from Google Fonts):

```sh
google-chrome --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot=og-image.png "file://$PWD/tools/og-image.html"
```

## Author and license

Built by [Faijas Thacharakkal](https://itsmefaijas.com/) · Co-founder at [AutoTechServe](https://autotechserve.com/). MIT licensed.
