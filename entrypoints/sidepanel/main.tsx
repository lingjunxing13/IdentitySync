import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { repository } from '../../src/db';
import { validateProfile, type Profile, type RecordState } from '../../src/model';
import { adapters } from '../../src/adapters';
import { detect, fill, type Preview } from '../../src/browser';
import { openAvatar } from '../../src/avatar';
import { AvatarCrop } from './AvatarCrop';
import { GitHubUpdate } from './GitHubUpdate';
import './style.css';

const blank = (): Profile => ({ id: crypto.randomUUID(), label: '', name: '', bio: '', revision: 0 });
function Avatar({ blob }: { blob?: Blob }) {
  const [url, setUrl] = useState('');
  useEffect(() => { if (!blob) { setUrl(''); return; } const next = URL.createObjectURL(blob); setUrl(next); return () => URL.revokeObjectURL(next); }, [blob]);
  return url ? <img className="avatar" src={url} alt="当前头像" /> : <div className="avatar placeholder" aria-label="未设置头像">我</div>;
}
function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]), [selected, setSelected] = useState('');
  const [draft, setDraft] = useState<Profile | null>(null), [statuses, setStatuses] = useState<RecordState[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(''), [error, setError] = useState('');
  const [image, setImage] = useState<ImageBitmap | null>(null);
  useEffect(() => () => image?.close(), [image]);
  const profile = profiles.find(p => p.id === selected);
  async function refresh() { setProfiles(await repository.profiles()); setStatuses(await repository.statuses()); }
  async function run(action: () => Promise<void>) { setBusy(true); setError(''); setNotice(''); try { await action(); } catch (e) { setError(e instanceof Error ? e.message : '操作失败，请重试。'); } finally { setBusy(false); } }
  useEffect(() => { void run(async () => { await refresh(); setSelected(await repository.selected() ?? ''); setReady(true); }); }, []);
  useEffect(() => {
    const clear = () => setPreview(null);
    chrome.tabs.onActivated.addListener(clear);
    const updated = (_id: number, info: { status?: string; url?: string }) => { if (info.status === 'loading' || info.url) clear(); };
    chrome.tabs.onUpdated.addListener(updated);
    return () => { chrome.tabs.onActivated.removeListener(clear); chrome.tabs.onUpdated.removeListener(updated); };
  }, []);
  async function record(state: RecordState['state'], detail: string, p = profile, platformId = 'mock') {
    if (!p) return;
    await repository.status({ profileId: p.id, platformId, revision: p.revision, state, detail, at: Date.now() });
    setStatuses(await repository.statuses());
  }
  function startEditing(next: Profile) {
    setNotice('');
    setError('');
    setPreview(null);
    setDraft(next);
  }
  const copy = (text: string) => run(async () => { await navigator.clipboard.writeText(text); setNotice('已复制。'); });
  return <main>
    <header><span className="brand">IdentitySync<span className="dot">●</span></span><span className="local">本地存储</span></header>
    {ready && !draft && !profile && <h1>准备一套头像和昵称</h1>}
    {error && <div role="alert" className="error">{error}<p>请检查后重试。填写失败时请重新检测。</p></div>}
    {notice && <p role="status" className="notice">{notice}</p>}
    {!ready && !busy && <button onClick={() => location.reload()}>重新加载本地资料</button>}
    <fieldset disabled={busy || !ready}>
      <section><div className="section-heading"><h2>身份档案</h2>{!draft && <button className={profiles.length ? 'text' : 'primary'} onClick={() => startEditing(blank())}>新建档案</button>}</div>
      {!draft && <label>当前身份<select value={selected} onChange={e => { const id = e.target.value; void run(async () => { await repository.select(id); setSelected(id); setDraft(null); setPreview(null); }); }}><option value="">选择一套身份档案</option>{profiles.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>}
      {!draft && !profiles.length && <p className="muted">从一套档案开始。头像与文字只保存在此浏览器中。</p>}
      {profile && !draft && <><div className="identity"><Avatar blob={profile.avatar} /><div><h3>{profile.name}</h3><span className="muted">{profile.label}</span></div></div><p className="bio">{profile.bio || '尚未填写简介'}</p><div className="actions"><button onClick={() => startEditing({ ...profile })}>编辑资料</button><button className="danger" onClick={() => { if (confirm(`删除“${profile.label}”及其处理记录？此操作不可撤销。`)) void run(async () => { await repository.remove(profile.id); setSelected(''); setPreview(null); await refresh(); }); }}>删除</button></div></>}
      {draft && <form onSubmit={e => { e.preventDefault(); if (image) return; void run(async () => { validateProfile(draft); const saved = { ...draft, revision: draft.revision + 1 }; await repository.save(saved); await repository.select(saved.id); setSelected(saved.id); setDraft(null); setPreview(null); await refresh(); setNotice('档案已保存到本地。'); }); }}>
        <label>档案名称<input value={draft.label} maxLength={40} onChange={e => setDraft({ ...draft, label: e.target.value })} required placeholder="例如：工作身份" /></label>
        <label>昵称<input value={draft.name} maxLength={80} onChange={e => setDraft({ ...draft, name: e.target.value })} required /></label>
        <label>个人简介<textarea value={draft.bio} maxLength={500} rows={4} onChange={e => setDraft({ ...draft, bio: e.target.value })} /></label>
        {image ? <AvatarCrop image={image} onCancel={() => setImage(null)}
          onApply={png => void run(async () => {
            const avatar = await png;
            setDraft({ ...draft, avatar });
            setImage(null);
          })} /> : <>
          <Avatar blob={draft.avatar} />
          <label>上传头像<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void run(async () => setImage(await openAvatar(file)));
          }} /></label>
          <p className="muted">PNG、JPEG 或 WebP，最多 5 MB。仅保存裁剪后的 512 × 512 PNG。</p>
          {draft.avatar && <button type="button" onClick={() => setDraft({ ...draft, avatar: undefined })}>移除头像</button>}
        </>}
        <div className="actions">
          <button className="primary" type="submit" disabled={!!image}>保存档案</button>
          <button type="button" onClick={() => { setImage(null); setDraft(null); setError(''); }}>取消编辑</button>
        </div>
      </form>}
      </section>
      {profile && !draft && <section className="tools" aria-label="手动更新工具"><div className="actions"><button onClick={() => void copy(profile.name)}>复制昵称</button><button onClick={() => void copy(profile.bio)}>复制简介</button><button disabled={!profile.avatar} onClick={() => void run(async () => { if (!profile.avatar) return; const url = URL.createObjectURL(profile.avatar); const a = document.createElement('a'); a.href = url; a.download = 'identitysync-avatar.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('已请求导出头像，请查看浏览器下载记录。'); })}>导出头像</button></div></section>}
      {profile && !draft && <GitHubUpdate key={profile.id} profile={profile} statuses={statuses} run={run}
        onOpen={() => void run(async () => {
          setPreview(null);
          await chrome.tabs.create({ url: 'https://github.com/settings/profile' });
        })}
        onRecord={(id, detail) => record('confirmed', detail, profile, id)} />}
      {!draft && <details className="demo"><summary>本地模拟社区 · 测试辅助填写</summary>{adapters.map(adapter => {
        const status = statuses.find(s => s.profileId === selected && s.platformId === adapter.id);
        const current = status?.revision === profile?.revision;
        return <div key={adapter.id} className="platform"><p className="muted">启动本地模拟服务后，可测试昵称和简介填写。</p><div className="actions"><button onClick={() => void run(async () => { setPreview(null); await chrome.tabs.create({ url: adapter.editUrl }); setNotice('页面打开后，请点击工具栏扩展图标授权，然后检测。'); })}>打开编辑页</button><button disabled={!profile || !!draft} onClick={() => void run(async () => { setPreview(null); const detected = await detect(); if (detected.adapter.id !== adapter.id) throw new Error('当前页面与所选平台不一致。'); setPreview({ ...detected, profileId: profile!.id, revision: profile!.revision, name: profile!.name, bio: profile!.bio }); })}>检测并预览</button></div>
        <p className="status">{!status ? '尚未处理' : !current ? '档案已修改，需重新更新' : ({ filled: '已填写，待你在网页保存', confirmed: '用户已确认完成', error: '填写失败，可重试' }[status.state])}</p>
        {status && <small>{new Date(status.at).toLocaleString('zh-CN')} · {status.detail}</small>}
        {current && status?.state === 'filled' && <button onClick={() => { if (confirm('你已在模拟页面点击保存，并检查保存结果了吗？')) void run(async () => { await record('confirmed', '用户声明已检查并保存', profile, adapter.id); setNotice('已记录你的确认。'); }); }}>我已在网页保存，确认完成</button>}
        </div>;
      })}</details>}
      {preview && profile && !draft && <section className="preview"><h2>确认本次填写</h2><p>目标：{preview.adapter.name}</p><small>{preview.before.url}</small><dl><dt>昵称 · 修改前</dt><dd>{preview.before.name || '（空）'}</dd><dt>昵称 · 将填写</dt><dd>{preview.name}</dd><dt>简介 · 修改前</dt><dd>{preview.before.bio || '（空）'}</dd><dt>简介 · 将填写</dt><dd>{preview.bio || '（清空简介）'}</dd></dl><p>将覆盖这两个字段。不会点击页面保存按钮。</p><div className="actions"><button className="primary" onClick={() => void run(async () => { if (profile.id !== preview.profileId || profile.revision !== preview.revision) throw new Error('档案已变化，请重新预览。'); try { await fill(preview); await record('filled', '仅填写，未自动保存', profile, preview.adapter.id); setNotice('已填写。请检查页面内容并亲自点击保存。'); } catch (e) { await record('error', '请检查页面、重新授权并检测', profile, preview.adapter.id); throw e; } finally { setPreview(null); } })}>确认填写昵称和简介</button><button onClick={() => setPreview(null)}>取消</button></div></section>}
    </fieldset><footer>资料留在本机 · 不读取账号密码 · 不自动提交</footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
