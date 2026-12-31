# NOVA BREW · 30 秒产品介绍片（Canvas 2D 逐帧）

![首屏截图](evidence/shot_1440.png)

![768px](evidence/shot_768.png) · ![390px](evidence/shot_390.png)

> 逐条验收自查：[ACCEPTANCE.md](ACCEPTANCE.md)

给虚构的「NOVA BREW 便携浓缩咖啡机」做的一支 30 秒产品片。没有实拍素材，也没有动画库——整支片子是 `drawFrame(t)` 在 1280×720 画布上一帧一帧画出来的。给定 `t`（毫秒）一定得到同一帧，所以能定格、能抽帧、能逐帧比对。

## 怎么播

双击 `solution/index.html`，或者 `cd solution && python -m http.server 8000`。

- `?t=14000`：定格到 14 秒，不自动播放
- `?clean=1`：只看画面，1280×720 原尺寸（分镜参考帧就是这么截的）
- `?diag=1`：页脚输出诊断 JSON

## 里面有什么

- `task/brief.md` —— 需求书（三轮：分镜与确定性 → 五镜画面 → 控制与交付）
- `inputs/tokens.json` —— 颜色、5 个分镜的起止时间、分镜采样点、缓动定义与产品规格
- `inputs/design/spec.md` —— 每个分镜的动画参数；`inputs/design/reference.png` 是 1440×900 整页截图
- `inputs/storyboard/s1..s5.png` —— 5 张 1280×720 分镜参考帧
- `solution/` —— `index.html` + `styles.css` + `film.js`（原生 JS，Canvas 2D，无依赖）
- `rubric.md`、`ACCEPTANCE.md`、`tools/verify.py`

## 五镜

| # | 时间 | 内容 |
|---|---|---|
| 1 | 0–4.2 s | 网格底纹与金色光晕，`NOVA` 四字逐个上浮，下划线与「把咖啡馆装进口袋」出现 |
| 2 | 4.2–10.5 s | 咖啡机从右滑入（机身、冲煮头、手柄、浓缩杯），左侧三条卖点与 `18 bar` / `280 g` 胶囊 |
| 3 | 10.5–18 s | 金色径向光晕与波纹，`92°C` 大字、温控爬升曲线，18 bar / 25 s / 30 ml 三枚读数 |
| 4 | 18–24 s | 2×4 共 8 张浓缩杯卡片、折叠手柄与 8 杯续航胶囊，琥珀对焦框 |
| 5 | 24–30 s | 2×2 规格卡、`¥899`、「现已开售」与「新品首发 · 2026」徽标 |

## 实测

| 项 | 结果 |
|---|---|
| `python tools/verify.py` | ALL CHECKS PASSED (81/81) |
| 5 张分镜帧 vs `?clean=1&t=` 实拍 | 相似度全部 ≥ 0.995 |
| 时间轴 / 缓动 Python 复算 | `sceneIndexAt` 11 个边界采样点一致；缓动差 < 1e-9 |
| 确定性截图 | 两次独立加载同一时刻 SHA-256 一致（见 `verification-evidence.json`） |
| 390 / 768 / 1440 视口 | 无横向滚动 |

## 几个取舍

- 五镜时间轴全部写在 `tokens.json`，`drawFrame(t)` 不读时钟也不读随机数；想核对某一帧只需 `?t=毫秒`，市场部可以按帧号复现。
- 机身、仪表、蒸汽棒与萃取液流都是 Canvas 路径手绘，没有外部图片或字体，因此确定性截图可逐像素比对。
- 美术层 `polish(idx,t)` 与内容层分离：加暗角、时间码、装饰时不必改主动画参数，原有 121 帧稳定性断言照样通过。

## 说明

- 画面只依赖 `t`：不用随机数、`Date.now()`、CSS 动画或定时器。`sceneIndexAt(t)` 按 tokens 区间取镜，`t ≥ 30000` 停末镜。
- 缓动只有两条：easeOutCubic 和 easeInOutCubic，参数写在 spec 里。
- 分镜之间：320 ms 淡入，260 ms 背景遮罩淡出。

## 已知边界

- 参考图只拍默认缩放下 1440×900 整页；5 张分镜帧为 `?clean=1` 的 1280×720 纯画面。
- 浏览器验证基于 Chromium 内核；未在 Safari / Firefox 上做逐像素比对。
- 文案与读数为虚构示例，不构成真实产品规格。

## 授权

MIT。片中文字、分镜、代码、参考帧均为原创；NOVA BREW 是虚构产品。详见 `PROVENANCE.md`。

---

**English.** NOVA BREW is a 30-second product film for a fictional portable espresso maker, drawn frame by frame on a 1280×720 Canvas 2D by one pure `drawFrame(t)` function — five scenes (opening, brewer reveal, 92°C extraction and temperature curve, 8-cup battery life, specs and price), no randomness, nothing time-dependent outside `t`. `?t=` freezes any millisecond, `?clean=1` gives the raw 1280×720 frame, and `python tools/verify.py` compares the five storyboard stills pixel-wise, checks the timeline against an independent Python recomputation, and asserts deterministic rendering. MIT.
