// Test tự động cho Giai đoạn 2: Luật Cốt Lõi (Core Rules)
const assert = require('assert');
const RiftEngine = require('../js/core/engine.js');

function makeState() {
  return {
    turn: 1,
    winPoints: 8,
    secondPlayer: 'ai',
    player: {
      points: 0, base: [], trash: [], hand: [],
      mainDeck: [{ uid: 'c1', name: 'Card 1' }, { uid: 'c2', name: 'Card 2' }],
      runes: [],
      runeDeck: [
        { uid: 'r1', domain: 'fury', exhausted: false },
        { uid: 'r2', domain: 'chaos', exhausted: false },
        { uid: 'r3', domain: 'fury', exhausted: false },
        { uid: 'r4', domain: 'chaos', exhausted: false }
      ],
      scoredBattlefieldsThisTurn: {}
    },
    ai: {
      points: 0, base: [], trash: [], hand: [],
      mainDeck: [{ uid: 'a1', name: 'AI Card 1' }],
      runes: [],
      runeDeck: [
        { uid: 'ar1', domain: 'calm', exhausted: false },
        { uid: 'ar2', domain: 'body', exhausted: false },
        { uid: 'ar3', domain: 'calm', exhausted: false },
        { uid: 'ar4', domain: 'body', exhausted: false }
      ],
      scoredBattlefieldsThisTurn: {}
    },
    battlefields: [
      { id: 'bf1', name: 'BF 1', owner: null, playerUnits: [], aiUnits: [] },
      { id: 'bf2', name: 'BF 2', owner: null, playerUnits: [], aiUnits: [] }
    ]
  };
}

// TEST 1: Người đi trước channel 2 rune lượt 1; người đi sau channel 3 rune lượt 1, lượt 2 trở đi channel 2
{
  const state = makeState();
  const ch1 = RiftEngine.channelRunes(state, 'player');
  assert.strictEqual(ch1.channeled, 2, 'Người đi trước lượt 1 phải channel 2 rune');

  const ch2 = RiftEngine.channelRunes(state, 'ai');
  assert.strictEqual(ch2.channeled, 3, 'Người đi sau lượt 1 phải channel 3 rune');
  assert.strictEqual(ch2.isSecondFirstTurn, true);

  state.turn = 2;
  const ch3 = RiftEngine.channelRunes(state, 'ai');
  assert.strictEqual(ch3.channeled, 1, 'Còn 1 rune trong bộ rune nên lật 1 (mục tiêu là 2)');
  assert.strictEqual(ch3.targetCount, 2);
  console.log('✅ PASS S2-1: Luật Channel 3 rune cho người đi sau lượt 1');
}

// TEST 2: Energy (exhaust) & Power (recycle rune đúng hệ về đáy runeDeck)
{
  const state = makeState();
  state.player.runes = [
    { uid: 'r1', domain: 'fury', exhausted: false },
    { uid: 'r2', domain: 'chaos', exhausted: false }
  ];
  state.player.runeDeck = [{ uid: 'rTop', domain: 'fury', exhausted: false }];

  // Thiếu Power hệ mind -> báo lỗi rõ
  const fail = RiftEngine.canPayCost(state.player, 1, { mind: 1 });
  assert.strictEqual(fail.ok, false);
  assert.strictEqual(fail.missing, 'POWER');

  // Trả 1 Energy + 1 Power Fury -> tối ưu: xoay r1 trả Energy rồi recycle r1 về đáy runeDeck, r2 vẫn Sẵn Sàng!
  const paid = RiftEngine.payCost(state.player, 1, { fury: 1 });
  assert.strictEqual(paid.ok, true);
  assert.strictEqual(state.player.runes.length, 1, '1 rune đã bị recycle');
  assert.strictEqual(state.player.runes[0].uid, 'r2', 'Rune còn lại là r2');
  assert.strictEqual(state.player.runes[0].exhausted, false, 'r2 vẫn Sẵn Sàng nhờ tối ưu recycle rune đã xoay');
  assert.strictEqual(state.player.runeDeck[0].uid, 'r1', 'Rune bị recycle phải nằm ở ĐÁY runeDeck (index 0)');
  console.log('✅ PASS S2-2: Luật Energy (exhaust) & Power (recycle về đáy runeDeck)');
}

// TEST 3: Điểm cuối bằng Conquer -> nếu chưa ghi điểm ở mọi Chiến trường khác trong lượt thì Rút 1 lá thay vì thắng!
{
  const state = makeState();
  state.player.points = 7; // 1 điểm nữa là thắng (winPoints = 8)
  const r1 = RiftEngine.scoreConquer(state, 'player', 0);
  assert.strictEqual(r1.scored, false, 'Chưa ghi điểm ở BF2 nên không được thắng bằng Conquer BF1');
  assert.strictEqual(r1.drewInstead, true, 'Phải rút 1 lá bài thay thế');
  assert.strictEqual(state.player.points, 7, 'Điểm vẫn là 7');
  assert.strictEqual(state.player.hand.length, 1, 'Đã rút 1 lá lên tay');

  // Giờ Conquer tiếp BF2 (đã ghi điểm BF1 trong lượt rồi) -> ĐƯỢC cộng điểm thứ 8 và THẮNG!
  const r2 = RiftEngine.scoreConquer(state, 'player', 1);
  assert.strictEqual(r2.scored, true, 'Đã ghi điểm BF1 trong lượt nên Conquer BF2 được cộng điểm cuối!');
  assert.strictEqual(state.player.points, 8, 'Đạt 8 điểm chiến thắng!');
  console.log('✅ PASS S2-3: Luật Điểm Cuối bằng Conquer (chưa đủ -> rút 1 lá, đủ -> thắng)');
}

// TEST 4: Burn Out khi rút bài mà mainDeck rỗng -> đối thủ +1 điểm, xào Mộ lại thành mainDeck
{
  const state = makeState();
  state.player.mainDeck = [];
  state.player.trash = [{ uid: 't1', name: 'Recycled Card' }];

  const drawRes = RiftEngine.drawCardWithBurnOut(state, 'player');
  assert.strictEqual(drawRes.burnOut, true, 'Phải kích hoạt Burn Out');
  assert.strictEqual(state.ai.points, 1, 'Đối thủ phải được +1 điểm');
  assert.strictEqual(state.player.hand.length, 1, 'Sau khi xào Mộ lại vẫn rút được 1 lá');
  assert.strictEqual(state.player.trash.length, 0, 'Mộ đã được xào vào Bộ Bài');
  console.log('✅ PASS S2-4: Luật Burn Out (hết bài -> đối thủ +1 điểm & xào Mộ)');
}

console.log('🎉 TẤT CẢ 4/4 TEST GIAI ĐOẠN 2 ĐỀU ĐẠT!');
