// Riftbound Tiếng Việt — Giao Diện & Điều Khiển Trận Đấu (dùng logic từ engine.js)

let uidCounter = 1;
const nextUid = () => `u_${uidCounter++}`;

const STATE = {
  mode: 'ai', // 'ai' | 'pvp' | 'tutorial' | 'online'
  winPoints: 8,
  secondPlayer: 'ai',
  lobbyP1Deck: 'seraphine_starter',
  lobbyP1ChampId: null,
  lobbyP2Deck: 'leesin',
  lobbyBf1: 'unl-218-219',
  lobbyBf2: 'ogn-279-298',
  turn: 1,
  activePlayer: 'player',
  phase: 'ACTION',
  gameOver: false,
  selectedUnitUid: null,
  selectedUnitUids: [],
  pendingCardTarget: null,
  showdown: null,
  battlefields: [],
  player: null,
  ai: null,
  history: [], // For Rewind (Hoàn Tác)
  soundEnabled: true,
  animating: false,
  reduceMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  tutorial: {
    active: false,
    lessonId: 1,
    stepIdx: 0,
    showingExplain: false,
    step: 0
  }
};

function isHumanTurn() {
  if (STATE.mode === 'online') {
    return (ONLINE.role === 'host' && STATE.activePlayer === 'player') ||
           (ONLINE.role === 'guest' && STATE.activePlayer === 'ai');
  }
  return STATE.activePlayer === 'player' || STATE.mode === 'pvp';
}

function getActiveHumanKey() {
  if (STATE.mode === 'online') return ONLINE.role === 'guest' ? 'ai' : 'player';
  return STATE.mode === 'pvp' ? STATE.activePlayer : 'player';
}

function getOpponentOf(who) {
  return who === 'player' ? 'ai' : 'player';
}

// --- OFFICIAL-STYLE RIFTBOUND SVG ICONS ---
const RB_ICONS = {
  energy: `<span class="rb-ico" title="Năng Lượng (Energy)"><svg viewBox="0 0 24 24" fill="none"><polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#0d1e38" stroke="#c89b3c" stroke-width="2.2"/><circle cx="12" cy="12" r="4" fill="#0ac8b9"/></svg></span>`,
  might: `<span class="rb-ico" title="Sức Mạnh (Might)"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2L20 12L12 22L4 12L12 2Z" fill="#e84057" stroke="#f0e6d2" stroke-width="1.8"/><path d="M12 6V18M8 12H16" stroke="#fff" stroke-width="1.8"/></svg></span>`,
  exhaust: `<span class="rb-ico" title="Kiệt Sức (Exhaust)"><svg viewBox="0 0 24 24" fill="none"><path d="M17 7A7 7 0 1 0 19 14" stroke="#f1c40f" stroke-width="2.2" stroke-linecap="round"/><polygon points="19,4 21,10 15,8" fill="#f1c40f"/></svg></span>`
};

function formatRiftText(str) {
  if (!str) return '';
  return str
    .replace(/:rb_energy_(\d+):/g, `<span class="rb-badge-energy">${RB_ICONS.energy}$1</span>`)
    .replace(/:rb_might:/g, RB_ICONS.might)
    .replace(/:rb_exhaust:/g, RB_ICONS.exhaust)
    .replace(/:rb_rune_([a-z]+):/g, (_, d) => `<strong style="color:#c89b3c;">[${d.toUpperCase()}]</strong>`);
}

// --- LOAD RULES.VI.JSON FOR "VÌ SAO?" ---
let RULES_VI = {
  CHANNEL_NORMAL: { title: 'Khai Thông Cổ Ngữ (Channel)', rule: 'Mỗi lượt ở Giai đoạn C, bạn tự động lật thêm 2 Cổ Ngữ Sẵn Sàng.' },
  CHANNEL_SECOND: { title: 'Ưu tiên người đi sau (3 Cổ Ngữ)', rule: 'Người đi sau được lật 3 Cổ Ngữ ở lượt đầu tiên thay vì 2.' },
  HOLD_SCORE: { title: 'Điểm Giữ Vững (Hold)', rule: 'Đầu lượt, mỗi Chiến Trường bạn kiểm soát và còn quân đứng giữ cho +1 Điểm.' },
  CONQUER_SCORE: { title: 'Điểm Chinh Phục (Conquer)', rule: 'Chiếm Chiến Trường trống hoặc thắng Giao Tranh tại đó cho +1 Điểm ngay.' },
  FINAL_POINT_DRAW: { title: 'Luật Điểm Cuối bằng Conquer', rule: 'Điểm cuối bằng Conquer chỉ tính nếu lượt đó đã ghi điểm mọi Chiến Trường còn lại; nếu không thì rút 1 lá.' },
  PLAY_UNIT: { title: 'Triệu hồi Đơn vị', rule: 'Đơn vị mới ra sân vào Căn Cứ trong trạng thái Kiệt Sức (xoay 90°).' },
  ACCELERATE_PAID: { title: 'Tăng Tốc (Accelerate)', rule: 'Trả thêm Energy + Power (recycle Cổ Ngữ) để đơn vị vào sân Sẵn Sàng ngay.' },
  ACCELERATE_SKIPPED: { title: 'Triệu hồi thường', rule: 'Không trả thêm Accelerate nên đơn vị vào sân xoay ngang 90°.' },
  PLAY_CHAMPION: { title: 'Tướng Chủ Lực (Chosen Champion)', rule: 'Triệu hồi Tướng Chủ Lực từ khu riêng khi đủ Energy và Power.' },
  MOVE_TO_BF: { title: 'Di chuyển ra Chiến Trường', rule: 'Xoay ngang 90° đơn vị Sẵn Sàng để đưa ra Chiến Trường tranh điểm.' },
  MOVE_NEED_GANKING: { title: 'Luật Ganking', rule: 'Chỉ quân có [Ganking] mới được đi thẳng giữa 2 Chiến Trường.' },
  SHOWDOWN_TRADE: { title: 'Giao Tranh & Trade bài', rule: 'Hai bên gây sát thương đồng thời bằng tổng Might (+Assault/+Shield). Tank nhận sát thương trước.' },
  BURN_OUT: { title: 'Hết Bài (Burn Out)', rule: 'Hết Bộ Bài Chính phải rút bài -> đối thủ +1 điểm, xào Mộ lại thành Bộ Bài.' }
};

fetch('rules.vi.json').then(r => r.json()).then(d => { RULES_VI = { ...RULES_VI, ...d }; }).catch(() => {});

function openWhyModal(whyCtx) {
  if (!whyCtx) return;
  const r = RULES_VI[whyCtx.code] || { title: 'Luật Riftbound TCG', rule: 'Hành động được xử lý theo Core Rules của Riftbound.' };
  document.getElementById('whyHappened').textContent = whyCtx.happened || '';
  document.getElementById('whyRuleTitle').textContent = `📖 ${r.title}`;
  document.getElementById('whyRuleDesc').textContent = r.rule;
  document.getElementById('whyExample').textContent = whyCtx.example || whyCtx.happened || '';
  document.getElementById('whyModal').classList.remove('hidden');
}

let currentAiStepWhy = null;
function showAiStep({ title, desc, imgUrl, highlightSelector, whyCtx }) {
  return new Promise(resolve => {
    const box = document.getElementById('aiStepBox');
    const img = document.getElementById('aiStepImg');
    const nextBtn = document.getElementById('btnAiStepNext');
    clearTutorialHighlights();
    if (highlightSelector) {
      const el = document.querySelector(highlightSelector);
      if (el) el.classList.add('tut-highlight');
    }

    document.getElementById('aiStepTitle').textContent = title;
    document.getElementById('aiStepDesc').textContent = desc;
    currentAiStepWhy = whyCtx || null;
    document.getElementById('btnAiStepWhy').style.display = whyCtx ? 'inline-block' : 'none';

    if (imgUrl) {
      img.src = imgUrl;
      img.classList.remove('hidden');
    } else {
      img.classList.add('hidden');
    }

    box.classList.remove('hidden');
    const speed = document.getElementById('aiSpeedSelect')?.value || 'step';

    const finish = () => {
      nextBtn.removeEventListener('click', finish);
      clearTimeout(timer);
      box.classList.add('hidden');
      clearTutorialHighlights();
      resolve();
    };

    let timer = null;
    nextBtn.addEventListener('click', finish);
    if (speed === 'slow') {
      nextBtn.textContent = 'Tiếp (tự chạy 2.5s) ➔';
      timer = setTimeout(finish, 2500);
    } else if (speed === 'med') {
      nextBtn.textContent = 'Tiếp (tự chạy 1.2s) ➔';
      timer = setTimeout(finish, 1200);
    } else {
      nextBtn.textContent = 'Tiếp ➔';
    }
  });
}

function showAiSummaryModal(items) {
  return new Promise(resolve => {
    if (!items || items.length === 0) { resolve(); return; }
    const list = document.getElementById('aiSummaryList');
    list.innerHTML = '';
    items.forEach(item => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = item.text;
      li.appendChild(span);
      if (item.whyCtx) {
        const btn = document.createElement('button');
        btn.className = 'log-why-btn';
        btn.textContent = '❓ Vì sao?';
        btn.addEventListener('click', () => openWhyModal(item.whyCtx));
        li.appendChild(btn);
      }
      list.appendChild(li);
    });
    const modal = document.getElementById('aiSummaryModal');
    const closeBtn = document.getElementById('btnCloseAiSummary');
    modal.classList.remove('hidden');
    const done = () => {
      closeBtn.removeEventListener('click', done);
      modal.classList.add('hidden');
      resolve();
    };
    closeBtn.addEventListener('click', done);
  });
}

function askAccelerateChoice(card) {
  return new Promise(resolve => {
    const ac = card.accelerateCost;
    const pwrStr = Object.entries(ac.power || {}).map(([d, n]) => `${n} Power ${d.toUpperCase()}`).join(', ');
    document.getElementById('accelDesc').innerHTML =
      `Lá <strong>${card.name}</strong> có kỹ năng <strong>[Accelerate]</strong>.<br/>` +
      `Chi phí gốc: <strong>${card.cost} Energy</strong>. Trả thêm <strong>+${ac.energy} Energy &amp; ${pwrStr}</strong> (recycle Cổ Ngữ) để vào sân <strong>Sẵn Sàng ngay</strong>?`;
    const modal = document.getElementById('accelModal');
    const btnYes = document.getElementById('btnAccelYes');
    const btnNo = document.getElementById('btnAccelNo');
    const forceAccel = STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'playChampAccel';
    btnNo.classList.toggle('hidden', forceAccel);
    btnNo.disabled = forceAccel;
    modal.classList.remove('hidden');

    const cleanup = (val) => {
      btnYes.removeEventListener('click', onYes);
      btnNo.removeEventListener('click', onNo);
      modal.classList.add('hidden');
      resolve(val);
    };
    const onYes = () => cleanup(true);
    const onNo = () => cleanup(false);
    btnYes.addEventListener('click', onYes);
    btnNo.addEventListener('click', onNo);
  });
}

// --- PHẦN 3: KÉO THẢ LÁ BÀI (DRAG & DROP) ---
const DRAG_STATE = {
  kind: null, // 'hand' | 'unit'
  uid: null,
  cardId: null
};

function clearDropHighlights() {
  document.querySelectorAll('.drop-valid, .drop-hover').forEach(el => {
    el.classList.remove('drop-valid', 'drop-hover');
  });
}

function initDropZones() {
  const baseMat = document.getElementById('playerBaseMat');
  if (baseMat && !baseMat.dataset.dropBound) {
    baseMat.dataset.dropBound = '1';
    baseMat.addEventListener('dragover', (e) => {
      if (DRAG_STATE.kind === 'hand' || DRAG_STATE.kind === 'unit') {
        e.preventDefault();
        baseMat.classList.add('drop-hover');
      }
    });
    baseMat.addEventListener('dragleave', () => baseMat.classList.remove('drop-hover'));
    baseMat.addEventListener('drop', (e) => {
      e.preventDefault();
      clearDropHighlights();
      if (DRAG_STATE.kind === 'hand' && DRAG_STATE.uid) {
        onHandCardClick(DRAG_STATE.uid);
      } else if (DRAG_STATE.kind === 'unit' && DRAG_STATE.uid) {
        const actor = getActiveHumanKey();
        const res = RiftEngine.moveUnitToBase(STATE, actor, DRAG_STATE.uid);
        if (res.moved) {
          addLog(`↩️ Đưa ${res.unit.name} quay về Căn Cứ (xoay ngang 90°).`, actor === 'player' ? 'log-player' : 'log-ai');
          playSfx('move');
          render();
        }
      }
      DRAG_STATE.kind = null;
      DRAG_STATE.uid = null;
    });
  }
}

function bindBattlefieldDrop(bfEl, bfIndex) {
  bfEl.addEventListener('dragover', (e) => {
    if (DRAG_STATE.kind === 'unit') {
      e.preventDefault();
      bfEl.classList.add('drop-hover');
    }
  });
  bfEl.addEventListener('dragleave', () => bfEl.classList.remove('drop-hover'));
  bfEl.addEventListener('drop', (e) => {
    e.preventDefault();
    clearDropHighlights();
    if (DRAG_STATE.kind === 'unit' && DRAG_STATE.uid) {
      STATE.selectedUnitUid = DRAG_STATE.uid;
      onBattlefieldClick(bfIndex);
    }
    DRAG_STATE.kind = null;
    DRAG_STATE.uid = null;
  });
}

// --- BƯỚC 2 & 3: HÀNG ĐỢI HIỆU ỨNG, GHOST FLY, AI ARROW, CHAMPION CUTSCENE ---
async function runLockedAnim(fn) {
  if (STATE.animating) return;
  STATE.animating = true;
  try {
    await fn();
  } finally {
    STATE.animating = false;
  }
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

// (VFX & Audio đã tách sang js/ui/vfx.js)

function promptPlayerReaction(triggerDesc) {
  return new Promise(resolve => {
    const mode = document.getElementById('reactionModeSelect')?.value || 'auto';
    if (mode === 'off' || STATE.mode === 'pvp' || STATE.mode === 'online') { resolve(); return; }

    const usable = RiftEngine.getUsableActions(STATE, 'player', 'CHAIN_RESPONSE');
    const reactCards = STATE.player.hand.filter(c => usable.hand[c.uid]?.usable);

    if (mode === 'auto' && reactCards.length === 0) { resolve(); return; }

    const modal = document.getElementById('reactionPromptModal');
    const descEl = document.getElementById('rpDesc');
    const btnsEl = document.getElementById('rpButtons');
    const passBtn = document.getElementById('btnRpPass');

    descEl.textContent = reactCards.length > 0
      ? `${triggerDesc} — Bạn có ${reactCards.length} lá [Reaction] dùng được ngay!`
      : `${triggerDesc} — Bạn đang bật "Luôn hỏi", nhưng hiện không có lá [Reaction] nào đủ điều kiện.`;

    btnsEl.innerHTML = '';
    const finish = () => {
      passBtn.removeEventListener('click', finish);
      modal.classList.add('hidden');
      resolve();
    };

    reactCards.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-gold';
      btn.innerHTML = `⚡ Dùng ${c.name} <span class="rb-badge-energy">${RB_ICONS.energy}${c.cost}</span>`;
      btn.addEventListener('click', () => {
        if (!spendEnergy(STATE.player, c.cost, c.powerCost || {})) return;
        STATE.player.trash.push(c);
        STATE.player.hand = STATE.player.hand.filter(x => x.uid !== c.uid);
        addLog(`⚡ Bạn phản ứng bằng ${c.name}!`, 'log-player', {
          code: 'WRONG_TIMING_CHAIN',
          happened: `Bạn dùng lá [Reaction] ${c.name} để phản ứng với nước đi của máy.`,
          example: `Trong Closed State, lá [Reaction] ${c.name} tốn ${c.cost} Energy được phép kích hoạt ngay trên Chuỗi (Chain).`
        });
        playSfx('play');
        render();
        finish();
      });
      btnsEl.appendChild(btn);
    });

    passBtn.addEventListener('click', finish);
    modal.classList.remove('hidden');
  });
}

function triggerSmartHint() {
  if (STATE.activePlayer !== 'player' || STATE.phase !== 'ACTION' || STATE.gameOver) return;
  clearTutorialHighlights();
  const p = STATE.player;
  const usable = RiftEngine.getUsableActions(STATE, 'player', 'MAIN_OPEN');

  const readyUnit = p.base.find(u => usable.units[u.uid]?.usable);
  if (readyUnit) {
    const el = document.querySelector('#playerBaseUnits .card.glow-green');
    if (el) el.classList.add('tut-highlight');
    setCoach(`✨ Gợi ý: Nhấn vào "${readyUnit.name}" đang phát sáng xanh ở Căn Cứ rồi nhấn vào Chiến Trường để Chinh Phục (+1 điểm)!`);
    playSfx('play');
    return;
  }

  if (usable.champion.usable) {
    const el = document.getElementById('playerChampSlot');
    if (el) el.classList.add('tut-highlight');
    setCoach(`✨ Gợi ý: ${usable.champion.reasonText}`);
    playSfx('play');
    return;
  }

  const playableCard = p.hand.find(c => usable.hand[c.uid]?.usable);
  if (playableCard) {
    const el = document.querySelector(`#playerHand .card[data-card-id="${playableCard.id}"]`);
    if (el) el.classList.add('tut-highlight');
    setCoach(`✨ Gợi ý: Hãy nhấn vào lá "${playableCard.name}" đang phát sáng xanh trên tay để đánh ra!`);
    playSfx('play');
    return;
  }

  const endBtn = document.getElementById('btnEndTurn');
  if (endBtn) endBtn.classList.add('tut-highlight');
  setCoach('✨ Gợi ý: Bạn đã hết nước đi khả dụng. Hãy nhấn "KẾT THÚC LƯỢT" để sang lượt đối thủ!');
  playSfx('turn');
}

