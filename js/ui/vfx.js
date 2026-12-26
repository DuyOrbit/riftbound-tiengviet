// js/ui/vfx.js — Âm thanh Web Audio & Hiệu ứng hình ảnh (Banner, Popup, Ghost Fly, AI Arrow, Champion Cutscene)

let audioCtx = null;
function playSfx(type) {
  if (!STATE.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'play') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now); osc.stop(now + 0.14);
    } else if (type === 'move') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now); osc.stop(now + 0.36);
    } else if (type === 'combat') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now); osc.stop(now + 0.25);
    } else if (type === 'turn') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(587, now + 0.15);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'draw') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'exhaust') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now); osc.stop(now + 0.11);
    } else if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.12);
      osc.frequency.setValueAtTime(783.99, now + 0.24);
      osc.frequency.setValueAtTime(1046.5, now + 0.36);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now); osc.stop(now + 0.65);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now); osc.stop(now + 0.16);
    }
  } catch (e) {}
}

function showVfxBanner(text) {
  const el = document.getElementById('vfxBanner');
  const txt = document.getElementById('vfxBannerText');
  if (!el || !txt) return;
  txt.textContent = text;
  el.classList.remove('hidden');
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.classList.add('hidden'), 260);
  }, 950);
}

function spawnVfxFloat(text, color = 'gold') {
  const layer = document.getElementById('vfxLayer');
  if (!layer) return;
  const div = document.createElement('div');
  div.className = `vfx-float ${color}`;
  div.textContent = text;
  layer.appendChild(div);
  setTimeout(() => div.remove(), 1300);
}

function flyGhostCard(imgUrl, fromElOrSel, toElOrSel, durationMs = 450, grayscale = false) {
  return new Promise(resolve => {
    if (STATE.reduceMotion || !imgUrl) { resolve(); return; }
    const fromEl = typeof fromElOrSel === 'string' ? document.querySelector(fromElOrSel) : fromElOrSel;
    const toEl = typeof toElOrSel === 'string' ? document.querySelector(toElOrSel) : toElOrSel;
    if (!fromEl || !toEl) { resolve(); return; }

    const fr = fromEl.getBoundingClientRect();
    const tr = toEl.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'vfx-ghost';
    ghost.style.left = `${fr.left}px`;
    ghost.style.top = `${fr.top}px`;
    if (grayscale) ghost.style.filter = 'grayscale(1)';
    ghost.innerHTML = `<img src="${imgUrl}" alt="" />`;
    document.body.appendChild(ghost);

    void ghost.offsetWidth;
    const dx = tr.left - fr.left;
    const dy = tr.top - fr.top;
    ghost.style.transition = `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${durationMs}ms ease`;
    ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.45)`;
    ghost.style.opacity = '0.15';

    setTimeout(() => {
      ghost.remove();
      resolve();
    }, durationMs + 30);
  });
}

function flashBattlefield(bfIndex) {
  if (STATE.reduceMotion) return;
  const el = document.querySelector(`#battlefieldsRow .battlefield-card:nth-child(${bfIndex + 1})`);
  if (!el) return;
  el.classList.remove('anim-bf-flash');
  void el.offsetWidth;
  el.classList.add('anim-bf-flash');
}

function showAiArrow(fromElOrSel, toElOrSel) {
  if (STATE.reduceMotion) return;
  const fromEl = typeof fromElOrSel === 'string' ? document.querySelector(fromElOrSel) : fromElOrSel;
  const toEl = typeof toElOrSel === 'string' ? document.querySelector(toElOrSel) : toElOrSel;
  const svg = document.getElementById('aiArrowSvg');
  const path = document.getElementById('aiArrowPath');
  if (!fromEl || !toEl || !svg || !path) return;

  const fr = fromEl.getBoundingClientRect();
  const tr = toEl.getBoundingClientRect();
  const x1 = fr.left + fr.width / 2;
  const y1 = fr.top + fr.height / 2;
  const x2 = tr.left + tr.width / 2;
  const y2 = tr.top + tr.height / 2;
  const cx = (x1 + x2) / 2 + 40;
  const cy = (y1 + y2) / 2 - 20;

  path.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
  svg.classList.remove('hidden');
}

function hideAiArrow() {
  const svg = document.getElementById('aiArrowSvg');
  if (svg) svg.classList.add('hidden');
}

function showChampionCutscene(champ) {
  return new Promise(resolve => {
    if (STATE.reduceMotion || !champ) { resolve(); return; }
    const overlay = document.getElementById('champCutscene');
    const img = document.getElementById('champCutsceneImg');
    const title = document.getElementById('champCutsceneTitle');
    if (!overlay || !img) { resolve(); return; }

    img.src = champ.imageUrl;
    title.textContent = `👑 ${champ.name.toUpperCase()} XUẤT TRẬN!`;
    overlay.classList.remove('hidden');

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      overlay.removeEventListener('click', finish);
      clearTimeout(t);
      overlay.classList.add('hidden');
      resolve();
    };
    overlay.addEventListener('click', finish);
    const t = setTimeout(finish, 1000);
  });
}
