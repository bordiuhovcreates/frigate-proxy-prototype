// Вход в административный режим: второй фактор поверх обычного кабинета.
// Прототип принимает любой правильный по виду код — настоящую проверку (TOTP, повтор кода, резервные коды, сроки) делает сервер.
import { icon } from '../icons.js';

const KEY = 'frigate-admin';
const MAX = 8 * 3600e3;
const IDLE = 60 * 60e3;
const BACKUP_LEFT = 10;
const MODES = {
  app: { name: 'Google Authenticator', label: 'Код', placeholder: '6 цифр', mode: 'numeric', auto: 'one-time-code', max: 6, hint: 'Код из приложения на телефоне' },
  backup: { name: 'Резервный код', label: 'Резервный код', placeholder: 'Введите резервный код', mode: 'text', auto: 'off', max: 32, hint: `Осталось резервных кодов: ${BACKUP_LEFT}` },
};

let memory = null; // без хранилища вход живёт до перезагрузки
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return memory;
  }
};
const write = (v) => {
  memory = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* см. выше */
  }
};
const alive = () => {
  const s = read();
  return !!s && Date.now() - s.since < MAX && Date.now() - s.seen < IDLE;
};

export function adminGate() {
  let gate = null;
  const rest = () => [...document.body.children].filter((el) => el !== gate && !el.matches('script'));

  function open() {
    if (gate) return;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    gate = document.createElement('div');
    gate.className = 'gate';
    gate.innerHTML = `<form class="gate__card" novalidate aria-labelledby="gate-title">
      <span class="gate__logo" aria-hidden="true">${icon('logo')}</span>
      <h1 class="gate__title" id="gate-title">Вход в&nbsp;административный режим</h1>
      <p class="gate__lead">Подтвердите вход кодом</p>
      <fieldset class="gate__modes">
        <legend class="sr-only">Способ подтверждения</legend>
        ${Object.entries(MODES).map(([k, m], i) => `<label><input type="radio" name="mode" value="${k}"${i ? '' : ' checked'} /><span>${m.name}</span></label>`).join('')}
      </fieldset>
      <div class="gate__field">
        <label class="sr-only" for="gate-code"></label>
        <input class="input gate__input" id="gate-code" name="code" spellcheck="false" autocapitalize="off" aria-describedby="gate-hint gate-error" />
        <div class="gate__note"><p id="gate-hint"></p><p class="gate__error" id="gate-error" role="alert"></p></div>
      </div>
      <button type="submit" class="btn btn--primary btn--xl btn--block">Войти в админку</button>
      <!-- подробности свёрнуты: на экране только то, что нужно для входа -->
      <details class="gate__more">
        <summary>Как работает режим</summary>
        <div>
          <p>Обычный личный кабинет доступен без административного режима. Для управления сайтом требуется Google Authenticator или другое приложение с поддержкой TOTP.</p>
          <p>При потере телефона используйте резервный код. Уже использованный код не принимается повторно — дождитесь следующего кода приложения.</p>
          <p>Режим действует до 8 часов, с повторным подтверждением после 60 минут без запросов к админке. Если потеряны и приложение, и все резервные коды, потребуется отдельная проверка личности владельцем сервера.</p>
        </div>
      </details>
      <a class="gate__back" href="./proxy.html">Вернуться в личный кабинет</a>
    </form>`;
    document.body.append(gate);
    rest().forEach((el) => (el.inert = true));
    document.documentElement.classList.add('is-gated');

    const form = gate.querySelector('form');
    const input = form.elements.code;
    const error = form.querySelector('#gate-error');
    const clear = () => {
      error.textContent = '';
      input.removeAttribute('aria-invalid');
    };
    const setMode = () => {
      const m = MODES[form.elements.mode.value];
      form.querySelector('label[for="gate-code"]').textContent = m.label;
      form.querySelector('#gate-hint').textContent = m.hint;
      Object.assign(input, { value: '', placeholder: m.placeholder, inputMode: m.mode, autocomplete: m.auto, maxLength: m.max });
      input.classList.toggle('is-digits', m.mode === 'numeric');
      clear();
    };
    setMode();
    form.addEventListener('change', (e) => {
      if (e.target.name === 'mode') setMode();
    });
    input.addEventListener('input', () => {
      if (form.elements.mode.value === 'app') input.value = input.value.replace(/\D/g, '');
      clear();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const app = form.elements.mode.value === 'app';
      const v = input.value.trim();
      const msg = !v ? 'Введите код.' : app && v.length !== 6 ? 'Код из приложения — 6 цифр.' : !app && v.length < 6 ? 'Код слишком короткий.' : '';
      if (msg) {
        error.textContent = msg;
        input.setAttribute('aria-invalid', 'true');
        return input.focus();
      }
      write({ since: Date.now(), seen: Date.now() });
      rest().forEach((el) => (el.inert = false));
      document.documentElement.classList.remove('is-gated');
      gate.remove();
      gate = null;
      document.querySelector('#lk-main')?.focus({ preventScroll: true });
    });
    input.focus({ preventScroll: true });
  }

  // Действие в админке продлевает 60 минут; срок вышел — снова просим код
  const touch = () => {
    if (gate) return;
    if (!alive()) return open();
    write({ ...read(), seen: Date.now() });
  };
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, touch, true));
  addEventListener('hashchange', touch);
  const check = () => !alive() && open();
  setInterval(check, 30e3);
  addEventListener('pageshow', check);
  check();
}
