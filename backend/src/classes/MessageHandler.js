const scoring = require('../config/scoring');

/**
 * OOP MessageHandler encapsulating chat validation, rate limiting,
 * guess routing, and anti-spoiling rules.
 */
class MessageHandler {
  static sanitizeText(raw) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, scoring.MAX_CHAT_LENGTH);
  }

  static checkRateLimit(player) {
    const now = Date.now();
    if (now - player.lastMessageAt < scoring.CHAT_RATE_LIMIT_MS) {
      return false;
    }
    player.lastMessageAt = now;
    return true;
  }

  static handleChat(room, player, rawText) {
    const text = MessageHandler.sanitizeText(rawText);
    if (!text) return { ok: false, error: 'Message cannot be empty.' };
    if (!MessageHandler.checkRateLimit(player)) {
      return { ok: false, error: 'You are sending messages too fast.' };
    }

    const game = room.game;

    // During active drawing, evaluate guesses automatically unless the sender already guessed or is drawing
    if (game.phase === 'drawing') {
      if (player.id === game.drawerId) {
        // Prevent the drawer from accidentally typing or spoiling the secret word
        const normalizedWord = (game.secretWord || '').toLowerCase();
        if (normalizedWord && text.toLowerCase().includes(normalizedWord)) {
          return { ok: false, error: 'You cannot type the secret word while drawing!' };
        }
        const msg = game.addMessage({
          type: 'chat',
          playerId: player.id,
          playerName: player.name,
          avatar: player.avatar,
          text,
        });
        room.broadcast('chat_message', msg);
        return { ok: true, mode: 'chat' };
      }

      if (player.hasGuessed) {
        // Already guessed players chat only with other guessed players & drawer so they don't spoil it
        const msg = game.addMessage({
          type: 'guessed_chat',
          playerId: player.id,
          playerName: player.name,
          avatar: player.avatar,
          text,
        });
        for (const recipient of room.getConnectedPlayers()) {
          if (recipient.id === game.drawerId || recipient.hasGuessed) {
            if (recipient.socketId) {
              room.io.to(recipient.socketId).emit('chat_message', msg);
            }
          }
        }
        return { ok: true, mode: 'guessed_chat' };
      }

      // Otherwise treat input as a guess!
      return MessageHandler.handleGuess(room, player, text, true);
    }

    const msg = game.addMessage({
      type: 'chat',
      playerId: player.id,
      playerName: player.name,
      avatar: player.avatar,
      text,
    });
    room.broadcast('chat_message', msg);
    return { ok: true, mode: 'chat' };
  }

  static handleGuess(room, player, rawText, skipRateCheck = false) {
    const text = MessageHandler.sanitizeText(rawText);
    if (!text) return { ok: false, error: 'Guess cannot be empty.' };
    if (!skipRateCheck && !MessageHandler.checkRateLimit(player)) {
      return { ok: false, error: 'You are guessing too fast.' };
    }

    const game = room.game;
    if (game.phase !== 'drawing') {
      return { ok: false, error: 'You can only guess while someone is drawing.' };
    }
    if (player.id === game.drawerId) {
      return { ok: false, error: 'The drawer cannot guess their own word.' };
    }
    if (player.hasGuessed) {
      return { ok: false, error: 'You already guessed this word!' };
    }

    const outcome = game.processGuess(player, text);
    if (outcome.status === 'correct') {
      return { ok: true, mode: 'guess_correct', points: outcome.points };
    }
    if (outcome.status === 'close') {
      return { ok: true, mode: 'guess_close' };
    }
    if (outcome.status === 'wrong') {
      const msg = game.addMessage({
        type: 'chat',
        playerId: player.id,
        playerName: player.name,
        avatar: player.avatar,
        text,
      });
      room.broadcast('chat_message', msg);
      return { ok: true, mode: 'guess_wrong' };
    }

    return { ok: false, error: 'Invalid guess.' };
  }
}

module.exports = MessageHandler;
