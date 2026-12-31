# 验收 Rubric · NOVA BREW 30 秒产品介绍片（12308）

> 每项均为可判定「是 / 否」的达标条件；一键复验 `python tools/verify.py`。

## 视觉 V1–V5

| ID | 判定条件 | 验证位置 |
|---|---|---|
| V1 | 1280×720 Canvas 2D 后备缓冲固定；外框含标题、播放/重置、速度、时间轴、分镜列表、导出按钮 | verify.py DOM checks |
| V2 | 五镜画面各有可辨识主体：NOVA 逐字标题、便携咖啡机与三条卖点、92°C 温控与读数、8 杯续航卡片、2×2 规格卡与 ¥899 | `inputs/storyboard/s1..s5.png` + verify.py 分镜比对 |
| V3 | 5 张 1280×720 分镜参考帧与 `?clean=1&t=` 实拍相似度 ≥ 0.995 | verify.py storyboard similarity |
| V4 | 1440×900 整页截图与 `inputs/design/reference.png` 相似度 ≥ 0.99 | verify.py reference similarity |
| V5 | 390 / 768 / 1440 三档视口无横向溢出 | verify.py viewport checks |

## 功能 F1–F6

| ID | 判定条件 | 验证位置 |
|---|---|---|
| F1 | 默认 `t=0` 暂停；`DURATION=30000`；`window.__app.chapters()` 与 tokens.json 五镜区间一致 | verify.py timeline checks |
| F2 | 播放/暂停/重置可用；时间轴到 12000 设置 `t=12000` 并暂停，场景标签为 `S3 · 萃取与温控`，时间码 `12.00 / 30.00 s` | verify.py interaction checks |
| F3 | 分镜按钮跳到对应起点（S5 = 24000）；速度 2×；`ArrowLeft` 回退 500 ms；`Space` 播放/暂停 | verify.py interaction checks |
| F4 | 导出当前帧 PNG 产出 `data:image/png` 且长度 > 20,000 字符，状态条出现「已导出帧」 | verify.py export checks |
| F5 | `?t=` 定格与上下界钳制（负数→0、超长→30000）；`?clean=1` 隐藏控件并按 1280×720 渲染；`?diag=1` 输出可解析诊断 JSON | verify.py URL / diag checks |
| F6 | 控制台错误 0；资源全部来自 `127.0.0.1`；`<html lang>` + viewport meta、无内联 onclick、控件 tabIndex ≥ 0、CSS `:focus-visible` 与 `prefers-reduced-motion` | verify.py console / a11y / markup checks |

## 定量 Q1–Q6

| ID | 判定条件 | 验证位置 |
|---|---|---|
| Q1 | `sceneIndexAt` 在 11 个边界/采样时刻与 Python 独立复算一致（0 / 4199 / 4200 / 10499 / 10500 / 17999 / 18000 / 23999 / 24000 / 29999 / 30000） | verify.py scene parity |
| Q2 | `easeOutCubic` / `easeInOutCubic` 在 7 个采样点与 Python 差 ≤ 1e-9 | verify.py easing parity |
| Q3 | 两次独立加载 `?clean=1&t=14000` 的 1280×720 截图 SHA-256 相同 | verify.py determinism |
| Q4 | 5 张分镜帧两两不同，且与 `?clean=1&t=` 实拍相似度 ≥ 0.995 | verify.py storyboard |
| Q5 | `sceneIndexAt` 在 121 帧（0–30000 step 250）单调不减，且 `drawAt(t)` 逐帧不抛错 | verify.py stability |
| Q6 | `python tools/verify.py` 末行 `ALL CHECKS PASSED (n/n)` | verification-evidence.json |

## 反向检查

- 若画面依赖随机数、`Date.now()`、CSS 动画或独立定时器，判否。
- 若任一参数来自外链字体、CDN、外部图片或第三方动画库，判否。
- 若参考图与参考成品截图不一致，或复验以假断言代替独立复算，判否。
