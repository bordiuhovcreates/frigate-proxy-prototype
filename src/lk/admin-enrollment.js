import qrcode from 'qrcode-generator';
import { icon } from '../icons.js';
import { bindDigitCode } from '../digit-code.js';
import { adminSecurity } from './admin-security-model.js';
import './admin-enrollment.css';

export function enrollmentUri(secret) {
  return `otpauth://totp/${encodeURIComponent('Frigate Proxy:Admin')}?secret=${secret}&issuer=Frigate%20Proxy&algorithm=SHA1&digits=6&period=30`;
}

const digitsMarkup = () => `<div class="gate__digits ae__digits" role="group" aria-label="Код из шести цифр" aria-describedby="ae-code-hint ae-error" data-ae-digits>${Array.from({ length: 6 }, (_, i) => `<input class="gate__digit" type="text" inputmode="numeric" maxlength="6" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="Цифра ${i + 1} из 6" aria-describedby="ae-code-hint ae-error" data-code-digit />`).join('')}</div><input type="hidden" name="code" data-ae-code />`;
const brand = () => `<a class="ae__brand" href="./proxy.html" data-ae-cancel>${icon('logo')}<span>Frigate Proxy</span></a>`;

export function mountEnrollment(root, onComplete) {
  const events = new AbortController();
  const listen = { signal: events.signal };
  let secret = adminSecurity.beginEnrollment();
  let uri = enrollmentUri(secret);
  const qr = qrcode(0, 'M');
  qr.addData(uri, 'Byte'); qr.make();
  let qrSvg = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true }).replace('<svg ', '<svg role="img" aria-label="QR-код для добавления Frigate Proxy в аутентификатор" ');
  let codes = [], control, stage = 'setup';
  let method = matchMedia('(max-width: 767px)').matches ? 'manual' : 'qr';

  function header(title, text, mobileText = text) {
    return `<header class="ae__head"><div class="ae__top">${brand()}</div><h1 id="ae-title" tabindex="-1">${title}</h1><p><span class="ae__desktop-copy">${text}</span><span class="ae__mobile-copy">${mobileText}</span></p></header>`;
  }
  function renderSetup() {
    root.innerHTML = `<section class="ae" aria-labelledby="ae-title">
      ${header('Подключите аутентификатор', 'Настройте приложение один раз, чтобы подтверждать вход в админку.', 'Google Authenticator или другое приложение с TOTP.')}
      <div class="ae__setup">
        <section class="ae__guide" aria-labelledby="ae-add-title">
          <div class="ae__section-head"><span class="ae__number" aria-hidden="true">1</span><h2 id="ae-add-title">Добавьте аккаунт в приложение</h2></div>
          <div class="ae__tabs" role="tablist" aria-label="Способ добавления аккаунта">${[['qr', 'QR-код'], ['manual', 'Вручную']].map(([id, text]) => `<button class="btn ${method === id ? 'btn--primary' : 'lk-btn2'}" type="button" role="tab" id="ae-tab-${id}" aria-controls="ae-panel-${id}" aria-selected="${method === id}" tabindex="${method === id ? 0 : -1}" data-ae-method="${id}">${text}</button>`).join('')}</div>
          <div class="ae__method" id="ae-panel-qr" role="tabpanel" aria-labelledby="ae-tab-qr"${method === 'qr' ? '' : ' hidden'}>
            <div class="ae__qr">${qrSvg}</div>
            <div class="ae__instructions"><p>Откройте Google Authenticator или другое приложение с поддержкой TOTP.</p><p><span class="ae__desktop-copy">Нажмите «+» → «Сканировать QR-код» и наведите камеру на код.</span><span class="ae__mobile-copy">В приложении нажмите «+» и отсканируйте код.</span></p><button class="ae__text-link" type="button" data-ae-switch="manual">Ввести ключ вручную</button></div>
          </div>
          <div class="ae__method ae__manual" id="ae-panel-manual" role="tabpanel" aria-labelledby="ae-tab-manual"${method === 'manual' ? '' : ' hidden'}>
            <div class="ae__manual-info"><p>В приложении выберите ввод ключа вручную.</p><dl class="ae__key-facts"><div><dt>Аккаунт</dt><dd>Frigate Proxy · Admin</dd></div><div><dt>Тип ключа</dt><dd>По времени (TOTP)</dd></div></dl></div>
            <div class="ae__key"><span>Ключ настройки</span><code tabindex="0" aria-label="Ключ для ручного добавления" data-ae-secret></code><button class="btn lk-btn2 btn--block" type="button" data-ae-copy-key aria-live="polite">${icon('copy')}Скопировать ключ</button></div>
            <p class="ae__mobile-open"><a class="lk-link" href="${uri}">Открыть в приложении на телефоне</a></p>
            <p class="ae__feedback" data-ae-feedback role="status" aria-live="polite"></p>
          </div>
        </section>
        <form class="ae__verify" data-ae-form novalidate>
          <div class="ae__section-head"><span class="ae__number" aria-hidden="true">2</span><h2>Введите код из приложения</h2></div>
          <p class="ae__description" id="ae-code-hint">После добавления аккаунта в приложении появится код из 6 цифр.</p>
          <div class="ae__code-field">${digitsMarkup()}<div class="ae__code-note"><p class="ae__hint"><span class="ae__desktop-copy">Далее — сохранение резервных кодов и вход в админку.</span><span class="ae__mobile-copy">Далее — резервные коды.</span></p><p class="ae__error" id="ae-error" role="alert"></p></div></div>
          <div class="ae__actions"><a class="ae__text-link" href="./proxy.html" data-ae-cancel>Вернуться в личный кабинет</a><button class="btn btn--primary" type="submit">Подтвердить и продолжить</button></div>
        </form>
      </div>
    </section>`;
    const key = root.querySelector('[data-ae-secret]');
    for (const half of [secret.slice(0, 16), secret.slice(16)]) {
      const line = document.createElement('span'); line.textContent = half.match(/.{4}/g).join(' '); key.append(line);
    }
    control = bindDigitCode(root.querySelector('[data-ae-digits]'), root.querySelector('[data-ae-code]'), root.querySelector('#ae-error'));
    root.querySelector('#ae-title').focus({ preventScroll: true });
  }
  function selectMethod(next, focus = false) {
    method = next;
    root.querySelectorAll('[data-ae-method]').forEach((button) => {
      const on = button.dataset.aeMethod === method;
      button.setAttribute('aria-selected', String(on)); button.tabIndex = on ? 0 : -1;
      button.classList.toggle('btn--primary', on); button.classList.toggle('lk-btn2', !on);
      root.querySelector(`#ae-panel-${button.dataset.aeMethod}`).hidden = !on;
      if (on && focus) button.focus({ preventScroll: true });
    });
  }
  function renderCodes() {
    stage = 'codes'; control = null; secret = ''; uri = ''; qrSvg = '';
    root.innerHTML = `<section class="ae ae--codes" aria-labelledby="ae-title">
      ${header('Сохраните резервные коды', 'Они помогут войти, если вы потеряете доступ к приложению. Каждый код работает один раз.', 'Для входа без приложения. Каждый код — одноразовый.')}
      <form class="ae__codes-form" data-ae-codes-form novalidate>
        <ul class="ae__codes" aria-label="Десять резервных кодов">${codes.map((code) => `<li><code>${code}</code></li>`).join('')}</ul>
        <div class="ae__tools"><button class="btn lk-btn2" type="button" data-ae-copy-codes aria-label="Скопировать все резервные коды">${icon('copy')}Копировать</button><button class="btn lk-btn2" type="button" data-ae-download aria-label="Скачать резервные коды">${icon('download')}Скачать</button></div>
        <p class="ae__feedback" data-ae-feedback role="status" aria-live="polite"></p>
        <label class="ae__saved pf-consent"><input type="checkbox" data-ae-saved aria-describedby="ae-save-hint" /><span class="pf-consent__box" aria-hidden="true">${icon('check')}</span><span>Я сохранил резервные коды</span></label>
        <p class="ae__hint" id="ae-save-hint"><span class="ae__desktop-copy">После перехода ко входу этот набор больше не будет показан.</span><span class="ae__mobile-copy">Сохраните коды: потом этот набор будет скрыт.</span></p>
        <p class="ae__error" id="ae-error" role="alert"></p>
        <button class="btn btn--primary btn--block" type="submit" data-ae-continue disabled>Перейти ко входу</button>
        <a class="ae__text-link ae__cancel" href="./proxy.html" data-ae-cancel>Отменить настройку</a>
      </form>
    </section>`;
    root.scrollTop = 0;
    root.querySelector('#ae-title').focus({ preventScroll: true });
  }
  function feedback(text, error = false) {
    if (events.signal.aborted) return;
    const target = root.querySelector('[data-ae-feedback]');
    if (target) { target.textContent = text; target.classList.toggle('is-error', error); }
  }
  async function copy(kind) {
    const expected = stage, value = kind === 'key' ? secret : codes.join('\n');
    try {
      await navigator.clipboard.writeText(value);
      if (stage === expected && !events.signal.aborted) {
        if (kind === 'key') root.querySelector('[data-ae-copy-key]').innerHTML = `${icon('checkCircle')}Ключ скопирован`;
        feedback(kind === 'key' ? 'Ключ скопирован.' : 'Резервные коды скопированы.');
      }
    } catch {
      if (stage !== expected || events.signal.aborted) return;
      if (kind === 'key') root.querySelector('[data-ae-copy-key]').innerHTML = `${icon('copy')}Скопировать ключ`;
      feedback('Не удалось скопировать. Выделите текст и скопируйте вручную.', true);
      if (kind === 'key') {
        const target = root.querySelector('[data-ae-secret]');
        if (target) { const range = document.createRange(); range.selectNodeContents(target); const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range); target.focus({ preventScroll: true }); }
      }
    }
  }
  root.addEventListener('click', (event) => {
    const get = (selector) => event.target.closest(selector);
    if (get('[data-ae-cancel]')) { cleanup(); return; }
    const tab = get('[data-ae-method]'), switcher = get('[data-ae-switch]');
    if (tab || switcher) return selectMethod((tab || switcher).dataset[tab ? 'aeMethod' : 'aeSwitch'], !!switcher);
    if (get('[data-ae-copy-key]')) return void copy('key');
    if (get('[data-ae-copy-codes]')) return void copy('codes');
    if (get('[data-ae-download]')) {
      const url = URL.createObjectURL(new Blob([`Frigate Proxy — резервные коды\n\n${codes.join('\n')}\n\nКаждый код работает один раз. Храните отдельно от телефона.\n`], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'frigate-proxy-reserve-codes.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      feedback('Файл с резервными кодами подготовлен.');
    }
  }, listen);
  root.addEventListener('keydown', (event) => {
    const tab = event.target.closest('[data-ae-method]'); if (!tab) return;
    const next = { ArrowLeft: method === 'qr' ? 'manual' : 'qr', ArrowRight: method === 'qr' ? 'manual' : 'qr', Home: 'qr', End: 'manual' }[event.key];
    if (next) { event.preventDefault(); selectMethod(next, true); }
  }, listen);
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-ae-saved]')) root.querySelector('[data-ae-continue]').disabled = !event.target.checked;
  }, listen);
  root.addEventListener('submit', (event) => {
    event.preventDefault();
    if (stage === 'setup') {
      const code = control.getValue();
      const result = adminSecurity.finishEnrollment(code);
      if (!result.ok) { root.querySelector('#ae-error').textContent = control.hasValue() ? 'Введите все 6 цифр кода.' : result.error; control.setInvalid(true); return control.focus(); }
      codes = result.codes; return renderCodes();
    }
    if (!root.querySelector('[data-ae-saved]').checked) { root.querySelector('#ae-error').textContent = 'Сначала сохраните резервные коды.'; return; }
    const result = adminSecurity.completeEnrollment();
    if (!result.ok) { root.querySelector('#ae-error').textContent = result.error; return; }
    codes = []; onComplete();
  }, listen);
  function cleanup() {
    events.abort(); secret = ''; uri = ''; qrSvg = ''; codes = []; control = null;
    adminSecurity.cancelEnrollment(); root.replaceChildren();
  }
  // Прямой локальный просмотр второго шага, без открытия админской сессии.
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('setup') === 'codes') {
    codes = adminSecurity.finishEnrollment('000000').codes;
    renderCodes();
  } else renderSetup();
  return cleanup;
}