const TUTORIAL_STEPS = [
  {
    step: 1,
    title: 'Chào mừng đến với Bàn Đấu Riftbound!',
    desc: 'Bên trái là Thanh Điểm Chiến Thắng (0→8). Ở giữa là 2 Chiến Trường. Bên dưới là Cổ Ngữ (tài nguyên) và Bài Trên Tay. Nhấn "Tiếp Tục" để bắt đầu nước đi đầu tiên!',
    highlight: '#scoreTrackCol',
    showNext: true
  },
  {
    step: 2,
    title: 'Triệu hồi Đơn vị Tăng Tốc (Accelerate)',
    desc: 'Bạn đang có 2 Năng Lượng sẵn sàng. Hãy nhấn vào lá "Legion Rearguard" (chi phí 2 Năng Lượng) đang phát sáng vàng trên tay để triệu hồi vào Căn Cứ!',
    highlight: '.card[data-card-id="ogn-010-298"]',
    showNext: false
  },
  {
    step: 3,
    title: 'Di chuyển & Chinh Phục (Conquer +1 điểm)',
    desc: 'Legion Rearguard có Tăng Tốc nên Sẵn Sàng ngay! Hãy nhấn vào nó ở Căn Cứ, rồi nhấn vào CHIẾN TRƯỜNG BÊN TRÁI để chiếm cứ điểm và nhận +1 Điểm!',
    highlight: '#playerBaseMat',
    showNext: false
  },
  {
    step: 4,
    title: 'Kết Thúc Lượt & Học Cơ Chế Giữ Vững (Hold)',
    desc: 'Tuyệt vời! Bạn vừa nhận +1 điểm Chinh Phục. Giờ hãy nhấn "KẾT THÚC LƯỢT" ở góc phải dưới. Đầu lượt sau bạn sẽ tự động nhận thêm +1 điểm Giữ Vững (Hold) và 2 Cổ Ngữ mới!',
    highlight: '#btnEndTurn',
    showNext: false
  },
  {
    step: 5,
    title: 'Triệu hồi Tướng Chủ Lực (Chosen Champion)',
    desc: 'Đầu lượt 2 bạn đã nhận +1 điểm Hold và có 4 Năng Lượng! Hãy nhấn vào lá Tướng Chủ Lực JINX ở góc trái dưới để triệu hồi ra sân (chi phí 3 Năng Lượng)!',
    highlight: '#playerChampSlot',
    showNext: false
  },
  {
    step: 6,
    title: 'Giao Tranh (Showdown) & Phép Phản Ứng',
    desc: 'Jinx có Tăng Tốc! Hãy nhấn vào Jinx ở Căn Cứ rồi nhấn vào Chiến Trường đang có lính AI (hoặc Chiến Trường bên phải). Trong cửa sổ Showdown, hãy dùng phép "Cleave" (+3 Sức Mạnh) rồi Giải Quyết!',
    highlight: '#playerBaseMat',
    showNext: false
  },
  {
    step: 7,
    title: '🎉 Hoàn Thành Tutorial — Bạn Đã Sẵn Sàng Thực Chiến!',
    desc: 'Bạn đã nắm trọn luật chơi Riftbound (ABCD, Cổ Ngữ, Chinh Phục, Giữ Vững, Tướng Chủ Lực, Showdown & Phản Ứng). Hãy nhấn "Tiếp Tục" để đánh tự do tới 8 điểm chiến thắng!',
    highlight: null,
    showNext: true
  }
];

// --- HELPERS ---
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMainDeck(deckDef) {
  const list = [];
  for (const c of deckDef.cards) {
    for (let i = 0; i < (c.copies || 2); i++) {
      list.push({ ...c, uid: nextUid() });
    }
  }
  return shuffle(list);
}

function buildRuneDeck(domains) {
  const runes = [];
  for (let i = 0; i < 12; i++) {
    const d = domains[i % domains.length];
    runes.push({ uid: nextUid(), domain: d, exhausted: false });
  }
  return shuffle(runes);
}

function createPlayerState(deckDef) {
  return {
    deckDef,
    points: 0,
    mainDeck: buildMainDeck(deckDef),
    runeDeck: buildRuneDeck(deckDef.domains),
    runes: [],
    hand: [],
    base: [],
    trash: [],
    champion: { ...deckDef.champion, uid: nextUid(), inZone: true },
    conqueredThisTurn: {},
    scoredBattlefieldsThisTurn: {}
  };
}

function saveSnapshot() {
  if (STATE.activePlayer !== 'player') return;
  const snap = JSON.stringify({
    turn: STATE.turn,
    player: STATE.player,
    ai: STATE.ai,
    battlefields: STATE.battlefields
  });
  STATE.history.push(snap);
  if (STATE.history.length > 15) STATE.history.shift();
}

function rewindTurn() {
  if (STATE.history.length === 0 || STATE.activePlayer !== 'player' || STATE.showdown) {
    setCoach('ℹ️ Không có nước đi nào trước đó để Hoàn Tác.');
    return;
  }
  const snap = JSON.parse(STATE.history.pop());
  STATE.turn = snap.turn;
  STATE.player = snap.player;
  STATE.ai = snap.ai;
  STATE.battlefields = snap.battlefields;
  STATE.selectedUnitUid = null;
  STATE.pendingCardTarget = null;
  addLog('↩️ Đã Hoàn Tác (Rewind) về trạng thái trước đó.', 'log-player');
  render();
}

function getReadyRuneCount(p) {
  return p.runes.filter(r => !r.exhausted).length;
}

function spendEnergy(p, cost, powerCost = {}) {
  const res = RiftEngine.payCost(p, cost, powerCost);
  return res.ok;
}

function drawCards(who, count) {
  for (let i = 0; i < count; i++) {
    const res = RiftEngine.drawCardWithBurnOut(STATE, who);
    if (res.burnOut) {
      const oppLabel = who === 'player' ? (STATE.mode === 'pvp' ? 'Người Chơi 2' : 'AI') : 'Bạn';
      addLog(`🔥 Burn Out (Hết bài)! ${oppLabel} nhận +1 điểm, Mộ được xào lại thành Bộ Bài.`, 'log-score');
      checkWin();
    }
  }
}

// Khóa toàn bộ thao tác không thuộc bước đang dạy trong Tutorial 5 bài
function isTutorialActionAllowed(action, payload) {
  if (!STATE.tutorial.active) return true;
  if (STATE.tutorial.showingExplain) return false;
  const step = getCurrentTutorialStep();
  if (!step) return true;
  const ex = step.expect;
  if (ex.action === 'handCard') return action === 'handCard' && payload === ex.cardId;
  if (ex.action === 'clickBf') return action === 'selectUnit' || (action === 'clickBf' && payload === ex.bfIndex);
  if (ex.action === 'endTurn') return action === 'endTurn';
  if (ex.action === 'playChampAccel') return action === 'playChamp';
  if (ex.action === 'sdResolve' || ex.action === 'sdResolveWithCleave') return action === 'sdReaction' || action === 'sdResolve';
  if (ex.action === 'sdResolveWin8') return action === 'selectUnit' || (action === 'clickBf' && payload === 1) || action === 'sdResolve';
  return true;
}

function addLog(text, type = '', whyCtx = null) {
  const list = document.getElementById('logList');
  if (!list) return;
  const now = new Date();
  const ts = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  const div = document.createElement('div');
  div.className = `log-entry ${type}`;
  const span = document.createElement('span');
  span.innerHTML = `<small style="color:#6c82a3;margin-right:5px;">${ts}</small>${text}`;
  div.appendChild(span);
  if (whyCtx) {
    const btn = document.createElement('button');
    btn.className = 'log-why-btn';
    btn.textContent = 'Vì sao?';
    btn.addEventListener('click', () => openWhyModal(whyCtx));
    div.appendChild(btn);
  }
  list.prepend(div);
}

function setCoach(msg) {
  const el = document.getElementById('coachText');
  if (el) el.textContent = msg;
}

function setPhase(phase) {
  STATE.phase = phase;
  document.querySelectorAll('.phase-step').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.phase === phase);
  });
}

// --- 5-LESSON TUTORIAL CONTROLLER ---
function openTutorialPicker() {
  const modal = document.getElementById('tutPickerModal');
  const list = document.getElementById('tutLessonList');
  const prog = RiftTutorial.loadProgress();
  list.innerHTML = '';
  RiftTutorial.LESSONS.forEach(lesson => {
    const done = Boolean(prog[lesson.id]);
    const div = document.createElement('div');
    div.className = `tut-lesson-item ${done ? 'done' : ''}`;
    div.innerHTML = `
      <div>
        <h4>${done ? '✅ ' : ''}${lesson.title}</h4>
        <p>${lesson.summary}</p>
      </div>
      <button class="btn ${done ? 'btn-outline' : 'btn-gold'} btn-sm">${done ? 'Chơi lại' : 'Bắt đầu ➔'}</button>
    `;
    div.addEventListener('click', () => {
      modal.classList.add('hidden');
      startTutorialLesson(lesson.id);
    });
    list.appendChild(div);
  });
  modal.classList.remove('hidden');
}

function getCardTemplate(deckId, cardId) {
  const d = STARTER_DECKS.find(x => x.id === deckId) || STARTER_DECKS[0];
  if (d.champion.id === cardId) return { ...d.champion };
  return { ...(d.cards.find(c => c.id === cardId) || d.cards[0]) };
}

function startTutorialLesson(lessonId) {
  const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
  const leeDeck = STARTER_DECKS.find(d => d.id === 'leesin');

  STATE.mode = 'tutorial';
  STATE.winPoints = 8;
  STATE.turn = 1;
  STATE.activePlayer = 'player';
  STATE.phase = 'ACTION';
  STATE.gameOver = false;
  STATE.selectedUnitUid = null;
  STATE.pendingCardTarget = null;
  STATE.showdown = null;
  STATE.history = [];
  STATE.tutorial = { active: true, lessonId, stepIdx: 0, showingExplain: false, step: 0 };

  STATE.player = createPlayerState(jinxDeck);
  STATE.ai = createPlayerState(leeDeck);
  STATE.player.hand = [];
  STATE.player.runes = [];
  STATE.player.base = [];
  STATE.ai.hand = [];
  STATE.ai.runes = [];
  STATE.ai.base = [];

  // Tắt hiệu ứng chiến trường trong Tutorial!
  STATE.battlefields = [
    { id: 'tut_bf_left', enName: 'Left Battlefield', name: 'Chiến Trường Trái', imageUrl: BATTLEFIELDS_POOL[0].imageUrl, effectText: '(Tutorial: Đã tắt hiệu ứng Chiến Trường)', owner: null, playerUnits: [], aiUnits: [] },
    { id: 'tut_bf_right', enName: 'Right Battlefield', name: 'Chiến Trường Phải', imageUrl: BATTLEFIELDS_POOL[1].imageUrl, effectText: '(Tutorial: Đã tắt hiệu ứng Chiến Trường)', owner: null, playerUnits: [], aiUnits: [] }
  ];

  const makeRune = (dom) => ({ uid: nextUid(), domain: dom, exhausted: false });
  const poro = () => ({ ...getCardTemplate('jinx', 'ogn-013-298'), uid: nextUid(), exhausted: false, damage: 0 });
  const stalwart = () => ({ ...getCardTemplate('leesin', 'ogn-052-298'), uid: nextUid(), exhausted: false, damage: 0 });
  const rearguard = () => ({ ...getCardTemplate('jinx', 'ogn-010-298'), uid: nextUid(), exhausted: false, damage: 0 });
  const cleave = () => ({ ...getCardTemplate('jinx', 'ogn-004-298'), uid: nextUid() });
  const jinxUnit = () => ({ ...getCardTemplate('jinx', 'ogn-030-298'), uid: nextUid(), exhausted: false, damage: 0 });

  if (lessonId === 1) {
    STATE.player.runes = [makeRune('fury'), makeRune('chaos')];
    STATE.player.hand = [poro()];
  } else if (lessonId === 2) {
    STATE.player.runes = [makeRune('fury'), makeRune('chaos')];
    STATE.player.base = [poro()];
  } else if (lessonId === 3) {
    STATE.player.runes = [makeRune('fury'), makeRune('chaos')];
    STATE.player.base = [jinxUnit()];
    STATE.battlefields[0].aiUnits = [stalwart()];
    STATE.battlefields[0].owner = 'ai';
  } else if (lessonId === 4) {
    STATE.ai.points = 7;
    STATE.player.runes = [makeRune('fury'), makeRune('chaos')];
    STATE.player.base = [rearguard()];
    STATE.player.hand = [cleave()];
    STATE.battlefields[0].aiUnits = [stalwart()];
    STATE.battlefields[0].owner = 'ai';
  } else if (lessonId === 5) {
    STATE.player.points = 6;
    STATE.player.runes = [makeRune('fury'), makeRune('fury'), makeRune('chaos'), makeRune('fury')];
    STATE.player.hand = [poro(), cleave()]; // 2 lá để bỏ theo hiệu ứng gốc của Jinx!
    STATE.battlefields[0].playerUnits = [poro()];
    STATE.battlefields[0].owner = 'player';
    STATE.battlefields[1].aiUnits = [stalwart()];
    STATE.battlefields[1].owner = 'ai';
    // Hold đầu lượt tự động lên 7 điểm & ghi nhận đã ghi điểm chiến trường trái trong lượt!
    RiftEngine.scoreHoldPhase(STATE, 'player');
  }

  document.getElementById('logList').innerHTML = '';
  document.getElementById('deckModal').classList.add('hidden');
  document.getElementById('lobbyScreen').classList.add('hidden');
  document.body.classList.remove('in-lobby');
  document.getElementById('modeBadge').textContent = `🎓 Tutorial Bài ${lessonId}/5`;
  setPhase('ACTION');
  render();
  updateTutorialUI();
}

function getCurrentTutorialStep() {
  if (!STATE.tutorial.active) return null;
  const lesson = RiftTutorial.LESSONS.find(l => l.id === STATE.tutorial.lessonId);
  if (!lesson) return null;
  return lesson.steps[STATE.tutorial.stepIdx] || null;
}

function triggerWrongTutorialFeedback() {
  const step = getCurrentTutorialStep();
  const banner = document.getElementById('tutorialBanner');
  if (banner) {
    banner.classList.remove('anim-shake');
    void banner.offsetWidth;
    banner.classList.add('anim-shake');
  }
  if (step && step.wrongHint) {
    document.getElementById('tutDesc').textContent = `⚠️ ${step.wrongHint}`;
  }
}

function completeCurrentTutorialStep() {
  const lesson = RiftTutorial.LESSONS.find(l => l.id === STATE.tutorial.lessonId);
  const step = getCurrentTutorialStep();
  if (!lesson || !step) return;

  STATE.tutorial.showingExplain = true;
  clearTutorialHighlights();
  document.getElementById('tutDimBackdrop')?.classList.add('hidden');
  document.getElementById('tutTitle').textContent = `✅ Hoàn thành bước ${STATE.tutorial.stepIdx + 1}/${lesson.steps.length}!`;
  document.getElementById('tutDesc').textContent = step.afterExplain;
  const nextBtn = document.getElementById('btnTutNext');
  nextBtn.classList.remove('hidden');
  const isLast = STATE.tutorial.stepIdx >= lesson.steps.length - 1;
  nextBtn.textContent = isLast ? (lesson.id < 5 ? `Xong Bài ${lesson.id} → Sang Bài ${lesson.id + 1} ➔` : '🏆 Hoàn Thành Cả 5 Bài!') : 'Bước Tiếp Theo ➔';
  if (isLast) RiftTutorial.markCompleted(lesson.id);
}

function onTutorialNextClick() {
  const lesson = RiftTutorial.LESSONS.find(l => l.id === STATE.tutorial.lessonId);
  if (!lesson) return;

  if (STATE.tutorial.stepIdx >= lesson.steps.length - 1) {
    if (lesson.id < 5) startTutorialLesson(lesson.id + 1);
    else { exitTutorial(); openTutorialPicker(); }
    return;
  }

  STATE.tutorial.stepIdx++;
  STATE.tutorial.showingExplain = false;

  // Setup phụ cho câu đố cuối bài 1 & bài 2
  const makeRune = (dom) => ({ uid: nextUid(), domain: dom, exhausted: false });
  const poro = () => ({ ...getCardTemplate('jinx', 'ogn-013-298'), uid: nextUid(), exhausted: false, damage: 0 });
  if (lesson.id === 1 && STATE.tutorial.stepIdx === 1) {
    STATE.player.runes.push(makeRune('fury'), makeRune('chaos'));
    STATE.player.hand.push(poro());
  } else if (lesson.id === 2 && STATE.tutorial.stepIdx === 2) {
    STATE.player.base.push(poro());
  }

  render();
  updateTutorialUI();
}

function startTutorial() {
  openTutorialPicker();
}

function advanceTutorial(toStep) {
  if (!STATE.tutorial.active) return;
  if (toStep) STATE.tutorial.step = toStep;
  else STATE.tutorial.step++;

  if (STATE.tutorial.step > TUTORIAL_STEPS.length) {
    exitTutorial();
    return;
  }
  updateTutorialUI();
}

function exitTutorial() {
  STATE.tutorial.active = false;
  document.getElementById('tutorialBanner').classList.add('hidden');
  document.getElementById('tutDimBackdrop')?.classList.add('hidden');
  document.getElementById('modeBadge').textContent = 'Đấu Tập 1v1';
  clearTutorialHighlights();
  updateCoachHint();
}

function clearTutorialHighlights() {
  document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));
}

function updateTutorialUI() {
  const banner = document.getElementById('tutorialBanner');
  const dim = document.getElementById('tutDimBackdrop');
  clearTutorialHighlights();
  if (!STATE.tutorial.active) {
    banner.classList.add('hidden');
    if (dim) dim.classList.add('hidden');
    return;
  }
  if (STATE.tutorial.showingExplain) {
    if (dim) dim.classList.add('hidden');
    return;
  }
  const lesson = RiftTutorial.LESSONS.find(l => l.id === STATE.tutorial.lessonId);
  const step = getCurrentTutorialStep();
  if (!lesson || !step) return;

  banner.classList.remove('hidden');
  document.getElementById('tutStepBadge').textContent = `BÀI ${lesson.id}/5 · BƯỚC ${STATE.tutorial.stepIdx + 1}/${lesson.steps.length}`;
  document.getElementById('tutTitle').textContent = lesson.title;
  document.getElementById('tutDesc').textContent = step.prompt;
  document.getElementById('btnTutNext').classList.add('hidden');

  const showDim = Boolean(step.highlight && !step.isQuiz);
  if (dim) dim.classList.toggle('hidden', !showDim);

  if (step.highlight) {
    setTimeout(() => {
      const target = document.querySelector(step.highlight);
      if (target) target.classList.add('tut-highlight');
    }, 60);
  }
}

