const http = require('http');
const express = require('express');
const cors = require('cors');
const { PORT, NODE_ENV } = require('./config/env');
const { connectDatabase } = require('./config/db');
const { initSocketServer, isOriginAllowed } = require('./sockets');
const metaRoutes = require('./routes/metaRoutes');
const roomRoutes = require('./routes/roomRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Root welcome route
app.get('/', (_req, res) => {
  res.json({
    ok: true,
    name: 'Draw & Guess API',
    version: '1.0.0',
    message: 'Socket.IO real-time multiplayer backend is running.',
  });
});

// REST API routes
app.use('/api', metaRoutes);
app.use('/api/rooms', roomRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Socket.IO server
const io = initSocketServer(server);

const startServer = async () => {
  await connectDatabase();
  server.listen(PORT, () => {
    console.log(`[Server] Draw & Guess backend running on http://localhost:${PORT} (${NODE_ENV})`);
  });
};

// Graceful shutdown
const shutdown = () => {
  console.log('[Server] Shutting down gracefully...');
  io.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();
