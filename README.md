# KMP 移动端（H5 / 微信小程序）

基于 `uni-app`（Vue 3 + TypeScript + Vite + Pinia）构建，采用 KMP UI 2.0 设计体系，先交付 **H5**，并保留微信小程序完整跨端适配能力。

## 快速开始

```bash
pnpm install
# H5 开发（默认代理 /api -> http://127.0.0.1:8080）
pnpm dev:h5
# H5 生产构建
pnpm build:h5
# 类型检查
pnpm type-check
# 微信小程序开发/构建
pnpm dev:mp-weixin
pnpm build:mp-weixin
```

## 关联文档

- 需求规格：[PRD_V1.0.md](../docs/mobile/PRD_V1.0.md)
- UI 设计与交接：[UI_DESIGN_V1.0.md](../docs/mobile/UI_DESIGN_V1.0.md)
- 后端增量契约：[mobile-v1-draft.md](../docs/backend/api/mobile-v1-draft.md)
