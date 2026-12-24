const WORD_BANK = {
  animals: [
    'elephant', 'giraffe', 'penguin', 'dolphin', 'kangaroo', 'butterfly', 'crocodile',
    'flamingo', 'hedgehog', 'octopus', 'peacock', 'squirrel', 'cheetah', 'hamster',
    'jellyfish', 'koala', 'lobster', 'monkey', 'narwhal', 'ostrich', 'panda', 'raccoon',
    'seahorse', 'toucan', 'turtle', 'whale', 'zebra', 'owl', 'frog', 'crab', 'spider',
    'bat', 'camel', 'deer', 'fox', 'gorilla', 'lion', 'snail', 'starfish', 'shark',
  ],
  objects: [
    'umbrella', 'telescope', 'backpack', 'compass', 'hourglass', 'microphone', 'lantern',
    'scissors', 'parachute', 'headphones', 'calendar', 'diamond', 'flashlight', 'guitar',
    'helmet', 'keyhole', 'lighthouse', 'magnifying glass', 'necklace', 'paintbrush',
    'rainbow', 'sailboat', 'skateboard', 'snowman', 'sunglasses', 'toothbrush',
    'traffic light', 'treasure chest', 'violin', 'wheelchair', 'balloon', 'bicycle',
    'binoculars', 'candle', 'crown', 'doorbell', 'envelope', 'hammer', 'ladder', 'mirror',
  ],
  food: [
    'pizza', 'hamburger', 'spaghetti', 'pancake', 'watermelon', 'pineapple', 'avocado',
    'broccoli', 'cupcake', 'croissant', 'donut', 'french fries', 'ice cream', 'popcorn',
    'sandwich', 'strawberry', 'sushi', 'taco', 'waffle', 'banana', 'birthday cake',
    'blueberry', 'cheese', 'cherry', 'chocolate', 'cookie', 'hot dog', 'lemonade',
    'lollipop', 'mushroom', 'noodles', 'onion', 'pretzel', 'pumpkin', 'salad', 'steak',
    'coffee', 'milkshake', 'cheesecake', 'burrito',
  ],
  sports: [
    'basketball', 'football', 'baseball', 'volleyball', 'badminton', 'bowling', 'archery',
    'boxing', 'climbing', 'cycling', 'fencing', 'fishing', 'golf', 'gymnastics', 'hockey',
    'karate', 'kayaking', 'skateboarding', 'skiing', 'snowboarding', 'surfing', 'swimming',
    'table tennis', 'tennis', 'weightlifting', 'wrestling', 'yoga', 'trophy', 'scoreboard',
    'whistle', 'soccer goal', 'running track', 'relay baton', 'baseball bat', 'tennis racket',
  ],
  places: [
    'airport', 'amusement park', 'aquarium', 'bakery', 'beach', 'bridge', 'campfire',
    'castle', 'cave', 'desert', 'forest', 'hospital', 'island', 'jungle', 'library',
    'mountain', 'museum', 'ocean', 'park', 'playground', 'pyramid', 'restaurant',
    'school', 'stadium', 'subway', 'supermarket', 'treehouse', 'volcano', 'waterfall',
    'zoo', 'bakery shop', 'city skyline', 'space station', 'haunted house', 'lighthouse',
  ],
  technology: [
    'laptop', 'smartphone', 'keyboard', 'headphones', 'microphone', 'satellite', 'robot',
    'drone', 'camera', 'printer', 'router', 'smartwatch', 'tablet', 'usb drive', 'battery',
    'microchip', 'server rack', 'vr headset', 'wifi signal', 'solar panel', 'spaceship',
    'rocket', 'circuit board', 'game controller', 'speaker', 'television', 'bluetooth',
    'radar', 'firewall', 'database', 'barcode', 'joystick', 'projector', 'webcam', 'charging cable',
  ],
  movies: [
    'superhero', 'pirate ship', 'magic wand', 'time machine', 'vampire', 'werewolf',
    'dinosaur', 'alien', 'astronaut', 'dragon', 'wizard', 'ninja', 'zombie', 'mermaid',
    'genie', 'popcorn bucket', 'red carpet', 'movie camera', 'clapperboard', 'lightsaber',
    'spaceship', 'ghost', 'treasure map', 'detective', 'cowboy', 'knight', 'princess',
    'monster', 'supervillain', 'haunted castle', 'magic carpet', 'robot army', 'film reel',
    'cinema screen', 'oscar trophy',
  ],
};

