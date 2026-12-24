const roomManager = require('../classes/RoomManager');
const { isDbConnected } = require('../config/db');
const { getCategories } = require('../services/wordService');
const { getRecentHistory } = require('../services/persistenceService');
const { sanitizeRoomCode, sanitizeSettings } = require('../utils/validators');
const { generateId } = require('../utils/codeGenerator');

const getHealth = (_req, res) => {
  res.json({
    ok: true,
    status: 'healthy',
    database: isDbConnected() ? 'connected' : 'in-memory',
    activeRooms: roomManager.rooms.size,
    timestamp: new Date().toISOString(),
  });
};

const listWordCategories = (_req, res) => {
  res.json({
    ok: true,
    categories: getCategories(),
  });
};

const listPublicRooms = (_req, res) => {
  res.json({
    ok: true,
    rooms: roomManager.getPublicRooms(),
  });
};

const getRoomInfo = (req, res) => {
  const code = sanitizeRoomCode(req.params.roomCode);
  if (!code) {
    return res.status(400).json({ ok: false, error: 'Invalid room code format.' });
  }

  const room = roomManager.getRoom(code);
  if (!room) {
    return res.status(404).json({ ok: false, error: `Room "${code}" was not found.` });
  }

  return res.json({
    ok: true,
    room: room.toSummaryJSON(),
  });
};

const createRoomViaRest = (req, res) => {
  const settings = sanitizeSettings(req.body?.settings || req.body || {});
  const hostId = req.body?.hostId || generateId('usr');
  const room = roomManager.createRoom({ hostId, settings });

  res.status(201).json({
    ok: true,
    room: room.toSummaryJSON(),
    hostId,
  });
};

const listGameHistory = async (_req, res) => {
  const history = await getRecentHistory(20);
  res.json({
    ok: true,
    databaseConnected: isDbConnected(),
    history: history || [],
  });
};

module.exports = {
  getHealth,
  listWordCategories,
  listPublicRooms,
  getRoomInfo,
  createRoomViaRest,
  listGameHistory,
};
