// Test tự động cho hệ thống "lá dùng được thì phát sáng" (getUsableActions) & Timing [Action]/[Reaction]/[Hidden]
const assert = require('assert');
const RiftEngine = require('../js/core/engine.js');

function makeState() {
  return {
    activePlayer: 'player',
    phase: 'ACTION',
    player: {
      points: 0,
      base: [
        { uid: 'u_ready', name: 'Ready Unit', might: 2, exhausted: false },
        { uid: 'u_tired', name: 'Tired Unit', might: 2, exhausted: true }
      ],
      hand: [
        { uid: 'c_unit', name: 'Unit 2E', type: 'unit', cost: 2, powerCost: {}, enText: '' },
        { uid: 'c_dmg', name: 'Hextech Ray', type: 'spell', cost: 1, powerCost: {}, effect: 'dmg_3', enText: '[Action] Deal 3 to a unit.' },
        { uid: 'c_react', name: 'Stupefy', type: 'spell', cost: 1, powerCost: {}, effect: 'combat_buff_2', reaction: true, enText: '[Reaction] Give -1 Might.' },
        { uid: 'c_hidden', name: 'Blastcone Fae', type: 'unit', cost: 2, powerCost: { mind: 1 }, enText: '[Hidden] React with later.' }
      ],
      champion: { uid: 'champ1', name: 'Jinx', cost: 3, powerCost: { fury: 1 }, inZone: true },
      runes: [
        { uid: 'r1', domain: 'fury', exhausted: false },
        { uid: 'r2', domain: 'chaos', exhausted: false }
      ],
      runeDeck: [],
      trash: []
    },
    ai: { points: 0, base: [], hand: [], runes: [], runeDeck: [], trash: [] },
    battlefields: [
      { id: 'bf1', owner: null, playerUnits: [], aiUnits: [] },
      { id: 'bf2', owner: null, playerUnits: [], aiUnits: [] }
    ]
  };
}

// TEST 1: MAIN_OPEN — đủ tài nguyên phát sáng xanh, thiếu mục tiêu / thiếu Power / thiếu Energy bị làm mờ kèm mã lỗi
{
  const state = makeState();
  const u = RiftEngine.getUsableActions(state, 'player', 'MAIN_OPEN');

  assert.strictEqual(u.hand['c_unit'].usable, true);
  assert.strictEqual(u.hand['c_unit'].glow, 'green', 'Unit đủ 2 Energy phải phát sáng xanh');

  assert.strictEqual(u.hand['c_dmg'].usable, false);
  assert.strictEqual(u.hand['c_dmg'].reasonCode, 'NO_VALID_TARGET', 'Không có quân địch trên sân -> báo NO_VALID_TARGET');

  assert.strictEqual(u.hand['c_hidden'].usable, false);
  assert.strictEqual(u.hand['c_hidden'].reasonCode, 'POWER_RECYCLE', 'Thiếu Power Mind -> báo POWER_RECYCLE');

  assert.strictEqual(u.champion.usable, false);
  assert.strictEqual(u.champion.reasonCode, 'NOT_ENOUGH_ENERGY', 'Jinx cần 3 Energy mà chỉ có 2 -> báo NOT_ENOUGH_ENERGY');

  assert.strictEqual(u.units['u_ready'].usable, true);
  assert.strictEqual(u.units['u_ready'].glow, 'green');
  assert.strictEqual(u.units['u_tired'].usable, false);
  assert.strictEqual(u.units['u_tired'].reasonCode, 'UNIT_EXHAUSTED');
  console.log('✅ PASS S2C-1: MAIN_OPEN phân loại đúng green / dim và lý do cụ thể');
}

// TEST 2: SHOWDOWN_OPEN — cả [Action] và [Reaction] đều phát sáng vàng; Unit thường bị chặn
{
  const state = makeState();
  state.ai.base.push({ uid: 'e1', name: 'Enemy', might: 2, exhausted: false });
  const u = RiftEngine.getUsableActions(state, 'player', 'SHOWDOWN_OPEN');

  assert.strictEqual(u.hand['c_dmg'].usable, true);
  assert.strictEqual(u.hand['c_dmg'].glow, 'gold', '[Action] dùng được trong SHOWDOWN_OPEN và phát sáng vàng');

  assert.strictEqual(u.hand['c_react'].usable, true);
  assert.strictEqual(u.hand['c_react'].glow, 'gold', '[Reaction] dùng được trong SHOWDOWN_OPEN và phát sáng vàng');

  assert.strictEqual(u.hand['c_unit'].usable, false);
  assert.strictEqual(u.hand['c_unit'].reasonCode, 'WRONG_TIMING_SHOWDOWN', 'Unit thường không dùng được trong Showdown');
  console.log('✅ PASS S2C-2: SHOWDOWN_OPEN cho phép [Action] + [Reaction] phát sáng vàng');
}

// TEST 3: CHAIN_RESPONSE (Closed State) — CHỈ [Reaction] và [Hidden] mới được dùng, [Action] bị chặn!
{
  const state = makeState();
  state.ai.base.push({ uid: 'e1', name: 'Enemy', might: 2, exhausted: false });
  state.player.runes.push({ uid: 'r3', domain: 'mind', exhausted: false });

  const u = RiftEngine.getUsableActions(state, 'player', 'CHAIN_RESPONSE');
  assert.strictEqual(u.hand['c_react'].usable, true);
  assert.strictEqual(u.hand['c_react'].glow, 'gold', '[Reaction] được phản ứng trên Chain');

  assert.strictEqual(u.hand['c_hidden'].usable, true);
  assert.strictEqual(u.hand['c_hidden'].glow, 'gold', '[Hidden] được lật phản ứng trên Chain');

  assert.strictEqual(u.hand['c_dmg'].usable, false);
  assert.strictEqual(u.hand['c_dmg'].reasonCode, 'WRONG_TIMING_CHAIN', '[Action] KHÔNG được phản ứng trên Chain (Closed State)!');
  console.log('✅ PASS S2C-3: CHAIN_RESPONSE chỉ cho phép [Reaction] & [Hidden], chặn [Action]');
}

console.log('🎉 TẤT CẢ 3/3 TEST HỆ THỐNG PHÁT SÁNG & TIMING ĐỀU ĐẠT!');
