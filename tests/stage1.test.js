// Test tự động cho Giai đoạn 1 (đã cập nhật theo luật Ganking, Move về Base & PvP phản ứng lần lượt)
const assert = require('assert');
const RiftEngine = require('../js/core/engine.js');

function makeState() {
  return {
    turn: 1,
    winPoints: 8,
    secondPlayer: 'ai',
    player: { points: 0, base: [], trash: [], hand: [], mainDeck: [], runes: [], runeDeck: [], scoredBattlefieldsThisTurn: {} },
    ai: { points: 0, base: [], trash: [], hand: [], mainDeck: [], runes: [], runeDeck: [], scoredBattlefieldsThisTurn: {} },
    battlefields: [
      { id: 'bf1', name: 'BF 1', owner: null, playerUnits: [], aiUnits: [] },
      { id: 'bf2', name: 'BF 2', owner: null, playerUnits: [], aiUnits: [] }
    ]
  };
}

// TEST 1: Di chuyển từ Base ra Chiến trường không bị biến mất
{
  const state = makeState();
  state.player.base.push({ uid: 'u1', name: 'Legion Rearguard', might: 2, exhausted: false });
  const res = RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 0);
  assert.strictEqual(res.moved, true);
  assert.strictEqual(state.player.base.length, 0);
  assert.strictEqual(state.battlefields[0].playerUnits.length, 1);
  assert.strictEqual(state.battlefields[0].playerUnits[0].exhausted, true);
  console.log('✅ PASS S1-1: Di chuyển từ Base ra Chiến trường thành công');
}

// TEST 2: Quân KHÔNG có Ganking không được đi thẳng từ Chiến trường 1 sang Chiến trường 2; có Ganking thì được
{
  const state = makeState();
  state.battlefields[0].playerUnits.push({ uid: 'u1', name: 'Jinx', might: 4, exhausted: false });
  state.battlefields[0].owner = 'player';

  const blocked = RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 1);
  assert.strictEqual(blocked.moved, false);
  assert.strictEqual(blocked.reason, 'NEED_GANKING', 'Không có Ganking phải bị chặn');

  // Có Ganking thì đi được và mất chủ ở Chiến trường 1
  state.battlefields[0].playerUnits[0].ganking = true;
  const ok = RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 1);
  assert.strictEqual(ok.moved, true);
  assert.strictEqual(state.battlefields[0].owner, null);
  assert.strictEqual(state.battlefields[1].playerUnits.length, 1);
  console.log('✅ PASS S1-2: Luật Ganking (BF -> BF) hoạt động chính xác');
}

// TEST 3: Quân ở Chiến trường di chuyển về Căn Cứ (Standard Move) -> mất chủ Chiến trường & không cộng điểm Hold
{
  const state = makeState();
  state.battlefields[0].playerUnits.push({ uid: 'u1', name: 'Pouty Poro', might: 2, exhausted: false });
  state.battlefields[0].owner = 'player';

  const back = RiftEngine.moveUnitToBase(state, 'player', 'u1');
  assert.strictEqual(back.moved, true);
  assert.strictEqual(state.player.base.length, 1);
  assert.strictEqual(state.player.base[0].exhausted, true);
  assert.strictEqual(state.battlefields[0].owner, null);

  const hold = RiftEngine.scoreHoldPhase(state, 'player');
  assert.strictEqual(hold.heldPoints, 0);
  console.log('✅ PASS S1-3: Di chuyển từ Chiến trường về Căn Cứ & mất quyền Hold');
}

// TEST 4: Showdown PvP chỉ hiện bài phản ứng của ĐÚNG 1 người đang tới lượt phản ứng
{
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('pvp', 'player', 'player'), ['player']);
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('pvp', 'player', 'ai'), ['ai']);
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('online', 'ai', 'player'), ['ai']);
  console.log('✅ PASS S1-4: Showdown PvP chỉ hiện bài phản ứng của đúng 1 người mỗi lần');
}

console.log('🎉 TẤT CẢ 4/4 TEST GIAI ĐOẠN 1 ĐỀU ĐẠT!\n');
