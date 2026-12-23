# Webmaker Digital Solutions - Agency Website MVP

A fast, responsive, dependency-free agency website MVP for Webmaker Digital Solutions
(an A-to-Z digital agency for SMB and D2C brands).

Built per ASH-9 / Paperclip project "Webmaker Agency Launch: Website, Portfolio & Sales Kit",
aligned with Agency Foundation Pack v1.

## Live site and local preview

Production: https://webmaker.bond (Vercel, static hosting - no build step at deploy time).

    cd /data/workspace/webmaker-site
    python3 -m http.server 8792 --bind 127.0.0.1
    # open http://127.0.0.1:8792/

Asset build: `python3 scripts/fingerprint.py` minifies `styles.css`, writes the
content-hashed files the pages use (`styles.<hash>.min.css`, `script.<hash>.js`,
`assets/**/<name>.<hash>.<ext>`) and rewrites every reference. Run it after changing
CSS, JS, fonts or images and commit the output. `scripts/build-css.py` still does
the plain CSS minification on its own if that is all you need.

## File manifest

| File | Size | Purpose |
|------|------|---------|
| index.html | Home: hero, 4 service pillars, 3 packages + care plans, teardown proof, paid audit CTA, contact/audit form, footer |
| services.html, packages.html, case-studies.html, audit.html, about.html, contact.html, 404.html | Expanded 10-page site (ASH-16): shared header/footer/nav, per-page SEO, forms |
| privacy.html | 6.1 KB | Privacy policy (DPDP Act 2023 + GDPR-aware), cookie/local storage disclosure |
| terms.html | 5.3 KB | Terms of use: quotes, revisions, warranty, IP, liability, governing law |
| styles.css | 16.0 KB | Source design system (CSS custom properties), mobile-first, breakpoints 700 / 860 / 960 px |
| styles.min.css | 13.1 KB | Minified stylesheet produced by the build |
| styles.&lt;hash&gt;.min.css | - | Content-hashed stylesheet the pages actually load (immutable cache) |
| script.js | 12.6 KB | Nav toggle (ARIA), field-level form validation, Formspree/EmailJS sending, WhatsApp button, cookie consent + consent-gated GA4 with form_submit / whatsapp_click / audit_cta events |
| script.&lt;hash&gt;.js | - | Content-hashed copy of `script.js` the pages actually load |
| vercel.json | - | Security headers (CSP and friends), HSTS and cache policy |
| robots.txt | 70 B | Allow-all + sitemap pointer |
| sitemap.xml | 9 indexable URLs with `lastmod` (404 excluded) |
| assets/favicon.svg | 0.5 KB | Scalable favicon |
| assets/img/apple-touch-icon.png | 23 KB | 180x180 touch icon |
| assets/img/og-image.png | 119 KB | 1200x630 OpenGraph / WhatsApp PNG card image (`og:image`) |
| assets/img/og-image.webp | 21 KB | 1200x630 Twitter card WebP image (`twitter:image`) |
| assets/fonts/inter-var.woff2 | 38 KB | Self-hosted Inter (latin subset, variable) |
| assets/fonts/outfit-var.woff2 | 25 KB | Self-hosted Outfit (latin subset, variable) |
| scripts/build-css.py | - | Minifies styles.css |
| scripts/fingerprint.py | - | Builds the hashed CSS/JS/font/image files and rewrites the pages |
| scripts/dummy-form-endpoint.py | 1.8 KB | Local JSON endpoint for testing the lead forms (prints submissions) |

Shipped page weight (HTML + CSS + JS + fonts): roughly 105 KB uncompressed, one page,
no third-party requests.

## Content included (Foundation Pack v1)

- Core / Growth / Brand / Care service pillars, each with 3 bullet deliverables.
- Starter / Growth / Scale packages aligned with the pack scope: Starter includes blog/CMS,
  WhatsApp enquiry, GA4 + Search Console, 30-day bug warranty, training and handover;
  Growth states the monthly retainer (1-month minimum); Scale lists the dedicated owner,
  quarterly roadmap and QBR. Revision limits: 2 design, 2 build, 1 content round.
