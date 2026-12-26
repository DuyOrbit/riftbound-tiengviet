// js/deck/deckbuilder.js — Trình Xây Dựng Bộ Bài (1.408 lá bài thật từ data/cards.json)

const DB_STATE = {
  loaded: false,
  allCards: [],
  customCards: []
};

async function switchLobbyTab(tab) {
  document.getElementById('navPlay').classList.toggle('active', tab === 'play');
  document.getElementById('navDeckBuilder').classList.toggle('active', tab === 'deckbuilder');
  document.getElementById('lobbyPlayView').classList.toggle('hidden', tab !== 'play');
  document.getElementById('lobbyDeckBuilderView').classList.toggle('hidden', tab !== 'deckbuilder');

  if (tab === 'deckbuilder' && !DB_STATE.loaded) {
    document.getElementById('dbResultCount').textContent = 'Đang tải 1.408 lá bài...';
    try {
      const res = await fetch('data/cards.json');
      const json = await res.json();
      DB_STATE.allCards = (json.cards || []).filter(c => c.image && c.image.url && c.type !== 'Token');
      DB_STATE.loaded = true;
      renderDeckBuilderCatalog();
    } catch (e) {
      document.getElementById('dbResultCount').textContent = 'Không tải được data/cards.json (hãy mở qua http://localhost/riftbound/)';
    }
  }
}

function renderDeckBuilderCatalog() {
  const q = (document.getElementById('dbSearch').value || '').toLowerCase().trim();
  const dom = document.getElementById('dbDomainFilter').value;
  const type = document.getElementById('dbTypeFilter').value;

  const filtered = DB_STATE.allCards.filter(c => {
    if (q && !(c.name || '').toLowerCase().includes(q)) return false;
    if (dom !== 'ALL' && !(c.domains || []).includes(dom)) return false;
    if (type !== 'ALL' && c.type !== type) return false;
    return true;
  });

  document.getElementById('dbResultCount').textContent = `Hiển thị ${Math.min(filtered.length, 80)} / ${filtered.length} lá`;
  const catalog = document.getElementById('dbCatalog');
  catalog.innerHTML = '';

  filtered.slice(0, 80).forEach(c => {
    const item = document.createElement('div');
    item.className = 'db-card-item';
    item.innerHTML = `
      <img loading="lazy" src="${c.image.url}" alt="${c.name}" />
      <div class="db-card-meta">${c.name}</div>
    `;
    const mapped = {
      id: c.id,
      name: c.name,
      enName: `${c.type || ''} • ${(c.domains || []).join('/')}`,
      type: (c.type || 'Unit').toLowerCase(),
      cost: c.attributes?.energy ?? 2,
      might: c.attributes?.might ?? 2,
      imageUrl: c.image.url,
      desc: c.text?.plain ? formatRiftText(c.text.plain) : 'Lá bài chính thức Riftbound TCG.',
      enText: ''
    };
    attachTooltip(item, mapped);
    item.addEventListener('click', () => addCardToCustomDeck(mapped));
    catalog.appendChild(item);
  });
}

function addCardToCustomDeck(card) {
  if (!['unit', 'spell', 'gear'].includes(card.type)) return;
  const existing = DB_STATE.customCards.find(x => x.card.id === card.id);
  if (existing) {
    if (existing.qty < 3) existing.qty++;
  } else {
    DB_STATE.customCards.push({ card, qty: 1 });
  }
  playSfx('play');
  renderCustomDeckList();
}

function renderCustomDeckList() {
  const list = document.getElementById('dbDeckList');
  const total = DB_STATE.customCards.reduce((s, x) => s + x.qty, 0);
  document.getElementById('dbDeckSize').textContent = total;
  if (DB_STATE.customCards.length === 0) {
    list.innerHTML = '<div style="font-size:0.78rem;color:#8da2c0;padding:8px;">Nhấn vào các lá Unit / Spell / Gear bên trái để thêm vào bộ bài của bạn!</div>';
    return;
  }
  list.innerHTML = '';
  DB_STATE.customCards.forEach((entry, idx) => {
    const row = document.createElement('div');
    row.className = 'db-deck-row';
    row.innerHTML = `<span>${entry.card.name}</span><strong>x${entry.qty} ✕</strong>`;
    row.addEventListener('click', () => {
      entry.qty--;
      if (entry.qty <= 0) DB_STATE.customCards.splice(idx, 1);
      renderCustomDeckList();
    });
    list.appendChild(row);
  });
}

function saveCustomDeckAndPlay() {
  const total = DB_STATE.customCards.reduce((s, x) => s + x.qty, 0);
  if (total < 6) {
    alert('Hãy chọn ít nhất 6 lá bài (Unit/Spell/Gear) để bắt đầu chơi thử bộ bài tự tạo nhé!');
    return;
  }
  const customName = (document.getElementById('dbDeckName').value || 'Bộ Bài Tự Tạo').trim();
  const baseDeck = STARTER_DECKS[0];
  const customCards = DB_STATE.customCards.map(x => ({
    ...x.card,
    copies: x.qty,
    effect: x.card.type === 'spell' ? 'dmg_2' : (x.card.type === 'gear' ? 'gear_plus_2' : undefined)
  }));

  const customDeckObj = {
    id: 'custom_deck',
    name: `⭐ ${customName}`,
    emoji: '⭐',
    domains: ['fury', 'mind'],
    description: 'Bộ bài do bạn tự xây dựng từ 1.408 lá bài thật.',
    legend: baseDeck.legend,
    champion: baseDeck.champion,
    cards: customCards
  };

  const existingIdx = STARTER_DECKS.findIndex(d => d.id === 'custom_deck');
  if (existingIdx !== -1) STARTER_DECKS[existingIdx] = customDeckObj;
  else STARTER_DECKS.push(customDeckObj);

  STATE.lobbyP1Deck = 'custom_deck';
  renderLobbyPills();
  startGame('custom_deck', STATE.lobbyP2Deck, 'ai');
}
