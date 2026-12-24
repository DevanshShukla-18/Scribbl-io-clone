const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      index: true,
      unique: true,
    },
    playerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
    },
    avatar: {
      color: { type: String, default: '#6366f1' },
      emoji: { type: String, default: '🎨' },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

module.exports = mongoose.model('Player', playerSchema);
