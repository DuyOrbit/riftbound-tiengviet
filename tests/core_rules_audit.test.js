// Test tự động 9 mục Luật Core Rules Audit
const assert = require('assert');
const path = require('path');
const RiftEngine = require('../js/core/engine.js');
const RiftCardsLoader = require('../js/core/cards-loader.js');

const { STARTER_DECKS } = RiftCardsLoader.loadNode(path.resolve(__dirname, '..'));

// TEST 1: Sau mỗi combat hồi toàn bộ damage của mọi unit
{
  const state = {
    player: { base: [{ uid: 'u1', damage: 3 }], trash: [] },
    ai: { base: [{ uid: 'a1', damage: 2 }], trash: [] },
    battlefields: [{ playerUnits: [{ uid: 'u2', damage: 1 }], aiUnits: [{ uid: 'a2', damage: 4 }] }]
  };
  RiftEngine.healAllUnits(state);
  assert.strictEqual(state.player.base[0].damage, 0);
  assert.strictEqual(state.ai.base[0].damage, 0);
  assert.strictEqual(state.battlefields[0].playerUnits[0].damage, 0);
  assert.strictEqual(state.battlefields[0].aiUnits[0].damage, 0);
  console.log('✅ PASS #1: healAllUnits hồi toàn bộ damage của mọi unit sau combat');
}

// TEST 2: Ngưỡng chết dùng Combat Might (gồm Shield khi thủ / Assault khi công), không dùng might gốc
{
  const stalwartPoro = { uid: 'sp1', name: 'Stalwart Poro', might: 2, damage: 0, enText: '[Shield] (+1 :rb_might: while I\'m a defender.)' };
  // Phòng thủ -> Combat Might = 2 + 1 = 3. Nhận 2 sát thương KHÔNG chết!
  const res2 = RiftEngine.simulateDamageAssignment([stalwartPoro], 2, false);
  assert.strictEqual(res2['sp1'].dead, false, 'Stalwart Poro thủ có 3 Combat Might -> 2 sát thương không chết!');
  // Nhận 3 sát thương mới chết!
  const res3 = RiftEngine.simulateDamageAssignment([stalwartPoro], 3, false);
  assert.strictEqual(res3['sp1'].dead, true, '3 sát thương mới hạ được Stalwart Poro đang thủ!');
  console.log('✅ PASS #2: Ngưỡng chết dùng Combat Might (Shield/Assault)');
}

// TEST 3: Keyword chỉ tính khi lá đó TỰ CÓ — Captain Farron ("Other friendly units here have [Assault]") không tự cộng cho mình!
{
  const captainFarron = { uid: 'cf1', name: 'Captain Farron', might: 5, enText: 'Other friendly units here have [Assault]. (+1 :rb_might: while they\'re attackers.)' };
  assert.strictEqual(RiftEngine.getOwnKeywordValue(captainFarron, 'Assault'), 0, 'Captain Farron không được tự nhận [Assault]!');
  assert.strictEqual(RiftEngine.getUnitCombatMight(captainFarron, true), 5, 'Captain Farron tấn công vẫn là 5 Might');

  const jinx = { uid: 'jx1', name: 'Jinx', might: 4, enText: '[Accelerate]\n[Assault 2] (+2 :rb_might: while I\'m an attacker.)' };
  assert.strictEqual(RiftEngine.getOwnKeywordValue(jinx, 'Assault'), 2, 'Jinx tự có [Assault 2]');
  assert.strictEqual(RiftEngine.getUnitCombatMight(jinx, true), 6);
  console.log('✅ PASS #3: Keyword chỉ tính của chính lá đó (sửa lỗi Captain Farron)');
}

// TEST 4: Vào battlefield chưa kiểm soát & không có địch -> mở non-combat showdown (opensShowdown=true, isCombat=false)
{
  const state = {
    player: { base: [{ uid: 'u1', might: 2, exhausted: false }], trash: [] },
    ai: { base: [], trash: [] },
    battlefields: [{ id: 'bf1', owner: null, playerUnits: [], aiUnits: [] }]
  };
  const mv = RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 0);
  assert.strictEqual(mv.moved, true);
  assert.strictEqual(mv.opensShowdown, true, 'Vào BF chưa kiểm soát phải mở Non-Combat Showdown');
  assert.strictEqual(mv.isCombat, false, 'Không có địch nên là Non-Combat Showdown');
  console.log('✅ PASS #4: Vào BF trống chưa kiểm soát mở Non-Combat Showdown');
}

