# Plan: Add 1200×630 PNG Fallback for `og:image` (WhatsApp / Meta Compatibility)

## Context
All 11 HTML pages on `https://webmaker.bond/` currently set both `og:image` and `twitter:image` to `https://webmaker.bond/assets/img/og-image.907773a8.webp` with `og:image:type="image/webp"`. Because Meta's OpenGraph specification and WhatsApp's preview crawler officially support JPEG/GIF/PNG (and can silently drop WebP thumbnails), we need a 1200×630 PNG (`<= 300 KB`) of the same Webmaker logo preview for `og:image` while keeping the lightweight `.webp` (`20.9 KB`) for `twitter:image` (X supports WebP).

---

## Implementation Plan

### 1. Generate Optimized 1200×630 PNG from `assets/img/og-image.webp`
- Convert the existing `assets/img/og-image.webp` (1200×630 Webmaker logo card with champagne hairlines) to `assets/img/og-image.png` via Pillow:
  - Keep exact `1200×630` dimensions and RGB mode.
  - Save with PNG optimization (`optimize=True, compress_level=9`); if lossless PNG exceeds 300 KB due to the smooth radial studio gradient, apply lossless-looking palette/quantization or high-compression optimization so the final `assets/img/og-image.png` is strictly `<= 300 KB` (comfortably below WhatsApp's 600 KB cap) while visually identical.
- Keep `assets/img/og-image.webp` as the source for `twitter:image`.
- Run the existing `python scripts/fingerprint.py` (already supports `*.png` and `*.webp` under `assets/img/`) to generate the content-hashed `assets/img/og-image.<png_hash>.png` file. No changes needed to `scripts/fingerprint.py`.

### 2. Update OpenGraph & Twitter Meta Tags Across All 11 HTML Pages
Update the `<head>` meta block across all 11 HTML pages (`index.html`, `case-studies.html`, `about.html`, `services.html`, `packages.html`, `blog.html`, `audit.html`, `contact.html`, `privacy.html`, `terms.html`, `404.html`) using the new hashed PNG for `og:image` and the existing hashed WebP for `twitter:image`:

```html
<meta property="og:image" content="https://webmaker.bond/assets/img/og-image.<png_hash>.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Webmaker Digital Solutions logo">
<meta name="twitter:image" content="https://webmaker.bond/assets/img/og-image.907773a8.webp">
```

- Ensure `og:image:type` is `image/png` on every page (matching the actual `.png` file).
- Add missing `og:image:alt` and `twitter:image` tags on `privacy.html`, `terms.html`, and `404.html` for consistency across all pages.
- Clean up lines where `<link rel="preload" ...>` is concatenated on the same line after `twitter:image` in interior pages.
- Update `README.md` asset inventory table to document both `assets/img/og-image.png` (OpenGraph / WhatsApp PNG) and `assets/img/og-image.webp` (Twitter card WebP).

### 3. Commit, Push & Production Verification
- Commit and push to `origin/main` (`https://github.com/bitcodeAShishcloud/webmaker.git`) so Vercel deploys automatically to `https://webmaker.bond/`.

---

## Critical Files to Modify
- **Assets (generated + fingerprinted):**
  - `assets/img/og-image.png` and `assets/img/og-image.<png_hash>.png` (new)
  - `assets/img/og-image.webp` and `assets/img/og-image.907773a8.webp` (retained for `twitter:image`)
- **HTML pages (pattern update across all 11 pages):**
  - `index.html`, `case-studies.html`, `about.html`, `services.html`, `packages.html`, `blog.html`, `audit.html`, `contact.html`, `privacy.html`, `terms.html`, `404.html`
- **Docs:**
  - `README.md` (asset table entry)

---

## Verification
1. **Image quality & limits:** Visually inspect `assets/img/og-image.png` with `Read` to verify the 3D `WM + Web Maker` logo, studio blend, and champagne bars match `og-image.webp`; verify dimensions `1200×630`, valid PNG signature, and size `<= 300 KB`.
2. **Markup & local check:** Verify all 11 HTML pages reference `og-image.<png_hash>.png` (`og:image:type="image/png"`) and `og-image.907773a8.webp` (`twitter:image`), 0 console/CSP errors on `http://localhost:8792/`, and `npm run test:contact` passes.
3. **Live Vercel & HTTP check:** Confirm Vercel deployment reaches `● Ready`, then fetch all live pages on `https://webmaker.bond/` and verify:
   - `og:image` URL returns HTTP `200`, `Content-Type: image/png`, `1200×630`, `<= 300 KB`.
   - `twitter:image` URL returns HTTP `200`, `Content-Type: image/webp`.
4. **Social cache refresh guidance:** After deploy, note the cache-refresh steps for Facebook Sharing Debugger ("Scrape Again"), LinkedIn Post Inspector, and WhatsApp (`https://webmaker.bond/?v=3` to bypass WhatsApp's cached preview immediately).