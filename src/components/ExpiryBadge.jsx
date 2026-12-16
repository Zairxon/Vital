import { expiryStatus, expiryLabel } from '../lib/expiry.js';

/**
 * Подпись срока действия — видна всегда, если срок задан.
 * Просроченный — красным, скоро истекает — жёлтым, далёкий — обычным серым.
 */
export default function ExpiryBadge({ expiryDate, style }) {
  const status = expiryStatus(expiryDate);
  if (!status) return null;

  const color =
    status === 'expired' ? 'var(--danger)' : status === 'soon' ? 'var(--warning)' : 'var(--text-muted, var(--muted, inherit))';
  return (
    <span className="expiry-badge" style={{ color, ...style }}>
      {expiryLabel(expiryDate)}
    </span>
  );
}
