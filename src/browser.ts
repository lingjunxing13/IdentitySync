import { adapters, operatePage, type Adapter, type PageSnapshot } from './adapters';
export interface Preview { adapter: Adapter; tabId: number; before: PageSnapshot; profileId: string; revision: number; name: string; bio: string }
export async function detect() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) throw new Error('请在模拟页面点击浏览器工具栏的 IdentitySync 图标，授权当前页后重试。');
  const url = new URL(tab.url);
  const adapter = adapters.find(a => url.origin === a.rule.origin && url.pathname === a.rule.path);
  if (!adapter) throw new Error('当前页面尚未支持。请打开本地模拟编辑页。');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: operatePage, args: [adapter.rule] });
  if (!result?.result) throw new Error('检测失败，请刷新页面并重新授权。');
  return { adapter, tabId: tab.id, before: result.result };
}
export async function fill(preview: Preview) {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (active?.id !== preview.tabId) throw new Error('当前标签页已切换，请重新检测。');
  const [result] = await chrome.scripting.executeScript({ target: { tabId: preview.tabId }, func: operatePage, args: [preview.adapter.rule, { expected: preview.before, name: preview.name, bio: preview.bio }] });
  if (!result?.result) throw new Error('填写未完成，请检查页面并重试。');
}
