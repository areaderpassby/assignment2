# 提交指南（中文）

这份清单对应你截图里的 **Assignment 2 Part B — Final Submission**：最终项目需要公开在 GitHub、能通过 GitHub Pages 在线游玩，并在 Canvas 提交视频讲解、commit URL、Pages URL；如果 Part A 的设计文档仍需要提交，也请一并上传 PDF。

## 0. 已经帮你准备好的部分

- 完整可玩的游戏：**Lumenfall — The Last Greenhouse**，源代码在 `src/`。
- 随机地图、欢迎页、DOM 游戏界面、键盘 + 触屏 + 文字命令、全屏切换、图形素材、CSS 动画、物品合成、战斗、胜负判定、自动存档和继续游戏。
- `tests/` 下 11 个测试文件，共 125 个测试。
- ESLint 检查；课程提供的 `eslint.config.mjs` 未改动，当前 0 error / 0 warning。
- `.github/workflows/static.yml`：push 到 `main` 后自动运行 lint、测试、503 个种子的可通关性检查，然后发布 `src/` 到 GitHub Pages。
- 设计说明：[DESIGN.md](DESIGN.md) 与可直接提交的 4 页 PDF：[Lumenfall-Design-Document.pdf](Lumenfall-Design-Document.pdf)。
- 视频讲解提纲：[VIDEO_WALKTHROUGH.md](VIDEO_WALKTHROUGH.md)，按作业要求的顺序和 10–20 分钟时长设计。

**不能由自动化代替、必须你本人完成的三件事：**

1. 用你的 GitHub 账号创建公开仓库并 push。
2. 在 GitHub 仓库设置里启用 GitHub Pages（Source 选 GitHub Actions）并确认在线可玩。
3. 由你本人出镜/出声录制 10–20 分钟视频；姓名、课程信息和反思部分必须真实填写，不能照读而不理解。

## 1. 本地最后检查（约 2 分钟）

在项目目录（包含 `package.json` 的文件夹）打开 PowerShell：

```powershell
node --version          # 建议 Node.js 20 或更新；本项目在 Node 24.22.0 验证
npm install
npm test                # 应为 11 个测试文件、125 个测试全部通过
npm run lint            # 应无任何输出/错误（exit code 0）
npm run test:seeds      # 应为 runs 503、failureCount 0
npm run dev             # 打开 http://127.0.0.1:4173/
```

浏览器验收时至少做一次：

- 按 `Enter the greenhouse`，确认状态从 `ready` 进入实际游戏。
- 用 `WASD`/方向键走两三步；点一下触屏方向键；在命令栏输入 `help` 回车。
- 打开 `Guide` 再关闭；试试右上角 `Fullscreen`。
- 刷新页面，确认欢迎页出现 `Continue journey`；点击后位置、背包和步数保留。
- 找一个小物品按 `E` 收集；若有兴趣，可在控制台确认没有红色报错。

## 2. 创建 GitHub 仓库并推送

### 2.1 创建公开仓库

1. 登录 GitHub，点右上角 **+ → New repository**。
2. Repository name 填 `bth012-a2`（也可以同名改；记住实际仓库名即可）。
3. 选择 **Public**。**不要**勾选 Add a README、Add .gitignore 或 Choose a license——项目里已经有这些文件，避免首次 push 冲突。
4. 点 **Create repository**，复制它给出的 HTTPS 地址，形如 `https://github.com/你的用户名/bth012-a2.git`。注意不要用错成别的课程仓库。

### 2.2 推送本地 `main` 分支

本项目已经初始化 Git、设好 `main` 分支并做了本地提交。先检查：

```powershell
git status
git branch --show-current
git log --oneline -3
git remote -v
```

正常情况下 `git status` 显示 working tree clean，分支是 `main`。添加远程并推送：

```powershell
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

如果 `git remote -v` 已经有旧的/错误的 origin，把上面第一行改成：

```powershell
git remote set-url origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

如果 `git remote -v` 为空，就直接用 `git remote add origin ...`。

如果这个副本意外没有 `.git`（例如重新解压了最终压缩包），请在项目目录执行：

