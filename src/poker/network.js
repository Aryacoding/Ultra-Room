export function getDefaultWsUrl() {
  try {
    const saved = localStorage.getItem('kos_poker_ws');
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  if (import.meta.env?.VITE_POKER_WS_URL) {
    return import.meta.env.VITE_POKER_WS_URL;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.hostname || 'localhost';
  return `${proto}//${host}:8080`;
}

export function createPokerNetwork() {
  let ws = null;
  let connected = false;
  let lastUrl = getDefaultWsUrl();

  const listeners = {
    status: new Set(),
    state: new Set(),
    error: new Set(),
  };

  function emit(event, data) {
    for (const cb of listeners[event]) cb(data);
  }

  function on(event, cb) {
    listeners[event].add(cb);
    return () => listeners[event].delete(cb);
  }

  function send(type, payload = {}) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, ...payload }));
      return true;
    }
    return false;
  }

  function disconnect() {
    if (ws) {
      const target = ws;
      ws = null;
      target.onclose = null;
      target.close();
    }
    connected = false;
    emit('status', { connected: false, text: 'Terputus' });
  }

  function connectAndJoin({ url, name, roomCode, seatIndex }) {
    disconnect();
    lastUrl = (url || getDefaultWsUrl()).trim();
    try {
      localStorage.setItem('kos_poker_ws', lastUrl);
    } catch {
      // ignore storage errors
    }

    emit('status', { connected: false, text: 'Menghubungkan...' });
    let socket;
    try {
      socket = new WebSocket(lastUrl);
    } catch {
      emit('status', { connected: false, text: 'URL WebSocket tidak valid' });
      emit('error', 'Format URL server harus ws:// atau wss://');
      return;
    }

    ws = socket;
    socket.onopen = () => {
      if (ws !== socket) return;
      connected = true;
      emit('status', { connected: true, text: 'Terhubung' });
      send('join_room', { name, roomCode, seatIndex });
    };

    socket.onmessage = (ev) => {
      if (ws !== socket) return;
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === 'state') emit('state', msg.state);
      else if (msg.type === 'error') emit('error', msg.message || 'Terjadi kesalahan.');
    };

    socket.onerror = () => {
      if (ws !== socket) return;
      emit('error', 'Gagal terhubung ke server poker. Pastikan server Node.js sudah jalan.');
    };

    socket.onclose = () => {
      if (ws !== socket) return;
      connected = false;
      ws = null;
      emit('status', { connected: false, text: 'Terputus' });
    };
  }

  return {
    on,
    send,
    disconnect,
    connectAndJoin,
    isConnected: () => connected,
    getUrl: () => lastUrl,
  };
}