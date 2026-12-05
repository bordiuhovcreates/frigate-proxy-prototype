import { openMenu } from './shell.js';

// Общее меню формата. Команду выполняем после закрытия диалога,
// чтобы возврат фокуса меню не сбрасывал выделение в редакторе.
export function mountFormatPicker(button, formats, onSelect, beforeOpen = () => {}) {
  let value = formats[0][0];
  const label = button.querySelector('[data-format-label]');
  const set = (next) => {
    const format = formats.find(([key]) => key === next) || formats[0];
    value = format[0];
    label.textContent = format[1];
    button.setAttribute('aria-label', `Стиль текста: ${format[1]}`);
  };
  button.addEventListener('click', () => {
    if (button.disabled) return;
    beforeOpen();
    openMenu(button, 'Стиль текста', formats.map(([, title]) => title), formats.find(([key]) => key === value)[1], (title) => {
      const next = formats.find(([, text]) => text === title)[0];
      set(next);
      requestAnimationFrame(() => {
        if (button.isConnected && !button.disabled) onSelect(next);
      });
    }, { fit: true });
  });
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    button.click();
  });
  set(value);
  return { set };
}