```powershell
git init -b main
git config user.name       # 应返回你的 Git 用户名
git config user.email      # 应返回你的邮箱
git add .
git commit -m "Complete Lumenfall web adventure game"
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

GitHub 推送时如果弹出登录窗口，请用你自己的账号登录；不要把密码或 token 发给任何人。若失败了，先看报错（常见原因：仓库名/用户名写错、没有先创建仓库、网络代理、登录未完成）。

推送后刷新仓库页面，确认能看到 `src/`、`tests/`、`.github/workflows/static.yml`、`docs/` 和 `README.md`，且仓库左上角显示 **Public**。

## 3. 启用 GitHub Pages 并确认可玩

1. 打开仓库的 **Settings → Pages**（左侧栏）。
2. 在 **Build and deployment** 下把 **Source** 设为 **GitHub Actions**。不要选 “Deploy from a branch”，因为发布由 `.github/workflows/static.yml` 完成。
3. 打开仓库顶部 **Actions** 标签，查看 **Deploy Lumenfall to GitHub Pages**：
   - `verify` job 会运行 `npm ci`、lint、125 个单元测试，以及 `npm run test:seeds`。
   - `deploy` job 只有 `verify` 通过后才运行，且只在 `main` 分支运行。
   - 如果 push 后没有自动开始，点工作流右侧 **Run workflow → Run workflow**（分支选 `main`）。
4. 等两个 job 都打绿色勾。若失败，点进去看日志：
   - 卡在 configure-pages / deploy：通常是没有把 Pages Source 设为 GitHub Actions，或仓库 Settings 中 Pages 未启用。
   - `npm ci` 失败：确认 `package-lock.json` 已提交；不要手动改坏版本号。
   - `npm test` 失败：本地也运行 `npm test`，把失败信息定位到具体测试，不要直接删测试来“通过”。
5. 部署成功后，在 Actions 的 deploy 日志或 **Settings → Pages** 顶部找到 **Visit site / Your site is live at** 链接。地址格式为：

   ```text
   https://你的GitHub用户名.github.io/你的仓库名/
   ```

   例如仓库名为 `bth012-a2`：`https://你的用户名.github.io/bth012-a2/`。

6. 用无痕窗口打开该 Pages 地址（无痕可排除本地缓存与登录状态），实际玩一小段，按 F12 看 Console 和 Network：不应有红色错误或 404。确认 `Fullscreen`、欢迎页、触屏/键盘操作正常。GitHub Pages 第一次部署可能需要 1–3 分钟生效；若 404 先等一会再强制刷新。

> 说明：不要双击 `src/index.html` 用 `file://` 打开后把它当最终验收；ES modules 需要 HTTP，所以请用本地 `npm run dev` 或 GitHub Pages 地址。

## 4. 获取要交到 Canvas 的 URL

### 4.1 Commit URL（不是仓库首页 URL）

1. 在 GitHub 仓库点 **Commits**（或点击文件列表上方的提交号/提交信息）。
2. 确认最上面是最新提交。如果之后改了姓名/README 等，请重新 commit 并 push，等 Pages 重新部署完成后，以**最新提交**为准。
3. 点最新提交的短哈希（例如 `a1b2c3d`），地址栏会变成：

   ```text
   https://github.com/你的用户名/你的仓库名/commit/完整的commit哈希
   ```

4. 复制这个详情页 URL，作为 **commit URL** 提交到 Canvas。不要交成 `/tree/main` 或 `.patch`/`.zip`。

### 4.2 Playable GitHub Pages URL

复制第 3 步中 `https://你的用户名.github.io/你的仓库名/`，并确认它在无痕窗口可玩。把它也填进 Canvas 的提交表单或说明里（按 Canvas 文本框/附件的实际要求填写）。

## 5. 录制 10–20 分钟视频

详细提纲在 [VIDEO_WALKTHROUGH.md](VIDEO_WALKTHROUGH.md)。这里只给硬性检查：

