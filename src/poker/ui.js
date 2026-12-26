import { formatCardText, SUIT_META } from './cards.js';
import { getDefaultWsUrl } from './network.js';

function injectStyles() {
  if (document.getElementById('poker-ui-style')) return;
  const style = document.createElement('style');
  style.id = 'poker-ui-style';
  style.textContent = `
    #poker-prompt {
      position: fixed;
      bottom: 34px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 18px;
      border-radius: 999px;
      background: rgba(15, 22, 18, 0.84);
      border: 1px solid rgba(253, 224, 71, 0.55);
      color: #f8fafc;
      font: 600 13px/1.2 system-ui, sans-serif;
      display: none;
      z-index: 15;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0,0,0,0.35);
    }
    #poker-overlay {
      position: fixed;
      inset: 0;
      display: none;
      flex-direction: column;
      justify-content: space-between;
      padding: 14px;
      pointer-events: none;
      z-index: 20;
      font-family: system-ui, -apple-system, sans-serif;
      color: #f1f5f9;
    }
    #poker-overlay.open {
      display: flex;
    }
    .pk-panel {
      pointer-events: auto;
      background: rgba(14, 19, 17, 0.84);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 12px;
      backdrop-filter: blur(8px);
      box-shadow: 0 10px 28px rgba(0,0,0,0.35);
    }
    .pk-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      flex-wrap: wrap;
    }
    .pk-badges {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 13px;
    }
    .pk-pill {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      font-weight: 600;
    }
    .pk-pill.gold {
      background: rgba(250, 204, 21, 0.16);
      color: #fde047;
      border: 1px solid rgba(250, 204, 21, 0.35);
    }
    .pk-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 6px;
      background: #ef4444;
    }
    .pk-dot.on { background: #22c55e; }
    .pk-btn {
      border: 1px solid rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.1);
      color: #f8fafc;
      border-radius: 8px;
      padding: 7px 12px;
      font: 600 12px/1 system-ui, sans-serif;
      cursor: pointer;
      transition: background 0.15s, transform 0.08s;
    }
    .pk-btn:hover:not(:disabled) { background: rgba(255,255,255,0.2); }
    .pk-btn:active:not(:disabled) { transform: scale(0.97); }
    .pk-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .pk-btn.primary { background: #16a34a; border-color: #22c55e; }
    .pk-btn.primary:hover:not(:disabled) { background: #15803d; }
    .pk-btn.warn { background: #b45309; border-color: #f59e0b; }
    .pk-btn.danger { background: #b91c1c; border-color: #ef4444; }
    .pk-lobby {
      position: fixed;
      top: 64px;
      right: 14px;
      width: min(320px, calc(100vw - 28px));
      padding: 14px;
      display: none;
      flex-direction: column;
      gap: 9px;
      z-index: 25;
    }
    .pk-lobby.open { display: flex; }
    .pk-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      color: #cbd5e1;
    }
    .pk-input {
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.2);
      color: #f8fafc;
      border-radius: 8px;
      padding: 7px 10px;
      font: 500 13px/1.2 system-ui, sans-serif;
      outline: none;
    }
    .pk-input:focus { border-color: #4ade80; }
    .pk-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .pk-error {
      color: #fca5a5;
      font-size: 12px;
      min-height: 15px;
    }
    .pk-bottom {
      display: grid;
      grid-template-columns: minmax(190px, 1fr) minmax(260px, 1.8fr) minmax(210px, 1fr);
      gap: 10px;
      align-items: end;
    }
    @media (max-width: 820px) {
      .pk-bottom { grid-template-columns: 1fr; }
    }
    .pk-cardbox {
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pk-cards-row {
      display: flex;
      gap: 6px;
      align-items: center;
      min-height: 54px;
    }
    .pk-card {
      width: 38px;
      height: 54px;
      border-radius: 6px;
      background: #fcfbf7;
      border: 1px solid #cbd5e1;
      display: flex;
      align-items: center;
      justify-content: center;
      font: 700 15px/1 system-ui, sans-serif;
      box-shadow: 0 3px 8px rgba(0,0,0,0.3);
    }
    .pk-card.back {
      background: linear-gradient(135deg, #991b1b, #7f1d1d);
      border-color: #fde68a;
      color: #fde68a;
      font-size: 12px;
    }
    .pk-status {
      font-size: 13px;
      color: #e2e8f0;
      font-weight: 600;
    }
    .pk-chat-log {
      height: 76px;
      overflow-y: auto;
      font-size: 11.5px;
      line-height: 1.35;
      color: #e2e8f0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
  `;
  document.head.appendChild(style);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCardNode(card) {
  if (!card) return el('div', 'pk-card back', '★');
  const node = el('div', 'pk-card', formatCardText(card));
  const suit = SUIT_META[card.s];
  node.style.color = suit ? suit.color : '#111827';
  return node;
}

const STAGE_LABEL = {
  waiting: 'Menunggu',
  preflop: 'Pre-Flop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Showdown',
};

export function createPokerUI(callbacks) {
  injectStyles();

  const prompt = el('div', '', 'Tekan E — Duduk di Meja Poker');
  prompt.id = 'poker-prompt';
  document.body.appendChild(prompt);

  const overlay = el('div', '');
  overlay.id = 'poker-overlay';

  // TOP BAR
  const topBar = el('div', 'pk-panel pk-top');
  const badges = el('div', 'pk-badges');
  const statusPill = el('span', 'pk-pill');
  const connDot = el('span', 'pk-dot');
  const connText = el('span', '', 'Terputus');
  statusPill.append(connDot, connText);
  const roomPill = el('span', 'pk-pill', 'Room: -');
  const stagePill = el('span', 'pk-pill', 'Menunggu');
  const potPill = el('span', 'pk-pill gold', 'Pot: 0');
  badges.append(statusPill, roomPill, stagePill, potPill);

  const topActions = el('div', 'pk-row');
  const toggleLobbyBtn = el('button', 'pk-btn', 'Lobby / Koneksi');
  const standBtn = el('button', 'pk-btn danger', 'Berdiri (Q)');
  topActions.append(toggleLobbyBtn, standBtn);
  topBar.append(badges, topActions);

  // LOBBY DRAWER
  const lobby = el('div', 'pk-panel pk-lobby open');
  const nameInput = el('input', 'pk-input');
  nameInput.maxLength = 16;
  nameInput.placeholder = 'Contoh: Rafi';
  nameInput.value = 'AnakKos';

  const roomInput = el('input', 'pk-input');
  roomInput.maxLength = 8;
  roomInput.value = 'KOS1';
  roomInput.placeholder = 'KOS1';

  const urlInput = el('input', 'pk-input');
  urlInput.value = getDefaultWsUrl();
  urlInput.placeholder = 'ws://localhost:8080';

  const makeField = (labelText, input) => {
    const f = el('label', 'pk-field', labelText);
    f.appendChild(input);
    return f;
  };

  const connectBtn = el('button', 'pk-btn primary', 'Hubungkan & Duduk');
  const disconnectBtn = el('button', 'pk-btn', 'Putuskan');
  const addBotBtn = el('button', 'pk-btn', '+ Tambah Bot');
  const removeBotsBtn = el('button', 'pk-btn', 'Hapus Bot');
  const errBox = el('div', 'pk-error', '');

  const row1 = el('div', 'pk-row');
  row1.append(connectBtn, disconnectBtn);
  const row2 = el('div', 'pk-row');
  row2.append(addBotBtn, removeBotsBtn);

  lobby.append(
    el('div', 'pk-status', 'Koneksi Meja Poker'),
    makeField('Nama Pemain', nameInput),
    makeField('Kode Room', roomInput),
    makeField('Server WebSocket (ws:// atau wss://)', urlInput),
    row1,
    row2,
    errBox
  );

  // BOTTOM DOCK
  const bottom = el('div', 'pk-bottom');

  // Kiri: Kartu tangan sendiri
  const myCardBox = el('div', 'pk-panel pk-cardbox');
  const myTitle = el('div', 'pk-status', 'Kursi: Belum duduk');
  const myCardsRow = el('div', 'pk-cards-row');
  const myHandLabel = el('div', '', '');
  myHandLabel.style.fontSize = '12px';
  myHandLabel.style.color = '#fde047';
  myCardBox.append(myTitle, myCardsRow, myHandLabel);

  // Tengah: Kartu komunitas & tombol aksi
  const centerBox = el('div', 'pk-panel pk-cardbox');
  const statusLine = el('div', 'pk-status', 'Hubungkan ke server untuk mulai bermain.');
  const commRow = el('div', 'pk-cards-row');
  const actionRow = el('div', 'pk-row');

  const startBtn = el('button', 'pk-btn primary', 'Mulai Ronde');
  const rebuyBtn = el('button', 'pk-btn warn', 'Rebuy 1000');
  const foldBtn = el('button', 'pk-btn danger', 'Fold');
  const checkCallBtn = el('button', 'pk-btn primary', 'Check');
  const raiseBtn = el('button', 'pk-btn warn', 'Raise');
  const allInBtn = el('button', 'pk-btn', 'All-In');

  const raiseWrap = el('div', 'pk-row');
  const raiseSlider = el('input');
  raiseSlider.type = 'range';
  raiseSlider.style.width = '110px';
  const raiseValText = el('span', 'pk-pill gold', '40');
  raiseWrap.append(raiseSlider, raiseValText);

  actionRow.append(
    startBtn,
    rebuyBtn,
    foldBtn,
    checkCallBtn,
    raiseBtn,
    allInBtn,
    raiseWrap
  );
  centerBox.append(statusLine, commRow, actionRow);

  // Kanan: Mini chat
  const chatBox = el('div', 'pk-panel pk-cardbox');
  const chatLog = el('div', 'pk-chat-log');
  const chatForm = el('form', 'pk-row');
  chatForm.style.flexWrap = 'nowrap';
  const chatInput = el('input', 'pk-input');
  chatInput.style.flex = '1';
  chatInput.style.minWidth = '0';
  chatInput.maxLength = 120;
  chatInput.placeholder = 'Chat meja...';
  const chatSend = el('button', 'pk-btn', 'Kirim');
  chatSend.type = 'submit';
  chatForm.append(chatInput, chatSend);
  chatBox.append(chatLog, chatForm);

  bottom.append(myCardBox, centerBox, chatBox);
  overlay.append(topBar, bottom);
  document.body.append(overlay, lobby);

  let lobbyOpen = true;
  let lastChatLen = 0;

  toggleLobbyBtn.addEventListener('click', () => {
    lobbyOpen = !lobbyOpen;
    lobby.classList.toggle('open', lobbyOpen);
  });

  standBtn.addEventListener('click', () => callbacks.onStand());
  connectBtn.addEventListener('click', () => {
    errBox.textContent = '';
    callbacks.onConnect({
      name: nameInput.value.trim() || 'AnakKos',
      roomCode: roomInput.value.trim().toUpperCase() || 'KOS1',
      url: urlInput.value.trim(),
    });
  });
  disconnectBtn.addEventListener('click', () => callbacks.onDisconnect());
  addBotBtn.addEventListener('click', () => callbacks.onAddBot());
  removeBotsBtn.addEventListener('click', () => callbacks.onRemoveBots());
  startBtn.addEventListener('click', () => callbacks.onStartHand());
  rebuyBtn.addEventListener('click', () => callbacks.onRebuy());
  foldBtn.addEventListener('click', () => callbacks.onAction('fold'));
  checkCallBtn.addEventListener('click', () => {
    callbacks.onAction(checkCallBtn.dataset.mode || 'check');
  });
  raiseBtn.addEventListener('click', () => {
    callbacks.onAction('raise', Number(raiseSlider.value));
  });
  allInBtn.addEventListener('click', () => callbacks.onAction('allin'));

  raiseSlider.addEventListener('input', () => {
    raiseValText.textContent = raiseSlider.value;
    raiseBtn.textContent = `Raise ${raiseSlider.value}`;
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const txt = chatInput.value.trim();
    if (!txt) return;
    callbacks.onChat(txt);
    chatInput.value = '';
  });

  function setPromptVisible(visible) {
    prompt.style.display = visible ? 'block' : 'none';
  }

  function setOpen(open) {
    overlay.classList.toggle('open', open);
    lobby.classList.toggle('open', open && lobbyOpen);
  }

  function setConnectionStatus(connected, text) {
    connDot.classList.toggle('on', connected);
    connText.textContent = text;
    if (connected) {
      lobbyOpen = false;
      lobby.classList.remove('open');
    } else if (overlay.classList.contains('open')) {
      lobbyOpen = true;
      lobby.classList.add('open');
    }
  }

  function setError(message) {
    errBox.textContent = message || '';
  }

  function renderState(state) {
    if (!state) {
      roomPill.textContent = 'Room: -';
      stagePill.textContent = 'Menunggu';
      potPill.textContent = 'Pot: 0';
      statusLine.textContent = 'Hubungkan ke server untuk mulai bermain.';
      myTitle.textContent = 'Kursi: Belum duduk';
      myCardsRow.replaceChildren();
      commRow.replaceChildren();
      myHandLabel.textContent = '';
      [startBtn, rebuyBtn, foldBtn, checkCallBtn, raiseBtn, allInBtn].forEach((b) => {
        b.style.display = 'none';
      });
      raiseWrap.style.display = 'none';
      return;
    }

    roomPill.textContent = `Room: ${state.roomCode}`;
    stagePill.textContent = STAGE_LABEL[state.stage] || state.stage;
    potPill.textContent = `Pot: ${state.pot}`;
    statusLine.textContent = state.statusMessage || '';

    const me = state.mySeat >= 0 ? state.seats[state.mySeat] : null;
    myCardsRow.replaceChildren();
    if (me) {
      myTitle.textContent = `Kursi ${state.mySeat + 1} • ${me.chips} chip`;
      if (me.hand && me.hand.length > 0 && !me.folded) {
        me.hand.forEach((c) => myCardsRow.appendChild(renderCardNode(c)));
      } else if (me.folded) {
        myCardsRow.appendChild(el('span', 'pk-pill', 'Fold'));
      }
      myHandLabel.textContent = me.revealedHandName || me.myBestHand || '';
    } else {
      myTitle.textContent = 'Mode Penonton (Kursi penuh)';
      myHandLabel.textContent = '';
    }

    commRow.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const card = state.community?.[i];
      if (card) commRow.appendChild(renderCardNode(card));
    }

    const canStart = state.stage === 'waiting' && state.seats.filter((s) => s && s.chips > 0).length >= 2;
    startBtn.style.display = canStart ? '' : 'none';
    rebuyBtn.style.display = state.stage === 'waiting' && me && me.chips === 0 ? '' : 'none';

    const info = state.actionInfo;
    if (info) {
      foldBtn.style.display = '';
      checkCallBtn.style.display = '';
      checkCallBtn.dataset.mode = info.canCheck ? 'check' : 'call';
      checkCallBtn.textContent = info.canCheck ? 'Check' : `Call ${info.callAmount}`;
      allInBtn.style.display = '';

      if (info.canRaise) {
        raiseBtn.style.display = '';
        raiseWrap.style.display = 'flex';
        raiseSlider.min = String(info.minRaiseTo);
        raiseSlider.max = String(info.maxRaiseTo);
        raiseSlider.step = '10';
        raiseSlider.value = String(info.minRaiseTo);
        raiseValText.textContent = String(info.minRaiseTo);
        raiseBtn.textContent = `Raise ${info.minRaiseTo}`;
      } else {
        raiseBtn.style.display = 'none';
        raiseWrap.style.display = 'none';
      }
    } else {
      foldBtn.style.display = 'none';
      checkCallBtn.style.display = 'none';
      raiseBtn.style.display = 'none';
      allInBtn.style.display = 'none';
      raiseWrap.style.display = 'none';
    }

    // Update chat log
    const chats = state.chat || [];
    if (chats.length !== lastChatLen || (chats.length > 0 && chatLog.childElementCount === 0)) {
      lastChatLen = chats.length;
      chatLog.replaceChildren();
      for (const msg of chats) {
        const line = el('div', '');
        const sender = el('strong', '', `${msg.sender}: `);
        sender.style.color = msg.sender === 'Sistem' ? '#fde047' : '#86efac';
        line.append(sender, document.createTextNode(msg.text));
        chatLog.appendChild(line);
      }
      chatLog.scrollTop = chatLog.scrollHeight;
    }
  }

  return {
    setPromptVisible,
    setOpen,
    setConnectionStatus,
    setError,
    renderState,
  };
}