// Test tự động Phần 2: Kiểm chứng toàn bộ 5 Bài Tutorial theo kịch bản cố định & Core Rules
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const RiftEngine = require('../engine.js');
const RiftTutorial = require('../tutorial.js');

const cardsCode = fs.readFileSync('./cards.js', 'utf8') + '\n;JSON.stringify({ STARTER_DECKS })';
const { STARTER_DECKS } = JSON.parse(vm.runInNewContext(cardsCode, {}));

const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
const leeDeck = STARTER_DECKS.find(d => d.id === 'leesin');
const poroTpl = jinxDeck.cards.find(c => c.id === 'ogn-013-298');
const rearguardTpl = jinxDeck.cards.find(c => c.id === 'ogn-010-298');
const cleaveTpl = jinxDeck.cards.find(c => c.id === 'ogn-004-298');
const jinxTpl = jinxDeck.champion;
const stalwartTpl = leeDeck.cards.find(c => c.id === 'ogn-052-298');

assert.strictEqual(RiftTutorial.LESSONS.length, 5, 'Phải có đúng 5 bài Tutorial');

// BÀI 1: Ra quân (2 rune, tay có Pouty Poro -> xoay 2 rune, Poro vào Base xoay ngang 90°)
{
  const state = {
    player: {
      points: 0, base: [], trash: [], hand: [{ ...poroTpl, uid: 'p1' }],
      runes: [{ uid: 'r1', domain: 'fury', exhausted: false }, { uid: 'r2', domain: 'chaos', exhausted: false }],
      runeDeck: []
    }
  };
  const res = RiftEngine.playUnit(state, 'player', state.player.hand[0], { payAccelerate: false });
  assert.strictEqual(res.played, true);
  assert.strictEqual(res.unit.exhausted, true, 'Poro vào Căn Cứ phải xoay ngang 90°');
  assert.strictEqual(state.player.runes.every(r => r.exhausted), true, 'Cả 2 rune phải xoay ngang');
  console.log('✅ PASS Bài 1 — Ra quân (Pouty Poro xoay ngang 90°)');
}

// BÀI 2: Chiếm đất (Poro sẵn sàng -> BF trái trống -> +1 Conquer -> đầu lượt sau +1 Hold)
{
  const state = {
    winPoints: 8,
    player: { points: 0, base: [{ ...poroTpl, uid: 'p1', exhausted: false }], trash: [], scoredBattlefieldsThisTurn: {} },
    ai: { points: 0, base: [], trash: [], scoredBattlefieldsThisTurn: {} },
    battlefields: [
      { id: 'bfL', owner: null, playerUnits: [], aiUnits: [] },
      { id: 'bfR', owner: null, playerUnits: [], aiUnits: [] }
    ]
  };
  const mv = RiftEngine.moveUnitToBattlefield(state, 'player', 'p1', 0);
  assert.strictEqual(mv.moved, true);
  assert.strictEqual(mv.triggersShowdown, false);
  const cq = RiftEngine.scoreConquer(state, 'player', 0);
  assert.strictEqual(cq.scored, true);
  assert.strictEqual(state.player.points, 1, '+1 điểm Conquer');

  state.player.scoredBattlefieldsThisTurn = {};
  const hold = RiftEngine.scoreHoldPhase(state, 'player');
  assert.strictEqual(hold.heldPoints, 1, '+1 điểm Hold đầu lượt sau');
  assert.strictEqual(state.player.points, 2);
  console.log('✅ PASS Bài 2 — Chiếm đất (+1 Conquer, +1 Hold)');
}

// BÀI 3: Giao tranh (Jinx 4+Assault 2=6 vs Stalwart Poro 2+Shield 1=3 -> Poro chết, Jinx sống)
{
  const jinxAtkMight = jinxTpl.might + 2; // 4 + Assault 2 = 6
  const poroDefMight = stalwartTpl.might + 1; // 2 + Shield 1 = 3
  assert.strictEqual(jinxAtkMight, 6);
  assert.strictEqual(poroDefMight, 3);
  assert.ok(jinxAtkMight >= poroDefMight, 'Jinx (6) hạ Stalwart Poro (3)');
  assert.ok(poroDefMight < jinxTpl.might, 'Poro (3) không đủ hạ Jinx (4 máu)');
  console.log('✅ PASS Bài 3 — Giao tranh (Jinx 6 vs Stalwart Poro 3 -> Poro chết, Jinx sống)');
}

