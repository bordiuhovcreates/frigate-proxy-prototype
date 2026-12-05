// Данные из старой админки. Отпечатки там обрезаны — полных значений нет.
const FP = {
  e5: 'e5b330c523cd', c4: 'c458f7f7c2d4', d7: '7d6653d7146e', e0: '88e0e7c061af', de: '1de12d867991',
  cb: '7cbd7782c26c', ec: '7ec964f74ad4', d6: '33d6d39ee9b4', b4: 'b4db90d4b9e0', f9: 'f9da67dc8f', f5: '580f8dc90560',
};
const PF = ['socks', 'vless', 'outline'];

// [ID, клиент, отпечаток, seats, функции (пусто = все), действует до]
export const LICENSES = [
  [14, '4igrik@mail.ru', FP.d7, 10, PF, '2026-12-09'],
  [13, 'tamirlanakimov2007@yandex.ru', FP.e0, 10, [], '2026-12-12'],
  [12, 'borisbaktashev@gmail.com', FP.e5, 20, [], '2027-10-28'],
  [11, '4igrik@mail.ru', FP.d7, 10, [], '2026-11-04'],
  [10, '4igrik@mail.ru', FP.f9, 10, PF, '2026-10-30'],
  [9, 'info@bigidei.ru', FP.de, 10, PF, '2026-12-19'],
  [8, 'info@bigidei.ru', FP.de, 10, PF, '2026-10-18'],
  [7, 'nastya.baktasheva@mail.ru', FP.cb, 50, [], '2027-08-06'],
  [6, 'nastya.baktasheva@mail.ru', FP.cb, 10, [], '2027-08-05'],
  [5, 'ffsddsgsegseg@yandex.ru', FP.c4, 60, [], '2027-08-04'],
  [4, 'nastya.baktasheva@mail.ru', FP.d6, 10, [], '2027-08-02'],
  [3, 'bo026mail.ru@mail.ru', FP.b4, 11, [], '2027-07-28'],
  [2, 'borisbaktashev@gmail.com', FP.f5, 10, [], '2027-07-27'],
].map(([id, email, fp, seats, features, until]) => ({ id, email, name: email, fp, seats, features, until, note: '', state: 'signed' }));

// [заявка, заказ, клиент, режим: buy | demo | renew, лицензия: выданная или продлеваемая, статус: pay | ready | issued]
export const REQUESTS = `33|586719|vladlenbordugov@gmail.com|buy||pay
32|586713|vladlenbordugov@gmail.com|buy||pay
31|586712|vladlenbordugov@gmail.com|buy||pay
30||vladlenbordugov@gmail.com|demo||ready
29||real.rippen.apps@gmail.com|demo||ready
28|585820|info@bigidei.ru|renew|9|issued
27||kontakt-club@mail.ru|demo||ready
26||sevryukov.yura@yandex.ru|demo||ready
25||amelechkin@icloud.com|demo||ready
24|585601|tamirlanakimov2007@yandex.ru|renew|13|issued
23|585460|4igrik@mail.ru|buy|14|issued
22|585459|4igrik@mail.ru|buy||pay
21|585403|4igrik@mail.ru|buy||pay
20||cryptocgod@gmail.com|demo||ready
19||ferret.aurelien63@gmail.com|demo||ready
18||2921520@gmail.com|demo||ready
17||info@season.guru|demo||ready
16||anglia117@mail.ru|demo||ready
15||tamirlanakimov2007@yandex.ru|demo||ready
14||proxysuperpower@gmail.com|demo||ready
13||4igrik@mail.ru|demo|10|issued
12||380984380871a@gmail.com|demo||ready
11|584851|borisbaktashev@gmail.com|buy||pay
10|584849|info@bigidei.ru|buy||pay
9|584848|info@bigidei.ru|buy||pay
8|584847|info@bigidei.ru|buy|9|issued
7||tsvnvmi@gmail.com|demo||ready
6||info@bigidei.ru|demo|8|issued
5||borisbaktashev@gmail.com|demo||ready
4||blitzquartz3515@dustmail.net|demo||ready
3||bo026mail.ru@mail.ru|demo||ready`.split('\n').map((line) => {
  const [id, order, email, mode, license, status] = line.split('|');
  return { id: Number(id), order, email, mode, license: Number(license) || 0, status, modems: 10, days: mode === 'demo' ? 7 : 30 };
});

// [отпечаток, hostname, клиент, версия, LAN IP, устройства, p, последний контакт, не следим]
export const BOXES = [
  [FP.e5, 'proxyfarm-5ce473', 'borisbaktashev@gmail.com', '1.12.65', '192.168.88.24', 1, 1, '2026-12-05 14:41:07'],
  [FP.c4, 'proxyfarm-6c2df0', 'ffsddsgsegseg@yandex.ru', '1.12.51', '192.168.50.63', 37, 20, '2026-12-05 14:34:38'],
  [FP.d7, 'proxyfarm-30b549', '4igrik@mail.ru', '1.12.65', '192.168.0.227', 4, 0, '2026-12-05 14:29:54'],
  [FP.e0, 'proxyfarm-5a00f5', 'tamirlanakimov2007@yandex.ru', '1.12.64', '192.168.8.143', 1, 0, '2026-12-05 14:29:33'],
  [FP.de, 'proxyfarm-430086', 'info@bigidei.ru', '1.12.38', '192.168.1.89', 2, 0, '2026-12-05 14:27:36'],
  [FP.cb, 'proxyfarm-24d6d2', 'nastya.baktasheva@mail.ru', '1.12.37', '192.168.88.24', 3, 3, '2026-09-24 19:40:53'],
  [FP.ec, 'proxyfarm-8f00c9', '', '1.12.10', '192.168.88.24', 0, 0, '2026-08-04 12:41:43', true],
  [FP.d6, 'proxyfarm-c92458', 'nastya.baktasheva@mail.ru', '1.12.10', '192.168.88.24', 0, 0, '2026-08-04 11:37:42', true],
  [FP.b4, 'proxyfarm-b55ff1', 'bo026mail.ru@mail.ru', '1.12.8', '192.168.88.24', 0, 0, '2026-08-02 15:35:09', true],
  [FP.f5, 'proxyfarm-9ee0f1', 'borisbaktashev@gmail.com', '1.12.5', '192.168.88.24', 0, 0, '2026-07-28 15:53:23', true],
].map(([fp, host, email, version, lan, devices, p, seen, off = false]) => ({ fp, host, email, version, lan, devices, p, seen, off }));
