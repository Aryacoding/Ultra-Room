import { WebSocketServer } from 'ws';
import { randomInt, randomUUID } from 'node:crypto';
import http from 'node:http';

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';
const SEAT_COUNT = 4;
const STARTING_CHIPS = 1000;
const SMALL_BLIND = 10;
const BIG_BLIND = 20;
const SHOWDOWN_MS = 5200;
const RUNOUT_MS = 700;
const BOT_DELAY_MS = 850;
const AVATAR_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'];
const BOT_NAMES = ['Budi (Bot)', 'Raka (Bot)', 'Dika (Bot)', 'Tomi (Bot)'];
const TURN_DURATION_MS = 25000;
const EMOTE_COOLDOWN_MS = 1200;
const EMOTE_TTL_MS = 5000;
const ALLOWED_EMOTES = new Set(['😂', '🔥', '👏', '😱', '😭', '😎']);
const PRANK_COOLDOWN_MS = 1800;
const PRANK_TTL_MS = 5000;
const ALLOWED_PRANKS = new Set(['gallon', 'sandal', 'water', 'pee']);

const rooms = new Map();

function sanitizeText(raw, maxLen) {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeRoomCode(raw) {
  const cleaned = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 8);
  return cleaned || 'KOS1';
}

function createDeck() {
  const deck = [];
  for (let s = 0; s < 4; s++) {
    for (let r = 2; r <= 14; r++) {
      deck.push({ r, s });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

function evaluateFive(cards) {
  const ranks = cards.map((c) => c.r).sort((a, b) => b - a);
  const suits = cards.map((c) => c.s);
  const isFlush = suits.every((s) => s === suits[0]);

  const uniq = [...new Set(ranks)];
  let isStraight = false;
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) {
      isStraight = true;
      straightHigh = uniq[0];
    } else if (
      uniq[0] === 14 &&
      uniq[1] === 5 &&
      uniq[2] === 4 &&
      uniq[3] === 3 &&
      uniq[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (isStraight && isFlush) {
    return {
      score: [8, straightHigh],
      name: straightHigh === 14 ? 'Royal Flush' : 'Straight Flush',
    };
  }
  if (groups[0][1] === 4) {
    return { score: [7, groups[0][0], groups[1][0]], name: 'Four of a Kind' };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { score: [6, groups[0][0], groups[1][0]], name: 'Full House' };
  }
  if (isFlush) {
    return { score: [5, ...ranks], name: 'Flush' };
  }
  if (isStraight) {
    return { score: [4, straightHigh], name: 'Straight' };
  }
  if (groups[0][1] === 3) {
    return {
      score: [3, groups[0][0], groups[1][0], groups[2][0]],
      name: 'Three of a Kind',
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      score: [2, groups[0][0], groups[1][0], groups[2][0]],
      name: 'Two Pair',
    };
  }
  if (groups[0][1] === 2) {
    return {
      score: [1, groups[0][0], groups[1][0], groups[2][0], groups[3][0]],
      name: 'One Pair',
    };
  }
  return { score: [0, ...ranks], name: 'High Card' };
}

function compareScores(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateBestHand(cards) {
  if (cards.length < 5) return null;
  let best = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const ev = evaluateFive([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || compareScores(ev.score, best.score) > 0) best = ev;
          }
        }
      }
    }
  }
  return best;
}

function getOrCreateRoom(code) {
  if (!rooms.has(code)) {
    rooms.set(code, {
      code,
      clients: new Set(),
      seats: Array(SEAT_COUNT).fill(null),
      stage: 'waiting',
      deck: [],
      community: [],
      pot: 0,
      currentBet: 0,
      minRaise: BIG_BLIND,
      dealerSeat: -1,
      turnSeat: -1,
      handNumber: 0,
      statusMessage: 'Menunggu minimal 2 pemain untuk mulai.',
      winners: [],
      chat: [],
      recentEmotes: [],
      botTimer: null,
      turnTimer: null,
      turnDeadline: 0,
      turnDurationMs: TURN_DURATION_MS,
      showdownTimer: null,
      runoutTimer: null,
      recentPranks: [],
    });
  }
  return rooms.get(code);
}

function clearActionTimers(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  room.turnDeadline = 0;
}

function clearTimers(room) {
  clearActionTimers(room);
  if (room.showdownTimer) {
    clearTimeout(room.showdownTimer);
    room.showdownTimer = null;
  }
  if (room.runoutTimer) {
    clearTimeout(room.runoutTimer);
    room.runoutTimer = null;
  }
}

function nextSeatWhere(room, fromSeat, pred) {
  for (let step = 1; step <= SEAT_COUNT; step++) {
    const idx = (fromSeat + step + SEAT_COUNT) % SEAT_COUNT;
    const p = room.seats[idx];
    if (p && pred(p, idx)) return idx;
  }
  return -1;
}

function getNonFoldedSeats(room) {
  const res = [];
  for (let i = 0; i < SEAT_COUNT; i++) {
    const p = room.seats[i];
    if (p && p.inHand && !p.folded) res.push(i);
  }
  return res;
}

function getCanActSeats(room) {
  const res = [];
  for (let i = 0; i < SEAT_COUNT; i++) {
    const p = room.seats[i];
    if (p && p.inHand && !p.folded && !p.allIn) res.push(i);
  }
  return res;
}

function findSeatByClient(room, clientId) {
  return room.seats.findIndex((s) => s && !s.isBot && s.id === clientId);
}

function sendJson(ws, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function buildClientState(room, clientId) {
  const mySeat = findSeatByClient(room, clientId);
  const revealAll = room.stage === 'showdown';
  const now = Date.now();

  const seats = room.seats.map((p, idx) => {
    if (!p) return null;
    const isMe = idx === mySeat;
    const showCards = isMe || (revealAll && p.inHand && !p.folded);
    return {
      seatIndex: idx,
      name: p.name,
      isBot: p.isBot,
      color: p.color,
      chips: p.chips,
      inHand: p.inHand,
      folded: p.folded,
      allIn: p.allIn,
      currentBet: p.currentBet,
      lastAction: p.lastAction,
      revealedHandName: revealAll ? p.revealedHandName : '',
      cardCount: p.inHand && !p.folded ? p.hand.length : 0,
      hand: showCards ? p.hand : null,
      myBestHand:
        isMe && p.inHand && !p.folded && room.community.length >= 3
          ? evaluateBestHand([...p.hand, ...room.community])?.name || ''
          : '',
    };
  });

  const me = mySeat >= 0 ? room.seats[mySeat] : null;
  const isMyTurn =
    mySeat >= 0 &&
    room.turnSeat === mySeat &&
    room.stage !== 'waiting' &&
    room.stage !== 'showdown' &&
    me &&
    me.inHand &&
    !me.folded &&
    !me.allIn;

  const toCall = me ? Math.max(0, room.currentBet - me.currentBet) : 0;
  const maxRaiseTo = me ? me.currentBet + me.chips : 0;
  const minRaiseTo = Math.min(maxRaiseTo, room.currentBet + room.minRaise);

  return {
    roomCode: room.code,
    stage: room.stage,
    pot: room.pot,
    currentBet: room.currentBet,
    minRaise: room.minRaise,
    bigBlind: BIG_BLIND,
    smallBlind: SMALL_BLIND,
    dealerSeat: room.dealerSeat,
    turnSeat: room.turnSeat,
    turnDeadline: room.turnDeadline,
    turnDurationMs: room.turnDurationMs,
    handNumber: room.handNumber,
    statusMessage: room.statusMessage,
    community: room.community,
    winners: room.winners,
    mySeat,
    seats,
    chat: room.chat.slice(-20),
    recentEmotes: (room.recentEmotes || []).filter((e) => now - e.ts < EMOTE_TTL_MS),
    recentPranks: (room.recentPranks || []).filter((pr) => now - pr.ts < PRANK_TTL_MS),
    actionInfo: isMyTurn
      ? {
          canCheck: toCall === 0,
          callAmount: Math.min(toCall, me.chips),
          canRaise: maxRaiseTo > room.currentBet,
          minRaiseTo,
          maxRaiseTo,
        }
      : null,
  };
}

function broadcastRoom(room) {
  for (const client of room.clients) {
    sendJson(client, {
      type: 'state',
      state: buildClientState(room, client.clientId),
    });
  }
}

function pushChat(room, sender, text) {
  room.chat.push({
    id: randomUUID(),
    sender: sanitizeText(sender, 20),
    text: sanitizeText(text, 120),
    time: Date.now(),
  });
  if (room.chat.length > 30) room.chat.shift();
}

function commitChips(room, seatIndex, amount, label) {
  const p = room.seats[seatIndex];
  if (!p) return 0;
  const actual = Math.max(0, Math.min(Math.floor(amount), p.chips));
  p.chips -= actual;
  p.currentBet += actual;
  p.totalContrib += actual;
  room.pot += actual;
  if (p.chips === 0) p.allIn = true;
  if (label) p.lastAction = actual > 0 && p.allIn ? 'All-In' : label;
  return actual;
}

function scheduleTurnTimer(room) {
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  if (room.stage === 'waiting' || room.stage === 'showdown' || room.turnSeat < 0) {
    room.turnDeadline = 0;
    return;
  }
  const seat = room.seats[room.turnSeat];
  if (!seat || seat.isBot || seat.folded || seat.allIn) {
    room.turnDeadline = 0;
    return;
  }

  room.turnDeadline = Date.now() + TURN_DURATION_MS;
  const expectedHand = room.handNumber;
  const expectedStage = room.stage;
  const expectedSeat = room.turnSeat;

  room.turnTimer = setTimeout(() => {
    room.turnTimer = null;
    if (rooms.get(room.code) !== room) return;
    if (
      room.handNumber !== expectedHand ||
      room.stage !== expectedStage ||
      room.turnSeat !== expectedSeat
    ) {
      return;
    }
    const current = room.seats[expectedSeat];
    if (!current || !current.inHand || current.folded || current.allIn) return;

    const canCheck = (room.currentBet || 0) <= (current.currentBet || 0);
    pushChat(
      room,
      'Sistem',
      `${current.name} habis waktu — ${canCheck ? 'auto check' : 'auto fold'}.`
    );
    handlePlayerAction(room, expectedSeat, canCheck ? 'check' : 'fold');
  }, TURN_DURATION_MS);
}

function finishHandToWaiting(room) {
  clearTimers(room);
  room.stage = 'waiting';
  room.turnSeat = -1;
  room.currentBet = 0;
  room.recentPranks = [];
  for (const p of room.seats) {
    if (!p) continue;
    p.inHand = false;
    p.folded = false;
    p.allIn = false;
    p.currentBet = 0;
    p.totalContrib = 0;
    p.acted = false;
    p.hand = [];
    if (p.isBot && p.chips === 0) {
      p.chips = STARTING_CHIPS;
    }
  }
  const activeCount = room.seats.filter((s) => s && s.chips > 0).length;
  room.statusMessage =
    activeCount >= 2
      ? 'Ronde selesai. Klik "Mulai Ronde" untuk main lagi!'
      : 'Menunggu minimal 2 pemain dengan chip > 0.';
  broadcastRoom(room);
}

function resolveSingleWinner(room, winnerSeat) {
  clearTimers(room);
  const p = room.seats[winnerSeat];
  if (p) {
    const won = room.pot;
    p.chips += won;
    p.lastAction = 'Menang';
    room.winners = [{ seatIndex: winnerSeat, name: p.name, amount: won, handName: 'Semua lawan fold' }];
    room.statusMessage = `${p.name} menang ${won} chip (semua lawan fold).`;
  }
  room.pot = 0;
  room.turnSeat = -1;
  room.stage = 'showdown';
  broadcastRoom(room);
  room.showdownTimer = setTimeout(() => finishHandToWaiting(room), SHOWDOWN_MS);
}

function resolveShowdown(room) {
  clearTimers(room);
  room.stage = 'showdown';
  room.turnSeat = -1;

  const nonFolded = getNonFoldedSeats(room);
  if (nonFolded.length === 1) {
    resolveSingleWinner(room, nonFolded[0]);
    return;
  }

  const evals = new Map();
  for (const idx of nonFolded) {
    const p = room.seats[idx];
    const ev = evaluateBestHand([...p.hand, ...room.community]);
    evals.set(idx, ev);
    p.revealedHandName = ev ? ev.name : '';
  }

  // Perhitungan side-pot akurat
  const levels = [
    ...new Set(
      room.seats
        .filter((p) => p && p.totalContrib > 0)
        .map((p) => p.totalContrib)
    ),
  ].sort((a, b) => a - b);

  const payoutBySeat = new Map();
  let prevLevel = 0;

  for (const level of levels) {
    let sliceAmount = 0;
    for (const p of room.seats) {
      if (!p || p.totalContrib <= prevLevel) continue;
      sliceAmount += Math.min(p.totalContrib, level) - prevLevel;
    }
    prevLevel = level;
    if (sliceAmount <= 0) continue;

    const eligible = nonFolded.filter((idx) => room.seats[idx].totalContrib >= level);
    if (eligible.length === 0) continue;

    if (eligible.length === 1) {
      const only = eligible[0];
      payoutBySeat.set(only, (payoutBySeat.get(only) || 0) + sliceAmount);
      continue;
    }

    let bestScore = null;
    let sliceWinners = [];
    for (const idx of eligible) {
      const sc = evals.get(idx).score;
      if (!bestScore || compareScores(sc, bestScore) > 0) {
        bestScore = sc;
        sliceWinners = [idx];
      } else if (compareScores(sc, bestScore) === 0) {
        sliceWinners.push(idx);
      }
    }

    const share = Math.floor(sliceAmount / sliceWinners.length);
    let remainder = sliceAmount - share * sliceWinners.length;

    // Urutkan sisa chip searah jarum jam dari dealer
    sliceWinners.sort((a, b) => {
      const da = (a - room.dealerSeat - 1 + SEAT_COUNT) % SEAT_COUNT;
      const db = (b - room.dealerSeat - 1 + SEAT_COUNT) % SEAT_COUNT;
      return da - db;
    });

    for (const idx of sliceWinners) {
      const bonus = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder--;
      payoutBySeat.set(idx, (payoutBySeat.get(idx) || 0) + share + bonus);
    }
  }

  room.winners = [];
  for (const [idx, amount] of payoutBySeat.entries()) {
    const p = room.seats[idx];
    p.chips += amount;
    p.lastAction = 'Menang';
    room.winners.push({
      seatIndex: idx,
      name: p.name,
      amount,
      handName: p.revealedHandName,
    });
  }

  room.pot = 0;
  room.statusMessage = room.winners
    .map((w) => `${w.name} +${w.amount} (${w.handName})`)
    .join(' • ');

  broadcastRoom(room);
  room.showdownTimer = setTimeout(() => finishHandToWaiting(room), SHOWDOWN_MS);
}

function scheduleBotIfNeeded(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.stage === 'waiting' || room.stage === 'showdown') return;
  const p = room.seats[room.turnSeat];
  if (!p || !p.isBot || p.folded || p.allIn) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (rooms.get(room.code) !== room) return;
    if (room.stage === 'waiting' || room.stage === 'showdown') return;
    const current = room.seats[room.turnSeat];
    if (!current || !current.isBot) return;

    const toCall = Math.max(0, room.currentBet - current.currentBet);
    let strength = 0.35;

    if (room.community.length >= 3) {
      const ev = evaluateBestHand([...current.hand, ...room.community]);
      strength = ev ? Math.min(1, 0.25 + ev.score[0] * 0.16) : 0.3;
    } else {
      const [c1, c2] = current.hand;
      if (c1.r === c2.r) strength = 0.7 + (c1.r / 14) * 0.25;
      else if (c1.r >= 12 && c2.r >= 10) strength = 0.65;
      else if (c1.s === c2.s) strength = 0.52;
      else strength = (Math.max(c1.r, c2.r) / 14) * 0.5;
    }

    const roll = randomInt(100) / 100;
    const canRaise = current.currentBet + current.chips > room.currentBet;
    const minRaiseTo = Math.min(
      current.currentBet + current.chips,
      room.currentBet + room.minRaise
    );

    if (toCall === 0) {
      if (canRaise && strength > 0.66 && roll < 0.65) {
        handlePlayerAction(room, room.turnSeat, 'raise', minRaiseTo);
      } else {
        handlePlayerAction(room, room.turnSeat, 'check');
      }
      return;
    }

    const ratio = toCall / Math.max(1, current.chips);
    if (strength < 0.36 && (toCall > BIG_BLIND * 2 || ratio > 0.25) && roll < 0.8) {
      handlePlayerAction(room, room.turnSeat, 'fold');
    } else if (canRaise && strength > 0.78 && roll < 0.45) {
      const raiseAmt = Math.min(
        current.currentBet + current.chips,
        minRaiseTo + BIG_BLIND
      );
      handlePlayerAction(room, room.turnSeat, 'raise', raiseAmt);
    } else {
      handlePlayerAction(room, room.turnSeat, 'call');
    }
  }, BOT_DELAY_MS);
}

