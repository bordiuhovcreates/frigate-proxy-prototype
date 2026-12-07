import markup from './site-footer.html?raw';
import data from './data.json';
import { hydrateIcons } from './icons.js';

// src/ в dev и assets/ в сборке находятся на один уровень ниже корня сайта.
// Переменная оставляет разрешение URL браузеру, включая путь GitHub Pages.
const parentPath = '../';
const siteRoot = new URL(parentPath, import.meta.url);

export function mountSiteFooter() {
  if (document.body.classList.contains('lk')) {
    document.querySelector('footer.site-footer, footer.lk-footer')?.remove();
    return null;
  }
  const existing = document.querySelector('footer.footer');
  if (existing?.dataset.sharedFooter === 'true') return existing;

  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  const footer = template.content.firstElementChild;
  footer.dataset.sharedFooter = 'true';
  footer.querySelectorAll('a[href]').forEach(link => {
    link.href = new URL(link.getAttribute('href'), siteRoot).href;
  });
  footer.querySelector('#footer-rating').textContent = data.reviewSummary.label;
  hydrateIcons(footer);
  if (existing) existing.replaceWith(footer);
  else document.querySelector('main')?.after(footer);

  const mobile = matchMedia('(max-width: 767px)');
  const navs = [...footer.querySelectorAll('.fdesk__cols > nav')];
  navs.forEach((nav, index) => {
    const title = nav.querySelector('.fdesk__title');
    const list = nav.querySelector('ul');
    list.id = `fdesk-list-${index}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fdesk__toggle';
    button.setAttribute('aria-controls', list.id);
    button.append(...title.childNodes);
    title.append(button);
    button.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      navs.forEach(item => {
        const selected = item === nav && open;
        item.classList.toggle('is-open', selected);
        item.querySelector('.fdesk__toggle').setAttribute('aria-expanded', String(selected));
      });
    });
  });
  const sync = () => footer.querySelectorAll('.fdesk__toggle').forEach(button => {
    button.disabled = !mobile.matches;
    if (mobile.matches) button.setAttribute('aria-expanded', String(button.closest('nav').classList.contains('is-open')));
    else button.removeAttribute('aria-expanded');
  });
  sync();
  mobile.addEventListener('change', sync);
  footer.addEventListener('mousedown', event => {
    if (event.target.closest('a, button')) event.preventDefault();
  });
  return footer;
}
