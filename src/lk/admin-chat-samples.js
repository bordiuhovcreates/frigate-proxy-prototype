// Вымышленные диалоги для просмотра локального макета.
export function createLocalChatSamples() {
  const minute = 60000, now = Date.now();
  const messages = rows => rows.map(([from, text, ago]) => ({ from, text, at: now - ago * minute, ...(from === 'support' ? { by: 'Оператор' } : {}) }));
  // Вымышленный снимок экрана, чтобы показать просмотр без скачивания
  const shot = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 560 });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, 900, 560);
    ctx.fillStyle = '#fff';
    ctx.fillRect(150, 140, 600, 280);
    ctx.fillStyle = '#b42318';
    ctx.font = '600 34px sans-serif';
    ctx.fillText('Ошибка подключения к прокси', 190, 220);
    ctx.fillStyle = '#1d2939';
    ctx.font = '24px sans-serif';
    ctx.fillText('192.0.2.14:8000 не отвечает', 190, 280);
    ctx.fillText('Проверьте логин и пароль', 190, 325);
    return canvas.toDataURL('image/jpeg', 0.85);
  };
  return [
    { id: 'sample20i', no: 1209, email: 'sergey.demo@example.com', topic: 'Замена и возврат', order: '590109', messages: [
      ...messages([['me', 'Здравствуйте, нужна замена по заказу 590109, прокси не подключается.', 5]]),
      { from: 'me', text: '', file: 'oshibka.jpg', image: shot(), at: now - 4 * minute },
      ...messages([['support', 'Добрый день, смотрим.', 3]]),
    ] },
    { id: 'sample20a', no: 1201, email: 'marina.demo@example.com', topic: 'Прокси не работает', order: '590101', messages: messages([
      ['me', 'Добрый день! После смены IP прокси перестал подключаться. Подскажите, что проверить?', 18],
    ]) },
    { id: 'sample20b', no: 1202, email: 'alex.demo@example.com', topic: 'Оплата', order: '590102', messages: messages([
      ['me', 'Оплатил продление, но срок пока не изменился.', 25],
      ['support', 'Здравствуйте! Уточните, пожалуйста, номер заказа и время оплаты.', 20],
      ['me', 'Заказ 590102, оплачивал примерно двадцать минут назад.', 12],
    ]) },
    { id: 'sample20c', no: 1203, email: 'nikita.demo@example.com', topic: 'ProxyFarm', messages: messages([
      ['me', 'Установил систему на компьютер фермы. Где найти отпечаток оборудования для активации?', 15],
      ['support', 'Откройте раздел «Помощь» в панели фермы и скопируйте отпечаток оборудования.', 10],
    ]) },
    { id: 'sample20d', no: 1204, guest: true, email: 'olga.demo@example.com', topic: 'Другое', messages: messages([
      ['me', 'Здравствуйте! Можно сначала протестировать мобильный прокси перед покупкой?', 8],
    ]) },
    { id: 'sample20e', no: 1205, email: 'ivan.demo@example.com', topic: 'Замена и возврат', order: '590105', messages: messages([
      ['me', 'Нужна другая локация. Можно поменять город у действующего прокси?', 45],
      ['support', 'Здравствуйте! Напишите, какой город нужен — проверим доступность замены.', 35],
      ['me', 'Подойдёт Казань или Самара. Доступы лучше оставить прежними, если это возможно.', 6],
    ]) },
    { id: 'sample20f', no: 1206, email: 'anna.demo@example.com', topic: 'Партнёрам', messages: messages([
      ['me', 'Где посмотреть переходы по партнёрской ссылке и начисления за этот месяц?', 32],
      ['support', 'Откройте раздел «Партнёрам». Там доступны ваша ссылка и история начислений.', 22],
    ]) },
    { id: 'sample20g', no: 1207, email: 'pavel.demo@example.com', topic: 'Прокси не работает', order: '590107', messages: messages([
      ['me', 'В браузере всё работает, а приложение не подключается. Оно поддерживает HTTP и SOCKS5. Какие настройки лучше указать и нужно ли отдельно добавлять мой IP в разрешённые?', 3],
    ]) },
    { id: 'sample20h', no: 1208, email: 'elena.demo@example.com', topic: 'Оплата', order: '590108', closed: true, rate: 'yes', messages: messages([
      ['me', 'Подскажите, как продлить сразу несколько прокси?', 120],
      ['support', 'Выделите нужные прокси в списке и нажмите «Продлить». Срок можно выбрать для всех сразу.', 115],
      ['me', 'Получилось, спасибо за помощь!', 110],
    ]) },
  ];
}
