#!/usr/bin/env python3
"""Fingerprint CSS, JS, fonts and images for immutable caching (ASH-54 / F20).

Writes:
  styles.<hash>.min.css   (minified from styles.css, fonts already rewritten)
  script.<hash>.js        (copy of script.js)
  assets/**: <name>.<hash>.<ext> next to the unhashed source file

and rewrites every reference in *.html and styles.css. The unhashed files stay
in the repo as sources; only hashed names are ever linked from a page.

Idempotent: run it as often as you like. Run it after editing styles.css,
script.js or anything under assets/, then commit the result:

    python3 scripts/fingerprint.py

Vercel then serves the hashed files with Cache-Control: immutable (vercel.json)
while HTML keeps must-revalidate.
"""
import hashlib
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
HASH_LEN = 8
HASH_RE = r"\.[0-9a-f]{%d}" % HASH_LEN
HTML = sorted(ROOT.glob("*.html"))
ASSET_DIRS = ("assets/fonts", "assets/img")


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:HASH_LEN]


def minify_css(src: str) -> str:
    """Same rules as the original scripts/build-css.py."""
    css = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{};:,>])\s*", r"\1", css)
    css = re.sub(r";}", "}", css)
    css = re.sub(r"\s*([>])\s*", r"\1", css)
    return css.replace(" @media", "@media").strip()


def logical_asset(path: pathlib.Path):
    """assets/fonts/inter-var.1a2b3c4d.woff2 -> (logical path, is_hashed)."""
    m = re.match(r"^(?P<stem>.+?)%s(?P<suffix>\.[^.]+)$" % HASH_RE, path.name)
    if m:
        return path.with_name(m.group("stem") + m.group("suffix")), True
    return path, False


def main() -> None:
    # 1. Assets: one hashed copy per logical file, stale copies removed.
    logical = {}
    for name in ASSET_DIRS + ("assets",):
        for p in sorted((ROOT / name).glob("*")):
            if p.is_file() and p.suffix in {".woff2", ".webp", ".png", ".svg"}:
                base, hashed = logical_asset(p)
                entry = logical.setdefault(base, {"source": None, "hashed": []})
                if hashed:
                    entry["hashed"].append(p)
                else:
                    entry["source"] = p

    asset_map = {}
    for base, entry in sorted(logical.items()):
        source = entry["source"] or entry["hashed"][0]
        target = base.with_name("%s.%s%s" % (base.stem, digest(source.read_bytes()), base.suffix))
        if source != target:
            target.write_bytes(source.read_bytes())
        for old in entry["hashed"]:
            if old != target:
                old.unlink()
        asset_map[base] = target

    for p in sorted(logical, key=lambda x: len(str(x)), reverse=True):
        target = asset_map[p].relative_to(ROOT)
        rel = p.relative_to(ROOT)
        pattern = re.compile(
            re.escape(rel.parent.as_posix()) + "/" + re.escape(rel.stem) + r"(?:%s)?" % HASH_RE + re.escape(rel.suffix))
        for f in HTML + [ROOT / "styles.css"]:
            text = f.read_text(encoding="utf-8")
            new = pattern.sub(target.as_posix(), text)
            if new != text:
                f.write_text(new, encoding="utf-8")

    # 2. CSS: minify (fonts are already rewritten) and fingerprint.
    css = minify_css((ROOT / "styles.css").read_text(encoding="utf-8")) + "\n"
    (ROOT / "styles.min.css").write_text(css, encoding="utf-8")
    css_name = "styles.%s.min.css" % digest(css.encode())
    (ROOT / css_name).write_text(css, encoding="utf-8")
    for old in ROOT.glob("styles.*.min.css"):
        if old.name != css_name:
            old.unlink()

    # 3. JS: fingerprint a copy of the source.
    js = (ROOT / "script.js").read_bytes()
    js_name = "script.%s.js" % digest(js)
    (ROOT / js_name).write_bytes(js)
    for old in ROOT.glob("script.*.js"):
        if old.name != js_name:
            old.unlink()

    # 4. Point every page at the current hashed CSS/JS.
    for f in HTML:
        text = f.read_text(encoding="utf-8")
        new = re.sub(r"styles(?:%s)?\.min\.css" % HASH_RE, css_name, text)
        new = re.sub(r"script(?:%s)?\.js" % HASH_RE, js_name, new)
        if new != text:
            f.write_text(new, encoding="utf-8")

    print("styles ->", css_name)
    print("script ->", js_name)
    for base in sorted(asset_map):
        print("%s -> %s" % (base.relative_to(ROOT), asset_map[base].relative_to(ROOT)))


if __name__ == "__main__":
    main()
