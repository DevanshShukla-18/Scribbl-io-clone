const scoring = require('../config/scoring');
const {
  pickWordOptions,
  buildMaskedHint,
  pickNextHintIndex,
  evaluateGuess,
} = require('../services/wordService');
const { generateId } = require('../utils/codeGenerator');

/**
 * OOP Game engine encapsulating round lifecycle, turn order, word hints,
 * stroke history, scoring, and server-authoritative timers.
 */
class Game {
  constructor(room, io) {
    this.room = room;
    this.io = io;

    this.phase = 'lobby'; // lobby | choosing_word | drawing | round_end | game_over
    this.round = 0;
    this.totalRounds = room.settings.rounds;
    this.drawTime = room.settings.drawTime;

    this.turnOrder = [];
    this.turnIndex = -1;
    this.drawerId = null;

    this.wordOptions = []; // Array<{ word, category }>
    this.secretWord = null;
    this.wordCategory = null;
    this.activeWordMode = 'normal';
    this.revealedIndices = new Set();
    this.usedWords = new Set();

    this.guessedPlayerIds = new Set();
    this.strokes = [];
    this.activeStroke = null;
    this.messages = []; // Recent chat/system history (max 100)

    this.phaseStartedAt = null;
    this.phaseEndsAt = null;
    this.remainingSeconds = 0;

    // Timer handles
    this.wordChoiceTimer = null;
    this.roundTimer = null;
    this.tickInterval = null;
    this.hintTimers = [];
    this.nextTurnTimer = null;

    this.lastRoundSummary = null;
    this.lastGameOver = null;
  }

