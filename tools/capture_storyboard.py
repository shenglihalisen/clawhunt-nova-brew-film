#!/usr/bin/env python
"""Capture inputs/storyboard/s1..s5.png (1280x720 clean frames) and
inputs/design/reference.png (1440x900 full page at t=7000).

    python tools/capture_storyboard.py
"""
import json
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from verify import Browser, serve, ROOT, DESIGN, PORT  # noqa: E402

STORY_DIR = os.path.join(ROOT, "inputs", "storyboard")


def main():
    os.makedirs(STORY_DIR, exist_ok=True)
    os.makedirs(DESIGN, exist_ok=True)
    tokens = json.load(open(os.path.join(ROOT, "inputs", "tokens.json"), encoding="utf-8"))
    srv = serve(ROOT, PORT)
    tmp = tempfile.mkdtemp(prefix="nova_capture_")
    b = Browser(tmp)
    base = f"http://127.0.0.1:{PORT}/solution/index.html"
    try:
        b.viewport(1280, 720)
        for fr in tokens["storyboard"]:
            b.go(f"{base}?clean=1&t={fr['t']}")
            out = os.path.join(STORY_DIR, fr["id"] + ".png")
            sha = b.shot(out)
            print("captured", out, "sha256=" + sha[:16])
        b.viewport(1440, 900)
        b.go(f"{base}?t=7000")
        out = os.path.join(DESIGN, "reference.png")
        sha = b.shot(out)
        print("captured", out, "sha256=" + sha[:16])
    finally:
        b.close()
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
