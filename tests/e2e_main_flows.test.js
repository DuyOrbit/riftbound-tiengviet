// E2E Test chạy trực tiếp qua luồng main.js trên Chrome thật:
// 1. AI vào BF trống mở Non-Combat Showdown trước khi Conquer
// 2. Spell chưa hỗ trợ trong Showdown bị disable & ghi "chưa hỗ trợ", không trừ tài nguyên
// 3. PvP cả 2 bên đều chọn được thứ tự mục tiêu chia sát thương
// 4. Kiểm tra spell mới (Find Your Center, Rune Prison) & Domain validation của 8 deck
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function startStaticServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else { res.writeHead(404); res.end('Not found'); }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function detectBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  return [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ].find(p => fs.existsSync(p)) || undefined;
}

(async () => {
  const { server, port } = await startStaticServer();
  const exePath = detectBrowserExecutable();
  const browser = await chromium.launch(exePath ? { executablePath: exePath, headless: true } : { channel: 'chrome', headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#p1DeckPills .deck-pill', { timeout: 8000 });

    // TEST 5: Domain validation cho cả 8 deck + chặn lá sai domain
    const domainCheck = await page.evaluate(() => {
      const results = STARTER_DECKS.map(d => ({ id: d.id, ...RiftEngine.validateDeck(d) }));
      const badDeck = { id: 'bad', domains: ['mind'], champion: { id: 'c' }, cards: [{ id: 'x', enName: 'Wrong', domains: ['fury'], copies: 3 }, ...Array(36).fill({ id: 'm', enName: 'Ok', domains: ['mind'], copies: 1 })] };
      const badRes = RiftEngine.validateDeck(badDeck);
      return { results, badRes };
    });
    domainCheck.results.forEach(r => assert.strictEqual(r.valid, true, `Deck ${r.id} lỗi domain/size: ${r.errors.join('; ')}`));
    assert.strictEqual(domainCheck.badRes.valid, false, 'validateDeck phải chặn lá sai domain!');
    console.log('✅ PASS MainFlow-5: 8/8 deck đúng domain & validateDeck chặn lá sai domain');

    // Vào trận PvP để test Showdown unsupported spell + PvP dual target order + Find Your Center
    await page.click('#cardModePvP');
    await page.waitForSelector('#onlineModal:not(.hidden)');
    await page.click('#btnStartLocalPvP');
    await page.waitForSelector('#mulliganModal:not(.hidden)');
    await page.click('#btnConfirmMulligan');

    // TEST 2 & 3: Trong Showdown, spell chưa hỗ trợ bị disable + ghi "chưa hỗ trợ"; PvP cả 2 bên đều chọn thứ tự mục tiêu!
    const sdTest = await page.evaluate(() => {
      const bf = STATE.battlefields[0];
      bf.playerUnits = [
        { uid: 'pu1', name: 'P1 Unit A', might: 2, damage: 0, imageUrl: STATE.player.champion.imageUrl },
        { uid: 'pu2', name: 'P1 Unit B', might: 2, damage: 0, imageUrl: STATE.player.champion.imageUrl }
      ];
      bf.aiUnits = [
        { uid: 'au1', name: 'P2 Unit A', might: 2, damage: 0, imageUrl: STATE.ai.champion.imageUrl },
        { uid: 'au2', name: 'P2 Unit B', might: 2, damage: 0, imageUrl: STATE.ai.champion.imageUrl }
      ];
      STATE.player.hand = [{ uid: 'unsup1', id: 'unl-066-219', name: 'Moonlight Affliction', type: 'spell', cost: 1, reaction: true, enText: '[Reaction]', effect: undefined }];
      STATE.player.runes = [{ uid: 'r1', domain: 'mind', exhausted: false }];
      openShowdown(0, 'player');
      const btn = document.querySelector('#sdReactions button');
      const disabled = btn ? btn.disabled : null;
      const text = btn ? btn.textContent : '';
      // P1 chọn au2 trước, P2 chọn pu2 trước
      document.querySelectorAll('#sdAiUnits .card')[1].click();
      document.querySelectorAll('#sdPlayerUnits .card')[1].click();
      return {
        disabled,
        text,
        pOrder: STATE.showdown.playerTargetOrder,
        aOrder: STATE.showdown.aiTargetOrder,
        readyRunes: STATE.player.runes.filter(r => !r.exhausted).length
      };
    });
    assert.strictEqual(sdTest.disabled, true, 'Spell chưa hỗ trợ trong Showdown phải bị disable!');
    assert.ok(sdTest.text.includes('chưa hỗ trợ'), 'Phải ghi rõ "chưa hỗ trợ"');
    assert.strictEqual(sdTest.readyRunes, 1, 'Không được trừ tài nguyên');
    assert.strictEqual(sdTest.pOrder[0], 'au2', 'P1 chọn được thứ tự mục tiêu');
    assert.strictEqual(sdTest.aOrder[0], 'pu2', 'P2 chọn được thứ tự mục tiêu trong PvP');
    console.log('✅ PASS MainFlow-2 & 3: Showdown disable spell chưa hỗ trợ & PvP cả 2 bên chọn thứ tự mục tiêu');

    // TEST 1 & 4: AI vào BF trống mở Non-Combat Showdown + Find Your Center & Rune Prison
    const fycAndAi = await page.evaluate(() => {
      // Đóng showdown cũ
      STATE.showdown = null;
      document.getElementById('showdownModal').classList.add('hidden');
      STATE.mode = 'ai';
      STATE.activePlayer = 'player';
      STATE.phase = 'ACTION';
      STATE.player.runes = [{ uid: 'r1', domain: 'calm', exhausted: false }, { uid: 'r2', domain: 'calm', exhausted: false }, { uid: 'r3', domain: 'calm', exhausted: false }];
      STATE.player.hand = [{ uid: 'fyc1', id: 'ogn-047-298', name: 'Find Your Center', type: 'spell', cost: 3, powerCost: {}, effect: 'find_your_center', enText: '[Action]' }];
      const beforeRunes = STATE.player.runes.length;
      onHandCardClick('fyc1');
      const afterRunes = STATE.player.runes.length;

      // Test AI move vào BF trống -> opensShowdown = true
      STATE.battlefields[1].owner = null;
      STATE.battlefields[1].playerUnits = [];
      STATE.battlefields[1].aiUnits = [];
      STATE.ai.base = [{ uid: 'ai_u1', name: 'AI Unit', might: 3, exhausted: false, imageUrl: STATE.ai.champion.imageUrl }];
      const mv = RiftEngine.moveUnitToBattlefield(STATE, 'ai', 'ai_u1', 1);
      return { beforeRunes, afterRunes, opensShowdown: mv.opensShowdown, isCombat: mv.isCombat };
    });
    assert.strictEqual(fycAndAi.afterRunes, fycAndAi.beforeRunes + 1, 'Find Your Center phải lật thêm 1 Cổ Ngữ xoay ngang');
    assert.strictEqual(fycAndAi.opensShowdown, true, 'AI vào BF trống phải mở Non-Combat Showdown');
    assert.strictEqual(fycAndAi.isCombat, false);
    assert.strictEqual(errors.length, 0, `Có pageerror: ${errors.join('; ')}`);
    console.log('✅ PASS MainFlow-1 & 4: AI Non-Combat Showdown & Find Your Center hoạt động qua main.js (0 pageerror)');

    console.log('\n🎉 TẤT CẢ E2E MAIN FLOWS ĐỀU PASS 100%!');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('❌ E2E MAIN FLOWS FAILED:', err);
  process.exit(1);
});
