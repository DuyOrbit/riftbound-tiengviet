// Dữ liệu chính thức Riftbound TCG Origins (OGN) + powerCost + accelerateCost + Bản dịch Tiếng Việt
const DOMAINS = {
  "fury": {
    "name": "Cuồng Nộ (Fury)",
    "icon": "🔥",
    "cls": "domain-fury",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/12bcd0cde5d9ff4640e82945001e9fef863530f1-744x1039.png?accountingTag=RB"
  },
  "chaos": {
    "name": "Hỗn Loạn (Chaos)",
    "icon": "⚡",
    "cls": "domain-chaos",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/daf23b0deaa5e1a5a5d310b59e9ad25d1bd70363-744x1039.png?accountingTag=RB"
  },
  "mind": {
    "name": "Trí Tuệ (Mind)",
    "icon": "🧠",
    "cls": "domain-mind",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/f99aa4874baaebd2e81798c8a3aa01c5900f6d30-744x1039.png?accountingTag=RB"
  },
  "order": {
    "name": "Trật Tự (Order)",
    "icon": "⚖️",
    "cls": "domain-order",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/35ec6fdd2124324bb7052cba31c8c44f2e98f3ae-744x1039.png?accountingTag=RB"
  },
  "calm": {
    "name": "Tĩnh Lặng (Calm)",
    "icon": "🍃",
    "cls": "domain-calm",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/0a0e8c3d16c2595e2f8efcc2b1466226539b506c-744x1039.png?accountingTag=RB"
  },
  "body": {
    "name": "Thể Chất (Body)",
    "icon": "🛡️",
    "cls": "domain-body",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3b3c3c07626d6180457c849047e0228dc0d19539-744x1039.png?accountingTag=RB"
  }
};

const BATTLEFIELDS_POOL = [
  {
    "id": "ogn-275-298",
    "enName": "Altar to Unity",
    "name": "Bàn Thờ Đoàn Kết",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/2392529560dc9af72596c6fc65b4c0356bbc44d1-1038x744.png?accountingTag=RB",
    "enText": "When you hold here, play a 1 :rb_might: Recruit unit token in your base.",
    "effectText": "Khi Giữ Vững (Hold) đầu lượt: Triệu hồi 1 Tân Binh (1 Sức Mạnh) vào Căn Cứ.",
    "onHold": "recruit1"
  },
  {
    "id": "ogn-279-298",
    "enName": "Fortified Position",
    "name": "Vị Trí Cố Thủ",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/45363bbd907f4f3717868cb04b3cfed814b3bb32-1038x744.png?accountingTag=RB",
    "enText": "When you defend here, choose a unit. It gains [Shield 2] this combat. (+2 :rb_might: while it's a defender.)",
    "effectText": "Khi phòng thủ tại đây: Đơn vị phòng thủ được +2 Sức Mạnh trong Giao Tranh.",
    "passive": "defender_plus2"
  },
  {
    "id": "ogn-280-298",
    "enName": "Grove of the God-Willow",
    "name": "Rừng Liễu Thần",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/1574863000ab23d69cbd388a32b1a09f29f78d5f-1038x744.png?accountingTag=RB",
    "enText": "When you hold here, draw 1.",
    "effectText": "Khi Giữ Vững (Hold) đầu lượt: Rút 1 lá bài.",
    "onHold": "draw1"
  },
  {
    "id": "ogn-277-298",
    "enName": "Back-Alley Bar",
    "name": "Quán Rượu Hẻm Sau",
    "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3e9f659a32e390b45bc87a01bdd6af4a8a3565f7-1038x744.png?accountingTag=RB",
    "enText": "When a unit moves from here, give it +1 :rb_might: this turn.",
    "effectText": "Khi Chinh Phục (Conquer) lần đầu trong lượt: Rút 1 lá bài.",
    "onConquer": "draw1"
  }
];

