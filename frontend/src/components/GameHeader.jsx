import React from 'react';
import { Users, Brush, LogOut, Copy, Check } from 'lucide-react';

const GameHeader = ({
  roomCode,
  round,
  totalRounds,
  remainingSeconds,
  drawTime,
  drawerName,
  isDrawer,
  phase,
  secretWord,
  hint,
  wordLength,
  wordCategory,
  playerCount,
  onCopyInvite,
  copied,
  onLeave,
}) => {
  const isUrgent = phase === 'drawing' && remainingSeconds <= 15;
  const isWarning = phase === 'drawing' && remainingSeconds <= 30 && !isUrgent;
  const progressPct =
    phase === 'drawing' && drawTime > 0
      ? Math.max(0, Math.min(100, (remainingSeconds / drawTime) * 100))
      : 100;

  return (
    <div className="game-card-dark px-3 sm:px-5 py-2.5 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        {/* Left: Timer & Round */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className={`relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2 font-display font-bold text-lg sm:text-xl transition-colors ${
              isUrgent
                ? 'bg-rose-500/20 border-rose-400 text-rose-200 animate-pulse'
                : isWarning
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-indigo-500/20 border-indigo-400/60 text-white'
            }`}
          >
            {phase === 'drawing' || phase === 'choosing_word' ? remainingSeconds : '–'}
          </div>

          <div className="leading-tight">
            <div className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-indigo-300">
              Round {round || 1} / {totalRounds || 3}
            </div>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white mt-0.5">
              <Brush className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-[150px]">
                {isDrawer ? 'Your turn!' : drawerName || 'Waiting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Secret word / Hint */}
        <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1 flex flex-col items-center justify-center bg-arena-950/60 rounded-2xl px-4 py-1.5 border border-white/10 min-w-[200px]">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-indigo-300">
            {phase === 'choosing_word'
              ? isDrawer
                ? 'Pick a word to draw'
                : `${drawerName || 'Drawer'} is choosing...`
              : isDrawer
                ? 'DRAW THIS WORD'
                : 'GUESS THE WORD'}
            {wordCategory && phase === 'drawing' && (
              <span className="rounded-full bg-indigo-500/30 px-2 py-0.5 text-[9px] text-indigo-200 capitalize">
                {wordCategory}
              </span>
            )}
          </div>

          <div className="font-display text-base sm:text-xl font-bold tracking-[0.16em] text-amber-300 mt-0.5 text-center break-all">
            {phase === 'drawing' ? (
              isDrawer ? (
                <span className="tracking-wider text-emerald-300 uppercase">{secretWord}</span>
              ) : (
                <span className="inline-flex flex-wrap items-center justify-center gap-2">
                  <span>{hint || '?'}</span>
                  {Array.isArray(wordLength) && wordLength.length > 0 && (
                    <span className="text-[11px] font-body font-extrabold tracking-normal text-indigo-200 bg-white/10 px-2 py-0.5 rounded-full">
                      {wordLength.join('-')}
                    </span>
                  )}
                </span>
              )
            ) : phase === 'round_end' && secretWord ? (
              <span className="tracking-wider text-white uppercase">{secretWord}</span>
            ) : (
              <span className="tracking-normal text-sm text-indigo-200/80 font-body font-bold">
                Get ready!
              </span>
            )}
          </div>
        </div>

        {/* Right: Room actions */}
        <div className="order-2 sm:order-3 flex items-center gap-2">
          <div
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold text-slate-200"
            title="Connected players"
          >
            <Users className="h-3.5 w-3.5 text-sky-300" />
            {playerCount}
          </div>

          <button
            type="button"
            onClick={onCopyInvite}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/40 px-2.5 sm:px-3 py-1.5 text-xs font-extrabold text-indigo-100 transition-colors"
            title={`Copy invite link for room ${roomCode}`}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{roomCode}</span>
          </button>

          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center justify-center rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 p-2 text-rose-200 transition-colors"
            title="Leave room"
            aria-label="Leave room"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Slim countdown bar */}
      {phase === 'drawing' && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isUrgent ? 'bg-rose-400' : isWarning ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default GameHeader;
