import * as THREE from 'three';
import { buildPokerTable, TABLE_CONFIG } from './table.js';
import { createPokerNetwork } from './network.js';
import { createPokerUI } from './ui.js';

function isTyping() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

export function createPokerSystem(scene) {
  const table = buildPokerTable(scene);
  const net = createPokerNetwork();

  let playerRef = null;
  let seated = false;
  let currentSeatIdx = 0;
  let latestState = null;

  const ui = createPokerUI({
    onConnect: ({ name, roomCode, url }) => {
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
      table.updateState(null, -1);
      ui.renderState(null);
    },
    onAddBot: () => net.send('add_bot'),
    onRemoveBots: () => net.send('remove_bots'),
    onStartHand: () => net.send('start_hand'),
    onRebuy: () => net.send('rebuy'),
    onAction: (action, raiseTo) => net.send('action', { action, raiseTo }),
    onChat: (text) => net.send('chat', { text }),
    onStand: () => standUp(),
  });

  net.on('status', ({ connected, text }) => {
    ui.setConnectionStatus(connected, text);
  });

  net.on('error', (message) => {
    ui.setError(message);
  });

  net.on('state', (state) => {
    latestState = state;
    if (state.mySeat >= 0) currentSeatIdx = state.mySeat;
    table.updateState(state, state.mySeat);
    ui.renderState(state);

    if (seated && playerRef && state.mySeat >= 0) {
      moveCameraToSeat(state.mySeat);
    }
  });

  function moveCameraToSeat(idx) {
    const cfg = TABLE_CONFIG.seats[idx] || TABLE_CONFIG.seats[0];
    const targetPos = new THREE.Vector3(cfg.x, TABLE_CONFIG.seatEyeY, cfg.z);
    const lookAtPos = new THREE.Vector3(
      TABLE_CONFIG.centerX,
      TABLE_CONFIG.tableHeight + 0.03,
      TABLE_CONFIG.centerZ
    );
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
    seated = true;
    currentSeatIdx = pickNearestSeat(playerRef.getPosition());
    moveCameraToSeat(currentSeatIdx);
    ui.setPromptVisible(false);
    ui.setOpen(true);

    if (net.isConnected() && latestState?.mySeat === -1) {
      net.send('sit', { seatIndex: currentSeatIdx });
    }
  }

  function standUp() {
    if (!playerRef || !seated) return;
    seated = false;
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
    if (code === 'KeyE' && !seated && playerRef) {
      const pos = playerRef.getPosition();
      const dist = Math.hypot(pos.x - TABLE_CONFIG.centerX, pos.z - TABLE_CONFIG.centerZ);
      if (dist <= TABLE_CONFIG.interactDistance && !playerRef.isPaused()) {
        sitDown();
      }
    } else if ((code === 'KeyQ' || code === 'Escape') && seated) {
      standUp();
    }
  });

  function update() {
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
    attachPlayer,
    update,
  };
}