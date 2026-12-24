const Player = require('./Player');
const Game = require('./Game');
const { sanitizeSettings, sanitizePlayerName } = require('../utils/validators');

/**
 * OOP Room entity encapsulating participants, host privileges, settings,
 * broadcasting, and the attached Game instance.
 */
class Room {
  constructor({ roomCode, hostId, settings, io, onGameOver, onRoomUpdated }) {
    this.roomCode = roomCode;
    this.hostId = hostId;
    this.settings = sanitizeSettings(settings);
    this.status = 'lobby'; // lobby | playing | finished
    this.createdAt = Date.now();
    this.players = new Map(); // playerId -> Player
    this.kickedIds = new Set();
    this.io = io;
    this.onGameOver = onGameOver;
    this.onRoomUpdated = onRoomUpdated;
    this.game = new Game(this, io);
  }

  getPlayersArray() {
    return Array.from(this.players.values());
  }

  getConnectedPlayers() {
    return this.getPlayersArray().filter((p) => p.connected);
  }

  getLeaderboard() {
    const sorted = this.getPlayersArray()
      .slice()
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.joinedAt - b.joinedAt;
      });

    return sorted.map((p, index) => ({
      ...p.toPublicJSON(),
      rank: index + 1,
    }));
  }

  getPlayer(playerId) {
    return this.players.get(playerId) || null;
  }

  getPlayerBySocket(socketId) {
    for (const player of this.players.values()) {
      if (player.socketId === socketId) return player;
    }
    return null;
  }

  isNameTaken(name, excludePlayerId = null) {
    const normalized = sanitizePlayerName(name).toLowerCase();
    for (const player of this.players.values()) {
      if (excludePlayerId && player.id === excludePlayerId) continue;
      if (player.connected && player.name.toLowerCase() === normalized) {
        return true;
      }
    }
    return false;
  }

  addPlayer({ id, socketId, name, avatar }) {
    if (this.kickedIds.has(id)) {
      return { ok: false, error: 'You were removed from this room by the host.' };
    }

    const cleanName = sanitizePlayerName(name);
    if (!cleanName || cleanName.length < 2) {
      return { ok: false, error: 'Player name must be at least 2 characters.' };
    }

    // Reconnection path if playerId already exists in room
    const existing = this.players.get(id);
    if (existing) {
      if (this.isNameTaken(cleanName, id)) {
        return { ok: false, error: `The name "${cleanName}" is already taken in this room.` };
      }
      existing.name = cleanName;
      if (avatar) existing.avatar = avatar;
      existing.reconnect(socketId);
      this.syncHost();
      this.notifyUpdated();
      return { ok: true, player: existing, reconnected: true };
    }

    if (this.status === 'finished') {
      return { ok: false, error: 'This game has already finished.' };
    }

    const connectedCount = this.getConnectedPlayers().length;
    if (connectedCount >= this.settings.maxPlayers) {
      return { ok: false, error: 'This room is already full.' };
    }

    if (this.isNameTaken(cleanName)) {
      return { ok: false, error: `The name "${cleanName}" is already taken in this room.` };
    }

    const isHost = this.players.size === 0 || this.hostId === id;
    const player = new Player({ id, socketId, name: cleanName, avatar, isHost });
    if (isHost) this.hostId = id;

    this.players.set(id, player);
    if (this.status === 'playing') {
      this.game.enqueueLateJoiner(id);
    }

    this.notifyUpdated();
    return { ok: true, player, reconnected: false };
  }

  disconnectPlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    player.disconnect();
    this.syncHost();
    this.game.handlePlayerDisconnect(playerId);
    this.notifyUpdated();
    return player;
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    this.players.delete(playerId);
    this.syncHost();
    this.game.handlePlayerDisconnect(playerId);
    this.notifyUpdated();
    return player;
  }

  kickPlayer(requesterId, targetId) {
    if (requesterId !== this.hostId) {
      return { ok: false, error: 'Only the host can remove players.' };
    }
    if (requesterId === targetId) {
      return { ok: false, error: 'You cannot kick yourself.' };
    }
    const target = this.players.get(targetId);
    if (!target) {
      return { ok: false, error: 'Player not found in this room.' };
    }
    this.kickedIds.add(targetId);
    this.removePlayer(targetId);
    return { ok: true, target };
  }

  syncHost() {
    const currentHost = this.players.get(this.hostId);
    if (currentHost && currentHost.connected) {
      for (const p of this.players.values()) {
        p.isHost = p.id === this.hostId;
      }
      return;
    }

    const nextHost = this.getConnectedPlayers()[0] || null;
    this.hostId = nextHost ? nextHost.id : this.hostId;
    for (const p of this.players.values()) {
      p.isHost = Boolean(nextHost && p.id === nextHost.id);
      if (p.isHost) p.isReady = true;
    }
  }

  toggleReady(playerId) {
    const player = this.players.get(playerId);
    if (!player || this.status !== 'lobby') return null;
    player.isReady = player.isHost ? true : !player.isReady;
    this.notifyUpdated();
    return player;
  }

  startGame(requesterId) {
    if (requesterId !== this.hostId) {
      return { ok: false, error: 'Only the room host can start the game.' };
    }
    if (this.status === 'playing') {
      return { ok: false, error: 'The game is already in progress.' };
    }
    if (this.getConnectedPlayers().length < 2) {
      return { ok: false, error: 'At least 2 connected players are required to start.' };
    }
    this.game.start();
    this.notifyUpdated();
    return { ok: true };
  }

  playAgain(requesterId) {
    if (requesterId !== this.hostId) {
      return { ok: false, error: 'Only the room host can restart the room.' };
    }
    this.game.resetToLobby();
    this.notifyUpdated();
    return { ok: true };
  }

  broadcast(event, payload) {
    this.io.to(this.roomCode).emit(event, payload);
  }

  notifyUpdated() {
    if (typeof this.onRoomUpdated === 'function') {
      this.onRoomUpdated(this);
    }
  }

  toPublicJSON() {
    return {
      roomCode: this.roomCode,
      hostId: this.hostId,
      settings: {
        ...this.settings,
        customWordsCount: this.settings.customWords.length,
      },
      status: this.status,
      playerCount: this.getConnectedPlayers().length,
      maxPlayers: this.settings.maxPlayers,
      players: this.getLeaderboard(),
      createdAt: this.createdAt,
    };
  }

  toSummaryJSON() {
    return {
      roomCode: this.roomCode,
      status: this.status,
      playerCount: this.getConnectedPlayers().length,
      maxPlayers: this.settings.maxPlayers,
      rounds: this.settings.rounds,
      drawTime: this.settings.drawTime,
      category: this.settings.category,
      isPublic: this.settings.isPublic,
    };
  }

  destroy() {
    this.game.clearTimers();
  }
}

module.exports = Room;
