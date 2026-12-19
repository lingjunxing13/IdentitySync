export interface PageSnapshot { name: string; bio: string; url: string }
export interface Adapter {
  id: string; name: string; fields: readonly string[]; method: 'web'; editUrl: string;
  rule: { origin: string; path: string; marker: string; name: string; bio: string };
  confirmation: string; errorHelp: string;
}
export const adapters: Adapter[] = [{
  id: 'mock', name: '本地模拟社区', fields: ['name', 'bio'], method: 'web',
  editUrl: 'http://localhost:4173/profile/edit',
  rule: { origin: 'http://localhost:4173', path: '/profile/edit', marker: 'form[data-identitysync="mock-v1"]', name: '#display-name', bio: '#bio' },
  confirmation: '在页面亲自保存，再确认完成。', errorHelp: '检查模拟服务是否启动、字段是否可编辑；点击工具栏扩展图标授权后重试。',
}];
// This function is serialized by executeScript. Keep it self-contained, with no closure dependencies.
export function operatePage(rule: Adapter['rule'], change?: { expected: PageSnapshot; name: string; bio: string }): PageSnapshot {
  if (location.origin !== rule.origin || location.pathname !== rule.path || !document.querySelector(rule.marker)) throw new Error('页面不兼容，请重新检测。');
  const name = document.querySelector(rule.name);
  const bio = document.querySelector(rule.bio);
  if (!(name instanceof HTMLInputElement) || !(bio instanceof HTMLTextAreaElement) || name.disabled || name.readOnly || bio.disabled || bio.readOnly || !name.getClientRects().length || !bio.getClientRects().length) throw new Error('资料字段缺失或不可编辑。');
  const snapshot = { name: name.value, bio: bio.value, url: location.href };
  if (!change) return snapshot;
  if (snapshot.url !== change.expected.url || snapshot.name !== change.expected.name || snapshot.bio !== change.expected.bio) throw new Error('预览后页面内容已变化，请重新检测。');
  if ((name.maxLength >= 0 && change.name.length > name.maxLength) || (bio.maxLength >= 0 && change.bio.length > bio.maxLength)) throw new Error('内容超过页面限制，请缩短后重试。');
  for (const [element, value, prototype] of [[name, change.name, HTMLInputElement.prototype], [bio, change.bio, HTMLTextAreaElement.prototype]] as const) {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (name.value !== change.name || bio.value !== change.bio) throw new Error('页面未接受全部内容，请检查页面并重试。');
  return { name: name.value, bio: bio.value, url: location.href };
}
