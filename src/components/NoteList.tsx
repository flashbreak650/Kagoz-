import React from 'react';
import { ArrowUpRight, Pin, Search, X } from 'lucide-react';
import { FILTER_LABELS, formatRelativeDate } from '../storage';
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
  const listTitle = FILTER_LABELS[activeFilter] ?? activeFilter;

  return (
    <section
      className={`kagoz-list no-print ${hiddenOnMobile ? 'hide' : ''}`}
      aria-label="নোট তালিকা"
    >
      <div className="kagoz-micro">
        <span>NOTEBOOK / 01</span>
        <span>MADE FOR YOUR IDEAS</span>
      </div>

      <div className="kagoz-heading">
        <div className="kagoz-eyebrow">A LITTLE SPACE TO THINK</div>
        <h1>{listTitle}</h1>
      </div>

      <div className="kagoz-search">
        <Search size={15} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={searchInputRef}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="নোট খুঁজুন..."
          aria-label="নোট খুঁজুন"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="পরিষ্কার করুন"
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
        <span>{notes.length} NOTES</span>
        <span>RECENTLY TOUCHED</span>
      </div>

      <div className="kagoz-notes">
        {notes.length === 0 ? (
          <div className="kagoz-empty">
            <b>এখানে এখনো কিছু নেই।</b>
            নতুন নোট লিখুন অথবা সার্চ পরিবর্তন করুন।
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
                  <span>{n.title || 'শিরোনামহীন নোট'}</span>
                  {n.pinned && (
                    <Pin
                      size={13}
                      strokeWidth={2}
                      style={{ color: 'var(--accent)', flexShrink: 0 }}
                    />
                  )}
                </span>
                <span className="kagoz-preview">
                  {settings.preview ? n.body || 'খালি পৃষ্ঠা' : ' '}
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
        <span>END OF THE PAGE</span>
        <span>KAGOZ</span>
      </div>
    </section>
  );
}
