import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { motion } from 'motion/react';
import { Download, ExternalLink, X } from 'lucide-react';
import {
  AppReleaseInfo,
  CURRENT_RELEASE_TAG,
  openUpdateDownload,
} from '../appUpdate';
import { getStrings } from '../i18n';
import { AppLanguage } from '../types';

interface UpdateModalProps {
  language: AppLanguage;
  release: AppReleaseInfo | null;
  onRemindLater: (tagName: string) => void;
  onClose: () => void;
}

export function UpdateModal({
  language,
  release,
  onRemindLater,
  onClose,
}: UpdateModalProps) {
  const t = getStrings(language);

  useEffect(() => {
    if (!release) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [release, onClose]);

  if (!release) return null;

  const isNative = Capacitor.isNativePlatform();
  const downloadTarget = release.apkUrl || release.htmlUrl;
  const metaItems = [
    `${t.updateNewLabel}: ${release.tagName}`,
    `${t.updateCurrentLabel}: ${CURRENT_RELEASE_TAG}`,
    release.apkSizeLabel ? `${t.updateSizeLabel}: ${release.apkSizeLabel}` : '',
    release.publishedAt ? release.publishedAt : '',
  ].filter(Boolean);

  return (
    <div
      className="kagoz-modalback no-print"
      style={{ zIndex: 58 }}
      role="dialog"
      aria-modal="true"
      aria-label={t.updateKicker}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="kagoz-modal kagoz-update-modal"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="kagoz-update-top">
          <div className="kagoz-update-brand">
            <img
              src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
              alt="KAGOZ"
              className="kagoz-update-logo"
            />
            <div style={{ minWidth: 0 }}>
              <div className="kagoz-update-kicker">{t.updateKicker}</div>
              <h2 className="kagoz-update-title">{release.releaseName}</h2>
            </div>
          </div>
          <button
            type="button"
            className="kagoz-close"
            onClick={onClose}
            aria-label={t.closeBtn}
            style={{ minWidth: 44, minHeight: 44 }}
          >
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>

        <div className="kagoz-update-meta">
          {metaItems.map((item, index) => (
            <React.Fragment key={item}>
              {index > 0 && <span aria-hidden="true">·</span>}
              <span>{item}</span>
            </React.Fragment>
          ))}
        </div>

        <div className="kagoz-update-notes">
          <div className="kagoz-update-notes-label">{t.updateWhatsNew}</div>
          <ul>
            {release.notes.map((line, i) => (
              <li key={`${i}-${line.slice(0, 12)}`}>{line}</li>
            ))}
          </ul>
        </div>

        <p className="kagoz-update-hint">{t.updateSafeNote}</p>

        <div className="kagoz-update-actions">
          <button
            type="button"
            className="kagoz-secondary"
            style={{ minHeight: 44 }}
            onClick={() => {
              onRemindLater(release.tagName);
              onClose();
            }}
          >
            {t.updateLater}
          </button>

          <div className="kagoz-update-primarywrap">
            {isNative ? (
              <>
                <button
                  type="button"
                  className="kagoz-secondary"
                  style={{
                    minHeight: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  onClick={() => void openUpdateDownload(release.htmlUrl)}
                >
                  <ExternalLink size={14} strokeWidth={1.8} />
                  <span>{t.updateDetails}</span>
                </button>
                <button
                  type="button"
                  className="kagoz-primary"
                  style={{ minHeight: 44 }}
                  onClick={() => {
                    void openUpdateDownload(downloadTarget);
                    onClose();
                  }}
                >
                  <Download size={15} strokeWidth={2} />
                  <span>{t.updateNowNative}</span>
                </button>
              </>
            ) : (
              <>
                <a
                  href={release.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kagoz-secondary"
                  style={{
                    minHeight: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    textDecoration: 'none',
                  }}
                >
                  <ExternalLink size={14} strokeWidth={1.8} />
                  <span>{t.updateDetails}</span>
                </a>
                <a
                  href={downloadTarget}
                  target="_blank"
                  rel="noopener noreferrer"
                  download="KAGOZ.apk"
                  className="kagoz-primary"
                  style={{ minHeight: 44, textDecoration: 'none' }}
                  onClick={() => onClose()}
                >
                  <Download size={15} strokeWidth={2} />
                  <span>{t.updateNowWeb}</span>
                </a>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
