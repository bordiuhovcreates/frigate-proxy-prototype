import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';

/* ==========================================================================
   Автоскейл ПК: от 1920 px вниз до 768 px страница — точная уменьшенная копия
   вида на 1920 px. Стили пишем в обычных px, пересчёт делает этот плагин:
   1) px → rem (1rem = 16px; на 768–1919 px корневой шрифт = 100vw / 120);
   2) промежуточные брейкпоинты ПК сводятся к одному — 768 px;
   3) условия по высоте на 768–1919 px считаются от высоты в масштабе 1920.
   До 767 px (телефон) и от 1920 px всё остаётся как написано.
   ========================================================================== */
const BASE = 1920;
const MOBILE_MAX = 767;

const toRem = (value) =>
  value.replace(/url\([^)]*\)|"[^"]*"|'[^']*'|(?<![\w#-])(-?(?:\d*\.)?\d+)px\b/g, (m, n) => {
    if (n === undefined || Math.abs(+n) <= 1) return m;
    return `${+(n / 16).toFixed(5)}rem`;
  });

const scaleMedia = (params) =>
  params
    .split(',')
    .flatMap((part) => {
      let desktop = false;
      const query = part.trim().replace(/\((min|max)-width:\s*(\d+)px\)/g, (m, kind, w) => {
        if (+w <= MOBILE_MAX || +w >= BASE) return m;
        if (kind === 'max') return `(max-width: ${MOBILE_MAX}px)`;
        desktop = true;
        return `(min-width: ${MOBILE_MAX + 1}px)`;
      });
      if (!desktop || !/(min|max)-height/.test(query)) return [query];
      const scaled = query.replace(/\((min|max)-height:\s*(\d+)px\)/g, (m, kind, h) =>
        kind === 'max' ? `(min-aspect-ratio: ${BASE} / ${h})` : `(max-aspect-ratio: ${BASE} / ${h})`
      );
      return [`${scaled} and (max-width: ${BASE - 0.02}px)`, `${query} and (min-width: ${BASE}px)`];
    })
    .join(', ');

const autoscale = {
  postcssPlugin: 'frigate-autoscale',
  Once(root) {
    root.walkDecls((d) => {
      if (d.value.includes('px')) d.value = toRem(d.value);
    });
    root.walkAtRules('media', (r) => {
      r.params = scaleMedia(r.params);
    });
    root.walkAtRules('container', (r) => {
      r.params = toRem(r.params);
    });
    root.append(
      `html { --frigate-scale-divisor: ${BASE / 16}; font-size: 16px; }` +
        // var не даёт минификатору округлить 100vw/120 до .833333vw:
        // иначе дробные размеры шрифта могут попасть на другую ступень округления.
        `@media (min-width: ${MOBILE_MAX + 1}px) and (max-width: ${BASE - 0.02}px) { html { font-size: calc(100vw / var(--frigate-scale-divisor)); } }`
    );
  },
};

// Относительные пути, чтобы сборка работала на GitHub Pages по адресу /<repo>/
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: ['index.html', 'lk/support-demo.html', 'contacts.html', 'about.html', 'faq.html', 'proxy-farm.html', 'farm-assembly.html', 'mobile-proxy.html', 'mobile-elite.html', 'mobile-shared.html', 'server-proxy.html', 'available-proxies.html', 'catalog.html', 'partner-program.html', 'privacy.html', 'terms.html', 'updates.html', 'stocks.html', 'blog.html', ...readdirSync('blog').map((f) => 'blog/' + f), ...['profile', 'balance', 'proxy', 'orders', 'checkout', 'farm', 'farm-pay', 'partners', 'servers', 'api', 'support', 'admin'].map((p) => `lk/${p}.html`)],
    },
  },
  css: { postcss: { plugins: [autoscale] } },
});
