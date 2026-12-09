import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { loadAllMediaData, saveMediaData } from './mediaDb';
import { COLLECTION_TAGS, DEFAULT_SETTINGS, NOTE_COLORS } from './storage';
import { CollectionTag, KagozSettings, Note } from './types';

const AUTO_BACKUP_PATH = 'KAGOZ/kagoz-auto-backup.json';

export interface DeviceBackupRestoreResult {
  notes: Note[];
  settings?: KagozSettings;
  restoredCount: number;
}

export async function saveDeviceAutoBackup(
  notes: Note[],
  settings: KagozSettings
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const perm = await Filesystem.checkPermissions();
    if (perm.publicStorage !== 'granted') {
      // Do not trigger unsolicited OS permission popups silently; wait until user grants storage when exporting or on Android 10+ scoped Documents access
    }
    const media = await loadAllMediaData();
    const payload = JSON.stringify({
      notes,
      settings,
      media,
      autoBackup: true,
      exportedAt: new Date().toISOString(),
    });
    await Filesystem.writeFile({
      path: AUTO_BACKUP_PATH,
      data: payload,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function tryRestoreDeviceAutoBackup(): Promise<DeviceBackupRestoreResult | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const res = await Filesystem.readFile({
      path: AUTO_BACKUP_PATH,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    });
    if (typeof res.data !== 'string' || !res.data.trim()) return null;
    const parsed = JSON.parse(res.data) as {
      notes?: Partial<Note>[];
      settings?: Partial<KagozSettings>;
      media?: Record<string, string>;
    };
    if (!Array.isArray(parsed.notes) || parsed.notes.length === 0) {
      return null;
    }

    const restoredNotes: Note[] = parsed.notes.map((n) => ({
      id: typeof n.id === 'string' ? n.id : crypto.randomUUID(),
      title: typeof n.title === 'string' ? n.title : '',
      body: typeof n.body === 'string' ? n.body.replace(/\\n/g, '\n') : '',
      tag: COLLECTION_TAGS.includes(n.tag as CollectionTag)
        ? (n.tag as CollectionTag)
        : 'Personal',
      color: typeof n.color === 'string' ? n.color : NOTE_COLORS[0],
      pinned: Boolean(n.pinned),
      archived: Boolean(n.archived),
      trashed: Boolean(n.trashed),
      updated: typeof n.updated === 'number' ? n.updated : Date.now(),
      attachments: Array.isArray(n.attachments)
        ? n.attachments.filter(
            (a) =>
              a &&
              typeof a.id === 'string' &&
              (a.kind === 'photo' || a.kind === 'voice')
          )
        : [],
    }));

    if (parsed.media && typeof parsed.media === 'object') {
      const mediaEntries = Object.entries(parsed.media).filter(
        (entry): entry is [string, string] =>
          typeof entry[0] === 'string' && typeof entry[1] === 'string'
      );
      await Promise.all(
        mediaEntries.map(([id, dataUrl]) => saveMediaData(id, dataUrl))
      );
    }

    const restoredSettings =
      parsed.settings && typeof parsed.settings === 'object'
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : undefined;

    return {
      notes: restoredNotes,
      settings: restoredSettings,
      restoredCount: restoredNotes.length,
    };
  } catch {
    return null;
  }
}
