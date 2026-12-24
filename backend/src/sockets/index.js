const { Server } = require('socket.io');
const { CLIENT_ORIGINS, NODE_ENV } = require('../config/env');
const roomManager = require('../classes/RoomManager');
const registerHandlers = require('./registerHandlers');

const isOriginAllowed = (origin) => {
  if (!origin) return true; // Non-browser tools / same-origin
  if (CLIENT_ORIGINS.includes('*')) return true;
  if (CLIENT_ORIGINS.includes(origin.replace(/\/+$/, ''))) return true;
  if (NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  return false;
};

const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 25000,
    pingInterval: 10000,
  });

  roomManager.attachIO(io);

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);
    registerHandlers(io, socket);
  });

  // Periodic cleanup for abandoned empty rooms
  const cleanupTimer = setInterval(() => {
    roomManager.cleanupEmptyRooms();
  }, 60 * 1000);
  cleanupTimer.unref();

  return io;
};

module.exports = {
  initSocketServer,
  isOriginAllowed,
};
