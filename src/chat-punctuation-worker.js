import { Tokenizer } from '@huggingface/tokenizers';
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import runtimeUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: wasmUrl, mjs: runtimeUrl };
const base = new URL(/* @vite-ignore */ '../models/rupunct/', import.meta.url);
const marks = { PERIOD: '.', COMMA: ',', QUESTION: '?', TIRE: ' —', VOSKL: '!', DVOETOCHIE: ':', PERIODCOMMA: ';', DEFIS: '-', QUESTIONVOSKL: '?!', MNOGOTOCHIE: '…', O: '' };
const lowercaseWords = new Set('я мы вы он она оно они что чтобы если когда но и а или как где почему зачем который которая которые'.split(' '));
let loading;

async function load() {
  if (!loading) loading = (async () => {
    const get = async (name, binary = false) => {
      const response = await fetch(new URL(name, base));
      if (!response.ok) throw new Error('Не удалось загрузить обработку пунктуации');
      return binary ? response.arrayBuffer() : response.json();
    };
    const [json, tokenizerConfig, config, graph] = await Promise.all([
      get('tokenizer.json'), get('tokenizer_config.json'), get('config.json'), get('rupunct_small_int8.onnx', true),
    ]);
    const tokenizer = new Tokenizer(json, tokenizerConfig);
    const model = await ort.InferenceSession.create(new Uint8Array(graph), { executionProviders: ['wasm'] });
    return { tokenizer, config, model };
  })().catch(error => { loading = null; throw error; });
  return loading;
}

async function punctuate(source) {
  const { tokenizer, config, model } = await load();
  const words = source.trim().split(/\s+/).map(word => word.replace(/[,;:.!?…—]+$/u, '')).filter(word => word && !/^[,;:.!?…—-]+$/u.test(word));
  if (!words.length) return source;
  const labels = [];
  // Контекст вокруг фрагмента сохраняется, длинная надиктовка не обрезается.
  for (let start = 0; start < words.length; start += 96) {
    const from = Math.max(0, start - 12), until = Math.min(words.length, start + 108);
    const ids = [2], positions = [];
    for (let index = from; index < until; index++) {
      positions.push(ids.length);
      const encoded = tokenizer.encode(words[index].toLocaleLowerCase('ru-RU'), { add_special_tokens: false }).ids;
      ids.push(...(encoded.length > 16 ? [1] : encoded));
    }
    ids.push(3);
    const dims = [1, ids.length];
    const { logits } = await model.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), dims),
      attention_mask: new ort.Tensor('int64', BigInt64Array.from(ids, () => 1n), dims),
      token_type_ids: new ort.Tensor('int64', BigInt64Array.from(ids, () => 0n), dims),
    });
    const classes = logits.dims[2];
    for (let index = start; index < Math.min(words.length, start + 96); index++) {
      const at = positions[index - from] * classes;
      let best = 0;
      for (let label = 1; label < classes; label++) if (logits.data[at + label] > logits.data[at + best]) best = label;
      labels[index] = config.id2label[best];
    }
    logits.dispose();
  }
  let sentenceStart = true;
  const result = words.map((original, index) => {
    const label = labels[index];
    const markName = label.split('_').at(-1), mark = marks[markName] || '';
    const technical = /[\d@:/\\_=]|[A-ZА-ЯЁ]{2,}|[a-z][A-Z]/u.test(original);
    let word = original;
    if (!technical) {
      word = original.toLocaleLowerCase('ru-RU');
      if (label.startsWith('UPPER_TOTAL')) word = word.toLocaleUpperCase('ru-RU');
      else if (label.startsWith('UPPER')) word = word.replace(/^\p{L}/u, char => char.toLocaleUpperCase('ru-RU'));
      if (!sentenceStart && lowercaseWords.has(word.toLocaleLowerCase('ru-RU'))) word = word.toLocaleLowerCase('ru-RU');
      if (sentenceStart) word = word.replace(/^\p{L}/u, char => char.toLocaleUpperCase('ru-RU'));
    }
    sentenceStart = /[.!?…]/u.test(mark);
    return word + mark;
  }).join(' ');
  return /[.!?…]$/u.test(result) ? result : result.replace(/[,;:—-]+$/u, '') + '.';
}

let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
    try {
      const text = data.text === undefined ? (await load(), undefined) : await punctuate(data.text);
      self.postMessage({ id: data.id, text });
    } catch (error) {
      self.postMessage({ id: data.id, error: error.message });
    }
  });
};
