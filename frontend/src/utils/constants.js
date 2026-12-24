export const BRUSH_COLORS = [
  '#111827', // ink black
  '#475569', // slate gray
  '#94a3b8', // silver
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#eab308', // yellow
  '#84cc16', // lime
  '#10b981', // emerald
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#92400e', // brown
  '#fecdd3', // soft rose / skin
];

export const BRUSH_SIZES = [
  { label: 'Thin', value: 4 },
  { label: 'Medium', value: 8 },
  { label: 'Thick', value: 16 },
  { label: 'Huge', value: 28 },
];

export const DEFAULT_ROOM_SETTINGS = {
  maxPlayers: 8,
  rounds: 3,
  drawTime: 80,
  wordCount: 3,
  hints: 2,
  isPublic: true,
  category: 'all',
  wordMode: 'normal',
  customWords: '',
};

export const WORD_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'animals', label: 'Animals' },
  { id: 'objects', label: 'Objects' },
  { id: 'food', label: 'Food & Drinks' },
  { id: 'sports', label: 'Sports' },
  { id: 'places', label: 'Places' },
  { id: 'technology', label: 'Technology' },
  { id: 'movies', label: 'Movies & Entertainment' },
];

export const WORD_MODES = [
  { id: 'normal', label: 'Normal', desc: 'Shows blanks & reveals letters' },
  { id: 'hidden', label: 'Hidden', desc: 'No blanks until hints reveal' },
  { id: 'combination', label: 'Combination', desc: 'Mixes Normal & Hidden turns' },
];

export const LOGICAL_CANVAS_WIDTH = 800;
export const LOGICAL_CANVAS_HEIGHT = 500;
