const Room = require('./Room');
const { generateRoomCode } = require('../utils/codeGenerator');
const { sanitizeRoomCode } = require('../utils/validators');
const { syncRoomSnapshot, saveGameHistory } = require('../services/persistenceService');

/**
 * Singleton registry managing active rooms, socket bindings, and cleanup.
 */
class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomCode -> Room
    this.socketIndex = new Map(); // socketId -> { roomCode, playerId }
    this.io = null;
  }

  attachIO(io) {
    this.io = io;
  }

  generateUniqueCode() {
    let code = generateRoomCode(6);
    let guard = 0;
    while (this.rooms.has(code) && guard < 20) {
      code = generateRoomCode(6);
      guard += 1;
    }
    return code;
  }

  createRoom({ hostId, settings }) {
    if (!this.io) {
      throw new Error('Socket.IO instance not attached to RoomManager');
    }
    const roomCode = this.generateUniqueCode();
    const room = new Room({
      roomCode,
      hostId,
      settings,
      io: this.io,
      onGameOver: (data) => {
        saveGameHistory(data);
      },
      onRoomUpdated: (r) => {
        syncRoomSnapshot(r);
      },
    });
    this.rooms.set(roomCode, room);
    return room;
  }

  getRoom(roomCode) {
    const code = sanitizeRoomCode(roomCode);
    return this.rooms.get(code) || null;
  }

  bindSocket(socketId, roomCode, playerId) {
    this.socketIndex.set(socketId, { roomCode, playerId });
  }

  getSocketSession(socketId) {
    return this.socketIndex.get(socketId) || null;
  }

  unbindSocket(socketId) {
    const session = this.socketIndex.get(socketId) || null;
    this.socketIndex.delete(socketId);
    return session;
  }

  getPublicRooms() {
    const list = [];
    for (const room of this.rooms.values()) {
      if (
        room.settings.isPublic &&
        room.status !== 'finished' &&
        room.getConnectedPlayers().length < room.settings.maxPlayers &&
        room.getConnectedPlayers().length > 0
      ) {
        list.push(room.toSummaryJSON());
      }
    }
    return list.sort((a, b) => b.playerCount - a.playerCount);
  }

  cleanupEmptyRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const connected = room.getConnectedPlayers().length;
      if (connected === 0 && now - room.createdAt > 1000 * 60 * 5) {
        room.destroy();
        this.rooms.delete(code);
      }
    }
  }
}

module.exports = new RoomManager();
