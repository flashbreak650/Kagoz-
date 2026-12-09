import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import { COLLECTION_TAGS, DEFAULT_SETTINGS, NOTE_COLORS } from './storage';
import { CollectionTag, KagozSettings, Note } from './types';

const syncedCloudNoteIds = new Set<string>();
let profileExistsInCloud = false;

export interface CloudSyncResult {
  mergedNotes: Note[];
  mergedSettings: KagozSettings;
  restoredCount: number;
}

function sanitizeSettingsForCloud(settings: KagozSettings): KagozSettings {
  return {
    language: settings.language === 'en' ? 'en' : 'bn',
    theme:
      settings.theme === 'sepia' || settings.theme === 'dark'
        ? settings.theme
        : 'light',
    fontSize: String(settings.fontSize || '15').slice(0, 8),
    compact: Boolean(settings.compact),
    wordCount: Boolean(settings.wordCount),
    defaultTag: COLLECTION_TAGS.includes(settings.defaultTag)
      ? settings.defaultTag
      : 'Personal',
    defaultTitle: String(settings.defaultTitle || '').slice(0, 120),
    sort:
      settings.sort === 'oldest' || settings.sort === 'az'
        ? settings.sort
        : 'recent',
    lineHeight: String(settings.lineHeight || '1.9').slice(0, 8),
    preview: Boolean(settings.preview),
    timestamps: Boolean(settings.timestamps),
    autosave: Boolean(settings.autosave),
    noteColor: String(settings.noteColor || NOTE_COLORS[0]).slice(0, 24),
  };
}

function sanitizeNoteForCloud(uid: string, note: Note) {
  const safeId = note.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || 'note';
  const safeTag: CollectionTag = COLLECTION_TAGS.includes(note.tag)
    ? note.tag
    : 'Personal';
  return {
    id: safeId,
    ownerId: uid,
    title: String(note.title || '').slice(0, 300),
    body: String(note.body || '').slice(0, 120000),
    tag: safeTag,
    color: String(note.color || NOTE_COLORS[0]).slice(0, 24),
    pinned: Boolean(note.pinned),
    archived: Boolean(note.archived),
    trashed: Boolean(note.trashed),
    clientUpdated: Math.max(0, Math.floor(Number(note.updated) || Date.now())),
  };
}

export function subscribeCloudAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      syncedCloudNoteIds.clear();
      profileExistsInCloud = false;
    }
    callback(user);
  });
}

export async function signInForCloudBackup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFromCloudBackup(): Promise<void> {
  syncedCloudNoteIds.clear();
  profileExistsInCloud = false;
  await signOut(auth);
}

