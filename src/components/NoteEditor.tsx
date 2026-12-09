import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArrowLeft,
  Camera,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Download,
  Eye,
  FileDown,
  Hash,
  Home,
  Image as ImageIcon,
  List,
  Mic,
  Minus,
  MoreHorizontal,
  PenLine,
  Pin,
  Plus,
  RotateCcw,
  SeparatorHorizontal,
  Share2,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  Camera as CapacitorCamera,
  CameraResultType,
  CameraSource,
} from '@capacitor/camera';
import { getStrings } from '../i18n';
import { CameraModal } from './CameraModal';
import { RichNotePreview } from './RichNoteBody';
import {
  blobToDataUrl,
  compressImageData,
  deleteMediaData,
  loadManyMediaData,
  saveMediaData,
} from '../mediaDb';
import {
  COLLECTION_TAGS,
  NOTE_COLORS,
  countWords,
  formatRelativeDate,
} from '../storage';
import {
  CollectionTag,
  FilterValue,
  KagozSettings,
  Note,
  NoteAttachment,
  ThemeMode,
} from '../types';

interface NoteEditorProps {
  note: Note | null;
  noteNumber: number;
  allNotes: Note[];
  counts: {
    all: number;
    pinned: number;
    archive: number;
    trash: number;
  };
  settings: KagozSettings;
  titleInputRef: React.RefObject<HTMLInputElement | null>;
  onUpdateNote: (id: string, changes: Partial<Note>) => void;
  onUpdateSetting: <K extends keyof KagozSettings>(
    key: K,
    value: KagozSettings[K]
  ) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onClearTrash: () => void;
  onCreateNote: () => void;
  onSelectNote: (id: string) => void;
  onSelectFilter: (filter: FilterValue) => void;
  onGoHome: () => void;
  onBackToList: () => void;
  onExportBackup: () => void;
  onExportPdf: (targetNote?: Note) => void;
  onCopyNote: (title: string, body: string) => void;
  onShareNote: (targetNote: Note) => void;
  onExportAttachment: (filename: string, dataUrl: string) => void;
  onShowToast: (msg: string) => void;
  visibleOnMobile: boolean;
}

const FONT_STEPS = ['13', '15', '17', '19', '21'];

