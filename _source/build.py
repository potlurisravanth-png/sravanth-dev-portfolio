#!/usr/bin/env python3
"""Builds the Deepfake Defender and Secure File-Sharing pages from their sources here.

    python3 _source/build.py

The homepage and the other project pages are edited directly.
"""
import math
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent

ROOT = HERE.parent


def audio_path():
    pts = []
    for i in range(0, 1001, 4):
        t = i / 1000
        env = 0.35 + 0.65 * abs(math.sin(t * 9.5)) * (0.6 + 0.4 * math.sin(t * 31))
        a = 18 * env * math.sin(i * 0.9) + 3 * math.sin(i * 2.7)
        pts.append((i, 23 + a))
    return "M" + "L".join(f"{x} {y:.1f}" for x, y in pts)


def build_projects():
    """Deepfake Defender and Secure File-Sharing are assembled from _source;
    the other two project pages are edited directly."""
    df = (HERE / "deepfake.src.html").read_text(encoding="utf-8")
    strip = (HERE / "strip.svg").read_text(encoding="utf-8")
    # tools that copy SVG files may embed provenance metadata; it does not belong inline
    strip = re.sub(r"<metadata>.*?</metadata>", "", strip, flags=re.S)
    strip = re.sub(r'\s+xmlns:c2pa="[^"]*"', "", strip)
    df = (df.replace("<!--@strip-->", strip)
            .replace("<!--@wave-->", (HERE / "wave.txt").read_text(encoding="utf-8"))
            .replace("<!--@audio-->", audio_path()))
    sf = (HERE / "secure.src.html").read_text(encoding="utf-8")
    cells = []
    for r in range(6):
        for c in range(8):
            if (r, c) == (2, 3):
                cells.append('<div class="box box--open"><div class="box__inside"><i class="doc"></i></div>'
                             '<div class="door door--swing"><i class="key"></i><i class="hinge"></i></div></div>')
            else:
                cells.append('<div class="box"><div class="door"><i class="key"></i><i class="hinge"></i></div></div>')
    sf = sf.replace("<!--@vault-->", "".join(cells))
    for name, html in (("deepfake-defender", df), ("secure-file-sharing", sf)):
        if "<!--@" in html:
            raise SystemExit(f"unreplaced marker in {name}")
        (ROOT / "projects" / name / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build_projects()
