export const normalizeProxyQuery = value => value.trim().toLowerCase().replace(/^(?:заказ\s*)?[№#]\s*/, '').replace(/^(?:https?|socks5?):\/\//, '');

// Поддерживаем отдельное поле и вставленную строку подключения из буфера.
export function proxyAccessSearchText(p) {
  return [p.id, p.host, p.ip, p.port, p.login,
    `${p.host}:${p.port}`, `${p.ip}:${p.port}`, `${p.host}:${p.port}:${p.login}:${p.pass}`,
    `${p.login}:${p.pass}@${p.host}:${p.port}`].join(' ').toLowerCase();
}

export const proxySearchText = (p, typeName = '') => `${p.order} ${p.comment} ${p.geo} ${typeName} ${proxyAccessSearchText(p)}`.toLowerCase();
