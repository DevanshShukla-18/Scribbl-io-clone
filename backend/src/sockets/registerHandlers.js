const roomManager = require('../classes/RoomManager');
const MessageHandler = require('../classes/MessageHandler');
const { upsertPlayer } = require('../services/persistenceService');
const { generateId } = require('../utils/codeGenerator');
const {
  sanitizePlayerName,
  sanitizeRoomCode,
  sanitizeAvatar,
  sanitizeCoord,
  sanitizeColor,
  sanitizeBrushSize,
} = require('../utils/validators');

const ackSafe = (ack, payload) => {
  if (typeof ack === 'function') {
    ack(payload);
  }
};

const leaveCurrentRoom = (io, socket, explicitLeave = false) => {
  const session = roomManager.unbindSocket(socket.id);
  if (!session) return;

  const room = roomManager.getRoom(session.roomCode);
  if (!room) return;

  socket.leave(room.roomCode);

  const player = explicitLeave
    ? room.removePlayer(session.playerId)
    : room.disconnectPlayer(session.playerId);

  if (player) {
    room.broadcast('player_left', {
      playerId: player.id,
      playerName: player.name,
      players: room.getLeaderboard(),
      hostId: room.hostId,
    });

    const msg = room.game.addMessage({
      type: 'system',
      text: explicitLeave
        ? `${player.name} left the room.`
        : `${player.name} disconnected.`,
    });
    room.broadcast('chat_message', msg);
    room.game.broadcastGameState();
  }
};

const getActiveContext = (socket) => {
  const session = roomManager.getSocketSession(socket.id);
  if (!session) return null;
  const room = roomManager.getRoom(session.roomCode);
  if (!room) return null;
  const player = room.getPlayer(session.playerId);
  if (!player) return null;
  return { room, player };
};

