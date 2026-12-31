import { tr } from '../lib/strings.js';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import {
  canUseBiometric, isBiometricEnabled, setBiometricEnabled,
  isScreenshotBlockEnabled, setScreenshotBlockEnabled,
} from '../lib/auth.js';
import { storageStats, formatBytes, shareBlob } from '../lib/files.js';
import { exportEncrypted, importZip, needsPassword, openBackup } from '../lib/backup.js';
import PasswordSheet from '../components/PasswordSheet.jsx';
import { remindersEnabled, setRemindersEnabled, syncReminders } from '../lib/reminders.js';
import { pickZipFile } from '../lib/pick.js';
import { fileWord } from '../lib/format.js';
import { useI18n } from '../lib/i18n.jsx';
import { LANGS } from '../lib/strings.js';
import { APP_VERSION } from '../lib/version.js';
import { useUpdate } from '../lib/useUpdate.js';
import WallpaperSheet from '../components/WallpaperSheet.jsx';
import UpdateBanner from '../components/UpdateBanner.jsx';
import Icon from '../components/Icon.jsx';
import Toggle from '../components/Toggle.jsx';
import ChangePinSheet from '../components/ChangePinSheet.jsx';
import Sheet, { Confirm } from '../components/Sheet.jsx';
import { applyScreenshotBlock } from '../lib/screen.js';

