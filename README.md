# Oman Fawtara Readiness Checker

An independent, client-side planning tool for Oman's e-invoicing rollout. It is not tax or legal advice: confirm applicability, dates, qualifying supplies and technical requirements with the [Oman Tax Authority](https://taxoman.gov.om/) or a qualified adviser.

The estimate considers VAT status and reported total supplies for 1 April 2026–31 March 2027 and expected supplies for 1 April 2027–31 March 2028, following [BDO's rollout summary](https://www.bdo.com.om/en-gb/insights/oman-e-invoicing-2027-new-vat-requirements-and-implementation-deadlines). Either amount exceeding OMR 5 million suggests the earlier phase for a VAT-registered business; otherwise the later phase is presented as a possibility, not a determination. A prior obligation may still apply. The OMR 38,500 warning for unregistered businesses is a prompt to check VAT registration, not a registration decision; see [Gov.om](https://gov.om/en/w/register-for-vat). Registration tests and qualifying periods may differ from the supplies used for the phase estimate.

Amounts are entered without grouping separators, as non-negative OMR values with up to three decimal places. They are calculated in whole baisa to avoid floating-point rounding; the maximum supported amount is OMR 9,007,199,254,740.991.

## Run and test

The site has no runtime dependencies. Serve the repository over HTTP (ES modules may not work from a `file://` URL), for example `python3 -m http.server 8000`, and open `http://localhost:8000/`. All asset paths are relative for GitHub Pages project sites.

Run `npm test` with Node.js 18 or later. The suite includes rule tests and an interaction test using a locally installed Chrome or Chromium browser. Set `CHROME_BIN` to its executable if it is not on the path; the browser test reports a skip when none is available.

`index.html` contains the accessible structure, `styles.css` the presentation, `readiness.js` the pure validation and assessment rules, and `app.js` the form and results rendering. Review the sourced rules and dates whenever guidance changes.

## Author and license

Built by [Faijas Thacharakkal](https://itsmefaijas.com/) · Co-founder at [AutoTechServe](https://autotechserve.com/). MIT licensed.
