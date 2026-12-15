# Webmaker Digital Solutions - Agency Website MVP

A fast, responsive, dependency-free agency website MVP for Webmaker Digital Solutions
(an A-to-Z digital agency for SMB and D2C brands).

Built per ASH-9 / Paperclip project "Webmaker Agency Launch: Website, Portfolio & Sales Kit",
aligned with Agency Foundation Pack v1.

## Live preview (local)

    cd /data/workspace/webmaker-site
    python3 -m http.server 8792 --bind 127.0.0.1
    # open http://127.0.0.1:8792/

No build step for the HTML/JS. CSS has one small build step:
`python3 scripts/build-css.py` (minifies `styles.css` into `styles.min.css`).

## File manifest

| File | Size | Purpose |
|------|------|---------|
| index.html | Home: hero, 4 service pillars, 3 packages + care plans, teardown proof, paid audit CTA, contact/audit form, footer |
| services.html, packages.html, case-studies.html, audit.html, about.html, contact.html, 404.html | Expanded 10-page site (ASH-16): shared header/footer/nav, per-page SEO, forms |
| privacy.html | 6.1 KB | Privacy policy (DPDP Act 2023 + GDPR-aware), cookie/local storage disclosure |
| terms.html | 5.3 KB | Terms of use: quotes, revisions, warranty, IP, liability, governing law |
| styles.css | 16.0 KB | Source design system (CSS custom properties), mobile-first, breakpoints 700 / 860 / 960 px |
| styles.min.css | 13.1 KB | Minified stylesheet served by the pages |
| script.js | 8.3 KB | Nav toggle (ARIA), field-level form validation, form endpoint hook, WhatsApp button, cookie consent + consent-gated GA4 |
| robots.txt | 70 B | Allow-all + sitemap pointer |
| sitemap.xml | 9 indexable URLs with `lastmod` (404 excluded) |
| assets/favicon.svg | 0.5 KB | Scalable favicon |
| assets/img/apple-touch-icon.png | 23 KB | 180x180 touch icon |
| assets/img/og-image.png | 118 KB | 1200x630 OpenGraph / Twitter card image |
| assets/fonts/inter-var.woff2 | 38 KB | Self-hosted Inter (latin subset, variable) |
| assets/fonts/outfit-var.woff2 | 25 KB | Self-hosted Outfit (latin subset, variable) |
| scripts/build-css.py | - | Minifies styles.css |

Shipped page weight (HTML + CSS + JS + fonts): roughly 105 KB uncompressed, one page,
no third-party requests.

## Content included (Foundation Pack v1)

- Core / Growth / Brand / Care service pillars, each with 3 bullet deliverables.
- Starter / Growth / Scale packages aligned with the pack scope: Starter includes blog/CMS,
  WhatsApp enquiry, GA4 + Search Console, 30-day bug warranty, training and handover;
  Growth states the monthly retainer (3-month minimum); Scale lists the dedicated owner,
  quarterly roadmap and QBR. Revision limits: 2 design, 2 build, 1 content round.
- Care plans (monthly hosting, maintenance, backups, monitoring, small content changes).
- Paid D2C Store & Growth Audit (fixed price: INR 15,000 standard, INR 25,000 full; 5-day
  turnaround; deliverable list; 50% credited against a build signed within 30 days).
- Two clearly labelled *independent UX teardown* case studies - no false client claims;
  metrics marked [UNVERIFIED] until real teardowns are published.
- Contact / Book Audit form with interest selector, consent checkbox and field-level errors.
- Privacy Policy and Terms pages, linked from the footer and the form consent line.
- Cookie consent banner; analytics never loads without opt-in.

## SEO, accessibility and quality

- Semantic HTML5 landmarks, one h1, labelled form fields, `address`/`dl` for contact details.
- Title, meta description, canonical, OpenGraph + Twitter card, `og:image` (1200x630),
  JSON-LD Organization schema with logo and contact point.
- Favicon (SVG) and apple-touch-icon; viewport meta; skip link; ARIA on nav toggle;
  `prefers-reduced-motion` support.
- Self-hosted fonts with `font-display: swap` and preload - no Google Fonts request,
  no render-blocking third-party CSS.
- No-JS fallback: the full navigation is visible and the hamburger hidden.
- Brand link accessible name matches its visible text (axe `label-content-name-mismatch` fixed).
- `type="button"` on the nav toggle; minified CSS.

## Launch configuration (single place)

Open `script.js` and fill the `CONFIG` object:

| Key | Example | Effect |
|-----|---------|--------|
| `contactEmail` | `sales@webmaker.bond` | Contact links and form email fallback |
| `whatsappNumber` | `919876543210` | Shows the floating WhatsApp button (hidden while empty) |
| `formEndpoint` | `https://formspree.io/f/xxxx` | Posts the form as JSON; while empty the form opens a prefilled email draft |
| `ga4Id` | `G-XXXXXXXXXX` | Loads GA4 only after cookie consent |

The site uses `https://webmaker.bond` and `sales@webmaker.bond` throughout;
confirm both with the Board before public launch.

## Verification performed (this round)

- `html-validate` on index, privacy and terms: 0 errors.
- `linkinator --recurse --check-fragments` against the local server: 0 broken links
  (10 links, all 200; placeholder external domain skipped).
- Playwright (Chromium) harness, 24/24 checks: no horizontal overflow at
  360 / 390 / 768 / 1024 / 1440 px; nav toggle + ARIA; empty submit, bad email, bad URL
  and missing consent all rejected with field-level errors; input preserved on error;
  axe-core 0 violations (WCAG 2.0/2.1 A+AA, best practice); no console errors;
  no-JS nav fallback works.
- Lighthouse 13 (local server): mobile 100 / 100 / 100 / 100 and desktop
  100 / 100 / 100 / 100 (performance / accessibility / best practices / SEO).

## Known limitations / blockers (need Board input)

- **Real domain and email** - the Board must confirm them; the site still uses
  `webmaker.bond` / `sales@webmaker.bond` (updated).
- **Form backend provider** - the form is wired for a JSON endpoint but no provider is
  approved yet; without one it opens a prefilled email draft (QA-02).
- **WhatsApp number** - configured (`918303511792` in `script.js`); the floating button is live on content pages.
- **GA4** - `CONFIG.ga4Id` is still empty, pending the Board's measurement ID.
- **Form backend** - `CONFIG.formEndpoint` is empty, so forms fall back to an email draft.
- **GA4 property and Search Console** - need the real domain and account access (QA-11).
- **Legal wording** - privacy policy and terms are drafted and need CA/Board review before
  launch (QA-03).
- **Package prices** - "From" anchors are published (Starter INR 55,000; Growth INR 90,000 build
  + INR 40,000/mo; Scale INR 2,50,000 onboarding + INR 1,20,000/mo) per Board decision D6,
  15 Dec 2026. Starter scope is 8-10 pages (Board, 15 Dec 2026). Audit credit is 50% against a build signed within 30 days. Discounts: CEO ≤5%, Board above. Final price floors and the hosting line are still open Board decisions (QA-09).
- Case studies are illustrative teardowns; replace with real published teardowns as they land.
- Not deployed anywhere: deployment is a Board decision (no auto-shipping).
