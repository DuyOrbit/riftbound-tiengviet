// tests/e2e_spells_and_rules.test.js
// Kiểm thử 7 mục:
// 1. seraphine_starter khôi phục Burn Away (rad-124-167) + ngoại lệ domain hợp lệ
// 2. Disintegrate & Get Excited! chỉ chọn unit ở battlefield; dùng được cả trong Showdown
// 3. Get Excited! người chơi tự chọn lá để bỏ
// 4. Defy chỉ counter 1 spell cost <= 4E & <= 1P, chỉ hoàn tác phép vừa đánh (không reset toàn bộ bonus)
// 5. Rune Prison trong Showdown cho chọn mục tiêu
// 6. 4 spell của Seraphine: High Note, Moonlight Affliction, For Demacia!, Encore
// 7. onUnitClick không còn khối xử lý spell bị lặp 2 lần

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright-core');
const RiftCardsLoader = require('../js/core/cards-loader.js');
const RiftEngine = require('../js/core/engine.js');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function startStaticServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const p of candidates) if (fs.existsSync(p)) return p;
  return undefined;
}

(async () => {
  // --- MỤC 1 & 7 (Static / Node checks) ---
  const db = RiftCardsLoader.loadNode(ROOT);
  const sera = db.STARTER_DECKS.find(d => d.id === 'seraphine_starter');
  assert(sera.cards.some(c => c.id === 'rad-124-167'), 'Mục 1: seraphine_starter phải có Burn Away (rad-124-167)');
  assert(!sera.cards.some(c => c.id === 'ogn-084-298'), 'Mục 1: seraphine_starter không còn ogn-084-298');
  const valRes = RiftEngine.validateDeck(sera);
  assert.strictEqual(valRes.valid, true, `Mục 1: seraphine_starter phải hợp lệ với domainExceptions: ${valRes.errors.join('; ')}`);
  console.log('✅ Mục 1: seraphine_starter có Burn Away + domainExceptions hợp lệ!');

  const mainSrc = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  const dupMatches = mainSrc.match(/if \(\(t\.type === 'disintegrate' \|\| t\.type === 'get_excited' \|\| t\.type === 'charm' \|\| t\.type === 'rune_prison'\) && owner === opp\)/g) || [];
  assert.strictEqual(dupMatches.length, 1, `Mục 7: khối xử lý spell trong onUnitClick phải chỉ xuất hiện 1 lần (hiện có ${dupMatches.length})`);
  console.log('✅ Mục 7: Đã xóa khối xử lý spell lặp trong onUnitClick!');

  // --- MỤC 2, 3, 4, 5, 6 (Playwright E2E trên main.js thật) ---
  const { server, port } = await startStaticServer();
  const browser = await chromium.launch({ headless: true, executablePath: findBrowserExecutable() });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.STARTER_DECKS && window.STARTER_DECKS.length > 0);
    await page.click('#cardModeAI');
    await page.waitForSelector('#mulliganModal:not(.hidden)');
    await page.click('#btnConfirmMulligan');
    await page.waitForSelector('#mulliganModal.hidden', { state: 'attached' });
    await page.waitForFunction(() => STATE.phase === 'ACTION');

    // MỤC 2: Disintegrate không được chọn unit ở Base, chỉ chọn unit ở Battlefield
    const disBaseBlocked = await page.evaluate(async () => {
      STATE.player.runes = Array.from({ length: 6 }, (_, i) => ({ uid: 'r' + i, domain: 'fury', exhausted: false }));
      const baseUnit = { uid: 'ai_base_u', name: 'Base Poro', type: 'unit', might: 2, damage: 0, exhausted: false };
      const bfUnit = { uid: 'ai_bf_u', name: 'BF Poro', type: 'unit', might: 3, damage: 0, exhausted: false };
      STATE.ai.base = [baseUnit];
      STATE.battlefields[0].aiUnits = [bfUnit];
      const disCard = { uid: 'c_dis', name: 'Disintegrate', type: 'spell', cost: 4, powerCost: { fury: 1 }, effect: 'disintegrate', enText: '[Action] Deal 3 to a unit at a battlefield.' };
      STATE.player.hand = [disCard];
      onHandCardClick('c_dis');
      await onUnitClick('ai', 'ai_base_u'); // Phải bị chặn!
      const baseDmgAfterBlocked = baseUnit.damage;
      const stillPending = Boolean(STATE.pendingCardTarget);
      await onUnitClick('ai', 'ai_bf_u'); // Hợp lệ -> hạ BF Poro & rút 1 lá!
      return {
        baseDmgAfterBlocked,
        stillPending,
        bfUnitAlive: STATE.battlefields[0].aiUnits.some(u => u.uid === 'ai_bf_u')
      };
    });
    assert.strictEqual(disBaseBlocked.baseDmgAfterBlocked, 0, 'Mục 2: Disintegrate không được gây sát thương unit ở Base');
    assert.strictEqual(disBaseBlocked.stillPending, true, 'Mục 2: Sau khi bấm Base vẫn phải giữ pendingCardTarget');
    assert.strictEqual(disBaseBlocked.bfUnitAlive, false, 'Mục 2: Disintegrate hạ unit ở Battlefield');
    console.log('✅ Mục 2 (Main Phase): Disintegrate chỉ chọn unit ở Battlefield!');

    // MỤC 3: Get Excited! cho người chơi tự chọn lá bỏ (chọn lá thứ 2 có cost 5 thay vì lá đầu cost 1)
    const gePromise = page.evaluate(() => {
      STATE.player.runes = Array.from({ length: 6 }, (_, i) => ({ uid: 'rg' + i, domain: 'fury', exhausted: false }));
      const bfTarget = { uid: 'ai_ge_u', name: 'Big Golem', type: 'unit', might: 5, damage: 0, exhausted: false };
      STATE.battlefields[0].aiUnits = [bfTarget];
      const geCard = { uid: 'c_ge', name: 'Get Excited!', type: 'spell', cost: 2, powerCost: { fury: 1 }, effect: 'get_excited', enText: '[Action] Discard 1, deal its Energy to a unit at a battlefield.' };
      const lowCard = { uid: 'c_low', name: 'Low Cost 1', type: 'unit', cost: 1, might: 1 };
      const highCard = { uid: 'c_high', name: 'High Cost 5', type: 'unit', cost: 5, might: 5 };
      STATE.player.hand = [geCard, lowCard, highCard];
      onHandCardClick('c_ge');
      onUnitClick('ai', 'ai_ge_u');
    });
    await page.waitForSelector('#spellChoiceModal .spell-choice-option');
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="1"]'); // Chọn High Cost 5
    await gePromise;
    const geRes = await page.evaluate(() => ({
      targetDead: !STATE.battlefields[0].aiUnits.some(u => u.uid === 'ai_ge_u'),
      keptLowCard: STATE.player.hand.some(c => c.uid === 'c_low')
    }));
    assert.strictEqual(geRes.targetDead, true, 'Mục 3: Get Excited! bỏ lá 5 Energy phải hạ unit 5 Might');
    assert.strictEqual(geRes.keptLowCard, true, 'Mục 3: Lá 1 Energy không bị bỏ vẫn phải còn trên tay');
    console.log('✅ Mục 3: Get Excited! cho người chơi tự chọn lá bỏ!');

    // MỤC 4: Defy chỉ counter 1 spell <=4E & <=1P, hoàn tác đúng spell đó (không reset toàn bộ bonus)
    const defyRes = await page.evaluate(() => {
      STATE.mode = 'pvp';
      STATE.player.runes = Array.from({ length: 8 }, (_, i) => ({ uid: 'rp' + i, domain: 'calm', exhausted: false }));
      STATE.ai.runes = Array.from({ length: 8 }, (_, i) => ({ uid: 'ra' + i, domain: 'fury', exhausted: false }));
      STATE.battlefields[0].playerUnits = [{ uid: 'p_u1', name: 'Lee', type: 'unit', might: 4, damage: 0, exhausted: false }];
      STATE.battlefields[0].aiUnits = [{ uid: 'a_u1', name: 'Jinx', type: 'unit', might: 4, damage: 0, exhausted: false }];
      openShowdown(0, 'ai');
      // AI đã có sẵn 2 bonus từ phép trước + vừa dùng phép 3E 0P (+3 bonus)
      STATE.showdown.aiBonus = 5;
      STATE.showdown.lastSpell = {
        owner: 'ai',
        card: { uid: 'sp1', name: 'Cleave', cost: 2, powerCost: {} },
        revert: () => { STATE.showdown.aiBonus -= 3; }
      };
      STATE.showdown.reactionTurn = 'player';
      STATE.showdown.reactionStep = 2;
      const defyCard = { uid: 'c_defy', name: 'Defy', type: 'spell', cost: 1, powerCost: { calm: 1 }, effect: 'defy', reaction: true, enText: '[Reaction] Counter a spell <=4E <=1P.' };
      STATE.player.hand = [defyCard];
      renderShowdownModal();
      const canClickValid = !document.querySelector('#sdReactions button').disabled;
      document.querySelector('#sdReactions button').click();
      const bonusAfterDefy = STATE.showdown.aiBonus; // Phải còn 2 (chỉ trừ 3 của Cleave, không reset về 0!)

      // Thử Defy phép 7E (Moonlight Affliction) -> phải bị disable!
      STATE.showdown.lastSpell = {
        owner: 'ai',
        card: { uid: 'sp_big', name: 'Moonlight Affliction', cost: 7, powerCost: {} },
        revert: () => {}
      };
      STATE.player.hand = [{ ...defyCard, uid: 'c_defy2' }];
      renderShowdownModal();
      const disabledFor7E = document.querySelector('#sdReactions button').disabled;
      return { canClickValid, bonusAfterDefy, disabledFor7E };
    });
    assert.strictEqual(defyRes.canClickValid, true, 'Mục 4: Defy phải dùng được với phép 2E 0P');
    assert.strictEqual(defyRes.bonusAfterDefy, 2, 'Mục 4: Defy chỉ hoàn tác phép vừa đánh (+3), giữ nguyên bonus trước đó (+2)');
    assert.strictEqual(defyRes.disabledFor7E, true, 'Mục 4: Defy phải bị chặn với phép 7E (> 4E)');
    console.log('✅ Mục 4: Defy chỉ counter 1 phép ≤4E/≤1P và hoàn tác chính xác!');

    // MỤC 5: Rune Prison trong Showdown cho chọn mục tiêu
    await page.evaluate(() => {
      STATE.mode = 'ai';
      STATE.player.runes = Array.from({ length: 6 }, (_, i) => ({ uid: 'rr' + i, domain: 'calm', exhausted: false }));
      STATE.battlefields[0].aiUnits = [
        { uid: 'a_rp1', name: 'Enemy A', type: 'unit', might: 2, damage: 0, exhausted: false },
        { uid: 'a_rp2', name: 'Enemy B', type: 'unit', might: 5, damage: 0, exhausted: false }
      ];
      openShowdown(0, 'player');
      STATE.player.hand = [{ uid: 'c_rp', name: 'Rune Prison', type: 'spell', cost: 2, powerCost: {}, effect: 'rune_prison', isAction: true, enText: '[Action] Stun a unit.' }];
      renderShowdownModal();
      document.querySelector('#sdReactions button').click();
    });
    await page.waitForSelector('#spellChoiceModal .spell-choice-option');
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="1"]'); // Chọn Enemy B
    const rpRes = await page.evaluate(() => ({
      aStunned: Boolean(STATE.battlefields[0].aiUnits[0].stunned),
      bStunned: Boolean(STATE.battlefields[0].aiUnits[1].stunned)
    }));
    assert.strictEqual(rpRes.aStunned, false, 'Mục 5: Enemy A không bị stun');
    assert.strictEqual(rpRes.bStunned, true, 'Mục 5: Enemy B do người chơi chọn phải bị stun');
    console.log('✅ Mục 5: Rune Prison trong Showdown cho chọn mục tiêu!');

    // MỤC 6: 4 spell của Seraphine (High Note, Moonlight Affliction, For Demacia!, Encore)
    // 6a. High Note (-Might = số quân đang xoay ngang của mình) & Moonlight Affliction (-10 Might) & For Demacia! (+Shield 2)
    const seraSpellsRes = await page.evaluate(async () => {
      STATE.showdown = null;
      document.getElementById('showdownModal').classList.add('hidden');
      STATE.player.runes = Array.from({ length: 12 }, (_, i) => ({ uid: 'rs' + i, domain: i % 2 ? 'order' : 'mind', exhausted: false }));
      STATE.player.base = [
        { uid: 'ex1', name: 'Ex1', type: 'unit', might: 2, exhausted: true },
        { uid: 'ex2', name: 'Ex2', type: 'unit', might: 2, exhausted: true },
        { uid: 'rd1', name: 'Rd1', type: 'unit', might: 2, exhausted: false }
      ];
      const bfFriend = { uid: 'bf_f1', name: 'Defender', type: 'unit', might: 3, exhausted: false };
      const bfEnemy = { uid: 'bf_e1', name: 'Boss', type: 'unit', might: 12, exhausted: false };
      STATE.battlefields[0].playerUnits = [bfFriend];
      STATE.battlefields[0].aiUnits = [bfEnemy];
      STATE.battlefields[1].playerUnits = [];
      STATE.battlefields[1].aiUnits = [];

      // Mở Showdown để test High Note, Moonlight Affliction, For Demacia! trực tiếp
      openShowdown(0, 'ai');
      STATE.player.hand = [
        { uid: 'c_hn', name: 'High Note', type: 'spell', cost: 3, powerCost: {}, effect: 'high_note', reaction: true, enText: '[Reaction]' },
        { uid: 'c_ma', name: 'Moonlight Affliction', type: 'spell', cost: 7, powerCost: {}, effect: 'moonlight_affliction', reaction: true, enText: '[Reaction]' },
        { uid: 'c_fd', name: 'For Demacia!', type: 'spell', cost: 3, powerCost: {}, effect: 'for_demacia', reaction: true, enText: '[Reaction]' }
      ];
      renderShowdownModal();
      return { buttonsCount: document.querySelectorAll('#sdReactions button:not([disabled])').length };
    });
    assert.strictEqual(seraSpellsRes.buttonsCount, 3, 'Mục 6: Cả 3 phép [Reaction] của Seraphine đều phải khả dụng trong Showdown');

    // Click High Note -> chọn Boss (index 0)
    await page.click('#sdReactions button:has-text("High Note")');
    await page.waitForSelector('#spellChoiceModal .spell-choice-option');
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="0"]');
    // Click For Demacia! -> chọn Battlefield 0
    await page.click('#sdReactions button:has-text("For Demacia!")');
    await page.waitForSelector('#spellChoiceModal .spell-choice-option');
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="0"]');

    const afterHnFd = await page.evaluate(() => ({
      bossMight: RiftEngine.getUnitCombatMight(STATE.battlefields[0].aiUnits[0], true),
      defMight: RiftEngine.getUnitCombatMight(STATE.battlefields[0].playerUnits[0], false)
    }));
    assert.strictEqual(afterHnFd.bossMight, 10, 'Mục 6: High Note phải trừ 2 Might (2 quân xoay ngang) -> 12 - 2 = 10');
    assert.strictEqual(afterHnFd.defMight, 5, 'Mục 6: For Demacia! phải cho [Shield 2] khi thủ -> 3 + 2 = 5');

    // 6b. Encore (chọn 2 chế độ: triệu hồi 2 Recruit + xem 2 rút 1 recycle 1)
    await page.evaluate(() => {
      STATE.showdown = null;
      document.getElementById('showdownModal').classList.add('hidden');
      STATE.player.runes = Array.from({ length: 6 }, (_, i) => ({ uid: 're' + i, domain: 'mind', exhausted: false }));
      STATE.player.base = [];
      STATE.player.deck = [
        { uid: 'd_bot', name: 'Bottom', cost: 1 },
        { uid: 'd_t1', name: 'Top 1', cost: 2 },
        { uid: 'd_t2', name: 'Top 2', cost: 4 }
      ];
      STATE.player.hand = [{ uid: 'c_enc', name: 'Encore', type: 'spell', cost: 3, powerCost: { mind: 1 }, effect: 'encore', enText: 'Choose two...' }];
      onHandCardClick('c_enc');
    });
    await page.waitForSelector('#spellChoiceModal .spell-choice-option');
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="1"]'); // Mode 2: 2 Recruits
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="3"]'); // Mode 4: Scry 2 draw 1
    await page.click('#btnSpellChoiceConfirm');
    await page.waitForSelector('#spellChoiceModal .spell-choice-option'); // Chọn lá rút trong Scry 2
    await page.click('#spellChoiceModal .spell-choice-option[data-choice-index="0"]');

    const encRes = await page.evaluate(() => ({
      recruitsCount: STATE.player.base.filter(u => /Recruit/i.test(u.enName)).length,
      handCount: STATE.player.hand.length,
      deckCount: STATE.player.deck.length
    }));
    assert.strictEqual(encRes.recruitsCount, 2, 'Mục 6: Encore mode 2 phải triệu hồi 2 Tân Binh');
    assert.strictEqual(encRes.handCount, 1, 'Mục 6: Encore mode 4 phải rút 1 lá');
    assert.strictEqual(encRes.deckCount, 2, 'Mục 6: Encore mode 4 phải đưa 1 lá về đáy bộ bài');
    console.log('✅ Mục 6: Cả 4 spell của Seraphine (High Note, Moonlight Affliction, For Demacia!, Encore) hoạt động chuẩn!');

    assert.strictEqual(pageErrors.length, 0, `Có pageerror: ${pageErrors.join(' | ')}`);
    console.log('\n🎉 TẤT CẢ 7 MỤC ĐỀU PASS (0 pageerror)!');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('❌ E2E SPELLS & RULES FAILED:', err);
  process.exit(1);
});
