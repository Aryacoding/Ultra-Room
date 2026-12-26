import * as THREE from 'three';
import { buildPokerTable, TABLE_CONFIG } from './table.js';
import { createPokerNetwork } from './network.js';
import { createPokerUI, EMOTE_LIST } from './ui.js';
import { createPokerAudio } from './audio.js';

const DEFAULT_TURN_MS = 25000;
const EMOTE_COOLDOWN_MS = 1200;

function isTyping() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

export function createPokerSystem(scene) {
  const table = buildPokerTable(scene);
  const net = createPokerNetwork();
  const audio = createPokerAudio();

  let playerRef = null;
  let seated = false;
  let currentSeatIdx = 0;
  let latestState = null;

  // Pelacak timer giliran
  let turnKey = '';
  let turnDeadlineMs = 0;
  let turnTotalMs = DEFAULT_TURN_MS;
  let lastTickSec = -1;

  // Pelacak emote anti-spam & anti-duplikat
  let lastEmoteSentAt = 0;
  const seenEmoteIds = new Set();

  const PRANK_COOLDOWN_MS = 1800;
  let lastPrankSentAt = 0;
  const seenPrankIds = new Set();

  function playPrankLocally(fromSeat, toSeat, prank) {
  table.spawnPrank(fromSeat, toSeat, prank);
  if (prank === 'gallon') {
    setTimeout(() => audio.playGallonBonk(), 340);
  } else if (prank === 'sandal') {
    setTimeout(() => audio.playSandalSlap(), 410);
  } else if (prank === 'water') {
    audio.playWaterSplash();
  } else if (prank === 'pee') {
    audio.playPeeStream(2.35);
  }
}

function triggerPrank({ targetSeat, prank }) {
  if (!latestState || latestState.mySeat < 0) return;
  if (prank !== 'pee' && latestState.stage !== 'showdown' && latestState.stage !== 'waiting') return;
  if (prank === 'pee') {
    if (targetSeat !== -1 && (targetSeat === latestState.mySeat || !latestState.seats?.[targetSeat])) return;
  } else if (targetSeat === latestState.mySeat || !latestState.seats?.[targetSeat]) {
    return;
  }
  const now = Date.now();
  if (now - lastPrankSentAt < PRANK_COOLDOWN_MS) return;
  lastPrankSentAt = now;

    audio.unlock();
    const id = `prk_${now}_${Math.random().toString(36).slice(2, 6)}`;
    seenPrankIds.add(id);
    if (seenPrankIds.size > 60) {
      const first = seenPrankIds.values().next().value;
      seenPrankIds.delete(first);
    }

    playPrankLocally(latestState.mySeat, targetSeat, prank);
    ui.setPrankCooldown(true);
    setTimeout(() => ui.setPrankCooldown(false), PRANK_COOLDOWN_MS);

    if (net.isConnected()) {
      net.send('prank', { targetSeat, prank, id });
    }
  }

  function triggerEmote(emoji) {
    if (!latestState || latestState.mySeat < 0) return;
    const now = Date.now();
    if (now - lastEmoteSentAt < EMOTE_COOLDOWN_MS) return;
    lastEmoteSentAt = now;

    audio.unlock();
    audio.playEmotePop();

    const id = `em_${now}_${Math.random().toString(36).slice(2, 6)}`;
    seenEmoteIds.add(id);
    if (seenEmoteIds.size > 60) {
      const first = seenEmoteIds.values().next().value;
      seenEmoteIds.delete(first);
    }

    // Tampilkan langsung di layar sendiri & kursi
    table.spawnEmote(latestState.mySeat, emoji);
    ui.showSeatEmote(latestState.mySeat, emoji);

    ui.setEmoteCooldown(true);
    setTimeout(() => ui.setEmoteCooldown(false), EMOTE_COOLDOWN_MS);

    if (net.isConnected()) {
      net.send('emote', { emoji, id });
    }
  }

  const ui = createPokerUI(
    {
      onConnect: ({ name, roomCode, url }) => {
        audio.unlock();
        net.connectAndJoin({
          url,
          name,
          roomCode,
          seatIndex: currentSeatIdx,
        });
      },
      onDisconnect: () => {
        net.disconnect();
        latestState = null;
        turnKey = '';
        turnDeadlineMs = 0;
        table.updateState(null, -1);
        ui.renderState(null);
      },
      onAddBot: () => { audio.unlock(); net.send('add_bot'); },
      onRemoveBots: () => net.send('remove_bots'),
      onStartHand: () => { audio.unlock(); net.send('start_hand'); },
      onRebuy: () => { audio.unlock(); net.send('rebuy'); },
      onAction: (action, raiseTo) => { audio.unlock(); net.send('action', { action, raiseTo }); },
      onChat: (text) => net.send('chat', { text }),
      onEmote: (emoji) => triggerEmote(emoji),
      onStand: () => standUp(),
      onToggleBgm: () => audio.toggleBgm(),
      onToggleSfx: () => audio.toggleSfx(),
      onVolumeChange: (v) => audio.setVolume(v),
      onEmote: (emoji) => triggerEmote(emoji),
      onPrank: (payload) => triggerPrank(payload),
      onPromptClick: () => {
        if (!seated && playerRef) sitDown();
      },
    onQuickPee: () => {
      if (!latestState || latestState.mySeat < 0) return;
      const my = latestState.mySeat;
      const across = (my + 2) % 4;
      let targetSeat = -1;
      if (latestState.seats?.[across]) {
        targetSeat = across;
      } else {
        for (let i = 0; i < 4; i++) {
          if (i !== my && latestState.seats?.[i]) {
            targetSeat = i;
            break;
          }
        }
      }
      triggerPrank({ targetSeat, prank: 'pee' });
    },
    },
    audio.getSettings()
  );

  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  net.on('status', ({ connected, text }) => {
    ui.setConnectionStatus(connected, text);
  });

  net.on('error', (message) => {
    ui.setError(message);
  });

  function syncTurnTimerFromState(state) {
    if (!state || state.stage === 'waiting' || state.stage === 'showdown' || state.turnSeat < 0) {
      turnKey = '';
      turnDeadlineMs = 0;
      lastTickSec = -1;
      return;
    }

    const nextKey = `${state.handNumber}|${state.stage}|${state.turnSeat}`;
    if (typeof state.turnDeadline === 'number' && state.turnDeadline > 0) {
      if (nextKey !== turnKey || Math.abs(state.turnDeadline - turnDeadlineMs) > 400) {
        turnKey = nextKey;
        turnDeadlineMs = state.turnDeadline;
        turnTotalMs = Number(state.turnDurationMs) || DEFAULT_TURN_MS;
        lastTickSec = -1;
      }
      return;
    }

    // Fallback visual 25s lokal jika server Railway belum mengirim turnDeadline
    if (nextKey !== turnKey) {
      turnKey = nextKey;
      turnTotalMs = DEFAULT_TURN_MS;
      turnDeadlineMs = Date.now() + DEFAULT_TURN_MS;
      lastTickSec = -1;
    }
  }

  function processIncomingEmotes(state) {
    const list = state?.recentEmotes;
    if (!Array.isArray(list)) return;
    for (const em of list) {
      if (!em || !em.id || seenEmoteIds.has(em.id)) continue;
      seenEmoteIds.add(em.id);
      if (seenEmoteIds.size > 60) {
        const first = seenEmoteIds.values().next().value;
        seenEmoteIds.delete(first);
      }
      table.spawnEmote(em.seatIndex, em.emoji);
      ui.showSeatEmote(em.seatIndex, em.emoji);
      if (seated) audio.playEmotePop();
    }
  }

  function processIncomingPranks(state) {
    const list = state?.recentPranks;
    if (!Array.isArray(list)) return;
    for (const pr of list) {
      if (!pr || !pr.id || seenPrankIds.has(pr.id)) continue;
      seenPrankIds.add(pr.id);
      if (seenPrankIds.size > 60) {
        const first = seenPrankIds.values().next().value;
        seenPrankIds.delete(first);
      }
      if (seated) {
        playPrankLocally(pr.fromSeat, pr.toSeat, pr.prank);
      }
    }
  }

  function playStateTransitionSfx(prev, next) {
    if (!next) return;

    // 1. Aksi pemain baru -> SFX + floating action badge 3D
    if (prev && prev.stage === next.stage && prev.handNumber === next.handNumber) {
      let playedAction = false;
      for (let i = 0; i < (next.seats || []).length; i++) {
        const pOld = prev.seats?.[i];
        const pNew = next.seats?.[i];
        if (!pOld || !pNew) continue;
        const actionChanged = pOld.lastAction !== pNew.lastAction;
        const betChanged = pOld.currentBet !== pNew.currentBet;
        if ((!actionChanged && !betChanged) || !pNew.lastAction) continue;

        const act = pNew.lastAction;
        const betDiff = Math.max(0, (pNew.currentBet || 0) - (pOld.currentBet || 0));
        table.spawnActionBadge(i, act, betDiff > 0 ? String(betDiff) : '');

        if (!playedAction) {
          if (act === 'Check') { audio.playCheckKnock(); playedAction = true; }
          else if (act === 'Fold') { audio.playFoldSwoosh(); playedAction = true; }
          else if (act === 'All-In') { audio.playAllIn(); playedAction = true; }
          else if (act === 'Call' || act === 'Raise') { audio.playChipClick(); playedAction = true; }
        }
      }
      if (!playedAction && next.turnSeat !== prev.turnSeat && next.pot > prev.pot) {
        audio.playChipClick();
      }
    }

    // 2. Transisi ronde & confetti pemenang saat showdown
    if (!prev || prev.stage !== next.stage || prev.handNumber !== next.handNumber) {
      if (next.stage === 'preflop') audio.playCardDeal(2);
      else if (next.stage === 'flop') audio.playCardDeal(3);
      else if (next.stage === 'turn' || next.stage === 'river') audio.playCardDeal(1);
      else if (next.stage === 'showdown') {
        const winnerSeats = (next.winners || []).map((w) => w.seatIndex);
        table.spawnConfetti(winnerSeats);
        audio.playWinFanfare();
        audio.playConfettiPop();
      }
    }

    // 3. Denting giliran
    const wasMyTurn = Boolean(prev?.actionInfo);
    const isMyTurn = Boolean(next.actionInfo);
    if (isMyTurn && !wasMyTurn) {
      audio.playTurnChime();
    }
  }

  net.on('state', (state) => {
    const prev = latestState;
    latestState = state;
    if (state.mySeat >= 0) currentSeatIdx = state.mySeat;
    syncTurnTimerFromState(state);
    table.updateState(state, state.mySeat);
    ui.renderState(state);
    playStateTransitionSfx(prev, state);
    processIncomingEmotes(state);
    processIncomingPranks(state);

    if (seated && playerRef && state.mySeat >= 0) {
      moveCameraToSeat(state.mySeat);
    }
  });

  function moveCameraToSeat(idx) {
    const cfg = TABLE_CONFIG.seats[idx] || TABLE_CONFIG.seats[0];
    const targetPos = new THREE.Vector3(cfg.x, TABLE_CONFIG.seatEyeY, cfg.z);
    const lookAtPos = new THREE.Vector3(TABLE_CONFIG.centerX, 0.24, TABLE_CONFIG.centerZ);
    playerRef.setSitMode(true, targetPos, lookAtPos);
  }

  function pickNearestSeat(playerPos) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < TABLE_CONFIG.seats.length; i++) {
      const s = TABLE_CONFIG.seats[i];
      const occupied = latestState?.seats?.[i] != null;
      const d = Math.hypot(playerPos.x - s.x, playerPos.z - s.z) + (occupied ? 10 : 0);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  function sitDown() {
    if (!playerRef || seated) return;
    audio.unlock();
    audio.setSeatedMode(true);
    audio.playSitDown();
    seated = true;
    currentSeatIdx = pickNearestSeat(playerRef.getPosition());
    moveCameraToSeat(currentSeatIdx);
    ui.setPromptVisible(false);
    ui.setOpen(true);

    if (latestState) ui.renderState(latestState);

    if (net.isConnected() && latestState?.mySeat === -1) {
      net.send('sit', { seatIndex: currentSeatIdx });
    }
  }

  function standUp() {
    if (!playerRef || !seated) return;
    seated = false;
    audio.setSeatedMode(false);
    ui.setOpen(false);
    if (net.isConnected()) net.send('stand');
    playerRef.setSitMode(false);
  }

  function attachPlayer(player) {
    playerRef = player;
  }

  window.addEventListener('keydown', (e) => {
    if (isTyping()) return;
    const code = e.code;

    if (code === 'KeyM') {
      audio.toggleBgm();
      ui.syncAudioButtons(audio.getSettings());
      return;
    }

    if (code === 'KeyE' && !seated && playerRef) {
      const pos = playerRef.getPosition();
      const dist = Math.hypot(pos.x - TABLE_CONFIG.centerX, pos.z - TABLE_CONFIG.centerZ);
      if (dist <= TABLE_CONFIG.interactDistance && !playerRef.isPaused()) {
        sitDown();
      }
      return;
    }

    if (!seated) return;

    if (code === 'KeyQ' || code === 'Escape') {
      standUp();
      return;
    }

    // Emote cepat tombol 1–6
    if (code.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < EMOTE_LIST.length) {
        triggerEmote(EMOTE_LIST[idx]);
        return;
      }
    }

    const info = latestState?.actionInfo;
    if (!info) return;

    if (code === 'KeyF') {
      net.send('action', { action: 'fold' });
    } else if (code === 'KeyC' || code === 'Space') {
      e.preventDefault();
      net.send('action', { action: info.canCheck ? 'check' : 'call' });
    } else if (code === 'KeyR' && info.canRaise) {
      net.send('action', { action: 'raise', raiseTo: ui.getRaiseValue() });
    } else if (code === 'KeyA') {
      net.send('action', { action: 'allin' });
    }
  });

  function update(elapsedTime = 0) {
    // Hitung mundur giliran real-time
    if (latestState && turnDeadlineMs > 0 && latestState.turnSeat >= 0) {
      const remMs = Math.max(0, turnDeadlineMs - Date.now());
      const remSec = remMs / 1000;
      const progress = turnTotalMs > 0 ? remMs / turnTotalMs : 0;

      table.setTurnTimer(latestState.turnSeat, progress);
      ui.setTurnTimer(latestState.turnSeat, remSec, turnTotalMs / 1000);

      const wholeSec = Math.ceil(remSec);
      if (seated && latestState.actionInfo && wholeSec > 0 && wholeSec <= 5 && wholeSec !== lastTickSec) {
        lastTickSec = wholeSec;
        audio.playTimerTick(wholeSec <= 2);
      }
    } else {
      table.setTurnTimer(-1, null);
      ui.setTurnTimer(-1, null, 0);
    }

    table.update(elapsedTime);

    if (!playerRef || seated) {
      ui.setPromptVisible(false);
      return;
    }
    const pos = playerRef.getPosition();
    const dist = Math.hypot(pos.x - TABLE_CONFIG.centerX, pos.z - TABLE_CONFIG.centerZ);
    ui.setPromptVisible(dist <= TABLE_CONFIG.interactDistance && !playerRef.isPaused());
  }

  return {
    tableColliders: table.tableColliders,
    audio,
    attachPlayer,
    update,
  };
}