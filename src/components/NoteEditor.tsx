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
import { CameraModal } from './CameraModal';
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
  const [draftTitle, setDraftTitle] = useState(note?.title ?? '');
  const [draftBody, setDraftBody] = useState(note?.body ?? '');
  const [dirty, setDirty] = useState(false);
  const [showActions, setShowActions] = useState(false);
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
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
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
    setLightbox(null);
  }, [note?.id]);

  useEffect(() => {
    if (!note || dirty) return;
    setDraftTitle(note.title);
    setDraftBody(note.body);
  }, [note?.title, note?.body, dirty]);

  useLayoutEffect(() => {
    syncTextareaHeight();
  }, [
    syncTextareaHeight,
    draftBody,
    note?.id,
    settings.fontSize,
    settings.lineHeight,
    visibleOnMobile,
    attachmentIdsKey,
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
    onShowToast('ছবি নোটে সেভ হয়েছে');
  };

  const handleOpenCamera = async () => {
    if (!note) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await CapacitorCamera.requestPermissions({
          permissions: ['camera', 'photos'],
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
          onShowToast('ক্যামেরা চালু করা যায়নি। পারমিশন চেক করুন।');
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
      onShowToast('ছবি নোটে সেভ হয়েছে');
    } catch {
      onShowToast('ছবি সেভ করা যায়নি');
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
      onShowToast('এই ডিভাইসে ভয়েস রেকর্ডিং সাপোর্ট করে না');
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
        candidates.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? '';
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
          onShowToast('ভয়েস নোট সেভ হয়েছে');
        } catch {
          onShowToast('ভয়েস সেভ করা যায়নি');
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
      onShowToast('মাইক্রোফোন পারমিশন পাওয়া যায়নি');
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
    onShowToast('সংযুক্তি মুছে ফেলা হয়েছে');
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
      aria-label="নোট এডিটর ও হোম পেজ"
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
              <span>নোট তালিকা</span>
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
                alt="KAGOZ অ্যাপ লোগো"
              />
            </motion.div>
            <h2>
              নিজের মতো করে
              <br />
              <i>লিখে রাখুন।</i>
            </h2>
            <p>
              একটি নোট বেছে নিন অথবা নতুন পৃষ্ঠা শুরু করুন। আপনার সব লেখা
              নিরাপদে এই ডিভাইসেই সংরক্ষিত থাকে।
            </p>
            <div className="kagoz-home-actions">
              <button
                type="button"
                className="kagoz-primary"
                onClick={onCreateNote}
              >
                <PenLine size={16} strokeWidth={2} />
                <span>নতুন নোট লিখুন</span>
              </button>
            </div>
          </div>

          <div className="kagoz-home-grid">
            <div className="kagoz-home-card full">
              <div className="kagoz-home-cardhead">
                <h3>নোটের হিসাব</h3>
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
                    <span>ট্র্যাশ খালি করুন ({counts.trash})</span>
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
                  <small>সব নোট</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Pinned')}
                >
                  <strong>{counts.pinned}</strong>
                  <small>পিন করা</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Archive')}
                >
                  <strong>{counts.archive}</strong>
                  <small>আর্কাইভ</small>
                </button>
                <button
                  type="button"
                  className="kagoz-statbtn"
                  onClick={() => onSelectFilter('Trash')}
                >
                  <strong>{counts.trash}</strong>
                  <small>ট্র্যাশ</small>
                </button>
              </div>
            </div>

            <div className="kagoz-home-card">
              <div className="kagoz-home-cardhead">
                <h3>সাম্প্রতিক ও পিন করা নোট</h3>
                <span>{pinnedAndRecent.length}টি</span>
              </div>
              {pinnedAndRecent.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
                  এখনো কোনো নোট নেই। নতুন নোট লিখে শুরু করুন।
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
                              {item.title || 'শিরোনামহীন নোট'}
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
                        title="নোট ডিলিট করুন"
                        aria-label={`${item.title || 'নোট'} ডিলিট করুন`}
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
                <h3>পছন্দ ও ব্যাকআপ</h3>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--muted)',
                    marginBottom: 6,
                  }}
                >
                  থিম পরিবর্তন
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
                  লেখার আকার
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    ['13', 'ছোট'],
                    ['15', 'মাঝারি'],
                    ['17', 'বড়'],
                    ['19', 'অতিরিক্ত বড়'],
                    ['21', 'বিশাল'],
                  ].map(([sz, label]) => (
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
                  <span>ব্যাকআপ ডাউনলোড</span>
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
                  <span>PDF ডাউনলোড</span>
                </button>
              </div>
            </div>

            <div className="kagoz-home-card full">
              <div className="kagoz-home-cardhead">
                <h3>কালেকশনসমূহ</h3>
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
                aria-label="তালিকায় ফিরুন"
                title="তালিকা"
              >
                <ArrowLeft size={18} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={onGoHome}
                title="হোম পেজ"
              >
                <Home size={14} strokeWidth={1.8} />
                <span>হোম</span>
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
                  সেভ করুন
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
                  <span>সেভ</span>
                </span>
              )}

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => onCopyNote(draftTitle, draftBody)}
                title="নোট কপি করুন"
              >
                <Copy size={14} strokeWidth={1.8} />
                <span>কপি</span>
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() =>
                  onShareNote({ ...note, title: draftTitle, body: draftBody })
                }
                title="নোট শেয়ার করুন"
              >
                <Share2 size={14} strokeWidth={1.8} />
                <span>শেয়ার</span>
              </button>

              <button
                type="button"
                className={`kagoz-icon ${note.pinned ? 'active' : ''}`}
                onClick={() => onTogglePin(note.id)}
                title="পিন করুন"
                aria-label="পিন"
              >
                <Pin size={16} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                className={`kagoz-icon ${showActions ? 'active' : ''}`}
                onClick={() => setShowActions((v) => !v)}
                title="আরও অপশন"
                aria-label="আরও"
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
                <span>নকল করুন</span>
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
                <span>PDF ডাউনলোড</span>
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
                <span>স্থায়ীভাবে মুছুন</span>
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
              <span>এই নোটটি ট্র্যাশে আছে।</span>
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
                <span>ফিরিয়ে আনুন</span>
              </button>
            </div>
          )}

          <div
            className="kagoz-writebar no-print"
            aria-label="লেখার প্রয়োজনীয় টুলস"
          >
            <div className="kagoz-writegroup">
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => stepFontSize(-1)}
                title="লেখা ছোট করুন"
                aria-label="লেখা ছোট করুন"
              >
                <Minus size={13} strokeWidth={2} />
                <span>A</span>
              </button>
              <span className="kagoz-toolsize">{settings.fontSize}px</span>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => stepFontSize(1)}
                title="লেখা বড় করুন"
                aria-label="লেখা বড় করুন"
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
                title="বুলেট পয়েন্ট যোগ করুন"
              >
                <List size={14} strokeWidth={1.8} />
                <span>তালিকা</span>
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => insertAtCursor('\n[ ] ')}
                title="চেকলিস্ট যোগ করুন"
              >
                <CheckSquare size={14} strokeWidth={1.8} />
                <span>কাজ</span>
              </button>
              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => insertAtCursor('\n———\n')}
                title="বিভাজক লাইন যোগ করুন"
              >
                <SeparatorHorizontal size={14} strokeWidth={1.8} />
                <span>দাগ</span>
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
                title="বর্তমান সময় যোগ করুন"
              >
                <Clock size={14} strokeWidth={1.8} />
                <span>সময়</span>
              </button>
            </div>

            <span className="kagoz-writesep" aria-hidden="true" />

            <div className="kagoz-writegroup" aria-label="ভয়েস ও ছবি">
              <button
                type="button"
                className={`kagoz-toolbtn ${recording ? 'recording' : ''}`}
                onClick={() => void handleToggleVoiceRecording()}
                title={recording ? 'রেকর্ডিং থামান' : 'ভয়েস রেকর্ড করুন'}
              >
                {recording ? (
                  <>
                    <Square size={13} strokeWidth={2.2} />
                    <span>{formatDuration(recordSeconds)} থামান</span>
                  </>
                ) : (
                  <>
                    <Mic size={14} strokeWidth={1.8} />
                    <span>ভয়েস</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => void handleOpenCamera()}
                title="ক্যামেরা দিয়ে ছবি তুলুন"
              >
                <Camera size={14} strokeWidth={1.8} />
                <span>ক্যামেরা</span>
              </button>

              <button
                type="button"
                className="kagoz-toolbtn"
                onClick={() => void handlePickPhoto()}
                title="ফোন থেকে ছবি যোগ করুন"
              >
                <ImageIcon size={14} strokeWidth={1.8} />
                <span>ছবি</span>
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

            <div className="kagoz-writegroup" aria-label="নোটের রং">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`রং ${c}`}
                  className={`kagoz-swatch ${note.color === c ? 'selected' : ''}`}
                  style={{ width: 18, height: 18, backgroundColor: c }}
                  onClick={() => onUpdateNote(note.id, { color: c })}
                />
              ))}
            </div>
          </div>

          <div className="kagoz-sheet">
            <div className="kagoz-sheethead">
              <span>নোট পাতা</span>
              <span>নং {String(noteNumber).padStart(2, '0')}</span>
            </div>

            <input
              ref={titleInputRef}
              className="kagoz-title"
              placeholder="নোটের একটি নাম দিন..."
              value={draftTitle}
              onChange={(e) => handleTitleChange(e.target.value)}
            />

            <div className="kagoz-rule" />

            <textarea
              ref={bodyTextareaRef}
              className="kagoz-body"
              placeholder="যেকোনো জায়গা থেকে শুরু করুন..."
              value={draftBody}
              onChange={(e) => handleBodyChange(e.target.value)}
            />

            {noteAttachments.length > 0 && (
              <div className="kagoz-attachments">
                <div className="kagoz-attachments-head">
                  <span>সংযুক্ত ফাইল ও মিডিয়া</span>
                  <span>{noteAttachments.length}টি</span>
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
                              aria-label="ছবি ডাউনলোড করুন"
                              title="ডাউনলোড"
                            >
                              <Download size={13} strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              className="kagoz-photo-btn"
                              onClick={() => void handleRemoveAttachment(photo.id)}
                              aria-label="ছবি মুছুন"
                              title="মুছুন"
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
                              <span>ভয়েস নোট #{idx + 1}</span>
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
                                aria-label="ভয়েস ডাউনলোড করুন"
                                title="ডাউনলোড"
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
                                aria-label="ভয়েস মুছুন"
                                title="মুছুন"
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
              <span>{settings.wordCount ? `${wordCount} শব্দ` : ''}</span>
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
              {COLLECTION_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <span className="kagoz-spacer" />

            <span>আপডেট: {new Date(note.updated).toLocaleTimeString()}</span>

            <button
              type="button"
              className="kagoz-icon"
              onClick={() => onToggleArchive(note.id)}
              title="আর্কাইভ"
              aria-label="আর্কাইভ"
            >
              <Archive size={16} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="kagoz-icon"
              onClick={() => onTrash(note.id)}
              title="ট্র্যাশে পাঠান"
              aria-label="ট্র্যাশ"
            >
              <Trash2 size={16} strokeWidth={1.8} />
            </button>
          </div>
        </>
      )}

      <CameraModal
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
          aria-label="ছবি প্রিভিউ"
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
                <span>ডাউনলোড</span>
              </button>
              <button
                type="button"
                className="kagoz-close"
                style={{ color: '#f4f0e5' }}
                onClick={() => setLightbox(null)}
                aria-label="বন্ধ করুন"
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
