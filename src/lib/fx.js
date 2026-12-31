// Живые переходы, как в «Митти юрак»: окно раскрывается из места нажатия и уходит
// туда же, после сохранения кольцо рисует галочку.
const still = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22,1,.36,1)';

/** Кольцо замыкается и само рисует галочку. */
export function done(text) {
  document.querySelector('.fx-done')?.remove();
  const el = document.createElement('div');
  el.className = 'fx-done';
  el.setAttribute('role', 'status');
  el.innerHTML = '<div><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" pathLength="1"/><path d="M19 33l9 9 17-19" pathLength="1"/></svg><b></b></div>';
  el.querySelector('b').textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

let point = null;
const isWindow = (n) => n.nodeType === 1 && n.matches('.overlay') && !n.classList.contains('fx-ghost');

function offset(el, from) {
  if (!from) return 'translateY(24px) scale(.96)';
  const r = el.getBoundingClientRect();
  return `translate(${Math.round(from.x - r.left - r.width / 2)}px, ${Math.round(from.y - r.top - r.height / 2)}px) scale(.15)`;
}

const origins = new WeakMap();

function unfold(win) {
  const card = win.querySelector('.sheet');
  if (!card?.animate || still()) return;
  const from = point && Date.now() - point.t < 2500 ? point : null;
  origins.set(win, from);
  card.style.animation = 'none';
  card.animate([{ transform: offset(card, from), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: EASE });
}

function fold(win) {
  if (still() || !win.animate) return;
  const ghost = win.cloneNode(true);
  ghost.classList.add('fx-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  document.body.appendChild(ghost);
  const card = ghost.querySelector('.sheet');
  if (card) {
    card.style.animation = 'none';
    card.animate([{ transform: 'none', opacity: 1 }, { transform: offset(card, origins.get(win)), opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
  }
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
  setTimeout(() => ghost.remove(), 230);
}

export function initFx() {
  if (typeof MutationObserver !== 'function') return;
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.overlay')) point = { x: e.clientX, y: e.clientY, t: Date.now() };
  }, true);
  new MutationObserver((list) => {
    const added = [];
    const removed = [];
    list.forEach((m) => {
      m.addedNodes.forEach((n) => { if (isWindow(n)) added.push(n); });
      m.removedNodes.forEach((n) => { if (isWindow(n)) removed.push(n); });
    });
    // Одно окно сменилось другим — это не открытие и не закрытие.
    if (added.length && !removed.length) added.forEach(unfold);
    else if (removed.length && !added.length) removed.forEach(fold);
    else added.forEach((w, i) => { if (removed[i]) origins.set(w, origins.get(removed[i])); });
  }).observe(document.body, { childList: true, subtree: true });
}
