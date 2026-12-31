# 参考成品实现对照 / Reference Implementation Map

| 原始需求 | 实现位置 |
|---|---|
| R1 1280×720 / 30 s / 五镜分镜 | `index.html` `<canvas id="cv" width="1280" height="720">`；`film.js` `W/H/DUR`、`CHAPTERS` |
| R2 纯函数渲染 `drawFrame(t)` 与 `sceneIndexAt(t)` | `film.js` `drawFrame()`、`sceneIndexAt()`、`drawS1..drawS5()`、`drawBrewer()`、`polish()` |
| R3 分镜淡入 / 淡出 | `drawFrame()` 中 `fin`（320 ms）与 `tail`（260 ms 背景遮罩） |
| R4 开场（NOVA 字母、下划线、副标、底注、角标） | `drawS1()`、`polish()` idx 0 |
| R5 产品亮相（咖啡机、三条卖点、两枚胶囊） | `drawS2()`、`drawBrewer()` |
| R6 萃取与温控（光晕、92°C、温控曲线、三枚读数） | `drawS3()`、`polish()` idx 2 |
| R7 续航与随行（8 杯卡片、随行胶囊、对焦框） | `drawS4()`、`polish()` idx 3 |
| R8 参数与售价（2×2 规格卡、¥899、现已开售、徽标） | `drawS5()`、`polish()` idx 4 |
| R9 控件、时间轴、分镜面板、键盘、导出、URL 参数 | `#btn-play` `#btn-reset` `#scrub` `#speedRow` `#chapterList` `#btn-export`、`keydown`、`URLSearchParams`、`window.__app` |
| R10 交付结构 / 授权 | 仓库根 `README.md`、`rubric.md`、`PROVENANCE.md`、`ACCEPTANCE.md`、`LICENSE`、`tools/`、`evidence/` |

## 运行

直接双击打开 `index.html`，或在 `solution/` 目录执行 `python -m http.server 8000`。
URL：`?t=14000` 定格、`?clean=1` 纯净 1280×720 帧、`?diag=1` 诊断。
