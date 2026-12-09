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
import { exportBlobFile } from './fileExport';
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

  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const autoUpdateCheckedRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2000);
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
        showToast('আপনি সর্বশেষ ভার্সন ব্যবহার করছেন');
      }
    } catch {
      showToast('আপডেট চেক করা যায়নি');
    }
  }, [showToast]);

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
    showToast(nextPinned ? 'পিন করা হয়েছে' : 'পিন সরানো হয়েছে');
  };

  const handleToggleArchive = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    handleUpdateNote(id, { archived: !target.archived, trashed: false });
    setActiveId(null);
    setMobileEditorOpen(false);
    showToast('আর্কাইভ আপডেট হয়েছে');
  };

  const handleTrash = (id: string) => {
    handleUpdateNote(id, { trashed: true, archived: false });
    if (activeId === id) {
      setActiveId(null);
      setMobileEditorOpen(false);
    }
    showToast('ট্র্যাশে পাঠানো হয়েছে');
  };

  const handleRestore = (id: string) => {
    handleUpdateNote(id, { trashed: false, archived: false });
    setActiveId(null);
    setMobileEditorOpen(false);
    showToast('নোট ফিরিয়ে আনা হয়েছে');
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
    showToast('নোট কপি হয়েছে');
  };

  const handleCopyNote = async (title: string, body: string) => {
    const text = [title.trim(), body.trim()].filter(Boolean).join('\n\n');
    if (!text) {
      showToast('কপি করার মতো লেখা নেই');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('নোট কপি হয়েছে');
    } catch {
      showToast('কপি করা যায়নি');
    }
  };

  const handleDeleteForever = (id: string) => {
    const target = notes.find((n) => n.id === id);
    setConfirmDialog({
      title: 'স্থায়ীভাবে মুছে ফেলবেন?',
      message: 'এই নোট স্থায়ীভাবে মুছে ফেলবেন? মুছলে আর ফেরত পাওয়া যাবে না।',
      confirmLabel: 'স্থায়ীভাবে মুছুন',
      danger: true,
      onConfirm: () => {
        if (target?.attachments?.length) {
          target.attachments.forEach((a) => {
            void deleteMediaData(a.id);
          });
        }
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (activeId === id) {
          setActiveId(null);
          setMobileEditorOpen(false);
        }
        showToast('স্থায়ীভাবে মুছে ফেলা হয়েছে');
      },
    });
  };

  const handleUpdateSetting = <K extends keyof KagozSettings>(
    key: K,
    value: KagozSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    if (key === 'defaultTag' || key === 'defaultTitle') {
      showToast('ডিফল্ট পছন্দ সেভ হয়েছে');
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
          version: '1.3.0',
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
          ? 'Documents/KAGOZ ফোল্ডারে ব্যাকআপ সেভ হয়েছে'
          : 'ব্যাকআপ ডাউনলোড হয়েছে'
      );
    } catch {
      showToast('ব্যাকআপ তৈরি করা যায়নি');
    }
  };

  const handleExportText = async () => {
    const activeList = notes.filter((n) => !n.trashed);
    if (activeList.length === 0) {
      showToast('ডাউনলোড করার মতো কোনো নোট নেই');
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
        mode === 'native-saved'
          ? 'Documents/KAGOZ ফোল্ডারে সেভ হয়েছে'
          : 'TXT ফাইল ডাউনলোড হয়েছে'
      );
    } catch {
      showToast('TXT তৈরি করা যায়নি');
    }
  };

  const handleExportPdf = async (targetNote?: Note) => {
    const list = targetNote
      ? [targetNote]
      : activeNote
        ? [activeNote]
        : notes.filter((n) => !n.trashed);

    if (list.length === 0) {
      showToast('PDF করার মতো কোনো নোট নেই');
      return;
    }

    try {
      const safeName =
        list.length === 1 && list[0].title.trim()
          ? `${list[0].title.trim().slice(0, 40).replace(/[/\\?%*:|"<>]/g, '-')}.pdf`
          : 'kagoz-notes.pdf';
      const mode = await exportNotesToPdf(list, safeName);
      showToast(
        mode === 'native-saved'
          ? 'Documents/KAGOZ ফোল্ডারে PDF সেভ হয়েছে'
          : 'PDF ডাউনলোড হয়েছে'
      );
    } catch {
      showToast('PDF তৈরি করা যায়নি');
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
        mode === 'native-saved'
          ? 'Documents/KAGOZ ফোল্ডারে সেভ হয়েছে'
          : 'TXT ফাইল ডাউনলোড হয়েছে'
      );
    } catch {
      showToast('TXT তৈরি করা যায়নি');
    }
  };

  const handleExportAttachment = async (filename: string, dataUrl: string) => {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const mode = await exportBlobFile(blob, filename, filename);
      showToast(
        mode === 'native-saved'
          ? 'Documents/KAGOZ ফোল্ডারে ফাইল সেভ হয়েছে'
          : 'ফাইল ডাউনলোড হয়েছে'
      );
    } catch {
      showToast('ফাইল ডাউনলোড করা যায়নি');
    }
  };

  const handleShareNote = async (target: Note) => {
    const title = target.title.trim() || 'KAGOZ Note';
    const body = target.body.trim();
    if (!target.title.trim() && !body) {
      showToast('শেয়ার করার মতো লেখা নেই');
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
    showToast('অ্যাপ লক চালু হয়েছে');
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
    showToast('নতুন পিন সেভ হয়েছে');
    return true;
  };

  const handleDisableLock = async (currentPin: string): Promise<boolean> => {
    const currentHash = await hashPin(currentPin);
    if (currentHash !== lockState.pinHash) return false;
    saveLockState(DEFAULT_LOCK_STATE);
    setLockState(DEFAULT_LOCK_STATE);
    setIsLocked(false);
    showToast('অ্যাপ লক বন্ধ করা হয়েছে');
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
          title: 'ব্যাকআপ রিস্টোর',
          message:
            'বর্তমান নোটের সঙ্গে ব্যাকআপের নোট যোগ করবেন? অথবা ব্যাকআপ দিয়ে সব প্রতিস্থাপন করতে পারেন।',
          confirmLabel: 'যোগ করুন',
          secondaryLabel: 'প্রতিস্থাপন করুন',
          onConfirm: () => {
            void restoreMedia(false).then(() => {
              setNotes((prev) => [...imported, ...prev]);
              if (parsed.settings) {
                setSettings((prev) => ({ ...prev, ...parsed.settings }));
              }
              showToast('ব্যাকআপ রিস্টোর হয়েছে');
            });
          },
          onSecondary: () => {
            void restoreMedia(true).then(() => {
              setNotes(imported);
              if (parsed.settings) {
                setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
              }
              showToast('ব্যাকআপ রিস্টোর হয়েছে');
            });
          },
        });
      } catch {
        setConfirmDialog({
          title: 'ত্রুটি',
          message: 'এই ব্যাকআপ ফাইলটি সঠিক নয়।',
          confirmLabel: 'ঠিক আছে',
          onConfirm: () => {},
        });
      }
    };
    reader.readAsText(file);
  };

  const handleClearTrash = () => {
    if (counts.trash === 0) {
      showToast('ট্র্যাশ আগে থেকেই খালি');
      return;
    }
    setConfirmDialog({
      title: 'ট্র্যাশ খালি করবেন?',
      message: `ট্র্যাশের ${counts.trash}টি নোট স্থায়ীভাবে মুছবেন?`,
      confirmLabel: 'খালি করুন',
      danger: true,
      onConfirm: () => {
        notes
          .filter((n) => n.trashed)
          .forEach((n) => {
            n.attachments?.forEach((a) => {
              void deleteMediaData(a.id);
            });
          });
        setNotes((prev) => prev.filter((n) => !n.trashed));
        if (activeNote?.trashed) {
          setActiveId(null);
        }
        showToast('ট্র্যাশ খালি হয়েছে');
      },
    });
  };

  const handleResetAll = () => {
    setConfirmDialog({
      title: 'সব ডেটা রিসেট',
      message:
        'সব নোট ও সেটিংস মুছে ডিফল্ট অবস্থায় ফিরিয়ে আনবেন? আগে ব্যাকআপ নিন।',
      confirmLabel: 'রিসেট করুন',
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
        showToast('ডিফল্ট সেটিংসে ফিরেছে');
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
          <LockScreen onUnlock={handleUnlock} />
          {toastMsg && <div className="kagoz-toast">{toastMsg}</div>}
        </>
      ) : (
        <div className="kagoz-app">
          <Sidebar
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
            onShowToast={showToast}
            onClose={() => setSettingsOpen(false)}
          />

          <ShareModal
            note={shareNote}
            onCopyNote={handleCopyNote}
            onExportPdf={handleExportPdf}
            onExportSingleText={handleExportSingleText}
            onClose={() => setShareNote(null)}
          />

          <AnimatePresence>
            {availableUpdate && (
              <UpdateModal
                release={availableUpdate}
                onRemindLater={(tagName) => setDismissedUpdateTag(tagName)}
                onClose={() => setAvailableUpdate(null)}
              />
            )}
          </AnimatePresence>

          <ConfirmDialog
            dialog={confirmDialog}
            onClose={() => setConfirmDialog(null)}
          />

          {toastMsg && <div className="kagoz-toast">{toastMsg}</div>}
        </div>
      )}
    </>
  );
}
