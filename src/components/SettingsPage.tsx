import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Database,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  KeyRound,
  Lock,
  Mic,
  Palette,
  PenTool,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Camera as CapacitorCamera } from '@capacitor/camera';
import { APP_VERSION, CURRENT_RELEASE_TAG } from '../appUpdate';
import { COLLECTION_TAGS, NOTE_COLORS } from '../storage';
import { KagozSettings, SettingsTab, SortMode, ThemeMode } from '../types';

interface SettingsPageProps {
  open: boolean;
  settings: KagozSettings;
  lockEnabled: boolean;
  onUpdateSetting: <K extends keyof KagozSettings>(
    key: K,
    value: KagozSettings[K]
  ) => void;
  onEnableLock: (pin: string) => Promise<void>;
  onChangePin: (currentPin: string, nextPin: string) => Promise<boolean>;
  onDisableLock: (currentPin: string) => Promise<boolean>;
  onLockNow: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onExportText: () => void;
  onExportPdf: () => void;
  onClearTrash: () => void;
  onResetAll: () => void;
  onCheckUpdate: () => Promise<void>;
  onShowToast: (msg: string) => void;
  onClose: () => void;
}

type PermStatus = 'granted' | 'denied' | 'prompt' | 'unknown';

const TABS: {
  id: SettingsTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}[] = [
  { id: 'appearance', label: 'চেহারা', Icon: Palette },
  { id: 'writing', label: 'লেখা ও তালিকা', Icon: PenTool },
  { id: 'security', label: 'সিকিউরিটি', Icon: Shield },
  { id: 'backup', label: 'ব্যাকআপ', Icon: Database },
];

