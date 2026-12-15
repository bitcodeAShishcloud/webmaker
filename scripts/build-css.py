#!/usr/bin/env python3
"""Minify styles.css into styles.min.css (no dependencies).

Usage: python3 scripts/build-css.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / "styles.css").read_text(encoding="utf-8")

css = re.sub(r"/\*.*?\*/", "", src, flags=re.S)          # comments
css = re.sub(r"\s+", " ", css)                            # collapse whitespace
css = re.sub(r"\s*([{};:,>])\s*", r"\1", css)             # space around structural tokens
css = re.sub(r";}", "}", css)                             # last semicolon
css = re.sub(r"\s*([>])\s*", r"\1", css)
css = css.replace(" @media", "@media").strip()

(ROOT / "styles.min.css").write_text(css + "\n", encoding="utf-8")
print(f"styles.min.css written: {len(css)} bytes (source {len(src)})")
