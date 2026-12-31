# 打磨记录 / Improvement log

## 首发（2026-12-31，对应 12308 首轮交付）

- 五镜纯函数 Canvas 逐帧渲染 + 确定性美术层 `polish(idx, t)`（暗角、片名、时间码、裁切角标、温控外环、对焦框、新品徽标、价格胶囊）。
- 自带 a11y（`:focus-visible`、`prefers-reduced-motion`、控件 tabIndex）、README 截图与已知边界、`ACCEPTANCE.md`、边界与稳定性断言。

## Round 2 · 美术与边界

- 咖啡机加压力仪表盘与指针、蒸汽棒、电源灯、油脂高光；s3 加温控刻度与萃取液流；s4 加 8 杯续航进度环；s5 加咖啡豆装饰。
- verify 追加 2 条边界/导出断言（79 → 81）；重拍 5 帧分镜与参考图并复验通过。

## Round 3 · 时间轴数据完整性

- verify 新增 2 条断言：`inputs/tokens.json` 与 `solution/film.js` 的五段时间轴逐项一致且无缝铺满 0..30000 ms；5 个分镜采样点各自落在所属章节区间内。81 → 83，全过。
- 文档实测数同步为 83/83；画面与参考图未改动（reference 相似度 0.9997）。

