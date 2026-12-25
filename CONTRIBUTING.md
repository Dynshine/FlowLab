# 两人协作

仓库保存的是应用代码和课堂网页。两个人在各自电脑开发与运行，使用独立数据库、管理码、邀请码和模型配置。Git 不同步已经提交的学生作业。

## 第一次运行

1. 接受 GitHub 仓库邀请，使用自己的账号克隆仓库，也可以用 GitHub Desktop。
2. Windows 电脑安装 64 位 Python 3.11 至 3.14。双击 `Start-FlowLab.cmd`。GitHub 源码首次运行需要联网安装 Python 依赖。课堂压缩包另含离线依赖。
3. 打开本机课堂，使用自己电脑生成的 `classroom-data/access.txt` 中的教师管理码登录。用隐私窗口测试学生身份。

```sh
git clone https://github.com/Dynshine/FlowLab.git
cd FlowLab
```

## 修改与合并

每次改动从最新 main 新建一个分支，例如 `feat/valve-guide`，两个人分别使用不同分支。

```sh
git switch main
git pull --ff-only
git switch -c feat/valve-guide
```

前端开发使用 Node.js 22 或 24，执行 `npm ci` 后执行 `npm run dev`。本机课堂服务保持开启。Vite 页面会把 API 请求转发到本机 8731 端口。改动 Python 服务代码后需重启服务。

提交前检查影响范围。前端有变更时执行 `npm run build`，将 `dist/index.html` 与对应源码一起提交，确保直接启动时能加载新版本。若合并时生成的 HTML 冲突，先合并源码再构建。数值与接口改动请同时维护测试。

```sh
npm run check
node node_modules/tsx/dist/cli.mjs tests/physics.ts
python tests/service.py
python tests/models.py
```

Python 测试使用项目虚拟环境。Windows 上可直接把 `python` 替换成 `.venv\Scripts\python.exe`。模型测试只连接本机模拟接口。端到端测试 `tests/browser.py` 另外使用 Edge、Playwright 和 openpyxl。

```sh
git status --short
git add src dist/index.html
git diff --cached --stat
git commit -m "完善阀门实验的测点说明"
git push -u origin feat/valve-guide
```

按实际变更选择要提交的文件。推送后在 GitHub 创建 Pull Request，邀请另一人复核，并在合并后同步 main。禁止将 API Key、真实学生作业、账户信息、访问码、课堂数据库或带这些信息的截图提交或贴到 Issue 中。
