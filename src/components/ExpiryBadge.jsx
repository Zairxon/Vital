import { expiryStatus, expiryLabel } from '../lib/expiry.js';

/**
 * Подпись срока действия — видна всегда, если срок задан.
 * Просроченный — красным, скоро истекает — жёлтым, далёкий — зелёным.
 */
export default function ExpiryBadge({ expiryDate, style }) {
  const status = expiryStatus(expiryDate);
  if (!status) return null;

  return (
    <span className={`expiry-badge is-${status}`} style={style}>
      {expiryLabel(expiryDate)}
    </span>
  );
}
