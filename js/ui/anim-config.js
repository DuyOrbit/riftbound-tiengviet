// js/ui/anim-config.js
// Gom toàn bộ thời lượng (ms) và easing vào 1 file cấu hình duy nhất để dễ chỉnh.
// Hỗ trợ chỉnh tốc độ 1x / 2x và tắt hiệu ứng (reduceMotion).

window.ANIM_CONFIG = {
  speed: 1, // 1 = 1x (mặc định), 2 = 2x (nhanh gấp đôi)
  combat: {
    windupMs: 100,    // Nhịp 1: Lấy đà
    lungeMs: 200,     // Nhịp 2: Lao tới va chạm
    hitStopMs: 80,    // Nhịp 3: Khựng lại ngay lúc trúng đòn
    recoverMs: 180,   // Rung & trở về vị trí
    dmgPopMs: 650,    // Số sát thương nảy to rồi bay lên
    shatterMs: 520,   // Quân chết vỡ mảnh bay vào Mộ
    easingWindup: 'cubic-bezier(0.4, 0, 1, 1)',
    easingLunge: 'cubic-bezier(0.15, 0.85, 0.25, 1)',
    easingRecover: 'cubic-bezier(0.22, 1, 0.36, 1)'
  },
  champion: {
    cutsceneMs: 1000,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
  },
  score: {
    beamMs: 480,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
  },
  ms(baseMs) {
    if (window.STATE && window.STATE.reduceMotion) return 1;
    return Math.max(16, Math.round(baseMs / (this.speed || 1)));
  }
};