const registerHandlers = (io, socket) => {
  // ─── Room & Lobby ──────────────────────────────────────────────────────────

  socket.on('create_room', (payload = {}, ack) => {
    try {
      const hostName = sanitizePlayerName(payload.hostName || payload.playerName);
      if (!hostName || hostName.length < 2) {
        return ackSafe(ack, { ok: false, error: 'Please enter a name (at least 2 characters).' });
      }

      // Leave previous room if any
      leaveCurrentRoom(io, socket, true);

      const playerId =
        typeof payload.playerId === 'string' && payload.playerId.trim()
          ? payload.playerId.trim().slice(0, 48)
          : generateId('usr');
      const avatar = sanitizeAvatar(payload.avatar);

      const room = roomManager.createRoom({
        hostId: playerId,
        settings: payload.settings || {},
      });

      const addResult = room.addPlayer({
        id: playerId,
        socketId: socket.id,
        name: hostName,
        avatar,
      });

      if (!addResult.ok) {
        return ackSafe(ack, { ok: false, error: addResult.error });
      }

      roomManager.bindSocket(socket.id, room.roomCode, playerId);
      socket.join(room.roomCode);
      upsertPlayer(addResult.player);

      const welcomeMsg = room.game.addMessage({
        type: 'system',
        text: `${hostName} created the room! Share code ${room.roomCode} to invite friends.`,
      });

      const roomData = room.toPublicJSON();
      const gameState = room.game.toPublicState(playerId);

      socket.emit('game_state', gameState);
      socket.emit('chat_message', welcomeMsg);
      room.broadcast('player_joined', {
        player: addResult.player.toPublicJSON(),
        players: room.getLeaderboard(),
        hostId: room.hostId,
      });

      return ackSafe(ack, {
        ok: true,
        roomCode: room.roomCode,
        playerId,
        room: roomData,
        gameState,
        messages: room.game.messages,
        canvas: room.game.getCanvasSnapshot(),
      });
    } catch (err) {
      console.error('[Socket:create_room]', err);
      return ackSafe(ack, { ok: false, error: 'Could not create room. Please try again.' });
    }
  });

  socket.on('join_room', (payload = {}, ack) => {
    try {
      const roomCode = sanitizeRoomCode(payload.roomCode || payload.roomId);
      const playerName = sanitizePlayerName(payload.playerName);
      if (!roomCode) {
        return ackSafe(ack, { ok: false, error: 'Please enter a valid room code.' });
      }
      if (!playerName || playerName.length < 2) {
        return ackSafe(ack, { ok: false, error: 'Please enter a name (at least 2 characters).' });
      }

      const room = roomManager.getRoom(roomCode);
      if (!room) {
        return ackSafe(ack, {
          ok: false,
          error: `Room "${roomCode}" not found. Check the code and try again.`,
        });
      }

      const playerId =
        typeof payload.playerId === 'string' && payload.playerId.trim()
          ? payload.playerId.trim().slice(0, 48)
          : generateId('usr');

      // Ensure socket leaves any different room first
      const prev = roomManager.getSocketSession(socket.id);
      if (prev && prev.roomCode !== roomCode) {
        leaveCurrentRoom(io, socket, true);
      }

      const avatar = sanitizeAvatar(payload.avatar);
      const addResult = room.addPlayer({
        id: playerId,
        socketId: socket.id,
        name: playerName,
        avatar,
      });

      if (!addResult.ok) {
        return ackSafe(ack, { ok: false, error: addResult.error });
      }

      roomManager.bindSocket(socket.id, room.roomCode, playerId);
      socket.join(room.roomCode);
      upsertPlayer(addResult.player);

      const sysMsg = room.game.addMessage({
        type: 'system',
        text: addResult.reconnected
          ? `${playerName} reconnected!`
          : `${playerName} joined the room!`,
      });

      const roomData = room.toPublicJSON();
      const gameState = room.game.toPublicState(playerId);
      const canvasSnapshot = room.game.getCanvasSnapshot();

      room.broadcast('player_joined', {
        player: addResult.player.toPublicJSON(),
        players: room.getLeaderboard(),
        hostId: room.hostId,
      });
      room.broadcast('chat_message', sysMsg);
      socket.emit('game_state', gameState);
      socket.emit('canvas_sync', canvasSnapshot);

      return ackSafe(ack, {
        ok: true,
        roomCode: room.roomCode,
        playerId,
        reconnected: addResult.reconnected,
        room: roomData,
        gameState,
        messages: room.game.messages,
        canvas: canvasSnapshot,
      });
    } catch (err) {
      console.error('[Socket:join_room]', err);
      return ackSafe(ack, { ok: false, error: 'Could not join room. Please try again.' });
    }
  });

  socket.on('leave_room', (_payload, ack) => {
    leaveCurrentRoom(io, socket, true);
    ackSafe(ack, { ok: true });
  });

  socket.on('toggle_ready', (_payload, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const updated = ctx.room.toggleReady(ctx.player.id);
    if (!updated) {
      return ackSafe(ack, { ok: false, error: 'Cannot change ready status right now.' });
    }

    ctx.room.broadcast('player_joined', {
      player: updated.toPublicJSON(),
      players: ctx.room.getLeaderboard(),
      hostId: ctx.room.hostId,
    });
    return ackSafe(ack, { ok: true, isReady: updated.isReady });
  });

  socket.on('kick_player', (payload = {}, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const targetId = payload.playerId;
    const targetPlayer = ctx.room.getPlayer(targetId);
    const result = ctx.room.kickPlayer(ctx.player.id, targetId);
    if (!result.ok) return ackSafe(ack, result);

    if (targetPlayer && targetPlayer.socketId) {
      io.to(targetPlayer.socketId).emit('kicked', {
        reason: 'You were removed from the room by the host.',
      });
      const targetSocket = io.sockets.sockets.get(targetPlayer.socketId);
      if (targetSocket) {
        roomManager.unbindSocket(targetSocket.id);
        targetSocket.leave(ctx.room.roomCode);
      }
    }

    const msg = ctx.room.game.addMessage({
      type: 'system',
      text: `${result.target.name} was removed by the host.`,
    });
    ctx.room.broadcast('player_left', {
      playerId: result.target.id,
      playerName: result.target.name,
      players: ctx.room.getLeaderboard(),
      hostId: ctx.room.hostId,
    });
    ctx.room.broadcast('chat_message', msg);
    ctx.room.game.broadcastGameState();
    return ackSafe(ack, { ok: true });
  });

  socket.on('start_game', (_payload, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const result = ctx.room.startGame(ctx.player.id);
    if (!result.ok) return ackSafe(ack, result);

    ctx.room.broadcast('player_joined', {
      player: ctx.player.toPublicJSON(),
      players: ctx.room.getLeaderboard(),
      hostId: ctx.room.hostId,
    });
    return ackSafe(ack, { ok: true });
  });

  socket.on('play_again', (_payload, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const result = ctx.room.playAgain(ctx.player.id);
    if (!result.ok) return ackSafe(ack, result);

    const msg = ctx.room.game.addMessage({
      type: 'system',
      text: `${ctx.player.name} returned the room to the lobby for a new game!`,
    });
    ctx.room.broadcast('room_reset', {
      room: ctx.room.toPublicJSON(),
    });
    ctx.room.broadcast('chat_message', msg);
    ctx.room.game.broadcastGameState();
    return ackSafe(ack, { ok: true });
  });

  // ─── Game State ────────────────────────────────────────────────────────────

  socket.on('word_chosen', (payload = {}, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const result = ctx.room.game.chooseWord(ctx.player.id, payload.word);
    return ackSafe(ack, result);
  });

  // ─── Drawing (strictly drawer-only on server!) ────────────────────────────

  socket.on('draw_start', (payload = {}) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return;
    if (ctx.room.game.phase !== 'drawing') return;
    if (ctx.player.id !== ctx.room.game.drawerId) return;

    const x = sanitizeCoord(payload.x);
    const y = sanitizeCoord(payload.y);
    if (x === null || y === null) return;

    const tool = payload.tool === 'eraser' ? 'eraser' : 'brush';
    const color = sanitizeColor(payload.color);
    const size = sanitizeBrushSize(payload.size);

    const stroke = ctx.room.game.startStroke({ tool, color, size, x, y });
    if (!stroke) return;

    // Broadcast draw_data to all (including drawer for consistency)
    ctx.room.broadcast('draw_data', {
      type: 'start',
      strokeId: stroke.id,
      tool: stroke.tool,
      color: stroke.color,
      size: stroke.size,
      x,
      y,
    });
  });

  socket.on('draw_move', (payload = {}) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return;
    if (ctx.room.game.phase !== 'drawing') return;
    if (ctx.player.id !== ctx.room.game.drawerId) return;

    const x = sanitizeCoord(payload.x);
    const y = sanitizeCoord(payload.y);
    if (x === null || y === null) return;

    const point = ctx.room.game.moveStroke({ x, y });
    if (!point) return;

    ctx.room.broadcast('draw_data', {
      type: 'move',
      strokeId: point.id,
      tool: point.tool,
      color: point.color,
      size: point.size,
      x: point.x,
      y: point.y,
    });
  });

  socket.on('draw_end', () => {
    const ctx = getActiveContext(socket);
    if (!ctx) return;
    if (ctx.room.game.phase !== 'drawing') return;
    if (ctx.player.id !== ctx.room.game.drawerId) return;

    const finished = ctx.room.game.endStroke();
    if (!finished) return;

    ctx.room.broadcast('draw_data', {
      type: 'end',
      strokeId: finished.id,
    });
  });

  socket.on('canvas_clear', (_payload, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });
    if (ctx.player.id !== ctx.room.game.drawerId) {
      return ackSafe(ack, { ok: false, error: 'Only the drawer can clear the canvas.' });
    }

    if (ctx.room.game.clearCanvas()) {
      ctx.room.broadcast('canvas_clear', { drawerId: ctx.player.id });
    }
    return ackSafe(ack, { ok: true });
  });

  socket.on('draw_undo', (_payload, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });
    if (ctx.player.id !== ctx.room.game.drawerId) {
      return ackSafe(ack, { ok: false, error: 'Only the drawer can undo strokes.' });
    }

    if (ctx.room.game.undoStroke()) {
      ctx.room.broadcast('draw_undo', {
        strokes: ctx.room.game.strokes,
      });
    }
    return ackSafe(ack, { ok: true });
  });

  socket.on('request_canvas_sync', () => {
    const ctx = getActiveContext(socket);
    if (!ctx) return;
    socket.emit('canvas_sync', ctx.room.game.getCanvasSnapshot());
  });

  // ─── Chat & Guessing ───────────────────────────────────────────────────────

  socket.on('guess', (payload = {}, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const result = MessageHandler.handleGuess(ctx.room, ctx.player, payload.text);
    return ackSafe(ack, result);
  });

  socket.on('chat', (payload = {}, ack) => {
    const ctx = getActiveContext(socket);
    if (!ctx) return ackSafe(ack, { ok: false, error: 'You are not in a room.' });

    const result = MessageHandler.handleChat(ctx.room, ctx.player, payload.text);
    return ackSafe(ack, result);
  });

  // ─── Disconnect ────────────────────────────────────────────────────────────

  socket.on('disconnect', () => {
    leaveCurrentRoom(io, socket, false);
  });
};

module.exports = registerHandlers;
