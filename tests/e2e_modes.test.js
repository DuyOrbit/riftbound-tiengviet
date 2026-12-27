// E2E Test: Tải trang mới, bấm từng chế độ Đấu AI, Goldfish, PvP chung máy
// Kiểm tra lobby đã ẩn, mỗi bên có 4 lá khởi đầu, KHÔNG có pageerror!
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

async function testMode(browser, port, modeName, clickFlow) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#p1DeckPills .deck-pill', { timeout: 8000 });

  await clickFlow(page);
  await page.waitForSelector('#mulliganModal:not(.hidden)', { timeout: 5000 });

  const lobbyVisible = await page.locator('#lobbyScreen').isVisible();
  assert.strictEqual(lobbyVisible, false, `[${modeName}] Lobby phải ẩn sau khi vào trận!`);

  const counts = await page.evaluate(() => ({
    pHand: STATE.player.hand.length,
    aHand: STATE.ai.hand.length
  }));
  assert.strictEqual(counts.pHand, 4, `[${modeName}] Người chơi phải có đúng 4 lá khởi đầu (thực tế: ${counts.pHand})`);
  assert.strictEqual(counts.aHand, 4, `[${modeName}] Đối thủ phải có đúng 4 lá khởi đầu (thực tế: ${counts.aHand})`);
  assert.strictEqual(errors.length, 0, `[${modeName}] Phát hiện pageerror: ${errors.join('; ')}`);

  await page.close();
  console.log(`✅ PASS E2E Mode [${modeName}]: Lobby ẩn, mỗi bên 4 lá, 0 pageerror!`);
}

(async () => {
  const { server, port } = await startStaticServer();
  const exePath = detectBrowserExecutable();
  const browser = await chromium.launch(exePath ? { executablePath: exePath, headless: true } : { channel: 'chrome', headless: true });

  try {
    await testMode(browser, port, 'Đấu AI', async (page) => {
      await page.click('#cardModeAI');
    });

    await testMode(browser, port, 'Goldfish', async (page) => {
      await page.click('#cardModeGoldfish');
    });

    await testMode(browser, port, 'PvP Chung Máy', async (page) => {
      await page.click('#cardModePvP');
      await page.waitForSelector('#onlineModal:not(.hidden)');
      await page.click('#btnStartLocalPvP');
    });

    console.log('\n🎉 TẤT CẢ 3/3 CHẾ ĐỘ (AI, GOLDFISH, PVP) ĐỀU VÀO TRẬN SẠCH 0 LỖI!');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('❌ E2E MODES FAILED:', err);
  process.exit(1);
});
