# 家练

Vite 6 + React 19 + TypeScript + plain CSS。路由用 HashRouter（GitHub Pages）。

## 命令

- `npm install` — 安装依赖
- `npm run dev` — 开发服务器（/home-fitness/）
- `npm run build` — `tsc -b && vite build`
- `npm run preview` — 预览构建产物
- `npx vitest run` — 单元测试（src/lib/progression.test.ts）
- `npm run lint` — ESLint

## 结构

- `src/data/` — 动作库与训练计划（内容即数据，勿随意改训练内容）
- `src/lib/` — 类型、localStorage 仓库、Supabase 同步、渐进逻辑
- `src/components/` — ExerciseDemo（双帧/SVG 示范动画）、Layout、表单小组件
- `src/pages/` — 今日/训练中/动作库/记录/进度/身体/计划/设置
- `supabase/schema.sql` — 云端建表 + RLS
- `.github/workflows/deploy.yml` — Pages 部署

## 约定

- 全部 UI 文案为简体中文。
- 配色变量在 `src/index.css` :root；老婆=赤陶 #C4512F，我=深靛 #28324F。
- 实体带 `updated_at` + `deleted` tombstone，LWW 合并。
- 无 Supabase 环境变量时完整本地可用，不要假设云端存在。
