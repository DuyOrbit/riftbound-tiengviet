# Riftbound Tiếng Việt — Web Tập Chơi TCG

Ứng dụng web chơi **Riftbound: League of Legends TCG** bằng Tiếng Việt (HTML/CSS/JS thuần, chạy trực tiếp trên WAMP không cần bước build).

## Cách chạy
- Bật WAMP và mở trình duyệt tại: `http://localhost/riftbound/`
- Chạy test tự động bằng Node.js (toàn bộ test import trực tiếp từ `js/` và `data/`):
  ```bash
  node tests/e2e_tutorial.test.js   # Test trình duyệt thật (Playwright, tự tìm Chrome/Edge/Brave) qua 5 bài Tutorial
  node tests/stage1.test.js         # Test sửa lỗi di chuyển, kiểm soát chiến trường, Showdown 2 người
  node tests/stage2.test.js         # Test luật cốt lõi (Channel 3 rune, Energy/Power, Final Point, Burn Out)
  node tests/stage2b.test.js        # Test Accelerate tự chọn & rules.vi.json
  node tests/stage2c.test.js        # Test hệ thống phát sáng & timing [Action]/[Reaction]/[Hidden]
  node tests/part1.test.js          # Test Cleave ([Action] + [Assault 3] chỉ khi tấn công)
  node tests/part2_tutorial.test.js # Test 5 bài Tutorial theo kịch bản cố định
  ```

## Cấu trúc thư mục (Giải thích cho người mới)

```text
riftbound/
├── index.html                 # Trang web chính (khung bàn đấu, sảnh chơi, các hộp thoại)
├── rules.vi.json              # Dữ liệu giải thích luật Tiếng Việt cho nút "Vì sao?"
├── css/
│   └── main.css               # Toàn bộ giao diện, màu sắc, hiệu ứng chuyển động & xoay 90°
├── data/
│   ├── cards.json             # Dữ liệu gốc 1.408 lá bài Riftbound TCG (mỗi lá định nghĩa 1 lần)
│   ├── cards.vi.json          # Bản dịch Tiếng Việt theo từng id lá bài
│   └── decks.json             # Danh sách 7 bộ bài mẫu (chỉ lưu id lá bài & số lượng copies)
├── js/
│   ├── core/
│   │   ├── engine.js          # Bộ máy xử lý luật thuần (không đụng giao diện, chạy được test Node)
│   │   └── cards-loader.js    # Hàm nạp dữ liệu từ data/cards.json + decks.json + cards.vi.json
│   ├── ui/
│   │   └── vfx.js             # Âm thanh Web Audio, popup bay nổi, mũi tên AI, cắt cảnh Tướng
│   ├── modes/
│   │   ├── tutorial.js        # Kịch bản 5 bài Tutorial cố định + lưu tiến độ localStorage
│   │   └── online.js          # Chế độ Đấu 1v1 Online qua mã phòng (PeerJS / WebRTC)
│   ├── deck/
│   │   └── deckbuilder.js     # Trình xây dựng bộ bài từ 1.408 lá bài thật
│   └── main.js                # Điều phối giao diện bàn đấu, FLIP, kéo-thả & sự kiện bấm nút
└── tests/                     # Các file test tự động (Unit test + Playwright E2E)
```