export async function syncProfileToCloud(
  user: User,
  settings: KagozSettings
): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}/private/profile`;
  const profileRef = doc(db, 'users', user.uid, 'private', 'profile');
  const safeSettings = sanitizeSettingsForCloud(settings);

  try {
    if (!profileExistsInCloud) {
      const snap = await getDoc(profileRef);
      profileExistsInCloud = snap.exists();
    }

    if (profileExistsInCloud) {
      await updateDoc(profileRef, {
        email: (user.email || '').slice(0, 254),
        displayName: (user.displayName || '').slice(0, 120),
        settings: safeSettings,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(profileRef, {
        ownerId: user.uid,
        email: (user.email || '').slice(0, 254),
        displayName: (user.displayName || '').slice(0, 120),
        settings: safeSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profileExistsInCloud = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertNoteToCloud(
  uid: string,
  note: Note
): Promise<void> {
  const safe = sanitizeNoteForCloud(uid, note);
  const path = `users/${uid}/notes/${safe.id}`;
  const noteRef = doc(db, 'users', uid, 'notes', safe.id);

  try {
    if (syncedCloudNoteIds.has(safe.id)) {
      await updateDoc(noteRef, {
        title: safe.title,
        body: safe.body,
        tag: safe.tag,
        color: safe.color,
        pinned: safe.pinned,
        archived: safe.archived,
        trashed: safe.trashed,
        clientUpdated: safe.clientUpdated,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const snap = await getDoc(noteRef);
    if (snap.exists()) {
      syncedCloudNoteIds.add(safe.id);
      await updateDoc(noteRef, {
        title: safe.title,
        body: safe.body,
        tag: safe.tag,
        color: safe.color,
        pinned: safe.pinned,
        archived: safe.archived,
        trashed: safe.trashed,
        clientUpdated: safe.clientUpdated,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(noteRef, {
        ...safe,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      syncedCloudNoteIds.add(safe.id);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNoteFromCloud(
  uid: string,
  noteId: string
): Promise<void> {
  const safeId = noteId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  if (!safeId) return;
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', safeId));
    syncedCloudNoteIds.delete(safeId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pullAndMergeCloudBackup(
  user: User,
  localNotes: Note[],
  localSettings: KagozSettings
): Promise<CloudSyncResult> {
  if (!user.emailVerified) {
    return {
      mergedNotes: localNotes,
      mergedSettings: localSettings,
      restoredCount: 0,
    };
  }

  const uid = user.uid;
  const profilePath = `users/${uid}/private/profile`;
  const notesPath = `users/${uid}/notes`;

  let mergedSettings = localSettings;
  try {
    const profileSnap = await getDoc(
      doc(db, 'users', uid, 'private', 'profile')
    );
    if (profileSnap.exists()) {
      profileExistsInCloud = true;
      const data = profileSnap.data();
      if (data?.settings && typeof data.settings === 'object') {
        mergedSettings = sanitizeSettingsForCloud({
          ...DEFAULT_SETTINGS,
          ...localSettings,
          ...data.settings,
        });
      }
    } else {
      profileExistsInCloud = false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const cloudNotes: Note[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'notes'),
      where('ownerId', '==', uid),
      limit(250)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const id = typeof d.id === 'string' ? d.id : docSnap.id;
      syncedCloudNoteIds.add(id);
      cloudNotes.push({
        id,
        title: typeof d.title === 'string' ? d.title : '',
        body: typeof d.body === 'string' ? d.body : '',
        tag: COLLECTION_TAGS.includes(d.tag) ? d.tag : 'Personal',
        color: typeof d.color === 'string' ? d.color : NOTE_COLORS[0],
        pinned: Boolean(d.pinned),
        archived: Boolean(d.archived),
        trashed: Boolean(d.trashed),
        updated:
          typeof d.clientUpdated === 'number' ? d.clientUpdated : Date.now(),
        attachments: [],
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, notesPath);
  }

  const localMap = new Map<string, Note>();
  for (const n of localNotes) {
    localMap.set(n.id, n);
  }

  let restoredCount = 0;
  const mergedMap = new Map<string, Note>(localMap);

  for (const cn of cloudNotes) {
    const existing = mergedMap.get(cn.id);
    if (!existing) {
      mergedMap.set(cn.id, cn);
      restoredCount += 1;
    } else if (cn.updated > existing.updated) {
      mergedMap.set(cn.id, {
        ...cn,
        attachments: existing.attachments ?? [],
      });
    }
  }

  // Push any local-only or newer local notes back up to Firestore
  const cloudMap = new Map(cloudNotes.map((n) => [n.id, n]));
  const toPush: Note[] = [];
  for (const note of mergedMap.values()) {
    const cloudMatch = cloudMap.get(note.id);
    if (!cloudMatch || note.updated > cloudMatch.updated) {
      toPush.push(note);
    }
  }

  await syncProfileToCloud(user, mergedSettings);
  await Promise.all(toPush.map((n) => upsertNoteToCloud(uid, n)));

  const mergedNotes = Array.from(mergedMap.values()).sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated
  );

  return {
    mergedNotes,
    mergedSettings,
    restoredCount,
  };
}
