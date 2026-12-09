import { CollectionTag, KagozSettings, LockState, Note } from './types';

export const NOTE_COLORS = [
  '#e6b18e',
  '#b9cba9',
  '#b8b5dc',
  '#e4b9bc',
  '#a9cbd3',
  '#d9c99e',
] as const;

export const COLLECTION_TAGS: CollectionTag[] = [
  'Personal',
  'Work',
  'Ideas',
  'Journal',
  'Study',
  'Important',
];

export const FILTER_LABELS: Record<string, string> = {
  'All notes': 'সব নোট',
  Pinned: 'পিন করা',
  Archive: 'আর্কাইভ',
  Trash: 'ট্র্যাশ',
  Personal: 'Personal',
  Work: 'Work',
  Ideas: 'Ideas',
  Journal: 'Journal',
  Study: 'Study',
  Important: 'Important',
};

export const DEFAULT_SETTINGS: KagozSettings = {
  language: 'bn',
  theme: 'light',
  fontSize: '15',
  compact: false,
  wordCount: true,
  defaultTag: 'Personal',
  defaultTitle: '',
  sort: 'recent',
  lineHeight: '1.9',
  preview: true,
  timestamps: true,
  autosave: true,
  noteColor: NOTE_COLORS[0],
};

export const SEED_NOTES: Note[] = [
  {
    id: 'hello',
    title: 'নিজের জন্য একটু জায়গা',
    body: 'সব চিন্তার উত্তর এখনই দরকার নেই।\n\nকিছু কথা শুধু লিখে রাখার জন্যও লেখা যায়।',
    tag: 'Personal',
    color: NOTE_COLORS[1],
    pinned: true,
    archived: false,
    trashed: false,
    updated: Date.now() - 60_000,
  },
];

const NOTES_KEY = 'kagoz.notes';
const SETTINGS_KEY = 'kagoz.settings';
const LOCK_KEY = 'kagoz.lock';

export const DEFAULT_LOCK_STATE: LockState = {
  enabled: false,
  pinHash: '',
};

export function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return SEED_NOTES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_NOTES;
    return parsed.map((n) => ({
      id: typeof n.id === 'string' ? n.id : crypto.randomUUID(),
      title: typeof n.title === 'string' ? n.title : '',
      body: typeof n.body === 'string' ? n.body.replace(/\\n/g, '\n') : '',
      tag: COLLECTION_TAGS.includes(n.tag) ? n.tag : 'Personal',
      color: typeof n.color === 'string' ? n.color : NOTE_COLORS[0],
      pinned: Boolean(n.pinned),
      archived: Boolean(n.archived),
      trashed: Boolean(n.trashed),
      updated: typeof n.updated === 'number' ? n.updated : Date.now(),
      attachments: Array.isArray(n.attachments)
        ? n.attachments.filter(
            (a: unknown) =>
              a &&
              typeof a === 'object' &&
              typeof (a as { id?: unknown }).id === 'string' &&
              ((a as { kind?: unknown }).kind === 'photo' ||
                (a as { kind?: unknown }).kind === 'voice')
          )
        : [],
    }));
  } catch {
    return SEED_NOTES;
  }
}

export function saveNotes(notes: Note[]): void {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

export function loadSettings(): KagozSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: KagozSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadLockState(): LockState {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (!raw) return DEFAULT_LOCK_STATE;
    const parsed = JSON.parse(raw);
    const enabled = Boolean(
      parsed?.enabled && typeof parsed?.pinHash === 'string' && parsed.pinHash
    );
    return {
      enabled,
      pinHash: enabled ? parsed.pinHash : '',
    };
  } catch {
    return DEFAULT_LOCK_STATE;
  }
}

export function saveLockState(lockState: LockState): void {
  localStorage.setItem(LOCK_KEY, JSON.stringify(lockState));
}

export async function hashPin(pin: string): Promise<string> {
  const normalized = `kagoz-lock:${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function clearStorage(): void {
  localStorage.removeItem(NOTES_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(LOCK_KEY);
}

export function formatRelativeDate(ts: number): string {
  return new Date(ts).toLocaleDateString();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