export default function Settings() {
  const navigate = useNavigate();
  const { db, reload } = useDb();
  const { t, lang, setLang } = useI18n();
  const { update, failed, checking, recheck } = useUpdate();
  const [pickingLang, setPickingLang] = useState(false);
  const [pickingWall, setPickingWall] = useState(false);
  const [checkedOnce, setCheckedOnce] = useState(false);

  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricOn, setBiometricOn] = useState(true);
  const [screenshotBlockOn, setScreenshotBlockOn] = useState(true);
  const [stats, setStats] = useState({ count: 0, bytes: 0 });
  const [changingPin, setChangingPin] = useState(false);
  const [pinChanged, setPinChanged] = useState(false);

  const [remindersOn, setRemindersOn] = useState(true);
  const [settingPassword, setSettingPassword] = useState(false);
  const [askingPassword, setAskingPassword] = useState(null); // зашифрованный файл
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState(null);
  const [confirmImport, setConfirmImport] = useState(null); // выбранный файл, ждёт подтверждения

  useEffect(() => {
    canUseBiometric().then(setBiometricSupported);
    isBiometricEnabled().then(setBiometricOn);
    isScreenshotBlockEnabled().then(setScreenshotBlockOn);
    storageStats().then(setStats);
    remindersEnabled().then(setRemindersOn);
  }, []);

  async function toggleReminders(next) {
    setRemindersOn(next);
    await setRemindersEnabled(next);
    await syncReminders(db, lang).catch(() => {});
  }

  async function toggleBiometric(next) {
    setBiometricOn(next);
    await setBiometricEnabled(next);
  }

  async function toggleScreenshotBlock(next) {
    setScreenshotBlockOn(next);
    await setScreenshotBlockEnabled(next);
    await applyScreenshotBlock(next);
  }

  async function doExport(password) {
    setSettingPassword(false);
    setError(null);
    setExporting(true);
    try {
      const copy = await exportEncrypted(password);
      const date = new Date().toISOString().slice(0, 10);
      await shareBlob(copy, `vital-${date}.vital`, 'Vital');
    } catch {
      setError(t('exportFail'));
    } finally {
      setExporting(false);
    }
  }

  async function unlockImport(password) {
    const blob = await openBackup(askingPassword.blob, password);
    if (!blob) return t('passwordWrong');
    setConfirmImport({ name: askingPassword.name, blob });
    setAskingPassword(null);
    return null;
  }

  async function pickForImport() {
    setError(null);
    try {
      const file = await pickZipFile();
      if (!file) return;
      if (await needsPassword(file.blob)) setAskingPassword(file);
      else setConfirmImport(file);
    } catch {
      setError(t('readFail'));
    }
  }

  async function doImport() {
    const file = confirmImport;
    setConfirmImport(null);
    setImporting(true);
    setError(null);
    try {
      await importZip(file.blob);
      await reload();
      storageStats().then(setStats);
    } catch (e) {
      setError(e?.message || t('importFail'));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="screen settings-screen">
      <div className="hero">
        <div className="hero-row">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t('back')}>
            <Icon name="back" />
          </button>
          <div className="hero-heading">
            <div className="hero-title">{t('settings')}</div>
            <div className="hero-sub">Vital {APP_VERSION}</div>
          </div>
          <div className="hero-logo"><Icon name="settings" size={22} /></div>
        </div>
      </div>

      <div className="screen-body">
        <UpdateBanner />
        {error && (
          <div className="banner">
            <span style={{ flex: 1 }}>{error}</span>
            <button onClick={() => setError(null)} aria-label={tr('hide')}><Icon name="close" size={16} /></button>
          </div>
        )}
        {pinChanged && (
          <div className="banner" style={{ background: 'rgba(107,111,60,.2)', borderColor: 'var(--success)' }}>
            <span style={{ flex: 1 }}>{t('pinChanged')}</span>
            <button onClick={() => setPinChanged(false)} aria-label={t('hide')}><Icon name="close" size={16} /></button>
          </div>
        )}

        <div className="section" style={{ '--sec': '#4E2519', '--sec-soft': '#F1E3DD' }}>
          <div className="group-title">{t('protection')}</div>
          <div className="settings-section">
            <button className="settings-row" onClick={() => setChangingPin(true)}>
              <Icon name="lock" size={18} className="row-icon" />
              <span className="settings-row-label">{t('changePin')}</span>
              <Icon name="chevron" size={18} style={{ color: 'var(--text-hint)' }} />
            </button>

            {biometricSupported && (
              <div className="settings-row">
                <Icon name="fingerprint" size={18} className="row-icon" />
                <span className="settings-row-label">{t('fingerprint')}</span>
                <Toggle checked={biometricOn} onChange={toggleBiometric} />
              </div>
            )}

            <div className="settings-row">
              <Icon name="image" size={18} className="row-icon" />
              <span className="settings-row-text">
                <span className="settings-row-label" style={{ display: 'block' }}>{t('noScreenshots')}</span>
                <span className="settings-row-hint">{t('noScreenshotsHint')}</span>
              </span>
              <Toggle checked={screenshotBlockOn} onChange={toggleScreenshotBlock} />
            </div>
          </div>
        </div>

        <div className="section" style={{ '--sec': '#5C1F20', '--sec-soft': '#F2E2DF' }}>
          <div className="group-title">{t('reminders')}</div>
          <div className="settings-section">
            <div className="settings-row">
              <Icon name="star" size={18} className="row-icon" />
              <span className="settings-row-text">
                <span className="settings-row-label" style={{ display: 'block' }}>{t('reminders')}</span>
                <span className="settings-row-hint">{t('remindersHint')}</span>
              </span>
              <Toggle checked={remindersOn} onChange={toggleReminders} />
            </div>
            <button className="settings-row" onClick={() => navigate('/trash')}>
              <Icon name="trash" size={18} className="row-icon" />
              <span className="settings-row-label">{t('trash')}{db.trash?.length ? ` (${db.trash.length})` : ''}</span>
              <Icon name="chevron" size={18} style={{ color: 'var(--text-hint)' }} />
            </button>
          </div>
        </div>

        <div className="section" style={{ '--sec': '#4A3A30', '--sec-soft': '#EDE5DF' }}>
          <div className="group-title">{t('language')}</div>
          <div className="settings-section">
            <button className="settings-row" onClick={() => setPickingLang(true)}>
              <Icon name="settings" size={18} className="row-icon" />
              <span className="settings-row-label">{LANGS.find((l) => l.id === lang)?.label}</span>
              <Icon name="chevron" size={18} style={{ color: 'var(--text-hint)' }} />
            </button>
            <button className="settings-row" onClick={() => setPickingWall(true)}>
              <Icon name="image" size={18} className="row-icon" />
              <span className="settings-row-label">{t('wallpaper')}</span>
              <Icon name="chevron" size={18} style={{ color: 'var(--text-hint)' }} />
            </button>
          </div>
        </div>

        <div className="section" style={{ '--sec': '#6B3A1F', '--sec-soft': '#F2E5DB' }}>
          <div className="group-title">{t('backup')}</div>
          <div className="settings-section">
            <button className="settings-row" onClick={() => setSettingPassword(true)} disabled={exporting}>
              <Icon name="share" size={18} className="row-icon" />
              <span className="settings-row-label">
                {exporting ? t('preparing') : t('exportZip')}
              </span>
            </button>
            <button className="settings-row" onClick={pickForImport} disabled={importing}>
              <Icon name="file" size={18} className="row-icon" />
              <span className="settings-row-label">
                {importing ? t('restoring') : t('importZip')}
              </span>
            </button>
          </div>
        </div>

        <div className="section" style={{ '--sec': '#A8692A', '--sec-soft': '#F3E7D8' }}>
          <div className="group-title">{t('about')}</div>
          <div className="settings-section">
            <div className="settings-row">
              <span className="settings-row-label">{t('version')}</span>
              <span style={{ color: 'var(--text-muted)' }}>{APP_VERSION}</span>
            </div>
            <button className="settings-row" disabled={checking}
              onClick={async () => { await recheck(); setCheckedOnce(true); }}>
              <span className="settings-row-label">{checking ? t('checking') : t('checkUpdate')}</span>
            </button>
            {checkedOnce && !checking && !update && (
              <div className="settings-row"><span className="settings-row-hint">{failed ? t('checkFailed') : t('upToDate')}</span></div>
            )}
          </div>
        </div>

        <div className="settings-footer">
          {t('diskUsed')}: {formatBytes(stats.bytes)} ({stats.count} {t('filesWord') || fileWord(stats.count)})
        </div>
      </div>

      {pickingWall && <WallpaperSheet onClose={() => setPickingWall(false)} />}

      {pickingLang && (
        <Sheet title={t('language')} onClose={() => setPickingLang(false)}>
          {LANGS.map((l) => (
            <button key={l.id} className="source-item"
              onClick={() => { setLang(l.id); setPickingLang(false); }}>
              <span className="source-label" style={{ flex: 1 }}>{l.label}</span>
              {l.id === lang && <Icon name="star" size={16} filled style={{ color: 'var(--accent)' }} />}
            </button>
          ))}
        </Sheet>
      )}

      {changingPin && (
        <ChangePinSheet onClose={(saved) => { setChangingPin(false); if (saved) setPinChanged(true); }} />
      )}

      {settingPassword && <PasswordSheet repeat onSubmit={doExport} onClose={() => setSettingPassword(false)} />}
      {askingPassword && <PasswordSheet onSubmit={unlockImport} onClose={() => setAskingPassword(null)} />}

      {confirmImport && (
        <Confirm
          title={t('replaceTitle')}
          text={t('replaceText').replace('{name}', confirmImport.name)}
          confirmLabel={t('replace')}
          onConfirm={doImport}
          onClose={() => setConfirmImport(null)}
        />
      )}
    </div>
  );
}