// --- INITIALIZATION ---
function initUI() {
  const deckGrid = document.getElementById('deckGrid');
  deckGrid.innerHTML = '';
  STARTER_DECKS.forEach(deck => {
    const div = document.createElement('div');
    div.className = 'deck-option';
    const domainNames = deck.domains.map(d => `${DOMAINS[d].icon} ${DOMAINS[d].name}`).join(' • ');
    div.innerHTML = `
      <img class="deck-preview-art" src="${deck.champion.imageUrl}" alt="${deck.name}" />
      <h3>${deck.emoji} ${deck.name}</h3>
      <div class="deck-domains">${domainNames}</div>
      <p>${deck.description}</p>
      <button class="btn btn-primary" style="margin-top:auto;">Chọn Bộ Bài Này</button>
    `;
    div.addEventListener('click', () => startGame(deck.id));
    deckGrid.appendChild(div);
  });

  const glossaryGrid = document.getElementById('glossaryGrid');
  glossaryGrid.innerHTML = GLOSSARY.map(g => `
    <div class="glossary-item"><strong>${g.term}</strong><span>${g.desc}</span></div>
  `).join('');

  // Lobby deck pills & tabs
  renderLobbyPills();
  document.getElementById('navPlay').addEventListener('click', () => switchLobbyTab('play'));
  document.getElementById('navDeckBuilder').addEventListener('click', () => switchLobbyTab('deckbuilder'));
  document.getElementById('dbSearch').addEventListener('input', renderDeckBuilderCatalog);
  document.getElementById('bfSearchInput')?.addEventListener('input', renderLobbyPills);
  document.getElementById('dbDomainFilter').addEventListener('change', renderDeckBuilderCatalog);
  document.getElementById('dbTypeFilter').addEventListener('change', renderDeckBuilderCatalog);
  document.getElementById('btnDbClear').addEventListener('click', () => {
    DB_STATE.customCards = [];
    renderCustomDeckList();
  });
  document.getElementById('btnDbSaveAndPlay').addEventListener('click', saveCustomDeckAndPlay);
  document.getElementById('cardModeTutorial').addEventListener('click', startTutorial);
  document.getElementById('navTutorial').addEventListener('click', startTutorial);
  document.getElementById('navGuide').addEventListener('click', () => {
    document.getElementById('guideModal').classList.remove('hidden');
  });
  document.getElementById('cardModeAI').addEventListener('click', () => {
    startGame(STATE.lobbyP1Deck, STATE.lobbyP2Deck, 'ai');
  });
  document.getElementById('cardModePvP').addEventListener('click', () => {
    document.getElementById('onlineModal').classList.remove('hidden');
  });
  document.getElementById('cardModeGoldfish')?.addEventListener('click', () => {
    startGame(STATE.lobbyP1Deck, STATE.lobbyP2Deck, 'goldfish');
  });
  const sendChat = () => {
    const inp = document.getElementById('chatInput');
    const txt = (inp?.value || '').trim();
    if (!txt) return;
    inp.value = '';
    const sender = STATE.mode === 'online' ? (ONLINE.role === 'host' ? 'Chủ phòng' : 'Khách') : 'Bạn';
    appendChatMessage(sender, txt);
    if (STATE.mode === 'online' && ONLINE.connected && ONLINE.conn) {
      ONLINE.conn.send({ type: 'CHAT', sender, text: txt });
    }
  };
  document.getElementById('btnSendChat')?.addEventListener('click', sendChat);
  document.getElementById('chatInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
  if (typeof initOnlineUI === 'function') initOnlineUI();
  document.querySelectorAll('#winPointPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#winPointPills .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.winPoints = parseInt(btn.dataset.pts, 10) || 8;
    });
  });

  document.getElementById('btnCloseTutPicker').addEventListener('click', () => {
    document.getElementById('tutPickerModal').classList.add('hidden');
  });
  document.getElementById('btnModalTutorial').addEventListener('click', openTutorialPicker);
  document.getElementById('btnStartTutorial').addEventListener('click', openTutorialPicker);
  document.getElementById('btnTutNext').addEventListener('click', onTutorialNextClick);
  document.getElementById('btnTutSkip').addEventListener('click', exitTutorial);
  document.getElementById('btnRewind').addEventListener('click', rewindTurn);
  document.getElementById('btnSmartHint').addEventListener('click', triggerSmartHint);
  document.getElementById('btnHudMenu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('hudDropdown')?.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hud-menu-wrap')) {
      document.getElementById('hudDropdown')?.classList.add('hidden');
    }
  });
  document.getElementById('btnSound').addEventListener('click', (e) => {
    STATE.soundEnabled = !STATE.soundEnabled;
    e.currentTarget.textContent = STATE.soundEnabled ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh: Tắt';
  });
  const rmBtn = document.getElementById('btnReduceMotion');
  if (rmBtn) {
    if (STATE.reduceMotion) {
      document.body.classList.add('reduce-motion');
      rmBtn.textContent = '✨ Hiệu ứng: Giảm';
    }
    rmBtn.addEventListener('click', () => {
      STATE.reduceMotion = !STATE.reduceMotion;
      document.body.classList.toggle('reduce-motion', STATE.reduceMotion);
      rmBtn.textContent = STATE.reduceMotion ? '✨ Hiệu ứng: Giảm' : '✨ Hiệu ứng: Bật';
      rmBtn.classList.toggle('active', STATE.reduceMotion);
    });
  }
  const spdBtn = document.getElementById('btnAnimSpeed');
  if (spdBtn) {
    spdBtn.addEventListener('click', () => {
      ANIM_CONFIG.speed = ANIM_CONFIG.speed === 1 ? 2 : 1;
      spdBtn.textContent = `⏩ Tốc độ hiệu ứng: ${ANIM_CONFIG.speed}x`;
    });
  }

  document.getElementById('btnToggleLog').addEventListener('click', () => {
    document.getElementById('logDrawer').classList.toggle('hidden');
  });
  document.getElementById('btnCloseLog').addEventListener('click', () => {
    document.getElementById('logDrawer').classList.add('hidden');
  });
  document.getElementById('btnCloseWhy').addEventListener('click', () => {
    document.getElementById('whyModal').classList.add('hidden');
  });
  document.getElementById('btnAiStepWhy').addEventListener('click', () => {
    if (currentAiStepWhy) openWhyModal(currentAiStepWhy);
  });
  document.getElementById('btnGuide').addEventListener('click', () => {
    document.getElementById('guideModal').classList.remove('hidden');
  });
  document.getElementById('btnCloseGuide').addEventListener('click', () => {
    document.getElementById('guideModal').classList.add('hidden');
  });
  document.getElementById('btnNewGame').addEventListener('click', () => {
    document.getElementById('lobbyScreen').classList.remove('hidden');
    document.body.classList.add('in-lobby');
  });
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    document.getElementById('gameOverModal').classList.add('hidden');
    document.getElementById('lobbyScreen').classList.remove('hidden');
    document.body.classList.add('in-lobby');
  });
  document.getElementById('btnEndTurn').addEventListener('click', () => {
    if (!isTutorialActionAllowed('endTurn')) {
      setCoach('🎓 Hãy làm theo đúng bước Tutorial đang hướng dẫn trước nhé!');
      return;
    }
    if (isHumanTurn() && STATE.phase === 'ACTION' && !STATE.gameOver) {
      endTurn(STATE.activePlayer);
    }
  });
  document.getElementById('playerBaseMat').addEventListener('click', (e) => {
    if (e.target.closest('.card')) return;
    if (!isHumanTurn() || STATE.phase !== 'ACTION' || STATE.gameOver || !STATE.selectedUnitUid) return;
    if (!isTutorialActionAllowed('clickBase')) return;
    const actor = getActiveHumanKey();
    const res = RiftEngine.moveUnitToBase(STATE, actor, STATE.selectedUnitUid);
    if (res.moved) {
      STATE.selectedUnitUid = null;
      addLog(`↩️ ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} đưa ${res.unit.name} quay về Căn Cứ (xoay ngang 90°).`, actor === 'player' ? 'log-player' : 'log-ai');
      playSfx('move');
      render();
    }
  });
  initDropZones();
  document.getElementById('btnResolveShowdown').addEventListener('click', resolveShowdown);
}

