// E2E Test trình duyệt thật (Playwright + Chrome) cho cả 5 Bài Tutorial & HUD 1366px
// Chạy bằng: node tests/e2e_tutorial.test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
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
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function detectBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    // Windows
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
    // macOS
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    // Linux
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  return candidates.find(p => fs.existsSync(p)) || undefined;
}

(async () => {
  const { server, port } = await startStaticServer();
  const exePath = detectBrowserExecutable();
  const browser = await chromium.launch(exePath ? { executablePath: exePath, headless: true } : { channel: 'chrome', headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    // Chờ dữ liệu JSON nạp xong (p1DeckPills có nút)
    await page.waitForSelector('#p1DeckPills .deck-pill', { timeout: 8000 });

    // Mở Tutorial Picker & chọn Bài 1
    await page.click('#cardModeTutorial');
    await page.waitForSelector('#tutPickerModal:not(.hidden)');
    await page.locator('#tutLessonList .tut-lesson-item').nth(0).click();
    await page.waitForSelector('#tutorialBanner:not(.hidden)');

    // Kiểm tra HUD bar ở 1366px không bị xuống dòng (height <= 48px)
    const hudBox = await page.locator('.hud-bar').boundingBox();
    assert.ok(hudBox.height <= 48, `HUD bar bị xuống dòng ở 1366px (height=${hudBox.height})`);
    console.log('✅ PASS E2E-0: HUD bar ở 1366px nằm gọn 1 dòng (height=' + hudBox.height + 'px)');

    // Đợi card-enter (260ms) xong rồi đo kích thước thật của lá Rune (~56x78px) và kiểm tra không che tay bài ở 1366x768!
    await page.waitForTimeout(320);
    const runeBox = await page.locator('#playerRunes .rune-chip').first().boundingBox();
    const runeStripBox = await page.locator('#playerRuneStrip').boundingBox();
    const handBox = await page.locator('.hand-dock').boundingBox();
    assert.ok(runeBox.width >= 52 && runeBox.height >= 74, `Rune quá nhỏ: ${runeBox.width}x${runeBox.height}`);
    assert.ok(runeStripBox.y + runeStripBox.height <= handBox.y + 4, `Hàng Rune (${runeStripBox.y + runeStripBox.height}) bị đè lên tay bài (${handBox.y})!`);
    console.log(`✅ PASS E2E-0B: Rune kích thước ${Math.round(runeBox.width)}x${Math.round(runeBox.height)}px, không che tay bài ở 1366x768`);

    // Kiểm tra Spotlight tối màn hình ở bước hướng dẫn
    const dimVisible = await page.locator('#tutDimBackdrop').isVisible();
    assert.strictEqual(dimVisible, true, 'Spotlight dim phải hiện ở bước hướng dẫn');

    // --- BÀI 1: Ra quân ---
    await page.locator('#playerHand .card[data-card-id="ogn-013-298"]').first().click();
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext');
    // Câu đố Bài 1 (không tối màn hình)
    assert.strictEqual(await page.locator('#tutDimBackdrop').isVisible(), false, 'Câu đố không được tối màn hình');
    await page.locator('#playerHand .card[data-card-id="ogn-013-298"]').first().click();
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext'); // Sang Bài 2
    console.log('✅ PASS E2E Bài 1 — Ra quân');

    // --- BÀI 2: Chiếm đất ---
    await page.locator('#playerBaseUnits .card').first().click();
    await page.locator('#battlefieldsRow .battlefield-card').nth(0).click({ position: { x: 15, y: 15 } });
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext');
    await page.click('#btnEndTurn');
    await page.waitForSelector('#btnTutNext:not(.hidden)', { timeout: 6000 });
    await page.click('#btnTutNext');
    // Câu đố Bài 2: đưa Poro mới ra Chiến trường PHẢI
    await page.locator('#playerBaseUnits .card').first().click();
    await page.locator('#battlefieldsRow .battlefield-card').nth(1).click({ position: { x: 15, y: 15 } });
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext'); // Sang Bài 3
    console.log('✅ PASS E2E Bài 2 — Chiếm đất');

    // --- BÀI 3: Giao tranh ---
    await page.locator('#playerBaseUnits .card').first().click();
    await page.locator('#battlefieldsRow .battlefield-card').nth(0).click({ position: { x: 15, y: 15 } });
    await page.waitForSelector('#showdownModal:not(.hidden)');
    await page.waitForSelector('#btnTutNext:not(.hidden)');

    // Bấm sai: thử bấm Resolve TRƯỚC khi bấm Bước Tiếp Theo -> phải bị chặn!
    await page.click('#btnResolveShowdown');
    assert.strictEqual(await page.locator('#showdownModal').isVisible(), true, 'Showdown không được đóng khi chưa bấm Bước Tiếp Theo!');

    // Bấm Bước Tiếp Theo (phải nằm TRÊN Showdown modal, bấm được!)
    await page.click('#btnTutNext');
    // Câu đố Bài 3: bấm Resolve
    await page.click('#btnResolveShowdown');
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext'); // Sang Bài 4
    console.log('✅ PASS E2E Bài 3 — Giao tranh (Next nằm trên Showdown & chặn Resolve sớm)');

    // --- BÀI 4: Lật kèo ---
    await page.locator('#playerBaseUnits .card').first().click();
    await page.locator('#battlefieldsRow .battlefield-card').nth(0).click({ position: { x: 15, y: 15 } });
    await page.waitForSelector('#showdownModal:not(.hidden)');
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext');

    // Bấm sai trong câu đố Bài 4: bấm Resolve khi CHƯA dùng Cleave -> phải bị chặn & hiện gợi ý!
    await page.click('#btnResolveShowdown');
    assert.strictEqual(await page.locator('#showdownModal').isVisible(), true, 'Bài 4 phải chặn Resolve khi chưa dùng Cleave!');
    const hintText = await page.locator('#tutDesc').textContent();
    assert.ok(hintText.includes('Cleave'), 'Phải hiện gợi ý nhắc dùng Cleave');

    // Dùng Cleave rồi Resolve -> xong Bài 4!
    await page.locator('#sdReactions button').first().click();
    await page.click('#btnResolveShowdown');
    await page.waitForSelector('#btnTutNext:not(.hidden)');
    await page.click('#btnTutNext'); // Sang Bài 5
    console.log('✅ PASS E2E Bài 4 — Lật kèo (chặn Resolve chưa dùng Cleave & gợi ý)');

    // --- BÀI 5: Chốt hạ ---
    await page.locator('#playerChampSlot .card').click();
    await page.waitForSelector('#accelModal:not(.hidden)');
    assert.strictEqual(await page.locator('#btnAccelNo').isVisible(), false, 'Bài 5 phải ẨN nút Không trả Accelerate!');
    await page.click('#btnAccelYes');
    // Bỏ qua cắt cảnh Champion nếu đang hiện
    await page.locator('#champCutscene').click().catch(() => {});
    await page.waitForSelector('#btnTutNext:not(.hidden)', { timeout: 5000 });
    await page.click('#btnTutNext');

    // Câu đố cuối Bài 5: Đưa Jinx đánh Chiến trường PHẢI & Resolve -> 8 điểm thắng!
    await page.locator('#playerBaseUnits .card').first().click();
    await page.locator('#battlefieldsRow .battlefield-card').nth(1).click({ position: { x: 15, y: 15 } });
    await page.waitForSelector('#showdownModal:not(.hidden)');
    await page.click('#btnResolveShowdown');
    await page.waitForSelector('#gameOverModal:not(.hidden)');
    const winTitle = await page.locator('#gameOverTitle').textContent();
    assert.ok(winTitle.includes('CHIẾN THẮNG'), 'Bài 5 phải đạt 8 điểm và hiện Chiến Thắng!');
    console.log('✅ PASS E2E Bài 5 — Chốt hạ (ẩn nút không Accelerate & thắng 8 điểm!)');

    console.log('\n🎉 PLAYWRIGHT E2E: TẤT CẢ 5/5 BÀI TUTORIAL + BẤM SAI + HUD 1366px ĐỀU PASS 100%!');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('❌ E2E FAILED:', err);
  process.exit(1);
});
