# 平台能力评估

核查日期：2026-10-27。仅查公开官方资料，未登录、未调用任何账号写入 API。

| 平台 | 已核实的公开证据 | 限制与结论 |
| --- | --- | --- |
| GitHub API | 官方 REST 文档提供 PATCH /user，支持 name、bio；细粒度令牌需 Profile write 权限 | 更新用户接口未列头像写入字段。API 会直接写入，需新的明确提交确认设计。未执行账号验证，不是已支持 |
| Gitee API | 从官方页面脚本定位公开 `/api/v5/doc_json`，核实 `patchV5User` 支持 name、bio、blog、weibo、access_token | 该操作未列头像写入参数，也未提供明确 scope/详细错误码定义；认证授权和写入效果未验证，尚未支持 |
| GitHub 网页 | 官方说明 Settings → Public profile → Name / Bio → Update profile；简介限制 160 字符 | 流程层面适合辅助填写。登录编辑页未读取成功，DOM 与实际填充未验证，不注册适配器 |

来源：
- [GitHub 用户 REST API](https://docs.github.com/en/rest/users/users#update-the-authenticated-user)
- [GitHub 资料编辑官方流程](https://docs.github.com/en/account-and-profile/tutorials/personalize-your-profile)
- [Gitee 官方 API 文档](https://gitee.com/api/v5/swagger)
- [Gitee 官方公开接口定义](https://gitee.com/api/v5/doc_json)
- [Chrome activeTab 授权语义](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- [Chrome Side Panel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel)
- [WXT Manifest 与开发期权限](https://wxt.dev/guide/essentials/config/manifest.html)

下一步：进一步核实 Gitee OAuth scope 和失败响应；公开 schema 的 access_token 参数标为非必填不能推断无需授权。真实网页测试必须得到用户对测试账号操作的明确同意，不保存登录凭证。
