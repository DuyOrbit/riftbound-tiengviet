// Riftbound Tiếng Việt — Online 1v1 Multiplayer via PeerJS (WebRTC, không cần server/đăng nhập)

const ONLINE = {
  peer: null,
  conn: null,
  role: null, // 'host' ('player') | 'guest' ('ai')
  roomCode: null,
  connected: false
};

function normalizeRoomId(raw) {
  const clean = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^RIFT/, '');
  return `riftbound-vi-${clean}`;
}

function initOnlineUI() {
  const modal = document.getElementById('onlineModal');
  if (!modal) return;

  document.getElementById('btnCloseOnline').addEventListener('click', () => modal.classList.add('hidden'));
  document.getElementById('btnStartLocalPvP').addEventListener('click', () => {
    modal.classList.add('hidden');
    startGame(STATE.lobbyP1Deck, STATE.lobbyP2Deck, 'pvp');
  });

  document.getElementById('btnCreateOnlineRoom').addEventListener('click', createOnlineRoom);
  document.getElementById('btnJoinOnlineRoom').addEventListener('click', joinOnlineRoom);
  document.getElementById('btnCopyCode').addEventListener('click', () => {
    if (ONLINE.roomCode && navigator.clipboard) {
      navigator.clipboard.writeText(ONLINE.roomCode);
      document.getElementById('hostStatus').textContent = '✅ Đã sao chép mã phòng! Gửi cho bạn bè nhé.';
    }
  });
}

function createOnlineRoom() {
  if (typeof Peer === 'undefined') {
    alert('Không tải được thư viện PeerJS. Hãy kiểm tra kết nối mạng!');
    return;
  }
  const codeNum = Math.floor(1000 + Math.random() * 9000);
  const code = `RIFT-${codeNum}`;
  ONLINE.roomCode = code;
  ONLINE.role = 'host';

  document.getElementById('hostRoomBox').classList.remove('hidden');
  document.getElementById('hostRoomCode').textContent = code;
  document.getElementById('hostStatus').textContent = '⏳ Đang mở phòng...';

  if (ONLINE.peer) ONLINE.peer.destroy();
  ONLINE.peer = new Peer(normalizeRoomId(code));

  ONLINE.peer.on('open', () => {
    document.getElementById('hostStatus').textContent = '🟢 Phòng đã mở! Đang chờ bạn bè nhập mã...';
  });

  ONLINE.peer.on('connection', (conn) => {
    ONLINE.conn = conn;
    ONLINE.connected = true;
    setupOnlineConnection(conn);
    document.getElementById('hostStatus').textContent = '✅ Bạn bè đã kết nối! Đang vào trận...';

    conn.on('open', () => {
      document.getElementById('onlineModal').classList.add('hidden');
      startGame(STATE.lobbyP1Deck, STATE.lobbyP2Deck, 'online');
      setTimeout(() => broadcastOnlineState('🎮 Kết nối Online thành công! Chủ phòng đi trước.'), 350);
    });
  });

  ONLINE.peer.on('error', (err) => {
    document.getElementById('hostStatus').textContent = `❌ Lỗi: ${err.type}`;
  });
}

function joinOnlineRoom() {
  if (typeof Peer === 'undefined') {
    alert('Không tải được thư viện PeerJS. Hãy kiểm tra kết nối mạng!');
    return;
  }
  const raw = document.getElementById('joinRoomInput').value.trim();
  if (!raw) {
    document.getElementById('joinStatus').textContent = '⚠️ Vui lòng nhập mã phòng!';
    return;
  }
  ONLINE.role = 'guest';
  document.getElementById('joinStatus').textContent = '⏳ Đang kết nối tới phòng...';

  if (ONLINE.peer) ONLINE.peer.destroy();
  ONLINE.peer = new Peer();

  ONLINE.peer.on('open', () => {
    const conn = ONLINE.peer.connect(normalizeRoomId(raw), { reliable: true });
    ONLINE.conn = conn;
    setupOnlineConnection(conn);

    conn.on('open', () => {
      ONLINE.connected = true;
      document.getElementById('joinStatus').textContent = '✅ Đã kết nối! Đang chờ Chủ phòng bắt đầu...';
      document.getElementById('onlineModal').classList.add('hidden');
      document.getElementById('lobbyScreen').classList.add('hidden');
      document.getElementById('modeBadge').textContent = '🌐 Online 1v1 (Khách)';
    });
  });

  ONLINE.peer.on('error', (err) => {
    document.getElementById('joinStatus').textContent = `❌ Không tìm thấy phòng (${err.type}). Kiểm tra lại mã nhé!`;
  });
}

function setupOnlineConnection(conn) {
  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'SYNC_STATE') {
      STATE.mode = 'online';
      STATE.winPoints = msg.state.winPoints;
      STATE.turn = msg.state.turn;
      STATE.activePlayer = msg.state.activePlayer;
      STATE.phase = msg.state.phase;
      STATE.gameOver = msg.state.gameOver;
      STATE.player = msg.state.player;
      STATE.ai = msg.state.ai;
      STATE.battlefields = msg.state.battlefields;
      STATE.selectedUnitUid = null;
      STATE.pendingCardTarget = null;
      if (msg.logText) addLog(msg.logText, 'log-score');
      render();
      checkWin();
    } else if (msg.type === 'CHAT') {
      if (typeof appendChatMessage === 'function') appendChatMessage(msg.sender, msg.text);
    }
  });

  conn.on('close', () => {
    ONLINE.connected = false;
    addLog('⚠️ Kết nối Online với bạn bè đã bị ngắt.', 'log-combat');
    setCoach('⚠️ Bạn bè đã thoát phòng hoặc mất kết nối.');
  });
}

function broadcastOnlineState(logText = '') {
  if (STATE.mode !== 'online' || !ONLINE.connected || !ONLINE.conn) return;
  try {
    ONLINE.conn.send({
      type: 'SYNC_STATE',
      logText,
      state: {
        winPoints: STATE.winPoints,
        turn: STATE.turn,
        activePlayer: STATE.activePlayer,
        phase: STATE.phase,
        gameOver: STATE.gameOver,
        player: STATE.player,
        ai: STATE.ai,
        battlefields: STATE.battlefields
      }
    });
  } catch (e) {}
}
