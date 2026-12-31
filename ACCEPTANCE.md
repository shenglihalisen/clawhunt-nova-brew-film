# 验收自查 / Acceptance checklist · NOVA BREW 30 秒产品介绍片

场景：代码生成视频 · 产品介绍 · 专家（#03297） · 参考成品入口：`solution/index.html`

## 五条验收标准逐条对照

| 验收标准 | 对应物 | 自检方式 |
|---|---|---|
| 1. 四部分齐全，放一个目录/仓库 | `task/brief.md` · `inputs/` · `solution/` · `rubric.md` | 见 README 结构说明 |
| 2. 参考成品干净环境可运行、与需求逐条对应 | `solution/index.html`（零依赖、无外链、无外部字体/图片） | 双击打开，或 `cd solution && python -m http.server 8000` |
| 3. rubric 视觉/功能/定量各有可判定条件 | `rubric.md` 的 V1–V5 / F1–F6 / Q1–Q6 + 反向检查 | 每条对应 verify.py 断言名 |
| 4. 素材来源与授权（覆盖训练、允许改写） | `PROVENANCE.md` · `LICENSE`（MIT） | 无外部素材，品牌为虚构 |
| 5. 属指定场景与题型，不与其他单重复 | `task/brief.md` 首段写明场景与编号 | 便携咖啡机五镜产品片，与 #03295/#03296 独立 |

## 一键复验

```bash
python tools/verify.py    # 末行 ALL CHECKS PASSED (79/79)
```

## 内容深度（可核对的事实）

- 1280×720 Canvas 2D，30 000 ms，五镜（0 / 4200 / 10500 / 18000 / 24000 / 30000）
- 画面仅为 `drawFrame(t)` 的纯函数输出（无随机、无 Date.now、无 CSS 动画、无定时器）
- 5 张 1280×720 分镜参考帧与 `?clean=1&t=` 实拍逐帧相似度 ≥ 0.995
- 章节时间轴、缓动函数由 Python 独立复算一致；121 帧 `sceneIndexAt` 单调 + `drawAt` 全不抛错
- 确定性：两次加载同一时刻的截图 SHA-256 一致；导出当前帧 PNG；键盘与时间轴控制；a11y 与三档视口全检

## 已知边界

- 参考图只拍默认缩放下 1440×900 整页；5 张分镜帧为 `?clean=1` 的 1280×720 纯画面。
- 浏览器验证基于 Chromium 内核；未在 Safari / Firefox 上做逐像素比对。
- 文案与读数为虚构示例，不构成真实产品规格。
