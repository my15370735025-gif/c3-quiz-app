# C3 刷题宝典（广东省安管人员 C3 类考试题库）

仿驾考宝典交互风格的离线刷题应用，完整内置《C3 类考试题库》全部 **2,965 题**（单选题 1,852 题、多选题 616 题、判断题 497 题），支持顺序刷题、随机刷题、题型专项、背题模式、模拟考试、错题收集与重练、收藏夹、答题卡及历次成绩记录。

## 核心功能

- **顺序刷题**：按题库顺序练习，自动记忆上次停顿题号（断点续刷）
- **随机刷题**：随机打乱全部 2,965 题进行强化练习
- **题型专项**：分单选题（1,852）、多选题（616）、判断题（497）独立练习与进度统计
- **背题模式**：一键切换「答题 / 背题」，直接高亮标准答案方便快速记忆
- **错题收集（错题本）**：刷题与模拟考答错的题目自动收录，支持按题型筛选、顺序/随机重练、答对自动移出
- **模拟考试**：提供标准模拟（100 题 / 90 分钟）与快速测验（50 题 / 45 分钟），按题型比例随机组卷、实时倒计时、自动判分（60 分及格）
- **成绩记录**：持久化记录每次模拟考试的分数、用时、及格情况，点击可回看该场试卷错题与全部解析
- **原题库异常题处理**：针对原 PDF 中约 50 道缺选项/文字答案/无配图题目，解析脚本已自动补全并标注温和提示（详见 `scripts/parse-report.json`）

## 本地开发与预览（Windows / macOS / Linux）

```bash
# 安装依赖
npm install

# 如需从 PDF 重新解析题库并校验完整性
npm run parse:pdf

# 运行单元测试
npm run test

# 本地开发预览（可在浏览器开启手机视图体验）
npm run dev

# 生产构建（输出 dist/ 与 PWA 离线缓存）
npm run build
```

## 获取与安装 iOS `.ipa` 安装包

由于编译原生 iOS `.ipa` 必须依赖 **macOS + Xcode**（Windows 本地无法直接编译苹果二进制文件），本项目已内置完整的 Capacitor iOS 原生工程（`ios/App/App.xcworkspace`）和 **GitHub Actions 云端自动打包流水线**（`.github/workflows/build-ios-ipa.yml`）。

### 第一步：云端生成 `.ipa`

1. 在 GitHub 上新建一个仓库（公开或私有均可）。
2. 在本目录推送代码到 `main` 分支：
   ```bash
   git remote add origin https://github.com/你的用户名/c3-quiz-app.git
   git branch -M main
   git push -u origin main
   ```
3. 打开 GitHub 仓库页面的 **Actions** 标签页，等待 `Build iOS IPA` 工作流在 `macos-latest` 上执行完毕（约 2–3 分钟）。
4. 在本次工作流详情页底部的 **Artifacts** 中下载 `C3Quiz-unsigned-ipa`，解压即得到 `C3Quiz-unsigned.ipa`。

### 第二步：安装 `.ipa` 到 iPhone

下载得到的是未签名 `.ipa`（`C3Quiz-unsigned.ipa`），可通过以下任意常见工具侧载安装到 iPhone：

- **TrollStore（巨魔商店）**：如果设备支持巨魔，直接导入 `.ipa` 永久安装，无需签名、永不过期。
- **爱思助手 / Sideloadly / AltStore**：在电脑连接 iPhone 后，选择该 `.ipa` 并输入自己的免费 Apple ID 自动完成个人自签名并安装到手机（免费个人证书每 7 天需续签一次；使用付费开发者证书则有效期 1 年）。

## iPhone 零签名免打包方案（Safari PWA 离线安装）

如果暂时不想通过电脑自签名侧载，也可将 `npm run build` 生成的 `dist/` 部署到任意静态托管（如 Vercel / Cloudflare Pages / GitHub Pages）：
1. 用 iPhone 的 **Safari** 打开网页链接；
2. 点击底部「分享」按钮 -> 选择 **「添加到主屏幕」**；
3. 打开桌面图标即可全屏离线使用（题库与进度全本地保存，无需联网也无 7 天掉签问题）。
