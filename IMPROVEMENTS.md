# 打磨记录 / Improvement log

## 首发（2026-12-31，对应 12308 首轮交付）

- 五镜纯函数 Canvas 逐帧渲染 + 确定性美术层 `polish(idx, t)`（暗角、片名、时间码、裁切角标、温控外环、对焦框、新品徽标、价格胶囊）。
- 自带 a11y（`:focus-visible`、`prefers-reduced-motion`、控件 tabIndex）、README 截图与已知边界、`ACCEPTANCE.md`、边界与稳定性断言。

## Round 2 · 美术与边界

- 咖啡机加压力仪表盘与指针、蒸汽棒、电源灯、油脂高光；s3 加温控刻度与萃取液流；s4 加 8 杯续航进度环；s5 加咖啡豆装饰。
- verify 追加 2 条边界/导出断言（79 → 81）；重拍 5 帧分镜与参考图并复验通过。
