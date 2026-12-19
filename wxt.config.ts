import { defineConfig } from 'wxt';
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'IdentitySync', description: '本地身份档案与用户确认的资料填写助手',
    permissions: ['activeTab', 'scripting'], action: { default_title: '打开 IdentitySync 并授权当前页面' },
    minimum_chrome_version: '116',
  },
});
