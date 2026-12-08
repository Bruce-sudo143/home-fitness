# 家练 · 家庭训练日志

两个人、一副可调哑铃（2–12.5 kg）的家庭健身记录应用。

- **老婆**：久坐办公，目标是改善体态；每周一、三、五训练。
- **我**：有健身房经验，在家维持，侧重手臂与肩；不固定星期，按 A→B→C 轮换。

数据默认存在本机（localStorage），配置 Supabase 后，多个设备可以用同一家庭账号同步。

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
4. 从 **Connect** 复制 `Project URL`，在 **Project Settings → API Keys** 复制 `Publishable key`（旧项目的 `anon public` key 也可用）。
5. 仓库 → **Settings → Secrets and variables → Actions**，新增：
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = Publishable key 或 anon public key
   （建空 secret 也行，会自动回到本地模式。）
6. 本地开发则复制 `.env.example` 为 `.env.local` 填入同样的值。
7. 重新部署后，在各设备上用同一账号登录即可同步。

应用在登录、保存、恢复联网和手动点击「立即同步」时尝试同步。先分页拉取并合并，再上传待同步项。记录与删除标记都按 `updated_at` 决定新旧，上传失败的修改仍会保留在待同步队列。

已有 Supabase 项目请在 SQL Editor 运行 [同步保护迁移](supabase/migrations/20261205_preserve_newer_rows.sql)，以防多台设备并发上传时旧记录覆盖新记录。首次建表执行 `supabase/schema.sql` 即已包含此保护。

从设置页导入备份时，会先校验再按记录更新时间合并，保留现有待同步修改。

## 动作示范与休息计时

动作详情和训练页可以查看示范。所有示范（包括原本只在 YouTube 上的动作，以及靠墙天使、鸟狗式）都已转成站内轻量 MP4（`public/videos/demo/`，360p、20fps、无音轨、faststart，单个不超过约 800KB），不需要访问 YouTube。点击播放只播一遍，播完可点「再看一遍」。农夫行走和世界最伟大拉伸只截取了原片里的示范段落。

国内直连 GitHub Pages 很慢，所以播放时会同时向站内地址和 jsDelivr 镜像（`gcore` / `testingcf` / `cdn.jsdelivr.net`，指向本仓库 `main` 分支）请求，谁先响应用谁，并显示下载进度；只有下载停滞时才提示重试。看过的视频存在浏览器 Cache Storage（`exercise-videos-v1`），进入训练页会在后台依次下载本场的示范，设置页可以一键下载全部视频离线使用。视频不再放进 Service Worker 预缓存，避免首次打开时后台下载大量数据。改了仓库名时记得同步修改 `src/lib/demoMedia.ts` 里的 `VIDEO_MIRRORS`。

原动作封面来自 [free-exercise-db](https://github.com/yuhonas/free-exercise-db)，该素材库公开提供静态图。独立示范片源包括 [StrengthLog](https://www.strengthlog.com/exercise-directory/)（允许非商业使用并需链接来源，其连续示范转为 MP4）、[Workout Free Videos](https://github.com/namnq/workout-free-videos)（CC0 原版 MP4），以及链接原作者的 YouTube 示范。

训练页每次勾选完成一组后，按该动作的计划休息秒数自动倒计时。支持加 15 秒、跳过，以及在刷新后继续未到期的计时。
