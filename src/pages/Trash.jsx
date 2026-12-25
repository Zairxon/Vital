import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { trashDaysLeft } from '../lib/model.js';
import Icon from '../components/Icon.jsx';
import { Confirm } from '../components/Sheet.jsx';

export default function Trash() {
  const navigate = useNavigate();
  const { db, actions } = useDb();
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(null); // id документа или 'all'
  const items = [...(db.trash || [])].sort((a, b) => b.deletedAt - a.deletedAt);

  return (
    <div className="screen">
      <div className="hero">
        <div className="hero-row">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t('back')}>
            <Icon name="back" />
          </button>
          <div className="hero-heading">
            <div className="hero-title">{t('trash')}</div>
            <div className="hero-sub">{t('trashHint')}</div>
          </div>
          <div className="hero-logo"><Icon name="trash" size={22} /></div>
        </div>
      </div>

      <div className="screen-body">
        {!items.length && <div className="empty"><div className="empty-text">{t('trashEmpty')}</div></div>}
        {items.map((doc) => (
          <div key={doc.id} className="settings-section trash-item">
            <div className="settings-row">
              <span className="settings-row-text">
                <span className="settings-row-label" style={{ display: 'block' }}>{doc.title}</span>
                <span className="settings-row-hint">
                  {[doc.personName, t('daysLeft').replace('{n}', trashDaysLeft(doc))].filter(Boolean).join(' · ')}
                </span>
              </span>
            </div>
            <div className="trash-actions">
              <button className="btn btn-primary btn-sm" onClick={() => actions.restoreDocument(doc.id)}>{t('restore')}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(doc.id)}>{t('deleteForever')}</button>
            </div>
          </div>
        ))}
        {items.length > 1 && (
          <button className="btn btn-ghost" onClick={() => setConfirming('all')}>{t('emptyTrashBtn')}</button>
        )}
      </div>

      {confirming && (
        <Confirm
          title={confirming === 'all' ? t('emptyTrashBtn') : t('deleteForever')}
          text={t('forever')}
          onConfirm={() => (confirming === 'all' ? actions.emptyTrash() : actions.purgeDocument(confirming))}
          onClose={() => setConfirming(null)}
        />
      )}
    </div>
  );
}
