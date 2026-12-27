// E2E Layout Test ở 1366x650, 1366x768, 1920x950 với 5 quân mỗi bên + lá xoay ngang 90°
// Kiểm tra không khu nào chồng đè lên nhau và chụp ảnh màn hình.
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = process.env.SCREENSHOT_DIR || path.join(ROOT, 'tests', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function startStaticServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function detectBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  return candidates.find(p => fs.existsSync(p)) || undefined;
}

const VIEWPORTS = [
  { width: 1366, height: 650 },
  { width: 1366, height: 768 },
  { width: 1920, height: 950 }
];

(async () => {
  const { server, port } = await startStaticServer();
  const exePath = detectBrowserExecutable();
  const browser = await chromium.launch(exePath ? { executablePath: exePath, headless: true } : { channel: 'chrome', headless: true });

  try {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({ viewport: vp });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#p1DeckPills .deck-pill', { timeout: 8000 });

      // 1. Ở sảnh: ẩn thanh trong trận (.hud-bar) & chữ "5 Bài"
      assert.strictEqual(await page.locator('.hud-bar').isVisible(), false, `[${vp.width}x${vp.height}] Ở sảnh phải ẩn .hud-bar`);
      const tutCardText = await page.locator('#cardModeTutorial h3').textContent();
      assert.ok(tutCardText.includes('5 Bài'), 'Phải ghi "5 Bài" thay vì 7 Bước');

      // 2. Vào trận AI & đóng Mulligan
      await page.click('#cardModeAI');
      await page.waitForSelector('#mulliganModal:not(.hidden)');
      await page.click('#btnConfirmMulligan');
      await page.waitForSelector('.hud-bar:visible');

      // 3. Đặt 5 quân mỗi bên (có lá xoay ngang 90°) + 6 rune (3 xoay ngang) + 5 lá trên tay
      await page.evaluate(() => {
        const pCard = STATE.player.deckDef.cards[0];
        const aCard = STATE.ai.deckDef.cards[0];
        STATE.player.base = [
          { ...pCard, uid: 'pb1', exhausted: false, damage: 0 },
          { ...pCard, uid: 'pb2', exhausted: true, damage: 1 },
          { ...pCard, uid: 'pb3', exhausted: false, damage: 0 }
        ];
        STATE.battlefields[0].playerUnits = [
          { ...pCard, uid: 'pbf1', exhausted: true, damage: 0 }
        ];
        STATE.battlefields[1].playerUnits = [
          { ...pCard, uid: 'pbf2', exhausted: false, damage: 0 }
        ];
        STATE.ai.base = [
          { ...aCard, uid: 'ab1', exhausted: false, damage: 0 },
          { ...aCard, uid: 'ab2', exhausted: true, damage: 0 },
          { ...aCard, uid: 'ab3', exhausted: false, damage: 0 }
        ];
        STATE.battlefields[0].aiUnits = [
          { ...aCard, uid: 'abf1', exhausted: false, damage: 0 }
        ];
        STATE.battlefields[1].aiUnits = [
          { ...aCard, uid: 'abf2', exhausted: true, damage: 0 }
        ];
        STATE.player.runes = [
          { uid: 'pr1', domain: 'fury', exhausted: false },
          { uid: 'pr2', domain: 'chaos', exhausted: false },
          { uid: 'pr3', domain: 'fury', exhausted: true },
          { uid: 'pr4', domain: 'chaos', exhausted: true },
          { uid: 'pr5', domain: 'fury', exhausted: true },
          { uid: 'pr6', domain: 'chaos', exhausted: false }
        ];
        STATE.ai.runes = [
          { uid: 'ar1', domain: 'calm', exhausted: false },
          { uid: 'ar2', domain: 'body', exhausted: true },
          { uid: 'ar3', domain: 'calm', exhausted: true },
          { uid: 'ar4', domain: 'body', exhausted: false }
        ];
        STATE.player.points = 5;
        STATE.ai.points = 4;
        render();
      });

      await page.waitForTimeout(350);

      // 4. Kiểm tra không khu nào chồng đè lên nhau!
      const hud = await page.locator('.hud-bar').boundingBox();
      const opp = await page.locator('.opp-half').boundingBox();
      const bfs = await page.locator('.battlefields-strip').boundingBox();
      const pl = await page.locator('.player-half').boundingBox();
      const base = await page.locator('#playerBaseMat').boundingBox();
      const rune = await page.locator('#playerRuneStrip').boundingBox();
      const hand = await page.locator('.hand-dock').boundingBox();
      const endBtn = await page.locator('#btnEndTurn').boundingBox();

      assert.ok(hud.height <= 48, `[${vp.width}x${vp.height}] HUD xuống dòng (${hud.height}px)`);
      assert.ok(opp.y + opp.height <= bfs.y + 2, `[${vp.width}x${vp.height}] Opp đè Battlefields`);
      assert.ok(bfs.y + bfs.height <= pl.y + 2, `[${vp.width}x${vp.height}] Battlefields đè Player`);
      assert.ok(base.y + base.height <= rune.y + 2, `[${vp.width}x${vp.height}] Base đè Rune`);
      assert.ok(pl.y + pl.height <= hand.y + 2, `[${vp.width}x${vp.height}] Player/Rune đè Hand`);
      assert.ok(endBtn.y + endBtn.height <= hand.y + 2, `[${vp.width}x${vp.height}] Nút Kết Thúc Lượt đè Hand`);
      assert.ok(hand.y + hand.height <= vp.height + 2, `[${vp.width}x${vp.height}] Hand tràn đáy màn hình`);

      // Kiểm tra lá trên bàn cao tối thiểu 90px (lá đứng thẳng) và mọi lá trên tay nằm trọn trong màn hình!
      const uprightBoardCard = await page.locator('#playerBaseUnits .card:not(.exhausted)').first().boundingBox();
      assert.ok(uprightBoardCard.height >= 89.5, `[${vp.width}x${vp.height}] Lá trên bàn quá nhỏ (${uprightBoardCard.height}px < 90px)`);
      const handCardCount = await page.locator('#playerHand .card').count();
      for (let i = 0; i < handCardCount; i++) {
        const hc = await page.locator('#playerHand .card').nth(i).boundingBox();
        assert.ok(hc.y + hc.height <= vp.height + 2, `[${vp.width}x${vp.height}] Lá trên tay #${i} bị cắt ở đáy (${hc.y + hc.height} > ${vp.height})`);
      }

      const shotPath = path.join(OUT_DIR, `layout_${vp.width}x${vp.height}.png`);
      await page.screenshot({ path: shotPath });
      console.log(`✅ PASS Layout ${vp.width}x${vp.height}: Lá bàn=${Math.round(uprightBoardCard.height)}px, không khu nào chồng đè! Đã chụp: ${shotPath}`);
      await page.close();
    }

    // 5. Test riêng 1366x650 TRONG TUTORIAL: bảng Tutorial chiếm hàng riêng, không đè bàn, mọi lá trọn màn hình!
    {
      const page = await browser.newPage({ viewport: { width: 1366, height: 650 } });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#p1DeckPills .deck-pill', { timeout: 8000 });
      await page.click('#cardModeTutorial');
      await page.waitForSelector('#tutPickerModal:not(.hidden)');
      await page.locator('#tutLessonList .tut-lesson-item').nth(0).click();
      await page.waitForSelector('#tutorialBanner:not(.hidden)');
      await page.waitForTimeout(320);

      const tutBar = await page.locator('#tutorialBanner').boundingBox();
      const opp = await page.locator('.opp-half').boundingBox();
      const handCard = await page.locator('#playerHand .card').first().boundingBox();

      assert.ok(tutBar.y + tutBar.height <= opp.y + 2, `Bảng Tutorial (${tutBar.y + tutBar.height}) đè lên khu Đối thủ (${opp.y})!`);
      assert.ok(handCard.y + handCard.height <= 650 + 2, `Trong Tutorial 1366x650 lá tay bài bị cắt ở đáy (${handCard.y + handCard.height} > 650)!`);

      const tutShot = path.join(OUT_DIR, 'layout_tutorial_1366x650.png');
      await page.screenshot({ path: tutShot });
      console.log(`✅ PASS Layout Tutorial 1366x650: Bảng Tutorial không đè bàn, lá tay bài trọn màn hình! Đã chụp: ${tutShot}`);
      await page.close();
    }

    console.log('\n🎉 TẤT CẢ 4/4 BÀI TEST LAYOUT (BAO GỒM TUTORIAL 1366x650) ĐỀU PASS 100%!');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('❌ LAYOUT TEST FAILED:', err);
  process.exit(1);
});
