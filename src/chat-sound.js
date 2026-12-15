// Звук о новом сообщении: у оператора — от клиента, у клиента — от поддержки. Браузер разрешает звук только после первого нажатия на странице,
// поэтому до него состояние — «blocked», и переключатель просит нажать.
// eager — сразу узнать, разрешён ли звук (админка); на сайте звук готовим только после первого нажатия
export function createChatSound({ key, onChange, eager = false }) {
  let on = true;
  try { on = localStorage.getItem(key) !== 'off'; } catch {}
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  const open = () => {
    if (ctx || !Ctx) return;
    ctx = new Ctx();
    ctx.addEventListener('statechange', onChange);
  };
  if (eager) open();
  const ready = () => ctx?.state === 'running';

  function tone(freq, at) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.5);
  }
  function play() {
    if (!on || !ready()) return false;
    tone(880, ctx.currentTime);
    tone(1175, ctx.currentTime + 0.16);
    return true;
  }

  const unlock = () => { open(); if (ctx && !ready()) ctx.resume().catch(() => {}); };
  ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, unlock, true));

  return {
    play,
    state: () => (!on ? 'off' : ready() ? 'on' : 'blocked'),
    // Включение сразу проигрывает образец: слышно, что громкость в порядке
    async toggle(next) {
      on = next;
      try { localStorage.setItem(key, on ? 'on' : 'off'); } catch {}
      if (on) open();
      if (on && ctx) {
        await ctx.resume().catch(() => {});
        play();
      }
      onChange();
    },
  };
}
