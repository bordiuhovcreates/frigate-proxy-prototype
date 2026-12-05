// Отдельные ячейки с общим значением для отправки формы.
export function bindDigitCode(group, input, error) {
  const digits = [...group.querySelectorAll('[data-code-digit]')];
  const values = Array(digits.length).fill('');
  const focus = (at = values.findIndex((value) => !value)) => {
    digits[at < 0 ? digits.length - 1 : Math.min(at, digits.length - 1)].focus({ preventScroll: true });
  };
  const setInvalid = (invalid) => {
    [group, ...digits].forEach((el) => invalid ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
  };
  const sync = () => {
    digits.forEach((digit, i) => {
      digit.value = values[i];
      digit.classList.toggle('is-filled', !!values[i]);
    });
    // Не склеивать код с пропущенной цифрой в середине.
    input.value = values.every(Boolean) ? values.join('') : '';
    setInvalid(false);
    error.textContent = '';
  };
  const insert = (text, at) => {
    const code = text.replace(/\D/g, '');
    if (!code) return sync();
    const start = code.length >= digits.length ? 0 : at;
    if (start === 0 && code.length >= digits.length) values.fill('');
    [...code.slice(0, digits.length - start)].forEach((value, i) => { values[start + i] = value; });
    sync();
    focus(Math.min(start + code.length, digits.length - 1));
  };
  digits.forEach((digit, at) => {
    digit.addEventListener('focus', () => digit.select());
    digit.addEventListener('input', () => {
      if (!digit.value) { values[at] = ''; sync(); }
      else insert(digit.value, at);
    });
    digit.addEventListener('paste', (event) => {
      const text = event.clipboardData?.getData('text') || '';
      if (/\d/.test(text)) { event.preventDefault(); insert(text, at); }
    });
    digit.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        const target = event.key === 'Backspace' && !values[at] ? Math.max(0, at - 1) : at;
        values[target] = '';
        sync();
        focus(target);
      } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        focus(event.key === 'Home' ? 0 : event.key === 'End' ? digits.length - 1 : Math.max(0, at + (event.key === 'ArrowLeft' ? -1 : 1)));
      }
    });
  });
  return {
    focus,
    setInvalid,
    getValue: () => input.value,
    reset: () => { values.fill(''); sync(); },
    hasValue: () => values.some(Boolean),
  };
}
