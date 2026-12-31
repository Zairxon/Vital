import { useState } from 'react';
import Sheet from './Sheet.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { MIN_PASSWORD } from '../lib/crypto.js';

/**
 * Пароль резервной копии. repeat — новый пароль (вводится дважды).
 * onSubmit возвращает текст ошибки, чтобы окно осталось открытым.
 */
export default function PasswordSheet({ repeat, onSubmit, onClose }) {
  const { t } = useI18n();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (repeat && first.length < MIN_PASSWORD) { setError(t('passwordShort')); return; }
    if (repeat && first !== second) { setError(t('passwordMismatch')); return; }
    setBusy(true);
    const problem = await onSubmit(first);
    if (problem) { setError(problem); setBusy(false); }
  }

  return (
    <Sheet title={repeat ? t('passwordTitle') : t('enterPassword')} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="field">
          <label className="sr-only">{t('password')}</label>
          <input className="input" type="password" autoFocus value={first} placeholder={t('password')} aria-label={t('password')}
            onChange={(e) => { setFirst(e.target.value); setError(null); }} />
        </div>
        {repeat && (
          <div className="field">
            <label className="sr-only">{t('passwordRepeat')}</label>
            <input className="input" type="password" value={second} placeholder={t('passwordRepeat')} aria-label={t('passwordRepeat')}
              onChange={(e) => { setSecond(e.target.value); setError(null); }} />
          </div>
        )}
        {repeat && <p className="settings-row-hint">{t('passwordWarn')}</p>}
        {error && <p style={{ color: 'var(--danger)', fontSize: 'var(--text-sm)' }}>{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !first}>{t('ok')}</button>
        </div>
      </form>
    </Sheet>
  );
}
