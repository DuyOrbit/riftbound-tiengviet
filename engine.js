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
      triggersShowdown: oppLane.length > 0
    };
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

  // Luật Burn Out (Hết Bộ Bài Chính):
  // Nếu phải rút bài khi mainDeck rỗng -> đối thủ +1 điểm, xào Mộ (trash) lại thành mainDeck rồi rút.
  function drawCardWithBurnOut(state, who) {
    const p = state[who];
    const opp = state[getOpponent(who)];
    let burnOut = false;

    if (p.mainDeck.length === 0) {
      burnOut = true;
      opp.points += 1;
      if (p.trash.length > 0) {
        p.mainDeck.push(...p.trash.splice(0, p.trash.length));
      }
    }

    let drawnCard = null;
    if (p.mainDeck.length > 0 && p.hand.length < 10) {
      drawnCard = p.mainDeck.pop();
      p.hand.push(drawnCard);
    }
    return { drawnCard, burnOut };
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
    scoreHoldPhase,
    scoreConquer,
    channelRunes,
    canPayCost,
    payCost,
    mergePowerCosts,
    getUnitTotalCost,
    playUnit,
    drawCardWithBurnOut,
    getShowdownReactionOwners
  };
}));
