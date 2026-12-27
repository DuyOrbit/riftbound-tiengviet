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
    const t = setTimeout(finish, ANIM_CONFIG.ms(ANIM_CONFIG.champion.cutsceneMs));
  });
}

// --- GIAO TRANH 3 NHỊP (WEB ANIMATIONS API: LẤY ĐÀ 100ms -> LAO TỚI 200ms -> KHỰNG 80ms + RUNG + TRỞ VỀ) ---
function spawnDamagePop(x, y, dmgAmount) {
  if (STATE.reduceMotion || !dmgAmount) return;
  const el = document.createElement('div');
  el.className = 'vfx-dmg-pop';
  el.textContent = `-${dmgAmount}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);

  const dur = ANIM_CONFIG.ms(ANIM_CONFIG.combat.dmgPopMs);
  const anim = el.animate([
    { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
    { transform: 'translate(-50%, -75%) scale(1.45)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -105%) scale(1.0)', opacity: 1, offset: 0.55 },
    { transform: 'translate(-50%, -145%) scale(0.9)', opacity: 0 }
  ], { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
  anim.onfinish = () => el.remove();
}

function shatterUnitToTrash(fromEl, toSelector, color = '#ff2a6d') {
  return new Promise(resolve => {
    if (STATE.reduceMotion || !fromEl) { resolve(); return; }
    const canvas = document.getElementById('vfxCanvas');
    const toEl = document.querySelector(toSelector);
    if (!canvas || !toEl) { resolve(); return; }

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    const fr = fromEl.getBoundingClientRect();
    const tr = toEl.getBoundingClientRect();
    const sx = fr.left + fr.width / 2;
    const sy = fr.top + fr.height / 2;
    const tx = tr.left + tr.width / 2;
    const ty = tr.top + tr.height / 2;

    const shards = Array.from({ length: 14 }, (_, i) => {
      const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
      const spread = 26 + Math.random() * 44;
      return {
        bx: sx + Math.cos(ang) * spread,
        by: sy + Math.sin(ang) * spread,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI
      };
    });

    const dur = ANIM_CONFIG.ms(ANIM_CONFIG.combat.shatterMs);
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      shards.forEach(s => {
        // 0..0.38: bung mảnh ra; 0.38..1: bay gom về Mộ
        let x, y, alpha;
        if (t < 0.38) {
          const p = t / 0.38;
          x = sx + (s.bx - sx) * p;
          y = sy + (s.by - sy) * p;
          alpha = 1;
        } else {
          const p = (t - 0.38) / 0.62;
          const ease = p * p;
          x = s.bx + (tx - s.bx) * ease;
          y = s.by + (ty - s.by) * ease;
          alpha = 1 - p * 0.85;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(x, y);
        ctx.rotate(s.rot + t * 5);
        ctx.fillStyle = color;
        ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size);
        ctx.restore();
      });

      if (t < 1) requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });
}

async function playCombatStrikeSequence({ pDmg, aDmg }) {
  if (STATE.reduceMotion) { playSfx('combat'); return; }
  const cfg = ANIM_CONFIG.combat;
  const plWrap = document.getElementById('sdPlayerUnits');
  const aiWrap = document.getElementById('sdAiUnits');
  const modal = document.querySelector('#showdownModal .modal');
  if (!plWrap || !aiWrap) { playSfx('combat'); return; }

  const windup = ANIM_CONFIG.ms(cfg.windupMs);
  const lunge = ANIM_CONFIG.ms(cfg.lungeMs);
  const hitStop = ANIM_CONFIG.ms(cfg.hitStopMs);
  const recover = ANIM_CONFIG.ms(cfg.recoverMs);

  // Nhịp 1: Lấy đà (100ms)
  await Promise.all([
    plWrap.animate([{ transform: 'translateX(0) scale(1)' }, { transform: 'translateX(-14px) scale(0.96)' }], { duration: windup, easing: cfg.easingWindup, fill: 'forwards' }).finished,
    aiWrap.animate([{ transform: 'translateX(0) scale(1)' }, { transform: 'translateX(14px) scale(0.96)' }], { duration: windup, easing: cfg.easingWindup, fill: 'forwards' }).finished
  ]);

  // Nhịp 2: Lao tới va chạm (200ms)
  await Promise.all([
    plWrap.animate([{ transform: 'translateX(-14px) scale(0.96)' }, { transform: 'translateX(42px) scale(1.1)' }], { duration: lunge, easing: cfg.easingLunge, fill: 'forwards' }).finished,
    aiWrap.animate([{ transform: 'translateX(14px) scale(0.96)' }, { transform: 'translateX(-42px) scale(1.1)' }], { duration: lunge, easing: cfg.easingLunge, fill: 'forwards' }).finished
  ]);

  // ĐÚNG THỜI ĐIỂM VA CHẠM: phát âm thanh + bật số sát thương + khựng 80ms + rung!
  playSfx('combat');
  const pr = plWrap.getBoundingClientRect();
  const ar = aiWrap.getBoundingClientRect();
  if (pDmg > 0) spawnDamagePop(ar.left + ar.width / 2, ar.top + ar.height / 2, pDmg);
  if (aDmg > 0) spawnDamagePop(pr.left + pr.width / 2, pr.top + pr.height / 2, aDmg);

  if (modal) {
    modal.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-7px)' },
      { transform: 'translateX(7px)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(0)' }
    ], { duration: hitStop + 80, easing: 'ease-out' });
  }
  await new Promise(r => setTimeout(r, hitStop));

  // Nhịp 3: Trở về vị trí
  await Promise.all([
    plWrap.animate([{ transform: 'translateX(42px) scale(1.1)' }, { transform: 'translateX(0) scale(1)' }], { duration: recover, easing: cfg.easingRecover, fill: 'forwards' }).finished,
    aiWrap.animate([{ transform: 'translateX(-42px) scale(1.1)' }, { transform: 'translateX(0) scale(1)' }], { duration: recover, easing: cfg.easingRecover, fill: 'forwards' }).finished
  ]);
}
