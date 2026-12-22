import { icon } from './icons.js';
import { renderNotification } from './notification.js';
import './mirror-notice.css';

const MIRROR = 'https://frigate-proxy.com';

function publicFeedback(message, kind = 'ok') {
  let toast = document.getElementById('toast') || document.getElementById('mirror-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'mirror-toast';
    toast.className = 'toast';
    document.body.append(toast);
  }
  renderNotification(toast, message, kind, () => toast.classList.remove('is-visible'));
  toast.classList.add('is-visible');
}

export function createMirrorNotice({ className = '', notify = publicFeedback } = {}) {
  const notice = document.createElement('aside');
  notice.className = `mirror-notice ${className}`.trim();
  notice.setAttribute('aria-label', 'Запасная ссылка на сайт');
  notice.innerHTML = `<div class="mirror-notice__actions"><p class="mirror-notice__text">У кого-то не открывается сайт?</p><div class="mirror-notice__address"><span class="mirror-notice__caption"><span class="mirror-notice__desktop-caption">Поделитесь запасной ссылкой:</span><span class="mirror-notice__mobile-caption">Поделитесь:</span></span><a class="mirror-notice__link" href="${MIRROR}" target="_blank" rel="noopener">frigate-proxy.com</a></div><button class="icon-btn mirror-notice__copy" type="button" data-mirror-copy aria-label="Скопировать запасную ссылку" title="Скопировать ссылку">${icon('copy')}</button></div>`;
  notice.querySelector('[data-mirror-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(MIRROR);
      notify('Ссылка скопирована');
    } catch {
      notify('Не удалось скопировать ссылку', 'error');
    }
  });
  return notice;
}

export function mountPublicMirrorNotice() {
  const header = document.querySelector('body > .header');
  if (!header || document.querySelector('.mirror-notice')) return;
  const notice = createMirrorNotice();
  header.before(notice);
  document.body.classList.add('has-mirror-notice');
  let frame;
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const offset = Math.max(0, notice.getBoundingClientRect().bottom);
      document.body.style.setProperty('--mirror-notice-offset', `${offset}px`);
    });
  };
  sync();
  new ResizeObserver(sync).observe(notice);
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync, { passive: true });
}
