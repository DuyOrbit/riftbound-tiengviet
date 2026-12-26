// Test tự động Phần 1: Sửa lỗi Cleave ([Action] + [Assault 3] chỉ khi tấn công)
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const RiftEngine = require('../engine.js');

const cardsCode = fs.readFileSync('./cards.js', 'utf8') + '\n;JSON.stringify({ STARTER_DECKS })';
const { STARTER_DECKS } = JSON.parse(vm.runInNewContext(cardsCode, {}));

const jinxDeck = STARTER_DECKS.find(d => d.id === 'jinx');
const cleave = jinxDeck.cards.find(c => c.id === 'ogn-004-298');

// TEST 1: Cleave là [Action], KHÔNG phải [Reaction]
{
  assert.strictEqual(cleave.reaction, false, 'Cleave không phải [Reaction]');
  assert.strictEqual(cleave.isAction, true, 'Cleave phải là [Action]');
  assert.strictEqual(RiftEngine.getCardSpeed(cleave), 'ACTION');
  console.log('✅ PASS P1-1: Cleave đúng tốc độ [Action] theo data/cards.json');
}

// TEST 2: Cleave cho [Assault 3] (+3 chỉ khi tấn công, +0 khi phòng thủ)
{
  assert.strictEqual(RiftEngine.getCombatSpellBonus(cleave, true), 3, 'Khi tấn công Cleave phải cộng +3');
  assert.strictEqual(RiftEngine.getCombatSpellBonus(cleave, false), 0, 'Khi phòng thủ Cleave (Assault 3) không được cộng (+0)');
  console.log('✅ PASS P1-2: Cleave (+3 khi tấn công, +0 khi phòng thủ) chuẩn Core Rules');
}

// TEST 3: Cleave dùng được ở SHOWDOWN_OPEN nhưng bị chặn ở CHAIN_RESPONSE
{
  const state = {
    activePlayer: 'player',
    phase: 'ACTION',
    player: {
      base: [], trash: [], runeDeck: [],
      hand: [{ ...cleave, uid: 'u_clv' }],
      runes: [{ uid: 'r1', domain: 'fury', exhausted: false }]
    },
    ai: { base: [], trash: [], hand: [], runes: [], runeDeck: [] },
    battlefields: [{ id: 'bf1', owner: null, playerUnits: [], aiUnits: [] }]
  };

  const sdOpen = RiftEngine.getUsableActions(state, 'player', 'SHOWDOWN_OPEN');
  assert.strictEqual(sdOpen.hand['u_clv'].usable, true, 'Cleave dùng được trong SHOWDOWN_OPEN');

  const chainRes = RiftEngine.getUsableActions(state, 'player', 'CHAIN_RESPONSE');
  assert.strictEqual(chainRes.hand['u_clv'].usable, false, 'Cleave là [Action] nên bị chặn trong CHAIN_RESPONSE');
  assert.strictEqual(chainRes.hand['u_clv'].reasonCode, 'WRONG_TIMING_CHAIN');
  console.log('✅ PASS P1-3: Cleave đúng timing SHOWDOWN_OPEN vs CHAIN_RESPONSE');
}

console.log('🎉 TẤT CẢ 3/3 TEST PHẦN 1 ĐỀU ĐẠT!');
