// Test tự động cho Giai đoạn 1 — chạy bằng: node tests/stage1.test.js
const assert = require('assert');
const RiftEngine = require('../engine.js');

function makeState() {
  return {
    player: { points: 0, base: [], trash: [] },
    ai: { points: 0, base: [], trash: [] },
    battlefields: [
      { id: 'bf1', name: 'BF 1', owner: null, playerUnits: [], aiUnits: [] },
      { id: 'bf2', name: 'BF 2', owner: null, playerUnits: [], aiUnits: [] }
    ]
  };
}

// TEST 1: Di chuyển quân từ Base ra Chiến trường không bị biến mất (Lỗi #1)
{
  const state = makeState();
  const unit = { uid: 'u1', name: 'Legion Rearguard', might: 2, exhausted: false };
  state.player.base.push(unit);

  const res = RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 0);
  assert.strictEqual(res.moved, true, 'Phải di chuyển thành công');
  assert.strictEqual(state.player.base.length, 0, 'Quân phải rời khỏi Base');
  assert.strictEqual(state.battlefields[0].playerUnits.length, 1, 'Quân phải nằm trong mảng playerUnits mới của Chiến trường 1');
  assert.strictEqual(state.battlefields[0].playerUnits[0].uid, 'u1');
  assert.strictEqual(state.battlefields[0].playerUnits[0].exhausted, true, 'Quân sau khi di chuyển phải xoay ngang (exhausted)');
  console.log('✅ PASS Test 1: Di chuyển quân từ Base ra Chiến trường không bị biến mất');
}

// TEST 2: Di chuyển quân từ Chiến trường 1 sang Chiến trường 2 -> mất quyền kiểm soát Chiến trường 1 và không được điểm Hold (Lỗi #2)
{
  const state = makeState();
  const unit = { uid: 'u1', name: 'Jinx', might: 4, exhausted: false };
  state.battlefields[0].playerUnits.push(unit);
  state.battlefields[0].owner = 'player';

  RiftEngine.moveUnitToBattlefield(state, 'player', 'u1', 1);
  assert.strictEqual(state.battlefields[0].playerUnits.length, 0);
  assert.strictEqual(state.battlefields[0].owner, null, 'Chiến trường 1 hết quân phải mất chủ (null)');
  assert.strictEqual(state.battlefields[1].playerUnits.length, 1, 'Quân phải có mặt ở Chiến trường 2');

  const holdRes = RiftEngine.scoreHoldPhase(state, 'player');
  assert.strictEqual(holdRes.heldPoints, 0, 'Không có chiến trường nào đang thuộc player có quân -> không cộng điểm Hold');
  console.log('✅ PASS Test 2: Quân rời chiến trường -> mất quyền kiểm soát & không cộng điểm Hold');
}

// TEST 3: Quân chết hết trên Chiến trường -> mất quyền kiểm soát và không cộng điểm Hold (Lỗi #2)
{
  const state = makeState();
  const unit = { uid: 'u2', name: 'Pouty Poro', might: 2, exhausted: false };
  state.battlefields[0].playerUnits.push(unit);
  state.battlefields[0].owner = 'player';

  RiftEngine.removeUnitFromBoard(state, 'player', 'u2', true);
  assert.strictEqual(state.battlefields[0].owner, null, 'Quân chết hết thì chiến trường phải về null');
  assert.strictEqual(state.player.trash.length, 1, 'Quân chết phải vào Mộ (trash)');

  const holdRes = RiftEngine.scoreHoldPhase(state, 'player');
  assert.strictEqual(holdRes.heldPoints, 0, 'Không còn quân giữ sân thì không được cộng điểm Hold');
  console.log('✅ PASS Test 3: Quân chết hết -> mất quyền kiểm soát & không cộng điểm Hold');
}

// TEST 4: Showdown ở chế độ 2 người (PvP / Online) hiện đúng phe có quyền phản ứng (Lỗi #4)
{
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('pvp', 'player'), ['player', 'ai'], 'PvP chung máy phải hiện phản ứng của cả 2 người');
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('online', 'ai'), ['ai'], 'Online khách (P2) phải hiện bài phản ứng của P2');
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('online', 'player'), ['player'], 'Online chủ phòng (P1) phải hiện bài phản ứng của P1');
  assert.deepStrictEqual(RiftEngine.getShowdownReactionOwners('ai', 'player'), ['player'], 'Đấu AI chỉ hiện bài phản ứng của người chơi');
  console.log('✅ PASS Test 4: Showdown 2 người hiện đúng bài phản ứng của từng người chơi');
}

console.log('\n🎉 TẤT CẢ 4/4 TEST GIAI ĐOẠN 1 ĐỀU ĐẠT!');