const STARTER_DECKS = [
  {
    "id": "jinx",
    "name": "Jinx — Loose Cannon (Fury / Chaos)",
    "emoji": "💥",
    "domains": [
      "fury",
      "chaos"
    ],
    "description": "Bộ bài tấn công nhanh (Aggro) chính thức hệ Cuồng Nộ / Hỗn Loạn. Sở hữu các đơn vị Tăng Tốc (Accelerate), Đột Kích (Assault) và phép gây sát thương trực tiếp.",
    "legend": {
      "id": "ogn-251-298",
      "enName": "Loose Cannon",
      "name": "Loose Cannon (Jinx)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/f57c14381b126e9f5a7b5bc4913151cb24c14fc3-744x1039.png?accountingTag=RB",
      "enText": "At start of your Beginning Phase, draw 1 if you have one or fewer cards in your hand.",
      "desc": "Huyền Thoại (Legend): Đầu giai đoạn Khởi Đầu, nếu bạn còn 1 lá hoặc ít hơn trên tay, rút 1 lá.",
      "nameVi": "Loose Cannon (Jinx)",
      "descVi": "Huyền Thoại (Legend): Đầu giai đoạn Khởi Đầu, nếu bạn còn 1 lá hoặc ít hơn trên tay, rút 1 lá.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-030-298",
      "enName": "Jinx",
      "name": "Jinx — Khẩu Pháo Nổi Loạn",
      "type": "unit",
      "cost": 3,
      "might": 4,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/d6cac988aa7798945e550eba6841d3993868c4a4-744x1039.png?accountingTag=RB",
      "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)\n[Assault 2] (+2 :rb_might: while I'm an attacker.)\nWhen you play me, discard 2.",
      "desc": "Tướng Chủ Lực • Tăng Tốc (Vào sân Sẵn Sàng ngay) • Đột Kích +2 Sức Mạnh khi tấn công.",
      "nameVi": "Jinx — Khẩu Pháo Nổi Loạn",
      "isChampion": true,
      "haste": false,
      "descVi": "Tướng Chủ Lực • Tăng Tốc (Vào sân Sẵn Sàng ngay) • Đột Kích +2 Sức Mạnh khi tấn công.",
      "powerCost": {
        "fury": 1
      },
      "accelerateCost": {
        "energy": 1,
        "power": {
          "fury": 1
        }
      }
    },
    "cards": [
      {
        "id": "ogn-010-298",
        "enName": "Legion Rearguard",
        "name": "Legion Rearguard (Hậu Vệ Quân Đoàn)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/aedece01c7792c689050460db1670e6b9b15b61f-744x1039.png?accountingTag=RB",
        "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)",
        "desc": "Tăng Tốc (Accelerate): Có thể di chuyển ngay khi vừa triệu hồi.",
        "nameVi": "Legion Rearguard (Hậu Vệ Quân Đoàn)",
        "haste": false,
        "descVi": "Tăng Tốc (Accelerate): Có thể di chuyển ngay khi vừa triệu hồi.",
        "copies": 4,
        "powerCost": {},
        "accelerateCost": {
          "energy": 1,
          "power": {
            "fury": 1
          }
        }
      },
      {
        "id": "ogn-013-298",
        "enName": "Pouty Poro",
        "name": "Pouty Poro (Poro Hờn Dỗi)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/d541bf3bcb5aa3ad0d48d87f5753569b72ac426f-744x1039.png?accountingTag=RB",
        "enText": "[Deflect] (Opponents must pay :rb_rune_rainbow: to choose me with a spell or ability.)",
        "desc": "Đơn vị 2 Năng Lượng bền bỉ, có khả năng Phản Chiếu (Deflect).",
        "nameVi": "Pouty Poro (Poro Hờn Dỗi)",
        "descVi": "Đơn vị 2 Năng Lượng bền bỉ, có khả năng Phản Chiếu (Deflect).",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-003-298",
        "enName": "Chemtech Enforcer",
        "name": "Chemtech Enforcer (Cảnh Vệ Chemtech)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/19dcf211457d9c9c6e9ea0cd32af76c2c92a3160-744x1039.png?accountingTag=RB",
        "enText": "[Assault 2] (+2 :rb_might: while I'm an attacker.)\nWhen you play me, discard 1.",
        "desc": "Đột Kích 2 (Assault 2): +2 Sức Mạnh khi tấn công.",
        "nameVi": "Chemtech Enforcer (Cảnh Vệ Chemtech)",
        "descVi": "Đột Kích 2 (Assault 2): +2 Sức Mạnh khi tấn công.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-004-298",
        "enName": "Cleave",
        "name": "Cleave (Chém Ngang)",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/95d476a1e88ff547fb846149619177bc7e3cea9f-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nGive a unit [Assault 3] this turn. (+3 :rb_might: while it's an attacker.)",
        "desc": "Hành Động / Phản Ứng: +3 Sức Mạnh cho phe bạn trong Giao Tranh.",
        "nameVi": "Cleave (Chém Ngang)",
        "reaction": true,
        "effect": "combat_buff_3",
        "descVi": "Hành Động / Phản Ứng: +3 Sức Mạnh cho phe bạn trong Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-009-298",
        "enName": "Hextech Ray",
        "name": "Hextech Ray (Tia Hextech)",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/1e7d12693822c38377ddc8f15db23e2f9b6d560a-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nDeal 3 to a unit at a battlefield.",
        "desc": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch trên sân.",
        "nameVi": "Hextech Ray (Tia Hextech)",
        "effect": "dmg_3",
        "descVi": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch trên sân.",
        "copies": 4,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-016-298",
        "enName": "Dangerous Duo",
        "name": "Dangerous Duo (Cặp Đôi Nguy Hiểm)",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3c02ea9e438d407c739276b788e015ac93843651-744x1039.png?accountingTag=RB",
        "enText": "[Legion] — When you play me, give a unit +2 :rb_might: this turn. (Get the effect if you've played another card this turn.)",
        "desc": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh linh hoạt.",
        "nameVi": "Dangerous Duo (Cặp Đôi Nguy Hiểm)",
        "descVi": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh linh hoạt.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-015-298",
        "enName": "Captain Farron",
        "name": "Captain Farron (Thuyền Trưởng Farron)",
        "type": "unit",
        "cost": 4,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/4c65e2cae6748590f589ad8b26bc5a20c0d770c2-744x1039.png?accountingTag=RB",
        "enText": "Other friendly units here have [Assault]. (+1 :rb_might: while they're attackers.)",
        "desc": "Đơn vị chủ lực 5 Sức Mạnh, cường hóa đồng minh tấn công.",
        "nameVi": "Captain Farron (Thuyền Trưởng Farron)",
        "descVi": "Đơn vị chủ lực 5 Sức Mạnh, cường hóa đồng minh tấn công.",
        "copies": 3,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-024-298",
        "enName": "Void Seeker",
        "name": "Void Seeker (Tia Hư Không)",
        "type": "spell",
        "cost": 3,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/5b64b63c6be58ff3c33c7fb3c2dcb168d64e287e-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nDeal 4 to a unit at a battlefield. Draw 1.",
        "desc": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch.",
        "nameVi": "Void Seeker (Tia Hư Không)",
        "effect": "dmg_3",
        "descVi": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch.",
        "copies": 2,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-001-298",
        "enName": "Blazing Scorcher",
        "name": "Blazing Scorcher (Rồng Lửa)",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/15ed971e4029a92b362a81ccadf309fb81e40b81-744x1039.png?accountingTag=RB",
        "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)",
        "desc": "Tăng Tốc (Accelerate): Đơn vị 5 Sức Mạnh có thể tấn công ngay!",
        "nameVi": "Blazing Scorcher (Rồng Lửa)",
        "haste": false,
        "descVi": "Tăng Tốc (Accelerate): Đơn vị 5 Sức Mạnh có thể tấn công ngay!",
        "copies": 2,
        "powerCost": {},
        "accelerateCost": {
          "energy": 1,
          "power": {
            "fury": 1
          }
        }
      }
    ]
  },
  {
    "id": "viktor",
    "name": "Viktor — Herald of the Arcane (Mind / Order)",
    "emoji": "⚙️",
    "domains": [
      "mind",
      "order"
    ],
    "description": "Bộ bài kiểm soát (Control) chính thức hệ Trí Tuệ / Trật Tự. Rút bài mạnh, dùng phép Phản Ứng (Reaction) và các cỗ máy Hextech áp đảo cuối trận.",
    "legend": {
      "id": "ogn-265-298",
      "enName": "Herald of the Arcane",
      "name": "Herald of the Arcane (Viktor)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/913236dabf1e4f71650bbba46870fff8163e2eff-744x1039.png?accountingTag=RB",
      "enText": ":rb_energy_1:, :rb_exhaust:: Play a 1 :rb_might: Recruit unit token.",
      "desc": "Huyền Thoại (Legend) — Hệ Trí Tuệ / Trật Tự. Chuyên kiểm soát bàn đấu và triệu hồi quân.",
      "nameVi": "Herald of the Arcane (Viktor)",
      "descVi": "Huyền Thoại (Legend) — Hệ Trí Tuệ / Trật Tự. Chuyên kiểm soát bàn đấu và triệu hồi quân.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-246-298",
      "enName": "Viktor",
      "name": "Viktor — Tiến Hóa Huy Hoàng",
      "type": "unit",
      "cost": 4,
      "might": 4,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/ab390d6d074c3f07abba000cc166faa1796ec464-744x1039.png?accountingTag=RB",
      "enText": "When another non-Recruit unit you control dies, play a 1 :rb_might: Recruit unit token into your base.",
      "desc": "Tướng Chủ Lực: 4 Sức Mạnh. Khi triệu hồi, rút ngay 1 lá bài.",
      "nameVi": "Viktor — Tiến Hóa Huy Hoàng",
      "isChampion": true,
      "onPlay": "draw1",
      "descVi": "Tướng Chủ Lực: 4 Sức Mạnh. Khi triệu hồi, rút ngay 1 lá bài.",
      "powerCost": {
        "order": 1
      }
    },
    "cards": [
      {
        "id": "ogn-096-298",
        "enName": "Watchful Sentry",
        "name": "Watchful Sentry (Lính Gác Cảnh Giác)",
        "type": "unit",
        "cost": 2,
        "might": 1,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/d84da2c62b1e218a0a74b227c49ce8a953918ebd-744x1039.png?accountingTag=RB",
        "enText": "[Deathknell] — Draw 1. (When I die, get the effect.)",
        "desc": "Đơn vị mở màn giá rẻ, giúp rút bài khi bị hạ.",
        "nameVi": "Watchful Sentry (Lính Gác Cảnh Giác)",
        "descVi": "Đơn vị mở màn giá rẻ, giúp rút bài khi bị hạ.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-103-298",
        "enName": "Ravenbloom Student",
        "name": "Ravenbloom Student (Học Viên Hắc Đóa)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/b98b1ff793b6eb263957258742cc83d50fda6537-744x1039.png?accountingTag=RB",
        "enText": "When you play a spell, give me +1 :rb_might: this turn.",
        "desc": "Đơn vị 2 Năng Lượng, 2 Sức Mạnh cơ bản.",
        "nameVi": "Ravenbloom Student (Học Viên Hắc Đóa)",
        "descVi": "Đơn vị 2 Năng Lượng, 2 Sức Mạnh cơ bản.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-087-298",
        "enName": "Lecturing Yordle",
        "name": "Lecturing Yordle (Giảng Viên Yordle)",
        "type": "unit",
        "cost": 3,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/62e22370dac35c18de21efbfce9c86ca821e9105-744x1039.png?accountingTag=RB",
        "enText": "[Tank] (I must be assigned combat damage first.)\nWhen you play me, draw 1.",
        "desc": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "nameVi": "Lecturing Yordle (Giảng Viên Yordle)",
        "onPlay": "draw1",
        "descVi": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-095-298",
        "enName": "Stupefy",
        "name": "Stupefy (Làm Choáng)",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/837a5976192bbf8bdb4086429802167548ecc119-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a unit -1 :rb_might: this turn, to a minimum of 1 :rb_might:. Draw 1.",
        "desc": "Phản Ứng (Reaction): +2 Sức Mạnh lợi thế trong Giao Tranh.",
        "nameVi": "Stupefy (Làm Choáng)",
        "reaction": true,
        "effect": "combat_buff_2",
        "descVi": "Phản Ứng (Reaction): +2 Sức Mạnh lợi thế trong Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-093-298",
        "enName": "Smoke Screen",
        "name": "Smoke Screen (Bom Khói)",
        "type": "spell",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/06c34457afd09b828ee0b2862ed51eb31004d888-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a unit -4 :rb_might: this turn, to a minimum of 1 :rb_might:.",
        "desc": "Phản Ứng (Reaction): Giảm mạnh sức đánh địch (+3 lợi thế Giao Tranh).",
        "nameVi": "Smoke Screen (Bom Khói)",
        "reaction": true,
        "effect": "combat_buff_3",
        "descVi": "Phản Ứng (Reaction): Giảm mạnh sức đánh địch (+3 lợi thế Giao Tranh).",
        "copies": 3,
        "powerCost": {
          "mind": 1
        }
      },
      {
        "id": "ogn-084-298",
        "enName": "Eager Apprentice",
        "name": "Eager Apprentice (Học Trò Nhiệt Huyết)",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/cf6d5447ff3634d8c2c0216cb2e5802fb5ca0b2e-744x1039.png?accountingTag=RB",
        "enText": "While I'm at a battlefield, the Energy costs for spells you play is reduced by :rb_energy_1:, to a minimum of :rb_energy_1:.",
        "desc": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh hỗ trợ phép thuật.",
        "nameVi": "Eager Apprentice (Học Trò Nhiệt Huyết)",
        "descVi": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh hỗ trợ phép thuật.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-091-298",
        "enName": "Pit Crew",
        "name": "Pit Crew (Đội Bảo Trì)",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/8023223b55adc44bafe1f8c5f305d3dde6f6d114-744x1039.png?accountingTag=RB",
        "enText": "When you play a gear, ready me.",
        "desc": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh bền bỉ.",
        "nameVi": "Pit Crew (Đội Bảo Trì)",
        "descVi": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh bền bỉ.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-099-298",
        "enName": "Garbage Grabber",
        "name": "Garbage Grabber (Máy Thu Gom)",
        "type": "gear",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/199f21237aeee2582904463a15ec62ce29452c10-744x1039.png?accountingTag=RB",
        "enText": "Recycle 3 from your trash, :rb_energy_1:, :rb_exhaust:: Draw 1.",
        "desc": "Trang Bị (Gear): +2 Sức Mạnh vĩnh viễn cho 1 đơn vị của bạn.",
        "nameVi": "Garbage Grabber (Máy Thu Gom)",
        "effect": "gear_plus_2",
        "descVi": "Trang Bị (Gear): +2 Sức Mạnh vĩnh viễn cho 1 đơn vị của bạn.",
        "copies": 2,
        "powerCost": {}
      },
      {
        "id": "ogn-086-298",
        "enName": "Jeweled Colossus",
        "name": "Jeweled Colossus (Khổng Lồ Ngọc Bích)",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/775bea14038165fd9feb15c796ed84aa00a032e1-744x1039.png?accountingTag=RB",
        "enText": "[Vision] (When you play me, look at the top card of your Main Deck. You may recycle it.)\n[Shield] (+1 :rb_might: while I'm a defender.)",
        "desc": "Đơn vị 5 Sức Mạnh cực khỏe khi phòng thủ Chiến Trường.",
        "nameVi": "Jeweled Colossus (Khổng Lồ Ngọc Bích)",
        "descVi": "Đơn vị 5 Sức Mạnh cực khỏe khi phòng thủ Chiến Trường.",
        "copies": 2,
        "powerCost": {}
      }
    ]
  },
  {
    "id": "leesin",
    "name": "Lee Sin — Blind Monk (Calm / Body)",
    "emoji": "🐉",
    "domains": [
      "calm",
      "body"
    ],
    "description": "Bộ bài trung tốc (Midrange) chính thức hệ Tĩnh Lặng / Thể Chất. Các võ sĩ có Sức Mạnh cao, khiên phòng thủ (Shield) và phép cường hóa Giao Tranh.",
    "legend": {
      "id": "ogn-257-298",
      "enName": "Blind Monk",
      "name": "Blind Monk (Lee Sin)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/ffe064e002d3b9a366748eb85102a769b2545835-744x1039.png?accountingTag=RB",
      "enText": ":rb_energy_1:, :rb_exhaust:: Buff a friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)",
      "desc": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Thể Chất. Cường hóa Sức Mạnh cho đồng minh.",
      "nameVi": "Blind Monk (Lee Sin)",
      "descVi": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Thể Chất. Cường hóa Sức Mạnh cho đồng minh.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-078-298",
      "enName": "Lee Sin",
      "name": "Lee Sin — Thầy Tu Mù",
      "type": "unit",
      "cost": 5,
      "might": 5,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/c6cc55639ad87cf9c8a74d6b3e5292d0b192c9b8-744x1039.png?accountingTag=RB",
      "enText": "[Shield] (+1 :rb_might: while I'm a defender.)\n:rb_exhaust:: Buff me. (I get a +1 :rb_might: buff.)\nI can have any number of buffs.",
      "desc": "Tướng Chủ Lực: 5 Sức Mạnh, Khiên (Shield) phòng thủ cực vững chắc.",
      "nameVi": "Lee Sin — Thầy Tu Mù",
      "isChampion": true,
      "descVi": "Tướng Chủ Lực: 5 Sức Mạnh, Khiên (Shield) phòng thủ cực vững chắc.",
      "powerCost": {
        "calm": 1
      }
    },
    "cards": [
      {
        "id": "ogn-052-298",
        "enName": "Stalwart Poro",
        "name": "Stalwart Poro (Poro Kiên Cường)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/c4a5d7178e783c3975749271b6df333a82a2328a-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)",
        "desc": "Khiên (Shield): Rất khó bị đánh bại khi phòng thủ Chiến Trường.",
        "nameVi": "Stalwart Poro (Poro Kiên Cường)",
        "descVi": "Khiên (Shield): Rất khó bị đánh bại khi phòng thủ Chiến Trường.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-044-298",
        "enName": "Clockwork Keeper",
        "name": "Clockwork Keeper (Người Gác Đồng Hồ)",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/417e606418349bb25d4b07d460fa043ad85f2778-744x1039.png?accountingTag=RB",
        "enText": "As you play me, you may pay :rb_rune_calm: as an additional cost. If you do, draw 1.",
        "desc": "Đơn vị 2 Năng Lượng linh hoạt đầu trận.",
        "nameVi": "Clockwork Keeper (Người Gác Đồng Hồ)",
        "descVi": "Đơn vị 2 Năng Lượng linh hoạt đầu trận.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-046-298",
        "enName": "En Garde",
        "name": "En Garde (Vào Thế)",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/03c0ec7eaa5957a62869dad2a0ce40913fc874a9-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a friendly unit +1 :rb_might: this turn, then an additional +1 :rb_might: this turn if it is the only unit you control there.",
        "desc": "Phản Ứng (Reaction): +2 Sức Mạnh cho phe bạn trong Giao Tranh.",
        "nameVi": "En Garde (Vào Thế)",
        "reaction": true,
        "effect": "combat_buff_2",
        "descVi": "Phản Ứng (Reaction): +2 Sức Mạnh cho phe bạn trong Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-048-298",
        "enName": "Meditation",
        "name": "Meditation (Thiền Định)",
        "type": "spell",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/7103336ab0d7f7bebdaa4155e4258d8d9beb06de-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nAs an additional cost to play this, you may exhaust a friendly unit. If you do, draw 2. Otherwise, draw 1.",
        "desc": "Phép Thuật: Rút ngay 2 lá bài.",
        "nameVi": "Meditation (Thiền Định)",
        "effect": "draw_2",
        "descVi": "Phép Thuật: Rút ngay 2 lá bài.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-054-298",
        "enName": "Sunlit Guardian",
        "name": "Sunlit Guardian (Vệ Thần Ánh Dương)",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/28bce7a662b9008f65565300f828d98790a641e1-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)\n[Tank] (I must be assigned combat damage first.)",
        "desc": "Khiên (Shield) & Đỡ Đòn (Tank) — 3 Sức Mạnh.",
        "nameVi": "Sunlit Guardian (Vệ Thần Ánh Dương)",
        "descVi": "Khiên (Shield) & Đỡ Đòn (Tank) — 3 Sức Mạnh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-055-298",
        "enName": "Wielder of Water",
        "name": "Wielder of Water (Võ Sư Thủy Đạo)",
        "type": "unit",
        "cost": 3,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/5b38a7758705bd739caf07b5c0c49482a4a23015-744x1039.png?accountingTag=RB",
        "enText": "While I'm attacking or defending alone, I have +2 :rb_might:.",
        "desc": "Đơn vị 3 Năng Lượng mạnh khi chiến đấu đơn độc.",
        "nameVi": "Wielder of Water (Võ Sư Thủy Đạo)",
        "descVi": "Đơn vị 3 Năng Lượng mạnh khi chiến đấu đơn độc.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-063-298",
        "enName": "Spirit's Refuge",
        "name": "Spirit's Refuge (Nơi Trú Ẩn Linh Hồn)",
        "type": "gear",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/26d5e54580d1f17ed6c35a66ac6a90ce56c99ec8-744x1039.png?accountingTag=RB",
        "enText": "When you play this, buff a friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)\nFriendly buffed units have [Deflect] if they didn't already. (Opponents must pay :rb_rune_rainbow: to choose those units with a spell or ability.)",
        "desc": "Trang Bị (Gear): +2 Sức Mạnh vĩnh viễn cho 1 đơn vị của bạn.",
        "nameVi": "Spirit's Refuge (Nơi Trú Ẩn Linh Hồn)",
        "effect": "gear_plus_2",
        "descVi": "Trang Bị (Gear): +2 Sức Mạnh vĩnh viễn cho 1 đơn vị của bạn.",
        "copies": 3,
        "powerCost": {
          "calm": 1
        }
      },
      {
        "id": "ogn-056-298",
        "enName": "Adaptatron",
        "name": "Adaptatron (Người Máy Thích Nghi)",
        "type": "unit",
        "cost": 4,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/a3ddb00a2a872eaceb96469739531414aa27455d-744x1039.png?accountingTag=RB",
        "enText": "When I conquer, you may kill a gear. If you do, buff me. (If I don't have a buff, I get a +1 :rb_might: buff.)",
        "desc": "Đơn vị 4 Năng Lượng, 3 Sức Mạnh mạnh khi Chinh Phục.",
        "nameVi": "Adaptatron (Người Máy Thích Nghi)",
        "descVi": "Đơn vị 4 Năng Lượng, 3 Sức Mạnh mạnh khi Chinh Phục.",
        "copies": 2,
        "powerCost": {}
      },
      {
        "id": "ogn-049-298",
        "enName": "Playful Phantom",
        "name": "Playful Phantom (Bóng Ma Tinh Nghịch)",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3171ef8c7968b0dfe088725b9721b19d175bdb1e-744x1039.png?accountingTag=RB",
        "enText": "",
        "desc": "Đơn vị 5 Sức Mạnh áp đảo giai đoạn cuối trận.",
        "nameVi": "Playful Phantom (Bóng Ma Tinh Nghịch)",
        "descVi": "Đơn vị 5 Sức Mạnh áp đảo giai đoạn cuối trận.",
        "copies": 2,
        "powerCost": {}
      }
    ]
  },
  {
    "id": "kaisa",
    "name": "Kai'Sa — Daughter of the Void (Tier 1 Meta)",
    "emoji": "🟣",
    "domains": [
      "fury",
      "mind"
    ],
    "description": "Bộ bài Meta Tier 1 nổi tiếng nhất bộ Origins (Fury / Mind). Kết hợp phép gây sát thương mạnh của Cuồng Nộ và khả năng rút bài áp đảo của Trí Tuệ.",
    "legend": {
      "id": "ogn-247-298",
      "enName": "Daughter of the Void",
      "name": "Daughter of the Void (Kai'Sa)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3ea826277086945a2cdfda4e41b771075aa8b15b-744x1039.png?accountingTag=RB",
      "enText": ":rb_exhaust:: [Reaction] — [Add] :rb_rune_rainbow:. Use only to play spells. (Abilities that add resources can't be reacted to.)",
      "desc": "Huyền Thoại (Legend) Tier 1 — Hệ Cuồng Nộ / Trí Tuệ. Chuyên dùng phép thuật kiểm soát và kết liễu.",
      "nameVi": "Daughter of the Void (Kai'Sa)",
      "descVi": "Huyền Thoại (Legend) Tier 1 — Hệ Cuồng Nộ / Trí Tuệ. Chuyên dùng phép thuật kiểm soát và kết liễu.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-039-298",
      "enName": "Kai'Sa",
      "name": "Kai'Sa — Ái Nữ Hư Không",
      "type": "unit",
      "cost": 4,
      "might": 4,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3d942c02ad4e96a36dba14d663c5105bb6614500-744x1039.png?accountingTag=RB",
      "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)\nWhen I conquer, draw 1.",
      "desc": "Tướng Chủ Lực (4 Năng Lượng, 4 Sức Mạnh) — Tăng Tốc, ra sân tấn công ngay!",
      "nameVi": "Kai'Sa — Ái Nữ Hư Không",
      "isChampion": true,
      "haste": false,
      "descVi": "Tướng Chủ Lực (4 Năng Lượng, 4 Sức Mạnh) — Tăng Tốc, ra sân tấn công ngay!",
      "powerCost": {},
      "accelerateCost": {
        "energy": 1,
        "power": {
          "fury": 1
        }
      }
    },
    "cards": [
      {
        "id": "ogn-010-298",
        "enName": "Legion Rearguard",
        "name": "Legion Rearguard",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/aedece01c7792c689050460db1670e6b9b15b61f-744x1039.png?accountingTag=RB",
        "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)",
        "desc": "Tăng Tốc (Accelerate): Chiếm cứ điểm sớm.",
        "nameVi": "Legion Rearguard",
        "haste": false,
        "descVi": "Tăng Tốc (Accelerate): Chiếm cứ điểm sớm.",
        "copies": 3,
        "powerCost": {},
        "accelerateCost": {
          "energy": 1,
          "power": {
            "fury": 1
          }
        }
      },
      {
        "id": "ogn-009-298",
        "enName": "Hextech Ray",
        "name": "Hextech Ray",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/1e7d12693822c38377ddc8f15db23e2f9b6d560a-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nDeal 3 to a unit at a battlefield.",
        "desc": "Phép Thuật (1 Năng Lượng): Gây 3 sát thương lên 1 đơn vị địch.",
        "nameVi": "Hextech Ray",
        "effect": "dmg_3",
        "descVi": "Phép Thuật (1 Năng Lượng): Gây 3 sát thương lên 1 đơn vị địch.",
        "copies": 4,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-024-298",
        "enName": "Void Seeker",
        "name": "Void Seeker",
        "type": "spell",
        "cost": 3,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/5b64b63c6be58ff3c33c7fb3c2dcb168d64e287e-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nDeal 4 to a unit at a battlefield. Draw 1.",
        "desc": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch.",
        "nameVi": "Void Seeker",
        "effect": "dmg_3",
        "descVi": "Phép Thuật: Gây 3 sát thương lên 1 đơn vị địch.",
        "copies": 3,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-004-298",
        "enName": "Cleave",
        "name": "Cleave",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/95d476a1e88ff547fb846149619177bc7e3cea9f-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nGive a unit [Assault 3] this turn. (+3 :rb_might: while it's an attacker.)",
        "desc": "Phản Ứng: +3 Sức Mạnh trong Giao Tranh.",
        "nameVi": "Cleave",
        "reaction": true,
        "effect": "combat_buff_3",
        "descVi": "Phản Ứng: +3 Sức Mạnh trong Giao Tranh.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-087-298",
        "enName": "Lecturing Yordle",
        "name": "Lecturing Yordle",
        "type": "unit",
        "cost": 3,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/62e22370dac35c18de21efbfce9c86ca821e9105-744x1039.png?accountingTag=RB",
        "enText": "[Tank] (I must be assigned combat damage first.)\nWhen you play me, draw 1.",
        "desc": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "nameVi": "Lecturing Yordle",
        "onPlay": "draw1",
        "descVi": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-095-298",
        "enName": "Stupefy",
        "name": "Stupefy",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/837a5976192bbf8bdb4086429802167548ecc119-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a unit -1 :rb_might: this turn, to a minimum of 1 :rb_might:. Draw 1.",
        "desc": "Phản Ứng: +2 Sức Mạnh lợi thế Giao Tranh.",
        "nameVi": "Stupefy",
        "reaction": true,
        "effect": "combat_buff_2",
        "descVi": "Phản Ứng: +2 Sức Mạnh lợi thế Giao Tranh.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-084-298",
        "enName": "Eager Apprentice",
        "name": "Eager Apprentice",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/cf6d5447ff3634d8c2c0216cb2e5802fb5ca0b2e-744x1039.png?accountingTag=RB",
        "enText": "While I'm at a battlefield, the Energy costs for spells you play is reduced by :rb_energy_1:, to a minimum of :rb_energy_1:.",
        "desc": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh hỗ trợ phép.",
        "nameVi": "Eager Apprentice",
        "descVi": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh hỗ trợ phép.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-015-298",
        "enName": "Captain Farron",
        "name": "Captain Farron",
        "type": "unit",
        "cost": 4,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/4c65e2cae6748590f589ad8b26bc5a20c0d770c2-744x1039.png?accountingTag=RB",
        "enText": "Other friendly units here have [Assault]. (+1 :rb_might: while they're attackers.)",
        "desc": "Đơn vị 4 Năng Lượng, 5 Sức Mạnh áp đảo.",
        "nameVi": "Captain Farron",
        "descVi": "Đơn vị 4 Năng Lượng, 5 Sức Mạnh áp đảo.",
        "copies": 3,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-086-298",
        "enName": "Jeweled Colossus",
        "name": "Jeweled Colossus",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/775bea14038165fd9feb15c796ed84aa00a032e1-744x1039.png?accountingTag=RB",
        "enText": "[Vision] (When you play me, look at the top card of your Main Deck. You may recycle it.)\n[Shield] (+1 :rb_might: while I'm a defender.)",
        "desc": "Đơn vị 5 Sức Mạnh phòng thủ vững chắc.",
        "nameVi": "Jeweled Colossus",
        "descVi": "Đơn vị 5 Sức Mạnh phòng thủ vững chắc.",
        "copies": 2,
        "powerCost": {}
      }
    ]
  },
  {
    "id": "ahri",
    "name": "Ahri — Nine-Tailed Fox (Meta Tempo)",
    "emoji": "🦊",
    "domains": [
      "calm",
      "mind"
    ],
    "description": "Bộ bài Meta Tempo/Control (Calm / Mind). Phòng thủ Chiến Trường cực khó chịu, liên tục rút bài và dùng Phép Phản Ứng lật kèo Giao Tranh.",
    "legend": {
      "id": "ogn-255-298",
      "enName": "Nine-Tailed Fox",
      "name": "Nine-Tailed Fox (Ahri)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/56457c7986d3f140b7123a988149cc30a83493a7-744x1039.png?accountingTag=RB",
      "enText": "When an enemy unit attacks a battlefield you control, give it -1 :rb_might: this turn, to a minimum of 1 :rb_might:.",
      "desc": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Trí Tuệ. Làm suy yếu kẻ địch tấn công Chiến Trường của bạn.",
      "nameVi": "Nine-Tailed Fox (Ahri)",
      "descVi": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Trí Tuệ. Làm suy yếu kẻ địch tấn công Chiến Trường của bạn.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-119-298",
      "enName": "Ahri",
      "name": "Ahri — Hồ Ly Chín Đuôi",
      "type": "unit",
      "cost": 3,
      "might": 3,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/cfa28e1abcac1db780d11e82985e13ee5978290d-744x1039.png?accountingTag=RB",
      "enText": "When I attack or defend, give an enemy unit here -2 :rb_might: this turn, to a minimum of 1 :rb_might:.",
      "desc": "Tướng Chủ Lực (3 Năng Lượng, 3 Sức Mạnh) — Triệu hồi sớm, rút 1 lá bài.",
      "nameVi": "Ahri — Hồ Ly Chín Đuôi",
      "isChampion": true,
      "onPlay": "draw1",
      "descVi": "Tướng Chủ Lực (3 Năng Lượng, 3 Sức Mạnh) — Triệu hồi sớm, rút 1 lá bài.",
      "powerCost": {
        "mind": 1
      }
    },
    "cards": [
      {
        "id": "ogn-052-298",
        "enName": "Stalwart Poro",
        "name": "Stalwart Poro",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/c4a5d7178e783c3975749271b6df333a82a2328a-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)",
        "desc": "Khiên (Shield): Phòng thủ Chiến Trường đầu trận.",
        "nameVi": "Stalwart Poro",
        "descVi": "Khiên (Shield): Phòng thủ Chiến Trường đầu trận.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-046-298",
        "enName": "En Garde",
        "name": "En Garde",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/03c0ec7eaa5957a62869dad2a0ce40913fc874a9-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a friendly unit +1 :rb_might: this turn, then an additional +1 :rb_might: this turn if it is the only unit you control there.",
        "desc": "Phản Ứng: +2 Sức Mạnh trong Giao Tranh.",
        "nameVi": "En Garde",
        "reaction": true,
        "effect": "combat_buff_2",
        "descVi": "Phản Ứng: +2 Sức Mạnh trong Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-048-298",
        "enName": "Meditation",
        "name": "Meditation",
        "type": "spell",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/7103336ab0d7f7bebdaa4155e4258d8d9beb06de-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nAs an additional cost to play this, you may exhaust a friendly unit. If you do, draw 2. Otherwise, draw 1.",
        "desc": "Phép Thuật: Rút ngay 2 lá bài.",
        "nameVi": "Meditation",
        "effect": "draw_2",
        "descVi": "Phép Thuật: Rút ngay 2 lá bài.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-087-298",
        "enName": "Lecturing Yordle",
        "name": "Lecturing Yordle",
        "type": "unit",
        "cost": 3,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/62e22370dac35c18de21efbfce9c86ca821e9105-744x1039.png?accountingTag=RB",
        "enText": "[Tank] (I must be assigned combat damage first.)\nWhen you play me, draw 1.",
        "desc": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "nameVi": "Lecturing Yordle",
        "onPlay": "draw1",
        "descVi": "Đỡ Đòn (Tank). Khi triệu hồi: Rút 1 lá bài.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-054-298",
        "enName": "Sunlit Guardian",
        "name": "Sunlit Guardian",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/28bce7a662b9008f65565300f828d98790a641e1-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)\n[Tank] (I must be assigned combat damage first.)",
        "desc": "Khiên & Đỡ Đòn — 3 Sức Mạnh.",
        "nameVi": "Sunlit Guardian",
        "descVi": "Khiên & Đỡ Đòn — 3 Sức Mạnh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-093-298",
        "enName": "Smoke Screen",
        "name": "Smoke Screen",
        "type": "spell",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/06c34457afd09b828ee0b2862ed51eb31004d888-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a unit -4 :rb_might: this turn, to a minimum of 1 :rb_might:.",
        "desc": "Phản Ứng: +3 lợi thế Sức Mạnh Giao Tranh.",
        "nameVi": "Smoke Screen",
        "reaction": true,
        "effect": "combat_buff_3",
        "descVi": "Phản Ứng: +3 lợi thế Sức Mạnh Giao Tranh.",
        "copies": 3,
        "powerCost": {
          "mind": 1
        }
      },
      {
        "id": "ogn-063-298",
        "enName": "Spirit's Refuge",
        "name": "Spirit's Refuge",
        "type": "gear",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/26d5e54580d1f17ed6c35a66ac6a90ce56c99ec8-744x1039.png?accountingTag=RB",
        "enText": "When you play this, buff a friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)\nFriendly buffed units have [Deflect] if they didn't already. (Opponents must pay :rb_rune_rainbow: to choose those units with a spell or ability.)",
        "desc": "Trang Bị: +2 Sức Mạnh vĩnh viễn cho 1 đơn vị.",
        "nameVi": "Spirit's Refuge",
        "effect": "gear_plus_2",
        "descVi": "Trang Bị: +2 Sức Mạnh vĩnh viễn cho 1 đơn vị.",
        "copies": 3,
        "powerCost": {
          "calm": 1
        }
      },
      {
        "id": "ogn-049-298",
        "enName": "Playful Phantom",
        "name": "Playful Phantom",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3171ef8c7968b0dfe088725b9721b19d175bdb1e-744x1039.png?accountingTag=RB",
        "enText": "",
        "desc": "Đơn vị 5 Sức Mạnh dứt điểm trận đấu.",
        "nameVi": "Playful Phantom",
        "descVi": "Đơn vị 5 Sức Mạnh dứt điểm trận đấu.",
        "copies": 3,
        "powerCost": {}
      }
    ]
  },
  {
    "id": "yasuo",
    "name": "Yasuo — Unforgiven (Meta Cơ Động)",
    "emoji": "🌪️",
    "domains": [
      "calm",
      "chaos"
    ],
    "description": "Bộ bài Meta Cơ Động (Calm / Chaos). Mạnh về kiểm soát nhịp độ, cường hóa Giao Tranh và kết liễu bằng Tướng Chủ Lực Yasuo 6 Sức Mạnh.",
    "legend": {
      "id": "ogn-259-298",
      "enName": "Unforgiven",
      "name": "Unforgiven (Yasuo)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/33e3d5596de0f560087d40414d62b8245d1dbb0d-744x1039.png?accountingTag=RB",
      "enText": ":rb_energy_2:, :rb_exhaust:: Move a friendly unit to or from your base.",
      "desc": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Hỗn Loạn. Chuyên cơ động và giao tranh tay đôi.",
      "nameVi": "Unforgiven (Yasuo)",
      "descVi": "Huyền Thoại (Legend) — Hệ Tĩnh Lặng / Hỗn Loạn. Chuyên cơ động và giao tranh tay đôi.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-076-298",
      "enName": "Yasuo",
      "name": "Yasuo — Kẻ Bất Dung Thứ",
      "type": "unit",
      "cost": 6,
      "might": 6,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/1643a6c93626884c93363557e1a483642bda6c45-744x1039.png?accountingTag=RB",
      "enText": "When I attack, deal damage equal to my Might to an enemy unit here.",
      "desc": "Tướng Chủ Lực (6 Năng Lượng, 6 Sức Mạnh) — Tăng Tốc, ra sân là chém ngay!",
      "nameVi": "Yasuo — Kẻ Bất Dung Thứ",
      "isChampion": true,
      "haste": true,
      "descVi": "Tướng Chủ Lực (6 Năng Lượng, 6 Sức Mạnh) — Tăng Tốc, ra sân là chém ngay!",
      "powerCost": {
        "calm": 2
      }
    },
    "cards": [
      {
        "id": "ogn-052-298",
        "enName": "Stalwart Poro",
        "name": "Stalwart Poro",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/c4a5d7178e783c3975749271b6df333a82a2328a-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)",
        "desc": "Khiên (Shield) 2 Sức Mạnh.",
        "nameVi": "Stalwart Poro",
        "descVi": "Khiên (Shield) 2 Sức Mạnh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-044-298",
        "enName": "Clockwork Keeper",
        "name": "Clockwork Keeper",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/417e606418349bb25d4b07d460fa043ad85f2778-744x1039.png?accountingTag=RB",
        "enText": "As you play me, you may pay :rb_rune_calm: as an additional cost. If you do, draw 1.",
        "desc": "Đơn vị 2 Năng Lượng linh hoạt.",
        "nameVi": "Clockwork Keeper",
        "descVi": "Đơn vị 2 Năng Lượng linh hoạt.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-046-298",
        "enName": "En Garde",
        "name": "En Garde",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/03c0ec7eaa5957a62869dad2a0ce40913fc874a9-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nGive a friendly unit +1 :rb_might: this turn, then an additional +1 :rb_might: this turn if it is the only unit you control there.",
        "desc": "Phản Ứng: +2 Sức Mạnh trong Giao Tranh.",
        "nameVi": "En Garde",
        "reaction": true,
        "effect": "combat_buff_2",
        "descVi": "Phản Ứng: +2 Sức Mạnh trong Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-054-298",
        "enName": "Sunlit Guardian",
        "name": "Sunlit Guardian",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/28bce7a662b9008f65565300f828d98790a641e1-744x1039.png?accountingTag=RB",
        "enText": "[Shield] (+1 :rb_might: while I'm a defender.)\n[Tank] (I must be assigned combat damage first.)",
        "desc": "Khiên & Đỡ Đòn — 3 Sức Mạnh.",
        "nameVi": "Sunlit Guardian",
        "descVi": "Khiên & Đỡ Đòn — 3 Sức Mạnh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-055-298",
        "enName": "Wielder of Water",
        "name": "Wielder of Water",
        "type": "unit",
        "cost": 3,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/5b38a7758705bd739caf07b5c0c49482a4a23015-744x1039.png?accountingTag=RB",
        "enText": "While I'm attacking or defending alone, I have +2 :rb_might:.",
        "desc": "Võ sĩ 3 Năng Lượng mạnh khi đánh đơn độc.",
        "nameVi": "Wielder of Water",
        "descVi": "Võ sĩ 3 Năng Lượng mạnh khi đánh đơn độc.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-048-298",
        "enName": "Meditation",
        "name": "Meditation",
        "type": "spell",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/7103336ab0d7f7bebdaa4155e4258d8d9beb06de-744x1039.png?accountingTag=RB",
        "enText": "[Reaction] (Play any time, even before spells and abilities resolve.)\nAs an additional cost to play this, you may exhaust a friendly unit. If you do, draw 2. Otherwise, draw 1.",
        "desc": "Phép Thuật: Rút 2 lá bài.",
        "nameVi": "Meditation",
        "effect": "draw_2",
        "descVi": "Phép Thuật: Rút 2 lá bài.",
        "copies": 3,
        "powerCost": {}
      },
      {
        "id": "ogn-063-298",
        "enName": "Spirit's Refuge",
        "name": "Spirit's Refuge",
        "type": "gear",
        "cost": 2,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/26d5e54580d1f17ed6c35a66ac6a90ce56c99ec8-744x1039.png?accountingTag=RB",
        "enText": "When you play this, buff a friendly unit. (If it doesn't have a buff, it gets a +1 :rb_might: buff.)\nFriendly buffed units have [Deflect] if they didn't already. (Opponents must pay :rb_rune_rainbow: to choose those units with a spell or ability.)",
        "desc": "Trang Bị: +2 Sức Mạnh vĩnh viễn.",
        "nameVi": "Spirit's Refuge",
        "effect": "gear_plus_2",
        "descVi": "Trang Bị: +2 Sức Mạnh vĩnh viễn.",
        "copies": 3,
        "powerCost": {
          "calm": 1
        }
      },
      {
        "id": "ogn-049-298",
        "enName": "Playful Phantom",
        "name": "Playful Phantom",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3171ef8c7968b0dfe088725b9721b19d175bdb1e-744x1039.png?accountingTag=RB",
        "enText": "",
        "desc": "Đơn vị 5 Sức Mạnh.",
        "nameVi": "Playful Phantom",
        "descVi": "Đơn vị 5 Sức Mạnh.",
        "copies": 3,
        "powerCost": {}
      }
    ]
  },
  {
    "id": "darius",
    "name": "Darius — Hand of Noxus (Legion Aggro)",
    "emoji": "🪓",
    "domains": [
      "fury",
      "order"
    ],
    "description": "Bộ bài Noxus tấn công vũ bão (Fury / Order). Dàn quân dày, Đột Kích (Assault) áp lực liên tục để giành 8 điểm nhanh nhất có thể.",
    "legend": {
      "id": "ogn-253-298",
      "enName": "Hand of Noxus",
      "name": "Hand of Noxus (Darius)",
      "type": "legend",
      "cost": 1,
      "might": 0,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/5b9a904048b7fb936377844ec2d31564b7fedf81-744x1039.png?accountingTag=RB",
      "enText": ":rb_exhaust:: [Reaction], [Legion] — [Add] :rb_energy_1:. (Abilities that add resources can't be reacted to. Get the effect if you've played a card this turn.)",
      "desc": "Huyền Thoại (Legend) — Hệ Cuồng Nộ / Trật Tự. Chuyên đẩy tốc độ Quân Đoàn Noxus.",
      "nameVi": "Hand of Noxus (Darius)",
      "descVi": "Huyền Thoại (Legend) — Hệ Cuồng Nộ / Trật Tự. Chuyên đẩy tốc độ Quân Đoàn Noxus.",
      "powerCost": {}
    },
    "champion": {
      "id": "ogn-027-298",
      "enName": "Darius",
      "name": "Darius — Đại Tướng Noxus",
      "type": "unit",
      "cost": 5,
      "might": 5,
      "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/bf7a4900fd2296972c1305a4707c23860bb0522e-744x1039.png?accountingTag=RB",
      "enText": "When you play your second card in a turn, give me +2 :rb_might: this turn and ready me.",
      "desc": "Tướng Chủ Lực (5 Năng Lượng, 5 Sức Mạnh) — Tăng Tốc, càn quét Chiến Trường!",
      "nameVi": "Darius — Đại Tướng Noxus",
      "isChampion": true,
      "haste": true,
      "descVi": "Tướng Chủ Lực (5 Năng Lượng, 5 Sức Mạnh) — Tăng Tốc, càn quét Chiến Trường!",
      "powerCost": {
        "fury": 1
      }
    },
    "cards": [
      {
        "id": "ogn-010-298",
        "enName": "Legion Rearguard",
        "name": "Legion Rearguard",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/aedece01c7792c689050460db1670e6b9b15b61f-744x1039.png?accountingTag=RB",
        "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)",
        "desc": "Tăng Tốc: Ra sân là chiếm cứ điểm ngay.",
        "nameVi": "Legion Rearguard",
        "haste": false,
        "descVi": "Tăng Tốc: Ra sân là chiếm cứ điểm ngay.",
        "copies": 4,
        "powerCost": {},
        "accelerateCost": {
          "energy": 1,
          "power": {
            "fury": 1
          }
        }
      },
      {
        "id": "ogn-003-298",
        "enName": "Chemtech Enforcer",
        "name": "Chemtech Enforcer",
        "type": "unit",
        "cost": 2,
        "might": 2,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/19dcf211457d9c9c6e9ea0cd32af76c2c92a3160-744x1039.png?accountingTag=RB",
        "enText": "[Assault 2] (+2 :rb_might: while I'm an attacker.)\nWhen you play me, discard 1.",
        "desc": "Đột Kích 2: Áp đảo khi tấn công.",
        "nameVi": "Chemtech Enforcer",
        "descVi": "Đột Kích 2: Áp đảo khi tấn công.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-004-298",
        "enName": "Cleave",
        "name": "Cleave",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/95d476a1e88ff547fb846149619177bc7e3cea9f-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nGive a unit [Assault 3] this turn. (+3 :rb_might: while it's an attacker.)",
        "desc": "Phản Ứng: +3 Sức Mạnh Giao Tranh.",
        "nameVi": "Cleave",
        "reaction": true,
        "effect": "combat_buff_3",
        "descVi": "Phản Ứng: +3 Sức Mạnh Giao Tranh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-009-298",
        "enName": "Hextech Ray",
        "name": "Hextech Ray",
        "type": "spell",
        "cost": 1,
        "might": 0,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/1e7d12693822c38377ddc8f15db23e2f9b6d560a-744x1039.png?accountingTag=RB",
        "enText": "[Action] (Play on your turn or in showdowns.)\nDeal 3 to a unit at a battlefield.",
        "desc": "Phép Thuật: Gây 3 sát thương lên địch.",
        "nameVi": "Hextech Ray",
        "effect": "dmg_3",
        "descVi": "Phép Thuật: Gây 3 sát thương lên địch.",
        "copies": 4,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-016-298",
        "enName": "Dangerous Duo",
        "name": "Dangerous Duo",
        "type": "unit",
        "cost": 3,
        "might": 3,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/3c02ea9e438d407c739276b788e015ac93843651-744x1039.png?accountingTag=RB",
        "enText": "[Legion] — When you play me, give a unit +2 :rb_might: this turn. (Get the effect if you've played another card this turn.)",
        "desc": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh.",
        "nameVi": "Dangerous Duo",
        "descVi": "Đơn vị 3 Năng Lượng, 3 Sức Mạnh.",
        "copies": 4,
        "powerCost": {}
      },
      {
        "id": "ogn-015-298",
        "enName": "Captain Farron",
        "name": "Captain Farron",
        "type": "unit",
        "cost": 4,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/4c65e2cae6748590f589ad8b26bc5a20c0d770c2-744x1039.png?accountingTag=RB",
        "enText": "Other friendly units here have [Assault]. (+1 :rb_might: while they're attackers.)",
        "desc": "Thuyền Trưởng Noxus — 5 Sức Mạnh.",
        "nameVi": "Captain Farron",
        "descVi": "Thuyền Trưởng Noxus — 5 Sức Mạnh.",
        "copies": 4,
        "powerCost": {
          "fury": 1
        }
      },
      {
        "id": "ogn-001-298",
        "enName": "Blazing Scorcher",
        "name": "Blazing Scorcher",
        "type": "unit",
        "cost": 5,
        "might": 5,
        "imageUrl": "https://cmsassets.rgpub.io/sanity/images/dsfx7636/game_data_live/15ed971e4029a92b362a81ccadf309fb81e40b81-744x1039.png?accountingTag=RB",
        "enText": "[Accelerate] (You may pay :rb_energy_1::rb_rune_fury: as an additional cost to have me enter ready.)",
        "desc": "Rồng Lửa Tăng Tốc — 5 Sức Mạnh.",
        "nameVi": "Blazing Scorcher",
        "haste": false,
        "descVi": "Rồng Lửa Tăng Tốc — 5 Sức Mạnh.",
        "copies": 3,
        "powerCost": {},
        "accelerateCost": {
          "energy": 1,
          "power": {
            "fury": 1
          }
        }
      }
    ]
  }
];

