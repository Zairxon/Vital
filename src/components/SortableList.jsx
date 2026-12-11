import { useEffect, useRef, useState } from 'react';

const HOLD_MS = 350;   // столько держать палец, чтобы «захватить» карточку
const SLOP_PX = 8;     // сдвиг до захвата — значит, пользователь просто листает
const EDGE_PX = 90;    // у края экрана список прокручивается сам

/** Ближайший прокручиваемый предок — его двигаем при перетаскивании к краю. */
function scrollerOf(el) {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return document.scrollingElement;
}

/**
 * Список, порядок которого меняется перетаскиванием: удержать карточку и
 * тянуть вверх или вниз. children получает элемент списка и рисует карточку.
 */
export default function SortableList({ items, onReorder, children, className, handle, nested = false }) {
  const [drag, setDrag] = useState(null); // { id, from, to, dy, height }
  const rootRef = useRef(null);
  const state = useRef(null);             // всё, что меняется чаще, чем рендер
  const suppressClick = useRef(false);

  function stop() {
    const s = state.current;
    if (!s) return;
    clearTimeout(s.timer);
    clearInterval(s.scrollTimer);
    window.removeEventListener('pointermove', s.move);
    window.removeEventListener('pointerup', s.up);
    window.removeEventListener('pointercancel', s.cancel);
    window.removeEventListener('touchmove', s.block);
    state.current = null;
    setDrag(null);
  }

  useEffect(() => stop, []);

  function down(e, index) {
    if (items.length < 2 || e.button > 0) return;
    if (handle && !e.target.closest(handle)) return;
    // Вложенный список (заметки в карточке): внешний не должен схватить карточку.
    if (nested) e.stopPropagation();
    stop();

    const nodes = [...rootRef.current.children];
    const rects = nodes.map((n) => n.getBoundingClientRect());
    const scroller = scrollerOf(rootRef.current);
    const gap = rects[1].top - rects[0].bottom;
    const s = { startX: e.clientX, startY: e.clientY, y: e.clientY, active: false, to: index, startScroll: scroller.scrollTop };

    const update = () => {
      const dy = s.y - s.startY + (scroller.scrollTop - s.startScroll);
      const middle = rects[index].top + rects[index].height / 2 + dy;
      let to = 0;
      rects.forEach((r, i) => {
        if (i !== index && middle > r.top + r.height / 2) to += 1;
      });
      s.to = to;
      setDrag({ id: items[index].id, from: index, to, dy, height: rects[index].height + gap });
    };

    s.timer = setTimeout(() => {
      s.active = true;
      suppressClick.current = true;
      s.scrollTimer = setInterval(() => {
        const step = s.y < EDGE_PX ? -12 : s.y > window.innerHeight - EDGE_PX ? 12 : 0;
        if (step) { scroller.scrollTop += step; update(); }
      }, 30);
      update();
    }, HOLD_MS);

    s.move = (ev) => {
      s.y = ev.clientY;
      if (s.active) update();
      else if (Math.hypot(ev.clientX - s.startX, ev.clientY - s.startY) > SLOP_PX) stop();
    };
    s.up = () => {
      const { active, to } = s;
      stop();
      if (active && to !== index) {
        const ids = items.map((i) => i.id);
        ids.splice(to, 0, ...ids.splice(index, 1));
        onReorder(ids);
      }
    };
    s.cancel = () => stop();
    // Пока карточка в руке, страница не должна прокручиваться пальцем.
    s.block = (ev) => { if (s.active) ev.preventDefault(); };

    window.addEventListener('pointermove', s.move);
    window.addEventListener('pointerup', s.up);
    window.addEventListener('pointercancel', s.cancel);
    window.addEventListener('touchmove', s.block, { passive: false });
    state.current = s;
  }

  function styleOf(item, index) {
    if (!drag) return undefined;
    if (item.id === drag.id) return { transform: `translateY(${drag.dy}px) scale(1.02)` };
    if (index > drag.from && index <= drag.to) return { transform: `translateY(${-drag.height}px)` };
    if (index < drag.from && index >= drag.to) return { transform: `translateY(${drag.height}px)` };
    return undefined;
  }

  return (
    <div ref={rootRef} className={className}>
      {items.map((item, i) => (
        <div
          key={item.id}
          className={`sortable-item ${drag?.id === item.id ? 'is-dragged' : drag ? 'is-moving' : ''}`}
          style={styleOf(item, i)}
          onPointerDownCapture={() => { suppressClick.current = false; }}
          onPointerDown={(e) => down(e, i)}
          // В поле ввода долгое нажатие оставляем системе: там «Вставить» и «Копировать».
          onContextMenu={(e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); }}
          onClickCapture={(e) => {
            // Отпустили после перетаскивания — это не нажатие на документ.
            if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; }
          }}
        >
          {children(item)}
        </div>
      ))}
    </div>
  );
}