const CATEGORY_LABELS = {
  all: 'All Categories',
  animals: 'Animals',
  objects: 'Objects',
  food: 'Food & Drinks',
  sports: 'Sports',
  places: 'Places',
  technology: 'Technology',
  movies: 'Movies & Entertainment',
};

const normalizeText = (text) => {
  if (typeof text !== 'string') return '';
  return text.toLowerCase().trim().replace(/\s+/g, ' ');
};

const getWordPool = (category = 'all', customWords = []) => {
  const pool = [];
  if (category === 'all' || !WORD_BANK[category]) {
    for (const [cat, words] of Object.entries(WORD_BANK)) {
      for (const word of words) {
        pool.push({ word, category: cat });
      }
    }
  } else {
    for (const word of WORD_BANK[category]) {
      pool.push({ word, category });
    }
  }

  for (const custom of customWords) {
    const cleaned = normalizeText(custom);
    if (cleaned.length >= 2) {
      pool.push({ word: cleaned, category: 'custom' });
    }
  }

  // Deduplicate while preferring custom words
  const seen = new Map();
  for (const entry of pool) {
    if (!seen.has(entry.word) || entry.category === 'custom') {
      seen.set(entry.word, entry);
    }
  }
  return Array.from(seen.values());
};

const pickWordOptions = ({ count = 3, category = 'all', customWords = [], usedWords = new Set() }) => {
  const allEntries = getWordPool(category, customWords);
  let candidates = allEntries.filter((entry) => !usedWords.has(entry.word));
  if (candidates.length < count) {
    candidates = allEntries;
  }

  // Fisher-Yates shuffle
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, Math.min(count, shuffled.length));
};

const buildMaskedHint = (word, revealedIndices = new Set(), wordMode = 'normal') => {
  if (!word) return '';
  if (wordMode === 'hidden' && revealedIndices.size === 0) {
    // Hidden mode shows only a minimal indicator rather than exact letter slots
    return '?';
  }
  const chars = word.split('');
  return chars
    .map((ch, idx) => {
      if (ch === ' ') return '   ';
      if (ch === '-' || ch === "'") return ch;
      if (revealedIndices.has(idx)) return ch;
      return '_';
    })
    .join(' ');
};

const getRevealableIndices = (word, revealedIndices = new Set()) => {
  const indices = [];
  for (let i = 0; i < word.length; i += 1) {
    const ch = word[i];
    if (ch !== ' ' && ch !== '-' && ch !== "'" && !revealedIndices.has(i)) {
      indices.push(i);
    }
  }
  return indices;
};

const pickNextHintIndex = (word, revealedIndices = new Set()) => {
  const available = getRevealableIndices(word, revealedIndices);
  const totalLetters = word.replace(/[\s'-]/g, '').length;
  // Never reveal more than 55% of the word via hints
  if (available.length === 0 || revealedIndices.size >= Math.max(1, Math.floor(totalLetters * 0.55))) {
    return null;
  }
  const pick = available[Math.floor(Math.random() * available.length)];
  return pick;
};

/**
 * Levenshtein distance for "You're close!" partial/typo feedback.
 */
const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
};

const evaluateGuess = (guessText, secretWord) => {
  const normalizedGuess = normalizeText(guessText);
  const normalizedSecret = normalizeText(secretWord);

  if (!normalizedGuess || !normalizedSecret) {
    return { status: 'invalid' };
  }

  if (normalizedGuess === normalizedSecret) {
    return { status: 'correct' };
  }

  // Close guess check (1-2 character typo depending on word length)
  const distance = levenshtein(normalizedGuess, normalizedSecret);
  const threshold = normalizedSecret.length <= 4 ? 1 : normalizedSecret.length <= 9 ? 2 : 3;
  if (distance <= threshold) {
    return { status: 'close' };
  }

  return { status: 'wrong' };
};

const getCategories = () =>
  Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
    id: key,
    label,
    count: key === 'all' ? getWordPool('all').length : WORD_BANK[key].length,
  }));

module.exports = {
  WORD_BANK,
  CATEGORY_LABELS,
  normalizeText,
  pickWordOptions,
  buildMaskedHint,
  pickNextHintIndex,
  evaluateGuess,
  getCategories,
  getWordPool,
};