function appendChatMessage(sender, text) {
  const box = document.getElementById('chatMessages');
  if (!box) return;
  const div = document.createElement('div');
  div.className = 'chat-msg';
  div.innerHTML = `<strong>${sender}:</strong> ${text.replace(/</g, '&lt;')}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderLobbyPills() {
  const renderFor = (containerId, currentId, onPick) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    STARTER_DECKS.forEach(d => {
      const btn = document.createElement('button');
      btn.className = `deck-pill ${d.id === currentId ? 'active' : ''}`;
      const shortName = d.name.split('—')[0].trim();
      btn.innerHTML = `<img src="${d.champion.imageUrl}" alt="${shortName}" /><span>${shortName}</span>`;
      btn.addEventListener('click', () => {
        onPick(d.id);
        renderLobbyPills();
      });
      el.appendChild(btn);
    });
  };
  renderFor('p1DeckPills', STATE.lobbyP1Deck, id => {
    STATE.lobbyP1Deck = id;
    const d = STARTER_DECKS.find(x => x.id === id);
    if (d) {
      STATE.lobbyP1ChampId = d.champion?.id || null;
      if (d.defaultBattlefieldId) STATE.lobbyBf1 = d.defaultBattlefieldId;
    }
  });
  renderFor('p2DeckPills', STATE.lobbyP2Deck, id => {
    STATE.lobbyP2Deck = id;
    const d = STARTER_DECKS.find(x => x.id === id);
    if (d && d.defaultBattlefieldId) STATE.lobbyBf2 = d.defaultBattlefieldId;
  });

  // Render Chosen Champion variants for P1's selected deck
  const champEl = document.getElementById('p1ChampPills');
  const p1Deck = STARTER_DECKS.find(x => x.id === STATE.lobbyP1Deck) || STARTER_DECKS[0];
  if (champEl && p1Deck) {
    if (!STATE.lobbyP1ChampId) STATE.lobbyP1ChampId = p1Deck.champion?.id;
    const baseName = (p1Deck.champion?.enName || '').split(',')[0].split('-')[0].trim().toLowerCase();
    const matchingChamps = (window.ALL_CHAMPIONS || []).filter(c =>
      c.id === p1Deck.champion?.id || (baseName && (c.enName || '').toLowerCase().startsWith(baseName))
    );
    const listChamps = matchingChamps.length ? matchingChamps : (p1Deck.champion ? [p1Deck.champion] : []);
    champEl.innerHTML = '';
    listChamps.forEach(ch => {
      const btn = document.createElement('button');
      btn.className = `deck-pill ${ch.id === STATE.lobbyP1ChampId ? 'active' : ''}`;
      btn.innerHTML = `<img src="${ch.imageUrl}" alt="${ch.name}" /><span>👑 ${ch.name}</span>`;
      attachTooltip(btn, ch);
      btn.addEventListener('click', () => {
        STATE.lobbyP1ChampId = ch.id;
        renderLobbyPills();
      });
      champEl.appendChild(btn);
    });
  }

  // Render Battlefields: pin 3 recommended maps of the deck at the front + search across all 77 maps
  const bfQuery = (document.getElementById('bfSearchInput')?.value || '').toLowerCase().trim();
  const renderBfFor = (containerId, currentId, recIds, onPick) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    const recSet = new Set(recIds || []);
    let pool = BATTLEFIELDS_POOL.filter(bf =>
      !bfQuery || (bf.name || '').toLowerCase().includes(bfQuery) || (bf.enName || '').toLowerCase().includes(bfQuery)
    );
    // Đưa 3 map đề xuất lên đầu
    pool.sort((a, b) => (recSet.has(a.id) ? 0 : 1) - (recSet.has(b.id) ? 0 : 1));
    // Nếu chưa tìm kiếm, hiện 3 map đề xuất + 3 map phổ biến tiếp theo (tránh rối mắt); khi gõ tìm kiếm hiện tới 12 kết quả!
    const limit = bfQuery ? 12 : 6;
    pool.slice(0, limit).forEach(bf => {
      const isRec = recSet.has(bf.id);
      const btn = document.createElement('button');
      btn.className = `deck-pill ${bf.id === currentId ? 'active' : ''}`;
      btn.innerHTML = `<img src="${bf.imageUrl}" alt="${bf.name}" /><span>${isRec ? '⭐ ' : ''}${bf.name}</span>`;
      attachTooltip(btn, bf);
      btn.addEventListener('click', () => {
        onPick(bf.id);
        renderLobbyPills();
      });
      el.appendChild(btn);
    });
  };
  const p2Deck = STARTER_DECKS.find(x => x.id === STATE.lobbyP2Deck) || STARTER_DECKS[1];
  renderBfFor('bf1Pills', STATE.lobbyBf1, p1Deck?.recommendedBattlefieldIds, id => { STATE.lobbyBf1 = id; });
  renderBfFor('bf2Pills', STATE.lobbyBf2, p2Deck?.recommendedBattlefieldIds, id => { STATE.lobbyBf2 = id; });
}

function startGame(playerDeckId, opponentDeckId = null, mode = 'ai') {
  const playerDeck = STARTER_DECKS.find(d => d.id === playerDeckId) || STARTER_DECKS[0];
  const otherDecks = STARTER_DECKS.filter(d => d.id !== playerDeck.id);
  const aiDeck = (opponentDeckId && STARTER_DECKS.find(d => d.id === opponentDeckId)) || otherDecks[Math.floor(Math.random() * otherDecks.length)];

  STATE.mode = mode;
  STATE.turn = 1;
  STATE.activePlayer = 'player';
  STATE.gameOver = false;
  STATE.selectedUnitUid = null;
  STATE.pendingCardTarget = null;
  STATE.showdown = null;
  STATE.history = [];
  STATE.tutorial = { active: false, step: 0 };

  STATE.player = createPlayerState(playerDeck);
  // Áp dụng Tướng Chủ Lực người chơi đã chọn ở Sảnh!
  if (STATE.lobbyP1ChampId && window.ALL_CHAMPIONS) {
    const pickedChamp = window.ALL_CHAMPIONS.find(c => c.id === STATE.lobbyP1ChampId);
    if (pickedChamp) STATE.player.champion = { ...pickedChamp, uid: nextUid(), inZone: true };
  }
  STATE.ai = createPlayerState(aiDeck);

  const bf1 = BATTLEFIELDS_POOL.find(b => b.id === STATE.lobbyBf1) || BATTLEFIELDS_POOL[0];
  const bf2 = BATTLEFIELDS_POOL.find(b => b.id === STATE.lobbyBf2) || BATTLEFIELDS_POOL[1];
  STATE.battlefields = [bf1, bf2].map(bf => ({
    ...bf,
    owner: null,
    playerUnits: [],
    aiUnits: []
  }));

  drawCards('player', 4);
  drawCards('ai', 4);

  document.getElementById('logList').innerHTML = '';
  document.getElementById('deckModal').classList.add('hidden');
  document.getElementById('lobbyScreen').classList.add('hidden');
  document.body.classList.remove('in-lobby');
  document.getElementById('tutorialBanner').classList.add('hidden');
  document.getElementById('modeBadge').textContent = mode === 'online'
    ? (ONLINE.role === 'host' ? `🌐 Online (${ONLINE.roomCode})` : '🌐 Online (Khách)')
    : mode === 'goldfish' ? '🎯 Goldfish (Tập 1 Mình)'
    : mode === 'pvp' ? '👥 Đấu 1v1 Chung Máy' : '🤖 Đấu Tập 1v1 AI';

  const oppLabel = mode === 'pvp' ? 'Người Chơi 2' : 'AI';
  addLog(`🎮 Trận đấu bắt đầu (${STATE.winPoints} điểm thắng)! Bạn (${playerDeck.name}) vs ${oppLabel} (${aiDeck.name}).`, 'log-score');
  render();
  openMulliganModal('player', () => startTurn('player'));
}

// --- OFFICIAL RIFTBOUND MULLIGAN (4 STARTING CARDS, SWAP UP TO 2) ---
function openMulliganModal(who, onDone) {
  const p = STATE[who];
  const selected = new Set();
  const modal = document.getElementById('mulliganModal');
  const container = document.getElementById('mulliganHand');
  const confirmBtn = document.getElementById('btnConfirmMulligan');

  function drawMulliganUI() {
    container.innerHTML = '';
    p.hand.forEach(c => {
      const wrap = document.createElement('div');
      wrap.className = `mulligan-card-wrap ${selected.has(c.uid) ? 'marked' : ''}`;
      wrap.innerHTML = `
        <div class="card"><img class="card-art" src="${c.imageUrl}" alt="${c.name}" /></div>
        <span class="mulligan-tag">ĐỔI LÁ NÀY</span>
      `;
      attachTooltip(wrap.querySelector('.card'), c);
      wrap.addEventListener('click', () => {
        if (selected.has(c.uid)) selected.delete(c.uid);
        else if (selected.size < 2) selected.add(c.uid);
        drawMulliganUI();
      });
      container.appendChild(wrap);
    });
    confirmBtn.textContent = selected.size > 0
      ? `Đổi ${selected.size} Lá & Bắt Đầu Trận ➔`
      : 'Giữ Nguyên 4 Lá & Bắt Đầu Trận ➔';
  }

  drawMulliganUI();
  modal.classList.remove('hidden');

  const onConfirm = () => {
    confirmBtn.removeEventListener('click', onConfirm);
    if (selected.size > 0) {
      const toRecycle = p.hand.filter(c => selected.has(c.uid));
      p.hand = p.hand.filter(c => !selected.has(c.uid));
      drawCards(who, toRecycle.length);
      // Put recycled cards at bottom of Main Deck (index 0)
      p.mainDeck.unshift(...toRecycle);
      addLog(`🔄 Mulligan: Bạn đã đổi ${toRecycle.length} lá bài đầu trận.`, 'log-player');
    } else {
      addLog('✋ Mulligan: Bạn giữ nguyên 4 lá bài khởi đầu.', 'log-player');
    }
    modal.classList.add('hidden');
    onDone();
  };
  confirmBtn.addEventListener('click', onConfirm);
}

// --- TURN FLOW (ABCD -> ACTION -> ENDING) ---
async function startTurn(who) {
  if (STATE.gameOver) return;
  STATE.activePlayer = who;
  STATE.selectedUnitUid = null;
  STATE.pendingCardTarget = null;
  const p = STATE[who];
  RiftEngine.resetTurnScoring(STATE);

  const label = who === 'player' ? 'BẠN' : 'AI';
  addLog(`━━━ Lượt ${STATE.turn} — Lượt của ${label} ━━━`, who === 'player' ? 'log-player' : 'log-ai');
  showVfxBanner(who === 'player' ? `LƯỢT ${STATE.turn} — LƯỢT CỦA BẠN` : `LƯỢT ${STATE.turn} — LƯỢT ĐỐI THỦ`);
  playSfx('turn');

  // A - AWAKEN
  setPhase('AWAKEN');
  p.runes.forEach(r => (r.exhausted = false));
  p.base.forEach(u => (u.exhausted = false));
  STATE.battlefields.forEach(bf => {
    (who === 'player' ? bf.playerUnits : bf.aiUnits).forEach(u => (u.exhausted = false));
  });
  render();
  await sleep(180);

  // B - BEGINNING (HOLD) — dùng RiftEngine.scoreHoldPhase để kiểm tra còn quân giữ sân mới tính điểm
  setPhase('BEGINNING');
  const { heldPoints, heldBattlefields } = RiftEngine.scoreHoldPhase(STATE, who);
  heldBattlefields.forEach(bf => {
    if (bf.onHold === 'draw1') {
      drawCards(who, 1);
      addLog(`🏛️ ${bf.name}: ${label} rút 1 lá bài!`, 'log-score');
    } else if (bf.onHold === 'recruit1') {
      p.base.push({
        uid: nextUid(),
        name: 'Tân Binh (Recruit)',
        enName: 'Recruit Token',
        type: 'unit',
        cost: 0,
        might: 1,
        exhausted: true,
        damage: 0,
        imageUrl: bf.imageUrl,
        desc: 'Đơn vị Tân Binh 1 Sức Mạnh.'
      });
      addLog(`🏛️ ${bf.name}: ${label} triệu hồi 1 Tân Binh (1 Sức Mạnh)!`, 'log-score');
    }
  });
  if (heldPoints > 0) {
    addLog(`🏆 Giữ Vững (Hold): ${label} nhận +${heldPoints} điểm! (${p.points}/${STATE.winPoints})`, 'log-score');
    spawnVfxFloat(`+${heldPoints} ĐIỂM GIỮ VỮNG (HOLD)!`, who === 'player' ? 'cyan' : 'red');
    playSfx('score');
    if (checkWin()) return;
  }
  render();
  await sleep(180);

  // C - CHANNEL (Core Rules: người đi sau lượt 1 lật 3 rune, các lượt khác 2 rune)
  setPhase('CHANNEL');
  const chRes = RiftEngine.channelRunes(STATE, who);
  if (chRes.channeled > 0) {
    addLog(`💎 Khai Thông (Channel): ${label} lật ${chRes.channeled} Cổ Ngữ${chRes.isSecondFirstTurn ? ' (ưu tiên đi sau lượt 1)' : ''}.`);
  }
  render();
  await sleep(180);

  // D - DRAW
  setPhase('DRAW');
  drawCards(who, 1);
  render();
  await sleep(140);

  // ACTION
  setPhase('ACTION');
  render();

  if (who === 'player' || STATE.mode === 'pvp' || STATE.mode === 'online') {
    if (STATE.mode === 'online') broadcastOnlineState();
    if (STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'endTurn') {
      completeCurrentTutorialStep();
    } else if (STATE.tutorial.active) {
      updateTutorialUI();
    } else {
      updateCoachHint();
    }
  } else {
    if (STATE.tutorial.active || STATE.mode === 'goldfish') {
      // Trong Tutorial Bài 2 hoặc Goldfish: máy không làm gì, chuyển lượt lại ngay!
      endTurn('ai');
      return;
    }
    setCoach('🤖 Đối thủ AI đang thực hiện lượt...');
    await runAITurn();
  }
}

async function endTurn(who) {
  if (STATE.gameOver) return;
  setPhase('ENDING');
  STATE.selectedUnitUid = null;
  STATE.pendingCardTarget = null;
  RiftEngine.healAllUnits(STATE);
  render();
  await sleep(200);

  const nextWho = who === 'player' ? 'ai' : 'player';
  if (who === 'ai') STATE.turn++;

  if (STATE.mode === 'pvp') {
    // Show Pass-and-Play privacy handoff modal!
    document.getElementById('playerHand').innerHTML = '';
    const nextLabel = nextWho === 'player' ? 'NGƯỜI CHƠI 1 (Xanh)' : 'NGƯỜI CHƠI 2 (Đỏ)';
    document.getElementById('handoffTitle').textContent = `🔄 Chuyển Lượt Cho ${nextLabel}`;
    const modal = document.getElementById('handoffModal');
    modal.classList.remove('hidden');
    const btn = document.getElementById('btnHandoffReady');
    const handler = () => {
      btn.removeEventListener('click', handler);
      modal.classList.add('hidden');
      startTurn(nextWho);
    };
    btn.addEventListener('click', handler);
    return;
  }

  startTurn(nextWho);
}

function checkWin() {
  const goal = STATE.winPoints || 8;
  if (STATE.player.points >= goal && STATE.player.points > STATE.ai.points) {
    STATE.gameOver = true;
    showGameOver(true);
    return true;
  }
  if (STATE.ai.points >= goal && STATE.ai.points > STATE.player.points) {
    STATE.gameOver = true;
    showGameOver(false);
    return true;
  }
  return false;
}

function showGameOver(playerWon) {
  document.getElementById('gameOverTitle').textContent = playerWon ? '🏆 BẠN ĐÃ CHIẾN THẮNG!' : '💀 ĐỐI THỦ AI ĐÃ THẮNG!';
  document.getElementById('gameOverDesc').textContent = playerWon
    ? `Chúc mừng! Bạn đạt ${STATE.player.points} điểm trước AI (${STATE.ai.points} điểm) sau ${STATE.turn} lượt.`
    : `AI đã đạt ${STATE.ai.points} điểm trước bạn (${STATE.player.points} điểm). Hãy thử lại nhé!`;
  document.getElementById('gameOverModal').classList.remove('hidden');
}

function getAllUnitsOf(who) {
  const list = [...STATE[who].base];
  STATE.battlefields.forEach(bf => list.push(...(who === 'player' ? bf.playerUnits : bf.aiUnits)));
  return list;
}

function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

// --- PLAYER ACTIONS ---
async function onHandCardClick(cardUid) {
  if (STATE.animating || !isHumanTurn() || STATE.phase !== 'ACTION' || STATE.gameOver) return;
  const actor = getActiveHumanKey();
  const opp = getOpponentOf(actor);
  const p = STATE[actor];
  const idx = p.hand.findIndex(c => c.uid === cardUid);
  if (idx === -1) return;
  const card = p.hand[idx];

  if (!isTutorialActionAllowed('handCard', card.id)) {
    setCoach('🎓 Trong Tutorial, hãy bấm đúng lá bài đang phát sáng vàng theo hướng dẫn nhé!');
    return;
  }

  const payCheck = RiftEngine.canPayCost(p, card.cost, card.powerCost || {});
  if (!payCheck.ok) {
    if (payCheck.missing === 'POWER') {
      setCoach(`⚠️ Thiếu Power hệ ${payCheck.domain}! Cần ${payCheck.need} Cổ Ngữ hệ ${payCheck.domain} trên sân (đang có ${payCheck.have}).`);
    } else {
      setCoach(`⚠️ Thiếu Năng Lượng (Energy)! "${card.name}" cần ${card.cost} Cổ Ngữ sẵn sàng (đang có ${payCheck.have}).`);
    }
    return;
  }

  saveSnapshot();
  STATE.selectedUnitUid = null;

  if (card.type === 'unit') {
    let payAccel = false;
    if (card.accelerateCost) {
      const accelTotal = RiftEngine.getUnitTotalCost(card, true);
      if (RiftEngine.canPayCost(p, accelTotal.energy, accelTotal.power).ok) {
        payAccel = await askAccelerateChoice(card);
      }
    }
    const res = RiftEngine.playUnit(STATE, actor, card, { payAccelerate: payAccel });
    if (!res.played) return;
    if (Object.keys(res.paidPower || {}).length > 0 && actor === 'player') {
      const firstDom = Object.keys(res.paidPower)[0];
      if (DOMAINS[firstDom]) flyGhostCard(DOMAINS[firstDom].imageUrl, '#playerRunes', '#playerRuneDeckCount', 350, false);
    }
    p.hand.splice(idx, 1);
    const label = actor === 'player' ? 'Bạn' : 'Người Chơi 2';
    addLog(
      `🃏 ${label} triệu hồi ${res.unit.name} (${res.unit.might} Sức Mạnh)${res.accelerated ? ' [Accelerate — Sẵn Sàng ngay!]' : ''}.`,
      actor === 'player' ? 'log-player' : 'log-ai',
      {
        code: res.ruleCode,
        happened: `${label} triệu hồi ${res.unit.name} vào Căn Cứ.`,
        example: res.accelerated
          ? `Bạn đã trả ${res.paidEnergy} Energy (xoay Cổ Ngữ) + recycle Power để kích hoạt Accelerate → ${res.unit.name} vào sân đứng thẳng (Sẵn Sàng di chuyển ngay).`
          : `Bạn trả ${res.paidEnergy} Energy (chi phí gốc) → ${res.unit.name} vào sân xoay ngang 90° (Kiệt Sức).`
      }
    );
    playSfx('play');
    if (res.unit.onPlay === 'draw1') drawCards(actor, 1);
    render();
    if (STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'handCard') {
      completeCurrentTutorialStep();
    } else updateCoachHint();
  } else if (card.type === 'spell') {
    if (card.effect === 'draw_2') {
      spendEnergy(p, card.cost);
      p.hand.splice(idx, 1);
      p.trash.push(card);
      drawCards(actor, 2);
      addLog(`✨ ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} dùng ${card.name}: Rút 2 lá bài!`, actor === 'player' ? 'log-player' : 'log-ai');
      render();
      updateCoachHint();
    } else if (card.effect === 'dmg_2' || card.effect === 'dmg_3') {
      if (getAllUnitsOf(opp).length === 0) {
        setCoach('⚠️ Chưa có đơn vị địch nào trên sân để dùng phép sát thương!');
        return;
      }
      const dmg = card.effect === 'dmg_3' ? 3 : 2;
      STATE.pendingCardTarget = { cardUid: card.uid, type: 'dmg', amount: dmg, name: card.name, cost: card.cost };
      setCoach(`🎯 Nhấn vào 1 đơn vị ĐỊCH trên sân để gây ${dmg} sát thương!`);
      render();
    } else if (card.effect === 'find_your_center') {
      const oppPts = STATE[opp].points || 0;
      const discount = (STATE.winPoints - oppPts <= 3) ? 2 : 0;
      const realCost = Math.max(0, card.cost - discount);
      if (!spendEnergy(p, realCost, card.powerCost || {})) return;
      p.hand.splice(idx, 1);
      p.trash.push(card);
      drawCards(actor, 1);
      if (p.runeDeck.length > 0) {
        const r = p.runeDeck.pop();
        r.exhausted = true;
        p.runes.push(r);
      }
      addLog(`✨ ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} dùng Find Your Center (${realCost} Energy): Rút 1 lá & lật 1 Cổ Ngữ xoay ngang!`, actor === 'player' ? 'log-player' : 'log-ai');
      render();
      updateCoachHint();
    } else if (card.effect === 'disintegrate' || card.effect === 'get_excited') {
      const oppBfUnits = STATE.battlefields.reduce((s, bf) => s + RiftEngine.getLane(bf, opp).length, 0);
      if (oppBfUnits === 0) {
        setCoach(`⚠️ ${card.name} chỉ chọn được đơn vị địch đang ở CHIẾN TRƯỜNG (không chọn được quân ở Căn Cứ)!`);
        return;
      }
      if (card.effect === 'get_excited' && p.hand.filter(c => c.uid !== card.uid).length === 0) {
        setCoach('⚠️ Get Excited! cần ít nhất 1 lá bài khác trên tay để bỏ!');
        return;
      }
      STATE.pendingCardTarget = { cardUid: card.uid, type: card.effect, amount: 3, name: card.name, cost: card.cost, powerCost: card.powerCost || {} };
      setCoach(card.effect === 'disintegrate'
        ? `🎯 Chọn 1 đơn vị địch ở CHIẾN TRƯỜNG để gây 3 sát thương bằng Disintegrate (nếu hạ được sẽ rút 1 lá)!`
        : `🎯 Chọn 1 đơn vị địch ở CHIẾN TRƯỜNG để dùng Get Excited! (sau đó chọn 1 lá trên tay để bỏ)`);
      render();
    } else if (card.effect === 'charm' || card.effect === 'rune_prison') {
      if (getAllUnitsOf(opp).length === 0) {
        setCoach('⚠️ Chưa có đơn vị địch nào trên sân để chọn mục tiêu!');
        return;
      }
      STATE.pendingCardTarget = { cardUid: card.uid, type: card.effect, amount: 3, name: card.name, cost: card.cost, powerCost: card.powerCost || {} };
      const msgMap = {
        charm: `🎯 Chọn 1 đơn vị địch để di chuyển nó về Căn Cứ (Charm)!`,
        rune_prison: `🎯 Chọn 1 đơn vị địch để Làm Choáng (Stun) lượt này (Rune Prison)!`
      };
      setCoach(msgMap[card.effect]);
      render();
    } else if (card.effect === 'high_note' || card.effect === 'moonlight_affliction') {
      const allUnits = [...getAllUnitsOf(opp), ...getAllUnitsOf(actor)];
      if (allUnits.length === 0) {
        setCoach(`⚠️ Chưa có đơn vị nào trên sân để dùng ${card.name}!`);
        return;
      }
      const chosen = await askUnitChoice(allUnits, `🎯 ${card.name}: Chọn 1 đơn vị để giảm Sức Mạnh lượt này`);
      if (!chosen) return;
      if (!spendEnergy(p, card.cost, card.powerCost || {})) return;
      p.hand.splice(idx, 1);
      p.trash.push(card);
      const exhaustedCount = getAllUnitsOf(actor).filter(u => u.exhausted).length;
      const delta = card.effect === 'high_note' ? exhaustedCount : 10;
      chosen.tempMightMod = (chosen.tempMightMod || 0) - delta;
      addLog(`🎵 ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} dùng ${card.name}: ${chosen.name} bị -${delta} Sức Mạnh lượt này!`, actor === 'player' ? 'log-player' : 'log-ai');
      render();
      updateCoachHint();
    } else if (card.effect === 'for_demacia') {
      const bfIdx = await askBattlefieldChoice('🛡️ For Demacia!: Chọn 1 Chiến Trường để đồng minh tại đó nhận [Shield 2] lượt này');
      if (bfIdx === null || bfIdx === undefined) return;
      if (!spendEnergy(p, card.cost, card.powerCost || {})) return;
      p.hand.splice(idx, 1);
      p.trash.push(card);
      const lane = RiftEngine.getLane(STATE.battlefields[bfIdx], actor);
      lane.forEach(u => { u.tempShield = (u.tempShield || 0) + 2; });
      addLog(`🛡️ ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} dùng For Demacia! tại ${STATE.battlefields[bfIdx].name}: ${lane.length} đơn vị đồng minh nhận [Shield 2] lượt này!`, actor === 'player' ? 'log-player' : 'log-ai');
      render();
      updateCoachHint();
    } else if (card.effect === 'encore') {
      await castEncoreSpell(actor, idx, card);
    } else if (card.reaction) {
      setCoach(`⚡ "${card.name}" là Phép Phản Ứng — hãy dùng trong cửa sổ Giao Tranh (Showdown)!`);
    } else {
      setCoach(`⚠️ Lá "${card.name}" hiện chưa hỗ trợ hiệu ứng tự động — chưa trừ tài nguyên!`);
      return;
    }
  } else if (card.type === 'gear') {
    const isDeploy = /\[Deploy\]/i.test(card.enText || '');
    if (isDeploy) {
      STATE.pendingCardTarget = { cardUid: card.uid, type: 'deploy_bf', name: card.name, cost: card.cost, powerCost: card.powerCost || {}, card };
      setCoach(`🗺️ Nhấn vào 1 trong 2 CHIẾN TRƯỜNG ở giữa để đặt "${card.name}" ([Deploy])!`);
      render();
      return;
    }
    if (getAllUnitsOf(actor).length === 0) {
      setCoach('⚠️ Cần có ít nhất 1 đơn vị của bạn trên sân để gắn Trang Bị!');
      return;
    }
    STATE.pendingCardTarget = { cardUid: card.uid, type: 'gear', amount: 2, name: card.name, cost: card.cost };
    setCoach(`🛠️ Chọn 1 đơn vị CỦA BẠN để gắn "${card.name}" (+2 Sức Mạnh)!`);
    render();
  }
}

async function onPlayChampionClick() {
  if (!isHumanTurn() || STATE.phase !== 'ACTION' || STATE.gameOver) return;
  if (!isTutorialActionAllowed('playChamp')) {
    setCoach('🎓 Trong Tutorial, hãy làm đúng bước đang hướng dẫn trước nhé!');
    return;
  }
  const actor = getActiveHumanKey();
  const p = STATE[actor];
  if (!p.champion || !p.champion.inZone) return;
  const payCheck = RiftEngine.canPayCost(p, p.champion.cost, p.champion.powerCost || {});
  if (!payCheck.ok) {
    setCoach(payCheck.missing === 'POWER'
      ? `⚠️ Thiếu Power hệ ${payCheck.domain} để triệu hồi ${p.champion.name}!`
      : `⚠️ Tướng Chủ Lực "${p.champion.name}" cần ${p.champion.cost} Năng Lượng sẵn sàng.`);
    return;
  }
  saveSnapshot();
  let payAccel = false;
  if (p.champion.accelerateCost) {
    const accelTotal = RiftEngine.getUnitTotalCost(p.champion, true);
    if (RiftEngine.canPayCost(p, accelTotal.energy, accelTotal.power).ok) {
      payAccel = await askAccelerateChoice(p.champion);
    }
  }
  const res = RiftEngine.playUnit(STATE, actor, p.champion, { payAccelerate: payAccel });
  if (!res.played) return;
  if (Object.keys(res.paidPower || {}).length > 0 && actor === 'player') {
    const firstDom = Object.keys(res.paidPower)[0];
    if (DOMAINS[firstDom]) flyGhostCard(DOMAINS[firstDom].imageUrl, '#playerRunes', '#playerRuneDeckCount', 350, false);
  }
  p.champion.inZone = false;
  addLog(
    `👑 ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} triệu hồi Tướng Chủ Lực ${res.unit.name} (${res.unit.might} Sức Mạnh)${res.accelerated ? ' [Accelerate]' : ''}!`,
    actor === 'player' ? 'log-player' : 'log-ai',
    {
      code: res.accelerated ? 'ACCELERATE_PAID' : 'PLAY_CHAMPION',
      happened: `Triệu hồi Tướng Chủ Lực ${res.unit.name}.`,
      example: `Trả ${res.paidEnergy} Energy + Power → ${res.unit.name} vào Căn Cứ (${res.accelerated ? 'Sẵn Sàng ngay' : 'Xoay ngang 90°'}).`
    }
  );
  playSfx('score');
  await showChampionCutscene(res.unit);
  spawnVfxFloat(`👑 TRIỆU HỒI ${res.unit.name}!`, actor === 'player' ? 'cyan' : 'red');
  if (res.unit.id === 'ogn-030-298' && p.hand.length > 0) {
    // Đúng text gốc của Jinx: "When you play me, discard 2."
    const discarded = p.hand.splice(0, Math.min(2, p.hand.length));
    p.trash.push(...discarded);
    addLog(`🗑️ Hiệu ứng Jinx (When you play me, discard 2): Bỏ ${discarded.length} lá trên tay vào Mộ!`, 'log-player');
  }
  render();
  if (STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'playChampAccel') {
    if (res.accelerated) completeCurrentTutorialStep();
    else triggerWrongTutorialFeedback();
  } else updateCoachHint();
}

async function onUnitClick(owner, unitUid) {
  if (!isHumanTurn() || STATE.phase !== 'ACTION' || STATE.gameOver) return;
  const actor = getActiveHumanKey();
  const opp = getOpponentOf(actor);

  if (STATE.pendingCardTarget) {
    const t = STATE.pendingCardTarget;
    if (t.type === 'dmg' && owner === opp) {
      const targetUnit = findUnitByUid(opp, unitUid);
      if (!targetUnit) return;
      spendEnergy(STATE[actor], t.cost);
      const used = STATE[actor].hand.find(c => c.uid === t.cardUid);
      if (used) STATE[actor].trash.push(used);
      STATE[actor].hand = STATE[actor].hand.filter(c => c.uid !== t.cardUid);
      targetUnit.damage = (targetUnit.damage || 0) + t.amount;
      addLog(`💥 Dùng ${t.name} gây ${t.amount} sát thương lên ${targetUnit.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
      if (targetUnit.damage >= targetUnit.might) {
        removeUnit(opp, unitUid, true);
        addLog(`☠️ ${targetUnit.name} đã bị tiêu diệt!`, 'log-combat');
      }
      STATE.pendingCardTarget = null;
      render();
      updateCoachHint();
      return;
    }
    if ((t.type === 'disintegrate' || t.type === 'get_excited' || t.type === 'charm' || t.type === 'rune_prison') && owner === opp) {
      const loc = RiftEngine.findUnitLocation(STATE, opp, unitUid);
      const targetUnit = loc ? loc.unit : null;
      if (!targetUnit) return;
      if ((t.type === 'disintegrate' || t.type === 'get_excited') && loc.zone !== 'battlefield') {
        setCoach(`⚠️ ${t.name} chỉ được chọn đơn vị đang ở CHIẾN TRƯỜNG (không chọn được quân ở Căn Cứ)!`);
        return;
      }
      let chosenDiscard = null;
      if (t.type === 'get_excited') {
        chosenDiscard = await askDiscardChoice(actor, t.cardUid);
        if (!chosenDiscard) {
          STATE.pendingCardTarget = null;
          render();
          return;
        }
      }
      if (!spendEnergy(STATE[actor], t.cost, t.powerCost || {})) return;
      const used = STATE[actor].hand.find(c => c.uid === t.cardUid);
      if (used) STATE[actor].trash.push(used);
      STATE[actor].hand = STATE[actor].hand.filter(c => c.uid !== t.cardUid);

      if (t.type === 'disintegrate') {
        targetUnit.damage = (targetUnit.damage || 0) + 3;
        addLog(`💥 Disintegrate gây 3 sát thương lên ${targetUnit.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
        if (targetUnit.damage >= RiftEngine.getUnitCombatMight(targetUnit, false)) {
          removeUnit(opp, unitUid, true);
          drawCards(actor, 1);
          addLog(`☠️ ${targetUnit.name} bị tiêu diệt → Disintegrate rút thêm 1 lá!`, 'log-combat');
        }
      } else if (t.type === 'get_excited') {
        const dIdx = STATE[actor].hand.findIndex(c => c.uid === chosenDiscard.uid);
        if (dIdx !== -1) STATE[actor].hand.splice(dIdx, 1);
        STATE[actor].trash.push(chosenDiscard);
        const dmg = chosenDiscard.cost || 0;
        targetUnit.damage = (targetUnit.damage || 0) + dmg;
        addLog(`💥 Get Excited! bỏ ${chosenDiscard.name} (${dmg} Energy) → gây ${dmg} sát thương lên ${targetUnit.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
        if (targetUnit.damage >= RiftEngine.getUnitCombatMight(targetUnit, false)) {
          removeUnit(opp, unitUid, true);
          addLog(`☠️ ${targetUnit.name} bị tiêu diệt!`, 'log-combat');
        }
      } else if (t.type === 'charm') {
        RiftEngine.moveUnitToBase(STATE, opp, unitUid);
        addLog(`🌀 Charm di chuyển ${targetUnit.name} của địch về Căn Cứ!`, actor === 'player' ? 'log-player' : 'log-ai');
      } else if (t.type === 'rune_prison') {
        targetUnit.stunned = true;
        addLog(`⛓️ Rune Prison Làm Choáng ${targetUnit.name} (không gây sát thương giao tranh lượt này)!`, actor === 'player' ? 'log-player' : 'log-ai');
      }
      STATE.pendingCardTarget = null;
      render();
      updateCoachHint();
      return;
    }
    if (t.type === 'gear' && owner === actor) {
      const targetUnit = findUnitByUid(actor, unitUid);
      if (!targetUnit) return;
      spendEnergy(STATE[actor], t.cost);
      STATE[actor].hand = STATE[actor].hand.filter(c => c.uid !== t.cardUid);
      targetUnit.might += t.amount;
      addLog(`🛠️ Gắn ${t.name} cho ${targetUnit.name} (+${t.amount} Sức Mạnh)!`, actor === 'player' ? 'log-player' : 'log-ai');
      STATE.pendingCardTarget = null;
      render();
      updateCoachHint();
      return;
    }
    return;
  }

  if (owner === actor) {
    if (!isTutorialActionAllowed('selectUnit')) {
      setCoach('🎓 Hãy làm theo đúng bước Tutorial đang hướng dẫn trước nhé!');
      return;
    }
    const unit = findUnitByUid(actor, unitUid);
    if (!unit) return;
    if (unit.exhausted) {
      setCoach(`⏳ ${unit.name} đang Kiệt Sức. Đầu lượt sau sẽ Sẵn Sàng lại!`);
      return;
    }
    const idx = STATE.selectedUnitUids.indexOf(unitUid);
    if (idx !== -1) {
      STATE.selectedUnitUids.splice(idx, 1);
    } else {
      STATE.selectedUnitUids.push(unitUid);
    }
    STATE.selectedUnitUid = STATE.selectedUnitUids[0] || null;
    if (STATE.selectedUnitUids.length > 0) {
      const totalM = STATE.selectedUnitUids.reduce((s, id) => s + (findUnitByUid(actor, id)?.might || 0), 0);
      setCoach(`⚔️ Đã chọn ${STATE.selectedUnitUids.length} quân (Tổng ${totalM} Sức Mạnh). Bấm thêm quân khác để đánh hội đồng, hoặc bấm CHIẾN TRƯỜNG để tiến công!`);
    }
    render();
  }
}

