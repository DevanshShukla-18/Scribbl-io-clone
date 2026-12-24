export const AVATAR_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#3b82f6',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
];

export const AVATAR_EMOJIS = [
  '🎨', '🦊', '🐼', '🚀', '⚡', '🐸', '🦁', '🐙',
  '🦄', '🎮', '🍕', '😎', '🌟', '🐱', '🔥', '🎯',
];

export const getRandomAvatar = () => ({
  color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
  emoji: AVATAR_EMOJIS[Math.floor(Math.random() * AVATAR_EMOJIS.length)],
});

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};
