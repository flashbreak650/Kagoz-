import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { getStrings } from '../i18n';
import { AppLanguage, ConfirmDialogState } from '../types';

interface ConfirmDialogProps {
  language: AppLanguage;
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

export function ConfirmDialog({ language, dialog, onClose }: ConfirmDialogProps) {
  const t = getStrings(language);

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, onClose]);

  if (!dialog) return null;

  return (
    <div
      className="kagoz-modalback no-print"
      style={{ zIndex: 55 }}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kagoz-modal" style={{ maxWidth: 440 }}>
        <div className="kagoz-modalhead">
          <h2 style={{ fontSize: 21 }}>{dialog.title}</h2>
          <button
            type="button"
            className="kagoz-close"
            onClick={onClose}
            aria-label={t.closeBtn}
          >
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>
        <p
          style={{
            margin: '16px 0 20px',
            fontSize: 13,
            lineHeight: 1.7,
            color: 'var(--ink)',
          }}
        >
          {dialog.message}
        </p>
        <div
          className="kagoz-setting-actions"
          style={{ justifyContent: 'flex-end' }}
        >
          <button type="button" className="kagoz-secondary" onClick={onClose}>
            {dialog.cancelLabel ?? t.confirmCancel}
          </button>
          {dialog.secondaryLabel && dialog.onSecondary && (
            <button
              type="button"
              className="kagoz-secondary"
              onClick={() => {
                dialog.onSecondary?.();
                onClose();
              }}
            >
              {dialog.secondaryLabel}
            </button>
          )}
          <button
            type="button"
            className={`kagoz-secondary ${dialog.danger ? 'danger' : ''}`}
            style={
              dialog.danger
                ? undefined
                : {
                    background: '#e5a183',
                    color: '#22231e',
                    borderColor: '#e5a183',
                    fontWeight: 700,
                  }
            }
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
