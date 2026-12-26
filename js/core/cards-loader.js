// js/core/cards-loader.js
// Cung cấp hàm đọc data/decks.json + data/cards.vi.json + data/cards.json (mỗi lá định nghĩa 1 lần).
// Tương thích hoàn toàn với biến toàn cục DOMAINS, BATTLEFIELDS_POOL, STARTER_DECKS, GLOSSARY.

async function loadCardDatabaseFromJson() {
  try {
    const [cardsRes, decksRes, viRes] = await Promise.all([
      fetch('data/cards.json'),
      fetch('data/decks.json'),
      fetch('data/cards.vi.json')
    ]);
    if (!cardsRes.ok || !decksRes.ok || !viRes.ok) return null;
    const rawCards = (await cardsRes.json()).cards || [];
    const decksData = await decksRes.json();
    const viMap = await viRes.json();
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

    return { rawCards, decksData, viMap, buildCard };
  } catch (e) {
    return null;
  }
}