function onBattlefieldClick(bfIndex) {
  if (!isHumanTurn() || STATE.phase !== 'ACTION' || STATE.gameOver) return;
  const actor = getActiveHumanKey();
  const bf = STATE.battlefields[bfIndex];

  // Hỗ trợ đặt Trang Bị có [Deploy] (như Concert Poster) trực tiếp lên Chiến Trường!
  if (STATE.pendingCardTarget && STATE.pendingCardTarget.type === 'deploy_bf') {
    const t = STATE.pendingCardTarget;
    if (!spendEnergy(STATE[actor], t.cost, t.powerCost || {})) return;
    STATE[actor].hand = STATE[actor].hand.filter(c => c.uid !== t.cardUid);
    if (!bf.deployedGears) bf.deployedGears = [];
    bf.deployedGears.push({ ...t.card, owner: actor });
    STATE.pendingCardTarget = null;
    addLog(`🗺️ ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} đặt [Deploy] ${t.name} lên ${bf.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
    if (/Concert Poster/i.test(t.name) && spendEnergy(STATE[actor], 1)) {
      STATE[actor].base.push({
        uid: nextUid(),
        name: 'Tân Binh (Recruit)',
        enName: 'Recruit Token',
        type: 'unit',
        cost: 0,
        might: 1,
        exhausted: true,
        damage: 0,
        imageUrl: t.card.imageUrl,
        desc: 'Đơn vị Tân Binh 1 Sức Mạnh được triệu hồi từ Concert Poster.'
      });
      addLog(`✨ Hiệu ứng Concert Poster: Trả 1 Năng Lượng → triệu hồi 1 Tân Binh (1 Sức Mạnh) vào Căn Cứ!`, actor === 'player' ? 'log-player' : 'log-ai');
    }
    playSfx('play');
    render();
    updateCoachHint();
    return;
  }

  const uidsToMove = STATE.selectedUnitUids.length > 0 ? [...STATE.selectedUnitUids] : (STATE.selectedUnitUid ? [STATE.selectedUnitUid] : []);
  if (uidsToMove.length === 0) return;
  if (!isTutorialActionAllowed('clickBf', bfIndex)) {
    setCoach('🎓 Trong Tutorial, hãy bấm đúng Chiến Trường đang được hướng dẫn nhé!');
    return;
  }

  saveSnapshot();
  let movedNames = [];
  let triggersShowdown = false;
  let lastReason = null;
  for (const uid of uidsToMove) {
    const res = RiftEngine.moveUnitToBattlefield(STATE, actor, uid, bfIndex);
    if (res.moved) {
      movedNames.push(res.unit.name);
      if (res.triggersShowdown) triggersShowdown = true;
    } else {
      lastReason = res.reason;
    }
  }
  if (movedNames.length === 0) {
    if (lastReason === 'NEED_GANKING') {
      setCoach('⚠️ Luật Core Rules: Quân ở Chiến Trường chỉ được đi thẳng sang Chiến Trường khác nếu có [Ganking]! Bạn có thể bấm vào Căn Cứ để đưa quân về Căn Cứ trước.');
    }
    return;
  }

  STATE.selectedUnitUid = null;
  STATE.selectedUnitUids = [];
  addLog(`🏃 ${actor === 'player' ? 'Bạn' : 'Người Chơi 2'} đưa ${movedNames.join(', ')} cùng tiến vào ${bf.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
  playSfx('move');

  if (triggersShowdown || (!STATE.tutorial.active && bf.owner !== actor)) {
    openShowdown(bfIndex, actor);
    if (STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'clickBf') {
      completeCurrentTutorialStep();
    }
  } else {
    conquerBattlefield(bfIndex, actor);
    if (STATE.tutorial.active && getCurrentTutorialStep()?.expect.action === 'clickBf') {
      completeCurrentTutorialStep();
    }
  }
  render();
  updateCoachHint();
}

function conquerBattlefield(bfIndex, who) {
  const bf = STATE.battlefields[bfIndex];
  const p = STATE[who];
  const label = who === 'player' ? 'Bạn' : (STATE.mode === 'pvp' ? 'Người Chơi 2' : 'AI');
  const res = RiftEngine.scoreConquer(STATE, who, bfIndex);
  if (res.scored) {
    addLog(`🚩 Chinh Phục (Conquer): ${label} chiếm ${bf.name} → +1 Điểm! (${p.points}/${STATE.winPoints})`, 'log-score');
    flashBattlefield(bfIndex);
    spawnVfxFloat(`🚩 +1 ĐIỂM CHINH PHỤC!`, who === 'player' ? 'cyan' : 'red');
    playSfx('score');
    if (!p.conqueredThisTurn[bf.id] && bf.onConquer === 'draw1') {
      p.conqueredThisTurn[bf.id] = true;
      drawCards(who, 1);
    }
    checkWin();
  } else if (res.drewInstead) {
    addLog(`📜 Luật Điểm Cuối: ${label} Chinh Phục ${bf.name} nhưng chưa ghi điểm ở mọi Chiến Trường khác trong lượt → Rút 1 lá bài thay vì thắng ngay!`, 'log-score');
    spawnVfxFloat('📜 ĐIỂM CUỐI: RÚT 1 LÁ!', 'gold');
    playSfx('play');
  }
}

// --- SHOWDOWN ---
// --- OFFICIAL RIFTBOUND SHOWDOWN & COMBAT TRADING (DELEGATES TO RiftEngine) ---
function getUnitCombatMight(u, isAttacker) {
  return RiftEngine.getUnitCombatMight(u, isAttacker);
}

function isTankUnit(u) {
  return RiftEngine.isOwnTank(u);
}

function simulateDamageAssignment(units, totalDamage, priorityUid = null, isAttacker = false) {
  return RiftEngine.simulateDamageAssignment(units, totalDamage, isAttacker, priorityUid);
}

// --- SPELL CHOICE MODAL HELPERS (Discard / Target / Battlefield / Encore) ---
function showChoiceModal({ title, subtitle = '', options = [], multiSelect = 1, allowCancel = true }) {
  return new Promise(resolve => {
    let overlay = document.getElementById('spellChoiceModal');
    if (overlay) overlay.remove();
    overlay = document.createElement('div');
    overlay.id = 'spellChoiceModal';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '9999';
    const selected = new Set();
    const box = document.createElement('div');
    box.className = 'modal-box';
    box.style.maxWidth = '520px';
    box.innerHTML = `<h3 style="margin:0 0 6px;color:#ffd86b;">${title}</h3>` +
      (subtitle ? `<p style="margin:0 0 12px;font-size:0.85rem;color:#b8c7de;">${subtitle}</p>` : '') +
      `<div id="spellChoiceList" style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto;margin-bottom:12px;"></div>` +
      `<div style="display:flex;gap:8px;justify-content:flex-end;">` +
      (multiSelect > 1 ? `<button id="btnSpellChoiceConfirm" class="btn btn-primary btn-sm" disabled>Xác Nhận (${multiSelect})</button>` : '') +
      (allowCancel ? `<button id="btnSpellChoiceCancel" class="btn btn-outline btn-sm">Hủy</button>` : '') +
      `</div>`;
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const listEl = box.querySelector('#spellChoiceList');
    const confirmBtn = box.querySelector('#btnSpellChoiceConfirm');
    const cleanup = (val) => { overlay.remove(); resolve(val); };

    options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-outline btn-sm spell-choice-option';
      btn.dataset.choiceIndex = String(i);
      btn.style.textAlign = 'left';
      btn.style.justifyContent = 'flex-start';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (multiSelect === 1) {
          cleanup(opt.value);
          return;
        }
        if (selected.has(i)) {
          selected.delete(i);
          btn.classList.remove('btn-gold');
          btn.classList.add('btn-outline');
        } else if (selected.size < multiSelect) {
          selected.add(i);
          btn.classList.remove('btn-outline');
          btn.classList.add('btn-gold');
        }
        if (confirmBtn) confirmBtn.disabled = selected.size !== multiSelect;
      });
      listEl.appendChild(btn);
    });

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        const vals = [...selected].map(idx => options[idx].value);
        cleanup(vals);
      });
    }
    const cancelBtn = box.querySelector('#btnSpellChoiceCancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => cleanup(null));
  });
}

async function askDiscardChoice(actor, excludeCardUid) {
  const candidates = STATE[actor].hand.filter(c => c.uid !== excludeCardUid);
  if (candidates.length === 0) return null;
  return showChoiceModal({
    title: '🗑️ Get Excited! — Chọn 1 lá bài trên tay để bỏ',
    subtitle: 'Sát thương gây ra sẽ bằng đúng chi phí Energy của lá bài bạn chọn bỏ.',
    options: candidates.map(c => ({ label: `${c.name} (${c.cost || 0} Energy)`, value: c }))
  });
}

async function askUnitChoice(units, title) {
  if (!units || units.length === 0) return null;
  if (units.length === 1) return units[0];
  return showChoiceModal({
    title,
    options: units.map(u => ({
      label: `${u.name} (${RiftEngine.getUnitCombatMight(u, false)} Might${u.damage ? `, đã nhận ${u.damage} dmg` : ''})`,
      value: u
    }))
  });
}

async function askBattlefieldChoice(title) {
  return showChoiceModal({
    title,
    options: STATE.battlefields.map((bf, i) => ({
      label: `${bf.name} (Đồng minh: ${bf.playerUnits.length} | Địch: ${bf.aiUnits.length})`,
      value: i
    }))
  });
}

