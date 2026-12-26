// Riftbound Tiếng Việt — Tutorial 5 Bài Theo Kịch Bản Cố Định (tutorial.js)
// Không ngẫu nhiên, tắt hiệu ứng chiến trường & mulligan, lưu tiến độ bằng localStorage.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RiftTutorial = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {

  const STORAGE_KEY = 'rb_tut_progress_v1';

  const LESSONS = [
    {
      id: 1,
      title: 'Bài 1 — Ra Quân (Triệu Hồi & Xoay Bài)',
      summary: 'Học cách trả Energy (xoay 2 Cổ Ngữ) để triệu hồi Pouty Poro vào Căn Cứ ở trạng thái xoay ngang 90°.',
      steps: [
        {
          prompt: 'Bấm vào lá Pouty Poro (2 Energy) trên tay để triệu hồi vào Căn Cứ.',
          highlight: '.card[data-card-id="ogn-013-298"]',
          expect: { action: 'handCard', cardId: 'ogn-013-298' },
          afterExplain: 'Xong! 2 Cổ Ngữ đã xoay ngang 90° trả Energy, và Pouty Poro vào Căn Cứ cũng xoay ngang 90° (Kiệt Sức — chưa đi được ngay).',
          whyCode: 'PLAY_UNIT'
        },
        {
          prompt: '🧩 Câu đố (không chỉ chỗ bấm): Bạn vừa nhận thêm 2 Cổ Ngữ & 1 Pouty Poro nữa. Hãy tự triệu hồi nó vào Căn Cứ!',
          highlight: null,
          isQuiz: true,
          wrongHint: 'Gợi ý: Bấm vào lá Pouty Poro trên tay khi bạn đang có 2 Cổ Ngữ sẵn sàng!',
          expect: { action: 'handCard', cardId: 'ogn-013-298' },
          afterExplain: 'Chính xác! Bạn đã thành thạo cách trả Energy và triệu hồi đơn vị.',
          whyCode: 'PLAY_UNIT'
        }
      ]
    },
    {
      id: 2,
      title: 'Bài 2 — Chiếm Đất (Conquer & Hold)',
      summary: 'Đưa Pouty Poro chiếm Chiến Trường trống (+1 Conquer), kết thúc lượt, đầu lượt sau nhận +1 Hold.',
      steps: [
        {
          prompt: 'Bấm vào Pouty Poro đang Sẵn Sàng ở Căn Cứ, rồi bấm vào Chiến Trường bên trái.',
          highlight: '#playerBaseMat',
          expect: { action: 'clickBf', bfIndex: 0 },
          afterExplain: 'Tuyệt vời! Poro chiếm Chiến Trường trống → +1 điểm Chinh Phục (Conquer) ngay lập tức!',
          whyCode: 'CONQUER_SCORE'
        },
        {
          prompt: 'Bấm nút KẾT THÚC LƯỢT ở góc phải dưới để xem cơ chế Giữ Vững (Hold).',
          highlight: '#btnEndTurn',
          expect: { action: 'endTurn' },
          afterExplain: 'Đầu lượt mới, Poro vẫn đang giữ Chiến Trường trái → bạn tự động nhận thêm +1 điểm Giữ Vững (Hold)!',
          whyCode: 'HOLD_SCORE'
        },
        {
          prompt: '🧩 Câu đố (không chỉ chỗ bấm): Có 1 Pouty Poro mới Sẵn Sàng ở Căn Cứ. Hãy tự đưa nó chiếm Chiến Trường bên PHẢI!',
          highlight: null,
          isQuiz: true,
          wrongHint: 'Gợi ý: Bấm chọn Pouty Poro ở Căn Cứ rồi bấm vào Chiến Trường bên phải đang trống!',
          expect: { action: 'clickBf', bfIndex: 1 },
          afterExplain: 'Xuất sắc! Bạn đã hiểu rõ cả Conquer (chiếm ngay) lẫn Hold (giữ đầu lượt).',
          whyCode: 'CONQUER_SCORE'
        }
      ]
    },
    {
      id: 3,
      title: 'Bài 3 — Giao Tranh (Assault & Shield)',
      summary: 'Jinx (4 + Assault 2 = 6) tấn công Stalwart Poro (2 + Shield 1 = 3). Poro chết, Jinx sống và Conquer.',
      steps: [
        {
          prompt: 'Chọn Jinx ở Căn Cứ rồi bấm vào Chiến Trường trái (nơi Stalwart Poro của máy đang giữ).',
          highlight: '#playerBaseMat',
          expect: { action: 'clickBf', bfIndex: 0 },
          afterExplain: 'Giao Tranh nổ ra! Jinx tấn công được cộng Assault 2 (4+2=6). Poro phòng thủ được cộng Shield 1 (2+1=3).',
          whyCode: 'SHOWDOWN_TRADE'
        },
        {
          prompt: '🧩 Câu đố (không chỉ chỗ bấm): Kiểm tra kết quả Trade (6 vs 3) rồi tự bấm Giải Quyết Giao Tranh!',
          highlight: null,
          isQuiz: true,
          wrongHint: 'Gợi ý: Bấm nút "Giải Quyết Giao Tranh (Resolve)" trong cửa sổ Showdown!',
          expect: { action: 'sdResolve' },
          afterExplain: 'Chuẩn! Jinx (6) hạ gục Stalwart Poro (3). Jinx nhận 3 sát thương nhưng còn sống (4 > 3) và Chinh Phục +1 điểm!',
          whyCode: 'SHOWDOWN_TRADE'
        }
      ]
    },
    {
      id: 4,
      title: 'Bài 4 — Lật Kèo (Cleave [Action] + Assault 3)',
      summary: 'Máy đang 7 điểm giữ sân. Dùng Legion Rearguard + Cleave (+3 khi công) để đổi mạng 1-1, chặn máy thắng Hold!',
      steps: [
        {
          prompt: 'Chọn Legion Rearguard (2 Might) ở Căn Cứ rồi tấn công Stalwart Poro (2 + Shield 1 = 3) ở Chiến Trường trái.',
          highlight: '#playerBaseMat',
          expect: { action: 'clickBf', bfIndex: 0 },
          afterExplain: '2 Might không đủ hạ Poro (3 Might)! Nhưng trong Showdown bạn được dùng phép [Action] Cleave.',
          whyCode: 'SHOWDOWN_TRADE'
        },
        {
          prompt: '🧩 Câu đố (không chỉ chỗ bấm): Hãy tự dùng Cleave (+3 khi tấn công → thành 5) rồi bấm Giải Quyết để Trade 1-1 chặn máy thắng!',
          highlight: null,
          isQuiz: true,
          wrongHint: 'Gợi ý: Bấm nút Cleave trong cửa sổ Showdown trước, sau đó bấm Giải Quyết Giao Tranh!',
          expect: { action: 'sdResolveWithCleave' },
          afterExplain: 'Lật kèo ngoạn mục! Cả hai cùng chết (5 vs 3), máy mất quyền kiểm soát Chiến Trường và không còn điểm Hold để thắng ở lượt sau!',
          whyCode: 'SHOWDOWN_TRADE'
        }
      ]
    },
    {
      id: 5,
      title: 'Bài 5 — Chốt Hạ (Hold 7 + Jinx Accelerate + Điểm 8)',
      summary: 'Đầu lượt Hold lên 7 điểm → Gọi Jinx có Accelerate (4E + 2 Fury, bỏ 2 lá) → Đánh Chiến Trường phải lấy điểm 8 thắng trận!',
      steps: [
        {
          prompt: 'Bạn vừa Hold Chiến Trường trái lên 7 điểm! Giờ hãy bấm Tướng Chủ Lực Jinx (góc trái) và chọn Trả thêm Accelerate (4E + 2 Fury).',
          highlight: '#playerChampSlot',
          expect: { action: 'playChampAccel' },
          afterExplain: 'Jinx vào sân Sẵn Sàng ngay (và bỏ 2 lá trên tay theo đúng hiệu ứng gốc của Jinx)!',
          whyCode: 'ACCELERATE_PAID'
        },
        {
          prompt: '🧩 Câu đố cuối cùng (không chỉ chỗ bấm): Đưa Jinx đánh Stalwart Poro ở Chiến Trường PHẢI và Giải Quyết để lấy điểm thứ 8 chiến thắng!',
          highlight: null,
          isQuiz: true,
          wrongHint: 'Gợi ý: Chọn Jinx ở Căn Cứ → bấm Chiến Trường PHẢI → bấm Giải Quyết Giao Tranh!',
          expect: { action: 'sdResolveWin8' },
          afterExplain: '🏆 CHIẾN THẮNG! Vì bạn đã ghi điểm Hold ở Chiến Trường trái trong lượt này, nên Conquer Chiến Trường phải hợp lệ lấy điểm thứ 8!',
          whyCode: 'FINAL_POINT_DRAW'
        }
      ]
    }
  ];

  function loadProgress() {
    try {
      if (typeof localStorage === 'undefined') return {};
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) { return {}; }
  }

  function markCompleted(lessonId) {
    try {
      const p = loadProgress();
      p[lessonId] = true;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
      }
      return p;
    } catch (e) { return {}; }
  }

  return {
    LESSONS,
    loadProgress,
    markCompleted
  };
}));