const GLOSSARY = [
  {
    "term": "Legend (Huyền Thoại)",
    "desc": "Lá bài đại diện cho bộ bài của bạn, nằm ngửa suốt trận và xác định 2 Hệ (Domains) bạn được dùng."
  },
  {
    "term": "Chosen Champion (Tướng Chủ Lực)",
    "desc": "Lá Tướng nằm ở khu riêng ngay từ đầu trận, bạn có thể triệu hồi bất cứ khi nào đủ Năng Lượng."
  },
  {
    "term": "Runes (Cổ Ngữ)",
    "desc": "Tài nguyên của game. Mỗi lượt (Giai đoạn C - Channel) bạn tự động lật 2 Cổ Ngữ mới từ Bộ Cổ Ngữ."
  },
  {
    "term": "Energy (Năng Lượng)",
    "desc": "Chi phí để đánh bài. Khi bạn đánh bài, Cổ Ngữ sẽ tự động Kiệt Sức (Exhaust) để trả Năng Lượng."
  },
  {
    "term": "Might (Sức Mạnh)",
    "desc": "Chỉ số chiến đấu của Đơn vị (vừa là sức tấn công, vừa là lượng máu chịu đòn trong 1 lượt)."
  },
  {
    "term": "Ready / Exhausted (Sẵn Sàng / Kiệt Sức)",
    "desc": "Đơn vị mới ra sân sẽ Kiệt Sức (nghiêng). Đầu lượt sau (Awaken) sẽ Sẵn Sàng (đứng thẳng) để di chuyển."
  },
  {
    "term": "Conquer (Chinh Phục)",
    "desc": "Di chuyển vào Chiến Trường trống hoặc đánh thắng địch tại đó để chiếm quyền kiểm soát → +1 Điểm ngay."
  },
  {
    "term": "Hold (Giữ Vững)",
    "desc": "Đầu lượt của bạn (Beginning), mỗi Chiến Trường bạn đang kiểm soát sẽ mang về +1 Điểm."
  },
  {
    "term": "Showdown (Giao Tranh)",
    "desc": "Xảy ra khi đơn vị của bạn tiến vào Chiến Trường đang có lính địch. Hai bên có thể dùng Phép Phản Ứng trước khi tính sát thương."
  },
  {
    "term": "Reaction (Phản Ứng)",
    "desc": "Phép thuật có thể dùng ngay trong cửa sổ Giao Tranh (Showdown) để cộng Sức Mạnh hoặc tiêu diệt địch bất ngờ."
  }
];