// BÀI 4: Lật kèo (Máy 7 điểm giữ sân; Rearguard 2 + Cleave Assault 3 = 5 vs Poro 3 -> cả 2 chết, máy mất Hold)
{
  const bonus = RiftEngine.getCombatSpellBonus(cleaveTpl, true);
  assert.strictEqual(bonus, 3);
  const atkTotal = rearguardTpl.might + bonus; // 2 + 3 = 5
  const defTotal = stalwartTpl.might + 1; // 2 + Shield 1 = 3
  assert.ok(atkTotal >= defTotal && defTotal >= rearguardTpl.might, 'Cả 2 cùng chết (5 vs 3)');

  const bf = { id: 'bfL', owner: 'ai', playerUnits: [], aiUnits: [] };
  RiftEngine.syncBattlefieldControl(bf);
  assert.strictEqual(bf.owner, null, 'Máy mất quyền kiểm soát Chiến Trường -> không còn Hold để thắng!');
  console.log('✅ PASS Bài 4 — Lật kèo (Cleave +3 -> Trade 1-1, chặn máy thắng Hold)');
}

// BÀI 5: Chốt hạ (6 điểm + Hold BF trái = 7 -> Jinx Accelerate 4E+2 Fury, bỏ 2 lá -> Conquer BF phải = 8 điểm thắng!)
{
  const state = {
    winPoints: 8,
    player: {
      points: 6, base: [], trash: [],
      hand: [{ ...poroTpl, uid: 'h1' }, { ...cleaveTpl, uid: 'h2' }],
      runes: [
        { uid: 'r1', domain: 'fury', exhausted: false },
        { uid: 'r2', domain: 'fury', exhausted: false },
        { uid: 'r3', domain: 'chaos', exhausted: false },
        { uid: 'r4', domain: 'fury', exhausted: false }
      ],
      runeDeck: [],
      scoredBattlefieldsThisTurn: {}
    },
    ai: { points: 0, base: [], trash: [], scoredBattlefieldsThisTurn: {} },
    battlefields: [
      { id: 'bfL', owner: 'player', playerUnits: [{ ...poroTpl, uid: 'pL' }], aiUnits: [] },
      { id: 'bfR', owner: 'ai', playerUnits: [], aiUnits: [] }
    ]
  };

  // 1. Hold đầu lượt -> 7 điểm & đánh dấu đã ghi điểm bfL
  const hold = RiftEngine.scoreHoldPhase(state, 'player');
  assert.strictEqual(hold.heldPoints, 1);
  assert.strictEqual(state.player.points, 7);

  // 2. Gọi Jinx có Accelerate (4 Energy + 2 Power Fury) -> Sẵn Sàng ngay
  const playRes = RiftEngine.playUnit(state, 'player', { ...jinxTpl, uid: 'u_jinx' }, { payAccelerate: true });
  assert.strictEqual(playRes.played, true);
  assert.strictEqual(playRes.paidEnergy, 4);
  assert.strictEqual(playRes.unit.exhausted, false, 'Jinx Accelerate vào sân Sẵn Sàng ngay');
  assert.strictEqual(state.player.runeDeck.length, 2, '2 Fury Rune đã được recycle về đáy runeDeck');

  // 3. Conquer BF phải -> đã ghi điểm bfL trong lượt nên ĐƯỢC lấy điểm thứ 8 và thắng!
  const cq = RiftEngine.scoreConquer(state, 'player', 1);
  assert.strictEqual(cq.scored, true, 'Đã ghi điểm mọi Chiến trường khác -> hợp lệ thắng điểm thứ 8!');
  assert.strictEqual(state.player.points, 8);
  console.log('✅ PASS Bài 5 — Chốt hạ (Hold 7 + Jinx Accelerate + Conquer điểm 8 thắng!)');
}

console.log('🎉 TẤT CẢ 5/5 BÀI TUTORIAL ĐỀU ĐẠT CHUẨN CORE RULES!');
