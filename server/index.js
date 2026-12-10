import express from 'express';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { Server } from 'socket.io';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, online: io.engine.clientsCount });
});

// Serve built frontend in production if dist/ exists
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST']
  }
});

/**
 * @typedef {Object} WaitingUser
 * @property {string} socketId
 * @property {'video' | 'text'} mode
 * @property {string} countryCode
 * @property {string} countryName
 * @property {string} countryFlag
 * @property {string[]} interests
 */

/** @type {WaitingUser[]} */
const waitingQueue = [];

/** @type {Map<string, { roomId: string; partnerId: string }>} */
const activeRooms = new Map();

function broadcastOnlineCount() {
  io.emit('online-count', io.engine.clientsCount);
}

function removeFromQueue(socketId) {
  const idx = waitingQueue.findIndex((u) => u.socketId === socketId);
  if (idx !== -1) {
    waitingQueue.splice(idx, 1);
  }
}

function leaveActiveRoom(socketId, notifyPartner = true) {
  const session = activeRooms.get(socketId);
  if (!session) return;

  activeRooms.delete(socketId);
  activeRooms.delete(session.partnerId);

  const socket = io.sockets.sockets.get(socketId);
  const partnerSocket = io.sockets.sockets.get(session.partnerId);

  socket?.leave(session.roomId);
  partnerSocket?.leave(session.roomId);

  if (notifyPartner && partnerSocket) {
    partnerSocket.emit('partner-left');
  }
}

function getSharedInterests(a, b) {
  const setB = new Set(b.map((item) => item.toLowerCase()));
  return a.filter((item) => setB.has(item.toLowerCase()));
}

function isRegionCompatible(aCode, bCode) {
  return aCode === 'GLOBAL' || bCode === 'GLOBAL' || aCode === bCode;
}

function findBestMatchIndex(candidate) {
  let bestIdx = -1;
  let bestScore = -1;

  for (let i = 0; i < waitingQueue.length; i += 1) {
    const peer = waitingQueue[i];
    if (peer.socketId === candidate.socketId) continue;
    if (peer.mode !== candidate.mode) continue;
    if (!isRegionCompatible(candidate.countryCode, peer.countryCode)) continue;

    const sharedCount = getSharedInterests(candidate.interests, peer.interests).length;
    if (sharedCount > bestScore) {
      bestScore = sharedCount;
      bestIdx = i;
    }
  }

  return bestIdx;
}

io.on('connection', (socket) => {
  broadcastOnlineCount();

  socket.on('find-match', (payload = {}) => {
    removeFromQueue(socket.id);
    leaveActiveRoom(socket.id, true);

    const candidate = {
      socketId: socket.id,
      mode: payload.mode === 'text' ? 'text' : 'video',
      countryCode: typeof payload.countryCode === 'string' ? payload.countryCode : 'GLOBAL',
      countryName: typeof payload.countryName === 'string' ? payload.countryName : 'Global Room',
      countryFlag: typeof payload.countryFlag === 'string' ? payload.countryFlag : '🌍',
      userCountry:
        typeof payload.userCountry === 'string' && payload.userCountry.trim()
          ? payload.userCountry.trim().slice(0, 64)
          : 'Unknown',
      interests: Array.isArray(payload.interests) ? payload.interests.slice(0, 8) : []
    };

    const matchIdx = findBestMatchIndex(candidate);
    if (matchIdx === -1) {
      waitingQueue.push(candidate);
      return;
    }

    const [peer] = waitingQueue.splice(matchIdx, 1);
    const peerSocket = io.sockets.sockets.get(peer.socketId);
    if (!peerSocket) {
      waitingQueue.push(candidate);
      return;
    }

    const roomId = `room-${peer.socketId.slice(0, 6)}-${socket.id.slice(0, 6)}`;
    socket.join(roomId);
    peerSocket.join(roomId);

    activeRooms.set(socket.id, { roomId, partnerId: peer.socketId });
    activeRooms.set(peer.socketId, { roomId, partnerId: socket.id });

    const sharedInterests = getSharedInterests(candidate.interests, peer.interests);

    // Peer who waited longer initiates the WebRTC offer
    peerSocket.emit('matched', {
      roomId,
      initiator: true,
      mode: candidate.mode,
      partnerCountry: candidate.userCountry,
      partnerCountryFlag: candidate.countryFlag,
      sharedInterests
    });

    socket.emit('matched', {
      roomId,
      initiator: false,
      mode: peer.mode,
      partnerCountry: peer.userCountry,
      partnerCountryFlag: peer.countryFlag,
      sharedInterests
    });
  });

  socket.on('cancel-search', () => {
    removeFromQueue(socket.id);
  });

  socket.on('leave-room', () => {
    removeFromQueue(socket.id);
    leaveActiveRoom(socket.id, true);
  });

  // WebRTC signaling relay
  socket.on('webrtc-offer', (offer) => {
    const session = activeRooms.get(socket.id);
    if (session) {
      io.to(session.partnerId).emit('webrtc-offer', offer);
    }
  });

  socket.on('webrtc-answer', (answer) => {
    const session = activeRooms.get(socket.id);
    if (session) {
      io.to(session.partnerId).emit('webrtc-answer', answer);
    }
  });

  socket.on('webrtc-ice-candidate', (candidate) => {
    const session = activeRooms.get(socket.id);
    if (session) {
      io.to(session.partnerId).emit('webrtc-ice-candidate', candidate);
    }
  });

  // E2EE public key relay
  socket.on('e2ee-public-key', (publicKeyJwk) => {
    const session = activeRooms.get(socket.id);
    if (session && publicKeyJwk && typeof publicKeyJwk === 'object') {
      io.to(session.partnerId).emit('e2ee-public-key', publicKeyJwk);
    }
  });

  // Real-time chat & reactions relay (supports E2EE { iv, ciphertext } objects)
  socket.on('chat-message', (payload) => {
    const session = activeRooms.get(socket.id);
    if (!session) return;

    if (
      payload &&
      typeof payload === 'object' &&
      typeof payload.iv === 'string' &&
      typeof payload.ciphertext === 'string' &&
      payload.iv.length <= 64 &&
      payload.ciphertext.length <= 4096
    ) {
      io.to(session.partnerId).emit('chat-message', {
        iv: payload.iv,
        ciphertext: payload.ciphertext
      });
      return;
    }

    if (typeof payload === 'string' && payload.trim()) {
      io.to(session.partnerId).emit('chat-message', payload.trim().slice(0, 1000));
    }
  });

  socket.on('typing', () => {
    const session = activeRooms.get(socket.id);
    if (session) {
      io.to(session.partnerId).emit('typing');
    }
  });

  socket.on('reaction', (emoji) => {
    const session = activeRooms.get(socket.id);
    if (session && typeof emoji === 'string') {
      io.to(session.partnerId).emit('reaction', emoji);
    }
  });

  socket.on('disconnect', () => {
    removeFromQueue(socket.id);
    leaveActiveRoom(socket.id, true);
    broadcastOnlineCount();
  });
});

httpServer.listen(PORT, () => {
  console.log(`VibeMingle signaling server running on http://localhost:${PORT}`);
});
