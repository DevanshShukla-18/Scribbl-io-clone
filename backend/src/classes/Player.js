/**
 * OOP Player entity representing a connected or temporarily disconnected participant.
 */
class Player {
  constructor({ id, socketId, name, avatar, isHost = false }) {
    this.id = id;
    this.socketId = socketId;
    this.name = name;
    this.avatar = avatar || { color: '#6366f1', emoji: '🎨' };
    this.isHost = Boolean(isHost);
    this.isReady = Boolean(isHost);
    this.score = 0;
    this.roundScore = 0;
    this.hasGuessed = false;
    this.connected = true;
    this.disconnectedAt = null;
    this.lastMessageAt = 0;
    this.joinedAt = Date.now();
  }

  resetForGame() {
    this.score = 0;
    this.roundScore = 0;
    this.hasGuessed = false;
  }

  resetForRound() {
    this.roundScore = 0;
    this.hasGuessed = false;
  }

  addScore(points) {
    if (!Number.isFinite(points) || points <= 0) return;
    this.score += points;
    this.roundScore += points;
  }

  reconnect(socketId) {
    this.socketId = socketId;
    this.connected = true;
    this.disconnectedAt = null;
  }

  disconnect() {
    this.connected = false;
    this.disconnectedAt = Date.now();
  }

  toPublicJSON() {
    return {
      playerId: this.id,
      playerName: this.name,
      avatar: this.avatar,
      isHost: this.isHost,
      isReady: this.isReady,
      score: this.score,
      roundScore: this.roundScore,
      hasGuessed: this.hasGuessed,
      connected: this.connected,
    };
  }
}

module.exports = Player;
