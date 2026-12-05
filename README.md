# 家练 · 家庭训练日志

两个人、一副可调哑铃（2–12.5 kg）的家庭健身记录应用。

- **老婆**：久坐办公，目标是改善体态；每周一、三、五训练。
- **我**：有健身房经验，在家维持，侧重手臂与肩；不固定星期，按 A→B→C 轮换。

数据默认存在本机（localStorage），配置 Supabase 后两台手机实时同步。

## 训练计划

每人都分 A / B / C 三场：热身 → 5–6 个正式动作 → 放松拉伸。
采用**双重渐进**：每个动作有次数区间，所有组都达到上限后下次加重一档；
12.5 kg 到顶后改为加次数、放慢离心、底部停顿（详见应用内「计划」页）。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:5173/home-fitness/
npm run build    # 产物在 dist/
npx vitest run   # 单元测试（渐进逻辑）
npm run lint
```

## 部署（GitHub Pages）

1. 仓库 → **Settings → Pages → Source 选 "GitHub Actions"**。
2. push 到 `main`，`.github/workflows/deploy.yml` 自动构建发布到
   `https://<用户名>.github.io/home-fitness/`。

## 云同步（可选）

不同步可跳过本节，应用完整可用。

1. 到 [supabase.com](https://supabase.com) 创建免费项目。
2. Dashboard → **SQL Editor**，粘贴并执行 `supabase/schema.sql`。
3. **Authentication → Users → Add user**：创建家庭共享账号（邮箱+密码）；
   然后在 **Sign In / Providers** 里关闭 "Allow new users to sign up"。
4. **Project Settings → API** 复制 `Project URL` 和 `anon public` key。
5. 仓库 → **Settings → Secrets and variables → Actions**，新增：
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon key
   （建空 secret 也行，会自动回到本地模式。）
6. 本地开发则复制 `.env.example` 为 `.env.local` 填入同样的值。
7. 重新部署后，在两台手机上用同一账号登录即可同步。

同步策略：本地为源，outbox 先推后拉，按 `updated_at` 最后写入获胜（删除标记同样比较时间）。

## 动作图片

`public/exercises/` 的示范照片来自
[free-exercise-db](https://github.com/yuhonas/free-exercise-db)（Unlicense，公有领域）。
「鸟狗式」与「靠墙天使」为应用内置的手绘 SVG 动画。
