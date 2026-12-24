import React from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useGame } from '../context/GameContext';

const LogoMark = () => (
  <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-pink-500 to-indigo-500 p-[2px] shadow-md">
    <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-arena-900">
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
        <path
          d="M7 23.5L19.5 11L23 14.5L10.5 27H7V23.5Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 9.5L23.2 6.8C24 6 25.3 6 26.1 6.8L26.7 7.4C27.5 8.2 27.5 9.5 26.7 10.3L24 13L20.5 9.5Z"
          fill="#ec4899"
        />
        <circle cx="9.5" cy="9.5" r="2.2" fill="#38bdf8" />
      </svg>
    </div>
  </div>
);

const Navbar = ({ compact = false }) => {
  const { connected, sound } = useGame();

  return (
    <header className="w-full">
      <div
        className={`mx-auto flex items-center justify-between px-4 sm:px-6 ${
          compact ? 'max-w-[1440px] py-2.5' : 'max-w-6xl py-4'
        }`}
      >
        <Link to="/" className="group flex items-center gap-3 focus:outline-none">
          <LogoMark />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white group-hover:text-amber-300 transition-colors">
              Draw <span className="text-amber-400">&amp;</span> Guess
            </span>
            {!compact && (
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-300/90 mt-0.5">
                Multiplayer Party Game
              </span>
            )}
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
              connected
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                : 'bg-rose-500/15 text-rose-300 border-rose-400/30'
            }`}
            title={connected ? 'Connected to real-time server' : 'Reconnecting...'}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Online' : 'Offline'}
          </div>

          <button
            type="button"
            onClick={sound.toggleMute}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
            title={sound.muted ? 'Unmute sounds' : 'Mute sounds'}
            aria-label={sound.muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {sound.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