- [ ] 开头先介绍**你的姓名和 course id**，再说明游戏名称和 objective。
- [ ] 时长在正常速度下为 **10–20 分钟**（目标约 17–19 分钟）；不要通过加倍速把不足 10 分钟的视频“凑时长”。
- [ ] 按作业要求的顺序覆盖：Introduction → Game Logic → Code Structure → Test and Code Walkthrough → Challenges and Overcoming Them → Learning and Reflection。
- [ ] 测试部分从 **Game 类的测试**讲起，说明每个测试期望的行为，再关联到对应源代码；不要只念代码。
- [ ] 展示完整功能：欢迎页、开始、移动、键盘与触屏、全屏、拾取/使用物品、危险、合成 Lens、胜负界面、继续游戏、自动化测试。
- [ ] 讲解设计结构和高级 JavaScript：类、模块、箭头函数、生成器/迭代器、函数式风格、DOM/事件；并说明 Web API 测试 mock。
- [ ] 麦克风清楚、画面可读；录完先完整看一遍，确认没有通知弹窗、私人信息、静音或黑屏。
- [ ] 视频文件尽量小但音频清楚（Canvas Studio 或作业允许的其他录屏软件；可用 720p～1080p 较低码率）。
- [ ] 反思和挑战部分要换成你真实的想法；如果和提纲不同，以你的实际理解为准。

建议先不录制、对照提纲把游戏完整玩一局并读一遍 `tests/game.test.js` 与主要源文件。遇到无法解释的代码，请不要在视频里跳过——先查清它为什么存在，再录。

## 6. 设计文档（如果课程要求提交）

- 可直接交的 PDF：[Lumenfall-Design-Document.pdf](Lumenfall-Design-Document.pdf)（A4，共 4 页，满足 2–4 页要求）。
- 它包含游戏和玩法说明、代码结构、游戏循环、六个主要类的函数计划（参数、返回值、单行说明），以及六个类的 `describe` / `it` 测试计划；按截图要求没有写实际的 `expect(...)` 断言。
- 如果需要修改内容并重新生成 PDF：编辑 [DESIGN.md](DESIGN.md) 后，用支持 Markdown 的编辑器导出 PDF，或请在项目目录运行你本机已有的导出工具；也可以直接在 Word/Google Docs 里修改后导出，保持总页数在 2–4 页。提交前确认 PDF 里没有个人隐私信息。

## 7. Canvas 最终提交清单

- [ ] Public GitHub 仓库已经 push 到最新。
- [ ] Actions 的 `verify` 和 `deploy` 都是绿色；Pages 地址能在无痕窗口打开、可实际游玩。
- [ ] Canvas 的 **commit URL** 是最终版本对应的 `/commit/<hash>` 地址。
- [ ] Canvas 的 **playable GitHub Pages URL** 是 `https://<username>.github.io/<repo>/`。
- [ ] 视频已通过 Canvas Studio / 作业指定方式上传，时长 10–20 分钟且音频清楚。
- [ ] 如果 Part A design description 仍要交：上传 `Lumenfall-Design-Document.pdf`。
- [ ] 提交后点开 Canvas 的 “My Grades / Submission Details”，确认三个提交物都在、URL 可以点击打开、视频能播放。

## 8. 常见问题

**Pages 地址 404？**  
先确认 Settings → Pages 的 Source 是 GitHub Actions，并等 Actions 部署成功；确认地址里的仓库名大小写与 GitHub 一致（URL 通常小写）；确认访问到末尾的 `/`。不要打开 `/src/` 子路径。

**页面是空白？**  
打开 F12 Console 看错误。常见是直接访问了 `file://`，或者只上传了 `index.html` 没有上传 `src/assets`、`src/styles`、`src/js`。正确的 Pages artifact 是整个 `src/`，本地请用 `npm run dev`。

**Actions 没有在 push 后运行？**  
确认你 push 的是 `main` 分支（`git branch --show-current`），并且 `.github/workflows/static.yml` 在仓库的默认分支里。在 Actions 页面点 **Run workflow** 手动触发一次也可以。

**要不要交 `node_modules`？**  
不要。`.gitignore` 已忽略它，GitHub Actions 会 `npm ci` 自己安装。也不要把最终压缩包之外的临时截图/草稿交进去。

**本地测试通过、CI 失败？**  
看 CI 具体日志；本机 Node 与 CI Node 22 应兼容。若你修改了代码导致某测试失败，修实现或更新测试期望前先确认哪个行为才是作业要求，不要直接删除测试。

**能帮我直接推送到我的 GitHub 吗？**  
需要你自己的 GitHub 登录/授权。本次工作环境没有你的 GitHub 凭据，也不应索取密码或 token；按上面的网页与命令步骤操作即可。若卡在某一步，把具体报错文本（不要发密码/token）提供给下一轮对话即可。
