import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  CloudOff,
  Database,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  PenTool,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { APP_VERSION, CURRENT_RELEASE_TAG } from '../appUpdate';
import { getStrings } from '../i18n';
import { COLLECTION_TAGS, NOTE_COLORS } from '../storage';
import {
  AppLanguage,
  KagozSettings,
  SettingsTab,
  SortMode,
  ThemeMode,
} from '../types';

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
  cloudUser: User | null;
  cloudConnecting: boolean;
  cloudSyncing: boolean;
  cloudLastSyncedAt: number | null;
  onConnectCloud: () => Promise<void>;
  onSyncCloudNow: () => Promise<void>;
  onDisconnectCloud: () => Promise<void>;
  onClose: () => void;
}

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
  cloudUser,
  cloudConnecting,
  cloudSyncing,
  cloudLastSyncedAt,
  onConnectCloud,
  onSyncCloudNow,
  onDisconnectCloud,
  onClose,
}: SettingsPageProps) {
  const t = getStrings(settings.language);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const [securityMode, setSecurityMode] = useState<'change' | 'disable'>('change');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinError, setPinError] = useState('');
  const [submittingPin, setSubmittingPin] = useState(false);

  const tabs: {
    id: SettingsTab;
    label: string;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  }[] = [
    { id: 'appearance', label: t.tabAppearance, Icon: Palette },
    { id: 'writing', label: t.tabWriting, Icon: PenTool },
    { id: 'security', label: t.tabSecurity, Icon: Shield },
    { id: 'backup', label: t.tabBackup, Icon: Database },
  ];

  const resetPinFields = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
  };

  useEffect(() => {
    if (!open) {
      resetPinFields();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sanitizePin = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSetupPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4 || newPin.length > 6) {
      setPinError(t.pinErrLength);
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(t.pinErrMatch);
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
      setPinError(t.pinErrCurrent);
      return;
    }
    if (newPin.length < 4 || newPin.length > 6) {
      setPinError(t.pinErrNewLength);
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(t.pinErrNewMatch);
      return;
    }
    setSubmittingPin(true);
    const ok = await onChangePin(currentPin, newPin);
    setSubmittingPin(false);
    if (!ok) {
      setPinError(t.pinErrWrong);
      return;
    }
    resetPinFields();
  };

  const handleDisableLockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPin.length < 4) {
      setPinError(t.pinErrDisable);
      return;
    }
    setSubmittingPin(true);
    const ok = await onDisableLock(currentPin);
    setSubmittingPin(false);
    if (!ok) {
      setPinError(t.pinErrWrong);
      return;
    }
    resetPinFields();
  };

  return (
    <div
      className="kagoz-settings-page no-print"
      role="region"
      aria-label={t.settingsTitle}
    >
      <header className="kagoz-settings-topbar">
        <div className="kagoz-settings-topbar-inner">
          <button
            type="button"
            className="kagoz-backbtn"
            onClick={onClose}
            aria-label={t.goBack}
          >
            <ArrowLeft size={16} strokeWidth={2} />
            <span>{t.goBack}</span>
          </button>

          <div className="kagoz-settings-titleblock">
            <h2>{t.settingsTitle}</h2>
            <small>{t.settingsSubtitle}</small>
          </div>
        </div>
      </header>

      <div className="kagoz-settings-tabsbar">
        <div className="kagoz-tabs" role="tablist" aria-label={t.settingsTitle}>
          {tabs.map(({ id, label, Icon }) => (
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
                <h3>{t.appearanceHeading}</h3>

                <div className="kagoz-settingrow">
                  <div>
                    {t.languageLabel}
                    <small>{t.languageDesc}</small>
                  </div>
                  <select
                    aria-label={t.languageLabel}
                    value={settings.language}
                    onChange={(e) =>
                      onUpdateSetting('language', e.target.value as AppLanguage)
                    }
                  >
                    <option value="bn">বাংলা</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div className="kagoz-settingrow">
                  <div>
                    {t.themeLabel}
                    <small>{t.themeDesc}</small>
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
                    {t.editorFontSize}
                    <small>{t.editorFontDesc}</small>
                  </div>
                  <select
                    value={settings.fontSize}
                    onChange={(e) =>
                      onUpdateSetting('fontSize', e.target.value)
                    }
                  >
                    {t.fontSizes.map(([sz, label]) => (
                      <option key={sz} value={sz}>
                        {label} ({sz}px)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="kagoz-settingrow">
                  <div>{t.compactList}</div>
                  <input
                    type="checkbox"
                    checked={settings.compact}
                    onChange={(e) =>
                      onUpdateSetting('compact', e.target.checked)
                    }
                  />
                </div>

                <div className="kagoz-settingrow">
                  <div>{t.showWordCount}</div>
                  <input
                    type="checkbox"
                    checked={settings.wordCount}
                    onChange={(e) =>
                      onUpdateSetting('wordCount', e.target.checked)
                    }
                  />
                </div>

                <div className="kagoz-settingrow">
                  <div>{t.defaultNoteColor}</div>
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
                  <h3>{t.writingHeading}</h3>
                  <div className="kagoz-settingrow">
                    <div>{t.defaultCollection}</div>
                    <select
                      value={settings.defaultTag}
                      onChange={(e) =>
                        onUpdateSetting(
                          'defaultTag',
                          e.target.value as KagozSettings['defaultTag']
                        )
                      }
                    >
                      {COLLECTION_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="kagoz-settingrow">
                    <div>
                      {t.defaultTitleLabel}
                      <small>{t.defaultTitleHint}</small>
                    </div>
                    <input
                      type="text"
                      placeholder={t.defaultTitlePlaceholder}
                      value={settings.defaultTitle}
                      onChange={(e) =>
                        onUpdateSetting('defaultTitle', e.target.value)
                      }
                    />
                  </div>

                  <div className="kagoz-settingrow">
                    <div>{t.sortLabel}</div>
                    <select
                      value={settings.sort}
                      onChange={(e) =>
                        onUpdateSetting('sort', e.target.value as SortMode)
                      }
                    >
                      <option value="recent">{t.sortRecent}</option>
                      <option value="oldest">{t.sortOldest}</option>
                      <option value="az">{t.sortAz}</option>
                    </select>
                  </div>

                  <div className="kagoz-settingrow">
                    <div>{t.lineSpacing}</div>
                    <select
                      value={settings.lineHeight}
                      onChange={(e) =>
                        onUpdateSetting('lineHeight', e.target.value)
                      }
                    >
                      <option value="1.6">{t.spacingTight}</option>
                      <option value="1.9">{t.spacingNormal}</option>
                      <option value="2.2">{t.spacingWide}</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>{t.workflowHeading}</h3>
                  <div className="kagoz-settingrow">
                    <div>{t.showPreview}</div>
                    <input
                      type="checkbox"
                      checked={settings.preview}
                      onChange={(e) =>
                        onUpdateSetting('preview', e.target.checked)
                      }
                    />
                  </div>
                  <div className="kagoz-settingrow">
                    <div>{t.showDates}</div>
                    <input
                      type="checkbox"
                      checked={settings.timestamps}
                      onChange={(e) =>
                        onUpdateSetting('timestamps', e.target.checked)
                      }
                    />
                  </div>
                  <div className="kagoz-settingrow">
                    <div>{t.autosaveNotes}</div>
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
            <div className="kagoz-settings-card">
              <div className="kagoz-settinggroup">
                <h3>{t.securityHeading}</h3>

                <div className="kagoz-security-card">
                  <div className="kagoz-security-head">
                    <div>
                      <strong style={{ fontSize: 13 }}>{t.pinLockTitle}</strong>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--muted)',
                          marginTop: 2,
                        }}
                      >
                        {lockEnabled ? t.pinLockOnDesc : t.pinLockOffDesc}
                      </div>
                    </div>
                    <span
                      className={`kagoz-security-badge ${lockEnabled ? 'on' : ''}`}
                    >
                      {lockEnabled ? (
                        <>
                          <Lock size={12} strokeWidth={2} />
                          <span>{t.lockOnBadge}</span>
                        </>
                      ) : (
                        <>
                          <Unlock size={12} strokeWidth={2} />
                          <span>{t.lockOffBadge}</span>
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
                        <label htmlFor="kagoz-setup-pin">{t.newPinLabel}</label>
                        <div className="kagoz-pin-wrap">
                          <input
                            id="kagoz-setup-pin"
                            type={showPins ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            placeholder={t.pinPlaceholderExample}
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
                            aria-label={showPins ? 'Hide PIN' : 'Show PIN'}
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
                          {t.confirmPinLabel}
                        </label>
                        <div className="kagoz-pin-wrap">
                          <input
                            id="kagoz-setup-confirm"
                            type={showPins ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={6}
                            placeholder={t.pinConfirmPlaceholder}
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
                        <span>{t.enableLockBtn}</span>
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
                          <span>{t.lockNowBtn}</span>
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
                          {t.changePinBtn}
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
                          {t.disableLockBtn}
                        </button>
                      </div>

                      {securityMode === 'change' ? (
                        <form
                          className="kagoz-pin-grid"
                          onSubmit={handleChangePinSubmit}
                        >
                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-curr-pin">
                              {t.currentPinLabel}
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-curr-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder={t.currentPinPlaceholder}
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
                                aria-label={showPins ? 'Hide PIN' : 'Show PIN'}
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
                              {t.newPinLabel}
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-new-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder={t.newPinPlaceholder}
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
                              {t.confirmPinLabel}
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-new-confirm"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder={t.pinConfirmPlaceholder}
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
                            <span>{t.saveNewPinBtn}</span>
                          </button>
                        </form>
                      ) : (
                        <form
                          className="kagoz-pin-grid"
                          onSubmit={handleDisableLockSubmit}
                        >
                          <div className="kagoz-pin-field">
                            <label htmlFor="kagoz-disable-pin">
                              {t.disablePinPrompt}
                            </label>
                            <div className="kagoz-pin-wrap">
                              <input
                                id="kagoz-disable-pin"
                                type={showPins ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={6}
                                placeholder={t.currentPinPlaceholder}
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
                                aria-label={showPins ? 'Hide PIN' : 'Show PIN'}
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
                            <span>{t.disableLockSubmitBtn}</span>
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </div>

                <div className="kagoz-settingrow" style={{ marginTop: 12 }}>
                  <div>
                    {t.wherePinSaved}
                    <small>{t.wherePinSavedDesc}</small>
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
          )}

          {activeTab === 'backup' && (
            <>
              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>{t.cloudBackupHeading}</h3>
                  <div className="kagoz-cloudcard">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: 'var(--ink)',
                          }}
                        >
                          {cloudUser ? (
                            <Cloud size={15} strokeWidth={2} />
                          ) : (
                            <CloudOff size={15} strokeWidth={1.8} />
                          )}
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {cloudUser
                              ? cloudUser.email ||
                                cloudUser.displayName ||
                                'Google Account'
                              : t.cloudBackupHeading}
                          </span>
                        </div>
                        <small
                          style={{
                            display: 'block',
                            marginTop: 4,
                            fontSize: 12,
                            color: 'var(--muted)',
                            lineHeight: 1.5,
                          }}
                        >
                          {cloudUser
                            ? t.cloudBackupOnDesc
                            : t.cloudBackupOffDesc}
                        </small>
                        {cloudUser && cloudLastSyncedAt && (
                          <small
                            style={{
                              display: 'block',
                              marginTop: 4,
                              fontSize: 11,
                              color: 'var(--accent)',
                              fontWeight: 600,
                            }}
                          >
                            {t.cloudLastSynced(
                              new Date(cloudLastSyncedAt).toLocaleTimeString()
                            )}
                          </small>
                        )}
                      </div>
                      {cloudUser && (
                        <span className="kagoz-lockbadge on">
                          {t.cloudConnectedBadge}
                        </span>
                      )}
                    </div>

                    <div className="kagoz-setting-actions">
                      {cloudUser ? (
                        <>
                          <button
                            type="button"
                            className="kagoz-secondary"
                            disabled={cloudSyncing}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                            onClick={() => void onSyncCloudNow()}
                          >
                            <RefreshCw size={14} strokeWidth={1.8} />
                            <span>
                              {cloudSyncing ? t.cloudSyncing : t.cloudSyncNow}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="kagoz-secondary"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                            onClick={() => void onDisconnectCloud()}
                          >
                            <LogOut size={14} strokeWidth={1.8} />
                            <span>{t.cloudDisconnect}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="kagoz-primary"
                          disabled={cloudConnecting}
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={() => void onConnectCloud()}
                        >
                          <Cloud size={15} strokeWidth={2} />
                          <span>
                            {cloudConnecting
                              ? t.cloudConnecting
                              : t.cloudConnectBtn}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="kagoz-settingrow">
                    <div>
                      {t.deviceAutoBackupLabel}
                      <small>{t.deviceAutoBackupDesc}</small>
                    </div>
                    <span className="kagoz-lockbadge on">
                      {t.cloudConnectedBadge}
                    </span>
                  </div>
                </div>
              </div>

              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>{t.backupHeading}</h3>
                  <div className="kagoz-settingrow">
                    <div>
                      {t.whereDataLives}
                      <small>{t.whereDataLivesDesc}</small>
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
                      <span>{t.exportJson}</span>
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
                      <span>{t.restoreBackup}</span>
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
                      <span>{t.exportTxt}</span>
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
                      <span>{t.exportPdf}</span>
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
                      <span>{t.emptyTrash}</span>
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
                      <span>{t.resetAllData}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="kagoz-settings-card">
                <div className="kagoz-settinggroup">
                  <h3>{t.aboutHeading}</h3>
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
                        {checkingUpdate ? t.checkingUpdate : t.checkUpdate}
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