async function castEncoreSpell(actor, handIdx, card) {
  const p = STATE[actor];
  const opp = getOpponentOf(actor);
  const chosenModes = await showChoiceModal({
    title: '🎤 Encore — Chọn 2 trong 4 hiệu ứng',
    subtitle: 'Chọn đúng 2 hiệu ứng rồi bấm Xác Nhận.',
    multiSelect: 2,
    options: [
      { label: '1. Gây 2 sát thương lên 1 đơn vị', value: 'dmg2' },
      { label: '2. Triệu hồi 2 Tân Binh (1 Sức Mạnh) vào Căn Cứ', value: 'recruits2' },
      { label: '3. Cho tối đa 2 đơn vị mỗi con +1 Sức Mạnh lượt này', value: 'buff2' },
      { label: '4. Xem 2 lá đầu Bộ Bài Chính, rút 1 lá và đưa lá kia về đáy', value: 'scry2' }
    ]
  });
  if (!chosenModes || chosenModes.length !== 2) return;
  if (!spendEnergy(p, card.cost, card.powerCost || {})) return;
  p.hand.splice(handIdx, 1);
  p.trash.push(card);

  for (const mode of chosenModes) {
    if (mode === 'dmg2') {
      const targets = [...getAllUnitsOf(opp), ...getAllUnitsOf(actor)];
      const tgt = await askUnitChoice(targets, '🎤 Encore (1): Chọn 1 đơn vị để gây 2 sát thương');
      if (tgt) {
        const tgtOwner = findUnitByUid(opp, tgt.uid) ? opp : actor;
        tgt.damage = (tgt.damage || 0) + 2;
        addLog(`🎤 Encore gây 2 sát thương lên ${tgt.name}!`, actor === 'player' ? 'log-player' : 'log-ai');
        if (tgt.damage >= RiftEngine.getUnitCombatMight(tgt, false)) {
          removeUnit(tgtOwner, tgt.uid, true);
          addLog(`☠️ ${tgt.name} đã bị tiêu diệt!`, 'log-combat');
        }
      }
    } else if (mode === 'recruits2') {
      for (let k = 0; k < 2; k++) {
        p.base.push({
          uid: nextUid(),
          name: 'Tân Binh (Recruit)',
          enName: 'Recruit Token',
          type: 'unit',
          cost: 0,
          might: 1,
          exhausted: true,
          damage: 0,
          imageUrl: card.imageUrl,
          desc: 'Đơn vị Tân Binh 1 Sức Mạnh được triệu hồi từ Encore.'
        });
      }
      addLog(`🎤 Encore triệu hồi 2 Tân Binh (1 Sức Mạnh) vào Căn Cứ!`, actor === 'player' ? 'log-player' : 'log-ai');
    } else if (mode === 'buff2') {
      const units = [...getAllUnitsOf(actor), ...getAllUnitsOf(opp)];
      const picks = units.length <= 2 ? units : await showChoiceModal({
        title: '🎤 Encore (3): Chọn tối đa 2 đơn vị nhận +1 Sức Mạnh lượt này',
        multiSelect: Math.min(2, units.length),
        allowCancel: false,
        options: units.map(u => ({ label: `${u.name} (${RiftEngine.getUnitCombatMight(u, false)} Might)`, value: u }))
      });
      (picks || []).forEach(u => { u.tempMightMod = (u.tempMightMod || 0) + 1; });
      addLog(`🎤 Encore tăng +1 Sức Mạnh lượt này cho ${(picks || []).map(u => u.name).join(', ') || '0 đơn vị'}!`, actor === 'player' ? 'log-player' : 'log-ai');
    } else if (mode === 'scry2') {
      const top = [];
      if (p.deck.length > 0) top.push(p.deck.pop());
      if (p.deck.length > 0) top.push(p.deck.pop());
      if (top.length === 1) {
        p.hand.push(top[0]);
        addLog(`🎤 Encore rút ${top[0].name}!`, actor === 'player' ? 'log-player' : 'log-ai');
      } else if (top.length === 2) {
        const pick = await showChoiceModal({
          title: '🎤 Encore (4): Chọn 1 lá để RÚT (lá còn lại về đáy Bộ Bài)',
          allowCancel: false,
          options: top.map(c => ({ label: `${c.name} (${c.cost} Energy)`, value: c }))
        });
        const drawn = pick || top[0];
        const recycled = top.find(c => c !== drawn);
        p.hand.push(drawn);
        if (recycled) p.deck.unshift(recycled);
        addLog(`🎤 Encore rút ${drawn.name} và đưa ${recycled ? recycled.name : ''} về đáy Bộ Bài!`, actor === 'player' ? 'log-player' : 'log-ai');
      }
    }
  }
  render();
  updateCoachHint();
}

function getTotalPowerCost(card) {
  return Object.values(card?.powerCost || {}).reduce((s, v) => s + (v || 0), 0);
}

function canDefyLastSpell(sd, ownerKey) {
  if (!sd || !sd.lastSpell) return false;
  if (sd.lastSpell.owner === ownerKey) return false;
  const c = sd.lastSpell.card;
  return (c.cost || 0) <= 4 && getTotalPowerCost(c) <= 1;
}

function openShowdown(bfIndex, attacker) {
  STATE.showdown = {
    bfIndex,
    attacker,
    playerBonus: 0,
    aiBonus: 0,
    lastSpell: null,
    priorityTargetUid: null,
    playerTargetOrder: [],
    aiTargetOrder: [],
    reactionTurn: attacker,
    reactionStep: 0 // PvP: 0 = attacker reacts, 1 = privacy handoff, 2 = defender reacts
  };
  addLog(`⚔️ GIAO TRANH (SHOWDOWN) tại ${STATE.battlefields[bfIndex].name}!`, 'log-combat');
  playSfx('combat');
  renderShowdownModal();
  document.getElementById('showdownModal').classList.remove('hidden');
}

