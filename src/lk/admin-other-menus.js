import { icon } from '../icons.js';
import { mountHeaderMenu } from './admin-header-menu.js';

const FOOTER = [
  ['Главная', 'Home', '/ru', '/en'],
  ['Купить прокси', 'Buy proxies', '/#quickbuy', ''],
  ['О Сервис', 'About the service', '/about.html', ''],
  ['FAQ', 'FAQ', '/faq.html', ''],
  ['Контакты', 'Contacts', '/contacts.html', ''],
].map(([ruName, enName, ruUrl, enUrl], index) => ({ id: index + 1, ruName, enName, ruUrl, enUrl }));

export function mountOtherMenus(root) {
  root.innerHTML = `<div class="hm-catalog" data-menu-catalog><a class="lk-card hm-catalog-link" href="#menus/footer"><span><strong>Меню в футере</strong><small>Пункты меню в нижней части сайта</small></span><span class="hm-catalog-open">Открыть${icon('arrowRight')}</span></a></div><div data-footer-menu hidden></div>`;
  const catalog = root.querySelector('[data-menu-catalog]');
  const footer = root.querySelector('[data-footer-menu]');
  const routeFooter = mountHeaderMenu(footer, {
    storageKey: 'frigate-footer-menu-v1', seed: FOOTER, base: '#menus/footer',
    backLabel: 'К меню в футере', listTitle: 'Меню в футере',
    parentHref: '#menus', parentLabel: 'К другим меню',
  });
  return () => {
    const [, name] = location.hash.split('/');
    catalog.hidden = name === 'footer';
    footer.hidden = name !== 'footer';
    if (name === 'footer') return routeFooter();
  };
}
