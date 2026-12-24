const { isDbConnected } = require('../config/db');
const PlayerModel = require('../models/Player');
const RoomModel = require('../models/Room');
const GameHistoryModel = require('../models/GameHistory');

const safeExec = async (label, fn) => {
  if (!isDbConnected()) return null;
  try {
    return await fn();
  } catch (err) {
    console.warn(`[DB:${label}] ${err.message}`);
    return null;
  }
};

const upsertPlayer = (player) =>
  safeExec('upsertPlayer', () =>
    PlayerModel.findOneAndUpdate(
      { playerId: player.id },
      {
        playerId: player.id,
        playerName: player.name,
        avatar: player.avatar,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  );

const syncRoomSnapshot = (room) =>
  safeExec('syncRoomSnapshot', () =>
    RoomModel.findOneAndUpdate(
      { roomCode: room.roomCode },
      {
        roomCode: room.roomCode,
        hostId: room.hostId,
        players: room.getPlayersArray().map((p) => ({
          playerId: p.id,
          playerName: p.name,
          avatar: p.avatar,
          score: p.score,
          isHost: p.isHost,
        })),
        settings: room.settings,
        status: room.status,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  );

const saveGameHistory = ({ roomCode, leaderboard, totalRounds }) =>
  safeExec('saveGameHistory', () => {
    const winner = leaderboard[0] || { playerId: null, playerName: 'No winner', score: 0 };
    return GameHistoryModel.create({
      roomCode,
      players: leaderboard.map((p) => p.playerName),
      finalScores: leaderboard.map((p) => ({
        playerId: p.playerId,
        playerName: p.playerName,
        avatar: p.avatar,
        score: p.score,
        rank: p.rank,
      })),
      winner: {
        playerId: winner.playerId,
        playerName: winner.playerName,
        score: winner.score,
      },
      totalRounds,
    });
  });

const getRecentHistory = (limit = 15) =>
  safeExec('getRecentHistory', () =>
    GameHistoryModel.find().sort({ createdAt: -1 }).limit(limit).lean()
  );

module.exports = {
  upsertPlayer,
  syncRoomSnapshot,
  saveGameHistory,
  getRecentHistory,
};
