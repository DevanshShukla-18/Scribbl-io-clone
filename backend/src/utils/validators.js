const clamp = (value, min, max, fallback) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
};

const sanitizePlayerName = (name) => {
  if (typeof name !== 'string') return '';
  return name.replace(/\s+/g, ' ').trim().slice(0, 20);
};

const sanitizeRoomCode = (code) => {
  if (typeof code !== 'string') return '';
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
};

const sanitizeAvatar = (avatar) => {
  const allowedColorRegex = /^#[0-9a-fA-F]{6}$/;
  const color =
    avatar && typeof avatar.color === 'string' && allowedColorRegex.test(avatar.color)
      ? avatar.color
      : '#6366f1';
  const emoji =
    avatar && typeof avatar.emoji === 'string' && avatar.emoji.trim().length > 0
      ? avatar.emoji.trim().slice(0, 4)
      : '🎨';
  return { color, emoji };
};

const sanitizeCustomWords = (rawWords) => {
  if (!rawWords) return [];
  const list = Array.isArray(rawWords)
    ? rawWords
    : typeof rawWords === 'string'
      ? rawWords.split(/[,\n]+/)
      : [];

  const unique = new Set();
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const cleaned = item.replace(/[^a-zA-Z0-9\s'-]/g, '').replace(/\s+/g, ' ').trim();
    if (cleaned.length >= 2 && cleaned.length <= 28) {
      unique.add(cleaned.toLowerCase());
    }
    if (unique.size >= 100) break;
  }
  return Array.from(unique);
};

const ALLOWED_WORD_MODES = new Set(['normal', 'hidden', 'combination']);
const ALLOWED_CATEGORIES = new Set([
  'all',
  'animals',
  'objects',
  'food',
  'sports',
  'places',
  'technology',
  'movies',
]);

const sanitizeSettings = (input = {}) => {
  const category =
    typeof input.category === 'string' && ALLOWED_CATEGORIES.has(input.category.toLowerCase())
      ? input.category.toLowerCase()
      : 'all';

  const wordMode =
    typeof input.wordMode === 'string' && ALLOWED_WORD_MODES.has(input.wordMode.toLowerCase())
      ? input.wordMode.toLowerCase()
      : 'normal';

  return {
    maxPlayers: clamp(input.maxPlayers, 2, 20, 8),
    rounds: clamp(input.rounds, 2, 10, 3),
    drawTime: clamp(input.drawTime, 15, 240, 80),
    wordCount: clamp(input.wordCount, 1, 5, 3),
    hints: clamp(input.hints, 0, 5, 2),
    isPublic: typeof input.isPublic === 'boolean' ? input.isPublic : true,
    category,
    wordMode,
    customWords: sanitizeCustomWords(input.customWords),
  };
};

const sanitizeCoord = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(1, Math.max(0, Number(num.toFixed(4))));
};

const sanitizeColor = (color) => {
  if (typeof color !== 'string') return '#111827';
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return '#111827';
};

const sanitizeBrushSize = (size) => {
  const num = Number(size);
  if (!Number.isFinite(num)) return 5;
  return Math.min(48, Math.max(1, Math.round(num)));
};

module.exports = {
  clamp,
  sanitizePlayerName,
  sanitizeRoomCode,
  sanitizeAvatar,
  sanitizeCustomWords,
  sanitizeSettings,
  sanitizeCoord,
  sanitizeColor,
  sanitizeBrushSize,
  ALLOWED_CATEGORIES,
  ALLOWED_WORD_MODES,
};
