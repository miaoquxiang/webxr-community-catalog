# 投稿、更新和撤下 WebXR 作品

[English](CONTRIBUTING.en.md)

## 提交前

1. 先将站点主页和作品发布到公开的 HTTPS 地址。用未登录的浏览器检查入口可达。作品页如需登录，请在清单声明，并在 PR 说明如何进入体验。
2. 确认你有权分发作品及清单引用的封面和素材。准备可公开的来源或授权说明。使用过设备时，记录眼镜、浏览器版本、测试日期及进入、操作、退出的结果。
3. 整理内容提示、舒适度以及年龄条件。年龄建议和实际访问限制分别填写。`recommendedMinAge` 使用 `null` 表示未分级，使用 `0` 表示建议全年龄。访问限制由作品站点执行。

## 创建投稿 PR

1. 打开[投稿表单](https://miaoquxiang.github.io/webxr-community-catalog/submit.html)，填写站点和作品，下载两个 JSON 文件。新作品需填写中英文标题和简介。每种语言标题最多 100 字符，简介最多 500 字符。手写清单时参考[样例](https://github.com/miaoquxiang/webxr-directory-template/blob/main/examples/catalog.json)和[字段规范](https://github.com/miaoquxiang/webxr-directory-template/tree/main/schema)，并在作品文件中填写以下文案字段。

   ```json
   {
     "title": "珊瑚礁观察",
     "summary": "从不同位置观察珊瑚礁。",
     "translations": {
       "en": {
         "title": "Reef View",
         "summary": "Observe the coral reef from different viewpoints."
       }
     }
   }
   ```
2. Fork 社区仓库，将文件放在以下路径。站点和作品 ID 使用小写字母、数字和连字符，首字符为字母或数字，每段最多 48 字符。

   ```text
   sites/<publisher>/<site>/site.json
   sites/<publisher>/<site>/items/<item>.json
   ```

   `site.json` 的 `id` 与作品的 `siteId` 都应是 `<publisher>/<site>`。作品的 `id` 与文件名一致。

3. 向社区仓库的 `main` 开 PR。正文写明作品入口、素材授权或来源、兼容设备及测试结果。需要账号的作品说明访问步骤，账号密码和私有链接请保留在自己的安全渠道。
4. 在同一 PR 里处理 `Validate submission` 的错误和维护者意见。合并部署后，到[展示页](https://miaoquxiang.github.io/webxr-community-catalog/)确认作品。HTTP 检查结果仅表示探测环境访问入口的结果。

## 更新与撤下

- 更新作品时保留发布者、站点和作品 ID，修改清单并更新 `version`。已有两种语言的作品同步更新两种文案。既有单语言作品可补译。入口、兼容性或内容提示发生变化时补上复测记录。
- 撤下作品时用 PR 删除对应的作品 JSON。可在[仓库 Issues](https://github.com/miaoquxiang/webxr-community-catalog/issues/new)报告错误的内容信息或无法访问的作品，请附目录链接和作品名称。
