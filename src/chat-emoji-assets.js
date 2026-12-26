import groups from './chat-emoji-data.js';

// И /src в dev, и /assets в сборке находятся на один уровень ниже корня сайта.
const base = new URL(/* @vite-ignore */ '../emoji/twemoji/', import.meta.url);
export const emojiCode = (emoji) => [...(emoji.includes('\u200d') ? emoji : emoji.replace(/\ufe0f/g, ''))].map((char) => char.codePointAt(0).toString(16)).join('-');
export const emojiAsset = (emoji) => new URL(`${emojiCode(emoji)}.svg`, base).href;
const escape = (text) => String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
const choices = [...new Set(groups.flatMap((group) => group.items.map((item) => item.emoji)))].sort((a, b) => b.length - a.length);
const pattern = new RegExp(choices.map((emoji) => emoji.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu');
export const emojiHtml = (text) => escape(text).replace(pattern, (emoji) => `<img class="ce-inline" src="${emojiAsset(emoji)}" alt="${emoji}" draggable="false">`);