// TEST 5: Reset scoredBattlefieldsThisTurn & conqueredThisTurn của CẢ HAI người mỗi đầu lượt
{
  const state = {
    player: { scoredBattlefieldsThisTurn: { bf1: true }, conqueredThisTurn: { bf1: true } },
    ai: { scoredBattlefieldsThisTurn: { bf2: true }, conqueredThisTurn: { bf2: true } }
  };
  RiftEngine.resetTurnScoring(state);
  assert.deepStrictEqual(state.player.scoredBattlefieldsThisTurn, {});
  assert.deepStrictEqual(state.ai.scoredBattlefieldsThisTurn, {});
  assert.deepStrictEqual(state.player.conqueredThisTurn, {});
  assert.deepStrictEqual(state.ai.conqueredThisTurn, {});
  console.log('✅ PASS #5: resetTurnScoring xóa cờ ghi điểm của CẢ HAI người đầu lượt');
}

// TEST 6: Burn Out: xáo trash vào mainDeck -> đối thủ +1 -> checkWin -> nếu đối thủ thắng thì DỪNG không rút!
{
  const state = {
    winPoints: 8,
    gameOver: false,
    player: { points: 5, mainDeck: [], trash: [{ uid: 't1' }, { uid: 't2' }], hand: [] },
    ai: { points: 7, mainDeck: [], trash: [], hand: [] }
  };
  const res = RiftEngine.drawCardWithBurnOut(state, 'player');
  assert.strictEqual(res.burnOut, true);
  assert.strictEqual(state.ai.points, 8, 'Đối thủ lên 8 điểm');
  assert.strictEqual(res.winner, 'ai', 'Đối thủ thắng ngay khi Burn Out');
  assert.strictEqual(state.gameOver, true);
  assert.strictEqual(state.player.hand.length, 0, 'Đã thua nên dừng trước khi rút!');
  console.log('✅ PASS #6: Burn Out đúng thứ tự (xào trash -> đối thủ +1 -> checkWin -> rút)');
}

// TEST 7 & 8: Kiểm tra toàn bộ 8 deck (>= 40 lá tính cả Chosen Champion, tối đa 3 bản mỗi tên)
{
  assert.strictEqual(STARTER_DECKS.length, 8, 'Phải có đủ 8 deck');
  STARTER_DECKS.forEach(deck => {
    const v = RiftEngine.validateDeck(deck);
    assert.strictEqual(v.valid, true, `Deck ${deck.id} không hợp lệ: ${v.errors.join('; ')}`);
  });
  console.log('✅ PASS #7 & #8: Toàn bộ 8/8 deck đều >= 40 lá (tính cả Champion) & tối đa 3 bản/tên');
}

// TEST 9: Chia sát thương tôn trọng thứ tự Tank trước, sau đó theo thứ tự người chơi chọn
{
  const tank = { uid: 't1', name: 'Tank', might: 2, damage: 0, enText: '[Tank]' };
  const targetA = { uid: 'a1', name: 'A', might: 2, damage: 0, enText: '' };
  const targetB = { uid: 'b1', name: 'B', might: 2, damage: 0, enText: '' };

  // Người chơi ưu tiên giết B trước, nhưng Tank vẫn PHẢI chết trước, rồi mới tới B (4 sát thương -> Tank chết, B chết, A sống!)
  const oc = RiftEngine.simulateDamageAssignment([targetA, tank, targetB], 4, false, ['b1']);
  assert.strictEqual(oc['t1'].dead, true, 'Tank bắt buộc chết trước');
  assert.strictEqual(oc['b1'].dead, true, 'Mục tiêu ưu tiên B chết tiếp theo');
  assert.strictEqual(oc['a1'].dead, false, 'A còn sống');
  console.log('✅ PASS #9: Người chơi tự chia sát thương theo thứ tự ưu tiên & đúng luật Tank trước');
}

console.log('\n🎉 TẤT CẢ 9/9 TEST CORE RULES AUDIT ĐỀU PASS 100%!');
