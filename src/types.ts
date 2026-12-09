export type ThemeMode = 'light' | 'sepia' | 'dark';
export type SortMode = 'recent' | 'oldest' | 'az';
export type AppLanguage = 'bn' | 'en';
export type SystemFilter = 'All notes' | 'Pinned' | 'Archive' | 'Trash';
export type CollectionTag = 'Personal' | 'Work' | 'Ideas' | 'Journal' | 'Study' | 'Important';
export type FilterValue = SystemFilter | CollectionTag;

export type AttachmentKind = 'photo' | 'voice';

export interface NoteAttachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  mimeType: string;
  durationSec?: number;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  tag: CollectionTag;
  color: string;
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  updated: number;
  attachments?: NoteAttachment[];
}

export interface KagozSettings {
  language: AppLanguage;
  theme: ThemeMode;
  fontSize: string;
  compact: boolean;
  wordCount: boolean;
  defaultTag: CollectionTag;
  defaultTitle: string;
  sort: SortMode;
  lineHeight: string;
  preview: boolean;
  timestamps: boolean;
  autosave: boolean;
  noteColor: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  secondaryLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onSecondary?: () => void;
}

export interface LockState {
  enabled: boolean;
  pinHash: string;
}

export type SettingsTab = 'appearance' | 'writing' | 'security' | 'backup';



