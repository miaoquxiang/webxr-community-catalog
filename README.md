# WebXR 社区目录

作者先部署作品，再向 `sites/<发布者>/<站点>/` 提交 `site.json` 和 `items/<作品>.json`。请提供实际入口、素材授权信息以及可公开的测试证据。撤下时删除对应作品文件。社区维护者审核 PR，妙趣象运营可从社区作品中另行选择官方候选。

## 发布准备

1. 把社区仓与 `webxr-directory-template` 签出为同级目录，使用 Node 24 和 Git。两个目录各运行 `npm ci`。
2. 在社区仓设置变量 `WEBXR_TEMPLATE_COMMIT`，填写要发布的模板仓完整 commit SHA。在 GitHub Pages 中选 GitHub Actions 为发布来源。
3. 保护 `main`，要求 `Validate submission` 和维护者评审。工作流、依赖及生产配置的变更由维护者单独审核。投稿 PR 的有效合并快照只包含站点和作品数据。
4. 主分支发布后打开 Pages 的 `catalog.json` 校对 revision。每日探测通过同一个发布任务更新 `status.json`。遇到过期或撤下时可手动触发同一个工作流。

运行 `npm test` 校验合并与探测逻辑。受信的校验器在 PR 的基线代码中运行，从提交对象读取投稿数据。HTTP 探测验证状态码、跳转、证书及 Content-Type。浏览器资源和真机体验另行验收。
