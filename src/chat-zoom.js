/* Увеличение снимка: колесо мыши, двойной клик, на телефоне два пальца; увеличенный снимок двигается */
export function mountZoom(box, img) {
  const points = new Map();
  let scale = 1;
  let x = 0;
  let y = 0;
  const paint = () => {
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    img.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  };
  const reset = () => { scale = 1; x = y = 0; points.clear(); paint(); };
  // Точка под курсором остаётся на месте
  const zoom = (next, px, py) => {
    next = Math.min(5, Math.max(1, next));
    const r = img.getBoundingClientRect();
    const k = next / scale - 1;
    x -= (px - r.left - r.width / 2) * k;
    y -= (py - r.top - r.height / 2) * k;
    scale = next;
    if (scale === 1) x = y = 0;
    paint();
  };

  box.addEventListener('wheel', (e) => { e.preventDefault(); zoom(scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY); }, { passive: false });
  img.addEventListener('dblclick', (e) => zoom(scale > 1 ? 1 : 2.5, e.clientX, e.clientY));
  img.addEventListener('dragstart', (e) => e.preventDefault());
  img.addEventListener('pointerdown', (e) => { img.setPointerCapture(e.pointerId); points.set(e.pointerId, e); });
  img.addEventListener('pointermove', (e) => {
    const last = points.get(e.pointerId);
    if (!last) return;
    const other = [...points.values()].find((p) => p.pointerId !== e.pointerId);
    points.set(e.pointerId, e);
    if (other) {
      const was = Math.hypot(last.clientX - other.clientX, last.clientY - other.clientY);
      const now = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY);
      if (was) zoom(scale * (now / was), (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2);
    } else if (scale > 1) {
      x += e.clientX - last.clientX;
      y += e.clientY - last.clientY;
      paint();
    }
  });
  for (const type of ['pointerup', 'pointercancel']) img.addEventListener(type, (e) => points.delete(e.pointerId));
  return reset;
}
