import React, { useEffect } from 'react';
import {
  Copy,
  FileDown,
  FileText,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import { Note } from '../types';

interface ShareModalProps {
  note: Note | null;
  onCopyNote: (title: string, body: string) => void;
  onExportPdf: (targetNote: Note) => void;
  onExportSingleText: (targetNote: Note) => void;
  onClose: () => void;
}

export function ShareModal({
  note,
  onCopyNote,
  onExportPdf,
  onExportSingleText,
  onClose,
}: ShareModalProps) {
  useEffect(() => {
    if (!note) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [note, onClose]);

  if (!note) return null;

  const title = note.title.trim() || 'শিরোনামহীন নোট';
  const body = note.body.trim();
  const fullText = [title, body].filter(Boolean).join('\n\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(fullText)}`;

  return (
    <div
      className="kagoz-modalback no-print"
      role="dialog"
      aria-modal="true"
      aria-label="নোট শেয়ার করুন"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kagoz-modal" style={{ width: 'min(480px, 100%)' }}>
        <div className="kagoz-modalhead">
          <div>
            <h2>নোট শেয়ার করুন</h2>
          </div>
          <button
            type="button"
            className="kagoz-close"
            onClick={onClose}
            aria-label="বন্ধ করুন"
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
          <p>{body || 'কোনো লেখা নেই।'}</p>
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
            <span>টেক্সট কপি করুন</span>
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
            <span>PDF শেয়ার / সেভ</span>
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
            <span>TXT ফাইল</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="kagoz-share-btn"
          >
            <MessageCircle size={16} strokeWidth={1.8} />
            <span>WhatsApp-এ পাঠান</span>
          </a>

          <a
            href={mailtoUrl}
            className="kagoz-share-btn"
            style={{ gridColumn: '1 / -1' }}
          >
            <Mail size={16} strokeWidth={1.8} />
            <span>ইমেইলে পাঠান</span>
          </a>
        </div>
      </div>
    </div>
  );
}
