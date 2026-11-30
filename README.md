# WebXR 社区目录

[浏览目录](https://miaoquxiang.github.io/webxr-community-catalog/) · [生成投稿清单](https://miaoquxiang.github.io/webxr-community-catalog/submit.html) · [English site](https://miaoquxiang.github.io/webxr-community-catalog/en/) · [English documentation](README.en.md)

这里收录由独立创作者托管的 WebXR 作品。可以在浏览器打开作品，也可以在妙趣象 Launcher 的「添加 XR 网页体验」中启用社区目录，逐项添加作品。

## 创作者

- 阅读[投稿指南](CONTRIBUTING.md)，了解如何提交、更新和撤下作品。
- 为新作品提供中英文标题和简介。在[投稿表单](https://miaoquxiang.github.io/webxr-community-catalog/submit.html)填写两种语言，下载站点和作品 JSON。
- 使用[投稿 Skill](skills/webxr-community-submission/SKILL.md)与编程助手准备清单与测试记录。
- 使用[目录模板](https://github.com/miaoquxiang/webxr-directory-template)建立自己的目录，查看 v1 JSON Schema 和样例。

## 维护者

将本仓库和 `webxr-directory-template` 放在同一目录，使用 Git 和 Node.js 24。在两个项目分别运行 `npm ci` 与 `npm test`。设置环境变量 `CATALOG_REPOSITORY=miaoquxiang/webxr-community-catalog`。本地使用 `node src/run.mjs preview <完整提交 SHA>` 生成 `dist-preview/`，用 HTTP 服务访问 `/` 和 `/en/` 核对作品与表单。预览会将作品状态显示为「暂未检测」。发布命令 `node src/run.mjs publish <完整提交 SHA>` 会执行 HTTPS 探测并生成 `dist/`。

GitHub Pages 使用 Actions 发布。`WEBXR_TEMPLATE_COMMIT` 固定为受信的模板提交。投稿 PR 的合并快照只允许变更 `sites/` 中的清单，校验使用基线代码运行。站点、工具和配置维护由有写权限的维护者从同仓库的 `maintenance/` 分支提交。CI 对合并结果运行测试并构建预览。作品改动走独立投稿 PR。维护者审核后合入 `main`，再由 Pages 发布。

发布后核对 `catalog.json`、`status.json` 和 `translations.en.json` 的 revision 一致。Launcher 与自建目录沿用原 v1 协议。社区英文页从同一 revision 的独立文件读取英文标题与简介，旧作品缺少英文文案时显示原文。每日探测更新可达性。HTTP 探测覆盖 HTTPS 入口及其响应，实际进入、操作和退出 XR 以设备记录为准。社区收录和妙趣象官方精选各有自己的审核流程。

社区网站与发布工具使用 [MIT 许可证](LICENSE)。第三方作品按各作者的许可分发。
