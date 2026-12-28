// Riftbound Tiếng Việt — Pure Rule Engine (engine.js)
// Chuẩn Core Rules chính thức của Riftbound TCG.
// Chạy được cả trên trình duyệt (window.RiftEngine) và Node.js (module.exports).

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RiftEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function getLane(bf, who) {
    return who === 'player' ? bf.playerUnits : bf.aiUnits;
  }

  function getOpponent(who) {
    return who === 'player' ? 'ai' : 'player';
  }

  function findUnitLocation(state, who, uid) {
    const inBase = state[who].base.find(u => u.uid === uid);
    if (inBase) return { unit: inBase, zone: 'base', bfIndex: -1 };
    for (let i = 0; i < state.battlefields.length; i++) {
      const found = getLane(state.battlefields[i], who).find(u => u.uid === uid);
      if (found) return { unit: found, zone: 'battlefield', bfIndex: i };
    }
    return null;
  }

  function findUnit(state, who, uid) {
    const loc = findUnitLocation(state, who, uid);
    return loc ? loc.unit : null;
  }

  function hasGanking(unit) {
    const txt = ((unit.enText || '') + ' ' + (unit.desc || '')).toLowerCase();
    return Boolean(unit.ganking) || txt.includes('[ganking]') || txt.includes('ganking');
  }

  // Luật: Khi Chiến Trường không còn quân nào của chủ cũ, quyền kiểm soát mất (về null).
  function syncBattlefieldControl(bf) {
    if (bf.owner === 'player' && bf.playerUnits.length === 0) {
      bf.owner = null;
    } else if (bf.owner === 'ai' && bf.aiUnits.length === 0) {
      bf.owner = null;
    }
    return bf.owner;
  }

  function removeUnitFromBoard(state, who, uid, toTrash) {
    const unit = findUnit(state, who, uid);
    if (toTrash && unit) {
      state[who].trash.push(unit);
    }
    state[who].base = state[who].base.filter(x => x.uid !== uid);
    state.battlefields.forEach(bf => {
      if (who === 'player') bf.playerUnits = bf.playerUnits.filter(x => x.uid !== uid);
      else bf.aiUnits = bf.aiUnits.filter(x => x.uid !== uid);
      syncBattlefieldControl(bf);
    });
    return unit;
  }

  // Luật Di Chuyển (Core Rules):
  // - Từ Base -> Battlefield: luôn được phép (khi quân Sẵn Sàng).
  // - Từ Battlefield -> Battlefield khác: CHỈ được phép nếu quân có [Ganking].
  function moveUnitToBattlefield(state, actor, unitUid, bfIndex) {
    const bf = state.battlefields[bfIndex];
    if (!bf) return { moved: false, reason: 'INVALID_BF' };

    const loc = findUnitLocation(state, actor, unitUid);
    if (!loc || loc.unit.exhausted) return { moved: false, reason: 'UNIT_NOT_READY' };

    if (loc.zone === 'battlefield') {
      if (loc.bfIndex === bfIndex) return { moved: false, reason: 'ALREADY_THERE' };
      if (!hasGanking(loc.unit)) return { moved: false, reason: 'NEED_GANKING' };
    }

    removeUnitFromBoard(state, actor, loc.unit.uid, false);
    loc.unit.exhausted = true;

    const destLane = getLane(bf, actor);
    destLane.push(loc.unit);

    const oppLane = getLane(bf, getOpponent(actor));
    return {
      moved: true,
      unit: loc.unit,
      triggersShowdown: oppLane.length > 0,
      opensShowdown: oppLane.length > 0 || bf.owner !== actor,
      isCombat: oppLane.length > 0
    };
  }

  // Luật #1: Hồi toàn bộ damage & trạng thái choáng (stun) của mọi unit
  function healAllUnits(state) {
    ['player', 'ai'].forEach(who => {
      if (!state[who]) return;
      (state[who].base || []).forEach(u => { u.damage = 0; u.stunned = false; });
      (state.battlefields || []).forEach(bf => {
        getLane(bf, who).forEach(u => { u.damage = 0; u.stunned = false; });
      });
    });
  }

  // Luật #5: Reset scoredBattlefieldsThisTurn, conqueredThisTurn và buff/debuff trong lượt của CẢ HAI người mỗi đầu lượt
  function resetTurnScoring(state) {
    ['player', 'ai'].forEach(who => {
      if (!state[who]) return;
      state[who].scoredBattlefieldsThisTurn = {};
      state[who].conqueredThisTurn = {};
      (state[who].base || []).forEach(u => { u.tempMightMod = 0; u.tempShield = 0; });
      (state.battlefields || []).forEach(bf => {
        getLane(bf, who).forEach(u => { u.tempMightMod = 0; u.tempShield = 0; });
      });
    });
  }

  // Luật #3: Chỉ tính keyword của CHÍNH LÁ ĐÓ — không tính "Give/Other units have [X]" (sửa lỗi Captain Farron!)
  function getOwnKeywordValue(unit, keyword) {
    const txt = (unit.enText || '');
    const lines = txt.split(/\r?\n/);
    const re = new RegExp(`\\[${keyword}(?:\\s*(\\d+))?\\]`, 'i');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      const m = line.match(re);
      if (!m) continue;
      // Kiểm tra phần trước keyword: nếu có "have/has/gain/gains/give/other" thì là buff cho lá khác, KHÔNG phải keyword của chính nó!
      const before = line.slice(0, m.index).toLowerCase();
      if (/\b(have|has|gain|gains|give|gives|other|friendly|units?)\b/.test(before)) continue;
      return m[1] ? parseInt(m[1], 10) : 1;
    }
    return 0;
  }

  function isOwnTank(unit) {
    return getOwnKeywordValue(unit, 'Tank') > 0;
  }

  // Luật #2: Might trong combat (gồm Assault khi công, Shield khi thủ, buff/debuff tạm; nếu bị Stun thì không gây sát thương = 0 khi tính công)
  function getUnitCombatMight(unit, isAttacker, tempBonus = 0, forDamage = false) {
    if (forDamage && unit.stunned) return 0;
    let m = (unit.might || 0) + (unit.tempMightMod || 0) + (tempBonus || 0);
    if (isAttacker) m += getOwnKeywordValue(unit, 'Assault');
    else m += getOwnKeywordValue(unit, 'Shield') + (unit.tempShield || 0);
    return Math.max(0, m);
  }

  // Luật #2 & #9: Chia sát thương dùng ngưỡng chết = Combat Might, bắt buộc Tank trước, hỗ trợ thứ tự người chơi chọn
  function simulateDamageAssignment(units, totalDamage, isAttacker = false, priorityOrder = []) {
    const prioList = Array.isArray(priorityOrder) ? priorityOrder : (priorityOrder ? [priorityOrder] : []);
    const ordered = [...units].sort((a, b) => {
      const ta = isOwnTank(a) ? 0 : 1;
      const tb = isOwnTank(b) ? 0 : 1;
      if (ta !== tb) return ta - tb;
      const pa = prioList.indexOf(a.uid);
      const pb = prioList.indexOf(b.uid);
      if (pa !== -1 && pb !== -1) return pa - pb;
      if (pa !== -1) return -1;
      if (pb !== -1) return 1;
      return 0;
    });

    let pool = totalDamage;
    const result = {};
    for (const u of ordered) {
      const combatMight = getUnitCombatMight(u, isAttacker);
      const hpLeft = Math.max(1, combatMight - (u.damage || 0));
      if (pool >= hpLeft) {
        result[u.uid] = { assigned: hpLeft, dead: true, combatMight };
        pool -= hpLeft;
      } else if (pool > 0) {
        result[u.uid] = { assigned: pool, dead: false, combatMight };
        pool = 0;
      } else {
        result[u.uid] = { assigned: 0, dead: false, combatMight };
      }
    }
    return result;
  }

  // Luật #8 & #5 mới: Kiểm tra hợp lệ bộ bài (>= 40 lá tính cả Chosen Champion, tối đa 3 bản mỗi tên, ĐÚNG DOMAIN của Legend!)
  function validateDeck(deck) {
    const errors = [];
    const mainCount = (deck.cards || []).reduce((s, c) => s + (c.copies || 1), 0);
    const totalCount = mainCount + (deck.champion ? 1 : 0);
    if (totalCount < 40) errors.push(`Deck ${deck.id} chỉ có ${totalCount} lá (tối thiểu 40 tính cả Chosen Champion).`);
    const allowedDomains = new Set((deck.domains || []).map(d => d.toLowerCase()));
    const exceptions = new Set((deck.domainExceptions || []).map(id => id.toLowerCase()));
    const byName = {};
    (deck.cards || []).forEach(c => {
      const n = (c.enName || c.name || c.id).toLowerCase();
      byName[n] = (byName[n] || 0) + (c.copies || 1);
      if (byName[n] > 3) errors.push(`Deck ${deck.id}: lá "${c.enName || c.name}" vượt quá 3 bản (${byName[n]}).`);
      if (allowedDomains.size > 0 && Array.isArray(c.domains) && !exceptions.has((c.id || '').toLowerCase())) {
        const bad = c.domains.filter(dm => !allowedDomains.has(dm.toLowerCase()));
        if (bad.length > 0) errors.push(`Deck ${deck.id}: lá "${c.enName || c.name}" sai domain [${bad.join(',')}] (chỉ cho phép ${[...allowedDomains].join('/')}).`);
      }
    });
    return { valid: errors.length === 0, totalCount, errors };
  }

  // Luật Di Chuyển về Căn Cứ (Core Rules):
  // Quân Sẵn Sàng ở Chiến Trường được phép thực hiện Standard Move để quay về Căn Cứ (xoay ngang 90°).
  function moveUnitToBase(state, actor, unitUid) {
    const loc = findUnitLocation(state, actor, unitUid);
    if (!loc || loc.unit.exhausted) return { moved: false, reason: 'UNIT_NOT_READY' };
    if (loc.zone !== 'battlefield') return { moved: false, reason: 'ALREADY_IN_BASE' };

    removeUnitFromBoard(state, actor, loc.unit.uid, false);
    loc.unit.exhausted = true;
    state[actor].base.push(loc.unit);
    return { moved: true, unit: loc.unit };
  }

  // Luật Hold (Beginning Phase): Chỉ cộng điểm nếu còn quân giữ Chiến Trường.
  function scoreHoldPhase(state, who) {
    const p = state[who];
    if (!p.scoredBattlefieldsThisTurn) p.scoredBattlefieldsThisTurn = {};
    let heldPoints = 0;
    const heldBattlefields = [];
    state.battlefields.forEach(bf => {
      syncBattlefieldControl(bf);
      if (bf.owner === who && getLane(bf, who).length > 0) {
        heldPoints += 1;
        p.scoredBattlefieldsThisTurn[bf.id] = true;
        heldBattlefields.push(bf);
      }
    });
    p.points += heldPoints;
    return { heldPoints, heldBattlefields };
  }

  // Luật Conquer & Điểm Cuối (Final Point Rule):
  // - Mỗi Chiến Trường chỉ ghi điểm tối đa 1 lần trong 1 lượt.
  // - Nếu Conquer này sẽ là điểm chiến thắng cuối cùng (vd: 7 -> 8):
  //   CHỈ được cộng điểm nếu trong lượt đó đã ghi điểm ở MỌI Chiến Trường còn lại.
  //   Nếu chưa -> không cộng điểm mà Rút 1 lá bài thay thế!
  function scoreConquer(state, who, bfIndex) {
    const bf = state.battlefields[bfIndex];
    const p = state[who];
    if (!bf || !p) return { scored: false, drewInstead: false, reason: 'INVALID' };
    if (!p.scoredBattlefieldsThisTurn) p.scoredBattlefieldsThisTurn = {};

    const prevOwner = bf.owner;
    bf.owner = who;

    if (prevOwner === who || p.scoredBattlefieldsThisTurn[bf.id]) {
      return { scored: false, drewInstead: false, reason: 'ALREADY_SCORED_BF' };
    }

    const goal = state.winPoints || 8;
    const isFinalPoint = p.points >= goal - 1;
    if (isFinalPoint) {
      const scoredAllOthers = state.battlefields.every(
        other => other.id === bf.id || Boolean(p.scoredBattlefieldsThisTurn[other.id])
      );
      if (!scoredAllOthers) {
        p.scoredBattlefieldsThisTurn[bf.id] = true;
        const drawRes = drawCardWithBurnOut(state, who);
        return { scored: false, drewInstead: true, burnOut: drawRes.burnOut, reason: 'FINAL_POINT_CONQUER_DRAW' };
      }
    }

    p.points += 1;
    p.scoredBattlefieldsThisTurn[bf.id] = true;
    return { scored: true, drewInstead: false, reason: 'CONQUER_SCORED' };
  }

  // Luật Channel Runes (Core Rules):
  // - Người đi sau (secondPlayer) channel 3 rune ở lượt đầu tiên (turn === 1).
  // - Mọi lượt khác channel 2 rune.
  function channelRunes(state, who) {
    const p = state[who];
    const isSecondFirstTurn = state.turn === 1 && who === (state.secondPlayer || 'ai');
    const targetCount = isSecondFirstTurn ? 3 : 2;
    let channeled = 0;
    for (let i = 0; i < targetCount; i++) {
      if (p.runeDeck.length > 0) {
        const rune = p.runeDeck.pop();
        rune.exhausted = false;
        p.runes.push(rune);
        channeled++;
      }
    }
    return { channeled, targetCount, isSecondFirstTurn };
  }

  // Luật Energy & Power Cost (Core Rules):
  // - Energy: xoay ngang (exhaust) bất kỳ rune sẵn sàng nào.
  // - Power: đưa (recycle) rune đúng hệ về ĐÁY bộ rune (runeDeck.unshift).
  // - Tối ưu: Xoay rune trả Energy TRƯỚC, sau đó ưu tiên recycle rune đã xoay đúng hệ.
  function canPayCost(playerState, energyCost, powerCost = {}) {
    const readyCount = playerState.runes.filter(r => !r.exhausted).length;
    if (readyCount < (energyCost || 0)) {
      return { ok: false, missing: 'ENERGY', need: energyCost, have: readyCount };
    }
    for (const [domain, needAmt] of Object.entries(powerCost || {})) {
      if (!needAmt) continue;
      const haveDomain = playerState.runes.filter(r => r.domain === domain).length;
      if (haveDomain < needAmt) {
        return { ok: false, missing: 'POWER', domain, need: needAmt, have: haveDomain };
      }
    }
    return { ok: true };
  }

  function payCost(playerState, energyCost, powerCost = {}) {
    const check = canPayCost(playerState, energyCost, powerCost);
    if (!check.ok) return check;

    // 1. Exhaust runes for Energy (ưu tiên exhaust rune thuộc hệ cần Power để sau đó recycle luôn không phí Energy)
    let remEnergy = energyCost || 0;
    const powerDomains = Object.keys(powerCost || {}).filter(d => powerCost[d] > 0);
    for (const r of playerState.runes) {
      if (remEnergy > 0 && !r.exhausted && powerDomains.includes(r.domain)) {
        r.exhausted = true;
        remEnergy--;
      }
    }
    for (const r of playerState.runes) {
      if (remEnergy > 0 && !r.exhausted) {
        r.exhausted = true;
        remEnergy--;
      }
    }

    // 2. Recycle runes for Power (đưa về đáy runeDeck, ưu tiên rune đã exhausted)
    for (const [domain, needAmt] of Object.entries(powerCost || {})) {
      let remPower = needAmt || 0;
      while (remPower > 0) {
        let idx = playerState.runes.findIndex(r => r.domain === domain && r.exhausted);
        if (idx === -1) idx = playerState.runes.findIndex(r => r.domain === domain);
        if (idx === -1) break;
        const [recycled] = playerState.runes.splice(idx, 1);
        recycled.exhausted = false;
        playerState.runeDeck.unshift(recycled);
        remPower--;
      }
    }
    return { ok: true };
  }

  // Luật #6 Burn Out (Hết Bộ Bài Chính):
  // Thứ tự chuẩn Core Rules: xào trash vào mainDeck -> đối thủ +1 điểm -> kiểm tra thắng -> nếu chưa thắng mới rút!
  function drawCardWithBurnOut(state, who) {
    const p = state[who];
    const oppKey = getOpponent(who);
    const opp = state[oppKey];
    let burnOut = false;
    let winner = null;

    if (p.mainDeck.length === 0) {
      burnOut = true;
      if (p.trash.length > 0) {
        const recycled = p.trash.splice(0, p.trash.length);
        for (let i = recycled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [recycled[i], recycled[j]] = [recycled[j], recycled[i]];
        }
        p.mainDeck.push(...recycled);
      }
      opp.points += 1;
      const goal = state.winPoints || 8;
      if (opp.points >= goal && opp.points > p.points) {
        state.gameOver = true;
        winner = oppKey;
        return { drawnCard: null, burnOut, winner };
      }
    }

    let drawnCard = null;
    if (p.mainDeck.length > 0 && p.hand.length < 10) {
      drawnCard = p.mainDeck.pop();
      p.hand.push(drawnCard);
    }
    return { drawnCard, burnOut, winner };
  }

  function mergePowerCosts(a = {}, b = {}) {
    const out = { ...a };
    for (const [k, v] of Object.entries(b || {})) {
      if (!v) continue;
      out[k] = (out[k] || 0) + v;
    }
    return out;
  }

  // Luật Accelerate (Core Rules):
  // Accelerate là chi phí trả thêm TÙY CHỌN (không tự động miễn phí).
  // - payAccelerate = true: trả thêm accelerateCost.energy + accelerateCost.power -> vào sân Sẵn Sàng (exhausted: false).
  // - payAccelerate = false: chỉ trả chi phí gốc -> vào sân Kiệt Sức (exhausted: true).
  function getUnitTotalCost(card, payAccelerate = false) {
    let energy = card.cost || 0;
    let power = { ...(card.powerCost || {}) };
    if (payAccelerate && card.accelerateCost) {
      energy += card.accelerateCost.energy || 0;
      power = mergePowerCosts(power, card.accelerateCost.power || {});
    }
    return { energy, power };
  }

  function playUnit(state, actor, card, options = {}) {
    const p = state[actor];
    const payAccelerate = Boolean(options.payAccelerate && card.accelerateCost);
    const total = getUnitTotalCost(card, payAccelerate);
    const paid = payCost(p, total.energy, total.power);
    if (!paid.ok) return { played: false, ...paid };

    const unit = {
      ...card,
      exhausted: !payAccelerate,
      damage: 0
    };
    p.base.push(unit);
    return {
      played: true,
      unit,
      accelerated: payAccelerate,
      paidEnergy: total.energy,
      paidPower: total.power,
      ruleCode: payAccelerate ? 'ACCELERATE_PAID' : (card.accelerateCost ? 'ACCELERATE_SKIPPED' : 'PLAY_UNIT')
    };
  }

  function getCardSpeed(card) {
    const txt = (card.enText || '') + ' ' + (card.desc || '');
    if (/\[Reaction\]/i.test(txt) || /\[Hidden\]/i.test(txt)) return 'REACTION';
    if (/\[Action\]/i.test(txt)) return 'ACTION';
    if (card.reaction) return 'REACTION';
    return 'NORMAL';
  }

  function hasValidTarget(state, who, card, context) {
    const opp = getOpponent(who);
    const eff = card.effect || '';
    if (eff === 'dmg_2' || eff === 'dmg_3') {
      const oppUnits = state[opp].base.length + state.battlefields.reduce((s, bf) => s + getLane(bf, opp).length, 0);
      if (oppUnits === 0) return { ok: false, reasonCode: 'NO_VALID_TARGET', reasonText: 'Chưa có đơn vị địch nào trên sân để chọn làm mục tiêu.' };
    }
    if (eff === 'disintegrate' || eff === 'get_excited') {
      const bfUnits = state.battlefields.reduce((s, bf) => s + getLane(bf, opp).length, 0);
      if (bfUnits === 0) return { ok: false, reasonCode: 'NO_VALID_TARGET', reasonText: 'Chỉ được chọn đơn vị địch đang ở CHIẾN TRƯỜNG (không chọn được quân ở Căn Cứ).' };
      if (eff === 'get_excited' && state[who].hand.filter(c => c.uid !== card.uid).length === 0) {
        return { ok: false, reasonCode: 'NO_VALID_TARGET', reasonText: 'Get Excited! cần ít nhất 1 lá bài khác trên tay để bỏ.' };
      }
    }
    if (eff === 'gear_plus_2') {
      const myUnits = state[who].base.length + state.battlefields.reduce((s, bf) => s + getLane(bf, who).length, 0);
      if (myUnits === 0) return { ok: false, reasonCode: 'NO_VALID_TARGET', reasonText: 'Bạn cần có ít nhất 1 đơn vị trên sân để gắn Trang Bị.' };
    }
    if ((eff === 'combat_buff_2' || eff === 'combat_buff_3' || eff === 'assault_3') && context === 'MAIN_OPEN') {
      return { ok: false, reasonCode: 'WRONG_TIMING_SHOWDOWN', reasonText: 'Lá này dùng để cộng Sức Mạnh trong Giao Tranh (Showdown).' };
    }
    return { ok: true };
  }

  // Tính bonus Sức Mạnh của phép trong Giao Tranh (Cleave = [Assault 3] CHỈ cộng +3 khi TẤN CÔNG!)
  function getCombatSpellBonus(card, isAttacker) {
    if (card.effect === 'assault_3') return isAttacker ? 3 : 0;
    if (card.effect === 'combat_buff_3') return 3;
    if (card.effect === 'combat_buff_2') return 2;
    return 0;
  }

  // Hàm trung tâm: getUsableActions(state, who, context)
  // context: 'MAIN_OPEN' | 'SHOWDOWN_OPEN' | 'CHAIN_RESPONSE'
  // Trả về trạng thái phát sáng (green / gold / dim) và lý do cụ thể cho mọi lá trên tay, Tướng, Legend và Quân trên sân.
  function getUsableActions(state, who, context = 'MAIN_OPEN') {
    const p = state[who];
    const isMyActionTurn = state.activePlayer === who && state.phase === 'ACTION';
    const result = {
      context,
      hand: {},
      champion: { usable: false, glow: 'dim', reasonCode: 'CHAMP_NOT_IN_ZONE', reasonText: 'Tướng Chủ Lực đã ra sân.' },
      legend: { usable: false, glow: 'dim', reasonCode: 'LEGEND_PASSIVE', reasonText: 'Huyền Thoại (Legend) là hiệu ứng bị động.' },
      units: {},
      hasAnyReaction: false
    };

    // 1. Bài trên tay
    p.hand.forEach(card => {
      const speed = getCardSpeed(card);
      // Kiểm tra thời điểm (Timing theo Core Rules)
      if (context === 'CHAIN_RESPONSE') {
        if (speed !== 'REACTION') {
          result.hand[card.uid] = { usable: false, glow: 'dim', reasonCode: 'WRONG_TIMING_CHAIN', reasonText: 'Trong Chuỗi Phản Ứng (Closed State), chỉ lá có [Reaction] hoặc [Hidden] mới dùng được!' };
          return;
        }
      } else if (context === 'SHOWDOWN_OPEN') {
        if (speed !== 'REACTION' && speed !== 'ACTION') {
          result.hand[card.uid] = { usable: false, glow: 'dim', reasonCode: 'WRONG_TIMING_SHOWDOWN', reasonText: 'Trong Giao Tranh (Showdown), chỉ lá [Action] hoặc [Reaction] mới dùng được!' };
          return;
        }
      } else {
        if (!isMyActionTurn) {
          result.hand[card.uid] = { usable: false, glow: 'dim', reasonCode: 'NOT_YOUR_TURN', reasonText: 'Chưa đến Giai đoạn Hành Động (Action) của bạn.' };
          return;
        }
      }

      // Kiểm tra chi phí Energy & Power
      const pay = canPayCost(p, card.cost, card.powerCost || {});
      if (!pay.ok) {
        result.hand[card.uid] = pay.missing === 'POWER'
          ? { usable: false, glow: 'dim', reasonCode: 'POWER_RECYCLE', reasonText: `Thiếu Power hệ ${pay.domain.toUpperCase()} (cần ${pay.need}, đang có ${pay.have} Cổ Ngữ hệ này).` }
          : { usable: false, glow: 'dim', reasonCode: 'NOT_ENOUGH_ENERGY', reasonText: `Thiếu Energy (cần ${pay.need}, đang có ${pay.have} Cổ Ngữ sẵn sàng).` };
        return;
      }

      // Kiểm tra mục tiêu hợp lệ
      const tgt = hasValidTarget(state, who, card, context);
      if (!tgt.ok) {
        result.hand[card.uid] = { usable: false, glow: 'dim', reasonCode: tgt.reasonCode, reasonText: tgt.reasonText };
        return;
      }

      const isReactGlow = context === 'CHAIN_RESPONSE' || context === 'SHOWDOWN_OPEN';
      if (isReactGlow) result.hasAnyReaction = true;
      result.hand[card.uid] = {
        usable: true,
        glow: isReactGlow ? 'gold' : 'green',
        reasonCode: isReactGlow ? 'REACTION_READY' : 'USABLE_NOW',
        reasonText: isReactGlow ? 'Có thể Phản Ứng ngay lúc này!' : 'Đủ tài nguyên — dùng được ngay!'
      };
    });

    // 2. Tướng Chủ Lực (Chosen Champion)
    if (p.champion && p.champion.inZone) {
      if (context !== 'MAIN_OPEN' || !isMyActionTurn) {
        result.champion = { usable: false, glow: 'dim', reasonCode: 'NOT_YOUR_TURN', reasonText: 'Chỉ triệu hồi Tướng Chủ Lực trong Giai đoạn Hành Động của bạn.' };
      } else {
        const pay = canPayCost(p, p.champion.cost, p.champion.powerCost || {});
        if (!pay.ok) {
          result.champion = pay.missing === 'POWER'
            ? { usable: false, glow: 'dim', reasonCode: 'POWER_RECYCLE', reasonText: `Thiếu Power hệ ${pay.domain.toUpperCase()} (cần ${pay.need}, có ${pay.have}).` }
            : { usable: false, glow: 'dim', reasonCode: 'NOT_ENOUGH_ENERGY', reasonText: `Thiếu Energy (cần ${pay.need}, có ${pay.have} Cổ Ngữ sẵn sàng).` };
        } else {
          result.champion = { usable: true, glow: 'green', reasonCode: 'PLAY_CHAMPION', reasonText: 'Đủ Energy & Power — triệu hồi Tướng Chủ Lực ngay!' };
        }
      }
    }

    // 3. Quân trên sân (Base + Battlefields)
    const evalUnit = (u, zone, bfIdx) => {
      if (context !== 'MAIN_OPEN' || !isMyActionTurn) {
        result.units[u.uid] = { usable: false, glow: 'dim', canMoveToBfs: [], canMoveToBase: false, reasonCode: 'NOT_YOUR_TURN', reasonText: 'Chỉ di chuyển quân trong Giai đoạn Hành Động của bạn.' };
        return;
      }
      if (u.exhausted) {
        result.units[u.uid] = { usable: false, glow: 'dim', canMoveToBfs: [], canMoveToBase: false, reasonCode: 'UNIT_EXHAUSTED', reasonText: 'Quân đang xoay ngang 90° (Kiệt Sức), đầu lượt sau mới Sẵn Sàng.' };
        return;
      }
      const canMoveToBfs = [];
      state.battlefields.forEach((bf, i) => {
        if (zone === 'base' || (zone === 'battlefield' && i !== bfIdx && hasGanking(u))) {
          canMoveToBfs.push(i);
        }
      });
      const canMoveToBase = zone === 'battlefield';
      result.units[u.uid] = {
        usable: canMoveToBfs.length > 0 || canMoveToBase,
        glow: 'green',
        canMoveToBfs,
        canMoveToBase,
        reasonCode: 'MOVE_TO_BF',
        reasonText: zone === 'base' ? 'Sẵn sàng di chuyển ra Chiến Trường!' : (hasGanking(u) ? 'Có [Ganking] — đi sang Chiến Trường khác hoặc về Căn Cứ!' : 'Sẵn sàng rút về Căn Cứ.')
      };
    };

    p.base.forEach(u => evalUnit(u, 'base', -1));
    state.battlefields.forEach((bf, idx) => getLane(bf, who).forEach(u => evalUnit(u, 'battlefield', idx)));

    return result;
  }

  // Showdown phản ứng lần lượt trong PvP chung máy (không hiện bài cả 2 cùng lúc!)
  function getShowdownReactionOwners(mode, activeHumanKey, showdownReactionTurn) {
    if (mode === 'pvp') return [showdownReactionTurn || 'player'];
    if (mode === 'online') return [activeHumanKey];
    return ['player'];
  }

  return {
    getLane,
    getOpponent,
    findUnitLocation,
    findUnit,
    hasGanking,
    syncBattlefieldControl,
    removeUnitFromBoard,
    moveUnitToBattlefield,
    moveUnitToBase,
    healAllUnits,
    resetTurnScoring,
    getOwnKeywordValue,
    isOwnTank,
    getUnitCombatMight,
    simulateDamageAssignment,
    validateDeck,
    scoreHoldPhase,
    scoreConquer,
    channelRunes,
    canPayCost,
    payCost,
    mergePowerCosts,
    getUnitTotalCost,
    playUnit,
    getCardSpeed,
    getCombatSpellBonus,
    getUsableActions,
    drawCardWithBurnOut,
    getShowdownReactionOwners
  };
}));
