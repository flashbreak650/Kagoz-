import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LockScreen } from './components/LockScreen';
import { NoteEditor } from './components/NoteEditor';
import { NoteList } from './components/NoteList';
import { SettingsPage } from './components/SettingsPage';
import { ShareModal } from './components/ShareModal';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import { UpdateModal } from './components/UpdateModal';
import {
  AppReleaseInfo,
  fetchLatestRelease,
  setDismissedUpdateTag,
} from './appUpdate';
import { User } from 'firebase/auth';
import {
  saveDeviceAutoBackup,
  tryRestoreDeviceAutoBackup,
} from './autoBackup';
import {
  deleteNoteFromCloud,
  pullAndMergeCloudBackup,
  signInForCloudBackup,
  signOutFromCloudBackup,
  subscribeCloudAuth,
  syncProfileToCloud,
  upsertNoteToCloud,
} from './cloudSync';
import { exportBlobFile } from './fileExport';
import { getStrings } from './i18n';
import {
  clearAllMediaData,
  deleteMediaData,
  loadAllMediaData,
  saveMediaData,
} from './mediaDb';
import { exportNotesToPdf } from './pdf';
import {
  COLLECTION_TAGS,
  DEFAULT_LOCK_STATE,
  DEFAULT_SETTINGS,
  SEED_NOTES,
  clearStorage,
  hashPin,
  loadLockState,
  loadNotes,
  loadSettings,
  saveLockState,
  saveNotes,
  saveSettings,
} from './storage';
import {
  CollectionTag,
  ConfirmDialogState,
  FilterValue,
  KagozSettings,
  LockState,
  Note,
} from './types';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+)/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64 ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const [settings, setSettings] = useState<KagozSettings>(() => loadSettings());
  const [lockState, setLockState] = useState<LockState>(() => loadLockState());
  const [showSplash, setShowSplash] = useState(true);
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const initial = loadLockState();
    return Boolean(initial.enabled && initial.pinHash);
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterValue>('All notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareNote, setShareNote] = useState<Note | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null
  );
  const [availableUpdate, setAvailableUpdate] = useState<AppReleaseInfo | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudConnecting, setCloudConnecting] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<number | null>(
    null
  );

  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const autoUpdateCheckedRef = useRef(false);
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const syncedNoteTimestampsRef = useRef<Map<string, number>>(new Map());
  const syncedSettingsSnapshotRef = useRef<string>('');
  const initialCloudPulledUidRef = useRef<string | null>(null);
  const deviceRestoreCheckedRef = useRef(false);

  const t = useMemo(() => getStrings(settings.language), [settings.language]);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2200);
  }, []);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveSettings(settings);
    document.body.dataset.theme = settings.theme;
    document.body.classList.toggle('compact', Boolean(settings.compact));
    document.documentElement.style.setProperty(
      '--font',
      `${settings.fontSize}px`
    );
    document.documentElement.style.setProperty(
      '--lineHeight',
      settings.lineHeight
    );
  }, [settings]);

  // On fresh install, silently check Documents/KAGOZ/kagoz-auto-backup.json
  useEffect(() => {
    if (deviceRestoreCheckedRef.current) return;
    deviceRestoreCheckedRef.current = true;
    const hasSavedNotes = Boolean(localStorage.getItem('kagoz.notes'));
    if (hasSavedNotes) return;

    void tryRestoreDeviceAutoBackup().then((restored) => {
      if (!restored || restored.notes.length === 0) return;
      setNotes(restored.notes);
      if (restored.settings) {
        setSettings(restored.settings);
      }
      showToast(t.toastDeviceRestored(restored.restoredCount));
    });
  }, [showToast, t]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    return subscribeCloudAuth((user) => {
      setCloudUser(user);
      setCloudAuthReady(true);
      if (!user) {
        initialCloudPulledUidRef.current = null;
        syncedNoteTimestampsRef.current.clear();
        syncedSettingsSnapshotRef.current = '';
      }
    });
  }, []);

  const runCloudPullAndMerge = useCallback(
    async (user: User, silent = false) => {
      setCloudSyncing(true);
      try {
        const result = await pullAndMergeCloudBackup(
          user,
          notesRef.current,
          settingsRef.current
        );
        const snapMap = new Map<string, number>();
        result.mergedNotes.forEach((n) => snapMap.set(n.id, n.updated));
        syncedNoteTimestampsRef.current = snapMap;
        syncedSettingsSnapshotRef.current = JSON.stringify(
          result.mergedSettings
        );
        setNotes(result.mergedNotes);
        setSettings(result.mergedSettings);
        setCloudLastSyncedAt(Date.now());
        if (result.restoredCount > 0) {
          showToast(t.toastCloudRestored(result.restoredCount));
        } else if (!silent) {
          showToast(t.toastCloudSynced);
        }
      } catch {
        if (!silent) {
          showToast(t.toastCloudSignInFailed);
        }
      } finally {
        setCloudSyncing(false);
      }
    },
    [showToast, t]
  );

  // Automatically restore & sync once when authenticated user boots app
  useEffect(() => {
    if (!cloudAuthReady || !cloudUser) return;
    if (initialCloudPulledUidRef.current === cloudUser.uid) return;
    initialCloudPulledUidRef.current = cloudUser.uid;
    void runCloudPullAndMerge(cloudUser, true);
  }, [cloudAuthReady, cloudUser, runCloudPullAndMerge]);

  // Debounced automatic backup (Device Snapshot + Incremental Cloud Sync)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void saveDeviceAutoBackup(notes, settings);

      if (!cloudAuthReady || !cloudUser || !cloudUser.emailVerified) return;
      if (initialCloudPulledUidRef.current !== cloudUser.uid) return;

      const changedNotes = notes.filter(
        (n) => syncedNoteTimestampsRef.current.get(n.id) !== n.updated
      );
      const settingsJson = JSON.stringify(settings);
      const settingsChanged = settingsJson !== syncedSettingsSnapshotRef.current;

      if (changedNotes.length === 0 && !settingsChanged) return;

      void (async () => {
        try {
          if (settingsChanged) {
            await syncProfileToCloud(cloudUser, settings);
            syncedSettingsSnapshotRef.current = settingsJson;
          }
          if (changedNotes.length > 0) {
            await Promise.all(
              changedNotes.map(async (n) => {
                await upsertNoteToCloud(cloudUser.uid, n);
                syncedNoteTimestampsRef.current.set(n.id, n.updated);
              })
            );
          }
          setCloudLastSyncedAt(Date.now());
        } catch {
          // Will retry on next edit or manual sync
        }
      })();
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [notes, settings, cloudAuthReady, cloudUser]);

  const handleConnectCloud = useCallback(async () => {
    setCloudConnecting(true);
    try {
      const user = await signInForCloudBackup();
      initialCloudPulledUidRef.current = user.uid;
      await runCloudPullAndMerge(user, false);
    } catch {
      showToast(t.toastCloudSignInFailed);
    } finally {
      setCloudConnecting(false);
    }
  }, [runCloudPullAndMerge, showToast, t]);

  const handleSyncCloudNow = useCallback(async () => {
    if (!cloudUser) return;
    await runCloudPullAndMerge(cloudUser, false);
  }, [cloudUser, runCloudPullAndMerge]);

  const handleDisconnectCloud = useCallback(async () => {
    await signOutFromCloudBackup();
    showToast(t.toastCloudDisconnected);
  }, [showToast, t]);

  useEffect(() => {
    if (showSplash || isLocked || autoUpdateCheckedRef.current) return;
    autoUpdateCheckedRef.current = true;
    const timer = window.setTimeout(() => {
      void fetchLatestRelease(false)
        .then((res) => {
          if (res.hasUpdate && res.release) {
            setAvailableUpdate(res.release);
          }
        })
        .catch(() => {
          // Silent failure when offline
        });
    }, 750);
    return () => window.clearTimeout(timer);
  }, [showSplash, isLocked]);

  const handleManualUpdateCheck = useCallback(async () => {
    try {
      const res = await fetchLatestRelease(true);
      if (res.hasUpdate && res.release) {
        setAvailableUpdate(res.release);
      } else {
        showToast(t.toastAlreadyLatest);
      }
    } catch {
      showToast(t.toastUpdateCheckFailed);
    }
  }, [showToast, t]);

  const counts = useMemo(() => {
    const active = notes.filter((n) => !n.archived && !n.trashed);
    const byTag = COLLECTION_TAGS.reduce(
      (acc, tag) => {
        acc[tag] = active.filter((n) => n.tag === tag).length;
        return acc;
      },
      {} as Record<CollectionTag, number>
    );

    return {
      all: active.length,
      pinned: active.filter((n) => n.pinned).length,
      archive: notes.filter((n) => n.archived && !n.trashed).length,
      trash: notes.filter((n) => n.trashed).length,
      byTag,
    };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = notes.filter((n) => {
      if (activeFilter === 'Trash') return n.trashed;
      if (activeFilter === 'Archive') return n.archived && !n.trashed;
      return !n.archived && !n.trashed;
    });

    if (activeFilter === 'Pinned') {
      list = list.filter((n) => n.pinned);
    } else if (COLLECTION_TAGS.includes(activeFilter as CollectionTag)) {
      list = list.filter((n) => n.tag === activeFilter);
    }

    if (q) {
      list = list.filter((n) =>
        `${n.title} ${n.body}`.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    if (settings.sort === 'oldest') {
      sorted.sort((a, b) => a.updated - b.updated);
    } else if (settings.sort === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      sorted.sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated
      );
    }

    return sorted;
  }, [notes, activeFilter, searchQuery, settings.sort]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) ?? null,
    [notes, activeId]
  );

  const activeNoteNumber = useMemo(() => {
    if (!activeNote) return 1;
    const idx = notes.findIndex((n) => n.id === activeNote.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [notes, activeNote]);

  const handleGoHome = useCallback(() => {
    setActiveId(null);
    setMobileEditorOpen(true);
  }, []);

  const handleSelectFilter = useCallback((filter: FilterValue) => {
    setActiveFilter(filter);
    setActiveId(null);
    setMobileEditorOpen(false);
  }, []);

  const handleCreateNote = useCallback(() => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: settings.defaultTitle || '',
      body: '',
      tag: COLLECTION_TAGS.includes(activeFilter as CollectionTag)
        ? (activeFilter as CollectionTag)
        : settings.defaultTag,
      color: settings.noteColor,
      pinned: false,
      archived: false,
      trashed: false,
      updated: Date.now(),
    };

    setNotes((prev) => [newNote, ...prev]);
    setActiveId(newNote.id);
    setActiveFilter('All notes');
    setMobileEditorOpen(true);
    window.setTimeout(() => titleInputRef.current?.focus(), 80);
  }, [activeFilter, settings.defaultTag, settings.defaultTitle, settings.noteColor]);

  // Global keyboard shortcuts with proper layer-aware Escape handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileEditorOpen(false);
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNote();
      } else if (e.key === 'Escape') {
        if (confirmDialog || shareNote || availableUpdate) return;
        if (settingsOpen) {
          setSettingsOpen(false);
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        } else if (mobileEditorOpen) {
          setMobileEditorOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isLocked,
    confirmDialog,
    shareNote,
    availableUpdate,
    settingsOpen,
    mobileMenuOpen,
    mobileEditorOpen,
    handleCreateNote,
  ]);

  const handleSelectNote = (id: string) => {
    setActiveId(id);
    setMobileEditorOpen(true);
  };

  const handleUpdateNote = useCallback((id: string, changes: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, ...changes, updated: Date.now() } : n
      )
    );
  }, []);

  const handleTogglePin = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const nextPinned = !target.pinned;
    handleUpdateNote(id, { pinned: nextPinned });
    showToast(nextPinned ? t.toastPinned : t.toastUnpinned);
  };

  const handleToggleArchive = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    handleUpdateNote(id, { archived: !target.archived, trashed: false });
    setActiveId(null);
    setMobileEditorOpen(false);
    showToast(t.toastArchiveUpdated);
  };

  const handleTrash = (id: string) => {
    handleUpdateNote(id, { trashed: true, archived: false });
    if (activeId === id) {
      setActiveId(null);
      setMobileEditorOpen(false);
    }
    showToast(t.toastMovedToTrash);
  };

  const handleRestore = (id: string) => {
    handleUpdateNote(id, { trashed: false, archived: false });
    setActiveId(null);
    setMobileEditorOpen(false);
    showToast(t.toastRestored);
  };

  const handleDuplicate = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const copy: Note = {
      ...target,
      id: crypto.randomUUID(),
      title: `${target.title} (Copy)`,
      pinned: false,
      updated: Date.now(),
    };
    setNotes((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    showToast(t.toastDuplicated);
  };

  const handleCopyNote = async (title: string, body: string) => {
    const text = [title.trim(), body.trim()].filter(Boolean).join('\n\n');
    if (!text) {
      showToast(t.toastNothingToCopy);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.toastCopied);
    } catch {
      showToast(t.toastCopyFailed);
    }
  };

  const handleDeleteForever = (id: string) => {
    const target = notes.find((n) => n.id === id);
    setConfirmDialog({
      title: t.confirmDeleteTitle,
      message: t.confirmDeleteMsg,
      confirmLabel: t.confirmDeleteBtn,
      danger: true,
      onConfirm: () => {
        if (target?.attachments?.length) {
          target.attachments.forEach((a) => {
            void deleteMediaData(a.id);
          });
        }
        if (cloudUser?.emailVerified) {
          void deleteNoteFromCloud(cloudUser.uid, id);
        }
        syncedNoteTimestampsRef.current.delete(id);
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (activeId === id) {
          setActiveId(null);
          setMobileEditorOpen(false);
        }
        showToast(t.toastDeletedForever);
      },
    });
  };

  const handleUpdateSetting = <K extends keyof KagozSettings>(
    key: K,
    value: KagozSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    if (key === 'defaultTag' || key === 'defaultTitle' || key === 'language') {
      const nextStrings =
        key === 'language'
          ? getStrings(value as KagozSettings['language'])
          : t;
      showToast(nextStrings.toastSettingsSaved);
    }
  };

  const handleExportBackup = async () => {
    try {
      const media = await loadAllMediaData();
      const payload = JSON.stringify(
        {
          notes,
          settings,
          media,
          version: '1.5.0',
          exportedAt: new Date().toISOString(),
        },
        null,
        2
      );
      const mode = await exportBlobFile(
        new Blob([payload], { type: 'application/json' }),
        'kagoz-backup.json',
        'KAGOZ Backup'
      );
      showToast(
        mode === 'native-saved'
          ? t.toastBackupSavedNative
          : t.toastBackupDownloaded
      );
    } catch {
      showToast(t.toastBackupFailed);
    }
  };

  const handleExportText = async () => {
    const activeList = notes.filter((n) => !n.trashed);
    if (activeList.length === 0) {
      showToast(t.toastNoNotesToExport);
      return;
    }
    try {
      const text = activeList
        .map(
          (n) =>
            `# ${n.title || 'Untitled'}\nCollection: ${n.tag}\nUpdated: ${new Date(
              n.updated
            ).toLocaleString()}\n\n${n.body}\n\n--------------------\n`
        )
        .join('\n');
      const mode = await exportBlobFile(
        new Blob([text], { type: 'text/plain;charset=utf-8' }),
        'kagoz-notes.txt',
        'KAGOZ Notes (TXT)'
      );
      showToast(
        mode === 'native-saved' ? t.toastFileSavedNative : t.toastTxtDownloaded
      );
    } catch {
      showToast(t.toastTxtFailed);
    }
  };

  const handleExportPdf = async (targetNote?: Note) => {
    const list = targetNote
      ? [targetNote]
      : activeNote
        ? [activeNote]
        : notes.filter((n) => !n.trashed);

    if (list.length === 0) {
      showToast(t.toastNoNotesForPdf);
      return;
    }

    try {
      const safeName =
        list.length === 1 && list[0].title.trim()
          ? `${list[0].title.trim().slice(0, 40).replace(/[/\\?%*:|"<>]/g, '-')}.pdf`
          : 'kagoz-notes.pdf';
      const mode = await exportNotesToPdf(list, safeName);
      showToast(
        mode === 'native-saved' ? t.toastPdfSavedNative : t.toastPdfDownloaded
      );
    } catch {
      showToast(t.toastPdfFailed);
    }
  };

  const handleExportSingleText = async (target: Note) => {
    const title = target.title.trim() || 'Untitled';
    const text = `# ${title}\nCollection: ${target.tag}\nUpdated: ${new Date(
      target.updated
    ).toLocaleString()}\n\n${target.body}\n`;
    const safeName = target.title.trim()
      ? `${target.title.trim().slice(0, 40).replace(/[/\\?%*:|"<>]/g, '-')}.txt`
      : 'kagoz-note.txt';
    try {
      const mode = await exportBlobFile(
        new Blob([text], { type: 'text/plain;charset=utf-8' }),
        safeName,
        title
      );
      showToast(
        mode === 'native-saved' ? t.toastFileSavedNative : t.toastTxtDownloaded
      );
    } catch {
      showToast(t.toastTxtFailed);
    }
  };

  const handleExportAttachment = async (filename: string, dataUrl: string) => {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const mode = await exportBlobFile(blob, filename, filename);
      showToast(
        mode === 'native-saved'
          ? t.toastAttachmentSavedNative
          : t.toastAttachmentDownloaded
      );
    } catch {
      showToast(t.toastAttachmentFailed);
    }
  };

  const handleShareNote = async (target: Note) => {
    const title = target.title.trim() || 'KAGOZ Note';
    const body = target.body.trim();
    if (!target.title.trim() && !body) {
      showToast(t.toastNothingToShare);
      return;
    }

    const text = [target.title.trim(), body].filter(Boolean).join('\n\n');
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    setShareNote(target);
  };

  const handleUnlock = async (pin: string): Promise<boolean> => {
    const hashed = await hashPin(pin);
    if (hashed === lockState.pinHash) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const handleEnableLock = async (pin: string) => {
    const pinHash = await hashPin(pin);
    const next: LockState = { enabled: true, pinHash };
    saveLockState(next);
    setLockState(next);
    showToast(t.toastLockEnabled);
  };

  const handleChangePin = async (
    currentPin: string,
    nextPin: string
  ): Promise<boolean> => {
    const currentHash = await hashPin(currentPin);
    if (currentHash !== lockState.pinHash) return false;
    const pinHash = await hashPin(nextPin);
    const next: LockState = { enabled: true, pinHash };
    saveLockState(next);
    setLockState(next);
    showToast(t.toastPinUpdated);
    return true;
  };

  const handleDisableLock = async (currentPin: string): Promise<boolean> => {
    const currentHash = await hashPin(currentPin);
    if (currentHash !== lockState.pinHash) return false;
    saveLockState(DEFAULT_LOCK_STATE);
    setLockState(DEFAULT_LOCK_STATE);
    setIsLocked(false);
    showToast(t.toastLockDisabled);
    return true;
  };

  const handleLockNow = () => {
    if (!lockState.enabled || !lockState.pinHash) return;
    setSettingsOpen(false);
    setMobileMenuOpen(false);
    setShareNote(null);
    setIsLocked(true);
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.notes)) throw new Error('Invalid');
        const imported: Note[] = parsed.notes.map((n: Partial<Note>) => ({
          id: typeof n.id === 'string' ? n.id : crypto.randomUUID(),
          title: typeof n.title === 'string' ? n.title : '',
          body: typeof n.body === 'string' ? n.body.replace(/\\n/g, '\n') : '',
          tag: COLLECTION_TAGS.includes(n.tag as CollectionTag)
            ? (n.tag as CollectionTag)
            : 'Personal',
          color: typeof n.color === 'string' ? n.color : settings.noteColor,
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

        const mediaEntries: [string, string][] =
          parsed.media && typeof parsed.media === 'object'
            ? Object.entries(parsed.media).filter(
                (entry): entry is [string, string] =>
                  typeof entry[0] === 'string' && typeof entry[1] === 'string'
              )
            : [];

        const restoreMedia = async (replaceAll: boolean) => {
          if (replaceAll) {
            await clearAllMediaData();
          }
          await Promise.all(
            mediaEntries.map(([id, dataUrl]) => saveMediaData(id, dataUrl))
          );
        };

        setConfirmDialog({
          title: t.confirmRestoreTitle,
          message: t.confirmRestoreMsg,
          confirmLabel: t.confirmRestoreAdd,
          secondaryLabel: t.confirmRestoreReplace,
          onConfirm: () => {
            void restoreMedia(false).then(() => {
              setNotes((prev) => [...imported, ...prev]);
              if (parsed.settings) {
                setSettings((prev) => ({ ...prev, ...parsed.settings }));
              }
              showToast(t.toastBackupRestored);
            });
          },
          onSecondary: () => {
            void restoreMedia(true).then(() => {
              setNotes(imported);
              if (parsed.settings) {
                setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
              }
              showToast(t.toastBackupRestored);
            });
          },
        });
      } catch {
        setConfirmDialog({
          title: t.confirmInvalidTitle,
          message: t.confirmInvalidMsg,
          confirmLabel: t.confirmOk,
          onConfirm: () => {},
        });
      }
    };
    reader.readAsText(file);
  };

  const handleClearTrash = () => {
    if (counts.trash === 0) {
      showToast(t.toastTrashAlreadyEmpty);
      return;
    }
    setConfirmDialog({
      title: t.confirmEmptyTrashTitle,
      message: t.confirmEmptyTrashMsg(counts.trash),
      confirmLabel: t.confirmEmptyTrashBtn,
      danger: true,
      onConfirm: () => {
        const trashedList = notes.filter((n) => n.trashed);
        trashedList.forEach((n) => {
          n.attachments?.forEach((a) => {
            void deleteMediaData(a.id);
          });
          if (cloudUser?.emailVerified) {
            void deleteNoteFromCloud(cloudUser.uid, n.id);
          }
          syncedNoteTimestampsRef.current.delete(n.id);
        });
        setNotes((prev) => prev.filter((n) => !n.trashed));
        if (activeNote?.trashed) {
          setActiveId(null);
        }
        showToast(t.toastTrashCleared);
      },
    });
  };

  const handleResetAll = () => {
    setConfirmDialog({
      title: t.confirmResetTitle,
      message: t.confirmResetMsg,
      confirmLabel: t.confirmResetBtn,
      danger: true,
      onConfirm: () => {
        clearStorage();
        void clearAllMediaData();
        setNotes(SEED_NOTES);
        setSettings(DEFAULT_SETTINGS);
        setLockState(DEFAULT_LOCK_STATE);
        setIsLocked(false);
        setActiveId(null);
        setSettingsOpen(false);
        showToast(t.toastResetDone);
      },
    });
  };

  return (
    <>
      <AnimatePresence>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      </AnimatePresence>

      {isLocked && lockState.enabled && lockState.pinHash ? (
        <>
          <LockScreen language={settings.language} onUnlock={handleUnlock} />
          {toastMsg && <div className="kagoz-toast">{toastMsg}</div>}
        </>
      ) : (
        <div className="kagoz-app">
          <Sidebar
            language={settings.language}
            activeFilter={activeFilter}
            isHomeView={activeId === null}
            counts={counts}
            onGoHome={handleGoHome}
            onSelectFilter={handleSelectFilter}
            onCreateNote={handleCreateNote}
            onOpenSettings={() => setSettingsOpen(true)}
            lockEnabled={lockState.enabled}
            onLockNow={handleLockNow}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          <NoteList
            notes={filteredNotes}
            activeId={activeId}
            activeFilter={activeFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            onSelectNote={handleSelectNote}
            settings={settings}
            hiddenOnMobile={mobileEditorOpen}
          />

          <NoteEditor
            note={activeNote}
            noteNumber={activeNoteNumber}
            allNotes={notes}
            counts={counts}
            settings={settings}
            titleInputRef={titleInputRef}
            onUpdateNote={handleUpdateNote}
            onUpdateSetting={handleUpdateSetting}
            onTogglePin={handleTogglePin}
            onToggleArchive={handleToggleArchive}
            onTrash={handleTrash}
            onRestore={handleRestore}
            onDuplicate={handleDuplicate}
            onDeleteForever={handleDeleteForever}
            onClearTrash={handleClearTrash}
            onCreateNote={handleCreateNote}
            onSelectNote={handleSelectNote}
            onSelectFilter={handleSelectFilter}
            onGoHome={handleGoHome}
            onBackToList={() => setMobileEditorOpen(false)}
            onExportBackup={handleExportBackup}
            onExportPdf={handleExportPdf}
            onCopyNote={handleCopyNote}
            onShareNote={handleShareNote}
            onExportAttachment={(name, dataUrl) =>
              void handleExportAttachment(name, dataUrl)
            }
            onShowToast={showToast}
            visibleOnMobile={mobileEditorOpen}
          />

          <SettingsPage
            open={settingsOpen}
            settings={settings}
            lockEnabled={lockState.enabled}
            onUpdateSetting={handleUpdateSetting}
            onEnableLock={handleEnableLock}
            onChangePin={handleChangePin}
            onDisableLock={handleDisableLock}
            onLockNow={handleLockNow}
            onExportBackup={() => void handleExportBackup()}
            onImportBackup={handleImportBackup}
            onExportText={() => void handleExportText()}
            onExportPdf={() => void handleExportPdf()}
            onClearTrash={handleClearTrash}
            onResetAll={handleResetAll}
            onCheckUpdate={handleManualUpdateCheck}
            cloudUser={cloudUser}
            cloudConnecting={cloudConnecting}
            cloudSyncing={cloudSyncing}
            cloudLastSyncedAt={cloudLastSyncedAt}
            onConnectCloud={handleConnectCloud}
            onSyncCloudNow={handleSyncCloudNow}
            onDisconnectCloud={handleDisconnectCloud}
            onClose={() => setSettingsOpen(false)}
          />

          <ShareModal
            language={settings.language}
            note={shareNote}
            onCopyNote={handleCopyNote}
            onExportPdf={handleExportPdf}
            onExportSingleText={handleExportSingleText}
            onClose={() => setShareNote(null)}
          />

          <AnimatePresence>
            {availableUpdate && (
              <UpdateModal
                language={settings.language}
                release={availableUpdate}
                onRemindLater={(tagName) => setDismissedUpdateTag(tagName)}
                onClose={() => setAvailableUpdate(null)}
              />
            )}
          </AnimatePresence>

          <ConfirmDialog
            language={settings.language}
            dialog={confirmDialog}
            onClose={() => setConfirmDialog(null)}
          />

          {toastMsg && <div className="kagoz-toast">{toastMsg}</div>}
        </div>
      )}
    </>
  );
}
