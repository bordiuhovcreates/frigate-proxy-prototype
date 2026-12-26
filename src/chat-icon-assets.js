import './chat-icon-assets.css';

// PNG владельца используются как маски, чтобы наследовать цвет и hover кнопки.
const base = new URL(/* @vite-ignore */ '../icons/chat/', import.meta.url);
const files = { attachment: 'attachment.png', microphone: 'microphone.png', trash: 'trash.png' };
export const chatIcon = name => `<span class="chat-asset-icon" style="--chat-icon:url('${new URL(files[name], base).href}')" aria-hidden="true"></span>`;