function advanceStreet(room) {
  clearActionTimers(room);

  if (room.stage === 'preflop') {
    room.community.push(room.deck.pop(), room.deck.pop(), room.deck.pop());
    room.stage = 'flop';
    room.statusMessage = 'Flop dibuka.';
  } else if (room.stage === 'flop') {
    room.community.push(room.deck.pop());
    room.stage = 'turn';
    room.statusMessage = 'Turn dibuka.';
  } else if (room.stage === 'turn') {
    room.community.push(room.deck.pop());
    room.stage = 'river';
    room.statusMessage = 'River dibuka.';
  } else if (room.stage === 'river') {
    resolveShowdown(room);
    return;
  }

  room.currentBet = 0;
  room.minRaise = BIG_BLIND;
  for (const p of room.seats) {
    if (!p) continue;
    p.currentBet = 0;
    p.acted = false;
    if (p.inHand && !p.folded && !p.allIn) p.lastAction = '';
  }

  const canAct = getCanActSeats(room);
  if (canAct.length <= 1) {
    room.turnSeat = -1;
    broadcastRoom(room);
    room.runoutTimer = setTimeout(() => {
      room.runoutTimer = null;
      advanceStreet(room);
    }, RUNOUT_MS);
    return;
  }

  room.turnSeat = nextSeatWhere(
    room,
    room.dealerSeat,
    (p) => p.inHand && !p.folded && !p.allIn
  );
  scheduleTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function checkProgression(room, lastActorSeat) {
  clearActionTimers(room);

  const nonFolded = getNonFoldedSeats(room);
  if (nonFolded.length === 1) {
    resolveSingleWinner(room, nonFolded[0]);
    return;
  }

  const canAct = getCanActSeats(room);
  const autoRunout =
    canAct.length === 0 ||
    (canAct.length === 1 && room.seats[canAct[0]].currentBet >= room.currentBet);

  if (autoRunout) {
    room.turnSeat = -1;
    broadcastRoom(room);
    room.runoutTimer = setTimeout(() => {
      room.runoutTimer = null;
      advanceStreet(room);
    }, RUNOUT_MS);
    return;
  }

  const roundComplete = canAct.every((idx) => {
    const p = room.seats[idx];
    return p.acted && p.currentBet === room.currentBet;
  });

  if (roundComplete) {
    advanceStreet(room);
    return;
  }

  room.turnSeat = nextSeatWhere(
    room,
    lastActorSeat,
    (p) => p.inHand && !p.folded && !p.allIn
  );
  scheduleTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function startHand(room) {
  clearTimers(room);

  const eligible = room.seats
    .map((p, idx) => (p && p.chips > 0 ? idx : -1))
    .filter((i) => i >= 0);

  if (eligible.length < 2) {
    room.statusMessage = 'Butuh minimal 2 pemain dengan chip > 0 untuk mulai.';
    broadcastRoom(room);
    return;
  }

  room.dealerSeat = nextSeatWhere(room, room.dealerSeat, (p) => p.chips > 0);
  room.deck = createDeck();
  room.community = [];
  room.pot = 0;
  room.currentBet = 0;
  room.minRaise = BIG_BLIND;
  room.winners = [];
  room.stage = 'preflop';
  room.handNumber += 1;

  for (const p of room.seats) {
    if (!p) continue;
    p.currentBet = 0;
    p.totalContrib = 0;
    p.acted = false;
    p.revealedHandName = '';
    if (p.chips > 0) {
      p.inHand = true;
      p.folded = false;
      p.allIn = false;
      p.hand = [room.deck.pop(), room.deck.pop()];
      p.lastAction = '';
    } else {
      p.inHand = false;
      p.folded = true;
      p.allIn = false;
      p.hand = [];
      p.lastAction = 'Chip 0';
    }
  }

  const sbSeat =
    eligible.length === 2
      ? room.dealerSeat
      : nextSeatWhere(room, room.dealerSeat, (p) => p.inHand);
  const bbSeat = nextSeatWhere(room, sbSeat, (p) => p.inHand);

  const sbPosted = commitChips(room, sbSeat, SMALL_BLIND, 'SB');
  const bbPosted = commitChips(room, bbSeat, BIG_BLIND, 'BB');
  room.currentBet = Math.max(sbPosted, bbPosted);
  room.minRaise = BIG_BLIND;
  room.statusMessage = `Ronde #${room.handNumber} dimulai!`;

  const canAct = getCanActSeats(room);
  const firstActor = nextSeatWhere(
    room,
    bbSeat,
    (p) => p.inHand && !p.folded && !p.allIn
  );

  if (
    canAct.length === 0 ||
    firstActor === -1 ||
    (canAct.length === 1 && room.seats[canAct[0]].currentBet >= room.currentBet)
  ) {
    room.turnSeat = -1;
    broadcastRoom(room);
    room.runoutTimer = setTimeout(() => {
      room.runoutTimer = null;
      advanceStreet(room);
    }, RUNOUT_MS);
    return;
  }

  room.turnSeat = firstActor;
  scheduleTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function handlePlayerAction(room, seatIndex, action, raiseTo) {
  if (room.stage === 'waiting' || room.stage === 'showdown') return;
  if (seatIndex !== room.turnSeat) return;

  const p = room.seats[seatIndex];
  if (!p || !p.inHand || p.folded || p.allIn) return;

  const maxTarget = p.currentBet + p.chips;
  const toCall = Math.max(0, room.currentBet - p.currentBet);

  if (action === 'fold') {
    p.folded = true;
    p.acted = true;
    p.lastAction = 'Fold';
  } else if (action === 'check') {
    if (toCall > 0) return;
    p.acted = true;
    p.lastAction = 'Check';
  } else if (action === 'call') {
    if (toCall === 0) {
      p.acted = true;
      p.lastAction = 'Check';
    } else {
      commitChips(room, seatIndex, toCall, 'Call');
      p.acted = true;
    }
  } else if (action === 'allin' || action === 'raise') {
    const rawTarget =
      action === 'allin' ? maxTarget : Math.round(Number(raiseTo) || 0);

    if (rawTarget <= room.currentBet) {
      if (toCall === 0) {
        p.acted = true;
        p.lastAction = 'Check';
      } else {
        commitChips(room, seatIndex, toCall, 'Call');
        p.acted = true;
      }
    } else {
      const minTarget = Math.min(maxTarget, room.currentBet + room.minRaise);
      const target =
        action === 'allin'
          ? maxTarget
          : Math.max(minTarget, Math.min(maxTarget, rawTarget));
      const delta = target - room.currentBet;
      const isFullRaise = delta >= room.minRaise;

      commitChips(room, seatIndex, target - p.currentBet, target === maxTarget ? 'All-In' : 'Raise');
      room.currentBet = target;
      if (isFullRaise) room.minRaise = delta;
      p.acted = true;

      for (let i = 0; i < SEAT_COUNT; i++) {
        if (i === seatIndex) continue;
        const other = room.seats[i];
        if (other && other.inHand && !other.folded && !other.allIn) {
          if (isFullRaise || other.currentBet < target) {
            other.acted = false;
          }
        }
      }
    }
  } else {
    return;
  }

  checkProgression(room, seatIndex);
}

function removePlayerFromSeat(room, seatIndex) {
  const p = room.seats[seatIndex];
  if (!p) return;

  const wasTurn = room.turnSeat === seatIndex;
  const wasInHand = room.stage !== 'waiting' && room.stage !== 'showdown' && p.inHand && !p.folded;
  if (wasInHand) {
    p.folded = true;
    p.inHand = false;
  }
  room.seats[seatIndex] = null;

  if (wasInHand) {
    const nonFolded = getNonFoldedSeats(room);
    if (nonFolded.length === 1) {
      resolveSingleWinner(room, nonFolded[0]);
      return;
    }
    if (nonFolded.length === 0) {
      finishHandToWaiting(room);
      return;
    }
    if (wasTurn) {
      checkProgression(room, seatIndex);
      return;
    }
  }
  broadcastRoom(room);
}

function leaveCurrentRoom(ws) {
  const room = ws.room;
  if (!room) return;

  const seatIdx = findSeatByClient(room, ws.clientId);
  room.clients.delete(ws);
  ws.room = null;

  if (seatIdx >= 0) {
    removePlayerFromSeat(room, seatIdx);
  } else {
    broadcastRoom(room);
  }

  if (room.clients.size === 0) {
    clearTimers(room);
    rooms.delete(room.code);
  }
}

const httpServer = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'kos-poker-server',
        rooms: rooms.size,
      })
    );
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

