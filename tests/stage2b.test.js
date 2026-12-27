// Test tự động cho phần ưu tiên trước Giai đoạn 3: powerCost, Accelerate tự chọn, rules.vi.json
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const RiftEngine = require('../js/core/engine.js');
const RiftCardsLoader = require('../js/core/cards-loader.js');

// Load từ data/cards.json + data/decks.json + data/cards.vi.json
const { STARTER_DECKS } = RiftCardsLoader.loadNode(path.resolve(__dirname, '..'));

// TEST 1: Kiểm tra powerCost & accelerateCost đã đồng bộ từ data/cards.json
{
  const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
  assert.deepStrictEqual(jinxDeck.champion.powerCost, { fury: 1 }, 'Jinx Champion phải có powerCost { fury: 1 }');
  assert.deepStrictEqual(jinxDeck.champion.accelerateCost, { energy: 1, power: { fury: 1 } }, 'Jinx Champion phải có accelerateCost');
  const lr = jinxDeck.cards.find(c => c.id === 'ogn-010-298');
  assert.strictEqual(lr.haste, false, 'Legion Rearguard không được haste miễn phí');
  assert.deepStrictEqual(lr.accelerateCost, { energy: 1, power: { fury: 1 } }, 'Legion Rearguard phải có accelerateCost');
  console.log('✅ PASS S2B-1: powerCost & accelerateCost trong cards.js khớp data/cards.json');
}

// TEST 2: Accelerate là chi phí tự chọn — không trả thêm thì vào sân Exhausted (90°)
{
  const state = {
    player: {
      base: [],
      runes: [
        { uid: 'r1', domain: 'fury', exhausted: false },
        { uid: 'r2', domain: 'chaos', exhausted: false },
        { uid: 'r3', domain: 'fury', exhausted: false }
      ],
      runeDeck: []
    }
  };
  const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
  const lr = jinxDeck.cards.find(c => c.id === 'ogn-010-298'); // cost 2, accel +1E +1 Fury

  const res = RiftEngine.playUnit(state, 'player', { ...lr, uid: 'u_lr1' }, { payAccelerate: false });
  assert.strictEqual(res.played, true);
  assert.strictEqual(res.accelerated, false);
  assert.strictEqual(res.unit.exhausted, true, 'Không trả Accelerate -> vào sân xoay ngang 90°');
  assert.strictEqual(state.player.runes.length, 3, 'Không bị recycle rune nào');
  console.log('✅ PASS S2B-2: Không trả Accelerate -> trả chi phí gốc & vào sân Exhausted');
}

// TEST 3: Trả thêm Accelerate -> trừ thêm 1 Energy + recycle 1 Fury Rune về đáy runeDeck -> vào sân Sẵn Sàng!
{
  const state = {
    player: {
      base: [],
      runes: [
        { uid: 'r1', domain: 'fury', exhausted: false },
        { uid: 'r2', domain: 'chaos', exhausted: false },
        { uid: 'r3', domain: 'fury', exhausted: false }
      ],
      runeDeck: [{ uid: 'rTop', domain: 'chaos', exhausted: false }]
    }
  };
  const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
  const lr = jinxDeck.cards.find(c => c.id === 'ogn-010-298'); // cost 2 + accel 1 = 3 Energy + 1 Fury Power

  const res = RiftEngine.playUnit(state, 'player', { ...lr, uid: 'u_lr2' }, { payAccelerate: true });
  assert.strictEqual(res.played, true);
  assert.strictEqual(res.accelerated, true);
  assert.strictEqual(res.unit.exhausted, false, 'Trả Accelerate -> vào sân Sẵn Sàng ngay!');
  assert.strictEqual(res.paidEnergy, 3);
  assert.strictEqual(state.player.runes.length, 2, '1 Fury rune đã được recycle về đáy runeDeck');
  assert.strictEqual(state.player.runeDeck[0].domain, 'fury', 'Rune ở đáy runeDeck phải là Fury');
  console.log('✅ PASS S2B-3: Trả Accelerate -> trừ thêm Energy + recycle Power & vào sân Sẵn Sàng');
}

// TEST 4: Kiểm tra rules.vi.json hợp lệ và đủ mã luật cơ bản
{
  const rules = JSON.parse(fs.readFileSync('./rules.vi.json', 'utf8'));
  ['CHANNEL_SECOND', 'HOLD_SCORE', 'CONQUER_SCORE', 'FINAL_POINT_DRAW', 'ACCELERATE_PAID', 'POWER_RECYCLE', 'SHOWDOWN_TRADE', 'BURN_OUT'].forEach(k => {
    assert.ok(rules[k] && rules[k].title && rules[k].rule, `Thiếu mã luật ${k} trong rules.vi.json`);
  });
  console.log('✅ PASS S2B-4: rules.vi.json hợp lệ và đủ toàn bộ mã luật "Vì sao?"');
}

console.log('🎉 TẤT CẢ 4/4 TEST PHẦN ƯU TIÊN ĐỀU ĐẠT!');
