const mongoose = require('mongoose');

const finalScoreSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true },
    playerName: { type: String, required: true },
    avatar: {
      color: { type: String, default: '#6366f1' },
      emoji: { type: String, default: '🎨' },
    },
    score: { type: Number, required: true },
    rank: { type: Number, required: true },
  },
  { _id: false }
);

const gameHistorySchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    players: {
      type: [String],
      default: [],
    },
    finalScores: {
      type: [finalScoreSchema],
      default: [],
    },
    winner: {
      playerId: { type: String, default: null },
      playerName: { type: String, default: 'Unknown' },
      score: { type: Number, default: 0 },
    },
    totalRounds: {
      type: Number,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

module.exports = mongoose.model('GameHistory', gameHistorySchema);