const wss = new WebSocketServer({
  server: httpServer,
  maxPayload: 64 * 1024,
  perMessageDeflate: false,
});

wss.on('connection', (ws) => {
  ws.clientId = randomUUID();
  ws.playerName = 'Tamu';
  ws.room = null;
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join_room') {
      leaveCurrentRoom(ws);
      const code = sanitizeRoomCode(msg.roomCode);
      const name = sanitizeText(msg.name, 16) || 'Anak Kos';
      ws.playerName = name;

      const room = getOrCreateRoom(code);
      room.clients.add(ws);
      ws.room = room;

      const reqSeat = Number.isInteger(msg.seatIndex) ? msg.seatIndex : -1;
      let targetSeat = -1;
      if (reqSeat >= 0 && reqSeat < SEAT_COUNT && !room.seats[reqSeat]) {
        targetSeat = reqSeat;
      } else {
        targetSeat = room.seats.findIndex((s) => s === null);
      }

      if (targetSeat >= 0) {
        room.seats[targetSeat] = {
          id: ws.clientId,
          name,
          isBot: false,
          color: AVATAR_COLORS[targetSeat % AVATAR_COLORS.length],
          chips: STARTING_CHIPS,
          hand: [],
          inHand: false,
          folded: false,
          allIn: false,
          currentBet: 0,
          totalContrib: 0,
          acted: false,
          lastAction: '',
          revealedHandName: '',
          lastEmoteAt: 0,
        };
        pushChat(room, 'Sistem', `${name} duduk di Kursi ${targetSeat + 1}.`);
      } else {
        pushChat(room, 'Sistem', `${name} masuk sebagai penonton.`);
      }

      broadcastRoom(room);
      return;
    }

    const room = ws.room;
    if (!room) return;
    const mySeat = findSeatByClient(room, ws.clientId);

    if (msg.type === 'sit') {
      if (mySeat >= 0) return;
      const reqSeat = Number.isInteger(msg.seatIndex) ? msg.seatIndex : -1;
      const target =
        reqSeat >= 0 && reqSeat < SEAT_COUNT && !room.seats[reqSeat]
          ? reqSeat
          : room.seats.findIndex((s) => s === null);
      if (target < 0) return;
      room.seats[target] = {
        id: ws.clientId,
        name: ws.playerName,
        isBot: false,
        color: AVATAR_COLORS[target % AVATAR_COLORS.length],
        chips: STARTING_CHIPS,
        hand: [],
        inHand: false,
        folded: false,
        allIn: false,
        currentBet: 0,
        totalContrib: 0,
        acted: false,
        lastAction: '',
        revealedHandName: '',
        lastEmoteAt: 0,
      };
      pushChat(room, 'Sistem', `${ws.playerName} duduk di Kursi ${target + 1}.`);
      broadcastRoom(room);
    } else if (msg.type === 'stand') {
      if (mySeat >= 0) {
        pushChat(room, 'Sistem', `${ws.playerName} berdiri dari meja.`);
        removePlayerFromSeat(room, mySeat);
      }
    } else if (msg.type === 'add_bot') {
      const empty = room.seats.findIndex((s) => s === null);
      if (empty < 0) {
        sendJson(ws, { type: 'error', message: 'Semua kursi penuh.' });
        return;
      }
      room.seats[empty] = {
        id: `bot-${randomUUID()}`,
        name: BOT_NAMES[empty % BOT_NAMES.length],
        isBot: true,
        color: AVATAR_COLORS[empty % AVATAR_COLORS.length],
        chips: STARTING_CHIPS,
        hand: [],
        inHand: false,
        folded: false,
        allIn: false,
        currentBet: 0,
        totalContrib: 0,
        acted: false,
        lastAction: '',
        revealedHandName: '',
        lastEmoteAt: 0,
      };
      pushChat(room, 'Sistem', `${room.seats[empty].name} ikut duduk.`);
      broadcastRoom(room);
    } else if (msg.type === 'remove_bots') {
      for (let i = 0; i < SEAT_COUNT; i++) {
        if (room.seats[i]?.isBot) {
          removePlayerFromSeat(room, i);
        }
      }
    } else if (msg.type === 'start_hand') {
      if (room.stage === 'waiting') startHand(room);
    } else if (msg.type === 'rebuy') {
      if (mySeat >= 0 && room.stage === 'waiting' && room.seats[mySeat].chips === 0) {
        room.seats[mySeat].chips = STARTING_CHIPS;
        pushChat(room, 'Sistem', `${ws.playerName} mengisi ulang chip (${STARTING_CHIPS}).`);
        broadcastRoom(room);
      }
    } else if (msg.type === 'action') {
      if (mySeat >= 0) handlePlayerAction(room, mySeat, msg.action, msg.raiseTo);
    } else if (msg.type === 'emote') {
      if (mySeat < 0) return;
      const emoji = String(msg.emoji || '').trim();
      if (!ALLOWED_EMOTES.has(emoji)) return;
      const seat = room.seats[mySeat];
      const now = Date.now();
      if (!seat || (seat.lastEmoteAt && now - seat.lastEmoteAt < EMOTE_COOLDOWN_MS)) return;
      seat.lastEmoteAt = now;
      room.recentEmotes = (room.recentEmotes || []).filter((e) => now - e.ts < EMOTE_TTL_MS);
      room.recentEmotes.push({
        id: sanitizeText(msg.id, 48) || `srv_${now}_${randomInt(1000, 9999)}`,
        seatIndex: mySeat,
        emoji,
        name: seat.name,
        ts: now,
      });
      if (room.recentEmotes.length > 12) room.recentEmotes.shift();
      broadcastRoom(room);
      } else if (msg.type === 'prank') {
      if (mySeat < 0) return;
      const prank = String(msg.prank || '').trim();
      if (!ALLOWED_PRANKS.has(prank)) return;
      if (prank !== 'pee' && room.stage !== 'waiting' && room.stage !== 'showdown') return;

      const rawTarget = Number.isInteger(msg.targetSeat) ? msg.targetSeat : -1;
      let targetSeat = rawTarget;
      let target = null;

      if (prank === 'pee' && rawTarget === -1) {
        targetSeat = -1;
      } else {
        if (rawTarget < 0 || rawTarget >= SEAT_COUNT || rawTarget === mySeat) return;
        target = room.seats[rawTarget];
        if (!target) return;
      }

      const seat = room.seats[mySeat];
      if (!seat) return;

      const now = Date.now();
      if (seat.lastPrankAt && now - seat.lastPrankAt < PRANK_COOLDOWN_MS) return;
      seat.lastPrankAt = now;

      room.recentPranks = (room.recentPranks || []).filter((pr) => now - pr.ts < PRANK_TTL_MS);
      room.recentPranks.push({
        id: sanitizeText(msg.id, 48) || `prk_${now}_${randomInt(1000, 9999)}`,
        fromSeat: mySeat,
        toSeat: targetSeat,
        prank,
        ts: now,
      });
      if (room.recentPranks.length > 12) room.recentPranks.shift();

      const labelMap = {
        gallon: `menggetok ${target?.name} pakai galon!`,
        sandal: `melempar sandal ke ${target?.name}!`,
        water: `mengguyur ${target?.name} pakai air es!`,
        pee: target ? `mengencingi ${target.name} 💦` : 'kencing 💦',
      };
      pushChat(room, 'Sistem', `${seat.name} ${labelMap[prank]}`);
      broadcastRoom(room);
    } else if (msg.type === 'chat') {
      const txt = sanitizeText(msg.text, 120);
      if (txt) {
        pushChat(room, ws.playerName, txt);
        broadcastRoom(room);
      }
    }
  });

  ws.on('close', () => leaveCurrentRoom(ws));
  ws.on('error', () => leaveCurrentRoom(ws));
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

wss.on('close', () => clearInterval(heartbeat));

httpServer.listen(PORT, HOST, () => {
  console.log(`Poker server jalan di http://${HOST}:${PORT} (WebSocket siap)`);
});

function shutdown() {
  clearInterval(heartbeat);
  for (const room of rooms.values()) clearTimers(room);
  for (const ws of wss.clients) ws.close(1001, 'Server restarting');
  wss.close(() => {
    httpServer.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);