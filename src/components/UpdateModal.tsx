import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  const [showDetails, setShowDetails] = useState(false);
  const [downloadTriggered, setDownloadTriggered] = useState(false);

  useEffect(() => {
    setShowDetails(false);
    setDownloadTriggered(false);
  }, [release?.tagName]);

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
  const previewNotes = release.notes.slice(0, 4);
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
        style={{ maxHeight: '88dvh', overflowY: 'auto' }}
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
              <div className="kagoz-update-kicker">
                {showDetails ? t.updateDetailsTitle : t.updateKicker}
              </div>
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

        {!showDetails ? (
          <>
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
                {previewNotes.map((line, i) => (
                  <li key={`${i}-${line.slice(0, 12)}`}>{line}</li>
                ))}
              </ul>
            </div>

            <p className="kagoz-update-hint">{t.updateSafeNote}</p>
          </>
        ) : (
          <motion.div
            key="details-view"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            style={{ display: 'grid', gap: 12 }}
          >
            <div className="kagoz-update-detailsgrid">
              <div className="kagoz-update-detailcard">
                <span>{t.updateNewLabel}</span>
                <strong>{release.tagName}</strong>
              </div>
              <div className="kagoz-update-detailcard">
                <span>{t.updateCurrentLabel}</span>
                <strong>{CURRENT_RELEASE_TAG}</strong>
              </div>
              <div className="kagoz-update-detailcard">
                <span>{t.updateApkSizeLabel}</span>
                <strong>{release.apkSizeLabel || 'APK'}</strong>
              </div>
              <div className="kagoz-update-detailcard">
                <span>{t.updateReleaseDateLabel}</span>
                <strong>{release.publishedAt || '—'}</strong>
              </div>
            </div>

            <div className="kagoz-update-notes">
              <div className="kagoz-update-notes-label">
                {t.updateChangelogFull}
              </div>
              <ul className="kagoz-update-checklist">
                {release.notes.map((line, i) => (
                  <li
                    key={`${i}-${line.slice(0, 12)}`}
                    className="kagoz-update-checkitem"
                  >
                    <span className="kagoz-update-checkdot" aria-hidden="true">
                      <Check size={12} strokeWidth={2.4} />
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="kagoz-update-banner">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 600,
                }}
              >
                <ShieldCheck size={15} strokeWidth={2} />
                <span>{t.updateSafeNote}</span>
              </div>
              <span style={{ color: 'var(--muted)' }}>{t.updateSizeNote}</span>
            </div>
          </motion.div>
        )}

        {downloadTriggered && (
          <div
            className="kagoz-update-banner"
            style={{
              background: 'rgba(163, 184, 152, 0.18)',
              borderColor: 'var(--accent)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                color: 'var(--ink)',
              }}
            >
              <Download size={15} strokeWidth={2} />
              <span>APK ডাউনলোড শুরু হয়েছে</span>
            </div>
            <span style={{ fontSize: 11.5, color: 'var(--ink)', lineHeight: 1.5 }}>
              ডাউনলোড শেষ হলে সরাসরি ইনস্টল করুন। (যদি ফোনের আগের টেস্ট ভার্সনের সাইনিং অমিলের কারণে &quot;package conflicts&quot; বা &quot;App not installed&quot; দেখায়, তবে শুধুমাত্র এই একবার পুরোনো অ্যাপটি আনইনস্টল করে নতুনটি ইনস্টল করুন। স্থায়ী কী যুক্ত থাকায় পরবর্তী সব আপডেট সরাসরি কোনো বাধা ছাড়াই হবে!)
            </span>
          </div>
        )}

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
            <button
              type="button"
              className="kagoz-secondary"
              style={{
                minHeight: 44,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() => setShowDetails((prev) => !prev)}
            >
              {showDetails ? (
                <>
                  <ArrowLeft size={14} strokeWidth={1.8} />
                  <span>{t.updateBackShort}</span>
                </>
              ) : (
                <>
                  <FileText size={14} strokeWidth={1.8} />
                  <span>{t.updateDetails}</span>
                </>
              )}
            </button>

            {isNative ? (
              <button
                type="button"
                className="kagoz-primary"
                style={{ minHeight: 44 }}
                onClick={() => {
                  setDownloadTriggered(true);
                  void openUpdateDownload(downloadTarget);
                }}
              >
                <Download size={15} strokeWidth={2} />
                <span>
                  {downloadTriggered ? 'পুনরায় ডাউনলোড' : t.updateNowNative}
                </span>
              </button>
            ) : (
              <a
                href={downloadTarget}
                target="_blank"
                rel="noopener noreferrer"
                download="KAGOZ.apk"
                className="kagoz-primary"
                style={{ minHeight: 44, textDecoration: 'none' }}
                onClick={() => setDownloadTriggered(true)}
              >
                <Download size={15} strokeWidth={2} />
                <span>
                  {downloadTriggered ? 'পুনরায় ডাউনলোড' : t.updateNowWeb}
                </span>
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
