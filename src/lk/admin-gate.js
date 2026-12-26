// Вход в административный режим: второй фактор поверх обычного кабинета.
// Прототип принимает любой правильный по виду код — настоящую проверку (TOTP, повтор кода, резервные коды, сроки) делает сервер.
import { icon } from '../icons.js';
import { adminSecurity } from './admin-security-model.js';
import { mountGateFrame } from './admin-gate-frame.js';

const MODES = {
  app: { name: 'Google Authenticator', label: 'Код', placeholder: '6 цифр', mode: 'numeric', auto: 'one-time-code', max: 6, hint: 'Код из приложения на телефоне' },
  backup: { name: 'Резервный код', label: 'Резервный код', placeholder: 'Введите резервный код', mode: 'text', auto: 'off', max: 32 },
};
const alive = () => adminSecurity.alive();

export function adminGate() {
  let gate = null;
  let frame = null;
  let content = null;
  let enrollmentCleanup = null;
  let enrollmentRender = 0;
  let forceSetup = import.meta.env.DEV && ['1', 'codes'].includes(new URLSearchParams(location.search).get('setup'));
  const rest = () => [...document.body.children].filter((el) => el !== gate && !el.matches('script'));

  function open() {
    if (gate) return;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    gate = document.createElement('div');
    gate.className = 'gate';
    document.body.append(gate);
    frame = mountGateFrame(gate);
    content = frame.content;
    rest().forEach((el) => (el.inert = true));
    document.documentElement.classList.add('is-gated');
    if (forceSetup || !adminSecurity.isConfigured()) return renderEnrollment();
    renderLogin();
  }

  async function renderEnrollment() {
    const request = ++enrollmentRender;
    const current = gate;
    enrollmentCleanup?.(); enrollmentCleanup = null;
    gate.className = 'gate gate--enrollment';
    content.innerHTML = '<section class="gate__card" aria-live="polite"><h1 class="gate__title">Настройка входа в админку</h1><p class="gate__lead">Готовим настройку аутентификатора…</p><a class="gate__back" href="./proxy.html">Вернуться в личный кабинет</a></section>';
    try {
      const { mountEnrollment } = await import('./admin-enrollment.js');
      if (request !== enrollmentRender || gate !== current || !current.isConnected) return;
      enrollmentCleanup = mountEnrollment(content, () => {
        enrollmentCleanup?.(); enrollmentCleanup = null;
        forceSetup = false;
        const url = new URL(location.href); url.searchParams.delete('setup');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
        renderLogin(true);
      });
    } catch {
      if (request !== enrollmentRender || gate !== current || !current.isConnected) return;
      adminSecurity.cancelEnrollment();
      content.innerHTML = '<section class="gate__card"><h1 class="gate__title">Не удалось открыть настройку</h1><p class="gate__lead">Проверьте соединение и попробуйте ещё раз.</p><button class="btn btn--primary" type="button" data-gate-retry>Повторить</button><a class="gate__back" href="./proxy.html">Вернуться в личный кабинет</a></section>';
      // Браузер может запомнить ошибку загрузки ES-модуля до обновления страницы.
      gate.querySelector('[data-gate-retry]').addEventListener('click', () => location.reload(), { once: true });
    }
  }

  function renderLogin(enrolled = false) {
    enrollmentRender++;
    gate.className = 'gate';
    content.innerHTML = `<form class="gate__card" novalidate aria-labelledby="gate-title">
      <span class="gate__logo" aria-hidden="true">${icon('logo')}</span>
      <h1 class="gate__title" id="gate-title">Вход в&nbsp;административный режим</h1>
      <p class="gate__lead">${enrolled ? 'Аутентификатор подключён. Подтвердите вход кодом.' : 'Подтвердите вход кодом'}</p>
      <fieldset class="gate__modes">
        <legend class="sr-only">Способ подтверждения</legend>
        ${Object.entries(MODES).map(([k, m], i) => `<label><input type="radio" name="mode" value="${k}"${i ? '' : ' checked'} /><span>${m.name}</span></label>`).join('')}
      </fieldset>
      <div class="gate__field">
        <label class="sr-only" for="gate-code"></label>
        <div class="gate__digits" role="group" aria-label="Код из шести цифр" data-gate-digits>
          ${Array.from({ length: 6 }, (_, i) => `<input class="gate__digit" type="text" inputmode="numeric" maxlength="1" autocomplete="${i === 0 ? 'one-time-code' : 'off'}" aria-label="Цифра ${i + 1} из 6" data-gate-digit="${i}" />`).join('')}
        </div>
        <input class="input gate__input" id="gate-code" name="code" spellcheck="false" autocapitalize="off" aria-describedby="gate-hint gate-error" />
        <div class="gate__note"><p id="gate-hint"></p><p class="gate__error" id="gate-error" role="alert"></p></div>
      </div>
      <button type="submit" class="btn btn--primary btn--xl btn--block">Войти в админку</button>
      <!-- второстепенное одним рядом: ширины как у вкладок сверху, пояснение раскрывается под рядом -->
      <div class="gate__foot">
        <a class="gate__alt gate__alt--back" href="./proxy.html"><span>В личный кабинет</span></a>
        <button class="gate__alt gate__alt--more" type="button" aria-expanded="false" aria-controls="gate-about"><span>Как работает режим</span></button>
        <div class="gate__about" id="gate-about" hidden>
          <p>Обычный личный кабинет доступен без административного режима. Для управления сайтом требуется Google Authenticator или другое приложение с поддержкой TOTP.</p>
          <p>При потере телефона используйте резервный код. Уже использованный код не принимается повторно — дождитесь следующего кода приложения.</p>
          <p>Режим действует до 24 часов, с повторным подтверждением после 2 часов без запросов к админке. Если потеряны и приложение, и все резервные коды, потребуется отдельная проверка личности владельцем сервера.</p>
        </div>
      </div>
    </form>`;

    const form = gate.querySelector('form');
    const more = form.querySelector('.gate__alt--more');
    const about = form.querySelector('.gate__about');
    more.addEventListener('click', () => {
      about.hidden = !about.hidden;
      more.setAttribute('aria-expanded', String(!about.hidden));
      if (!about.hidden) about.scrollIntoView({ block: 'nearest' });
    });
    const input = form.elements.code;
    const digits = [...form.querySelectorAll('[data-gate-digit]')];
    const digitWrap = form.querySelector('[data-gate-digits]');
    const error = form.querySelector('#gate-error');
    const clear = () => {
      error.textContent = '';
      input.removeAttribute('aria-invalid');
    };
    const setMode = () => {
      const m = MODES[form.elements.mode.value];
      form.querySelector('label[for="gate-code"]').textContent = m.label;
      form.querySelector('#gate-hint').textContent = form.elements.mode.value === 'backup' ? `Осталось резервных кодов: ${adminSecurity.remaining()}` : m.hint;
      Object.assign(input, { value: '', placeholder: m.placeholder, inputMode: m.mode, autocomplete: m.auto, maxLength: m.max });
      input.classList.toggle('is-digits', m.mode === 'numeric');
      digitWrap.hidden = m.mode !== 'numeric';
      input.hidden = m.mode === 'numeric';
      digits.forEach((d) => { d.value = ''; d.removeAttribute('aria-invalid'); });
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
    const syncDigits = (value, focusAt = value.length, start = 0) => {
      const incoming = value.replace(/\D/g, '');
      const base = digits.map((d) => d.value).join('');
      const code = (incoming.length > 1 ? incoming : `${base.slice(0, start)}${incoming}${base.slice(start + incoming.length)}`).slice(0, 6);
      input.value = code;
      digits.forEach((d, i) => {
        d.value = code[i] || '';
        d.classList.toggle('is-filled', !!code[i]);
      });
      clear();
      if (code.length === 6) form.requestSubmit();
      else digits[Math.min(focusAt, 5)]?.focus({ preventScroll: true });
    };
    digits.forEach((digit, i) => {
      digit.addEventListener('focus', () => digit.select());
      digit.addEventListener('input', () => syncDigits(digit.value, i + 1, i));
      digit.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') {
          e.preventDefault();
          const values = digits.map((d) => d.value);
          const at = digit.value ? i : Math.max(0, i - 1);
          values[at] = '';
          syncDigits(values.join(''), at, 0);
          digits[at].focus({ preventScroll: true });
        }
        if (e.key === 'ArrowLeft' && i) { e.preventDefault(); digits[i - 1].focus(); }
        if (e.key === 'ArrowRight' && i < 5) { e.preventDefault(); digits[i + 1].focus(); }
      });
      digit.addEventListener('paste', (e) => {
        const value = e.clipboardData?.getData('text') || '';
        if (/\d/.test(value)) { e.preventDefault(); syncDigits(value, 5, i); }
      });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const app = form.elements.mode.value === 'app';
      const v = input.value.trim();
      const msg = adminSecurity.confirm(form.elements.mode.value, v).error || '';
      if (msg) {
        error.textContent = msg;
        input.setAttribute('aria-invalid', 'true');
        if (app) digits.forEach((d) => d.setAttribute('aria-invalid', 'true'));
        return (form.elements.mode.value === 'app' ? digits[0] : input).focus();
      }
      rest().forEach((el) => (el.inert = false));
      document.documentElement.classList.remove('is-gated');
      frame?.dispose(); frame = null;
      gate.remove();
      gate = null;
      content = null;
      document.querySelector('#lk-main')?.focus({ preventScroll: true });
    });
    digits[0].focus({ preventScroll: true });
  }

  // Действие в админке продлевает 2 часа; срок вышел — снова просим код
  const touch = () => {
    if (gate) return;
    if (!alive()) return open();
    adminSecurity.touch();
  };
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, touch, true));
  addEventListener('hashchange', touch);
  const check = () => !alive() && open();
  setInterval(check, 30e3);
  addEventListener('pagehide', () => {
    enrollmentRender++;
    frame?.closeMenu();
    if (enrollmentCleanup) { enrollmentCleanup(); enrollmentCleanup = null; content?.replaceChildren(); }
  });
  addEventListener('pageshow', (event) => {
    if (event.persisted && gate?.classList.contains('gate--enrollment')) renderEnrollment();
    else check();
  });
  if (forceSetup) open(); else check();
}
