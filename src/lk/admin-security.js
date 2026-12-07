import { icon } from '../icons.js';
import { toast, openMenu } from './shell.js';
import { adminSecurity } from './admin-security-model.js';
import { esc } from './admin-pages-data.js';

const METHODS = { app: 'Google Authenticator', backup: 'Резервный код' };
export function mountSecurity(root) {
  root.innerHTML = '<div class="as" data-as-view></div><dialog class="ba-dialog pg-dialog as-dialog" data-as-dialog aria-labelledby="as-dialog-title"></dialog>';
  const view = root.querySelector('[data-as-view]'), dialog = root.querySelector('[data-as-dialog]');
  let secret = '', codes = [], returnFocus = null;
  const head = (text) => `<header><h2 id="as-dialog-title" tabindex="-1">${text}</h2><button class="icon-btn icon-btn--plain" type="button" data-as-close aria-label="Закрыть">${icon('close')}</button></header>`;
  const foot = (text) => `<footer><button class="btn lk-btn2" type="button" data-as-close>Отмена</button><button class="btn btn--primary" type="submit">${text}</button></footer>`;
  const challenge = (id) => `<div class="pg-field"><span id="as-${id}-method">Способ подтверждения</span><button class="op-select" type="button" data-as-method aria-labelledby="as-${id}-method as-${id}-method-name" aria-haspopup="dialog"><span id="as-${id}-method-name">Google Authenticator</span>${icon('chevron')}</button></div><label class="pg-field"><span data-as-code-label>Код из приложения</span><input class="input as-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 цифр" spellcheck="false" autocapitalize="off" aria-describedby="as-${id}-hint as-${id}-error" required></label><p class="as-note" id="as-${id}-hint" data-as-hint>Уже использованный код не принимается повторно. Дождитесь следующего кода приложения.</p><p class="op-error" id="as-${id}-error" data-as-error role="alert"></p>`;
  function render() {
    view.innerHTML = `<section class="lk-card as-overview"><div class="as-status"><span>${icon('checkCircle')}Административный режим включён</span><p>Резервных кодов: <b data-as-left>${adminSecurity.remaining()}</b></p></div><p class="as-lead">Обычный личный кабинет доступен без административного режима. Для управления сайтом требуется Google Authenticator или другое приложение с поддержкой TOTP.</p><details class="as-details"><summary>Срок действия и восстановление доступа${icon('chevron')}</summary><div><p>Режим действует до 24 часов. После 2 часов без запросов к админке потребуется повторное подтверждение.</p><p>Если потеряны приложение и все резервные коды, потребуется отдельная проверка личности владельцем сервера.</p></div></details></section>
      <div class="as-grid"><section class="lk-card as-card"><h2>Подтверждение входа</h2><p>Используйте свежий код приложения или один из оставшихся резервных кодов.</p><form class="as-form" data-as-confirm data-method="app" novalidate>${challenge('confirm')}<button class="btn btn--primary" type="submit">Подтвердить заново</button><p class="as-success" data-as-success role="status"></p></form></section>
      <section class="lk-card as-card as-recovery"><h2>Резервные коды</h2><p>Они помогут войти в административный режим, если телефон недоступен. Каждый код можно использовать только один раз.</p><div class="as-balance"><b data-as-left>${adminSecurity.remaining()}</b><span>кодов осталось</span></div><p>Для выпуска нового набора потребуется свежий код приложения или резервный код. Прежние резервные коды и другие административные сессии будут отозваны.</p><button class="btn lk-btn2" type="button" data-as-renew>Выпустить новые коды</button></section></div>
      <section class="lk-card as-replace"><div><h2>Заменить телефон или аутентификатор</h2><p>Понадобятся пароль аккаунта и действующий код приложения либо резервный код. Восстановление обычного входа через почту, Telegram или звонок не сбрасывает защиту админки.</p></div><button class="btn lk-btn2" type="button" data-as-replace>Настроить новый аутентификатор</button></section>
      <div class="as-exit"><a class="lk-link" href="./profile.html">Вернуться в личный кабинет</a><button class="btn lk-btn2" type="button" data-as-exit>Выйти из административного режима</button></div>`;
  }
  const refreshCount = () => view.querySelectorAll('[data-as-left]').forEach((el) => { el.textContent = adminSecurity.remaining(); });
  const error = (form, text) => { form.querySelector('[data-as-error]').textContent = text; form.elements.code?.setAttribute('aria-invalid', 'true'); form.elements.code?.focus(); };
  function openChallenge(kind, trigger) {
    returnFocus = trigger;
    dialog.innerHTML = `<form class="pg-dialog-form as-form" data-as-action="${kind}" data-method="app" novalidate>${head(kind === 'renew' ? 'Новые резервные коды' : 'Замена аутентификатора')}<p class="as-note">${kind === 'renew' ? 'Прежние резервные коды и другие административные сессии будут отозваны. Сохраните новый набор после выпуска.' : 'Сначала подтвердите, что это вы. Текущий аутентификатор останется действующим, пока вы не завершите настройку нового.'}</p>${kind === 'replace' ? '<label class="pg-field"><span>Пароль аккаунта</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>' : ''}${challenge('action')}${foot(kind === 'renew' ? 'Выпустить коды' : 'Продолжить')}</form>`;
    dialog.showModal();
    dialog.querySelector('#as-dialog-title').focus({ preventScroll: true });
  }
  function showSetup() {
    secret = adminSecurity.beginSetup();
    dialog.innerHTML = `<form class="pg-dialog-form as-form" data-as-setup novalidate>${head('Новый аутентификатор')}<ol class="as-steps"><li>Откройте Google Authenticator или другое приложение с поддержкой TOTP.</li><li>Добавьте аккаунт «Frigate Proxy», выберите ввод ключа вручную и тип «По времени».</li></ol><div class="as-key"><span>Ключ настройки</span><code>${esc(secret.match(/.{4}/g).join(' '))}</code><button class="btn lk-btn2" type="button" data-as-copy-key>${icon('copy')}<span>Скопировать ключ</span></button></div><label class="pg-field"><span>Код из нового приложения</span><input class="input as-code" name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6 цифр" maxlength="6" aria-describedby="as-setup-error" required></label><p class="as-note">Введите код, чтобы завершить замену. После этого прежний аутентификатор и резервные коды перестанут действовать.</p><p class="op-error" id="as-setup-error" data-as-error role="alert"></p>${foot('Подтвердить замену')}</form>`;
    dialog.querySelector('#as-dialog-title').focus({ preventScroll: true });
  }
  function showCodes(values) {
    secret = ''; codes = values; refreshCount();
    dialog.innerHTML = `<div class="pg-dialog-form">${head('Новые резервные коды')}<p class="as-note">Сохраните коды в надёжном месте. Каждый можно использовать один раз. После закрытия окна этот набор больше не будет показан.</p><ul class="as-codes">${codes.map((c) => `<li><code>${esc(c)}</code></li>`).join('')}</ul><div class="as-code-actions"><button class="btn lk-btn2" type="button" data-as-copy-codes>${icon('copy')}<span>Скопировать</span></button><button class="btn lk-btn2" type="button" data-as-download>Скачать</button></div><footer><button class="btn btn--primary" type="button" data-as-close>Готово</button></footer></div>`;
    dialog.querySelector('#as-dialog-title').focus({ preventScroll: true });
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Скопировано'); }
    catch { toast('Не удалось скопировать. Выделите текст и скопируйте вручную.', 'error'); }
  }
  root.addEventListener('click', (e) => {
    const get = (s) => e.target.closest(s);
    const method = get('[data-as-method]');
    if (method) {
      const form = method.closest('form');
      return openMenu(method, 'Способ подтверждения', Object.values(METHODS), METHODS[form.dataset.method], (name) => {
        const mode = Object.keys(METHODS).find((k) => METHODS[k] === name), backup = mode === 'backup'; form.dataset.method = mode;
        method.querySelector('span').textContent = name;
        form.querySelector('[data-as-code-label]').textContent = backup ? 'Резервный код' : 'Код из приложения';
        Object.assign(form.elements.code, { value: '', maxLength: backup ? 32 : 6, inputMode: backup ? 'text' : 'numeric', autocomplete: backup ? 'off' : 'one-time-code', placeholder: backup ? 'Введите резервный код' : '6 цифр' });
        form.querySelector('[data-as-hint]').textContent = backup ? `Осталось резервных кодов: ${adminSecurity.remaining()}. Каждый используется один раз.` : 'Уже использованный код не принимается повторно. Дождитесь следующего кода приложения.';
        form.querySelector('[data-as-error]').textContent = ''; form.elements.code.removeAttribute('aria-invalid');
      });
    }
    const renew = get('[data-as-renew]'), replace = get('[data-as-replace]');
    if (renew || replace) return openChallenge(renew ? 'renew' : 'replace', renew || replace);
    if (get('[data-as-close]') || e.target === dialog) return dialog.close();
    if (get('[data-as-copy-key]')) return copy(secret);
    if (get('[data-as-copy-codes]')) return copy(codes.join('\n'));
    if (get('[data-as-download]')) {
      const url = URL.createObjectURL(new Blob([`Frigate Proxy — резервные коды\n\n${codes.join('\n')}\n`], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'frigate-reserve-codes.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
    }
    if (get('[data-as-exit]')) { adminSecurity.exit(); location.assign('./profile.html'); }
  });
  root.addEventListener('input', (e) => {
    const form = e.target.closest('form'); if (!form) return;
    form.querySelector('[data-as-error]').textContent = ''; e.target.removeAttribute('aria-invalid');
    form.querySelector('[data-as-success]')?.replaceChildren();
  });
  root.addEventListener('submit', (e) => {
    const form = e.target; e.preventDefault();
    if (form.matches('[data-as-setup]')) {
      const result = adminSecurity.finishSetup(form.elements.code.value); if (!result.ok) return error(form, result.error);
      return showCodes(result.codes);
    }
    if (form.dataset.asAction === 'replace' && !form.elements.password.value) {
      form.querySelector('[data-as-error]').textContent = 'Введите пароль аккаунта.'; form.elements.password.setAttribute('aria-invalid', 'true'); return form.elements.password.focus();
    }
    const result = adminSecurity.confirm(form.dataset.method, form.elements.code.value); if (!result.ok) return error(form, result.error);
    form.reset(); refreshCount();
    if (form.matches('[data-as-confirm]')) { form.querySelector('[data-as-success]').textContent = 'Административный режим подтверждён заново.'; return; }
    if (form.dataset.asAction === 'renew') return showCodes(adminSecurity.issueCodes());
    if (form.dataset.asAction === 'replace') return showSetup();
  });
  dialog.addEventListener('close', () => { secret = ''; codes = []; adminSecurity.cancelSetup(); dialog.innerHTML = ''; returnFocus?.focus({ preventScroll: true }); returnFocus = null; });
  addEventListener('hashchange', () => { if (location.hash.split('/')[0] !== '#security') { if (dialog.open) dialog.close(); view.querySelectorAll('input').forEach((el) => { el.value = ''; }); } });
  return render;
}