- Care plans (monthly hosting, maintenance, backups, monitoring, small content changes).
- Paid D2C Store & Growth Audit (fixed price: INR 10,000 + GST; 5-day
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

## Deployment, security headers and caching

The site is live on Vercel at https://webmaker.bond. `vercel.json` is the single
source of truth for response headers (before this, they existed only in the Vercel
dashboard, where nobody could review or restore them).

- **Security headers on every route:** `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
  `X-Frame-Options: DENY`.
- **HSTS:** `max-age=63072000; includeSubDomains`. All current and planned
  subdomains (apex, `app.`) are served by Vercel, which always redirects HTTP to
  HTTPS, so including subdomains is safe. `preload` is deliberately not set: it is
  slow to undo and needs a Board decision.
- **CSP:** `default-src 'self'; base-uri 'none'; object-src 'none';
  frame-ancestors 'none'; form-action 'self' mailto: https://api.web3forms.com; style-src 'self'`.
  `script-src` allows `'self'`, GA4 (`https://www.googletagmanager.com`) and the
  SHA-256 hash of the one identical inline snippet per page
  (`document.documentElement.classList.remove('no-js');`). JSON-LD blocks are data,
  not executable scripts, and are not subject to `script-src`.
  `connect-src` allows Web3Forms (`https://api.web3forms.com`), the same-origin `/api/contact` function, Formspree, EmailJS and GA4 once they are configured.
  There is no `'unsafe-inline'`: the 14 former inline `style` attributes were
  replaced with utility classes in `styles.css`.
- **Access-Control-Allow-Origin:** Vercel's static default is `*`; `vercel.json`
  overrides it with `https://webmaker.bond`. The site is same-origin, so nothing
  needs cross-origin read access. The only wildcard CORS in the repo was in the
  local test helper `scripts/dummy-form-endpoint.py`, now restricted to localhost
  origins.
- **Caching:** content-hashed CSS/JS/fonts/images are
  `public, max-age=31536000, immutable`; HTML stays
  `public, max-age=0, must-revalidate`. Unhashed sources remain in the repo for
  editing but are never referenced by a page.

**Release of record:** deploy only from a clean, tagged `main` commit and record
the deployed SHA on the launch ticket. At the ASH-52 review (18 Dec 2026) the live
site was serving `046fe82` while `main` was at `49b886d` - the live site lags the
repo until the next deploy.

After changing CSS, JS, fonts or images: run `python3 scripts/fingerprint.py`,
commit the output, and check every page under the CSP (no
`securitypolicyviolation` events, no console errors).

## Launch configuration (single place)

Everything is configured in the `CONFIG` object at the top of `script.js`.
No IDs are committed to the repo - the Board supplies the real values at launch.

| Key | Example | Effect |
|-----|---------|--------|
| `contactEmail` | `sales@webmaker.bond` | Contact links and form email fallback |
| `whatsappNumber` | `919876543210` | Shows the floating WhatsApp button (hidden while empty) |
| `formEndpoint` | `/api/contact` | Posts the form as JSON to the SMTP function (default); takes priority over EmailJS |
| `emailjsServiceId` / `emailjsTemplateId` / `emailjsPublicKey` | see below | Sends the form through EmailJS when `formEndpoint` is empty |
| `ga4Id` | `G-XXXXXXXXXX` | Loads GA4 only after cookie consent |

Form backend priority: Web3Forms (`<form action="https://api.web3forms.com/submit" method="POST">` + hidden `access_key`, active by default) -> `formEndpoint` (the SMTP function, Formspree or any JSON endpoint) -> EmailJS (if all three keys are set) -> prefilled email draft.

### Option A - Web3Forms (default, direct HTML + AJAX)

All three forms (`index.html`, `contact.html`, `audit.html`) post directly to
`https://api.web3forms.com/submit` with a hidden `access_key` input and Web3Forms'
`botcheck` honeypot. With JavaScript enabled, `script.js` validates fields inline
and submits via `fetch` (`Accept: application/json`, `FormData`) with dynamic
`subject` and `replyto`, falling back to a prefilled email draft + WhatsApp link
on error. Without JavaScript, the browser performs a standard HTML `POST` directly
to Web3Forms.

In the Web3Forms dashboard, enable **Domain Whitelist** and add `webmaker.bond`
(and `www.webmaker.bond` if used). `.env` / `.env.txt` stay ignored by Git.

### Option B - SMTP endpoint (alternative, api/contact.js)

The Vercel function `api/contact.js` validates the form, drops honeypot and
rate-limited submissions, and sends the lead to the company mailbox over SMTP.
Set these in **Vercel -> Project -> Settings -> Environment Variables** (never in
the repo):

| Variable | Required | Example | Notes |
|----------|----------|---------|-------|
| `SMTP_HOST` | yes | `smtp.zoho.in` | Mailbox provider's SMTP host |
| `SMTP_PORT` | no | `465` | Default 587; 465 means implicit TLS |
| `SMTP_USER` | yes | `sales@webmaker.bond` | Mailbox login |
| `SMTP_PASS` | yes | - | App password; store as a Vercel Secret |
| `SMTP_SECURE` | no | `true` | Defaults to true on port 465 |
| `CONTACT_TO` | no | `sales@webmaker.bond` | Where leads are delivered |
| `CONTACT_FROM` | no | `sales@webmaker.bond` | Envelope From; defaults to `SMTP_USER` |

`npm run test:contact` runs the function against an in-process SMTP server - no
credentials or network needed.

### Option C - Formspree (alternative)

1. Create an account at https://formspree.io and click **New form**; name it
   "Webmaker website".
2. Open the form's **Integration** tab and copy the endpoint
   (`https://formspree.io/f/xxxxxxxx`).
3. In Formspree, set the destination email to `sales@webmaker.bond` and confirm
   the verification email.
4. Paste the endpoint into `CONFIG.formEndpoint` (this replaces the default
   `/api/contact` SMTP function).
5. Optional hardening in the Formspree dashboard: restrict to the
   `webmaker.bond` domain, enable spam filtering, and set the destination
   email to `sales@webmaker.bond`. Formspree also drops submissions whose
   `_gotcha` honeypot field is filled.

### Option D - EmailJS (alternative)

1. Create an account at https://www.emailjs.com.
2. **Email Services -> Add New Service**: connect the mailbox (Gmail/Outlook or
   SMTP for `sales@webmaker.bond`); copy the **Service ID** into
   `CONFIG.emailjsServiceId`.
3. **Email Templates -> New template** with these variables:
   `from_name`, `from_email`, `website`, `interest`, `message`, `consent`,
   and optionally `phone`, `company`, `budget`, `ad_spend`, `whatsapp`.
   Set the "To email" to `sales@webmaker.bond`; copy the **Template ID** into
   `CONFIG.emailjsTemplateId`.
4. **Account -> General**: copy the **Public Key** into
   `CONFIG.emailjsPublicKey`.
5. Set `CONFIG.formEndpoint` to `''` (EmailJS is then the fallback backend).
6. If the dashboard has an allowed-origins setting, add `https://webmaker.bond`.

The site calls the EmailJS REST API directly (`/api/v1.0/email/send`), so no SDK
or build step is needed.

### Testing locally

The SMTP function has an automated test (real SMTP conversation against an
in-process server, no credentials, no network):

    npm install
    npm run test:contact

For the form UI itself, `scripts/dummy-form-endpoint.py` is a throwaway JSON
endpoint that prints every submission and answers `200 {"ok": true}`:

    cd /data/workspace/webmaker-site
    python3 -m http.server 8792 --bind 127.0.0.1          # terminal 1: the site
    python3 scripts/dummy-form-endpoint.py 8793           # terminal 2: dummy backend

Temporarily set `formEndpoint: 'http://127.0.0.1:8793/form'` in `script.js`, open
http://127.0.0.1:8792/contact.html, submit the form, and confirm the terminal 2
output shows the same fields. Revert `formEndpoint` to `/api/contact` afterwards.
The same works for `audit.html`.

### GA4 and Search Console

Gate: `CONFIG.ga4Id` stays empty until the privacy policy and terms are approved
by the Board and the Board's Google account supplies the real measurement ID. No
analytics script is loaded before that, and none loads before the visitor accepts
the cookie banner.

1. In https://analytics.google.com: **Admin -> Data streams -> Web**, add (or
   open) the stream for `webmaker.bond`.
