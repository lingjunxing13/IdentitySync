import { beforeEach, expect, it, vi } from 'vitest';
import { detect, fill } from '../src/browser';
import { adapters } from '../src/adapters';
const query = vi.fn(), executeScript = vi.fn();
beforeEach(() => {
  vi.stubGlobal('chrome', { tabs: { query }, scripting: { executeScript } });
  query.mockReset(); executeScript.mockReset();
});
it('拒绝未授权页面，不执行注入', async () => {
  query.mockResolvedValue([{ id: 1 }]);
  await expect(detect()).rejects.toThrow('授权'); expect(executeScript).not.toHaveBeenCalled();
});
it('拒绝相似恶意主机名', async () => {
  query.mockResolvedValue([{ id: 1, url: 'http://localhost.evil.test:4173/profile/edit' }]);
  await expect(detect()).rejects.toThrow('尚未支持'); expect(executeScript).not.toHaveBeenCalled();
});
it('预览后切换标签页拒绝注入', async () => {
  query.mockResolvedValue([{ id: 2 }]);
  await expect(fill({ adapter: adapters[0]!, tabId: 1, before: { name: '', bio: '', url: adapters[0]!.editUrl }, profileId: 'a', revision: 1, name: '新', bio: '' })).rejects.toThrow('切换');
  expect(executeScript).not.toHaveBeenCalled();
});
it('GitHub 仅提供手动入口，即使已获得临时权限也不注入', async () => {
  query.mockResolvedValue([{ id: 12, url: 'https://github.com/settings/profile' }]);
  await expect(detect()).rejects.toThrow('尚未支持');
  expect(executeScript).not.toHaveBeenCalled();
});
