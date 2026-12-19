import React, { useState } from 'react';
import type { Profile, RecordState } from '../../src/model';

interface Props {
  profile: Profile;
  statuses: RecordState[];
  onOpen: () => void;
  onRecord: (platformId: string, detail: string) => Promise<void>;
  run: (action: () => Promise<void>) => Promise<void>;
}

export function GitHubUpdate({ profile, statuses, onOpen, onRecord, run }: Props) {
  const [account, setAccount] = useState('');
  const [fields, setFields] = useState<string[]>([]);
  const login = account.trim().replace(/^@/, '').toLowerCase();
  const valid = /^[a-z0-9][a-z0-9_-]*$/.test(login);
  const history = statuses.filter(s => s.profileId === profile.id && s.platformId.startsWith('github:'))
    .sort((a, b) => b.at - a.at);

  function confirmUpdate() {
    if (!valid || !fields.length) return;
    const detail = fields.join('、');
    if (!confirm(`你已在 GitHub 核对 @${login} 并保存「${profile.label}」的${detail}了吗？\n仅在本机记录本次结果，替换该账号上次的记录。`)) return;
    void run(async () => {
      await onRecord('github:' + login, detail);
      setFields([]);
      setAccount('');
    });
  }

  return <section aria-label="GitHub 手动更新" className="github">
    <div className="section-heading">
      <h2>GitHub</h2>
      <button className="primary" onClick={onOpen}>打开 GitHub 编辑页 ↗</button>
    </div>
    <p>先核对网页右上角的登录账号。扩展不会读取账号或提交资料。</p>
    <ul>
      {profile.avatar && <li>在头像下点 Edit，上传导出的 PNG，裁剪后点 Set new profile picture。</li>}
      <li>把昵称和简介粘贴到 Name 和 Bio，点 Update profile。</li>
    </ul>
    {profile.bio.length > 160 && <p className="warning">GitHub 简介限 160 字符，请在网页核对长度，按需缩短。</p>}
    <details>
      <summary>记录已保存的项目</summary>
      <label>已核对的 GitHub 用户名
        <input placeholder="@username" value={account} maxLength={80} autoComplete="off" spellCheck={false}
          onChange={e => { setAccount(e.target.value); setFields([]); }} />
      </label>
      {account && !valid && <p className="warning">请填写登录用户名，省略网址和显示昵称。</p>}
      <div className="checks" role="group" aria-label="已保存的项目">
        {['头像', '昵称', '简介'].map(field => <label key={field}>
          <input type="checkbox" disabled={!valid || (field === '头像' && !profile.avatar)}
            checked={fields.includes(field)}
            onChange={e => setFields(e.target.checked ? [...fields, field] : fields.filter(f => f !== field))} />
          {field}
        </label>)}
      </div>
      <button disabled={!valid || !fields.length} onClick={confirmUpdate}>确认记录到本机</button>
      <p className="muted">每个账号只保留最近一次手动记录，随档案一起删除。</p>
    </details>
    {history.map(s => <div key={s.platformId} className="receipt">
      <strong>@{s.platformId.slice('github:'.length)}</strong>
      <span>{s.revision === profile.revision ? '手动确认' : '旧版档案，需重新核对'}</span>
      <small>{s.detail} · {new Date(s.at).toLocaleString('zh-CN')}</small>
    </div>)}
  </section>;
}
