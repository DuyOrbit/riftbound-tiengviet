// js/core/cards-loader.js
// Nạp toàn bộ dữ liệu lá bài, bộ bài và bản dịch từ data/cards.json, data/decks.json, data/cards.vi.json.
// Mỗi lá bài chỉ định nghĩa 1 lần. Chạy được cả trên trình duyệt (fetch) và Node.js (fs) cho test tự động.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RiftCardsLoader = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function assembleDatabase(rawCards, decksData, viMap) {
    const byId = Object.fromEntries(rawCards.map(c => [c.id, c]));

    const buildCard = (id, copies) => {
      const orig = byId[id];
      if (!orig) return null;
      const vi = viMap[id] || {};
      const dom = (orig.domains && orig.domains[0]) ? orig.domains[0].toLowerCase() : null;
      const pwr = orig.attributes?.power || 0;
      const txt = orig.text?.plain || '';
      const card = {
        id: orig.id,
        enName: orig.name,
        name: vi.name || orig.name,
        type: (orig.type || 'Unit').toLowerCase(),
        cost: orig.attributes?.energy ?? 1,
        might: orig.attributes?.might ?? 0,
        powerCost: (pwr > 0 && dom) ? { [dom]: pwr } : {},
        imageUrl: orig.image?.url || '',
        enText: txt,
        desc: vi.desc || txt,
        reaction: /\[Reaction\]/i.test(txt),
        isAction: /\[Action\]/i.test(txt),
        effect: vi.effect,
        onPlay: vi.onPlay,
        copies
      };
      if (/\[Accelerate\]/i.test(txt)) {
        const eMatch = txt.match(/\[Accelerate\][^\n]*:rb_energy_(\d+):/i);
        const rMatch = txt.match(/\[Accelerate\][^\n]*:rb_rune_([a-z]+):/i);
        card.accelerateCost = {
          energy: eMatch ? parseInt(eMatch[1], 10) : 1,
          power: rMatch ? { [rMatch[1].toLowerCase()]: 1 } : (dom ? { [dom]: 1 } : {})
        };
        card.haste = false;
      }
      return card;
    };

    const STARTER_DECKS = (decksData.decks || []).map(d => ({
      id: d.id,
      name: d.name,
      emoji: d.emoji,
      domains: d.domains,
      description: d.description,
      legend: buildCard(d.legendId),
      champion: { ...buildCard(d.championId), isChampion: true },
      cards: (d.cards || []).map(entry => buildCard(entry.id, entry.copies)).filter(Boolean)
    }));

    return {
      DOMAINS: decksData.domains || {},
      BATTLEFIELDS_POOL: decksData.battlefields || [],
      STARTER_DECKS,
      GLOSSARY: decksData.glossary || []
    };
  }

  async function loadBrowser() {
    const [cardsRes, decksRes, viRes] = await Promise.all([
      fetch('data/cards.json'),
      fetch('data/decks.json'),
      fetch('data/cards.vi.json')
    ]);
    const rawCards = (await cardsRes.json()).cards || [];
    const decksData = await decksRes.json();
    const viMap = await viRes.json();
    const db = assembleDatabase(rawCards, decksData, viMap);
    window.DOMAINS = db.DOMAINS;
    window.BATTLEFIELDS_POOL = db.BATTLEFIELDS_POOL;
    window.STARTER_DECKS = db.STARTER_DECKS;
    window.GLOSSARY = db.GLOSSARY;
    return db;
  }

  function loadNode(rootDir) {
    const fs = require('fs');
    const path = require('path');
    const rawCards = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/cards.json'), 'utf8')).cards || [];
    const decksData = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/decks.json'), 'utf8'));
    const viMap = JSON.parse(fs.readFileSync(path.join(rootDir, 'data/cards.vi.json'), 'utf8'));
    return assembleDatabase(rawCards, decksData, viMap);
  }

  return { assembleDatabase, loadBrowser, loadNode };
}));