function renderShowdownModal() {
  const sd = STATE.showdown;
  if (!sd) return;
  const bf = STATE.battlefields[sd.bfIndex];
  document.getElementById('sdBattlefieldName').textContent = bf.name;

  const pIsAtk = sd.attacker === 'player';
  const pDefBonus = (bf.passive === 'defender_plus2' && bf.owner === 'player' && !pIsAtk) ? 2 : 0;
  const aDefBonus = (bf.passive === 'defender_plus2' && bf.owner === 'ai' && pIsAtk) ? 2 : 0;

  const pMight = bf.playerUnits.reduce((s, u) => s + RiftEngine.getUnitCombatMight(u, pIsAtk, 0, true), 0) + sd.playerBonus + pDefBonus;
  const aMight = bf.aiUnits.reduce((s, u) => s + RiftEngine.getUnitCombatMight(u, !pIsAtk, 0, true), 0) + sd.aiBonus + aDefBonus;

  const aiOutcome = simulateDamageAssignment(bf.aiUnits, pMight, sd.playerTargetOrder, !pIsAtk);
  const plOutcome = simulateDamageAssignment(bf.playerUnits, aMight, sd.aiTargetOrder, pIsAtk);

  document.getElementById('sdPlayerMight').textContent = pMight + (sd.playerBonus ? ` (+${sd.playerBonus} Phản Ứng)` : '');
  document.getElementById('sdAiMight').textContent = aMight + (sd.aiBonus ? ` (+${sd.aiBonus} Phản Ứng)` : '');

  const plEl = document.getElementById('sdPlayerUnits');
  plEl.innerHTML = '';
  bf.playerUnits.forEach(u => {
    const oc = plOutcome[u.uid] || { assigned: 0, dead: false };
    const badge = oc.dead ? '<div class="sd-trade-badge dead">☠️ Bị hạ</div>'
      : oc.assigned > 0 ? `<div class="sd-trade-badge hurt">💔 -${oc.assigned}</div>`
      : '<div class="sd-trade-badge safe">💚 Sống</div>';
    const card = document.createElement('div');
    card.className = `card mini ${sd.aiTargetOrder[0] === u.uid ? 'selected' : ''}`;
    card.title = STATE.mode === 'pvp' ? 'P2 nhấn để ưu tiên phân bổ sát thương lên đơn vị này trước' : '';
    card.innerHTML = `${badge}<img class="card-art" src="${u.imageUrl}" /><div class="card-overlay-bottom"><div class="card-name">${isTankUnit(u) ? '🛡️ ' : ''}${u.name}</div><div class="rb-badge-might">${RB_ICONS.might}${getUnitCombatMight(u, pIsAtk)}</div></div>`;
    if (STATE.mode === 'pvp') {
      card.addEventListener('click', () => {
        sd.aiTargetOrder = [u.uid, ...sd.aiTargetOrder.filter(x => x !== u.uid)];
        renderShowdownModal();
      });
    }
    plEl.appendChild(card);
  });

  const aiEl = document.getElementById('sdAiUnits');
  aiEl.innerHTML = '';
  bf.aiUnits.forEach(u => {
    const oc = aiOutcome[u.uid] || { assigned: 0, dead: false };
    const badge = oc.dead ? '<div class="sd-trade-badge dead">☠️ Bị hạ</div>'
      : oc.assigned > 0 ? `<div class="sd-trade-badge hurt">💔 -${oc.assigned}</div>`
      : '<div class="sd-trade-badge safe">💚 Sống</div>';
    const card = document.createElement('div');
    card.className = `card mini ${sd.playerTargetOrder[0] === u.uid ? 'selected' : ''}`;
    card.title = 'Nhấn để ưu tiên phân bổ sát thương tiêu diệt đơn vị này trước';
    card.innerHTML = `${badge}<img class="card-art" src="${u.imageUrl}" /><div class="card-overlay-bottom"><div class="card-name">${isTankUnit(u) ? '🛡️ ' : ''}${u.name}</div><div class="rb-badge-might">${RB_ICONS.might}${getUnitCombatMight(u, !pIsAtk)}</div></div>`;
    card.addEventListener('click', () => {
      sd.playerTargetOrder = [u.uid, ...sd.playerTargetOrder.filter(x => x !== u.uid)];
      sd.priorityTargetUid = u.uid;
      renderShowdownModal();
    });
    aiEl.appendChild(card);
  });

  const container = document.getElementById('sdReactions');
  container.innerHTML = '';
  const resolveBtn = document.getElementById('btnResolveShowdown');

  // PvP chung máy: phản ứng lần lượt, có màn hình che khi đổi người (không hiện bài 2 người cùng lúc!)
  if (STATE.mode === 'pvp' && sd.reactionStep === 1) {
    const defKey = RiftEngine.getOpponent(sd.attacker);
    const defLabel = defKey === 'player' ? 'Người Chơi 1' : 'Người Chơi 2';
    const readyBtn = document.createElement('button');
    readyBtn.className = 'btn btn-primary btn-sm';
    readyBtn.textContent = `🔒 Che bài xong — ${defLabel} bấm Sẵn Sàng để xem bài Phản Ứng`;
    readyBtn.addEventListener('click', () => {
      sd.reactionTurn = defKey;
      sd.reactionStep = 2;
      renderShowdownModal();
    });
    container.appendChild(readyBtn);
    resolveBtn.disabled = true;
    return;
  }

  resolveBtn.disabled = STATE.mode === 'pvp' && sd.reactionStep === 0;
  const owners = RiftEngine.getShowdownReactionOwners(STATE.mode, getActiveHumanKey(), sd.reactionTurn);
  let anyReaction = false;

  const SUPPORTED_SD_EFFECTS = new Set([
    'assault_3', 'combat_buff_2', 'combat_buff_3', 'defy', 'rune_prison',
    'find_your_center', 'disintegrate', 'get_excited',
    'high_note', 'moonlight_affliction', 'for_demacia'
  ]);
  owners.forEach(ownerKey => {
    const usableSd = RiftEngine.getUsableActions(STATE, ownerKey, 'SHOWDOWN_OPEN');
    const reactions = STATE[ownerKey].hand.filter(c => {
      const spd = RiftEngine.getCardSpeed(c);
      return (spd === 'REACTION' || spd === 'ACTION') && c.type === 'spell';
    });
    if (reactions.length === 0) return;
    anyReaction = true;
    const ownerLabel = ownerKey === 'player' ? (STATE.mode === 'pvp' ? 'Người Chơi 1' : 'Bạn') : 'Người Chơi 2';
    const oppKey = RiftEngine.getOpponent(ownerKey);
    const isAtk = ownerKey === sd.attacker;
    reactions.forEach(c => {
      const isSupported = SUPPORTED_SD_EFFECTS.has(c.effect);
      const defyBlocked = c.effect === 'defy' && !canDefyLastSpell(sd, ownerKey);
      const canPay = isSupported && !defyBlocked && usableSd.hand[c.uid]?.usable;
      const bonus = RiftEngine.getCombatSpellBonus(c, isAtk);
      const btn = document.createElement('button');
      btn.className = 'btn btn-gold btn-sm';
      btn.disabled = !canPay;
      btn.innerHTML = `${STATE.mode === 'pvp' ? `[${ownerLabel}] ` : ''}${c.name} <span class="rb-badge-energy">${RB_ICONS.energy}${c.cost}</span>` +
        (!isSupported ? ' <small>(chưa hỗ trợ)</small>'
          : defyBlocked ? ' <small>(cần phép địch ≤4E/≤1P)</small>'
          : (c.effect === 'assault_3' && !isAtk ? ' <small>(+0 khi thủ)</small>' : ''));
      btn.addEventListener('click', async () => {
        if (!isSupported || defyBlocked) return;
        const oppLane = ownerKey === 'player' ? bf.aiUnits : bf.playerUnits;
        const myLane = ownerKey === 'player' ? bf.playerUnits : bf.aiUnits;

        if (c.effect === 'defy') {
          if (!canDefyLastSpell(sd, ownerKey)) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          const counteredName = sd.lastSpell.card.name;
          if (typeof sd.lastSpell.revert === 'function') sd.lastSpell.revert();
          sd.lastSpell = null;
          addLog(`🛡️ ${ownerLabel} dùng Defy phản phép — vô hiệu hóa ${counteredName}!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'rune_prison') {
          const target = await askUnitChoice(oppLane, '⛓️ Rune Prison: Chọn 1 đơn vị địch để Làm Choáng');
          if (!target) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          target.stunned = true;
          sd.lastSpell = { owner: ownerKey, card: c, revert: () => { target.stunned = false; } };
          addLog(`⛓️ ${ownerLabel} dùng Rune Prison Làm Choáng ${target.name} trong Showdown!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'disintegrate') {
          const target = await askUnitChoice(oppLane, '💥 Disintegrate: Chọn 1 đơn vị địch tại Chiến Trường để gây 3 sát thương');
          if (!target) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          const prevDmg = target.damage || 0;
          target.damage = prevDmg + 3;
          let killed = false;
          if (target.damage >= RiftEngine.getUnitCombatMight(target, oppKey === sd.attacker)) {
            killed = true;
            removeUnit(oppKey, target.uid, true);
            drawCards(ownerKey, 1);
          }
          sd.lastSpell = {
            owner: ownerKey,
            card: c,
            revert: () => {
              target.damage = prevDmg;
              if (killed) {
                const tIdx = STATE[oppKey].trash.findIndex(x => x.uid === target.uid);
                if (tIdx !== -1) STATE[oppKey].trash.splice(tIdx, 1);
                oppLane.push(target);
              }
            }
          };
          addLog(`💥 ${ownerLabel} dùng Disintegrate gây 3 sát thương lên ${target.name}${killed ? ' (hạ & rút 1 lá!)' : ''}!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'get_excited') {
          const target = await askUnitChoice(oppLane, '💥 Get Excited!: Chọn 1 đơn vị địch tại Chiến Trường');
          if (!target) return;
          const disc = await askDiscardChoice(ownerKey, c.uid);
          if (!disc) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid && x.uid !== disc.uid);
          STATE[ownerKey].trash.push(disc);
          const dmg = disc.cost || 0;
          const prevDmg = target.damage || 0;
          target.damage = prevDmg + dmg;
          let killed = false;
          if (target.damage >= RiftEngine.getUnitCombatMight(target, oppKey === sd.attacker)) {
            killed = true;
            removeUnit(oppKey, target.uid, true);
          }
          sd.lastSpell = {
            owner: ownerKey,
            card: c,
            revert: () => {
              target.damage = prevDmg;
              if (killed) {
                const tIdx = STATE[oppKey].trash.findIndex(x => x.uid === target.uid);
                if (tIdx !== -1) STATE[oppKey].trash.splice(tIdx, 1);
                oppLane.push(target);
              }
            }
          };
          addLog(`💥 ${ownerLabel} dùng Get Excited! bỏ ${disc.name} (${dmg}E) gây ${dmg} sát thương lên ${target.name}!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'high_note' || c.effect === 'moonlight_affliction') {
          const allSdUnits = [...oppLane, ...myLane];
          const target = await askUnitChoice(allSdUnits, `🎵 ${c.name}: Chọn 1 đơn vị để giảm Sức Mạnh lượt này`);
          if (!target) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          const exhaustedCount = getAllUnitsOf(ownerKey).filter(u => u.exhausted).length;
          const delta = c.effect === 'high_note' ? exhaustedCount : 10;
          target.tempMightMod = (target.tempMightMod || 0) - delta;
          sd.lastSpell = { owner: ownerKey, card: c, revert: () => { target.tempMightMod = (target.tempMightMod || 0) + delta; } };
          addLog(`🎵 ${ownerLabel} dùng ${c.name}: ${target.name} bị -${delta} Sức Mạnh lượt này!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'for_demacia') {
          const bfIdx = await askBattlefieldChoice('🛡️ For Demacia!: Chọn 1 Chiến Trường cho đồng minh nhận [Shield 2]');
          if (bfIdx === null || bfIdx === undefined) return;
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          const lane = RiftEngine.getLane(STATE.battlefields[bfIdx], ownerKey);
          lane.forEach(u => { u.tempShield = (u.tempShield || 0) + 2; });
          sd.lastSpell = { owner: ownerKey, card: c, revert: () => { lane.forEach(u => { u.tempShield = Math.max(0, (u.tempShield || 0) - 2); }); } };
          addLog(`🛡️ ${ownerLabel} dùng For Demacia! tại ${STATE.battlefields[bfIdx].name}: đồng minh nhận [Shield 2] lượt này!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else if (c.effect === 'find_your_center') {
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          drawCards(ownerKey, 1);
          if (STATE[ownerKey].runeDeck.length > 0) { const r = STATE[ownerKey].runeDeck.pop(); r.exhausted = true; STATE[ownerKey].runes.push(r); }
          sd.lastSpell = { owner: ownerKey, card: c, revert: () => {} };
          addLog(`✨ ${ownerLabel} dùng Find Your Center: Rút 1 lá & lật 1 Cổ Ngữ xoay ngang!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        } else {
          if (!spendEnergy(STATE[ownerKey], c.cost, c.powerCost || {})) return;
          STATE[ownerKey].trash.push(c);
          STATE[ownerKey].hand = STATE[ownerKey].hand.filter(x => x.uid !== c.uid);
          if (ownerKey === 'player') sd.playerBonus += bonus;
          else sd.aiBonus += bonus;
          sd.lastSpell = {
            owner: ownerKey,
            card: c,
            revert: () => {
              if (ownerKey === 'player') sd.playerBonus -= bonus;
              else sd.aiBonus -= bonus;
            }
          };
          addLog(`⚡ ${ownerLabel} dùng ${c.name} → +${bonus} Sức Mạnh!`, ownerKey === 'player' ? 'log-player' : 'log-ai');
        }
        renderShowdownModal();
        render();
      });
      container.appendChild(btn);
    });
  });

  if (!anyReaction) {
    container.innerHTML = '<span style="font-size:0.78rem;color:#8da2c0;">Không có Phép Phản Ứng trên tay.</span>';
  }

  if (STATE.mode === 'pvp' && sd.reactionStep === 0) {
    const passBtn = document.createElement('button');
    passBtn.className = 'btn btn-outline btn-sm';
    passBtn.textContent = 'Xong Phản Ứng → Chuyển Sang Đối Thủ ➔';
    passBtn.addEventListener('click', () => {
      sd.reactionStep = 1;
      renderShowdownModal();
    });
    container.appendChild(passBtn);
  }
}

async function resolveShowdown() {
  const sd = STATE.showdown;
  if (!sd || STATE.animating) return;
  if (STATE.tutorial.active) {
    if (STATE.tutorial.showingExplain) {
      triggerWrongTutorialFeedback();
      return;
    }
    const curStep = getCurrentTutorialStep();
    if (curStep && curStep.expect.action === 'sdResolveWithCleave' && (sd.playerBonus || 0) < 3) {
      triggerWrongTutorialFeedback();
      return;
    }
  }
  const bf = STATE.battlefields[sd.bfIndex];

  const pIsAtk = sd.attacker === 'player';
  const pDefBonus = (bf.passive === 'defender_plus2' && bf.owner === 'player' && !pIsAtk) ? 2 : 0;
  const aDefBonus = (bf.passive === 'defender_plus2' && bf.owner === 'ai' && pIsAtk) ? 2 : 0;

  const pDmg = bf.playerUnits.reduce((s, u) => s + RiftEngine.getUnitCombatMight(u, pIsAtk, 0, true), 0) + sd.playerBonus + pDefBonus;
  const aDmg = bf.aiUnits.reduce((s, u) => s + RiftEngine.getUnitCombatMight(u, !pIsAtk, 0, true), 0) + sd.aiBonus + aDefBonus;

  // Chạy hiệu ứng Đòn đánh 3 nhịp + Số sát thương nảy + Âm thanh khớp va chạm!
  STATE.animating = true;
  try {
    await playCombatStrikeSequence({ pDmg, aDmg });
  } finally {
    STATE.animating = false;
  }

  const aiOutcome = simulateDamageAssignment(bf.aiUnits, pDmg, sd.playerTargetOrder, !pIsAtk);
  const plOutcome = simulateDamageAssignment(bf.playerUnits, aDmg, sd.aiTargetOrder, pIsAtk);

  const bfEl = document.querySelector(`#battlefieldsRow .battlefield-card:nth-child(${sd.bfIndex + 1})`);
  const survAI = [];
  for (const u of bf.aiUnits) {
    const oc = aiOutcome[u.uid] || { assigned: 0, dead: false };
    u.damage = (u.damage || 0) + oc.assigned;
    if (oc.dead) {
      shatterUnitToTrash(bfEl, '#aiTrashCount', '#ff2a6d');
      STATE.ai.trash.push(u);
      addLog(`☠️ ${u.name} của AI bị hạ trong pha Trade!`, 'log-combat');
    } else survAI.push(u);
  }
  const survPl = [];
  for (const u of bf.playerUnits) {
    const oc = plOutcome[u.uid] || { assigned: 0, dead: false };
    u.damage = (u.damage || 0) + oc.assigned;
    if (oc.dead) {
      shatterUnitToTrash(bfEl, '#playerTrashCount', '#00f0ff');
      STATE.player.trash.push(u);
      addLog(`☠️ ${u.name} của Bạn bị hạ trong pha Trade!`, 'log-combat');
    } else survPl.push(u);
  }

  bf.aiUnits = survAI;
  bf.playerUnits = survPl;

  if (bf.playerUnits.length > 0 && bf.aiUnits.length === 0) conquerBattlefield(sd.bfIndex, 'player');
  else if (bf.aiUnits.length > 0 && bf.playerUnits.length === 0) conquerBattlefield(sd.bfIndex, 'ai');
  else if (bf.playerUnits.length > 0 && bf.aiUnits.length > 0) {
    if (sd.attacker === 'player') { STATE.player.base.push(...bf.playerUnits); bf.playerUnits = []; addLog('↩️ Bất phân thắng bại — đơn vị tấn công rút về Căn Cứ (giữ sát thương tới cuối lượt).', 'log-combat'); }
    else { STATE.ai.base.push(...bf.aiUnits); bf.aiUnits = []; addLog('↩️ Bất phân thắng bại — đơn vị AI rút về Căn Cứ.', 'log-combat'); }
    RiftEngine.syncBattlefieldControl(bf);
  } else {
    RiftEngine.syncBattlefieldControl(bf);
    addLog('💥 Hai bên Trade đổi mạng 1-1! Không ai kiểm soát Chiến Trường.', 'log-combat');
  }

  // Luật #1: Sau mỗi combat, hồi toàn bộ damage của mọi unit!
  RiftEngine.healAllUnits(STATE);

  STATE.showdown = null;
  document.getElementById('showdownModal').classList.add('hidden');
  render();
  const curTutStep = getCurrentTutorialStep();
  if (STATE.tutorial.active && curTutStep && ['sdResolve', 'sdResolveWithCleave', 'sdResolveWin8'].includes(curTutStep.expect.action)) {
    completeCurrentTutorialStep();
  } else updateCoachHint();
}

// --- AI TURN (STEP-BY-STEP WITH EXPLANATIONS & SUMMARY) ---
async function runAITurn() {
  const ai = STATE.ai;
  const summary = [];

  if (STATE.tutorial.active && STATE.turn === 1) {
    const unitIdx = ai.hand.findIndex(c => c.type === 'unit' && RiftEngine.canPayCost(ai, c.cost, c.powerCost || {}).ok);
    if (unitIdx !== -1) {
      const c = ai.hand.splice(unitIdx, 1)[0];
      const res = RiftEngine.playUnit(STATE, 'ai', c, { payAccelerate: false });
      const whyCtx = {
        code: 'PLAY_UNIT',
        happened: `Máy triệu hồi ${c.name} (${c.might} Sức Mạnh) vào Căn Cứ.`,
        example: `Máy trả ${res.paidEnergy} Energy để gọi ${c.name}. Quân này xoay ngang 90° nên lượt này chưa tấn công được, lượt sau mới di chuyển.`
      };
      addLog(`🤖 AI triệu hồi ${c.name} vào Căn Cứ.`, 'log-ai', whyCtx);
      summary.push({ text: `Triệu hồi ${c.name} (${c.might} Sức Mạnh) vào Căn Cứ.`, whyCtx });
      render();
      await showAiStep({
        title: `Máy triệu hồi ${c.name}`,
        desc: `Máy dùng ${res.paidEnergy} Năng Lượng để gọi ${c.name} (${c.might} Sức Mạnh) chuẩn bị cho lượt sau. Hiện quân này đang xoay ngang 90° nên chưa gây nguy hiểm ngay cho bạn.`,
        imgUrl: c.imageUrl,
        highlightSelector: '#aiBaseMat',
        whyCtx
      });
    }
    await showAiSummaryModal(summary);
    endTurn('ai');
    return;
  }

  // 1. Play Champion if usable (dùng chung getUsableActions)
  let aiUsable = RiftEngine.getUsableActions(STATE, 'ai', 'MAIN_OPEN');
  if (aiUsable.champion.usable) {
    const res = RiftEngine.playUnit(STATE, 'ai', ai.champion, { payAccelerate: false });
    if (res.played) {
      ai.champion.inZone = false;
      const whyCtx = {
        code: 'PLAY_CHAMPION',
        happened: `Máy triệu hồi Tướng Chủ Lực ${res.unit.name} (${res.unit.might} Sức Mạnh).`,
        example: `Máy đủ ${res.paidEnergy} Energy + Power nên gọi Tướng Chủ Lực ra Căn Cứ để chuẩn bị tranh chấp Chiến Trường.`
      };
      addLog(`👑 AI triệu hồi Tướng Chủ Lực ${res.unit.name}!`, 'log-ai', whyCtx);
      summary.push({ text: `Triệu hồi Tướng Chủ Lực ${res.unit.name} (${res.unit.might} Sức Mạnh).`, whyCtx });
      render();
      await showAiStep({
        title: `Máy triệu hồi Tướng Chủ Lực: ${res.unit.name}`,
        desc: `Máy gọi Tướng mạnh nhất (${res.unit.might} Sức Mạnh) ra Căn Cứ. Lượt sau Tướng này sẽ Sẵn Sàng tiến ra Chiến Trường — bạn nên chuẩn bị quân hoặc phép đối phó!`,
        imgUrl: res.unit.imageUrl,
        highlightSelector: '#aiBaseMat',
        whyCtx
      });
      await promptPlayerReaction(`Máy vừa triệu hồi ${res.unit.name}`);
    }
  }

  // 2. Play units from hand (dùng chung getUsableActions)
  let played = true;
  while (played && !STATE.gameOver) {
    played = false;
    aiUsable = RiftEngine.getUsableActions(STATE, 'ai', 'MAIN_OPEN');
    const idx = ai.hand.findIndex(c => c.type === 'unit' && aiUsable.hand[c.uid]?.usable);
    if (idx !== -1) {
      const c = ai.hand.splice(idx, 1)[0];
      const res = RiftEngine.playUnit(STATE, 'ai', c, { payAccelerate: false });
      if (res.played) {
        const whyCtx = {
          code: 'PLAY_UNIT',
          happened: `Máy triệu hồi ${c.name} (${c.might} Sức Mạnh).`,
          example: `Máy xoay ${res.paidEnergy} Cổ Ngữ trả Energy. ${c.name} vào Căn Cứ trong trạng thái xoay ngang 90°.`
        };
        addLog(`🤖 AI triệu hồi ${c.name} (${c.might} Sức Mạnh).`, 'log-ai', whyCtx);
        summary.push({ text: `Triệu hồi ${c.name} (${c.might} Sức Mạnh).`, whyCtx });
        played = true;
        render();
        await showAiStep({
          title: `Máy triệu hồi ${c.name}`,
          desc: `Máy bổ sung lực lượng ${c.might} Sức Mạnh vào Căn Cứ để lượt sau đi chiếm Chiến Trường.`,
          imgUrl: c.imageUrl,
          highlightSelector: '#aiBaseMat',
          whyCtx
        });
      }
    }
  }

  // 3. Move ready units to Battlefields
  for (const unit of ai.base.filter(u => !u.exhausted)) {
    if (STATE.gameOver) return;
    let targetIdx = STATE.battlefields.findIndex(bf => bf.owner !== 'ai' && bf.playerUnits.length === 0);
    if (targetIdx === -1) {
      targetIdx = STATE.battlefields.findIndex(bf => bf.owner !== 'ai' && unit.might >= bf.playerUnits.reduce((s, u) => s + u.might, 0));
    }
    if (targetIdx !== -1) {
      const bf = STATE.battlefields[targetIdx];
      showAiArrow(`[data-uid="${unit.uid}"]`, `#battlefieldsRow .battlefield-card:nth-child(${targetIdx + 1})`);
      await showAiStep({
        title: `Máy chuẩn bị tấn công ${bf.name}!`,
        desc: `Mũi tên đỏ chỉ hướng ${unit.name} (${unit.might} Sức Mạnh) sắp tiến vào ${bf.name}!`,
        imgUrl: unit.imageUrl,
        highlightSelector: `#battlefieldsRow .battlefield-card:nth-child(${targetIdx + 1})`,
        whyCtx: {
          code: 'MOVE_TO_BF',
          happened: `Máy di chuyển ${unit.name} (${unit.might} Sức Mạnh) vào ${bf.name}.`,
          example: `Máy xoay ngang ${unit.name} để tiến vào ${bf.name} nhằm Chinh Phục (+1 điểm) hoặc ép Giao Tranh với bạn.`
        }
      });
      hideAiArrow();
      const moveRes = RiftEngine.moveUnitToBattlefield(STATE, 'ai', unit.uid, targetIdx);
      if (!moveRes.moved) continue;
      addLog(`🏃 AI di chuyển ${unit.name} vào ${bf.name}!`, 'log-ai');
      summary.push({ text: `Di chuyển ${unit.name} vào ${bf.name}.` });
      render();

      if (moveRes.opensShowdown) {
        // Luật #1 mới: AI vào BF chưa sở hữu (kể cả không có địch) phải mở Showdown để người chơi được phản ứng rồi mới Conquer!
        openShowdown(targetIdx, 'ai');
        while (STATE.showdown !== null) await sleep(200);
        if (STATE.gameOver) return;
      } else {
        conquerBattlefield(targetIdx, 'ai');
        render();
        if (STATE.gameOver) return;
      }
    }
  }

  if (summary.length === 0) {
    summary.push({ text: 'Máy không có nước đi mới trong lượt này và kết thúc lượt.' });
  }
  await showAiSummaryModal(summary);
  endTurn('ai');
}

// --- UTILITIES ---
function findUnitByUid(who, uid) {
  return RiftEngine.findUnit(STATE, who, uid);
}

function removeUnit(who, uid, toTrash) {
  RiftEngine.removeUnitFromBoard(STATE, who, uid, toTrash);
}

function updateCoachHint() {
  if (STATE.gameOver || STATE.activePlayer !== 'player' || STATE.tutorial.active) return;
  const p = STATE.player;
  const ready = getReadyRuneCount(p);
  if (p.base.some(u => !u.exhausted)) setCoach('💡 Nhấn vào đơn vị Sẵn Sàng ở Căn Cứ → nhấn Chiến Trường để Chinh Phục (+1 điểm)!');
  else if (p.hand.some(c => c.cost <= ready && !c.reaction)) setCoach(`💡 Bạn có ${ready} Cổ Ngữ sẵn sàng — nhấn vào lá bài viền xanh trên tay để đánh!`);
  else if (p.champion.inZone && ready >= p.champion.cost) setCoach(`👑 Đủ Năng Lượng triệu hồi Tướng Chủ Lực ${p.champion.name} ở góc trái!`);
  else setCoach('✅ Hết nước đi chính — nhấn "KẾT THÚC LƯỢT" ở góc phải dưới.');
}

// --- DOM RECONCILIATION BY UID + FLIP ANIMATION ENGINE (BƯỚC 1) ---
const CARD_DOM_CACHE = new Map(); // uid -> HTMLElement

function captureFlipRects() {
  const rects = new Map();
  document.querySelectorAll('[data-uid]').forEach(el => {
    const uid = el.dataset.uid;
    if (!uid) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      rects.set(uid, { left: r.left, top: r.top, width: r.width, height: r.height });
    }
  });
  return rects;
}

function playFlipTransitions(prevRects) {
  if (STATE.reduceMotion) return;
  document.querySelectorAll('[data-uid]').forEach(el => {
    const uid = el.dataset.uid;
    const prev = prevRects.get(uid);
    if (!prev) return; // Lá mới -> chỉ chạy card-enter, không FLIP

    const targetTransform = el.dataset.baseTransform || '';
    const next = el.getBoundingClientRect();
    const dx = prev.left - next.left;
    const dy = prev.top - next.top;
    if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) return;

    // INVERT: đặt ngay về vị trí cũ không transition
    el.classList.add('card-flipping');
    el.style.transition = 'none';
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) ${targetTransform}`;

    // Force reflow
    void el.offsetWidth;

    // PLAY: trượt mượt về vị trí mới (chỉ animate transform & opacity)
    requestAnimationFrame(() => {
      el.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
      el.style.transform = targetTransform;
      const cleanup = () => {
        el.classList.remove('card-flipping');
        el.style.transition = '';
        el.removeEventListener('transitionend', cleanup);
      };
      el.addEventListener('transitionend', cleanup);
      setTimeout(cleanup, 420);
    });
  });
}

function reconcileContainer(container, desiredElements, preserveSelector = null) {
  const desiredSet = new Set(desiredElements);
  Array.from(container.children).forEach(child => {
    if (preserveSelector && child.matches(preserveSelector)) return;
    if (!desiredSet.has(child)) child.remove();
  });
  desiredElements.forEach(el => {
    if (el.parentNode !== container) {
      container.appendChild(el);
    }
  });
}

function getOrCreateCardEl(uid, prevRects) {
  let el = CARD_DOM_CACHE.get(uid);
  const isNew = !el || !prevRects.has(uid);
  if (!el) {
    el = document.createElement('div');
    el.dataset.uid = uid;
    CARD_DOM_CACHE.set(uid, el);
  }
  return { el, isNew };
}

function pruneUnusedCardCache(activeUids) {
  for (const uid of CARD_DOM_CACHE.keys()) {
    if (!activeUids.has(uid)) {
      CARD_DOM_CACHE.delete(uid);
    }
  }
}

// --- RENDER (GIỮ PHẦN TỬ THEO UID + FLIP) ---
function render() {
  if (!STATE.player || !STATE.ai) return;

  // FIRST: chụp vị trí cũ của mọi lá trước khi cập nhật DOM
  const prevRects = captureFlipRects();
  const activeUids = new Set();

  // Vertical 0 -> 8 Score Track
  const stNodes = document.getElementById('scoreTrackNodes');
  let stHtml = '';
  for (let i = STATE.winPoints; i >= 0; i--) {
    const hasP = STATE.player.points === i;
    const hasA = STATE.ai.points === i;
    const cls = (hasP && hasA) ? 'has-both' : hasP ? 'has-player' : hasA ? 'has-ai' : '';
    stHtml += `<div class="st-node ${i === STATE.winPoints ? 'win-node' : ''} ${cls}">${i === STATE.winPoints ? '🏆' : i}</div>`;
  }
  stNodes.innerHTML = stHtml;
  const vp = document.getElementById('stValPlayer');
  const va = document.getElementById('stValAi');
  if (vp) vp.textContent = STATE.player.points;
  if (va) va.textContent = STATE.ai.points;
  // Bước 3: Khi có người đạt 7 điểm (winPoints - 1) -> thanh điểm đập nhịp!
  const isMatchPoint = STATE.player.points >= STATE.winPoints - 1 || STATE.ai.points >= STATE.winPoints - 1;
  document.getElementById('scoreTrackCol')?.classList.toggle('score-matchpoint', isMatchPoint);

  document.getElementById('turnBadge').textContent = `Lượt ${STATE.turn} · ${STATE.activePlayer === 'player' ? 'Bạn' : (STATE.mode === 'pvp' ? 'Người Chơi 2' : 'AI')}`;
  document.getElementById('aiDeckName').textContent = STATE.ai.deckDef.name;
  document.getElementById('aiHandCount').textContent = STATE.ai.hand.length;
  document.getElementById('aiDeckCount').textContent = STATE.ai.mainDeck.length;
  document.getElementById('aiTrashCount').textContent = STATE.ai.trash.length;
  document.getElementById('aiRuneReady').textContent = getReadyRuneCount(STATE.ai);
  document.getElementById('aiRuneTotal').textContent = STATE.ai.runes.length;

  document.getElementById('playerDeckCount').textContent = STATE.player.mainDeck.length;
  document.getElementById('playerRuneDeckCount').textContent = STATE.player.runeDeck.length;
  document.getElementById('playerTrashCount').textContent = STATE.player.trash.length;
  document.getElementById('playerRuneReady').textContent = getReadyRuneCount(STATE.player);
  document.getElementById('playerRuneTotal').textContent = STATE.player.runes.length;

  document.getElementById('btnEndTurn').disabled = !(isHumanTurn() && STATE.phase === 'ACTION' && !STATE.gameOver);

  const handOwnerKey = getActiveHumanKey();
  const uiContext = STATE.showdown ? 'SHOWDOWN_OPEN' : 'MAIN_OPEN';
  const usable = RiftEngine.getUsableActions(STATE, handOwnerKey, uiContext);

  renderLegendSlot('aiLegendSlot', STATE.ai.deckDef.legend);
  renderLegendSlot('playerLegendSlot', STATE.player.deckDef.legend, usable.legend);
  renderChampSlot('aiChampSlot', STATE.ai.champion, STATE.mode === 'pvp' && STATE.activePlayer === 'ai', handOwnerKey === 'ai' ? usable.champion : null);
  renderChampSlot('playerChampSlot', STATE.player.champion, STATE.activePlayer === 'player', handOwnerKey === 'player' ? usable.champion : null);

  // Reconcile Runes by uid
  reconcileRunes('aiRunes', STATE.ai.runes, prevRects, activeUids);
  reconcileRunes('playerRunes', STATE.player.runes, prevRects, activeUids);

  // Reconcile Battlefields (không xóa & tạo lại nếu cùng 2 battlefield)
  const bfRow = document.getElementById('battlefieldsRow');
  const existingBfs = Array.from(bfRow.children);
  const sameBfs = existingBfs.length === STATE.battlefields.length &&
    STATE.battlefields.every((bf, i) => existingBfs[i].dataset.bfId === bf.id);

  if (!sameBfs) {
    bfRow.innerHTML = '';
    STATE.battlefields.forEach((bf, idx) => {
      const div = document.createElement('div');
      div.dataset.bfId = bf.id;
      div.style.backgroundImage = `url('${bf.imageUrl}')`;
      div.innerHTML = `
        <div class="bf-header">
          <span class="bf-name">${bf.name} <small style="opacity:0.7;">(${bf.enName})</small></span>
          <span class="bf-owner-badge" id="bf_owner_${idx}"></span>
        </div>
        <div class="bf-effect">${bf.effectText}</div>
        <div class="bf-lanes">
          <div class="bf-lane" id="bf_ai_${idx}"><span class="bf-lane-label">AI</span></div>
          <div class="bf-lane" id="bf_pl_${idx}"><span class="bf-lane-label">BẠN</span></div>
        </div>
        <div class="bf-might-bar">
          <span class="bf-might-ai" id="bf_might_ai_${idx}">AI: 0</span>
          <span class="bf-might-pl" id="bf_might_pl_${idx}">Bạn: 0</span>
        </div>
        <div class="bf-move-cta hidden" id="bf_cta_${idx}"><span>⚔️ NHẤN ĐỂ DI CHUYỂN VÀO ĐÂY</span></div>
      `;
      div.addEventListener('click', (e) => {
        if (e.target.closest('.card')) return;
        onBattlefieldClick(idx);
      });
      bindBattlefieldDrop(div, idx);
      bfRow.appendChild(div);
    });
  }

  STATE.battlefields.forEach((bf, idx) => {
    const div = bfRow.children[idx];
    const ownerCls = bf.owner === 'player' ? 'owner-player' : bf.owner === 'ai' ? 'owner-ai' : '';
    const targetCls = (STATE.selectedUnitUid || STATE.pendingCardTarget?.type === 'deploy_bf') ? 'move-target' : '';
    div.className = `battlefield-card ${ownerCls} ${targetCls}`;

    const badge = document.getElementById(`bf_owner_${idx}`);
    if (badge) {
      badge.textContent = bf.owner === 'player' ? 'Bạn kiểm soát' : bf.owner === 'ai' ? (STATE.mode === 'pvp' ? 'P2 kiểm soát' : 'AI kiểm soát') : 'Chưa ai chiếm';
      badge.className = `bf-owner-badge ${bf.owner === 'player' ? 'player' : bf.owner === 'ai' ? 'ai' : ''}`;
    }

    const cta = document.getElementById(`bf_cta_${idx}`);
    if (cta) {
      const myLane = handOwnerKey === 'player' ? bf.playerUnits : bf.aiUnits;
      const showCta = Boolean(STATE.selectedUnitUid && !myLane.some(u => u.uid === STATE.selectedUnitUid));
      cta.classList.toggle('hidden', !showCta);
    }

    renderUnitRow(`bf_ai_${idx}`, bf.aiUnits, 'ai', true, handOwnerKey === 'ai' ? usable.units : null, prevRects, activeUids);
    renderUnitRow(`bf_pl_${idx}`, bf.playerUnits, 'player', true, handOwnerKey === 'player' ? usable.units : null, prevRects, activeUids);

    const aiMightSum = bf.aiUnits.reduce((s, u) => s + (u.might || 0), 0);
    const plMightSum = bf.playerUnits.reduce((s, u) => s + (u.might || 0), 0);
    const mAi = document.getElementById(`bf_might_ai_${idx}`);
    const mPl = document.getElementById(`bf_might_pl_${idx}`);
    if (mAi) mAi.innerHTML = `${RB_ICONS.might} ${STATE.mode === 'pvp' ? 'P2' : 'AI'}: ${aiMightSum}`;
    if (mPl) mPl.innerHTML = `${RB_ICONS.might} Bạn: ${plMightSum}`;
  });

  // Reconcile Bases
  renderUnitRow('aiBaseUnits', STATE.ai.base, 'ai', false, handOwnerKey === 'ai' ? usable.units : null, prevRects, activeUids);
  renderUnitRow('playerBaseUnits', STATE.player.base, 'player', false, handOwnerKey === 'player' ? usable.units : null, prevRects, activeUids);

  // Reconcile Hand by uid
  const handEl = document.getElementById('playerHand');
  const handOwner = STATE[handOwnerKey];
  const totalHand = handOwner.hand.length;
  const handDomList = [];

  handOwner.hand.forEach((c, i) => {
    activeUids.add(c.uid);
    const { el, isNew } = getOrCreateCardEl(c.uid, prevRects);
    const uInfo = usable.hand[c.uid] || { usable: false, glow: 'dim', reasonCode: 'NOT_YOUR_TURN', reasonText: 'Chưa dùng được lúc này.' };
    const glowCls = uInfo.glow === 'green' ? 'glow-green' : uInfo.glow === 'gold' ? 'glow-gold' : 'glow-dim';
    el.className = `card ${isNew && !STATE.reduceMotion ? 'anim-draw-flip' : ''} ${glowCls}`;
    el.dataset.cardId = c.id;

    const mid = (totalHand - 1) / 2;
    const angle = (i - mid) * 2.2;
    const lift = Math.abs(i - mid) * 2.5;
    const baseTf = `rotate(${angle}deg) translateY(${lift}px)`;
    el.dataset.baseTransform = baseTf;
    el.style.transform = baseTf;

    if (el.dataset.renderedKind !== 'hand') {
      el.dataset.renderedKind = 'hand';
      el.innerHTML = `
        <img class="card-art" src="${c.imageUrl}" alt="${c.name}" />
        ${c.accelerateCost ? '<div class="card-overlay-top"><span class="rb-badge-kw">Accelerate</span></div>' : ''}
        <div class="card-overlay-bottom">
          <div class="card-name">${c.name}</div>
        </div>
      `;
      el.onclick = () => onHandCardClick(c.uid);
    }
    el.draggable = uInfo.usable;
    el.ondragstart = (e) => {
      if (!uInfo.usable) { e.preventDefault(); return; }
      DRAG_STATE.kind = 'hand';
      DRAG_STATE.uid = c.uid;
      DRAG_STATE.cardId = c.id;
      el.classList.add('dragging');
      if (c.type === 'unit') {
        document.getElementById('playerBaseMat')?.classList.add('drop-valid');
      }
    };
    el.ondragend = () => {
      el.classList.remove('dragging');
      clearDropHighlights();
      DRAG_STATE.kind = null;
      DRAG_STATE.uid = null;
    };
    attachTooltip(el, c, uInfo);
    handDomList.push(el);
  });
  reconcileContainer(handEl, handDomList);

  pruneUnusedCardCache(activeUids);

  // LAST -> INVERT -> PLAY: chạy hiệu ứng FLIP cho các lá vừa đổi vị trí!
  playFlipTransitions(prevRects);

  if (STATE.tutorial.active) updateTutorialUI();
  if (STATE.mode === 'online' && isHumanTurn()) broadcastOnlineState();
}

function reconcileRunes(containerId, runes, prevRects, activeUids) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const list = [];
  let newlyExhaustedIdx = 0;
  runes.forEach(r => {
    activeUids.add(r.uid);
    const { el, isNew } = getOrCreateCardEl(r.uid, prevRects);
    const wasExhausted = el.classList.contains('exhausted');
    const justExhausted = r.exhausted && !wasExhausted;

    // Xoay lần lượt từng lá khi trả Energy (mỗi lá trễ thêm 0.1s)
    if (justExhausted && !STATE.reduceMotion) {
      el.style.transitionDelay = `${newlyExhaustedIdx * 100}ms`;
      newlyExhaustedIdx++;
    } else {
      el.style.transitionDelay = '0ms';
    }

    el.className = `rune-chip ${r.exhausted ? 'exhausted' : ''} ${isNew && !STATE.reduceMotion ? 'card-enter' : ''}`;
    el.dataset.baseTransform = '';
    const dom = DOMAINS[r.domain];
    const statusText = r.exhausted ? 'Đã dùng — Xoay ngang 90° (sẽ đứng thẳng lại đầu lượt sau)' : 'Sẵn sàng — Đứng thẳng 0° (dùng được để trả 1 Energy hoặc 1 Power)';
    if (el.dataset.renderedKind !== 'rune') {
      el.dataset.renderedKind = 'rune';
      el.innerHTML = `<img src="${dom.imageUrl}" alt="${dom.name}" />`;
    }
    attachTooltip(el, {
      name: `Cổ Ngữ ${dom.name}`,
      enName: `${r.domain.toUpperCase()} RUNE`,
      imageUrl: dom.imageUrl,
      desc: statusText
    });
    el.onclick = () => {
      if (STATE.mode === 'goldfish' && containerId === 'playerRunes') {
        r.exhausted = !r.exhausted;
        playSfx('exhaust');
        addLog(`🔄 [Goldfish] ${r.exhausted ? 'Xoay ngang (Exhaust)' : 'Hồi phục (Ready)'} Cổ Ngữ ${dom.name}.`, 'log-player');
        render();
      }
    };
    list.push(el);
  });
  reconcileContainer(container, list);
}

function attachTooltip(el, card, uInfo = null) {
  el.onmouseenter = () => {
    const tt = document.getElementById('cardTooltip');
    if (!tt || !card) return;
    const energyHtml = card.cost != null ? `<span class="rb-badge-energy">${RB_ICONS.energy} ${card.cost} Năng Lượng</span>` : '';
    const mightHtml = card.might ? `<span class="rb-badge-might">${RB_ICONS.might} ${card.might} Sức Mạnh</span>` : '';
    const unusableHtml = (uInfo && !uInfo.usable && uInfo.reasonText)
      ? `<div class="tt-unusable"><span>🚫 ${uInfo.reasonText}</span><button class="log-why-btn" id="ttWhyBtn">Vì sao?</button></div>`
      : '';
    tt.innerHTML = `
      <img src="${card.imageUrl}" alt="${card.name}" />
      <div class="tt-info">
        <div class="tt-title-vi">${card.name}</div>
        <div class="tt-title-en">${card.enName || ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${energyHtml}${mightHtml}</div>
        ${unusableHtml}
        <div class="tt-desc-vi">${card.desc || card.effectText || ''}</div>
        ${card.enText ? `<div class="tt-desc-en">Nguyên bản: ${formatRiftText(card.enText)}</div>` : ''}
      </div>
    `;
    const whyBtn = tt.querySelector('#ttWhyBtn');
    if (whyBtn) {
      whyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openWhyModal({
          code: uInfo.reasonCode,
          happened: `Chưa thể dùng lá "${card.name}" lúc này.`,
          example: uInfo.reasonText
        });
      });
    }
    tt.classList.remove('hidden');
  };
  el.onmouseleave = () => {
    const tt = document.getElementById('cardTooltip');
    if (tt) tt.classList.add('hidden');
  };
}

function renderLegendSlot(elId, legend, uInfo = null) {
  const slot = document.getElementById(elId);
  slot.innerHTML = `<div class="card mini"><img class="card-art" src="${legend.imageUrl}" /><div class="card-overlay-bottom"><div class="card-name">${legend.name}</div></div></div>`;
  attachTooltip(slot.querySelector('.card'), legend, uInfo);
}

function renderChampSlot(elId, champ, isPlayer, uInfo = null) {
  const slot = document.getElementById(elId);
  if (!champ || !champ.inZone) {
    slot.innerHTML = '<span style="font-size:0.65rem;color:#8da2c0;">Đã ra sân</span>';
    return;
  }
  const glowCls = uInfo ? (uInfo.usable ? 'glow-green' : 'glow-dim') : '';
  slot.innerHTML = `
    <div class="card mini ${glowCls}">
      <img class="card-art" src="${champ.imageUrl}" />
      <div class="card-overlay-bottom">
        <div class="card-name">${champ.name}</div>
      </div>
    </div>
  `;
  const cardEl = slot.querySelector('.card');
  attachTooltip(cardEl, champ, uInfo);
  if (isPlayer) cardEl.addEventListener('click', onPlayChampionClick);
}

function renderUnitRow(elId, units, owner, keepLabel = false, unitsUsability = null, prevRects = new Map(), activeUids = new Set()) {
  const row = document.getElementById(elId);
  if (!row) return;
  const domList = [];
  units.forEach(u => {
    activeUids.add(u.uid);
    const { el, isNew } = getOrCreateCardEl(u.uid, prevRects);
    const isSelected = STATE.selectedUnitUid === u.uid || STATE.selectedUnitUids.includes(u.uid);
    const isTargetable = STATE.pendingCardTarget && (
      (STATE.pendingCardTarget.type === 'dmg' && owner === 'ai') ||
      (STATE.pendingCardTarget.type === 'gear' && owner === 'player')
    );
    const uInfo = unitsUsability ? unitsUsability[u.uid] : null;
    const glowCls = uInfo ? (uInfo.usable ? 'glow-green' : '') : '';
    el.className = `card mini ${u.exhausted ? 'exhausted' : ''} ${glowCls} ${isSelected || isTargetable ? 'selected' : ''} ${isNew && !STATE.reduceMotion ? 'card-enter' : ''}`;
    el.dataset.baseTransform = '';
    el.style.transform = '';

    const dmgKey = `${u.might}_${u.damage || 0}_${u.exhausted ? 1 : 0}`;
    if (el.dataset.renderedKind !== 'unit' || el.dataset.unitState !== dmgKey) {
      el.dataset.renderedKind = 'unit';
      el.dataset.unitState = dmgKey;
      el.innerHTML = `
        ${u.damage > 0 ? `<div class="unit-dmg-badge">-${u.damage}</div>` : ''}
        <img class="card-art" src="${u.imageUrl}" />
        <div class="card-overlay-bottom">
          <div class="card-name">${u.name}</div>
          <div class="card-stats">
            <span class="rb-badge-might">${RB_ICONS.might}${u.might}</span>
            <span class="stat-status ${u.exhausted ? 'tired' : 'ready'}">${u.exhausted ? 'Xoay 90°' : 'Sẵn sàng'}</span>
          </div>
        </div>
      `;
    }
    el.onclick = () => onUnitClick(owner, u.uid);
    el.draggable = Boolean(uInfo && uInfo.usable);
    el.ondragstart = (e) => {
      if (!uInfo || !uInfo.usable) { e.preventDefault(); return; }
      DRAG_STATE.kind = 'unit';
      DRAG_STATE.uid = u.uid;
      el.classList.add('dragging');
      (uInfo.canMoveToBfs || []).forEach(bfIdx => {
        document.querySelector(`#battlefieldsRow .battlefield-card:nth-child(${bfIdx + 1})`)?.classList.add('drop-valid');
      });
      if (uInfo.canMoveToBase) {
        document.getElementById('playerBaseMat')?.classList.add('drop-valid');
      }
    };
    el.ondragend = () => {
      el.classList.remove('dragging');
      clearDropHighlights();
      DRAG_STATE.kind = null;
      DRAG_STATE.uid = null;
    };
    attachTooltip(el, u, uInfo);
    domList.push(el);
  });
  reconcileContainer(row, domList, keepLabel ? '.bf-lane-label' : null);
}

// (Deck Builder đã tách sang js/deck/deckbuilder.js)
(async function bootstrapApp() {
  try {
    await RiftCardsLoader.loadBrowser();
    initUI();
  } catch (err) {
    console.error('Không nạp được dữ liệu JSON:', err);
  }
})();
