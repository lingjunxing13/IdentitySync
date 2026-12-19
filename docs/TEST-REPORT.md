# 本地原型检查记录

## v0.2.0 手动更新流程

Windows 下通过 TypeScript 检查、14 项单元测试、生产构建与 Edge 集成测试。生产包仍只请求 activeTab、scripting、sidePanel，无常驻网站权限。新增单元测试覆盖横图、竖图、方图的裁剪边界，解码前的文件限制，以及已有临时权限时对 GitHub 页面的拒绝注入。

- 在 360 像素宽的扩展标签页打开双色测试图，检查损坏文件恢复、缩放、重置、拖动、方向键微调和取消保留原结果。重载后检查实际下载的 PNG 尺寸与像素，确保选区生效且圆形遮罩未写入图片。
- 验证账号输入错误、换账号清除勾选、取消确认、两账号隔离、同账号大小写归一、覆盖上次记录、重载、切换与编辑档案后旧记录提示、简介长度提醒。继续覆盖本地模拟社区的填写与拒绝覆盖流程。
- 首次尝试网络拦截时，新标签已跳转到 GitHub 登录页。独立测试环境没有登录或修改账号。最终脚本在调用浏览器创建标签页前截获参数，只校验固定目标地址。尚未验证真实登录状态、网页保存结果、Chrome 或两款浏览器的原生侧边栏。

## v0.1.0 开源版复核

2026-12-18，Windows、Node 26.12.1、Vite 8.4.4、Playwright 1.64.1、Edge 149。类型检查、9 项单元测试、生产构建和 Edge 模拟流程均通过。依赖更新后 npm 审计报告 0 项已知漏洞。Windows 版 Rolldown 组件第一次下载中断，使用镜像补全并按锁文件验证 SHA-512 后完成构建。

Windows 下使用已安装的 Edge 和独立临时浏览器配置测试。脚本通过环境变量选择浏览器，默认仍为 Playwright Chromium。验证范围包括档案增删改与持久化、头像下载的 PNG 文件头和 512 × 512 尺寸、预览、填写不提交、手动保存、拒绝过期预览与缺字段、版本失效。未验证原生侧边栏和真实平台。

## 早期检查记录

日期：2026-10-27。环境：Windows PowerShell，Node 25.2.1，npm 11.6.2；WXT 0.21.5、Vitest 4.1.12。测试不接入真实账号。

| 检查 | 结果 | 范围 |
| --- | --- | --- |
| npm run typecheck | 通过 | TypeScript 严格检查 |
| npm test | 通过，2 个文件、9 项测试 | DOM 写入安全、权限边界、仓储 |
| npm run build | 通过 | 生成约 240 KB 的 MV3 扩展 |
| npm audit | 通过，0 vulnerabilities | 本次锁定依赖与当时 npm 公告；不是永久安全保证 |
| 生产 Manifest | 通过 | 仅 activeTab、scripting、sidePanel；无 host_permissions |
| 本地模拟服务 | 通过 | 正常路径及 broken 测试路径均返回 HTTP 200 |
| git diff --check | 通过 | 当前仓库最初为空，源文件尚未提交 |
| npm run test:e2e | 未完成 | 在启动浏览器前失败：缺少 Playwright Chromium 可执行文件。约 197.5 MiB 下载缓慢，未完成后主动停止；没有执行浏览器交互断言 |
| Chrome / Edge 原生侧边栏 | 待人工验收 | 未验证图标点击、activeTab 授权、原生侧边栏和下载 UI |

## v0.1.0 已通过的 9 项用例
1. 读取预览不改字段；填写派发输入事件但不提交。
2. 缺少简介字段时不部分改写昵称。
3. 预览后的手工变更阻止覆盖。
4. 错误来源、禁用字段、过长字段被拒绝。
5. 档案空昵称、超长文本被拒绝。
6. 档案/选择/状态持久化，删除联动清理。
7. 未授权页面不注入。
8. 仿冒 localhost 的主机名不注入。
9. 标签页切换后不注入旧目标。

DOM 测试使用 jsdom；仓储测试使用 fake-indexeddb，不能替代浏览器验证头像 Blob 和下载。

## 可重跑的浏览器集成测试
保持 `npm run mock` 运行，在另一个终端执行：

```powershell
npx playwright install chromium
npm run build
npm run test:e2e
```

脚本检查生产权限后，复制构建到临时目录，仅给测试副本添加 localhost host permission，使用独立浏览器资料目录。生产输出不变，结束清理临时目录。侧边栏 HTML 作为扩展标签页测试，不能证明原生侧边栏和 activeTab 图标授权行为。

已安装 Edge 时可以跳过下载 Chromium，在 PowerShell 中运行以下命令。成功运行后在 `test-results` 生成裁剪、GitHub 手动确认和模拟社区截图。

```powershell
npm run build
$env:E2E_BROWSER = "msedge"
npm run test:e2e
```

人工验收按 README 完整流程，在 Chrome 和 Edge 各执行一次后再将对应结果记为通过。不得仅凭构建成功就宣称真实平台支持。
