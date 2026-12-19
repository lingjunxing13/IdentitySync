import { openDB } from 'idb';
import type { Profile, RecordState } from './model';
const db = () => openDB('identity-sync', 1, { upgrade(db) {
  db.createObjectStore('profiles', { keyPath: 'id' });
  db.createObjectStore('status', { keyPath: ['profileId', 'platformId'] });
  db.createObjectStore('settings');
} });
export const repository = {
  async profiles(): Promise<Profile[]> { return (await db()).getAll('profiles'); },
  async save(profile: Profile) { return (await db()).put('profiles', profile); },
  async selected(): Promise<string | undefined> { return (await db()).get('settings', 'selected'); },
  async select(id: string) { return (await db()).put('settings', id, 'selected'); },
  async statuses(): Promise<RecordState[]> { return (await db()).getAll('status'); },
  async status(value: RecordState) { return (await db()).put('status', value); },
  async remove(id: string) {
    const tx = (await db()).transaction(['profiles', 'status', 'settings'], 'readwrite');
    await tx.objectStore('profiles').delete(id);
    for (const key of await tx.objectStore('status').getAllKeys()) if (Array.isArray(key) && key[0] === id) await tx.objectStore('status').delete(key);
    if (await tx.objectStore('settings').get('selected') === id) await tx.objectStore('settings').delete('selected');
    await tx.done;
  },
};
