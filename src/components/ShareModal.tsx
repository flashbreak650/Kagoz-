import React, { useEffect } from 'react';
import {
  Copy,
  FileDown,
  FileText,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import { getStrings } from '../i18n';
import { AppLanguage, Note } from '../types';

interface ShareModalProps {
  language: AppLanguage;
  note: Note | null;
  onCopyNote: (title: string, body: string) => void;
  onExportPdf: (targetNote: Note) => void;
  onExportSingleText: (targetNote: Note) => void;
  onClose: () => void;
}

export function ShareModal({
  language,
  note,
  onCopyNote,
  onExportPdf,
  onExportSingleText,
  onClose,
}: ShareModalProps) {
  const t = getStrings(language);

  useEffect(() => {
    if (!note) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [note, onClose]);

  if (!note) return null;

  const title = note.title.trim() || t.untitledNote;
  const body = note.body.trim();
  const fullText = [title, body].filter(Boolean).join('\n\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(fullText)}`;

  return (
    <div
      className="kagoz-modalback no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.shareTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kagoz-modal" style={{ width: 'min(480px, 100%)' }}>
        <div className="kagoz-modalhead">
          <div>
            <h2>{t.shareTitle}</h2>
          </div>
          <button
            type="button"
            className="kagoz-close"
            onClick={onClose}
            aria-label={t.closeBtn}
          >
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>

        <div className="kagoz-share-preview">
          <div
            style={{
              font: "10px 'DM Mono', monospace",
              color: 'var(--accent)',
              marginBottom: 6,
            }}
          >
            # {note.tag.toUpperCase()}
          </div>
          <h4>{title}</h4>
          <p>{body || t.noBodyText}</p>
        </div>

        <div className="kagoz-share-grid">
          <button
            type="button"
            className="kagoz-share-btn"
            onClick={() => {
              onCopyNote(note.title, note.body);
              onClose();
            }}
          >
            <Copy size={16} strokeWidth={1.8} />
            <span>{t.copyTextBtn}</span>
          </button>

          <button
            type="button"
            className="kagoz-share-btn"
            onClick={() => {
              onExportPdf(note);
              onClose();
            }}
          >
            <FileDown size={16} strokeWidth={1.8} />
            <span>{t.sharePdfBtn}</span>
          </button>

          <button
            type="button"
            className="kagoz-share-btn"
            onClick={() => {
              onExportSingleText(note);
              onClose();
            }}
          >
            <FileText size={16} strokeWidth={1.8} />
            <span>{t.shareTxtBtn}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="kagoz-share-btn"
          >
            <MessageCircle size={16} strokeWidth={1.8} />
            <span>{t.shareWhatsapp}</span>
          </a>

          <a
            href={mailtoUrl}
            className="kagoz-share-btn"
            style={{ gridColumn: '1 / -1' }}
          >
            <Mail size={16} strokeWidth={1.8} />
            <span>{t.shareEmail}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
