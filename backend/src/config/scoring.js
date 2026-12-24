/**
 * Centralized server-side scoring and timing configuration.
 * All scores and round timers are computed strictly on the server.
 */
module.exports = {
  // Guess scoring
  FIRST_GUESS_BASE_POINTS: 500,
  ORDER_STEP_PENALTY: 60, // Each subsequent guesser loses this much from base
  MIN_GUESS_POINTS: 100,
  TIME_BONUS_MAX: 200, // Added proportionally based on remaining draw time

  // Drawer scoring
  DRAWER_POINTS_PER_GUESS: 75,
  DRAWER_ALL_GUESSED_BONUS: 100,

  // Timing (ms)
  WORD_CHOICE_TIMEOUT_MS: 15000, // Auto-pick a word if drawer does not choose in time
  ROUND_END_DELAY_MS: 4500, // Show secret word and round points before next turn
  TIMER_TICK_INTERVAL_MS: 1000,
  DISCONNECT_GRACE_MS: 60000, // Keep player slot for 60s for seamless reconnection

  // Limits & rate limiting
  MAX_CHAT_LENGTH: 160,
  CHAT_RATE_LIMIT_MS: 450,
  MAX_STROKES_PER_ROUND: 600,
  MAX_POINTS_PER_STROKE: 1500,
};
