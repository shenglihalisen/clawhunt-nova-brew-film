(function () {
  "use strict";

  var W = 1280, H = 720, DUR = 30000;
  var COL = {
    bg: "#0d0a08", panel: "#1a130e", text: "#f4ead8", muted: "#9c8a78",
    accent: "#e8a857", accent2: "#6fd1b4", line: "#33271e", dark: "#16100c"
  };
  var CHAPTERS = [
    { id: "s1", name: "开场", start: 0, end: 4200, headline: "NOVA", sub: "把咖啡馆装进口袋" },
    { id: "s2", name: "产品亮相", start: 4200, end: 10500, headline: "NOVA BREW", sub: "18 bar 便携浓缩咖啡机" },
    { id: "s3", name: "萃取与温控", start: 10500, end: 18000, headline: "92°C 恒温萃取", sub: "18 bar · 25 s 预热" },
    { id: "s4", name: "续航与随行", start: 18000, end: 24000, headline: "一杯接一杯", sub: "8 杯续航 · 280 g" },
    { id: "s5", name: "参数与售价", start: 24000, end: 30000, headline: "NOVA BREW", sub: "¥899 · 现已开售" }
  ];

  var cv = document.getElementById("cv");
  var ctx = cv.getContext("2d");

  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function seg(t, a, b) { return clamp01((t - a) / (b - a)); }
  function easeOutCubic(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(x) {
    x = clamp01(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function rgba(hex, a) {
    var h = hex.replace("#", "");
    return "rgba(" + parseInt(h.substr(0, 2), 16) + "," + parseInt(h.substr(2, 2), 16) + "," + parseInt(h.substr(4, 2), 16) + "," + a + ")";
  }
  function sceneIndexAt(t) {
    for (var i = 0; i < CHAPTERS.length; i++) if (t < CHAPTERS[i].end) return i;
    return CHAPTERS.length - 1;
  }
  function sceneAt(t) { return CHAPTERS[sceneIndexAt(t)]; }

  function text(str, x, y, size, weight, color, alpha, align, spacing) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = weight + " " + size + "px 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif";
    if (spacing && "letterSpacing" in ctx) ctx.letterSpacing = spacing + "px";
    ctx.fillText(str, x, y);
    ctx.restore();
  }
  function sceneTag(idx) { text("0" + (idx + 1) + " / 05", 1200, 64, 16, "400", COL.muted, 0.9, "right"); }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- scene 1: brand opening ----------
  function drawS1(t) {
    var g = easeOutCubic(seg(t, 0, 1200));
    ctx.save();
    ctx.strokeStyle = rgba(COL.line, 0.9 * g); ctx.lineWidth = 1;
    for (var x = 80; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (var y = 80; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    var glow = ctx.createRadialGradient(640, 320, 20, 640, 320, 520);
    glow.addColorStop(0, rgba(COL.accent, 0.18 * g)); glow.addColorStop(1, rgba(COL.accent, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    var letters = ["N", "O", "V", "A"];
    for (var i = 0; i < 4; i++) {
      var lp = easeOutCubic(seg(t, 300 + i * 110, 900 + i * 110));
      if (lp > 0) text(letters[i], 640 + (i - 1.5) * 112, 350 + (1 - lp) * 26, 128, "700", COL.text, lp, "center");
    }
    var ul = easeOutCubic(seg(t, 1500, 2300));
    if (ul > 0) {
      ctx.save(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(640 - 130 * ul, 400); ctx.lineTo(640 + 130 * ul, 400); ctx.stroke(); ctx.restore();
    }
    text("把咖啡馆装进口袋", 640, 466, 34, "400", COL.text, easeOutCubic(seg(t, 1900, 2800)) * 0.92, "center");
    text("2026 PORTABLE ESPRESSO · 30 s", 640, 640, 15, "400", COL.muted, easeOutCubic(seg(t, 2800, 3600)), "center");
  }

  // ---------- brewer drawing ----------
  function drawBrewer(cx, cy, s, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(cx, cy); ctx.scale(s, s);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath(); ctx.ellipse(0, 128, 84, 14, 0, 0, Math.PI * 2); ctx.fill();
    // body
    var bg = ctx.createLinearGradient(-62, -110, 62, 110);
    bg.addColorStop(0, "#3a2a1e"); bg.addColorStop(0.45, "#231911"); bg.addColorStop(1, "#120c08");
    ctx.fillStyle = bg; ctx.strokeStyle = rgba(COL.accent, 0.55); ctx.lineWidth = 2;
    roundRect(-62, -108, 124, 218, 24); ctx.fill(); ctx.stroke();
    // cap
    ctx.fillStyle = rgba(COL.accent, 0.85); roundRect(-52, -124, 104, 22, 9); ctx.fill();
    // brand plate
    ctx.fillStyle = rgba(COL.text, 0.75); ctx.font = "700 13px 'Microsoft YaHei', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText("NOVA", 0, -54);
    // group head + spout
    ctx.fillStyle = "#0e0a07"; ctx.strokeStyle = rgba(COL.accent, 0.7); ctx.lineWidth = 1.5;
    roundRect(-26, 10, 52, 28, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COL.accent; ctx.fillRect(-8, 38, 16, 10);
    // portafilter handle
    ctx.strokeStyle = rgba(COL.accent2, 0.9); ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(26, 24); ctx.lineTo(96, 24); ctx.stroke();
    // espresso cup
    ctx.fillStyle = rgba(COL.text, 0.92); roundRect(-26, 62, 52, 42, 6); ctx.fill();
    ctx.fillStyle = "#5b3220"; roundRect(-20, 66, 40, 8, 3); ctx.fill();
    // cup tray
    ctx.fillStyle = "#2a1f17"; roundRect(-42, 104, 84, 8, 4); ctx.fill();
    // pressure gauge + needle
    ctx.fillStyle = "#0d0a08"; ctx.strokeStyle = rgba(COL.accent, 0.8); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, -12, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = COL.accent2; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, -19); ctx.stroke();
    ctx.fillStyle = COL.accent2; ctx.beginPath(); ctx.arc(0, -12, 2, 0, Math.PI * 2); ctx.fill();
    // power LED
    ctx.fillStyle = COL.accent2; ctx.beginPath(); ctx.arc(42, -84, 2.5, 0, Math.PI * 2); ctx.fill();
    // steam wand
    ctx.strokeStyle = rgba(COL.text, 0.45); ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(56, -40); ctx.lineTo(74, -18); ctx.lineTo(74, 36); ctx.stroke();
    // crema highlight
    ctx.fillStyle = rgba(COL.accent, 0.8); roundRect(-16, 68, 32, 3, 1.5); ctx.fill();
    // highlight
    ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-50, -92); ctx.lineTo(-50, 78); ctx.stroke();
    ctx.restore();
  }

  function drawS2(t) {
    sceneTag(1);
    text("NOVA BREW", 96, 238, 20, "700", COL.accent, easeOutCubic(seg(t, 4400, 5300)), "left", 3);
    text("掌心的", 96, 318, 54, "700", COL.text, easeOutCubic(seg(t, 4500, 5400)), "left");
    text("18 bar 浓缩", 96, 388, 54, "700", COL.text, easeOutCubic(seg(t, 4650, 5550)), "left");
    ctx.save(); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(96, 420); ctx.lineTo(520, 420); ctx.stroke(); ctx.restore();
    var rows = [["18 bar 稳定萃取压力", 5300], ["280 g 铝合金机身", 5800], ["USB-C 自加热", 6300]];
    for (var r = 0; r < rows.length; r++) {
      var p = easeOutCubic(seg(t, rows[r][1], rows[r][1] + 600));
      if (p > 0) {
        ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COL.accent2;
        ctx.beginPath(); ctx.arc(102, 470 + r * 50 + (1 - p) * 8, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        text(rows[r][0], 120, 477 + r * 50 + (1 - p) * 8, 24, "400", COL.text, p, "left");
      }
    }
    var sl = easeOutCubic(seg(t, 4200, 5200));
    drawBrewer(1000 + (1 - sl) * 160, 340, 1.0, sl);
    var p1 = easeOutCubic(seg(t, 5700, 6400));
    if (p1 > 0) {
      ctx.save(); ctx.globalAlpha = p1; ctx.fillStyle = rgba(COL.panel, 0.95); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
      roundRect(630, 520, 150, 40, 20); ctx.fill(); ctx.stroke(); ctx.restore();
      text("18 bar", 705, 546, 18, "700", COL.accent, p1, "center");
    }
    var p2 = easeOutCubic(seg(t, 6200, 6900));
    if (p2 > 0) {
      ctx.save(); ctx.globalAlpha = p2; ctx.fillStyle = rgba(COL.panel, 0.95); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
      roundRect(810, 520, 150, 40, 20); ctx.fill(); ctx.stroke(); ctx.restore();
      text("280 g", 885, 546, 18, "700", COL.accent2, p2, "center");
    }
  }

  // ---------- scene 3: extraction & temperature ----------
  function drawS3(t) {
    sceneTag(2);
    var gl = easeOutCubic(seg(t, 10500, 11700));
    ctx.save();
    var grad = ctx.createRadialGradient(640, 360, 40, 640, 360, 720);
    grad.addColorStop(0, rgba(COL.accent, 0.24 * gl));
    grad.addColorStop(0.5, rgba(COL.accent, 0.07 * gl));
    grad.addColorStop(1, rgba(COL.accent, 0));
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    for (var k = 0; k < 3; k++) {
      var pr = ((t / 900 + k / 3) % 1);
      ctx.save(); ctx.globalAlpha = (1 - pr) * 0.35 * gl; ctx.strokeStyle = COL.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(640, 360, 120 + pr * 260, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    var p1 = easeOutCubic(seg(t, 10700, 11800));
    text("92°C", 640, 330 + (1 - p1) * 30, 150, "700", COL.text, p1, "center");
    text("PID 恒温萃取", 640, 408, 38, "400", COL.accent, easeOutCubic(seg(t, 11500, 12600)), "center");
    // temperature ramp curve
    var cp = easeOutCubic(seg(t, 12000, 13800));
    if (cp > 0) {
      ctx.save(); ctx.globalAlpha = cp * 0.9; ctx.strokeStyle = COL.accent2; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      ctx.beginPath();
      var n = Math.floor(60 * cp);
      for (var j = 0; j <= n; j++) {
        var xx = 390 + j * 8;
        var u = j / 60;
        var yy = 472 - 46 * (1 - Math.exp(-5 * u));
        if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke(); ctx.restore();
    }
    var chips = ["18 bar 压力", "25 s 预热", "30 ml 浓缩"];
    for (var i = 0; i < 3; i++) {
      var chip = easeOutCubic(seg(t, 12800 + i * 450, 13500 + i * 450));
      if (chip > 0) {
        var cx = 320 + i * 320;
        ctx.save(); ctx.globalAlpha = chip; ctx.fillStyle = rgba(COL.panel, 0.92); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
        roundRect(cx - 135, 520 + (1 - chip) * 12, 270, 52, 26); ctx.fill(); ctx.stroke(); ctx.restore();
        text(chips[i], cx, 553 + (1 - chip) * 12, 21, "400", COL.text, chip, "center");
      }
    }
  }

  // ---------- scene 4: battery & portability ----------
  function drawS4(t) {
    sceneTag(3);
    text("随行能量 · 8 杯续航", 640, 96, 42, "700", COL.text, easeOutCubic(seg(t, 18200, 19100)), "center");
    var bx = 300, by = 230;
    for (var i = 0; i < 8; i++) {
      var p = easeOutCubic(seg(t, 18800 + i * 140, 19800 + i * 140));
      var row = Math.floor(i / 4), col = i % 4;
      var cx = bx + col * 170, cy = by + row * 150;
      ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = rgba(COL.panel, 0.92); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
      roundRect(cx - 54, cy - 42 + (1 - p) * 10, 108, 84, 12); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalAlpha = p;
      ctx.fillStyle = rgba(COL.text, 0.9); roundRect(cx - 18, cy - 24 + (1 - p) * 10, 36, 34, 5); ctx.fill();
      ctx.fillStyle = "#5b3220"; roundRect(cx - 14, cy - 20 + (1 - p) * 10, 28, 6, 2); ctx.fill();
      ctx.restore();
      text("0" + (i + 1), cx, cy + 30 + (1 - p) * 10, 13, "400", COL.muted, p, "center");
    }
    var sp = easeOutCubic(seg(t, 20800, 21800));
    if (sp > 0) {
      ctx.save(); ctx.globalAlpha = sp;
      ctx.strokeStyle = COL.accent2; ctx.lineWidth = 2;
      roundRect(390, 570, 500, 44, 22); ctx.stroke(); ctx.restore();
      text("折叠手柄 · 280 g · 可登机随身带", 640, 598, 20, "400", COL.accent2, sp, "center");
    }
  }

  // ---------- scene 5: specs + price ----------
  function drawS5(t) {
    sceneTag(4);
    text("NOVA BREW", 640, 150, 54, "700", COL.text, easeOutCubic(seg(t, 24000, 24900)), "center");
    text("参数与售价", 640, 196, 22, "400", COL.muted, easeOutCubic(seg(t, 24300, 25200)), "center");
    var cells = [
      ["18 bar", "萃取压力", 320, 280], ["92°C", "PID 恒温", 960, 280],
      ["280 g", "铝合金机身", 320, 380], ["8 杯", "单次充电续航", 960, 380]
    ];
    for (var i = 0; i < cells.length; i++) {
      var cp = easeOutCubic(seg(t, 24500 + i * 220, 25300 + i * 220));
      if (cp > 0) {
        ctx.save(); ctx.globalAlpha = cp; ctx.fillStyle = rgba(COL.panel, 0.9); ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
        roundRect(cells[i][2] - 190, cells[i][3] - 52 + (1 - cp) * 10, 380, 88, 16); ctx.fill(); ctx.stroke(); ctx.restore();
        text(cells[i][0], cells[i][2], cells[i][3] + (1 - cp) * 10, 36, "700", COL.text, cp, "center");
        text(cells[i][1], cells[i][2], cells[i][3] + 26 + (1 - cp) * 10, 16, "400", COL.muted, cp, "center");
      }
    }
    var pp = easeOutCubic(seg(t, 26000, 26900));
    text("¥899", 640, 580, 72, "700", COL.accent, pp, "center");
    text("现已开售", 640, 636, 24, "400", COL.accent2, easeOutCubic(seg(t, 26700, 27600)), "center", 4);
    text("NOVA", 640, 682, 14, "400", COL.muted, easeOutCubic(seg(t, 27000, 27800)) * 0.8, "center", 6);
  }

  // ---------- art pass (deterministic, depends only on t) ----------
  function polish(idx, t) {
    var vg = ctx.createRadialGradient(640, 360, 300, 640, 360, 820);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.44)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    text("NOVA BREW · 2026 PRODUCT FILM", 64, 40, 11, "400", COL.muted, 0.62, "left", 2);
    var sec = t / 1000, mm = Math.floor(sec / 60), ss = sec - mm * 60;
    var tc = "00:" + (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss.toFixed(1) + " / 00:30.0";
    text(tc, 1216, 688, 11, "400", COL.muted, 0.62, "right", 1);
    if (idx === 0) {
      ctx.save(); ctx.globalAlpha = 0.5 * easeOutCubic(seg(t, 200, 1500)); ctx.strokeStyle = COL.muted; ctx.lineWidth = 1.5;
      var m = 38, L = 18;
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (c) {
        ctx.beginPath(); ctx.moveTo(c[0] + c[2] * L, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * L); ctx.stroke();
      });
      ctx.restore();
    } else if (idx === 2) {
      var a3 = easeOutCubic(seg(t, 11200, 12400));
      if (a3 > 0) {
        ctx.save(); ctx.globalAlpha = a3 * 0.45; ctx.strokeStyle = COL.accent; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(640, 300, 312, -0.34, 0.34); ctx.stroke();
        ctx.beginPath(); ctx.arc(640, 300, 312, Math.PI - 0.34, Math.PI + 0.34); ctx.stroke();
        ctx.restore();
      }
      // temperature scale ticks + extraction stream
      var st3 = easeOutCubic(seg(t, 12200, 13200));
      if (st3 > 0) {
        ctx.save(); ctx.globalAlpha = st3 * 0.7; ctx.strokeStyle = COL.accent2; ctx.lineWidth = 1.5;
        for (var q = 0; q < 11; q++) {
          var ty = 174 + q * 10;
          ctx.beginPath(); ctx.moveTo(236, ty); ctx.lineTo(q % 5 === 0 ? 254 : 246, ty); ctx.stroke();
        }
        ctx.strokeStyle = rgba(COL.accent, 0.8); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(640, 410); ctx.lineTo(640, 486); ctx.stroke();
        ctx.restore();
      }
    } else if (idx === 3) {
      var ring = easeOutCubic(seg(t, 19000, 20800));
      if (ring > 0) {
        ctx.save(); ctx.globalAlpha = ring * 0.6; ctx.strokeStyle = COL.accent2; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(640, 380, 250, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (t - 18000) / 6000); ctx.stroke();
        ctx.restore();
      }
      var a4 = easeOutCubic(seg(t, 18000, 18800));
      if (a4 > 0) {
        ctx.save(); ctx.globalAlpha = a4 * 0.9; ctx.strokeStyle = COL.accent; ctx.lineWidth = 2;
        var L2 = 22, x1 = 200, x2 = 1080, y1 = 170, y2 = 530;
        [[x1, y1, 1, 1], [x2, y1, -1, 1], [x2, y2, -1, -1], [x1, y2, 1, -1]].forEach(function (c) {
          ctx.beginPath(); ctx.moveTo(c[0] + c[2] * L2, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * L2); ctx.stroke();
        });
        ctx.restore();
      }
    } else if (idx === 4) {
      var a5 = easeOutCubic(seg(t, 24200, 25000));
      if (a5 > 0) {
        ctx.save(); ctx.globalAlpha = a5; ctx.fillStyle = rgba(COL.accent, 0.12); ctx.strokeStyle = rgba(COL.accent, 0.55); ctx.lineWidth = 1;
        roundRect(640 - 72, 56, 144, 30, 15); ctx.fill(); ctx.stroke(); ctx.restore();
        text("新品首发 · 2026", 640, 76, 13, "400", COL.accent, a5, "center", 2);
      }
      var pp2 = easeOutCubic(seg(t, 26700, 27600));
      if (pp2 > 0) {
        ctx.save(); ctx.globalAlpha = pp2; ctx.strokeStyle = rgba(COL.accent2, 0.65); ctx.lineWidth = 1.5;
        roundRect(640 - 112, 602, 224, 50, 25); ctx.stroke(); ctx.restore();
      }
      var beans = easeOutCubic(seg(t, 27000, 28200));
      if (beans > 0) {
        ctx.save(); ctx.globalAlpha = beans * 0.45; ctx.fillStyle = COL.accent;
        [[120, 240], [1160, 220], [180, 600], [1100, 580]].forEach(function (b, bi) {
          ctx.save(); ctx.translate(b[0], b[1]); ctx.rotate(0.4 + bi * 0.5);
          ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COL.bg; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
          ctx.restore();
        });
        ctx.restore();
      }
    }
  }

  var SCENES = [drawS1, drawS2, drawS3, drawS4, drawS5];

  function drawFrame(t) {
    t = Math.max(0, Math.min(DUR, t));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    var idx = sceneIndexAt(t);
    var sc = CHAPTERS[idx];
    var fin = idx === 0 ? 1 : easeOutCubic(seg(t, sc.start, sc.start + 320));
    ctx.save();
    ctx.globalAlpha = fin;
    SCENES[idx](t);
    polish(idx, t);
    ctx.restore();
    var tail = easeOutCubic(seg(t, sc.end - 260, sc.end));
    if (tail > 0.001) {
      ctx.save(); ctx.globalAlpha = tail; ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    return idx;
  }

  // ---------- state / UI ----------
  var q = new URLSearchParams(location.search);
  var S = { t: 0, playing: false, speed: 1, clean: q.get("clean") === "1" };
  var freezeT = q.has("t") ? parseFloat(q.get("t")) : null;
  if (freezeT !== null && isFinite(freezeT)) { S.t = Math.max(0, Math.min(DUR, freezeT)); S.playing = false; }
  if (S.clean) document.body.classList.add("clean");
  function $(id) { return document.getElementById(id); }

  function buildChapters() {
    var ol = $("chapterList");
    for (var i = 0; i < CHAPTERS.length; i++) {
      (function (i) {
        var c = CHAPTERS[i], li = document.createElement("li"), b = document.createElement("button");
        b.className = "chap"; b.setAttribute("data-start", String(c.start)); b.setAttribute("data-id", c.id);
        b.innerHTML = '<span class="no">0' + (i + 1) + '</span><span class="nm">' + c.name + '</span><span class="tm">' + (c.start / 1000).toFixed(1) + '–' + (c.end / 1000).toFixed(1) + ' s</span>';
        b.addEventListener("click", function () { setTime(c.start); });
        li.appendChild(b); ol.appendChild(li);
      })(i);
    }
  }

  function updateChrome() {
    var idx = sceneIndexAt(S.t);
    $("timecode").textContent = (S.t / 1000).toFixed(2) + " / 30.00 s";
    $("scrub").value = String(Math.round(S.t));
    $("btn-play").textContent = S.playing ? "⏸ 暂停" : "▶ 播放";
    $("nowScene").textContent = CHAPTERS[idx].id.toUpperCase() + " · " + CHAPTERS[idx].name;
    var btns = document.querySelectorAll("#chapterList .chap");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", i === idx);
    var sp = document.querySelectorAll("#speedRow button");
    for (var j = 0; j < sp.length; j++) sp[j].classList.toggle("active", parseFloat(sp[j].getAttribute("data-speed")) === S.speed);
    syncDiag();
  }
  function frame() { drawFrame(S.t); updateChrome(); }
  var last = 0;
  function setTime(t) { S.t = Math.max(0, Math.min(DUR, t)); S.playing = false; last = 0; frame(); }
  function togglePlay() { if (!S.playing && S.t >= DUR) S.t = 0; S.playing = !S.playing; last = 0; frame(); }
  function tick(ts) {
    if (S.playing) {
      if (!last) last = ts;
      var dt = Math.min(120, ts - last); last = ts;
      S.t += dt * S.speed;
      if (S.t >= DUR) { S.t = DUR; S.playing = false; }
      drawFrame(S.t); updateChrome();
    } else last = 0;
    window.requestAnimationFrame(tick);
  }

  $("btn-play").addEventListener("click", togglePlay);
  $("btn-reset").addEventListener("click", function () { setTime(0); });
  $("scrub").addEventListener("input", function () { setTime(parseFloat($("scrub").value) || 0); });
  Array.prototype.forEach.call(document.querySelectorAll("#speedRow button"), function (b) {
    b.addEventListener("click", function () { S.speed = parseFloat(b.getAttribute("data-speed")); updateChrome(); });
  });
  $("btn-export").addEventListener("click", function () {
    var url = cv.toDataURL("image/png");
    window.__app.lastExport = { t: S.t, len: url.length, head: url.slice(0, 30) };
    try {
      var a = document.createElement("a"); a.href = url;
      a.download = "aura-frame-" + String(Math.round(S.t)).padStart(5, "0") + ".png";
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {}
    $("status").textContent = "已导出帧 t=" + Math.round(S.t) + " ms（PNG，" + url.length + " 字符）";
  });
  window.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" && e.target.type !== "range") return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    else if (e.code === "ArrowLeft") { e.preventDefault(); setTime(S.t - 500); }
    else if (e.code === "ArrowRight") { e.preventDefault(); setTime(S.t + 500); }
  });

  function diag() {
    return { t: S.t, playing: S.playing, speed: S.speed, scene: sceneIndexAt(S.t), sceneId: CHAPTERS[sceneIndexAt(S.t)].id,
      clean: S.clean, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, errors: window.__consoleErrors || 0 };
  }
  function syncDiag() { if (q.get("diag") === "1" && $("diagFlag")) $("diagFlag").textContent = JSON.stringify(diag()); }

  window.__app = {
    ready: true, W: W, H: H, DURATION: DUR,
    chapters: function () { return CHAPTERS.map(function (c) { return { id: c.id, name: c.name, start: c.start, end: c.end }; }); },
    sceneIndexAt: sceneIndexAt,
    sceneAt: function (t) { var c = sceneAt(t); return { id: c.id, name: c.name, start: c.start, end: c.end }; },
    easeOutCubic: easeOutCubic, easeInOutCubic: easeInOutCubic,
    state: function () { return { t: S.t, playing: S.playing, speed: S.speed, clean: S.clean }; },
    setTime: setTime, setSpeed: function (s) { S.speed = s; updateChrome(); },
    play: function () { if (!S.playing) togglePlay(); }, pause: function () { if (S.playing) togglePlay(); },
    drawAt: function (t) { drawFrame(t); }, pngAt: function (t) { drawFrame(t); return cv.toDataURL("image/png").length; },
    recordSupported: !!(window.MediaRecorder && cv.captureStream), diag: diag, lastExport: null
  };

  buildChapters(); drawFrame(S.t); updateChrome();
  window.requestAnimationFrame(tick);
})();
