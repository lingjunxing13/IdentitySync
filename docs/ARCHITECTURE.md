# 架构与权限模型

## 技术选择
WXT 管理 Manifest V3、构建及扩展入口；React + TypeScript 管理侧边栏。普通 CSS 足以覆盖当前组件，暂不增加 Tailwind。IndexedDB（idb 轻量封装）直接存储头像 Blob，避免 storage.local 中 Base64 的体积与配额问题。所有依赖由 package-lock.json 锁定。

侧边栏 → 浏览器桥接层 → executeScript（隔离环境，主框架）→ 平台适配器 DOM 操作。
侧边栏 → repository → 扩展 origin 的 IndexedDB。
后台仅配置点击图标打开侧边栏，不执行资料操作。

## 文件职责
- `entrypoints/sidepanel`：用户操作、对照预览、确认状态。
- `src/model.ts`：平台无关的档案、校验、版本和状态类型。
- `src/db.ts`：资料仓储。手机 Web 未来可复用接口与模型，但不同 origin 不会自动共享资料。
- `src/adapters.ts`：适配器声明和可序列化页面操作；当前仅提供普通 input/textarea 填写策略。
- `src/browser.ts`：标签页解析、按注册表匹配、注入和目标复验。
- `src/avatar.ts`：解码、取景边界和 PNG 编码。预览画布直接生成导出内容，圆形遮罩仅用 CSS 显示。
- `mock` 与 `scripts/mock-server.mjs`：仅监听本机的模拟服务。

GitHub 手动入口独立于适配器，调用 `chrome.tabs.create` 只传固定设置页地址。扩展不在该页注入代码。用户输入的账号名去除首个 @ 并转为小写，以 `github:<login>` 作为 platformId，detail 保存本次勾选的字段名，沿用现有复合键和删除事务。

## 适配器契约
每个适配器声明 id、名称、字段、方式、编辑 URL、精确 origin/path、页面标记、字段选择器、用户确认说明、错误帮助。注册表驱动平台列表和检测，新增同类网页只需增加声明，不修改现有适配器。复杂框架或 API 将新增独立执行策略；当前不假装支持所有 DOM 框架。

检测要求 origin + path + 表单标记 + 正确元素类型 + 可见可编辑字段。预览捕获标签 ID、完整 URL、旧值、档案 ID/版本及新值。执行时复验当前标签、URL、原始值和限制，再设置原生 value 并派发 input/change。注入不包含 submit/click。页面标记只是兼容性检测，不是安全认证；授权可信来源仍依赖用户检查目标网址。

## 数据与状态
IndexedDB `identity-sync`，schema v1：
- profiles：id、label、name、bio、avatar Blob、revision。
- settings：selected。
- status：复合键 [profileId, platformId]；revision、state、detail、at。

状态只描述本地操作，confirmed 表示用户声明，不能证明远端保存成功。编辑后 revision 增加，旧状态不会冒充新资料已完成。删除跨三张表事务清理。多个窗口同时编辑采用最后写入胜出；当前不保证跨窗口协同一致，建议只打开一个工作窗口。

## 最小权限
生产 Manifest 仅 `activeTab`、`scripting`、`sidePanel`；无 host_permissions、tabs、cookies、downloads、远程代码、常驻 content script、externally_connectable。
用户在目标页点击工具栏扩展图标授予临时访问权限。侧边栏按钮本身不会自动获得 activeTab 授权；新开页面需点击图标再检测。未授权时 URL 可能不可读，按明确指引重试。
无网页 message 监听，因此页面无法向后台发送“填写/保存”指令。即使伪造页面标记，也必须满足固定 localhost origin/path 且用户先主动授权并确认。

## 数据边界和故障
资料默认不联网，IndexedDB 不是加密保险箱：本机账户、扩展调试工具可以访问。卸载扩展/清理浏览器资料可能丢失档案；尚未实现完整备份。头像只保存重新编码的方形 PNG。取消或应用裁剪会释放原图，再次裁剪需重新选图。
DOM 更新不是数据库事务；网页脚本可能在 input 事件中重写字段，因此写后核对并提示失败，用户应检查部分修改，不盲目自动回滚覆盖新输入。
WXT 开发模式会增加热更新权限，正式验收以 production build 的 Manifest 为准。
