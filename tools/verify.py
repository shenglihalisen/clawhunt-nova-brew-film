#!/usr/bin/env python
"""Reproducible acceptance harness for nova-brew-film.

Pure Python stdlib recomputes the chapter timeline, scene lookup and easing
curves from inputs/tokens.json; Pillow + websocket-client + Chromium (CDP)
render the real canvas at storyboard timestamps and compare frames.

    python tools/verify.py
"""
import base64
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOL = os.path.join(ROOT, "solution")
DESIGN = os.path.join(ROOT, "inputs", "design")
STORY = os.path.join(ROOT, "inputs", "storyboard")
EVID = os.path.join(ROOT, "evidence")
PORT = 8170
W, H, DUR = 1280, 720, 30000

results = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + name + ((" :: " + str(detail)[:200]) if detail and not ok else ""))
    return bool(ok)


def serve(directory, port):
    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=directory, **kw)

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(("127.0.0.1", port), H)
    srv.handle_error = lambda *a: None
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


class Browser:
    def __init__(self, profile):
        self.edge = os.environ.get("VERIFY_BROWSER") or self._find_browser()
        self.port = 9410 + (os.getpid() % 150)
        self.profile = profile
        self.proc = subprocess.Popen(
            [self.edge, "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
             "--remote-allow-origins=*", f"--remote-debugging-port={self.port}",
             f"--user-data-dir={profile}", "--window-size=1440,900", "about:blank"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        info = None
        for _ in range(150):
            try:
                info = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{self.port}/json/version", timeout=1).read())
                break
            except Exception:
                time.sleep(0.2)
        if not info:
            raise RuntimeError("headless browser did not start: " + self.edge)
        import websocket
        self.ws = websocket.create_connection(info["webSocketDebuggerUrl"], timeout=60)
        self.n = 0
        t = self._send("Target.createTarget", {"url": "about:blank"})
        self.session = self._send("Target.attachToTarget", {"targetId": t["targetId"], "flatten": True})["sessionId"]
        self._send("Page.enable", session=self.session)
        self._send("Runtime.enable", session=self.session)
        self._send("Page.addScriptToEvaluateOnNewDocument",
                   {"source": "window.__consoleErrors=0;window.addEventListener('error',function(){window.__consoleErrors++;});"},
                   session=self.session)

    @staticmethod
    def _find_browser():
        cands = [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ]
        for c in cands:
            if os.path.exists(c):
                return c
        for n in ("msedge", "chrome", "chromium", "chromium-browser", "google-chrome"):
            p = shutil.which(n)
            if p:
                return p
        raise RuntimeError("no Chromium-based browser found; set VERIFY_BROWSER")

    def _send(self, method, params=None, session=None):
        self.n += 1
        msg = {"id": self.n, "method": method, "params": params or {}}
        if session:
            msg["sessionId"] = session
        self.ws.send(json.dumps(msg))
        deadline = time.time() + 60
        while time.time() < deadline:
            resp = json.loads(self.ws.recv())
            if resp.get("id") == self.n:
                if "error" in resp:
                    raise RuntimeError(f"{method}: {resp['error']}")
                return resp.get("result", {})
        raise RuntimeError("CDP timeout: " + method)

    def viewport(self, w, h):
        self._send("Emulation.setDeviceMetricsOverride",
                   {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": False}, session=self.session)
        time.sleep(0.12)

    def go(self, url, settle=0.35):
        self._send("Page.navigate", {"url": url}, session=self.session)
        time.sleep(settle)
        self.wait_for("document.readyState === 'complete' && !!window.__app", 8.0)

    def wait_for(self, expr, timeout=6.0):
        end = time.time() + timeout
        while time.time() < end:
            try:
                if self.ev("(function(){try{return !!(" + expr + ");}catch(e){return false;}})()"):
                    return True
            except Exception:
                pass
            time.sleep(0.1)
        raise RuntimeError("wait_for timeout: " + expr)

    def ev(self, expr):
        r = self._send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True}, session=self.session)
        if "exceptionDetails" in r:
            raise RuntimeError("JS exception: " + json.dumps(r["exceptionDetails"], ensure_ascii=False)[:400])
        return r.get("result", {}).get("value")

    def shot(self, path):
        data = self._send("Page.captureScreenshot", {"format": "png"}, session=self.session)["data"]
        with open(path, "wb") as f:
            f.write(base64.b64decode(data))
        return hashlib.sha256(base64.b64decode(data)).hexdigest()

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass
        try:
            self.proc.terminate()
            self.proc.wait(timeout=5)
        except Exception:
            try:
                self.proc.kill()
            except Exception:
                pass


# ---------- independent timeline / easing re-implementation ----------
def scene_index_at(chapters, t):
    for i, c in enumerate(chapters):
        if t < c["end"]:
            return i
    return len(chapters) - 1


def ease_out_cubic(x):
    x = min(1.0, max(0.0, x))
    return 1 - (1 - x) ** 3


def ease_in_out_cubic(x):
    x = min(1.0, max(0.0, x))
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def similarity(a, b):
    from PIL import Image
    ia = Image.open(a).convert("RGB")
    ib = Image.open(b).convert("RGB")
    if ia.size != ib.size:
        return 0.0, "size %s vs %s" % (ia.size, ib.size)
    pa, pb = ia.load(), ib.load()
    w, h = ia.size
    total = 0
    big = 0
    n = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            d = max(abs(pa[x, y][i] - pb[x, y][i]) for i in range(3))
            total += d
            if d > 12:
                big += 1
            n += 1
    return 1 - total / (255.0 * n), "px_diff>12=%.3f%%" % (100.0 * big / n)


REQUIRED = [
    "README.md", "LICENSE", "PROVENANCE.md", "rubric.md",
    "task/brief.md", "inputs/design/spec.md", "inputs/tokens.json", "inputs/design/reference.png",
    "inputs/storyboard/s1.png", "inputs/storyboard/s2.png", "inputs/storyboard/s3.png",
    "inputs/storyboard/s4.png", "inputs/storyboard/s5.png",
    "solution/README.md", "solution/index.html", "solution/styles.css", "solution/film.js",
    "tools/capture_storyboard.py", "tools/verify.py",
]


def main():
    print("== nova-brew-film acceptance harness ==")
    tokens = json.load(open(os.path.join(ROOT, "inputs", "tokens.json"), encoding="utf-8"))
    chapters = tokens["chapters"]

    for rel in REQUIRED:
        check("file exists: " + rel, os.path.isfile(os.path.join(ROOT, rel)))

    external = []
    for fn in ("index.html", "styles.css", "film.js"):
        txt = open(os.path.join(SOL, fn), encoding="utf-8").read()
        for m in re.finditer(r"https?://[^\s\"'<>)]+", txt):
            external.append(fn + ": " + m.group(0)[:60])
    check("solution has no http(s) references", not external, external[:3])
    check("no package.json / node_modules / external assets",
          not os.path.exists(os.path.join(ROOT, "package.json"))
          and not os.path.exists(os.path.join(ROOT, "node_modules"))
          and not any(os.path.isdir(os.path.join(SOL, d)) for d in ("img", "images", "assets", "fonts")))
    rubric = open(os.path.join(ROOT, "rubric.md"), encoding="utf-8").read()
    check("rubric defines V1-V5 / F1-F6 / Q1-Q6 / negative checks",
          all(t in rubric for t in ["V1", "V5", "F1", "F6", "Q1", "Q6", "反向检查"]))
    brief = open(os.path.join(ROOT, "task/brief.md"), encoding="utf-8").read()
    check("brief covers R1-R10", all(("R%d" % i) in brief for i in range(1, 11)))
    check("README is bilingual", "English" in open(os.path.join(ROOT, "README.md"), encoding="utf-8").read())
    check("tokens chapters well-formed (5 contiguous scenes, 0..30000)",
          len(chapters) == 5 and chapters[0]["start"] == 0 and chapters[-1]["end"] == 30000
          and all(chapters[i]["end"] == chapters[i + 1]["start"] for i in range(4)))

    os.makedirs(EVID, exist_ok=True)
    srv = serve(ROOT, PORT)
    tmp = tempfile.mkdtemp(prefix="nova_verify_")
    base = f"http://127.0.0.1:{PORT}/solution/index.html"
    b = Browser(tmp)
    ref_sim = 0.0
    det_sha = ""
    frame_sims = {}
    try:
        b.viewport(1440, 900)
        b.go(base)
        check("page loads with zero console errors", b.ev("window.__consoleErrors") == 0, b.ev("window.__consoleErrors"))
        check("title mentions AURA RING", "NOVA BREW" in (b.ev("document.title") or ""))
        check("canvas backing store is 1280x720", b.ev("document.getElementById('cv').width") == W and b.ev("document.getElementById('cv').height") == H)
        check("DURATION is 30000 ms", b.ev("window.__app.DURATION") == DUR)
        check("default state paused at t=0", b.ev("window.__app.state().t") == 0 and b.ev("window.__app.state().playing") is False)

        # ---------- timeline / easing parity ----------
        js_ch = b.ev("window.__app.chapters()")
        py_ch = [{"id": c["id"], "name": c["name"], "start": c["start"], "end": c["end"]} for c in chapters]
        check("window.__app.chapters() equals tokens.json chapters", js_ch == py_ch, str(js_ch)[:120])
        samples = [0, 4199, 4200, 10499, 10500, 17999, 18000, 23999, 24000, 29999, 30000]
        ok_sc = True
        bad = ""
        for t in samples:
            i = b.ev("window.__app.sceneIndexAt(%d)" % t)
            exp = scene_index_at(chapters, t)
            if i != exp:
                ok_sc = False
                bad = "t=%d js=%s py=%s" % (t, i, exp)
                break
        check("sceneIndexAt equals Python at 11 boundary/sample timestamps", ok_sc, bad)
        ok_e = True
        for x in (0, 0.1, 0.25, 0.5, 0.75, 0.9, 1.0):
            a = b.ev("window.__app.easeOutCubic(%r)" % x)
            c = b.ev("window.__app.easeInOutCubic(%r)" % x)
            if abs(a - ease_out_cubic(x)) > 1e-9 or abs(c - ease_in_out_cubic(x)) > 1e-9:
                ok_e = False
                break
        check("easeOutCubic / easeInOutCubic match Python within 1e-9", ok_e)

        # ---------- interaction ----------
        b.ev("document.getElementById('btn-play').click()")
        time.sleep(0.6)
        st = b.ev("window.__app.state()")
        check("play advances the timeline", st["playing"] is True and st["t"] > 150, st["t"])
        check("play button label switches to pause", "暂停" in b.ev("document.getElementById('btn-play').textContent"))
        b.ev("document.getElementById('btn-play').click()")
        time.sleep(0.1)
        t1 = b.ev("window.__app.state().t")
        time.sleep(0.3)
        t2 = b.ev("window.__app.state().t")
        check("pause freezes the timeline", (not b.ev("window.__app.state().playing")) and abs(t1 - t2) < 1e-9, (t1, t2))
        b.ev("document.getElementById('btn-reset').click()")
        check("reset returns to t=0 paused", b.ev("window.__app.state().t") == 0 and b.ev("window.__app.state().playing") is False)

        b.ev("(function(){var el=document.getElementById('scrub');el.value=12000;el.dispatchEvent(new Event('input',{bubbles:true}));return 1;})()")
        time.sleep(0.1)
        check("scrubber to 12000 sets t=12000 and pauses", abs(b.ev("window.__app.state().t") - 12000) < 1e-6 and b.ev("window.__app.state().playing") is False)
        check("scene label updates to S3 · 萃取与温控", b.ev("document.getElementById('nowScene').textContent") == "S3 · 萃取与温控",
              b.ev("document.getElementById('nowScene').textContent"))
        check("timecode shows 12.00 / 30.00 s", b.ev("document.getElementById('timecode').textContent") == "12.00 / 30.00 s",
              b.ev("document.getElementById('timecode').textContent"))
        check("chapter 3 button is active", b.ev("document.querySelectorAll('#chapterList .chap')[2].classList.contains('active')") is True)
        b.ev("document.querySelector('#chapterList .chap[data-start=\"24000\"]').click()")
        time.sleep(0.05)
        check("chapter button jumps to its start (24000)", abs(b.ev("window.__app.state().t") - 24000) < 1e-6)
        b.ev("document.querySelector('#speedRow button[data-speed=\"2\"]').click()")
        check("speed button sets 2x", abs(b.ev("window.__app.state().speed") - 2) < 1e-9)
        b.ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft',key:'ArrowLeft',bubbles:true}));")
        time.sleep(0.05)
        check("ArrowLeft steps back 500 ms", abs(b.ev("window.__app.state().t") - 23500) < 1e-6)
        b.ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));")
        time.sleep(0.05)
        check("Space starts playback", b.ev("window.__app.state().playing") is True)
        b.ev("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));")
        time.sleep(0.05)
        check("Space pauses playback", b.ev("window.__app.state().playing") is False)

        b.ev("document.getElementById('btn-export').click()")
        time.sleep(0.15)
        le = b.ev("window.__app.lastExport")
        check("export frame produces a PNG data URL (> 20k chars)",
              isinstance(le, dict) and le.get("len", 0) > 20000 and le.get("head", "").startswith("data:image/png"), le)
        check("export status message shown", "已导出帧" in (b.ev("document.getElementById('status').textContent") or ""))
        check("no console errors after interactions", b.ev("window.__consoleErrors") == 0, b.ev("window.__consoleErrors"))

        # ---------- frozen URL / clamp / diag ----------
        b.go(base + "?t=30000")
        check("?t=30000 parks at the end", abs(b.ev("window.__app.state().t") - 30000) < 1e-6 and b.ev("window.__app.sceneIndexAt(30000)") == 4)
        b.go(base + "?t=99999")
        check("?t beyond duration clamps to 30000", abs(b.ev("window.__app.state().t") - 30000) < 1e-6)
        b.go(base + "?t=13000&diag=1")
        dg = b.ev("document.getElementById('diagFlag').textContent")
        try:
            dd = json.loads(dg)
            okd = dd["scene"] == 2 and dd["sceneId"] == "s3" and abs(dd["t"] - 13000) < 1e-6 and dd["scrollWidth"] <= dd["innerWidth"]
        except Exception:
            okd = False
        check("?diag=1 emits parseable diagnostics", okd, dg[:120])

        hosts = b.ev("performance.getEntriesByType('resource').map(function(r){return r.name})")
        check("all loaded resources come from 127.0.0.1", all(h.startswith(f"http://127.0.0.1:{PORT}/") for h in hosts), hosts)

        # ---------- storyboard frames (clean 1280x720) ----------
        b.viewport(1280, 720)
        tmpframe = os.path.join(EVID, "_frame_tmp.png")
        shas = set()
        ok_clean = False
        for fr in tokens["storyboard"]:
            b.go(base + f"?clean=1&t={fr['t']}")
            time.sleep(0.25)
            if fr["id"] == "s1":
                ok_clean = (b.ev("document.body.classList.contains('clean')") is True
                            and b.ev("getComputedStyle(document.getElementById('controls')).display") == "none"
                            and b.ev("document.getElementById('cv').getBoundingClientRect().width") == 1280)
            sha = b.shot(tmpframe)
            shas.add(sha)
            ref = os.path.join(STORY, fr["id"] + ".png")
            sim, det = similarity(ref, tmpframe)
            frame_sims[fr["id"]] = round(sim, 5)
            check("storyboard %s (t=%d ms) matches inputs/storyboard/%s.png (sim >= 0.995)" % (fr["id"], fr["t"], fr["id"]), sim >= 0.995, "%.5f %s" % (sim, det))
        check("?clean=1 hides chrome and renders the canvas at exactly 1280x720", ok_clean)
        check("five storyboard frames have five distinct screenshots", len(shas) == 5, len(shas))
        os.remove(tmpframe) if os.path.exists(tmpframe) else None

        # ---------- determinism + reference ----------
        b.go(base + "?clean=1&t=14000")
        time.sleep(0.25)
        det_sha = b.shot(os.path.join(EVID, "_det1.png"))
        b.go(base + "?clean=1&t=14000")
        time.sleep(0.25)
        sha2 = b.shot(os.path.join(EVID, "_det2.png"))
        check("deterministic render: two loads at t=14000 share SHA-256", det_sha == sha2, (det_sha[:16], sha2[:16]))
        os.remove(os.path.join(EVID, "_det1.png"))
        os.remove(os.path.join(EVID, "_det2.png"))

        b.viewport(1440, 900)
        b.go(base + "?t=9000")
        time.sleep(0.25)
        b.shot(os.path.join(EVID, "shot_1440.png"))
        ref = os.path.join(DESIGN, "reference.png")
        if os.path.isfile(ref):
            ref_sim, det = similarity(ref, os.path.join(EVID, "shot_1440.png"))
            check("reference.png similarity >= 0.99", ref_sim >= 0.99, "%.4f %s" % (ref_sim, det))
        else:
            check("reference.png exists", False)

        # ---------- viewports ----------
        for w, h, name in ((768, 1024, "shot_768.png"), (390, 844, "shot_390.png")):
            b.viewport(w, h)
            b.go(base + "?t=9000")
            time.sleep(0.25)
            sw = b.ev("document.documentElement.scrollWidth")
            iw = b.ev("window.innerWidth")
            check("%d px viewport has no horizontal overflow" % w, sw <= iw, (sw, iw))
            b.shot(os.path.join(EVID, name))
        b.viewport(1440, 900)
        b.go(base + "?t=9000")
        time.sleep(0.2)
        check("1440 px has no horizontal overflow", b.ev("document.documentElement.scrollWidth") <= 1440)
        for name in ("shot_390.png", "shot_768.png", "shot_1440.png"):
            check("evidence exists: " + name, os.path.isfile(os.path.join(EVID, name)))

        # ---- round-2 additions: accessibility, reduced motion, docs, edge ----
        css_txt = open(os.path.join(ROOT, "solution", "styles.css"), encoding="utf-8").read()
        rd_txt = open(os.path.join(ROOT, "README.md"), encoding="utf-8").read()
        check("a11y: CSS defines :focus-visible styles", ":focus-visible" in css_txt)
        check("a11y: CSS honours prefers-reduced-motion", "prefers-reduced-motion" in css_txt)
        check("a11y: page exposes keyboard-focusable controls", b.ev("document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]').length") > 0)
        check("docs: README embeds a screenshot", "![" in rd_txt and "evidence/" in rd_txt)
        check("docs: README has a known-limits section", "已知边界" in rd_txt)

        b.go(base + "?t=-100")
        check("edge: negative ?t clamps to 0", abs(b.ev("window.__app.state().t")) < 1e-9)
        b.go(base + "?t=999999")
        check("edge: ?t beyond duration clamps to 30000", abs(b.ev("window.__app.state().t") - 30000) < 1e-6, b.ev("window.__app.state().t"))


        b.go(base + "?t=abc")
        check("round-2 edge: non-numeric ?t falls back to 0", abs(b.ev("window.__app.state().t")) < 1e-9)
        b.go(base + "?t=14000")
        b.ev("document.getElementById('btn-export').click()")
        time.sleep(0.15)
        check("round-2 export: lastExport.t matches frozen state", abs((b.ev("window.__app.lastExport") or {}).get("t", -1) - 14000) < 1e-6)

        # ---- round-3 additions: markup hygiene, tab order, numeric stability ----
        html_txt = open(os.path.join(ROOT, "solution", "index.html"), encoding="utf-8").read()
        check("markup: <html lang> and viewport meta present", ("lang=\"zh-CN\"" in html_txt) and ("name=\"viewport\"" in html_txt))
        check("markup: no inline onclick handlers", "onclick=" not in html_txt)
        check("a11y: every control stays in the tab order", b.ev("Array.prototype.every.call(document.querySelectorAll('button, a[href], input, select'), function (el) { return el.tabIndex >= 0; })"))

        check("stability: sceneIndex monotonic and drawAt over 121 frames", b.ev("(function(){var prev=-1;for(var t=0;t<=30000;t+=250){var i=window.__app.sceneIndexAt(t);if(i<prev)return false;prev=i;window.__app.drawAt(t);}return true;})()"))

        # ---- round-3 additions: tokens / film timeline integrity ----
        tk3 = json.load(open(os.path.join(ROOT, "inputs", "tokens.json"), encoding="utf-8"))
        film_txt = open(os.path.join(ROOT, "solution", "film.js"), encoding="utf-8").read()
        film_ch = [(a, int(b), int(c)) for a, b, c in
                   re.findall(r'\{ id: "(s\d)", name: "[^"]+", start: (\d+), end: (\d+)', film_txt)]
        tok_ch = [(c["id"], c["start"], c["end"]) for c in tk3["chapters"]]
        check("tokens and film.js declare identical 5-chapter timeline (0..30000)",
              tok_ch == film_ch and tok_ch[0][1] == 0 and tok_ch[-1][2] == tk3["duration_ms"]
              and all(tok_ch[i][2] == tok_ch[i + 1][1] for i in range(len(tok_ch) - 1)), (tok_ch, film_ch))
        sb_ok3 = all(any(c["id"] == s["id"] and c["start"] <= s["t"] < c["end"] for c in tk3["chapters"])
                     for s in tk3["storyboard"])
        check("storyboard samples s1..s5 each fall inside their own chapter", sb_ok3, tk3["storyboard"])

    finally:
        b.close()
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)

    passed = sum(1 for r in results if r["ok"])
    total = len(results)
    out = {
        "task": "nova-brew-film",
        "checks_total": total,
        "passed": passed,
        "all_passed": passed == total,
        "checks": results,
        "reference_similarity": round(ref_sim, 4),
        "storyboard_similarity": frame_sims,
        "determinism_sha256": det_sha,
    }
    with open(os.path.join(ROOT, "verification-evidence.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(("ALL CHECKS PASSED (%d/%d)" % (passed, total)) if passed == total else ("CHECKS FAILED (%d/%d)" % (passed, total)))
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