  clearTimers() {
    if (this.wordChoiceTimer) {
      clearTimeout(this.wordChoiceTimer);
      this.wordChoiceTimer = null;
    }
    if (this.roundTimer) {
      clearTimeout(this.roundTimer);
      this.roundTimer = null;
    }
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.nextTurnTimer) {
      clearTimeout(this.nextTurnTimer);
      this.nextTurnTimer = null;
    }
    for (const timer of this.hintTimers) {
      clearTimeout(timer);
    }
    this.hintTimers = [];
  }

  addMessage(msg) {
    const entry = {
      id: generateId('msg'),
      timestamp: Date.now(),
      ...msg,
    };
    this.messages.push(entry);
    if (this.messages.length > 100) {
      this.messages.shift();
    }
    return entry;
  }

  start() {
    this.clearTimers();
    this.totalRounds = this.room.settings.rounds;
    this.drawTime = this.room.settings.drawTime;
    this.round = 1;
    this.usedWords.clear();
    this.messages = [];
    this.lastRoundSummary = null;
    this.lastGameOver = null;

    for (const player of this.room.players.values()) {
      player.resetForGame();
    }

    this.turnOrder = this.room
      .getConnectedPlayers()
      .map((p) => p.id);
    this.turnIndex = -1;

    this.room.status = 'playing';
    this.addMessage({
      type: 'system',
      text: `Game started! ${this.totalRounds} rounds, ${this.drawTime}s per turn.`,
    });

    this.advanceTurn();
  }

  resetToLobby() {
    this.clearTimers();
    this.phase = 'lobby';
    this.round = 0;
    this.turnOrder = [];
    this.turnIndex = -1;
    this.drawerId = null;
    this.wordOptions = [];
    this.secretWord = null;
    this.wordCategory = null;
    this.revealedIndices.clear();
    this.guessedPlayerIds.clear();
    this.strokes = [];
    this.activeStroke = null;
    this.phaseEndsAt = null;
    this.remainingSeconds = 0;
    this.lastRoundSummary = null;
    this.lastGameOver = null;
    this.room.status = 'lobby';

    for (const player of this.room.players.values()) {
      player.resetForGame();
      player.isReady = player.isHost;
    }
  }

  enqueueLateJoiner(playerId) {
    if (this.phase === 'lobby' || this.phase === 'game_over') return;
    if (!this.turnOrder.includes(playerId)) {
      this.turnOrder.push(playerId);
    }
  }

  findNextConnectedDrawerIndex() {
    let idx = this.turnIndex + 1;
    while (idx < this.turnOrder.length) {
      const candidate = this.room.players.get(this.turnOrder[idx]);
      if (candidate && candidate.connected) {
        return idx;
      }
      idx += 1;
    }
    return -1;
  }

  advanceTurn() {
    this.clearTimers();

    const connected = this.room.getConnectedPlayers();
    if (connected.length < 2) {
      this.finishGame('Not enough connected players to continue.');
      return;
    }

    let nextIdx = this.findNextConnectedDrawerIndex();
    if (nextIdx === -1) {
      // Completed everyone's turn for this round
      if (this.round >= this.totalRounds) {
        this.finishGame();
        return;
      }
      this.round += 1;
      this.turnOrder = connected.map((p) => p.id);
      this.turnIndex = -1;
      nextIdx = this.findNextConnectedDrawerIndex();
      if (nextIdx === -1) {
        this.finishGame();
        return;
      }
    }

    this.turnIndex = nextIdx;
    this.drawerId = this.turnOrder[this.turnIndex];
    const drawer = this.room.players.get(this.drawerId);

    // Reset round-specific state
    for (const player of this.room.players.values()) {
      player.resetForRound();
    }
    this.guessedPlayerIds.clear();
    this.strokes = [];
    this.activeStroke = null;
    this.secretWord = null;
    this.wordCategory = null;
    this.revealedIndices.clear();
    this.lastRoundSummary = null;

    // Pick effective word mode
    if (this.room.settings.wordMode === 'combination') {
      this.activeWordMode = Math.random() < 0.5 ? 'normal' : 'hidden';
    } else {
      this.activeWordMode = this.room.settings.wordMode;
    }

    // Select word options for drawer
    this.wordOptions = pickWordOptions({
      count: this.room.settings.wordCount,
      category: this.room.settings.category,
      customWords: this.room.settings.customWords,
      usedWords: this.usedWords,
    });

    this.phase = 'choosing_word';
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = this.phaseStartedAt + scoring.WORD_CHOICE_TIMEOUT_MS;
    this.remainingSeconds = Math.ceil(scoring.WORD_CHOICE_TIMEOUT_MS / 1000);

    // Clear canvas across all clients for the new turn
    this.io.to(this.room.roomCode).emit('canvas_clear', { drawerId: this.drawerId });

    const sysMsg = this.addMessage({
      type: 'system',
      text: `Round ${this.round}/${this.totalRounds} — ${drawer.name} is choosing a word...`,
    });
    this.io.to(this.room.roomCode).emit('chat_message', sysMsg);

    // Broadcast round_start — ONLY the drawer receives wordOptions!
    for (const player of this.room.players.values()) {
      if (!player.connected || !player.socketId) continue;
      const isDrawer = player.id === this.drawerId;
      this.io.to(player.socketId).emit('round_start', {
        round: this.round,
        totalRounds: this.totalRounds,
        drawerId: this.drawerId,
        drawerName: drawer.name,
        drawTime: this.drawTime,
        wordOptions: isDrawer ? this.wordOptions : [],
        wordMode: this.activeWordMode,
        choiceTime: Math.ceil(scoring.WORD_CHOICE_TIMEOUT_MS / 1000),
      });
    }

    this.broadcastGameState();
    this.startTickInterval();

    // Auto-select a random word if the drawer takes too long
    this.wordChoiceTimer = setTimeout(() => {
      if (this.phase === 'choosing_word' && this.wordOptions.length > 0) {
        const autoPick = this.wordOptions[Math.floor(Math.random() * this.wordOptions.length)];
        this.chooseWord(this.drawerId, autoPick.word);
      }
    }, scoring.WORD_CHOICE_TIMEOUT_MS);
  }

  chooseWord(playerId, chosenWord) {
    if (this.phase !== 'choosing_word') {
      return { ok: false, error: 'Not currently choosing a word.' };
    }
    if (playerId !== this.drawerId) {
      return { ok: false, error: 'Only the current drawer can choose the word.' };
    }

    const match = this.wordOptions.find(
      (opt) => opt.word.toLowerCase() === String(chosenWord || '').trim().toLowerCase()
    );
    if (!match) {
      return { ok: false, error: 'Invalid word choice.' };
    }

    this.clearTimers();
    this.secretWord = match.word;
    this.wordCategory = match.category;
    this.usedWords.add(match.word);
    this.wordOptions = [];
    this.revealedIndices.clear();

    this.phase = 'drawing';
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = this.phaseStartedAt + this.drawTime * 1000;
    this.remainingSeconds = this.drawTime;

    const drawer = this.room.players.get(this.drawerId);
    const sysMsg = this.addMessage({
      type: 'system',
      text: `${drawer ? drawer.name : 'Drawer'} is drawing now! Start guessing!`,
    });
    this.io.to(this.room.roomCode).emit('chat_message', sysMsg);

    this.broadcastGameState();
    this.startTickInterval();
    this.scheduleHints();

    this.roundTimer = setTimeout(() => {
      if (this.phase === 'drawing') {
        this.endRound('time_up');
      }
    }, this.drawTime * 1000);

    return { ok: true, word: this.secretWord };
  }

  scheduleHints() {
    const hintsCount = this.room.settings.hints;
    if (!hintsCount || hintsCount <= 0 || !this.secretWord) return;

    // Distribute hints evenly across the drawing phase (starting after 25% elapsed)
    const totalMs = this.drawTime * 1000;
    const minStart = Math.min(totalMs * 0.3, 15000);
    const usableWindow = Math.max(2000, totalMs * 0.85 - minStart);

    for (let i = 0; i < hintsCount; i += 1) {
      const delay = Math.round(minStart + (usableWindow / hintsCount) * i);
      const timer = setTimeout(() => {
        if (this.phase !== 'drawing' || !this.secretWord) return;
        const nextIdx = pickNextHintIndex(this.secretWord, this.revealedIndices);
        if (nextIdx === null) return;
        this.revealedIndices.add(nextIdx);

        const maskedHint = this.getPublicHint();
        // Send updated hint to guessers only; drawer keeps seeing full secret word
        for (const player of this.room.players.values()) {
          if (!player.connected || !player.socketId) continue;
          const isDrawer = player.id === this.drawerId;
          this.io.to(player.socketId).emit('hint_update', {
            hints: isDrawer ? this.secretWord : maskedHint,
            wordLength: this.getWordLengths(),
            revealedCount: this.revealedIndices.size,
          });
        }
      }, delay);
      this.hintTimers.push(timer);
    }
  }

  startTickInterval() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    this.tickInterval = setInterval(() => {
      if (!this.phaseEndsAt) return;
      const secs = Math.max(0, Math.ceil((this.phaseEndsAt - Date.now()) / 1000));
      if (secs !== this.remainingSeconds) {
        this.remainingSeconds = secs;
        this.io.to(this.room.roomCode).emit('timer_tick', {
          remainingSeconds: secs,
          phase: this.phase,
        });
      }
    }, 500);
  }

  getPublicHint() {
    if (!this.secretWord) return '';
    return buildMaskedHint(this.secretWord, this.revealedIndices, this.activeWordMode);
  }

  getWordLengths() {
    if (!this.secretWord) return [];
    if (this.activeWordMode === 'hidden' && this.revealedIndices.size === 0) return [];
    return this.secretWord.split(' ').map((part) => part.length);
  }

  processGuess(player, rawText) {
    if (this.phase !== 'drawing' || !this.secretWord) {
      return { handled: false, reason: 'not_drawing' };
    }
    if (player.id === this.drawerId) {
      return { handled: true, blocked: true, reason: 'drawer_cannot_guess' };
    }
    if (this.guessedPlayerIds.has(player.id)) {
      return { handled: true, blocked: true, reason: 'already_guessed' };
    }

    const result = evaluateGuess(rawText, this.secretWord);

    if (result.status === 'correct') {
      const orderIndex = this.guessedPlayerIds.size; // 0 = first guesser
      const timeFraction = this.phaseEndsAt
        ? Math.max(0, Math.min(1, (this.phaseEndsAt - Date.now()) / (this.drawTime * 1000)))
        : 0;

      const basePoints = Math.max(
        scoring.MIN_GUESS_POINTS,
        scoring.FIRST_GUESS_BASE_POINTS - orderIndex * scoring.ORDER_STEP_PENALTY
      );
      const timeBonus = Math.round(timeFraction * scoring.TIME_BONUS_MAX);
      const awardedPoints = basePoints + timeBonus;

      this.guessedPlayerIds.add(player.id);
      player.hasGuessed = true;
      player.addScore(awardedPoints);

      // Drawer earns points for each player who guesses correctly
      const drawer = this.room.players.get(this.drawerId);
      if (drawer) {
        drawer.addScore(scoring.DRAWER_POINTS_PER_GUESS);
      }

      const payload = {
        correct: true,
        playerId: player.id,
        playerName: player.name,
        points: awardedPoints,
        order: orderIndex + 1,
        drawerId: this.drawerId,
        drawerPoints: drawer ? scoring.DRAWER_POINTS_PER_GUESS : 0,
      };
      this.io.to(this.room.roomCode).emit('guess_result', payload);

      const sysMsg = this.addMessage({
        type: 'correct',
        playerId: player.id,
        playerName: player.name,
        points: awardedPoints,
        text: `${player.name} guessed the word! (+${awardedPoints} pts)`,
      });
      this.io.to(this.room.roomCode).emit('chat_message', sysMsg);

      // Check if every connected non-drawer player guessed correctly
      const eligibleGuessers = this.room
        .getConnectedPlayers()
        .filter((p) => p.id !== this.drawerId);

      const allGuessed =
        eligibleGuessers.length > 0 &&
        eligibleGuessers.every((p) => this.guessedPlayerIds.has(p.id));

      if (allGuessed) {
        if (drawer) {
          drawer.addScore(scoring.DRAWER_ALL_GUESSED_BONUS);
        }
        this.endRound('all_guessed');
      } else {
        this.broadcastGameState();
      }

      return { handled: true, status: 'correct', points: awardedPoints };
    }

    if (result.status === 'close') {
      // Notify only the guessing player so the secret word stays protected
      if (player.socketId) {
        this.io.to(player.socketId).emit('guess_result', {
          correct: false,
          close: true,
          playerId: player.id,
          playerName: player.name,
          points: 0,
        });
        this.io.to(player.socketId).emit('chat_message', {
          id: generateId('msg'),
          type: 'close',
          text: `"${rawText}" is very close!`,
          timestamp: Date.now(),
        });
      }
      return { handled: true, status: 'close' };
    }

    // Wrong guess — emit incorrect result privately to guesser and return false so chat can display it
    if (player.socketId) {
      this.io.to(player.socketId).emit('guess_result', {
        correct: false,
        close: false,
        playerId: player.id,
        playerName: player.name,
        points: 0,
      });
    }
    return { handled: true, status: 'wrong' };
  }

  getNextDrawerPreview() {
    const nextIdx = this.findNextConnectedDrawerIndex();
    if (nextIdx !== -1) {
      const p = this.room.players.get(this.turnOrder[nextIdx]);
      return p ? { playerId: p.id, playerName: p.name } : null;
    }
    if (this.round < this.totalRounds) {
      const first = this.room.getConnectedPlayers()[0];
      return first ? { playerId: first.id, playerName: first.name } : null;
    }
    return null;
  }

  endRound(reason = 'time_up') {
    if (this.phase === 'round_end' || this.phase === 'game_over' || this.phase === 'lobby') {
      return;
    }
    this.clearTimers();
    this.phase = 'round_end';
    const revealedWord = this.secretWord || '';
    const scores = this.room.getLeaderboard();
    const nextDrawer = this.getNextDrawerPreview();
    const delaySec = Math.ceil(scoring.ROUND_END_DELAY_MS / 1000);

    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = this.phaseStartedAt + scoring.ROUND_END_DELAY_MS;
    this.remainingSeconds = delaySec;

    this.lastRoundSummary = {
      word: revealedWord,
      category: this.wordCategory,
      reason,
      roundGains: this.room.getPlayersArray().map((p) => ({
        playerId: p.id,
        playerName: p.name,
        avatar: p.avatar,
        roundScore: p.roundScore,
        score: p.score,
        hasGuessed: p.hasGuessed,
        isDrawer: p.id === this.drawerId,
      })),
      nextDrawer,
    };

    const reasonLabel =
      reason === 'all_guessed'
        ? 'Everyone guessed it!'
        : reason === 'drawer_left'
          ? 'The drawer left the game.'
          : 'Time is up!';

    const sysMsg = this.addMessage({
      type: 'system',
      text: `${reasonLabel} The word was "${revealedWord}".`,
    });
    this.io.to(this.room.roomCode).emit('chat_message', sysMsg);

    this.io.to(this.room.roomCode).emit('round_end', {
      word: revealedWord,
      category: this.wordCategory,
      reason,
      scores,
      roundGains: this.lastRoundSummary.roundGains,
      nextDrawer,
      delaySeconds: delaySec,
    });

    this.broadcastGameState();
    this.startTickInterval();

    this.nextTurnTimer = setTimeout(() => {
      this.advanceTurn();
    }, scoring.ROUND_END_DELAY_MS);
  }

  finishGame(reason = 'completed') {
    this.clearTimers();
    this.phase = 'game_over';
    this.room.status = 'finished';
    this.phaseEndsAt = null;
    this.remainingSeconds = 0;

    const leaderboard = this.room.getLeaderboard();
    const winner = leaderboard[0] || null;

    this.lastGameOver = {
      winner,
      leaderboard,
      totalRounds: this.totalRounds,
      reason,
    };

    this.io.to(this.room.roomCode).emit('game_over', this.lastGameOver);
    this.broadcastGameState();

    // Hook for async MongoDB persistence (handled via callback on Room)
    if (typeof this.room.onGameOver === 'function') {
      this.room.onGameOver({
        roomCode: this.room.roomCode,
        leaderboard,
        totalRounds: this.totalRounds,
      });
    }
  }

  // Drawing management
  startStroke({ tool, color, size, x, y }) {
    if (this.phase !== 'drawing') return null;
    if (this.strokes.length >= scoring.MAX_STROKES_PER_ROUND) return null;

    const stroke = {
      id: generateId('stk'),
      tool: tool === 'eraser' ? 'eraser' : 'brush',
      color: tool === 'eraser' ? '#FFFFFF' : color,
      size,
      points: [{ x, y }],
    };
    this.activeStroke = stroke;
    return stroke;
  }

  moveStroke({ x, y }) {
    if (this.phase !== 'drawing' || !this.activeStroke) return null;
    if (this.activeStroke.points.length >= scoring.MAX_POINTS_PER_STROKE) return null;
    this.activeStroke.points.push({ x, y });
    return {
      id: this.activeStroke.id,
      x,
      y,
      tool: this.activeStroke.tool,
      color: this.activeStroke.color,
      size: this.activeStroke.size,
    };
  }

  endStroke() {
    if (!this.activeStroke) return null;
    const finished = this.activeStroke;
    this.strokes.push(finished);
    this.activeStroke = null;
    return finished;
  }

  undoStroke() {
    if (this.phase !== 'drawing') return false;
    if (this.activeStroke) {
      this.activeStroke = null;
      return true;
    }
    if (this.strokes.length === 0) return false;
    this.strokes.pop();
    return true;
  }

  clearCanvas() {
    if (this.phase !== 'drawing' && this.phase !== 'choosing_word') return false;
    this.strokes = [];
    this.activeStroke = null;
    return true;
  }

  getCanvasSnapshot() {
    return {
      strokes: this.strokes,
      activeStroke: this.activeStroke,
    };
  }

  handlePlayerDisconnect(playerId) {
    if (this.phase === 'lobby' || this.phase === 'game_over') return;

    const connected = this.room.getConnectedPlayers();
    if (connected.length < 2) {
      this.finishGame('Not enough players remaining.');
      return;
    }

    if (playerId === this.drawerId && (this.phase === 'drawing' || this.phase === 'choosing_word')) {
      this.endRound('drawer_left');
      return;
    }

    // If remaining eligible guessers all already guessed, wrap up the round
    if (this.phase === 'drawing') {
      const eligible = connected.filter((p) => p.id !== this.drawerId);
      if (eligible.length > 0 && eligible.every((p) => this.guessedPlayerIds.has(p.id))) {
        this.endRound('all_guessed');
      }
    }
  }

  toPublicState(viewerId) {
    const isDrawer = viewerId === this.drawerId;
    const showWord =
      isDrawer || this.phase === 'round_end' || this.phase === 'game_over';

    const drawer = this.drawerId ? this.room.players.get(this.drawerId) : null;

    return {
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      drawTime: this.drawTime,
      remainingSeconds: this.remainingSeconds,
      drawerId: this.drawerId,
      drawerName: drawer ? drawer.name : null,
      word: showWord ? this.secretWord : null,
      hints: isDrawer ? this.secretWord || '' : this.getPublicHint(),
      wordLength: this.getWordLengths(),
      wordCategory: showWord || this.phase === 'drawing' ? this.wordCategory : null,
      wordMode: this.activeWordMode,
      wordOptions: isDrawer && this.phase === 'choosing_word' ? this.wordOptions : [],
      guessedCount: this.guessedPlayerIds.size,
      lastRoundSummary: this.phase === 'round_end' ? this.lastRoundSummary : null,
      lastGameOver: this.phase === 'game_over' ? this.lastGameOver : null,
    };
  }

  broadcastGameState() {
    for (const player of this.room.players.values()) {
      if (!player.connected || !player.socketId) continue;
      this.io.to(player.socketId).emit('game_state', this.toPublicState(player.id));
    }
  }
}

module.exports = Game;
