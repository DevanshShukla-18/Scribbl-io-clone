const mongoose = require('mongoose');

const roomPlayerSnapshotSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true },
    playerName: { type: String, required: true },
    avatar: {
      color: { type: String, default: '#6366f1' },
      emoji: { type: String, default: '🎨' },
    },
    score: { type: Number, default: 0 },
    isHost: { type: Boolean, default: false },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    hostId: {
      type: String,
      required: true,
    },
    players: {
      type: [roomPlayerSnapshotSchema],
      default: [],
    },
    settings: {
      maxPlayers: { type: Number, default: 8, min: 2, max: 20 },
      rounds: { type: Number, default: 3, min: 2, max: 10 },
      drawTime: { type: Number, default: 80, min: 15, max: 240 },
      wordCount: { type: Number, default: 3, min: 1, max: 5 },
      hints: { type: Number, default: 2, min: 0, max: 5 },
      isPublic: { type: Boolean, default: true },
      category: { type: String, default: 'all' },
      wordMode: {
        type: String,
        enum: ['normal', 'hidden', 'combination'],
        default: 'normal',
      },
      customWords: { type: [String], default: [] },
    },
    status: {
      type: String,
      enum: ['lobby', 'playing', 'finished', 'closed'],
      default: 'lobby',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

module.exports = mongoose.model('Room', roomSchema);