export function SettingsPage({
  open,
  settings,
  lockEnabled,
  onUpdateSetting,
  onEnableLock,
  onChangePin,
  onDisableLock,
  onLockNow,
  onExportBackup,
  onImportBackup,
  onExportText,
  onExportPdf,
  onClearTrash,
  onResetAll,
  onCheckUpdate,
  onShowToast,
  onClose,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  // Security tab states
  const [securityMode, setSecurityMode] = useState<'change' | 'disable'>('change');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinError, setPinError] = useState('');
  const [submittingPin, setSubmittingPin] = useState(false);

  const [permState, setPermState] = useState<{
    camera: PermStatus;
    photos: PermStatus;
    microphone: PermStatus;
  }>({
    camera: 'unknown',
    photos: 'unknown',
    microphone: 'unknown',
  });

  const resetPinFields = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
  };

  const refreshPermissions = async () => {
    const next: {
      camera: PermStatus;
      photos: PermStatus;
      microphone: PermStatus;
    } = { camera: 'unknown', photos: 'unknown', microphone: 'unknown' };

    if (Capacitor.isNativePlatform()) {
      try {
        const res = await CapacitorCamera.checkPermissions();
        next.camera =
          res.camera === 'granted'
            ? 'granted'
            : res.camera === 'denied'
              ? 'denied'
              : 'prompt';
        next.photos =
          res.photos === 'granted' || res.photos === 'limited'
            ? 'granted'
            : res.photos === 'denied'
              ? 'denied'
              : 'prompt';
      } catch {
        // ignore
      }
    } else if (navigator.permissions?.query) {
      try {
        const cam = await navigator.permissions.query({
          name: 'camera' as PermissionName,
        });
        next.camera = cam.state as PermStatus;
      } catch {
        // ignore
      }
    }

    if (navigator.permissions?.query) {
      try {
        const mic = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        next.microphone = mic.state as PermStatus;
      } catch {
        // ignore
      }
    }

    setPermState(next);
  };

  useEffect(() => {
    if (!open) {
      resetPinFields();
      return;
    }
    void refreshPermissions();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const formatPermLabel = (status: PermStatus) => {
    if (status === 'granted') return 'অনুমতি দেওয়া আছে';
    if (status === 'denied') return 'বন্ধ করা আছে';
    if (status === 'prompt') return 'প্রয়োজনে চাইবে';
    return 'যাচাই করুন';
  };

  const handleRequestCameraPhotos = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const res = await CapacitorCamera.requestPermissions({
          permissions: ['camera', 'photos'],
        });
        const granted =
          res.camera === 'granted' ||
          res.photos === 'granted' ||
          res.photos === 'limited';
        await refreshPermissions();
        onShowToast(
          granted
            ? 'ক্যামেরা ও ফটো পারমিশন চালু হয়েছে'
            : 'ক্যামেরা বা ফটো পারমিশন মঞ্জুর হয়নি'
        );
      } catch {
        onShowToast('পারমিশন নেওয়া যায়নি');
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      onShowToast('এই ব্রাউজারে ক্যামেরা পারমিশন সাপোর্ট নেই');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermState((p) => ({ ...p, camera: 'granted', photos: 'granted' }));
      onShowToast('ক্যামেরা পারমিশন চালু হয়েছে');
    } catch {
      setPermState((p) => ({ ...p, camera: 'denied' }));
      onShowToast('ক্যামেরা পারমিশন পাওয়া যায়নি');
    }
  };

  const handleRequestMicrophone = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onShowToast('এই ডিভাইসে মাইক্রোফোন সাপোর্ট নেই');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermState((p) => ({ ...p, microphone: 'granted' }));
      onShowToast('মাইক্রোফোন পারমিশন চালু হয়েছে');
    } catch {
      setPermState((p) => ({ ...p, microphone: 'denied' }));
      onShowToast('মাইক্রোফোন পারমিশন পাওয়া যায়নি');
    }
  };

  const sanitizePin = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSetupPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4 || newPin.length > 6) {
      setPinError('৪ থেকে ৬ সংখ্যার একটি পিন দিন।');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('দুটি পিন একই হতে হবে।');
      return;
    }
    setSubmittingPin(true);
    await onEnableLock(newPin);
    setSubmittingPin(false);
    resetPinFields();
  };

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPin.length < 4) {
      setPinError('বর্তমান পিন লিখুন।');
      return;
    }
    if (newPin.length < 4 || newPin.length > 6) {
      setPinError('নতুন পিন ৪ থেকে ৬ সংখ্যার হতে হবে।');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('নতুন পিন দুটি মেলেনি।');
      return;
    }
    setSubmittingPin(true);
    const ok = await onChangePin(currentPin, newPin);
    setSubmittingPin(false);
    if (!ok) {
      setPinError('বর্তমান পিন সঠিক নয়।');
      return;
    }
    resetPinFields();
  };

  const handleDisableLockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPin.length < 4) {
      setPinError('লক বন্ধ করতে বর্তমান পিন দিন।');
      return;
    }
    setSubmittingPin(true);
    const ok = await onDisableLock(currentPin);
    setSubmittingPin(false);
    if (!ok) {
      setPinError('বর্তমান পিন সঠিক নয়।');
      return;
    }
    resetPinFields();
  };

  return (
    <div
      className="kagoz-settings-page no-print"
      role="region"
      aria-label="সেটিংস ও পছন্দ"
    >
      <header className="kagoz-settings-topbar">
        <div className="kagoz-settings-topbar-inner">
          <button
            type="button"
            className="kagoz-backbtn"
            onClick={onClose}
            aria-label="নোটবুকে ফিরে যান"
          >
            <ArrowLeft size={16} strokeWidth={2} />
            <span>ফিরে যান</span>
          </button>

          <div className="kagoz-settings-titleblock">
            <h2>সেটিংস ও পছন্দ</h2>
            <small>KAGOZ নোটবুক নিয়ন্ত্রণ পাতা</small>
          </div>
        </div>
      </header>

      <div className="kagoz-settings-tabsbar">
        <div className="kagoz-tabs" role="tablist" aria-label="সেটিংস পেজ">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`kagoz-tab ${activeTab === id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(id);
                setPinError('');
              }}
            >
              <Icon size={14} strokeWidth={1.9} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="kagoz-settings-scroll">
        <div className="kagoz-settings-container">
          {activeTab === 'appearance' && (
            <div className="kagoz-settings-card">
              <div className="kagoz-settinggroup">
                <h3>চেহারা ও থিম</h3>
                <div className="kagoz-settingrow">
                  <div>
                    থিম<small>অ্যাপের রঙের ধরন</small>
                  </div>
                  <select
                    value={settings.theme}
                    onChange={(e) =>
                      onUpdateSetting('theme', e.target.value as ThemeMode)
                    }
                  >
                    <option value="light">Warm paper (Light)</option>
                    <option value="sepia">Soft Sepia</option>
                    <option value="dark">Night ink (Dark)</option>
                  </select>
                </div>

                <div className="kagoz-settingrow">
                  <div>
                    লেখার আকার<small>এডিটরের ফন্ট সাইজ</small>
                  </div>
                  <select
                    value={settings.fontSize}
                    onChange={(e) =>
                      onUpdateSetting('fontSize', e.target.value)
                    }
                  >
                    <option value="13">ছোট (13px)</option>
                    <option value="15">মাঝারি (15px)</option>
                    <option value="17">বড় (17px)</option>
                    <option value="19">অতিরিক্ত বড় (19px)</option>
                    <option value="21">বিশাল (21px)</option>
                  </select>
                </div>

                <div className="kagoz-settingrow">
                  <div>কমপ্যাক্ট নোট লিস্ট</div>
                  <input
                    type="checkbox"
                    checked={settings.compact}
                    onChange={(e) =>
                      onUpdateSetting('compact', e.target.checked)
                    }
                  />
                </div>

                <div className="kagoz-settingrow">
                  <div>শব্দ সংখ্যা দেখান</div>
                  <input
                    type="checkbox"
                    checked={settings.wordCount}
                    onChange={(e) =>
                      onUpdateSetting('wordCount', e.target.checked)
                    }
                  />
                </div>

                <div className="kagoz-settingrow">
                  <div>নোটের রং</div>
                  <div className="kagoz-swatches">
                    {NOTE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Color ${c}`}
                        className={`kagoz-swatch ${settings.noteColor === c ? 'selected' : ''}`}
                        style={{ backgroundColor: c }}
                        onClick={() => onUpdateSetting('noteColor', c)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'writing' && (
            <>
              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>লেখার নিয়ম</h3>
                  <div className="kagoz-settingrow">
                    <div>ডিফল্ট কালেকশন</div>
                    <select
                      value={settings.defaultTag}
                      onChange={(e) =>
                        onUpdateSetting(
                          'defaultTag',
                          e.target.value as KagozSettings['defaultTag']
                        )
                      }
                    >
                      {COLLECTION_TAGS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="kagoz-settingrow">
                    <div>
                      নতুন নোটের নাম<small>খালি রাখলে শিরোনামহীন থাকবে</small>
                    </div>
                    <input
                      type="text"
                      placeholder="যেমন: Quick note"
                      value={settings.defaultTitle}
                      onChange={(e) =>
                        onUpdateSetting('defaultTitle', e.target.value)
                      }
                    />
                  </div>

                  <div className="kagoz-settingrow">
                    <div>নোট সাজানোর নিয়ম</div>
                    <select
                      value={settings.sort}
                      onChange={(e) =>
                        onUpdateSetting('sort', e.target.value as SortMode)
                      }
                    >
                      <option value="recent">সর্বশেষ আগে</option>
                      <option value="oldest">পুরোনো আগে</option>
                      <option value="az">নাম অনুযায়ী (A–Z)</option>
                    </select>
                  </div>

                  <div className="kagoz-settingrow">
                    <div>লেখার লাইন স্পেসিং</div>
                    <select
                      value={settings.lineHeight}
                      onChange={(e) =>
                        onUpdateSetting('lineHeight', e.target.value)
                      }
                    >
                      <option value="1.6">কম</option>
                      <option value="1.9">স্বাভাবিক</option>
                      <option value="2.2">বেশি</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>কাজের সুবিধা</h3>
                  <div className="kagoz-settingrow">
                    <div>নোট লিস্টে প্রিভিউ দেখান</div>
                    <input
                      type="checkbox"
                      checked={settings.preview}
                      onChange={(e) =>
                        onUpdateSetting('preview', e.target.checked)
                      }
                    />
                  </div>
                  <div className="kagoz-settingrow">
                    <div>তারিখ ও সময় দেখান</div>
                    <input
                      type="checkbox"
                      checked={settings.timestamps}
                      onChange={(e) =>
                        onUpdateSetting('timestamps', e.target.checked)
                      }
                    />
                  </div>
                  <div className="kagoz-settingrow">
                    <div>নোটে পরিবর্তনের পর স্বয়ংক্রিয় সেভ</div>
                    <input
                      type="checkbox"
                      checked={settings.autosave}
                      onChange={(e) =>
                        onUpdateSetting('autosave', e.target.checked)
                      }
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'security' && (
            <>
            <div className="kagoz-settings-card">
              <div className="kagoz-settinggroup">
                <h3>অ্যাপ লক ও সিকিউরিটি</h3>

                <div className="kagoz-security-card">
                  <div className="kagoz-security-head">
                    <div>
                      <strong style={{ fontSize: 13 }}>পিন লক সুরক্ষা</strong>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--muted)',
                          marginTop: 2,
                        }}
                      >
                        {lockEnabled
                          ? 'নোটবুক চালু হলেই পিন চাইবে।'
                          : 'অ্যাপ খুলতে পিন লক চালু করুন।'}
                      </div>
                    </div>
                    <span
                      className={`kagoz-security-badge ${lockEnabled ? 'on' : ''}`}
                    >
                      {lockEnabled ? (
                        <>
                          <Lock size={12} strokeWidth={2} />
                          <span>চালু আছে</span>
                        </>
                      ) : (
                        <>
                          <Unlock size={12} strokeWidth={2} />
                          <span>বন্ধ আছে</span>
                        </>
                      )}
                    </span>
                  </div>

                  {!lockEnabled ? (
                    <form
                      className="kagoz-pin-grid"
                      onSubmit={handleSetupPinSubmit}
                    >
                      <div className="kagoz-pin-field">
                        <label htmlFor="kagoz-setup-pin">
                          নতুন পিন (৪–৬ সংখ্যা)
                        </label>
                        <div className="kagoz-pin-wrap">
                          <input
                            id="kagoz-setup-pin"
                            type={showPins ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="যেমন: 1234"
                            value={newPin}
                            onChange={(e) => {
                              setNewPin(sanitizePin(e.target.value));
                              setPinError('');
                            }}
                          />
                          <button
                            type="button"
                            className="kagoz-icon"
                            onClick={() => setShowPins((v) => !v)}
                            aria-label={showPins ? 'পিন লুকান' : 'পিন দেখুন'}
                            style={{ width: 30, height: 30, minWidth: 30 }}
                          >
                            {showPins ? (
                              <EyeOff size={15} strokeWidth={1.8} />
                            ) : (
                              <Eye size={15} strokeWidth={1.8} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="kagoz-pin-field">
                        <label htmlFor="kagoz-setup-confirm">
                          পিন নিশ্চিত করুন
                        </label>
                        <div className="kagoz-pin-wrap">
                          <input
                            id="kagoz-setup-confirm"
                            type={showPins ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="আবার লিখুন"
                            value={confirmPin}
                            onChange={(e) => {
                              setConfirmPin(sanitizePin(e.target.value));
                              setPinError('');
                            }}
                          />
                        </div>
                      </div>

                      {pinError && (
                        <p className="kagoz-form-error">{pinError}</p>
                      )}

                      <button
                        type="submit"
                        className="kagoz-primary"
                        disabled={submittingPin}
                        style={{ justifyContent: 'center' }}
                      >
                        <Lock size={15} strokeWidth={2} />
                        <span>অ্যাপ লক চালু করুন</span>
                      </button>
                    </form>
                  ) : (
                    <>
                      <div
                        className="kagoz-setting-actions"
                        style={{ marginTop: 0 }}
                      >
                        <button
                          type="button"
                          className="kagoz-primary"
                          style={{ padding: '10px 14px' }}
                          onClick={() => {
                            onClose();
                            onLockNow();
                          }}
                        >
                          <Lock size={14} strokeWidth={2} />
                          <span>এখনই লক করুন</span>
                        </button>

                        <button
                          type="button"
                          className="kagoz-secondary"
                          style={{
                            borderColor:
                              securityMode === 'change'
                                ? 'var(--accent)'
                                : 'var(--line)',
                          }}
                          onClick={() => {
                            setSecurityMode('change');
                            resetPinFields();
                          }}
                        >
                          পিন পরিবর্তন
                        </button>

                        <button
                          type="button"
                          className="kagoz-secondary danger"
                          style={{
                            borderColor:
                              securityMode === 'disable'
                                ? 'var(--accent)'
                                : 'var(--line)',
                          }}
                          onClick={() => {
                            setSecurityMode('disable');
                            resetPinFields();
                          }}
                        >
                          লক বন্ধ করুন
                        </button>
                      </div>

                      {securityMode === 'change' ? (
                        <form
                          className="kagoz-pin-grid"
                          onSubmit={handleChangePinSubmit}
                        >
                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-curr-pin">বর্তমান পিন</label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-curr-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="বর্তমান পিন"
                                value={currentPin}
                                onChange={(e) => {
                                  setCurrentPin(sanitizePin(e.target.value));
                                  setPinError('');
                                }}
                              />
                              <button
                                type="button"
                                className="kagoz-icon"
                                onClick={() => setShowPins((v) => !v)}
                                aria-label={
                                  showPins ? 'পিন লুকান' : 'পিন দেখুন'
                                }
                                style={{ width: 30, height: 30, minWidth: 30 }}
                              >
                                {showPins ? (
                                  <EyeOff size={15} strokeWidth={1.8} />
                                ) : (
                                  <Eye size={15} strokeWidth={1.8} />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-new-pin">
                              নতুন পিন (৪–৬ সংখ্যা)
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-new-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="নতুন পিন"
                                value={newPin}
                                onChange={(e) => {
                                  setNewPin(sanitizePin(e.target.value));
                                  setPinError('');
                                }}
                              />
                            </div>
                          </div>

                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-new-confirm">
                              নতুন পিন নিশ্চিত করুন
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-new-confirm"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="আবার লিখুন"
                                value={confirmPin}
                                onChange={(e) => {
                                  setConfirmPin(sanitizePin(e.target.value));
                                  setPinError('');
                                }}
                              />
                            </div>
                          </div>

                          {pinError && (
                            <p className="kagoz-form-error">{pinError}</p>
                          )}

                          <button
                            type="submit"
                            className="kagoz-secondary"
                            disabled={submittingPin}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                            }}
                          >
                            <KeyRound size={14} strokeWidth={1.8} />
                            <span>নতুন পিন সেভ করুন</span>
                          </button>
                        </form>
                      ) : (
                        <form
                          className="kagoz-pin-grid"
                          onSubmit={handleDisableLockSubmit}
                        >
                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-disable-pin">
                              লক বন্ধ করতে বর্তমান পিন দিন
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-disable-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="বর্তমান পিন"
                                value={currentPin}
                                onChange={(e) => {
                                  setCurrentPin(sanitizePin(e.target.value));
                                  setPinError('');
                                }}
                              />
                              <button
                                type="button"
                                className="kagoz-icon"
                                onClick={() => setShowPins((v) => !v)}
                                aria-label={
                                  showPins ? 'পিন লুকান' : 'পিন দেখুন'
                                }
                                style={{ width: 30, height: 30, minWidth: 30 }}
                              >
                                {showPins ? (
                                  <EyeOff size={15} strokeWidth={1.8} />
                                ) : (
                                  <Eye size={15} strokeWidth={1.8} />
                                )}
                              </button>
                            </div>
                          </div>

                          {pinError && (
                            <p className="kagoz-form-error">{pinError}</p>
                          )}

                          <button
                            type="submit"
                            className="kagoz-secondary danger"
                            disabled={submittingPin}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                            }}
                          >
                            <Unlock size={14} strokeWidth={1.8} />
                            <span>অ্যাপ লক বন্ধ করুন</span>
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </div>

                <div className="kagoz-settingrow" style={{ marginTop: 12 }}>
                  <div>
                    পিন কোথায় সেভ থাকে?
                    <small>
                      পিনটি হ্যাশ করে শুধু আপনার এই ডিভাইসের ব্রাউজারেই রাখা হয়।
                    </small>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 12,
                      color: 'var(--muted)',
                    }}
                  >
                    <Shield size={13} strokeWidth={1.8} />
                    <span>Local</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="kagoz-settings-card" style={{ marginTop: 14 }}>
              <div className="kagoz-settinggroup">
                <h3>অ্যাপ পারমিশন (ক্যামেরা, ফটো ও মাইক্রোফোন)</h3>
                <div className="kagoz-settingrow">
                  <div>
                    ক্যামেরা ও গ্যালারি ফটো
                    <small>{formatPermLabel(permState.camera)}</small>
                  </div>
                  <button
                    type="button"
                    className="kagoz-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onClick={() => void handleRequestCameraPhotos()}
                  >
                    <Camera size={14} strokeWidth={1.8} />
                    <span>অনুমতি দিন</span>
                  </button>
                </div>

                <div className="kagoz-settingrow">
                  <div>
                    ভয়েস রেকর্ডিং মাইক্রোফোন
                    <small>{formatPermLabel(permState.microphone)}</small>
                  </div>
                  <button
                    type="button"
                    className="kagoz-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onClick={() => void handleRequestMicrophone()}
                  >
                    <Mic size={14} strokeWidth={1.8} />
                    <span>অনুমতি দিন</span>
                  </button>
                </div>
              </div>
            </div>
          </>
          )}

          {activeTab === 'backup' && (
            <>
              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>গোপনীয়তা ও ব্যাকআপ</h3>
                  <div className="kagoz-settingrow">
                    <div>
                      ডেটা কোথায় থাকে?
                      <small>
                        এই নোটবুকটি শুধু আপনার ডিভাইসের ব্রাউজার স্টোরেজে সেভ
                        হয়।
                      </small>
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 12,
                        color: 'var(--muted)',
                      }}
                    >
                      <Lock size={13} strokeWidth={1.8} />
                      <span>Local</span>
                    </span>
                  </div>

                  <div className="kagoz-setting-actions">
                    <button
                      type="button"
                      className="kagoz-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={onExportBackup}
                    >
                      <Download size={14} strokeWidth={1.8} />
                      <span>ব্যাকআপ ডাউনলোড (JSON)</span>
                    </button>
                    <button
                      type="button"
                      className="kagoz-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} strokeWidth={1.8} />
                      <span>ব্যাকআপ রিস্টোর</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json,text/plain,*/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackup(file);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="kagoz-setting-actions">
                    <button
                      type="button"
                      className="kagoz-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={onExportText}
                    >
                      <FileText size={14} strokeWidth={1.8} />
                      <span>TXT হিসেবে ডাউনলোড</span>
                    </button>
                    <button
                      type="button"
                      className="kagoz-secondary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={onExportPdf}
                    >
                      <FileDown size={14} strokeWidth={1.8} />
                      <span>PDF ডাউনলোড</span>
                    </button>
                  </div>

                  <div className="kagoz-setting-actions">
                    <button
                      type="button"
                      className="kagoz-secondary danger"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={onClearTrash}
                    >
                      <Trash2 size={14} strokeWidth={1.8} />
                      <span>ট্র্যাশ খালি করুন</span>
                    </button>
                    <button
                      type="button"
                      className="kagoz-secondary danger"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={onResetAll}
                    >
                      <RotateCcw size={14} strokeWidth={1.8} />
                      <span>সব ডেটা রিসেট</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>সম্পর্কে ও আপডেট</h3>
                  <div className="kagoz-settingrow">
                    <div>
                      KAGOZ Notepad
                      <small>
                        Version {APP_VERSION} ({CURRENT_RELEASE_TAG})
                      </small>
                    </div>
                    <button
                      type="button"
                      className="kagoz-secondary"
                      disabled={checkingUpdate}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                      onClick={() => {
                        setCheckingUpdate(true);
                        void onCheckUpdate().finally(() =>
                          setCheckingUpdate(false)
                        );
                      }}
                    >
                      <RefreshCw size={14} strokeWidth={1.8} />
                      <span>
                        {checkingUpdate ? 'চেক হচ্ছে...' : 'আপডেট চেক করুন'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
