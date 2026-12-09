import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X } from 'lucide-react';
import { getStrings } from '../i18n';
import { AppLanguage } from '../types';

interface CameraModalProps {
  language: AppLanguage;
  open: boolean;
  onCapture: (dataUrl: string) => void;
  onPickFileFallback: () => void;
  onClose: () => void;
}

export function CameraModal({
  language,
  open,
  onCapture,
  onPickFileFallback,
  onClose,
}: CameraModalProps) {
  const t = getStrings(language);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setReady(false);
      setError('');
      return;
    }

    let cancelled = false;
    setError('');
    setReady(false);

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(t.cameraUnsupported);
        return;
      }
      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setReady(true);
      } catch {
        if (!cancelled) {
          setError(t.cameraPermError);
        }
      }
    }

    void startCamera();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      stopStream();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, facingMode, onClose, t.cameraPermError, t.cameraUnsupported]);

  if (!open) return null;

  const handleTakePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopStream();
    onCapture(dataUrl);
  };

  return (
    <div
      className="kagoz-modalback no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.cameraTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kagoz-modal" style={{ width: 'min(520px, 100%)' }}>
        <div className="kagoz-modalhead">
          <div>
            <h2>{t.cameraTitle}</h2>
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

        <div className="kagoz-camera-box">
          {error ? (
            <div className="kagoz-camera-fallback">
              <p>{error}</p>
              <button
                type="button"
                className="kagoz-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  onClose();
                  onPickFileFallback();
                }}
              >
                <Upload size={15} strokeWidth={1.8} />
                <span>{t.pickFromPhone}</span>
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              className="kagoz-camera-video"
            />
          )}
        </div>

        {!error && (
          <div
            className="kagoz-setting-actions"
            style={{ justifyContent: 'space-between', marginTop: 14 }}
          >
            <button
              type="button"
              className="kagoz-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() =>
                setFacingMode((m) =>
                  m === 'environment' ? 'user' : 'environment'
                )
              }
            >
              <RefreshCw size={14} strokeWidth={1.8} />
              <span>{t.rotateCamera}</span>
            </button>

            <button
              type="button"
              className="kagoz-primary"
              disabled={!ready}
              onClick={handleTakePhoto}
            >
              <Camera size={16} strokeWidth={2} />
              <span>{t.takePhoto}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