2. Copy the **Measurement ID** (`G-XXXXXXXXXX`) into `CONFIG.ga4Id`.
3. Verify the domain in Google Search Console (DNS TXT or the HTML meta tag from
   the Board's Google account), then submit `sitemap.xml`.
4. Nothing loads before consent: the gtag snippet is injected only after the
   visitor accepts the cookie banner (local storage key `wm-consent-v1`).
5. Add `?ga_debug=1` to any page URL to send events to GA4 DebugView.

Events sent (only when GA4 is active):

| Event | Fires when | Parameters |
|-------|------------|------------|
| `form_submit` | The form was accepted by the backend | `form_id`, `form_name`, `send_method` (`web3forms`/`endpoint`/`emailjs`), `interest` |
| `whatsapp_click` | Any `wa.me` link was clicked | `link_url`, `page_path` |
| `audit_cta` | Any link to `audit.html` was clicked | `link_url`, `link_text`, `page_path` |

Mark `form_submit` as a conversion in GA4 (**Admin -> Events**) if lead volume
should be tracked as a key event. Custom parameters appear in reports only after
they are registered under **Admin -> Custom definitions**.

The site uses `https://webmaker.bond` and `sales@webmaker.bond` throughout;
confirm both with the Board before public launch.

## Verification performed (this round)

- ASH-41 lead capture, headless Chromium harness on a scratch copy with dummy IDs
  (no real Formspree/EmailJS/GA4 account touched), 25/25 checks:
  no GA request before consent and the gtag snippet injected only after consent;
  form submitted to a dummy JSON endpoint with all fields preserved;
  EmailJS REST payload carries service/template/public key and mapped template
  variables; `form_submit` (with `send_method` and `interest`), `whatsapp_click`
  and `audit_cta` events land in `dataLayer`; no page errors.
- `node --check script.js`: 0 syntax errors.
- `scripts/dummy-form-endpoint.py`: responds 200 with CORS headers to a real POST.

## Earlier verification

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

- **Real domain and email** - DECIDED 18 Dec 2026: `webmaker.bond` on the root domain
  (team vote 9-1), `sales@webmaker.bond` as the only public address, WhatsApp `+91 83035 11792`.
  The builder app moves to `app.webmaker.bond`.
- **Lead form backend** - DECIDED 18 Dec 2026: SMTP-backed endpoint to `sales@webmaker.bond`, all
  leads logged in one place. Implemented in `api/contact.js` (ASH-69); still needed from the Board:
  the SMTP host/user/password as Vercel environment variables. Until they are set the function
  returns 503 and the form opens a prefilled email draft (QA-02). Formspree/EmailJS remain as
  documented alternatives.
- **WhatsApp number** - configured (`918303511792` in `script.js`); the floating button is live on content pages.
- **GA4** - DECIDED 18 Dec 2026 (clean-ship plan): no analytics at launch; `CONFIG.ga4Id` stays empty
  until the domain serves our site, then the Board's Google account creates and verifies the property.
  Events (`form_submit`, `whatsapp_click`, `audit_cta`) are wired and fire once it is set.
- **GA4 property and Search Console** - need the real domain and account access (QA-11).
- **Legal wording** - privacy policy and terms are drafted and need CA/Board review before launch
  (QA-03). Interim constraint decided 18 Dec 2026: minimal form fields and no analytics cookies until
  privacy/terms are signed off.
- **Package prices** - "From" anchors are published (Starter INR 60,000; Growth INR 90,000 build
  + INR 45,000/mo retainer; Scale INR 2,50,000 onboarding + INR 1,50,000/mo retainer) per Board
  decision D6 (15 Dec 2026) and the D7 floors (16 Dec 2026). Delivery: Starter 4-6 weeks,
  Growth build 6-8 weeks, Scale first phase 6-12 weeks. Retainer minimum is 1 month. Starter scope is 8-10 pages (Board, 15 Dec 2026). Audit credit is 50% against a build signed within 30 days. Discounts: CEO ≤5%, Board above. Hosting is a separate annual line item from INR 8,000/year, never bundled into a retainer
  (QA-09 resolved 18 Dec 2026). GST: no GST is currently charged (ASH-32, 17 Dec 2026); 18% is a planning line only.
- Case studies are illustrative teardowns; replace with real published teardowns as they land.
- **Deployment** - DECIDED 18 Dec 2026: Vercel for prod + staging; the agency site serves on the root
  domain `webmaker.bond` and the existing builder app moves to `app.webmaker.bond`. The live site can lag
  the repo; see "Release of record" above. No deploy happens without Board approval; record the deployed
  SHA on the launch ticket.
---

* Dec 19: round logo favicon + hero logo image + SEO schema refresh.
