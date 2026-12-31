import { useState } from 'react';
import Sheet from './Sheet.jsx';
import Icon from './Icon.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { pickFromGallery } from '../lib/pick.js';
import { hasWall, resetWall, setWall, setWallDim, wallDim } from '../lib/wallpaper.js';
import { done } from '../lib/fx.js';

export default function WallpaperSheet({ onClose }) {
  const { t } = useI18n();
  const [custom, setCustom] = useState(hasWall);
  const [dim, setDim] = useState(wallDim);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function pick() {
    setError(null);
    try {
      const [picked] = await pickFromGallery();
      if (!picked) return;
      setBusy(true);
      await setWall(picked.blob);
      setCustom(true);
      done(t('wallChanged'));
    } catch (e) {
      if (!/cancel/i.test(String(e?.message))) setError(t('wallFail'));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setError(null);
    try {
      await resetWall();
      setCustom(false);
      done(t('wallRestored'));
    } catch {
      setError(t('wallFail'));
    }
  }

  return (
    <Sheet title={t('wallpaper')} onClose={onClose}>
      <button type="button" className="btn btn-primary btn-block" onClick={pick} disabled={busy}>
        <Icon name="image" size={16} />
        {busy ? t('saving') : t('wallPick')}
      </button>
      {custom && (
        <>
          <p className="wall-cap">{t('wallDim')}</p>
          <div className="form-chips">
            {['1', '2', '3'].map((v) => (
              <button key={v} type="button" className={`form-chip ${dim === v ? 'is-on' : ''}`} style={{ flex: 1 }}
                aria-pressed={dim === v} onClick={() => { setWallDim(v); setDim(v); }}>
                {t(`wallDim${v}`)}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 'var(--space-3)' }} onClick={reset}>
            {t('wallReset')}
          </button>
        </>
      )}
      <p className="wall-cap">{t('wallHint')}</p>
      {error && <div className="banner">{error}</div>}
    </Sheet>
  );
}
