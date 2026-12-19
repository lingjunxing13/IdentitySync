import { beforeEach, describe, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { adapters, operatePage } from '../src/adapters';
import { repository } from '../src/db';
import { validateProfile } from '../src/model';
const rule = adapters[0]!.rule;
beforeEach(() => {
  document.body.innerHTML = '<form data-identitysync="mock-v1"><input id="display-name" maxlength="80" value="旧昵称"><textarea id="bio" maxlength="500">旧简介</textarea><button>保存</button></form>';
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
});
describe('安全填写协议', () => {
  it('预览只读，填写发出事件但不提交', () => {
    const submit = vi.fn(), input = vi.fn(); document.querySelector('form')!.addEventListener('submit', submit); document.addEventListener('input', input);
    const expected = operatePage(rule); expect(expected.name).toBe('旧昵称');
    expect(operatePage(rule, { expected, name: '新昵称', bio: '' }).bio).toBe('');
    expect(input).toHaveBeenCalledTimes(2); expect(submit).not.toHaveBeenCalled();
  });
  it('字段缺失时不进行部分写入', () => {
    const expected = operatePage(rule); document.querySelector('#bio')!.remove();
    expect(() => operatePage(rule, { expected, name: '新', bio: '' })).toThrow();
    expect((document.querySelector('#display-name') as HTMLInputElement).value).toBe('旧昵称');
  });
  it('拒绝预览后的手工变更', () => {
    const expected = operatePage(rule); (document.querySelector('#bio') as HTMLTextAreaElement).value = '手工修改';
    expect(() => operatePage(rule, { expected, name: '新', bio: '' })).toThrow('已变化');
  });
  it('拒绝错误来源、禁用字段和超过限制的内容', () => {
    expect(() => operatePage({ ...rule, origin: 'https://example.com' })).toThrow();
    const expected = operatePage(rule);
    expect(() => operatePage(rule, { expected, name: 'a'.repeat(81), bio: '' })).toThrow('超过');
    (document.querySelector('#bio') as HTMLTextAreaElement).disabled = true;
    expect(() => operatePage(rule)).toThrow('不可编辑');
  });
});
it('档案校验拒绝空昵称和超长文本', () => {
  expect(() => validateProfile({ label: '工作', name: ' ', bio: '' })).toThrow();
  expect(() => validateProfile({ label: '工作', name: '我', bio: 'a'.repeat(501) })).toThrow();
});
it('本地档案、选中身份和状态持久化；删除同时清理记录', async () => {
  const p = { id: 'test', label: '测试', name: '小明', bio: '你好', revision: 1 };
  await repository.save(p); await repository.select(p.id);
  await repository.status({ profileId: p.id, platformId: 'mock', revision: 1, state: 'filled', detail: '', at: Date.now() });
  expect(await repository.profiles()).toContainEqual(p); expect(await repository.selected()).toBe(p.id);
  await repository.remove(p.id);
  expect(await repository.profiles()).toEqual([]); expect(await repository.statuses()).toEqual([]); expect(await repository.selected()).toBeUndefined();
});