function formatDuration(seconds?: number): string {
  const total = Math.max(0, Math.round(seconds ?? 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function NoteEditor({
  note,
  noteNumber,
  allNotes,
  counts,
  settings,
  titleInputRef,
  onUpdateNote,
  onUpdateSetting,
  onTogglePin,
  onToggleArchive,
  onTrash,
  onRestore,
  onDuplicate,
  onDeleteForever,
  onClearTrash,
  onCreateNote,
  onSelectNote,
  onSelectFilter,
  onGoHome,
  onBackToList,
  onExportBackup,
  onExportPdf,
  onCopyNote,
  onShareNote,
  onExportAttachment,
  onShowToast,
  visibleOnMobile,
}: NoteEditorProps) {
  const t = getStrings(settings.language);
  const [draftTitle, setDraftTitle] = useState(note?.title ?? '');
  const [draftBody, setDraftBody] = useState(note?.body ?? '');
  const [dirty, setDirty] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [readMode, setReadMode] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(
    null
  );

  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);
  const audioChunksRef = useRef<Blob[]>([]);
  const allNotesRef = useRef(allNotes);
  allNotesRef.current = allNotes;

  const syncTextareaHeight = useCallback(() => {
    const el = bodyTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(240, el.scrollHeight)}px`;
  }, []);

  const attachmentIdsKey = (note?.attachments ?? []).map((a) => a.id).join(',');

  useEffect(() => {
    let cancelled = false;
    const ids = (note?.attachments ?? []).map((a) => a.id);
    if (ids.length === 0) {
      setMediaUrls({});
      return;
    }
    void loadManyMediaData(ids).then((loaded) => {
      if (!cancelled) {
        setMediaUrls(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [note?.id, attachmentIdsKey]);

  const stopRecorderCleanup = useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopRecorderCleanup();
    };
  }, [stopRecorderCleanup]);

  useEffect(() => {
    setDraftTitle(note?.title ?? '');
    setDraftBody(note?.body ?? '');
    setDirty(false);
    setShowActions(false);
    setReadMode(Boolean(note?.body && note.body.trim().length > 0));
    setLightbox(null);
  }, [note?.id]);

  useEffect(() => {
    if (!note || dirty) return;
    setDraftTitle(note.title);
    setDraftBody(note.body);
  }, [note?.title, note?.body, dirty]);

  useEffect(() => {
    if (note?.id) {
      setReadMode(Boolean(note.body && note.body.trim().length > 0));
    } else {
      setReadMode(false);
    }
  }, [note?.id]);

  useLayoutEffect(() => {
    if (!readMode) {
      syncTextareaHeight();
    }
  }, [
    syncTextareaHeight,
    draftBody,
    note?.id,
    settings.fontSize,
    settings.lineHeight,
    visibleOnMobile,
    attachmentIdsKey,
    readMode,
  ]);

  useEffect(() => {
    window.addEventListener('resize', syncTextareaHeight);
    return () => window.removeEventListener('resize', syncTextareaHeight);
  }, [syncTextareaHeight]);

  const handleTitleChange = (val: string) => {
    setDraftTitle(val);
    if (!note) return;
    if (settings.autosave) {
      onUpdateNote(note.id, { title: val });
      setDirty(false);
    } else {
      setDirty(true);
    }
  };

  const handleBodyChange = (val: string) => {
    setDraftBody(val);
    if (!note) return;
    if (settings.autosave) {
      onUpdateNote(note.id, { body: val });
      setDirty(false);
    } else {
      setDirty(true);
    }
  };

  const handleManualSave = () => {
    if (!note) return;
    onUpdateNote(note.id, { title: draftTitle, body: draftBody });
    setDirty(false);
  };

  const insertAtCursor = (snippet: string) => {
    if (readMode) {
      setReadMode(false);
    }
    const el = bodyTextareaRef.current;
    if (!el) {
      handleBodyChange(draftBody + snippet);
      return;
    }
    const start = el.selectionStart ?? draftBody.length;
    const end = el.selectionEnd ?? draftBody.length;
    const prefix =
      start > 0 && draftBody[start - 1] !== '\n' && snippet.startsWith('\n')
        ? snippet
        : snippet.startsWith('\n') &&
            (start === 0 || draftBody[start - 1] === '\n')
          ? snippet.slice(1)
          : snippet;
    const next = draftBody.slice(0, start) + prefix + draftBody.slice(end);
    handleBodyChange(next);
    window.setTimeout(() => {
      el.focus();
      const pos = start + prefix.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  const stepFontSize = (delta: number) => {
    const idx = FONT_STEPS.indexOf(settings.fontSize);
    const currentIdx = idx >= 0 ? idx : 1;
    const nextIdx = Math.max(
      0,
      Math.min(FONT_STEPS.length - 1, currentIdx + delta)
    );
    onUpdateSetting('fontSize', FONT_STEPS[nextIdx]);
  };

  const attachMediaToNote = useCallback(
    async (targetNoteId: string, attachment: NoteAttachment, dataUrl: string) => {
      await saveMediaData(attachment.id, dataUrl);
      setMediaUrls((prev) => ({ ...prev, [attachment.id]: dataUrl }));
      const latestNote = allNotesRef.current.find((n) => n.id === targetNoteId);
      const nextAttachments = [...(latestNote?.attachments ?? []), attachment];
      onUpdateNote(targetNoteId, { attachments: nextAttachments });
    },
    [onUpdateNote]
  );

  const savePhotoFromDataUrl = async (targetNoteId: string, rawDataUrl: string) => {
    const compressed = await compressImageData(rawDataUrl);
    const id = crypto.randomUUID();
    const attachment: NoteAttachment = {
      id,
      kind: 'photo',
      name: `kagoz-photo-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      createdAt: Date.now(),
    };
    await attachMediaToNote(targetNoteId, attachment, compressed);
    onShowToast(t.toastPhotoSaved);
  };

  const handleOpenCamera = async () => {
    if (!note) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorCamera.requestPermissions({
          permissions: ['camera'],
        });
        const photo = await CapacitorCamera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Camera,
        });
        if (photo.dataUrl) {
          await savePhotoFromDataUrl(note.id, photo.dataUrl);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (!msg.includes('cancel')) {
          onShowToast(t.toastCameraFailed);
        }
      }
      return;
    }
    setCameraOpen(true);
  };

  const handlePickPhoto = async () => {
    if (!note) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorCamera.requestPermissions({ permissions: ['photos'] });
        const photo = await CapacitorCamera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Photos,
        });
        if (photo.dataUrl) {
          await savePhotoFromDataUrl(note.id, photo.dataUrl);
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('cancel')) return;
      }
    }
    photoInputRef.current?.click();
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !note) return;
    try {
      const compressed = await compressImageData(file);
      const id = crypto.randomUUID();
      const attachment: NoteAttachment = {
        id,
        kind: 'photo',
        name: file.name || `kagoz-photo-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        createdAt: Date.now(),
      };
      await attachMediaToNote(note.id, attachment, compressed);
      onShowToast(t.toastPhotoSaved);
    } catch {
      onShowToast(t.toastPhotoFailed);
    }
  };

  const handleToggleVoiceRecording = async () => {
    if (!note) return;
    if (recording && mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        stopRecorderCleanup();
        setRecording(false);
      }
      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onShowToast(t.toastVoiceUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const targetNoteId = note.id;
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      recordSecondsRef.current = 0;
      setRecordSeconds(0);

      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ];
      const chosenMime =
        candidates.find((mime) => MediaRecorder.isTypeSupported?.(mime)) ?? '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopRecorderCleanup();
        setRecording(false);
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size === 0) return;

        try {
          const dataUrl = await blobToDataUrl(blob);
          const ext = mimeType.includes('mp4')
            ? 'm4a'
            : mimeType.includes('ogg')
              ? 'ogg'
              : 'webm';
          const id = crypto.randomUUID();
          const attachment: NoteAttachment = {
            id,
            kind: 'voice',
            name: `kagoz-voice-${Date.now()}.${ext}`,
            mimeType,
            durationSec: Math.max(1, recordSecondsRef.current),
            createdAt: Date.now(),
          };
          await attachMediaToNote(targetNoteId, attachment, dataUrl);
          onShowToast(t.toastVoiceSaved);
        } catch {
          onShowToast(t.toastVoiceFailed);
        }
      };

      recorder.start(250);
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
      }, 1000);
    } catch {
      stopRecorderCleanup();
      setRecording(false);
      onShowToast(t.toastMicDenied);
    }
  };

  const handleRemoveAttachment = async (attachmentId: string) => {
    if (!note) return;
    const nextList = (note.attachments ?? []).filter(
      (a) => a.id !== attachmentId
    );
    onUpdateNote(note.id, { attachments: nextList });
    await deleteMediaData(attachmentId);
    setMediaUrls((prev) => {
      const next = { ...prev };
      delete next[attachmentId];
      return next;
    });
    onShowToast(t.toastAttachmentRemoved);
  };

  const wordCount = countWords(draftBody);
  const pinnedAndRecent = allNotes
    .filter((n) => !n.archived && !n.trashed)
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated
    )
    .slice(0, 5);
  const noteAttachments = note?.attachments ?? [];
  const photoAttachments = noteAttachments.filter((a) => a.kind === 'photo');
  const voiceAttachments = noteAttachments.filter((a) => a.kind === 'voice');

  return (
    <section
      className={`kagoz-editor ${visibleOnMobile ? 'mobileopen' : ''}`}
      aria-label={t.noteSheet}
    >
      {!note ? (
        <div className="kagoz-home">
          <div className="kagoz-toolbar no-print">
            <button
              type="button"
              className="kagoz-toolbtn kagoz-mobileback"
              style={{
                border: '1px solid var(--line)',
                background: 'var(--paper)',
              }}
              onClick={onBackToList}
            >
              <ArrowLeft size={15} strokeWidth={1.8} />
              <span>{t.backToList}</span>
            </button>
          </div>

          <div className="kagoz-home-hero">
            <motion.div
              className="kagoz-orb"
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <img
                src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
                alt="KAGOZ Logo"
              />
            </motion.div>
            <h2>
              {t.homeHeroTitleTop}
              <br />
              <i>{t.homeHeroTitleItalic}</i>
            </h2>
            <p>{t.homeHeroDesc}</p>
            <div className="kagoz-home-actions">
              <button
                type="button"
                className="kagoz-primary"
                onClick={onCreateNote}
              >
                <PenLine size={16} strokeWidth={2} />
                <span>{t.writeNewNote}</span>
              </button>
            </div>
          </div>

          <div className="kagoz-home-grid">
            <div className="kagoz-home-card full">
              <div className="kagoz-home-cardhead">
                <h3>{t.noteSummary}</h3>
                {counts.trash > 0 && (
                  <button
                    type="button"
                    className="kagoz-secondary danger"
                    style={{
                      padding: '5px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                    onClick={onClearTrash}
                  >
                    <Trash2 size={13} strokeWidth={1.8} />
                    <span>{t.emptyTrashCount(counts.trash)}</span>
                  </button>
                )}
              </div>
              <div className="kagoz-home-stats">
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('All notes')}
                >
                  <strong>{counts.all}</strong>
                  <small>{t.allNotes}</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Pinned')}
                >
                  <strong>{counts.pinned}</strong>
                  <small>{t.pinned}</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Archive')}
                >
                  <strong>{counts.archive}</strong>
                  <small>{t.archive}</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Trash')}
                >
                  <strong>{counts.trash}</strong>
                  <small>{t.trash}</small>
                </button>
              </div>
            </div>

            <div className="kagoz-home-card">
              <div className="kagoz-home-cardhead">
                <h3>{t.recentAndPinned}</h3>
                <span>{t.itemsCount(pinnedAndRecent.length)}</span>
              </div>
              {pinnedAndRecent.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
                  {t.noNotesYet}
                </p>
              ) : (
                <div className="kagoz-home-notelist">
                  {pinnedAndRecent.map((item) => (
                    <div
                      key={item.id}
                      className="kagoz-home-note"
                      style={{ paddingRight: 6 }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectNote(item.id)}
                        style={{
                          border: 0,
                          background: 'transparent',
                          color: 'inherit',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flex: 1,
                          minWidth: 0,
                          textAlign: 'left',
                          padding: 0,
                        }}
                      >
                        <span
                          className="dot-sq"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="info">
                          <strong
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 5,
                            }}
                          >
                            <span
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {item.title || t.untitledNote}
                            </span>
                            {item.pinned && (
                              <Pin
                                size={12}
                                strokeWidth={2}
                                style={{ color: 'var(--accent)', flexShrink: 0 }}
                              />
                            )}
                          </strong>
                          <small>
                            {item.tag} · {formatRelativeDate(item.updated)}
                          </small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="kagoz-icon"
                        onClick={() => onTrash(item.id)}
                        title={t.deleteLabel}
                        aria-label={t.deleteNoteAria(
                          item.title || t.untitledNote
                        )}
                        style={{ width: 32, height: 32, minWidth: 32 }}
                      >
                        <Trash2 size={14} strokeWidth={1.8} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="kagoz-home-card">
              <div className="kagoz-home-cardhead">
                <h3>{t.prefsAndBackup}</h3>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--muted)',
                    marginBottom: 6,
                  }}
                >
                  {t.changeTheme}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(
                    [
                      ['light', 'Warm Paper'],
                      ['sepia', 'Soft Sepia'],
                      ['dark', 'Night Ink'],
                    ] as [ThemeMode, string][]
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={`kagoz-toolbtn ${settings.theme === mode ? 'active' : ''}`}
                      style={{
                        border: '1px solid var(--line)',
                        borderColor:
                          settings.theme === mode
                            ? 'var(--accent)'
                            : 'var(--line)',
                      }}
                      onClick={() => onUpdateSetting('theme', mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--muted)',
                    marginBottom: 6,
                  }}
                >
                  {t.fontSizeLabel}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {t.fontSizes.map(([sz, label]) => (
                    <button
                      key={sz}
                      type="button"
                      className={`kagoz-toolbtn ${settings.fontSize === sz ? 'active' : ''}`}
                      style={{
                        border: '1px solid var(--line)',
                        borderColor:
                          settings.fontSize === sz
                            ? 'var(--accent)'
                            : 'var(--line)',
                      }}
                      onClick={() => onUpdateSetting('fontSize', sz)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="kagoz-setting-actions"
                style={{ marginTop: 'auto', paddingTop: 4 }}
              >
                <button
                  type="button"
                  className="kagoz-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={onExportBackup}
                >
                  <Download size={14} strokeWidth={1.8} />
                  <span>{t.downloadBackup}</span>
                </button>
                <button
                  type="button"
                  className="kagoz-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={() => onExportPdf()}
                >
                  <FileDown size={14} strokeWidth={1.8} />
                  <span>{t.downloadPdf}</span>
                </button>
              </div>
            </div>

            <div className="kagoz-home-card full">
              <div className="kagoz-home-cardhead">
                <h3>{t.collections}</h3>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {COLLECTION_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="kagoz-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                    onClick={() => onSelectFilter(tag)}
                  >
                    <Hash size={13} strokeWidth={1.8} />
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="kagoz-toolbar no-print">
            <div className="kagoz-crumb">
              <button
                type="button"
                className="kagoz-icon kagoz-mobileback"
                onClick={onBackToList}
                aria-label={t.backToList}
                title={t.backToList}
              >
                <ArrowLeft size={18} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={onGoHome}
                title={t.homePage}
              >
                <Home size={14} strokeWidth={1.8} />
                <span>{t.homeWord}</span>
              </button>
              <span>/ {note.tag.toUpperCase()}</span>
            </div>

            <div className="kagoz-actions">
              {dirty && !settings.autosave ? (
                <button
                  type="button"
                  className="kagoz-secondary"
                  style={{ padding: '6px 10px', marginRight: 6 }}
                  onClick={handleManualSave}
                >
                  {t.saveNow}
                </button>
              ) : (
                <span
                  className="kagoz-status"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Check size={14} strokeWidth={2.2} />
                  <span>{t.saved}</span>
                </span>
              )}

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => onCopyNote(draftTitle, draftBody)}
                title={t.copy}
              >
                <Copy size={14} strokeWidth={1.8} />
                <span>{t.copy}</span>
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() =>
                  onShareNote({ ...note, title: draftTitle, body: draftBody })
                }
                title={t.share}
              >
                <Share2 size={14} strokeWidth={1.8} />
                <span>{t.share}</span>
              </button>

              <button
                type="button"
                className={`kagoz-icon ${note.pinned ? 'active' : ''}`}
                onClick={() => onTogglePin(note.id)}
                title={t.pinTitle}
                aria-label={t.pinTitle}
              >
                <Pin size={16} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className={`kagoz-icon ${showActions ? 'active' : ''}`}
                onClick={() => setShowActions((v) => !v)}
                title={t.moreOptions}
                aria-label={t.moreOptions}
              >
                <MoreHorizontal size={18} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {showActions && (
            <div className="kagoz-setting-actions no-print">
              <button
                type="button"
                className="kagoz-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => {
                  onDuplicate(note.id);
                  setShowActions(false);
                }}
              >
                <Copy size={14} strokeWidth={1.8} />
                <span>{t.duplicate}</span>
              </button>
              <button
                type="button"
                className="kagoz-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => {
                  onExportPdf({ ...note, title: draftTitle, body: draftBody });
                  setShowActions(false);
                }}
              >
                <FileDown size={14} strokeWidth={1.8} />
                <span>{t.downloadPdf}</span>
              </button>
              <button
                type="button"
                className="kagoz-secondary danger"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => {
                  setShowActions(false);
                  onDeleteForever(note.id);
                }}
              >
                <Trash2 size={14} strokeWidth={1.8} />
                <span>{t.deleteForever}</span>
              </button>
            </div>
          )}

          {note.trashed && (
            <div
              className="kagoz-secondary no-print"
              style={{
                marginTop: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <span>{t.inTrashNotice}</span>
              <button
                type="button"
                className="kagoz-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => onRestore(note.id)}
              >
                <RotateCcw size={14} strokeWidth={1.8} />
                <span>{t.restoreNote}</span>
              </button>
            </div>
          )}

          <div
            className="kagoz-writebar no-print"
            aria-label={t.tabWriting}
          >
            <div className="kagoz-writegroup">
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => stepFontSize(-1)}
                title={t.smallerText}
                aria-label={t.smallerText}
              >
                <Minus size={13} strokeWidth={2} />
                <span>A</span>
              </button>
              <span className="kagoz-toolsize">{settings.fontSize}px</span>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => stepFontSize(1)}
                title={t.largerText}
                aria-label={t.largerText}
              >
                <Plus size={13} strokeWidth={2} />
                <span>A</span>
              </button>
            </div>

            <span className="kagoz-writesep" aria-hidden="true" />

            <div className="kagoz-writegroup">
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => insertAtCursor('\n• ')}
                title={t.bullet}
              >
                <List size={14} strokeWidth={1.8} />
                <span>{t.bullet}</span>
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => insertAtCursor('\n[ ] ')}
                title={t.checklist}
              >
                <CheckSquare size={14} strokeWidth={1.8} />
                <span>{t.checklist}</span>
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => insertAtCursor('\n———\n')}
                title={t.divider}
              >
                <SeparatorHorizontal size={14} strokeWidth={1.8} />
                <span>{t.divider}</span>
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() =>
                  insertAtCursor(
                    ` ${new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })} `
                  )
                }
                title={t.timeStamp}
              >
                <Clock size={14} strokeWidth={1.8} />
                <span>{t.timeStamp}</span>
              </button>
            </div>

            <span className="kagoz-writesep" aria-hidden="true" />

            <div className="kagoz-writegroup" aria-label={t.attachmentsTitle}>
              <button
                type="button"
                className={`kagoz-toolbtn ${recording ? 'recording' : ''}`}
                onClick={() => void handleToggleVoiceRecording()}
                title={t.voice}
              >
                {recording ? (
                  <>
                    <Square size={13} strokeWidth={2.2} />
                    <span>{t.stopRec(formatDuration(recordSeconds))}</span>
                  </>
                ) : (
                  <>
                    <Mic size={14} strokeWidth={1.8} />
                    <span>{t.voice}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => void handleOpenCamera()}
                title={t.camera}
              >
                <Camera size={14} strokeWidth={1.8} />
                <span>{t.camera}</span>
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => void handlePickPhoto()}
                title={t.photo}
              >
                <ImageIcon size={14} strokeWidth={1.8} />
                <span>{t.photo}</span>
              </button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => void handlePhotoFileChange(e)}
              />
            </div>

            <span className="kagoz-writesep" aria-hidden="true" />

            <div className="kagoz-writegroup" aria-label={t.defaultNoteColor}>
              {NOTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  className={`kagoz-swatch ${note.color === c ? 'selected' : ''}`}
                  style={{ width: 18, height: 18, backgroundColor: c }}
                  onClick={() => onUpdateNote(note.id, { color: c })}
                />
              ))}
            </div>
          </div>

          <div className="kagoz-sheet">
            <div className="kagoz-sheethead">
              <span>{t.noteSheet}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className={`kagoz-modepill no-print ${readMode ? 'active' : ''}`}
                  onClick={() => setReadMode((v) => !v)}
                >
                  {readMode ? (
                    <>
                      <PenLine size={12} strokeWidth={2} />
                      <span>{t.editView}</span>
                    </>
                  ) : (
                    <>
                      <Eye size={12} strokeWidth={2} />
                      <span>{t.readView}</span>
                    </>
                  )}
                </button>
                <span>{t.noteNum(String(noteNumber).padStart(2, '0'))}</span>
              </div>
            </div>

            <input
              ref={titleInputRef}
              className="kagoz-title"
              placeholder={t.titlePlaceholder}
              value={draftTitle}
              onChange={(e) => handleTitleChange(e.target.value)}
            />

            <div className="kagoz-rule" />

            {readMode ? (
              <RichNotePreview
                text={draftBody}
                language={settings.language}
                onEditRequest={() => {
                  setReadMode(false);
                  window.setTimeout(() => bodyTextareaRef.current?.focus(), 0);
                }}
              />
            ) : (
              <textarea
                ref={bodyTextareaRef}
                className="kagoz-body"
                placeholder={t.bodyPlaceholder}
                value={draftBody}
                onChange={(e) => handleBodyChange(e.target.value)}
              />
            )}

            {noteAttachments.length > 0 && (
              <div className="kagoz-attachments">
                <div className="kagoz-attachments-head">
                  <span>{t.attachmentsTitle}</span>
                  <span>{t.itemsCount(noteAttachments.length)}</span>
                </div>

                {photoAttachments.length > 0 && (
                  <div className="kagoz-photos-grid">
                    {photoAttachments.map((photo) => {
                      const src = mediaUrls[photo.id];
                      if (!src) return null;
                      return (
                        <div key={photo.id} className="kagoz-photo-card">
                          <img
                            src={src}
                            alt={photo.name}
                            onClick={() =>
                              setLightbox({ url: src, name: photo.name })
                            }
                          />
                          <div className="kagoz-photo-actions no-print">
                            <button
                              type="button"
                              className="kagoz-photo-btn"
                              onClick={() => onExportAttachment(photo.name, src)}
                              aria-label={t.downloadLabel}
                              title={t.downloadLabel}
                            >
                              <Download size={13} strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              className="kagoz-photo-btn"
                              onClick={() => void handleRemoveAttachment(photo.id)}
                              aria-label={t.deleteLabel}
                              title={t.deleteLabel}
                            >
                              <Trash2 size={13} strokeWidth={2} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {voiceAttachments.length > 0 && (
                  <div className="kagoz-voice-list">
                    {voiceAttachments.map((voice, idx) => {
                      const src = mediaUrls[voice.id];
                      if (!src) return null;
                      return (
                        <div key={voice.id} className="kagoz-voice-card">
                          <div className="kagoz-voice-top">
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontWeight: 600,
                              }}
                            >
                              <Mic size={14} strokeWidth={1.9} />
                              <span>{t.voiceMemoLabel(idx + 1)}</span>
                              {typeof voice.durationSec === 'number' && (
                                <small style={{ color: 'var(--muted)' }}>
                                  ({formatDuration(voice.durationSec)})
                                </small>
                              )}
                            </span>
                            <div
                              className="no-print"
                              style={{ display: 'flex', gap: 4 }}
                            >
                              <button
                                type="button"
                                className="kagoz-icon"
                                style={{ width: 28, height: 28, minWidth: 28 }}
                                onClick={() => onExportAttachment(voice.name, src)}
                                aria-label={t.downloadLabel}
                                title={t.downloadLabel}
                              >
                                <Download size={14} strokeWidth={1.8} />
                              </button>
                              <button
                                type="button"
                                className="kagoz-icon"
                                style={{ width: 28, height: 28, minWidth: 28 }}
                                onClick={() =>
                                  void handleRemoveAttachment(voice.id)
                                }
                                aria-label={t.deleteLabel}
                                title={t.deleteLabel}
                              >
                                <Trash2 size={14} strokeWidth={1.8} />
                              </button>
                            </div>
                          </div>
                          <audio controls src={src} preload="metadata" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="kagoz-sheetfoot">
              <span>KAGOZ</span>
              <span>{settings.wordCount ? t.wordsCount(wordCount) : ''}</span>
            </div>
          </div>

          <div className="kagoz-footer no-print">
            <Hash size={13} strokeWidth={1.8} />
            <select
              aria-label="Collection"
              value={note.tag}
              onChange={(e) =>
                onUpdateNote(note.id, {
                  tag: e.target.value as CollectionTag,
                })
              }
            >
              {COLLECTION_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <span className="kagoz-spacer" />

            <span>
              {t.updatedAt}: {new Date(note.updated).toLocaleTimeString()}
            </span>

            <button
              type="button"
              className="kagoz-icon"
              onClick={() => onToggleArchive(note.id)}
              title={t.archiveBtn}
              aria-label={t.archiveBtn}
            >
              <Archive size={16} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="kagoz-icon"
              onClick={() => onTrash(note.id)}
              title={t.trashBtn}
              aria-label={t.trashBtn}
            >
              <Trash2 size={16} strokeWidth={1.8} />
            </button>
          </div>
        </>
      )}

      <CameraModal
        language={settings.language}
        open={cameraOpen}
        onCapture={(dataUrl) => {
          setCameraOpen(false);
          if (note) {
            void savePhotoFromDataUrl(note.id, dataUrl);
          }
        }}
        onPickFileFallback={() => photoInputRef.current?.click()}
        onClose={() => setCameraOpen(false)}
      />

      {lightbox && (
        <div
          className="kagoz-lightbox no-print"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightbox(null);
          }}
        >
          <div className="kagoz-lightbox-bar">
            <span style={{ fontSize: 13 }}>{lightbox.name}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="kagoz-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => onExportAttachment(lightbox.name, lightbox.url)}
              >
                <Download size={14} strokeWidth={1.8} />
                <span>{t.downloadLabel}</span>
              </button>
              <button
                type="button"
                className="kagoz-close"
                style={{ color: '#f4f0e5' }}
                onClick={() => setLightbox(null)}
                aria-label={t.closeBtn}
              >
                <X size={20} strokeWidth={1.8} />
              </button>
            </div>
          </div>
          <div className="kagoz-lightbox-imgwrap">
            <img src={lightbox.url} alt={lightbox.name} />
          </div>
        </div>
      )}
    </section>
  );
}
