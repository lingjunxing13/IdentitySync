export interface Profile { id: string; label: string; name: string; bio: string; avatar?: Blob; revision: number }
export interface RecordState { profileId: string; platformId: string; revision: number; state: 'filled' | 'confirmed' | 'error'; detail: string; at: number }
export function validateProfile(p: Pick<Profile, 'label' | 'name' | 'bio'>) {
  if (!p.label.trim()) throw new Error('请填写档案名称。');
  if (!p.name.trim()) throw new Error('请填写昵称。');
  if (p.label.length > 40 || p.name.length > 80 || p.bio.length > 500) throw new Error('档案名最多 40 字，昵称最多 80 字，简介最多 500 字。');
}
