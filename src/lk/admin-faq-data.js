import FAQ from '../faq-data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const inline = (text) => esc(text).replace(/\[([^\]|]+)\|([^\]]+)\]/g, (_, label, url) => `<a href="${url}">${label}</a>`);
const html = (parts) => parts.map((part) => Array.isArray(part) ? `<ul>${part.map((line) => `<li>${inline(line)}</li>`).join('')}</ul>` : `<p>${inline(part)}</p>`).join('');
const CATEGORY_EN = { before: 'Before you buy', setup: 'Connection', test: 'Free trial', pay: 'Payments and refunds', rules: 'Rules' };
export const seedFaq = () => {
  let id = 0;
  return FAQ.flatMap(([key, categoryRu, questions]) => questions.map(([questionRu, answer]) => ({ id: ++id, categoryRu, categoryEn: CATEGORY_EN[key], questionRu, questionEn: '', answerRu: html(answer), answerEn: '' }))).map((item, index) => index ? item : {
    ...item,
    questionEn: 'What is the difference between private, elite, shared and server proxies?',
    answerEn: '<p>Limits are set by the plan and configured on the proxy server:</p><ul><li><b>Mobile private</b> — up to 10 Mb/s, up to 100 simultaneous connections.</li><li><b>Mobile elite</b> — up to 10 Mb/s, up to 1000 simultaneous connections.</li><li><b>Mobile shared</b> — up to 1.5 Mb/s, up to 50 connections.</li><li><b>Server IPv4</b> — up to 5 Mb/s, up to 50 connections.</li></ul><p>Private and elite plans have the same speed limit; the key difference is the number of simultaneous connections — elite allows ten times more. Elite proxies also differ in address quality and hardware, and appear in the catalogue as separate locations such as “Elite Moscow”.</p>',
  });
};
export const FAQ_FIELDS = ['categoryRu', 'categoryEn', 'questionRu', 'questionEn', 'answerRu', 'answerEn'];
export const readFaq = (storage) => {
  try {
    const saved = JSON.parse(storage.getItem('frigate-admin-faq-v1'));
    if (!Array.isArray(saved) || saved.some((x) => !x || !Number.isSafeInteger(x.id) || !FAQ_FIELDS.every((key) => typeof x[key] === 'string')) || new Set(saved.map((x) => x.id)).size !== saved.length) return seedFaq();
    return saved;
  } catch { return seedFaq(); }
};
