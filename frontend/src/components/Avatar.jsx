import React from 'react';
import { getInitials } from '../utils/avatars';

const sizeClasses = {
  sm: 'h-8 w-8 text-sm rounded-xl',
  md: 'h-10 w-10 text-base rounded-xl',
  lg: 'h-14 w-14 text-2xl rounded-2xl',
  xl: 'h-20 w-20 text-4xl rounded-3xl',
};

const Avatar = ({ name = '', avatar, size = 'md', showEmoji = true, className = '' }) => {
  const color = avatar?.color || '#6366f1';
  const emoji = avatar?.emoji;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center font-display font-bold text-white shadow-sm ring-2 ring-white/40 select-none ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
      style={{ backgroundColor: color }}
      title={name}
    >
      {showEmoji && emoji ? <span>{emoji}</span> : <span>{getInitials(name)}</span>}
    </div>
  );
};

export default Avatar;
