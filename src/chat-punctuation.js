// Обработка русского текста в отдельном Worker, без отправки его внешнему API.
let worker;
let ready;
let sequence = 0;
const requests = new Map();

function request(text) {
  if (!worker) {
    worker = new Worker(new URL('./chat-punctuation-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const pending = requests.get(data.id);
      if (!pending) return;
      requests.delete(data.id);
      data.error ? pending.reject(new Error(data.error)) : pending.resolve(data.text);
    };
    worker.onerror = () => {
      for (const pending of requests.values()) pending.reject(new Error('Не удалось запустить обработку пунктуации'));
      requests.clear();
      worker.terminate();
      worker = null;
      ready = null;
    };
  }
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    requests.set(id, { resolve, reject });
    worker.postMessage({ id, text });
  });
}
export function preparePunctuation() {
  if (!ready) ready = request().catch(error => { ready = null; throw error; });
  return ready;
}
export async function punctuateRussian(text) {
  if (!/\p{L}/u.test(text)) return text;
  await preparePunctuation();
  return request(text);
}
