// Вымышленные данные макета. Связи клиентов и коробок сохранены; реальные адреса не используются.
const FP = {
  e5: 'aaaaaaaaaaa1', c4: 'aaaaaaaaaaa2', d7: 'aaaaaaaaaaa3', e0: 'aaaaaaaaaaa4', de: 'aaaaaaaaaaa5',
  cb: 'aaaaaaaaaaa6', ec: 'aaaaaaaaaaa7', d6: 'aaaaaaaaaaa8', b4: 'aaaaaaaaaaa9', f9: 'aaaaaaaaaaaa', f5: 'aaaaaaaaaaab',
};
const PF = ['socks', 'vless', 'outline'];

// [ID, клиент, отпечаток, seats, функции (пусто = все), действует до]
export const LICENSES = [
  [14, 'client01@example.com', FP.d7, 10, PF, '2026-12-09'],
  [13, 'client02@example.com', FP.e0, 10, [], '2026-12-12'],
  [12, 'client03@example.com', FP.e5, 20, [], '2027-10-28'],
  [11, 'client01@example.com', FP.d7, 10, [], '2026-11-04'],
  [10, 'client01@example.com', FP.f9, 10, PF, '2026-10-30'],
  [9, 'client04@example.com', FP.de, 10, PF, '2026-12-19'],
  [8, 'client04@example.com', FP.de, 10, PF, '2026-10-18'],
  [7, 'client05@example.com', FP.cb, 50, [], '2027-08-06'],
  [6, 'client05@example.com', FP.cb, 10, [], '2027-08-05'],
  [5, 'client06@example.com', FP.c4, 60, [], '2027-08-04'],
  [4, 'client05@example.com', FP.d6, 10, [], '2027-08-02'],
  [3, 'client07@example.com', FP.b4, 11, [], '2027-07-28'],
  [2, 'client03@example.com', FP.f5, 10, [], '2027-07-27'],
].map(([id, email, fp, seats, features, until]) => ({ id, email, name: email, fp, seats, features, until, note: '', state: 'signed' }));

// [заявка, заказ, клиент, режим: buy | demo | renew, лицензия: выданная или продлеваемая, статус: pay | ready | issued]
export const REQUESTS = `33|586719|client08@example.com|buy||pay
32|586713|client08@example.com|buy||pay
31|586712|client08@example.com|buy||pay
30||client08@example.com|demo||ready
29||client09@example.com|demo||ready
28|585820|client04@example.com|renew|9|issued
27||client10@example.com|demo||ready
26||client11@example.com|demo||ready
25||client12@example.com|demo||ready
24|585601|client02@example.com|renew|13|issued
23|585460|client01@example.com|buy|14|issued
22|585459|client01@example.com|buy||pay
21|585403|client01@example.com|buy||pay
20||client13@example.com|demo||ready
19||client14@example.com|demo||ready
18||client15@example.com|demo||ready
17||client16@example.com|demo||ready
16||client17@example.com|demo||ready
15||client02@example.com|demo||ready
14||client18@example.com|demo||ready
13||client01@example.com|demo|10|issued
12||client19@example.com|demo||ready
11|584851|client03@example.com|buy||pay
10|584849|client04@example.com|buy||pay
9|584848|client04@example.com|buy||pay
8|584847|client04@example.com|buy|9|issued
7||client20@example.com|demo||ready
6||client04@example.com|demo|8|issued
5||client03@example.com|demo||ready
4||client21@example.com|demo||ready
3||client07@example.com|demo||ready`.split('\n').map((line) => {
  const [id, order, email, mode, license, status] = line.split('|');
  return { id: Number(id), order, email, mode, license: Number(license) || 0, status, modems: 10, days: mode === 'demo' ? 7 : 30 };
});

// [отпечаток, hostname, клиент, версия, LAN IP, устройства, p, последний контакт, не следим]
export const BOXES = [
  [FP.e5, 'proxyfarm-demo-01', 'client03@example.com', '1.12.65', '192.0.2.10', 1, 1, '2026-12-05 14:41:07'],
  [FP.c4, 'proxyfarm-demo-02', 'client06@example.com', '1.12.51', '192.0.2.11', 37, 20, '2026-12-05 14:34:38'],
  [FP.d7, 'proxyfarm-demo-03', 'client01@example.com', '1.12.65', '192.0.2.12', 4, 0, '2026-12-05 14:29:54'],
  [FP.e0, 'proxyfarm-demo-04', 'client02@example.com', '1.12.64', '192.0.2.13', 1, 0, '2026-12-05 14:29:33'],
  [FP.de, 'proxyfarm-demo-05', 'client04@example.com', '1.12.38', '192.0.2.14', 2, 0, '2026-12-05 14:27:36'],
  [FP.cb, 'proxyfarm-demo-06', 'client05@example.com', '1.12.37', '192.0.2.10', 3, 3, '2026-09-24 19:40:53'],
  [FP.ec, 'proxyfarm-demo-07', '', '1.12.10', '192.0.2.10', 0, 0, '2026-08-04 12:41:43', true],
  [FP.d6, 'proxyfarm-demo-08', 'client05@example.com', '1.12.10', '192.0.2.10', 0, 0, '2026-08-04 11:37:42', true],
  [FP.b4, 'proxyfarm-demo-09', 'client07@example.com', '1.12.8', '192.0.2.10', 0, 0, '2026-08-02 15:35:09', true],
  [FP.f5, 'proxyfarm-demo-10', 'client03@example.com', '1.12.5', '192.0.2.10', 0, 0, '2026-07-28 15:53:23', true],
].map(([fp, host, email, version, lan, devices, p, seen, off = false]) => ({ fp, host, email, version, lan, devices, p, seen, off }));
