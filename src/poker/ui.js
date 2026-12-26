import { formatCardText, SUIT_META } from './cards.js';
import { getDefaultWsUrl } from './network.js';

export const EMOTE_LIST = ['😂', '🔥', '👏', '😱', '😭', '😎'];

function injectStyles() {
  if (document.getElementById('poker-ui-style')) return;
  const style = document.createElement('style');
  style.id = 'poker-ui-style';
  style.textContent = `
    #poker-prompt {
      position: fixed;
      bottom: 108px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      border-radius: 999px;
      background: rgba(15, 22, 18, 0.92);
      border: 1.5px solid rgba(253, 224, 71, 0.75);
      color: #f8fafc;
      font: 700 13px/1.2 system-ui, sans-serif;
      display: none;
      z-index: 16;
      pointer-events: auto;
      cursor: pointer;
      touch-action: manipulation;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    #pk-turn-vignette {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 18;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    #pk-turn-vignette.active {
      opacity: 1;
      animation: pkEdgePulse 1.5s ease-in-out infinite;
    }
    #pk-turn-vignette.active.urgent {
      animation: pkEdgeUrgent 0.55s ease-in-out infinite;
    }
    @keyframes pkEdgePulse {
      0%, 100% { box-shadow: inset 0 0 70px rgba(250, 204, 21, 0.28), inset 0 0 20px rgba(74, 222, 128, 0.22); }
      50% { box-shadow: inset 0 0 115px rgba(250, 204, 21, 0.56), inset 0 0 38px rgba(74, 222, 128, 0.42); }
    }
    @keyframes pkEdgeUrgent {
      0%, 100% { box-shadow: inset 0 0 80px rgba(239, 68, 68, 0.34), inset 0 0 22px rgba(251, 146, 60, 0.28); }
      50% { box-shadow: inset 0 0 135px rgba(239, 68, 68, 0.68), inset 0 0 42px rgba(251, 146, 60, 0.5); }
    }
    #pk-turn-banner {
      position: fixed;
      top: 118px;
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      min-width: 260px;
      border-radius: 14px;
      overflow: hidden;
      background: linear-gradient(135deg, rgba(20, 83, 45, 0.96), rgba(14, 52, 32, 0.96));
      border: 2px solid #fde047;
      color: #fef08a;
      font: 800 13.5px/1.2 system-ui, sans-serif;
      letter-spacing: 0.3px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.48), 0 0 22px rgba(250, 204, 21, 0.32);
      z-index: 26;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
    }
    #pk-turn-banner.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
    #pk-turn-banner.warn {
      border-color: #fb923c;
      background: linear-gradient(135deg, rgba(124, 45, 18, 0.96), rgba(92, 33, 12, 0.96));
    }
    #pk-turn-banner.urgent {
      border-color: #ef4444;
      background: linear-gradient(135deg, rgba(153, 27, 27, 0.96), rgba(127, 29, 29, 0.96));
      box-shadow: 0 10px 32px rgba(0,0,0,0.55), 0 0 28px rgba(239, 68, 68, 0.6);
    }
    #pk-turn-banner.win {
      background: linear-gradient(135deg, rgba(146, 64, 14, 0.96), rgba(120, 53, 15, 0.96));
      border-color: #fde047;
      color: #fef9c3;
    }
    .pk-banner-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 9px 16px;
    }
    .pk-banner-timer {
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.36);
      color: #fff;
      font: 800 12.5px/1.2 ui-monospace, monospace;
      white-space: nowrap;
    }
    .pk-timer-track {
      height: 4px;
      width: 100%;
      background: rgba(255, 255, 255, 0.16);
    }
    .pk-timer-fill {
      height: 100%;
      width: 100%;
      background: #fde047;
      transition: width 0.12s linear, background-color 0.2s ease;
    }
    #poker-overlay {
      position: fixed;
      inset: 0;
      display: none;
      flex-direction: column;
      justify-content: space-between;
      padding: 12px;
      pointer-events: none;
      z-index: 20;
      font-family: system-ui, -apple-system, sans-serif;
      color: #f1f5f9;
    }
    #poker-overlay.open { display: flex; }
    .pk-top-wrap {
      display: flex;
      flex-direction: column;
      gap: 8px;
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
      gap: 8px;
      padding: 7px 11px;
      flex-wrap: wrap;
    }
    .pk-badges {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
      font-size: 12.5px;
    }
    .pk-seats-bar {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
      pointer-events: none;
    }
    .pk-seat-chip {
      pointer-events: auto;
      min-width: 132px;
      padding: 6px 10px;
      border-radius: 10px;
      background: rgba(14, 19, 17, 0.78);
      border: 1px solid rgba(255,255,255,0.14);
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 11.5px;
      backdrop-filter: blur(6px);
      transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
    }
    .pk-seat-chip.turn {
      border-color: #fde047;
      background: rgba(20, 83, 45, 0.88);
      box-shadow: 0 0 18px rgba(250, 204, 21, 0.45);
      transform: translateY(-2px);
    }
    .pk-seat-chip.turn.urgent {
      border-color: #ef4444;
      background: rgba(127, 29, 29, 0.9);
      box-shadow: 0 0 20px rgba(239, 68, 68, 0.55);
    }
    .pk-seat-chip.winner {
      border-color: #4ade80;
      background: rgba(120, 53, 15, 0.9);
      box-shadow: 0 0 18px rgba(74, 222, 128, 0.45);
    }
    .pk-seat-chip.folded { opacity: 0.52; }
    .pk-seat-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-weight: 700;
    }
    .pk-seat-meta {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .pk-dealer {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 999px;
      background: #f8fafc;
      color: #0f172a;
      font-size: 10px;
      font-weight: 800;
    }
    .pk-seat-timer {
      font: 800 10.5px/1 ui-monospace, monospace;
      padding: 2px 5px;
      border-radius: 999px;
      background: rgba(0,0,0,0.45);
      color: #fde047;
    }
    .pk-seat-emote {
      font-size: 14px;
      line-height: 1;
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
      padding: 7px 11px;
      font: 600 12px/1 system-ui, sans-serif;
      cursor: pointer;
      transition: background 0.15s, transform 0.08s;
    }
    .pk-btn:hover:not(:disabled) { background: rgba(255,255,255,0.22); }
    .pk-btn:active:not(:disabled) { transform: scale(0.97); }
    .pk-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .pk-btn.primary { background: #16a34a; border-color: #22c55e; }
    .pk-btn.primary:hover:not(:disabled) { background: #15803d; }
    .pk-btn.warn { background: #b45309; border-color: #f59e0b; }
    .pk-btn.danger { background: #b91c1c; border-color: #ef4444; }
    .pk-btn.off { opacity: 0.55; }
    .pk-audio {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .pk-vol {
      width: 68px;
      accent-color: #fde047;
      cursor: pointer;
    }
    .pk-lobby {
      position: fixed;
      top: 64px;
      right: 12px;
      width: min(320px, calc(100vw - 24px));
      padding: 14px;
      display: none;
      flex-direction: column;
      gap: 9px;
      z-index: 28;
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
    .pk-error { color: #fca5a5; font-size: 12px; min-height: 15px; }
    .pk-bottom-wrap {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pk-emote-bar {
      align-self: center;
      pointer-events: auto;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      background: rgba(14, 19, 17, 0.8);
      border: 1px solid rgba(255,255,255,0.16);
      backdrop-filter: blur(8px);
    }
    .pk-emote-bar.show { display: flex; }
    .pk-emote-bar.cooldown { opacity: 0.55; }
    .pk-emote-btn {
      position: relative;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.07);
      border-radius: 999px;
      width: 34px;
      height: 34px;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.12s, background 0.12s;
    }
    .pk-emote-btn:hover { transform: scale(1.14); background: rgba(255,255,255,0.2); }
    .pk-emote-key {
      position: absolute;
      bottom: -3px;
      right: -2px;
      font: 700 8.5px/1 system-ui, sans-serif;
      background: rgba(0,0,0,0.75);
      color: #fde047;
      padding: 1px 3px;
      border-radius: 4px;
    }
    .pk-bottom {
      display: grid;
      grid-template-columns: minmax(190px, 1fr) minmax(270px, 1.8fr) minmax(210px, 1fr);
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
      gap: 7px;
    }
    .pk-cards-row {
      display: flex;
      gap: 6px;
      align-items: center;
      min-height: 54px;
    }
    .pk-card {
      width: 39px;
      height: 55px;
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
    .pk-status { font-size: 13px; color: #e2e8f0; font-weight: 600; }
    .pk-hint { font-size: 11px; color: #94a3b8; }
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
    .pk-prank-bar {
      align-self: center;
      pointer-events: auto;
      display: none;
      align-items: center;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 14px;
      background: rgba(18, 24, 22, 0.92);
      border: 1.5px solid rgba(253, 224, 71, 0.65);
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
      font-size: 12px;
    }
    .pk-prank-bar.show { display: flex; }
    .pk-prank-bar.cooldown { opacity: 0.55; pointer-events: none; }
    .pk-target-btn {
      border: 1px solid rgba(255,255,255,0.22);
      background: rgba(255,255,255,0.08);
      color: #f8fafc;
      border-radius: 999px;
      padding: 4px 10px;
      font: 600 11.5px/1 system-ui, sans-serif;
      cursor: pointer;
    }
    .pk-target-btn.active {
      background: #fde047;
      color: #0f172a;
      border-color: #fef08a;
    }
    .pk-pee-btn {
    border: 1.5px solid rgba(56, 189, 248, 0.72);
    background: linear-gradient(135deg, rgba(14, 116, 144, 0.92), rgba(3, 105, 161, 0.92));
    color: #e0f2fe;
    border-radius: 999px;
    padding: 6px 12px;
    font: 700 12px/1 system-ui, sans-serif;
    cursor: pointer;
    white-space: nowrap;
    transition: transform 0.12s, filter 0.12s;
  }
  .pk-pee-btn:hover { transform: scale(1.06); filter: brightness(1.12); }
  .pk-pee-btn.cooldown { opacity: 0.5; pointer-events: none; }
  @media (max-width: 820px) {
      #poker-overlay { padding: 6px; }
      .pk-top { padding: 5px 8px; gap: 5px; }
      .pk-badges { font-size: 11px; gap: 4px; }
      .pk-pill { padding: 3px 7px; }
      .pk-btn { padding: 6px 8px; font-size: 11px; }
      .pk-vol { width: 48px; }
      .pk-seats-bar {
        flex-wrap: nowrap;
        overflow-x: auto;
        justify-content: flex-start;
        padding-bottom: 2px;
        -webkit-overflow-scrolling: touch;
      }
      .pk-seat-chip { min-width: 112px; flex: 0 0 auto; padding: 4px 8px; font-size: 10.5px; }
      #pk-turn-banner { top: 96px; min-width: 210px; font-size: 12px; }
      .pk-emote-bar { max-width: 100%; overflow-x: auto; padding: 4px 8px; }
      .pk-emote-btn { width: 30px; height: 30px; font-size: 15px; flex: 0 0 auto; }
      .pk-bottom { grid-template-columns: 1fr 1fr; gap: 6px; }
      .pk-bottom > :nth-child(2) { grid-column: 1 / -1; order: -1; }
      .pk-cardbox { padding: 7px 8px; gap: 4px; }
      .pk-cards-row { min-height: 40px; gap: 4px; }
      .pk-card { width: 30px; height: 42px; font-size: 12px; }
      .pk-chat-log { height: 42px; font-size: 10.5px; }
      .pk-input { font-size: 16px; padding: 5px 8px; }
      .pk-hint { display: none !important; }
    }
    @media (max-height: 500px) and (pointer: coarse) {
      .pk-bottom { grid-template-columns: minmax(120px, 0.85fr) minmax(240px, 2fr) minmax(140px, 1fr); }
      .pk-bottom > :nth-child(2) { grid-column: auto; order: 0; }
      .pk-chat-log { height: 36px; }
      #pk-turn-banner { top: 76px; }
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

export function createPokerUI(callbacks, initialAudio = { bgm: true, sfx: true, volume: 0.55 }) {
  injectStyles();

  
 const prompt = el('div', '', 'Tekan E / Ketuk — Duduk Lesehan Main Poker');
  prompt.id = 'poker-prompt';
  prompt.addEventListener('click', () => callbacks.onPromptClick?.());
  document.body.appendChild(prompt);

  const vignette = el('div', '');
  vignette.id = 'pk-turn-vignette';
  document.body.appendChild(vignette);

  // BANNER GILIRAN + COUNTDOWN + PROGRESS BAR
  const banner = el('div', '');
  banner.id = 'pk-turn-banner';
  const bannerRow = el('div', 'pk-banner-row');
  const bannerText = el('span', '', '');
  const bannerTimer = el('span', 'pk-banner-timer', '⏱ 25s');
  bannerRow.append(bannerText, bannerTimer);
  const timerTrack = el('div', 'pk-timer-track');
  const timerFill = el('div', 'pk-timer-fill');
  timerTrack.appendChild(timerFill);
  banner.append(bannerRow, timerTrack);
  document.body.appendChild(banner);

  const overlay = el('div', '');
  overlay.id = 'poker-overlay';

  // TOP WRAP
  const topWrap = el('div', 'pk-top-wrap');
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
  const audioWrap = el('div', 'pk-audio');
  const bgmBtn = el('button', `pk-btn${initialAudio.bgm ? '' : ' off'}`, initialAudio.bgm ? '🎵 Musik ON' : '🎵 Musik OFF');
  const sfxBtn = el('button', `pk-btn${initialAudio.sfx ? '' : ' off'}`, initialAudio.sfx ? '🔊 SFX ON' : '🔇 SFX OFF');
  const volSlider = el('input', 'pk-vol');
  volSlider.type = 'range';
  volSlider.min = '0';
  volSlider.max = '1';
  volSlider.step = '0.05';
  volSlider.value = String(initialAudio.volume);
  volSlider.title = 'Volume Audio';
  audioWrap.append(bgmBtn, sfxBtn, volSlider);

  const toggleLobbyBtn = el('button', 'pk-btn', 'Lobby');
  const standBtn = el('button', 'pk-btn danger', 'Berdiri (Q)');
  topActions.append(audioWrap, toggleLobbyBtn, standBtn);
  topBar.append(badges, topActions);

  const seatsBar = el('div', 'pk-seats-bar');
  topWrap.append(topBar, seatsBar);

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
  urlInput.placeholder = 'wss://...up.railway.app';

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
    el('div', 'pk-status', 'Koneksi Lesehan Poker'),
    makeField('Nama Pemain', nameInput),
    makeField('Kode Room', roomInput),
    makeField('Server WebSocket (ws:// atau wss://)', urlInput),
    row1,
    row2,
    errBox
  );

  // BOTTOM WRAP (Emote bar + Dock)
  const bottomWrap = el('div', 'pk-bottom-wrap');

  const PRANK_ACTIONS = [
  { id: 'gallon', label: '🪣 Getok Galon' },
  { id: 'sandal', label: '🩴 Lempar Sandal' },
  { id: 'water', label: '💦 Guyur Air' },
  { id: 'pee', label: '🎯 Kencing ke Target' },
];

  const prankBar = el('div', 'pk-prank-bar');
  const prankTitle = el('span', '', 'Pilih target:');
  prankTitle.style.color = '#fde047';
  prankTitle.style.fontWeight = '700';
  const prankTargets = el('div', 'pk-row');
  const prankBtns = el('div', 'pk-row');
  let selectedTargetSeat = -1;

  PRANK_ACTIONS.forEach((act) => {
    const b = el('button', 'pk-btn warn', act.label);
    b.addEventListener('click', () => {
      if (selectedTargetSeat < 0) return;
      callbacks.onPrank({ targetSeat: selectedTargetSeat, prank: act.id });
    });
    prankBtns.appendChild(b);
  });

  prankBar.append(prankTitle, prankTargets, prankBtns);

  const emoteBar = el('div', 'pk-emote-bar');
  EMOTE_LIST.forEach((emoji, idx) => {
    const btn = el('button', 'pk-emote-btn', emoji);
    btn.title = `Emote ${emoji} (tombol ${idx + 1})`;
    btn.appendChild(el('span', 'pk-emote-key', String(idx + 1)));
    btn.addEventListener('click', () => callbacks.onEmote(emoji));
    emoteBar.appendChild(btn);
  });

  const bottom = el('div', 'pk-bottom');
  const quickPeeBtn = el('button', 'pk-pee-btn', '💦 Kencing');
    quickPeeBtn.title = 'Kencing ke lawan seberang / lantai';
    quickPeeBtn.addEventListener('click', () => callbacks.onQuickPee());
    emoteBar.appendChild(quickPeeBtn);
  const myCardBox = el('div', 'pk-panel pk-cardbox');
  const myTitle = el('div', 'pk-status', 'Kursi: Belum duduk');
  const myCardsRow = el('div', 'pk-cards-row');
  const myHandLabel = el('div', '', '');
  myHandLabel.style.fontSize = '12px';
  myHandLabel.style.color = '#fde047';
  myCardBox.append(myTitle, myCardsRow, myHandLabel);

  const centerBox = el('div', 'pk-panel pk-cardbox');
  const statusLine = el('div', 'pk-status', 'Hubungkan ke server untuk mulai bermain.');
  const commRow = el('div', 'pk-cards-row');
  const actionRow = el('div', 'pk-row');
  const keyHint = el('div', 'pk-hint', 'Shortcut: F Fold • C/Spasi Check-Call • R Raise • A All-In • 1–6 Emote • M Musik');

  const startBtn = el('button', 'pk-btn primary', 'Mulai Ronde');
  const rebuyBtn = el('button', 'pk-btn warn', 'Rebuy 1000');
  const foldBtn = el('button', 'pk-btn danger', 'Fold [F]');
  const checkCallBtn = el('button', 'pk-btn primary', 'Check [C]');
  const raiseBtn = el('button', 'pk-btn warn', 'Raise [R]');
  const allInBtn = el('button', 'pk-btn', 'All-In [A]');

  const raiseWrap = el('div', 'pk-row');
  const raiseSlider = el('input');
  raiseSlider.type = 'range';
  raiseSlider.style.width = '110px';
  const raiseValText = el('span', 'pk-pill gold', '40');
  raiseWrap.append(raiseSlider, raiseValText);

  actionRow.append(startBtn, rebuyBtn, foldBtn, checkCallBtn, raiseBtn, allInBtn, raiseWrap);
  centerBox.append(statusLine, commRow, actionRow, keyHint);

  const chatBox = el('div', 'pk-panel pk-cardbox');
  const chatLog = el('div', 'pk-chat-log');
  const chatForm = el('form', 'pk-row');
  chatForm.style.flexWrap = 'nowrap';
  const chatInput = el('input', 'pk-input');
  chatInput.style.flex = '1';
  chatInput.style.minWidth = '0';
  chatInput.maxLength = 120;
  chatInput.placeholder = 'Chat lesehan...';
  const chatSend = el('button', 'pk-btn', 'Kirim');
  chatSend.type = 'submit';
  chatForm.append(chatInput, chatSend);
  chatBox.append(chatLog, chatForm);

  bottom.append(myCardBox, centerBox, chatBox);
  bottomWrap.append(prankBar, emoteBar, bottom);
  overlay.append(topWrap, bottomWrap);
  document.body.append(overlay, lobby);

  let lobbyOpen = true;
  let lastChatLen = 0;
  let titleInterval = null;
  let titleToggle = false;
  let isMyTurnFlag = false;
  const seatTimerEls = new Map();
  const seatEmoteEls = new Map();
  const seatEmoteToasts = new Map();
  const baseTitle = document.title;

  function setTabTurnFlash(active) {
    if (active && !titleInterval) {
      titleInterval = setInterval(() => {
        titleToggle = !titleToggle;
        document.title = titleToggle ? '🔔 GILIRAN KAMU! — Poker Kos' : baseTitle;
      }, 900);
    } else if (!active && titleInterval) {
      clearInterval(titleInterval);
      titleInterval = null;
      document.title = baseTitle;
    }
  }

  function syncAudioButtons(s) {
    bgmBtn.textContent = s.bgm ? '🎵 Musik ON' : '🎵 Musik OFF';
    bgmBtn.classList.toggle('off', !s.bgm);
    sfxBtn.textContent = s.sfx ? '🔊 SFX ON' : '🔇 SFX OFF';
    sfxBtn.classList.toggle('off', !s.sfx);
    volSlider.value = String(s.volume);
  }

  bgmBtn.addEventListener('click', () => {
    const on = callbacks.onToggleBgm();
    bgmBtn.textContent = on ? '🎵 Musik ON' : '🎵 Musik OFF';
    bgmBtn.classList.toggle('off', !on);
  });
  sfxBtn.addEventListener('click', () => {
    const on = callbacks.onToggleSfx();
    sfxBtn.textContent = on ? '🔊 SFX ON' : '🔇 SFX OFF';
    sfxBtn.classList.toggle('off', !on);
  });
  volSlider.addEventListener('input', () => {
    callbacks.onVolumeChange(Number(volSlider.value));
  });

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
    raiseBtn.textContent = `Raise ${raiseSlider.value} [R]`;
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
    if (!open) {
      vignette.classList.remove('active', 'urgent');
      banner.classList.remove('show', 'warn', 'urgent');
      setTabTurnFlash(false);
    }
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

  function setEmoteCooldown(active) {
    emoteBar.classList.toggle('cooldown', active);
  }

  function setPrankCooldown(active) {
  prankBar.classList.toggle('cooldown', active);
  quickPeeBtn.classList.toggle('cooldown', active);
}

  function showSeatEmote(seatIdx, emoji) {
    seatEmoteToasts.set(seatIdx, { emoji, until: Date.now() + 2600 });
    const node = seatEmoteEls.get(seatIdx);
    if (node) node.textContent = emoji;
  }

  function setTurnTimer(seatIdx, remainingSec, totalSec) {
    const now = Date.now();
    // Bersihkan emoji badge kursi yang sudah lewat 2.6 detik
    for (const [sIdx, info] of seatEmoteToasts.entries()) {
      if (now >= info.until) {
        seatEmoteToasts.delete(sIdx);
        const em = seatEmoteEls.get(sIdx);
        if (em) em.textContent = '';
      }
    }

    const active = seatIdx >= 0 && remainingSec !== null && totalSec > 0;
    const pct = active ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
    const secText = active ? `${Math.ceil(remainingSec)}s` : '';
    const isWarn = active && remainingSec <= 10 && remainingSec > 5;
    const isUrgent = active && remainingSec <= 5;

    for (const [sIdx, ref] of seatTimerEls.entries()) {
      if (active && sIdx === seatIdx) {
        ref.el.textContent = secText;
        ref.el.style.display = 'inline-block';
        ref.el.style.color = isUrgent ? '#fca5a5' : isWarn ? '#fdba74' : '#fde047';
        ref.chipEl.classList.toggle('urgent', isUrgent);
      } else {
        ref.el.style.display = 'none';
        ref.chipEl.classList.remove('urgent');
      }
    }

    if (isMyTurnFlag && active) {
      bannerTimer.style.display = 'inline-block';
      bannerTimer.textContent = `⏱ ${Math.ceil(remainingSec)}s`;
      timerTrack.style.display = 'block';
      timerFill.style.width = `${pct * 100}%`;
      timerFill.style.backgroundColor = isUrgent ? '#ef4444' : isWarn ? '#fb923c' : '#fde047';
      banner.classList.toggle('warn', isWarn);
      banner.classList.toggle('urgent', isUrgent);
      vignette.classList.toggle('urgent', isUrgent);
    } else if (!isMyTurnFlag) {
      bannerTimer.style.display = 'none';
      timerTrack.style.display = 'none';
      banner.classList.remove('warn', 'urgent');
      vignette.classList.remove('urgent');
    }
  }

  function renderState(state) {
    seatTimerEls.clear();
    seatEmoteEls.clear();
    

    if (!state) {
      isMyTurnFlag = false;
      roomPill.textContent = 'Room: -';
      stagePill.textContent = 'Menunggu';
      potPill.textContent = 'Pot: 0';
      statusLine.textContent = 'Hubungkan ke server untuk mulai bermain.';
      myTitle.textContent = 'Kursi: Belum duduk';
      myCardsRow.replaceChildren();
      commRow.replaceChildren();
      seatsBar.replaceChildren();
      myHandLabel.textContent = '';
      emoteBar.classList.remove('show');
      vignette.classList.remove('active', 'urgent');
      banner.classList.remove('show', 'warn', 'urgent', 'win');
      prankBar.classList.remove('show');
      setTabTurnFlash(false);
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

    const winnerSet = new Set((state.winners || []).map((w) => w.seatIndex));
    const now = Date.now();
    seatsBar.replaceChildren();
    (state.seats || []).forEach((p, idx) => {
      if (!p) return;
      const isTurn = state.turnSeat === idx && state.stage !== 'waiting' && state.stage !== 'showdown';
      const isWinner = state.stage === 'showdown' && winnerSet.has(idx);
      const chip = el('div', `pk-seat-chip${isTurn ? ' turn' : ''}${isWinner ? ' winner' : ''}${p.folded ? ' folded' : ''}`);
      const head = el('div', 'pk-seat-head');
      const label = idx === state.mySeat ? `${p.name} (Kamu)` : p.name;
      head.appendChild(el('span', '', label));

      const meta = el('div', 'pk-seat-meta');
      const emToast = seatEmoteToasts.get(idx);
      const emSpan = el('span', 'pk-seat-emote', emToast && now < emToast.until ? emToast.emoji : '');
      seatEmoteEls.set(idx, emSpan);
      const timerSpan = el('span', 'pk-seat-timer', '');
      timerSpan.style.display = 'none';
      seatTimerEls.set(idx, { el: timerSpan, chipEl: chip });
      meta.append(emSpan, timerSpan);
      if (idx === state.dealerSeat) meta.appendChild(el('span', 'pk-dealer', 'D'));
      head.appendChild(meta);

      const sub = el('div', '', `${p.chips} chip${isWinner ? ' • 🏆' : isTurn ? ' • Giliran' : p.lastAction ? ` • ${p.lastAction}` : ''}`);
      sub.style.color = isWinner ? '#fef08a' : isTurn ? '#fde047' : '#cbd5e1';
      chip.append(head, sub);
      seatsBar.appendChild(chip);
    });

    const me = state.mySeat >= 0 ? state.seats[state.mySeat] : null;
    emoteBar.classList.toggle('show', Boolean(me));

    // Panel pilih target prank hanya muncul saat ronde selesai (showdown)
    const otherSeats = [];
    (state.seats || []).forEach((p, idx) => {
      if (p && idx !== state.mySeat) otherSeats.push({ idx, name: p.name });
    });
    const showPrank = (state.stage === 'showdown' || state.stage === 'waiting') && Boolean(me) && otherSeats.length > 0;
    prankBar.classList.toggle('show', showPrank);
    if (showPrank) {
      if (!otherSeats.some((o) => o.idx === selectedTargetSeat)) {
        selectedTargetSeat = otherSeats[0].idx;
      }
      prankTargets.replaceChildren();
      otherSeats.forEach((o) => {
        const tb = el('button', `pk-target-btn${o.idx === selectedTargetSeat ? ' active' : ''}`, o.name);
        tb.addEventListener('click', () => {
          selectedTargetSeat = o.idx;
          [...prankTargets.children].forEach((c, cIdx) => {
            c.classList.toggle('active', otherSeats[cIdx].idx === selectedTargetSeat);
          });
        });
        prankTargets.appendChild(tb);
      });
    }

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
    const isOpen = overlay.classList.contains('open');
    isMyTurnFlag = Boolean(info && isOpen);

    if (info && isOpen) {
      const callText = info.canCheck ? 'Check gratis atau Raise' : `Call ${info.callAmount} atau Raise`;
      bannerText.textContent = `⚡ GILIRAN KAMU! — ${callText}`;
      banner.classList.remove('win');
      banner.classList.add('show');
      vignette.classList.add('active');
      setTabTurnFlash(true);
    } else if (state.stage === 'showdown' && state.winners?.length > 0 && isOpen) {
      const w = state.winners.map((x) => `${x.name} +${x.amount}`).join(' • ');
      bannerText.textContent = `🏆 ${w}`;
      bannerTimer.style.display = 'none';
      timerTrack.style.display = 'none';
      banner.classList.remove('warn', 'urgent');
      banner.classList.add('win', 'show');
      vignette.classList.remove('active', 'urgent');
      setTabTurnFlash(false);
    } else {
      banner.classList.remove('show', 'win', 'warn', 'urgent');
      vignette.classList.remove('active', 'urgent');
      setTabTurnFlash(false);
    }

    if (info) {
      foldBtn.style.display = '';
      checkCallBtn.style.display = '';
      checkCallBtn.dataset.mode = info.canCheck ? 'check' : 'call';
      checkCallBtn.textContent = info.canCheck ? 'Check [C]' : `Call ${info.callAmount} [C]`;
      allInBtn.style.display = '';

      if (info.canRaise) {
        raiseBtn.style.display = '';
        raiseWrap.style.display = 'flex';
        raiseSlider.min = String(info.minRaiseTo);
        raiseSlider.max = String(info.maxRaiseTo);
        raiseSlider.step = '10';
        raiseSlider.value = String(info.minRaiseTo);
        raiseValText.textContent = String(info.minRaiseTo);
        raiseBtn.textContent = `Raise ${info.minRaiseTo} [R]`;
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

    keyHint.style.display = info || me ? 'block' : 'none';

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
    setTurnTimer,
    setEmoteCooldown,
    showSeatEmote,
    syncAudioButtons,
    getRaiseValue: () => Number(raiseSlider.value),
    setTurnTimer,
    setEmoteCooldown,
    setPrankCooldown,
    showSeatEmote,
  };
}