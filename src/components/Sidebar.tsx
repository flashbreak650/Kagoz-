import React from 'react';
import {
  Archive,
  BookOpen,
  Hash,
  Home,
  Lock,
  Menu,
  Pin,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { getStrings } from '../i18n';
import { COLLECTION_TAGS } from '../storage';
import { AppLanguage, CollectionTag, FilterValue, SystemFilter } from '../types';

interface SidebarProps {
  language: AppLanguage;
  activeFilter: FilterValue;
  isHomeView: boolean;
  counts: {
    all: number;
    pinned: number;
    archive: number;
    trash: number;
    byTag: Record<CollectionTag, number>;
  };
  onGoHome: () => void;
  onSelectFilter: (filter: FilterValue) => void;
  onCreateNote: () => void;
  onOpenSettings: () => void;
  lockEnabled?: boolean;
  onLockNow?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenMobileMenu?: () => void;
}

export function Sidebar({
  language,
  activeFilter,
  isHomeView,
  counts,
  onGoHome,
  onSelectFilter,
  onCreateNote,
  onOpenSettings,
  lockEnabled = false,
  onLockNow,
  mobileOpen = false,
  onCloseMobile,
  onOpenMobileMenu,
}: SidebarProps) {
  const t = getStrings(language);
  const systemItems: {
    id: SystemFilter;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
    label: string;
    countKey: 'all' | 'pinned' | 'archive' | 'trash';
  }[] = [
    { id: 'All notes', Icon: BookOpen, label: t.allNotes, countKey: 'all' },
    { id: 'Pinned', Icon: Pin, label: t.pinned, countKey: 'pinned' },
    { id: 'Archive', Icon: Archive, label: t.archive, countKey: 'archive' },
    { id: 'Trash', Icon: Trash2, label: t.trash, countKey: 'trash' },
  ];

  return (
    <>
      <aside className="kagoz-sidebar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="kagoz-mobile-actions">
            <button
              type="button"
              className="kagoz-mobile-iconbtn"
              onClick={onOpenMobileMenu}
              aria-label={t.openMenu}
              title={t.openMenu}
            >
              <Menu size={18} strokeWidth={1.8} />
            </button>
          </div>

          <div
            className="kagoz-brand"
            onClick={onGoHome}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onGoHome();
            }}
            style={{ cursor: 'pointer' }}
            title={t.homePage}
          >
            <div className="kagoz-logo">
              <img
                src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
                alt="KAGOZ"
              />
            </div>
            <div>
              <strong>KAGOZ</strong>
              <small>{t.tagline}</small>
            </div>
          </div>
        </div>

        <button type="button" className="kagoz-primary" onClick={onCreateNote}>
          <Plus size={16} strokeWidth={2.2} />
          <span>{t.newNote}</span>
          <span className="kagoz-shortcut">Ctrl+N</span>
        </button>

        <div className="kagoz-mobile-actions">
          <button type="button" className="kagoz-primary" onClick={onCreateNote}>
            <Plus size={15} strokeWidth={2.2} />
            <span>{t.newNote}</span>
          </button>
        </div>

        <div className="kagoz-section-label">{t.yourSpace}</div>
        <nav className="kagoz-nav" aria-label={t.yourSpace}>
          <button
            type="button"
            className={isHomeView ? 'active' : ''}
            onClick={onGoHome}
          >
            <Home size={15} strokeWidth={1.8} />
            <span>{t.homePage}</span>
          </button>

          {systemItems.map(({ id, Icon, label, countKey }) => (
            <button
              key={id}
              type="button"
              className={!isHomeView && activeFilter === id ? 'active' : ''}
              onClick={() => onSelectFilter(id)}
            >
              <Icon size={15} strokeWidth={1.8} />
              <span>{label}</span>
              <em>{counts[countKey]}</em>
            </button>
          ))}
        </nav>

        <div className="kagoz-section-label">{t.collections}</div>
        <div className="kagoz-tagarea">
          {COLLECTION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`kagoz-tagbtn ${!isHomeView && activeFilter === tag ? 'active' : ''}`}
              onClick={() => onSelectFilter(tag)}
            >
              <Hash size={14} strokeWidth={1.8} />
              <span>{tag}</span>
              <em>{counts.byTag[tag] ?? 0}</em>
            </button>
          ))}
        </div>

        <div className="kagoz-bottom">
          {lockEnabled && onLockNow && (
            <button
              type="button"
              className="kagoz-settings-btn"
              onClick={onLockNow}
            >
              <Lock size={15} strokeWidth={1.8} />
              <span>{t.lockNotebook}</span>
            </button>
          )}

          <button
            type="button"
            className="kagoz-settings-btn"
            onClick={onOpenSettings}
          >
            <Settings size={15} strokeWidth={1.8} />
            <span>{t.settingsPrefs}</span>
          </button>

          <div className="kagoz-saved">
            <span className="kagoz-dot" />
            <span>{t.savingLocally}</span>
          </div>

          <div className="kagoz-profile">
            <div className="kagoz-avatar">K</div>
            <div>
              {t.myNotebook}
              <small>{t.privateNotebook}</small>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="kagoz-modalback no-print"
          style={{ justifyContent: 'flex-start', padding: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile?.();
          }}
        >
          <div
            className="kagoz-sidebar"
            style={{
              width: '275px',
              maxWidth: '84vw',
              minHeight: '100dvh',
              height: '100dvh',
              flexDirection: 'column',
              alignItems: 'stretch',
              justifyContent: 'flex-start',
              padding: '22px 17px',
              overflowY: 'auto',
            }}
          >
            <div
              className="kagoz-brand"
              style={{ justifyContent: 'space-between', paddingBottom: 18 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div className="kagoz-logo">
                  <img
                    src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
                    alt="KAGOZ"
                  />
                </div>
                <div>
                  <strong>KAGOZ</strong>
                  <small>{t.tagline}</small>
                </div>
              </div>
              <button
                type="button"
                className="kagoz-mobile-iconbtn"
                onClick={onCloseMobile}
                aria-label={t.closeMenu}
              >
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>

            <div className="kagoz-section-label" style={{ marginTop: 8 }}>
              {t.yourSpace}
            </div>
            <nav className="kagoz-nav" style={{ display: 'grid' }}>
              <button
                type="button"
                className={isHomeView ? 'active' : ''}
                onClick={() => {
                  onGoHome();
                  onCloseMobile?.();
                }}
              >
                <Home size={15} strokeWidth={1.8} />
                <span>{t.homePage}</span>
              </button>
              {systemItems.map(({ id, Icon, label, countKey }) => (
                <button
                  key={id}
                  type="button"
                  className={!isHomeView && activeFilter === id ? 'active' : ''}
                  onClick={() => {
                    onSelectFilter(id);
                    onCloseMobile?.();
                  }}
                >
                  <Icon size={15} strokeWidth={1.8} />
                  <span>{label}</span>
                  <em>{counts[countKey]}</em>
                </button>
              ))}
            </nav>

            <div className="kagoz-section-label">{t.collections}</div>
            <div className="kagoz-tagarea" style={{ display: 'grid' }}>
              {COLLECTION_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`kagoz-tagbtn ${!isHomeView && activeFilter === tag ? 'active' : ''}`}
                  onClick={() => {
                    onSelectFilter(tag);
                    onCloseMobile?.();
                  }}
                >
                  <Hash size={14} strokeWidth={1.8} />
                  <span>{tag}</span>
                  <em>{counts.byTag[tag] ?? 0}</em>
                </button>
              ))}
            </div>

            <div className="kagoz-bottom" style={{ display: 'grid' }}>
              {lockEnabled && onLockNow && (
                <button
                  type="button"
                  className="kagoz-settings-btn"
                  onClick={() => {
                    onCloseMobile?.();
                    onLockNow();
                  }}
                >
                  <Lock size={15} strokeWidth={1.8} />
                  <span>{t.lockNotebook}</span>
                </button>
              )}

              <button
                type="button"
                className="kagoz-settings-btn"
                onClick={() => {
                  onCloseMobile?.();
                  onOpenSettings();
                }}
              >
                <Settings size={15} strokeWidth={1.8} />
                <span>{t.settingsPrefs}</span>
              </button>

              <div className="kagoz-saved">
                <span className="kagoz-dot" />
                <span>{t.savingLocally}</span>
              </div>

              <div className="kagoz-profile">
                <div className="kagoz-avatar">K</div>
                <div>
                  {t.myNotebook}
                  <small>{t.privateNotebook}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
