import React from 'react';
import { ArrowUpRight, Pin, Search, X } from 'lucide-react';
import { getFilterLabel, getStrings } from '../i18n';
import { formatRelativeDate } from '../storage';
import { FilterValue, KagozSettings, Note } from '../types';

interface NoteListProps {
  notes: Note[];
  activeId: string | null;
  activeFilter: FilterValue;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectNote: (id: string) => void;
  settings: KagozSettings;
  hiddenOnMobile: boolean;
}

export function NoteList({
  notes,
  activeId,
  activeFilter,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onSelectNote,
  settings,
  hiddenOnMobile,
}: NoteListProps) {
  const t = getStrings(settings.language);
  const listTitle = getFilterLabel(activeFilter, settings.language);

  return (
    <section
      className={`kagoz-list no-print ${hiddenOnMobile ? 'hide' : ''}`}
      aria-label={t.backToList}
    >
      <div className="kagoz-micro">
        <span>{t.notebookLabel}</span>
        <span>{t.madeForIdeas}</span>
      </div>

      <div className="kagoz-heading">
        <div className="kagoz-eyebrow">{t.eyebrow}</div>
        <h1>{listTitle}</h1>
      </div>

      <div className="kagoz-search">
        <Search size={15} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={searchInputRef}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchAria}
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label={t.clearSearch}
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--muted)',
              padding: '2px 4px',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={15} strokeWidth={1.8} />
          </button>
        ) : (
          <span className="kagoz-search-kbd">Ctrl+K</span>
        )}
      </div>

      <div className="kagoz-count">
        <span>{t.notesCount(notes.length)}</span>
        <span>{t.recentlyTouched}</span>
      </div>

      <div className="kagoz-notes">
        {notes.length === 0 ? (
          <div className="kagoz-empty">
            <b>{t.emptyListTitle}</b>
            {t.emptyListBody}
          </div>
        ) : (
          notes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onSelectNote(n.id)}
              className={`kagoz-noteitem ${n.id === activeId ? 'selected' : ''}`}
            >
              <span
                className="kagoz-stripe"
                style={{ backgroundColor: n.color }}
              />
              <span className="kagoz-ncontent">
                <span className="kagoz-ntitle">
                  <span>{n.title || t.untitledNote}</span>
                  {n.pinned && (
                    <Pin
                      size={13}
                      strokeWidth={2}
                      style={{ color: 'var(--accent)', flexShrink: 0 }}
                    />
                  )}
                </span>
                <span className="kagoz-preview">
                  {settings.preview ? n.body || t.emptyPage : ' '}
                </span>
                <span className="kagoz-meta">
                  {n.tag}
                  {settings.timestamps
                    ? ' · ' + formatRelativeDate(n.updated)
                    : ''}
                </span>
              </span>
              <span className="kagoz-arrow" aria-hidden="true">
                <ArrowUpRight size={14} strokeWidth={1.8} />
              </span>
            </button>
          ))
        )}
      </div>

      <div
        className="kagoz-micro"
        style={{ marginTop: 'auto', paddingTop: '20px' }}
      >
        <span>{t.endOfPage}</span>
        <span>KAGOZ</span>
      </div>
    </section>
  );
}
