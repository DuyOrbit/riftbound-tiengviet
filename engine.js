// Riftbound Tiếng Việt — Pure Rule Engine (engine.js)
// Chạy được cả trên trình duyệt (window.RiftEngine) và Node.js (module.exports) để chạy test tự động.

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

  function findUnit(state, who, uid) {
    const inBase = state[who].base.find(u => u.uid === uid);
    if (inBase) return inBase;
    for (const bf of state.battlefields) {
      const found = getLane(bf, who).find(u => u.uid === uid);
      if (found) return found;
    }
    return null;
  }

  // Luật: Khi một Chiến Trường không còn quân nào của chủ cũ, quyền kiểm soát sẽ bị mất (về null).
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

  // Sửa lỗi #1: Luôn lấy mảng đích SAU KHI removeUnitFromBoard đã tạo mảng mới.
  // Sửa lỗi #2: Tự động cập nhật chủ sở hữu chiến trường cũ khi quân rời đi.
  function moveUnitToBattlefield(state, actor, unitUid, bfIndex) {
    const bf = state.battlefields[bfIndex];
    if (!bf) return { moved: false, reason: 'INVALID_BF' };

    const unit = findUnit(state, actor, unitUid);
    if (!unit || unit.exhausted) return { moved: false, reason: 'UNIT_NOT_READY' };

    if (getLane(bf, actor).some(u => u.uid === unit.uid)) {
      return { moved: false, reason: 'ALREADY_THERE' };
    }

    removeUnitFromBoard(state, actor, unit.uid, false);
    unit.exhausted = true;

    // Lấy lại đúng mảng hiện tại của bf sau khi removeUnitFromBoard chạy!
    const destLane = getLane(bf, actor);
    destLane.push(unit);

    const opp = actor === 'player' ? 'ai' : 'player';
    const oppLane = getLane(bf, opp);
    return {
      moved: true,
      unit,
      triggersShowdown: oppLane.length > 0
    };
  }

  // Sửa lỗi #2: Giai đoạn Beginning (Hold) chỉ cộng điểm nếu phe đó còn quân giữ Chiến Trường.
  function scoreHoldPhase(state, who) {
    let heldPoints = 0;
    const heldBattlefields = [];
    state.battlefields.forEach(bf => {
      syncBattlefieldControl(bf);
      if (bf.owner === who && getLane(bf, who).length > 0) {
        heldPoints += 1;
        heldBattlefields.push(bf);
      }
    });
    state[who].points += heldPoints;
    return { heldPoints, heldBattlefields };
  }

  // Sửa lỗi #4: Xác định phe nào được hiện bài Phản Ứng trong cửa sổ Showdown.
  function getShowdownReactionOwners(mode, activeHumanKey) {
    if (mode === 'pvp') return ['player', 'ai'];
    if (mode === 'online') return [activeHumanKey];
    return ['player'];
  }

  return {
    getLane,
    findUnit,
    syncBattlefieldControl,
    removeUnitFromBoard,
    moveUnitToBattlefield,
    scoreHoldPhase,
    getShowdownReactionOwners
  };
}));
