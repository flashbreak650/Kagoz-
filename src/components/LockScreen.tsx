import React, { useState } from 'react';
import { Delete, Eye, EyeOff, Lock, Unlock } from 'lucide-react';

import { getStrings } from '../i18n';
import { AppLanguage } from '../types';

interface LockScreenProps {
  language: AppLanguage;
  onUnlock: (pin: string) => Promise<boolean>;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function LockScreen({ language, onUnlock }: LockScreenProps) {
  const t = getStrings(language);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleVerify = async (candidate: string) => {
    if (!candidate.trim() || checking) return;
    setChecking(true);
    const ok = await onUnlock(candidate);
    setChecking(false);
    if (!ok) {
      setError(t.wrongPin);
      setPin('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError(t.minPinError);
      return;
    }
    void handleVerify(pin);
  };

  const appendDigit = (digit: string) => {
    if (pin.length >= 6) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  const removeLast = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <div className="kagoz-lockscreen" aria-label={t.lockHeadline}>
      <form className="kagoz-lockcard" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="kagoz-orb" style={{ margin: 0, width: 62, height: 62 }}>
            <img
              src="/assets/aistudio/IMG-20261209-WA0027_634514bc.jpg"
              alt="KAGOZ"
            />
          </div>
        </div>

        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--accent)',
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '1px',
              marginBottom: 6,
            }}
          >
            <Lock size={13} strokeWidth={2} />
            <span>{t.lockBadge}</span>
          </div>
          <h1>{t.lockHeadline}</h1>
          <p>{t.lockSubtitle}</p>
        </div>

        <div className="kagoz-pin-wrap">
          <input
            type={showPin ? 'text' : 'password'}
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pin}
            autoFocus
            placeholder={t.pinInputPlaceholder}
            aria-label={t.pinInputPlaceholder}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
              setPin(cleaned);
              if (error) setError('');
            }}
          />
          <button
            type="button"
            className="kagoz-icon"
            onClick={() => setShowPin((v) => !v)}
            aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
            style={{ width: 32, height: 32, minWidth: 32 }}
          >
            {showPin ? (
              <EyeOff size={16} strokeWidth={1.8} />
            ) : (
              <Eye size={16} strokeWidth={1.8} />
            )}
          </button>
        </div>

        {error && <p className="kagoz-form-error">{error}</p>}

        <div className="kagoz-keypad" aria-label="PIN Keypad">
          {DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              className="kagoz-keybtn"
              onClick={() => appendDigit(digit)}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            className="kagoz-keybtn"
            style={{ fontSize: 12, color: 'var(--muted)' }}
            onClick={() => {
              setPin('');
              setError('');
            }}
          >
            {t.keypadClear}
          </button>
          <button
            type="button"
            className="kagoz-keybtn"
            onClick={() => appendDigit('0')}
          >
            0
          </button>
          <button
            type="button"
            className="kagoz-keybtn"
            onClick={removeLast}
            aria-label={t.keypadClear}
          >
            <Delete size={17} strokeWidth={1.8} />
          </button>
        </div>

        <button
          type="submit"
          className="kagoz-primary"
          disabled={checking}
          style={{ justifyContent: 'center', width: '100%' }}
        >
          <Unlock size={16} strokeWidth={2} />
          <span>{checking ? t.unlockChecking : t.unlockBtn}</span>
        </button>
      </form>
    </div>
  );
}
