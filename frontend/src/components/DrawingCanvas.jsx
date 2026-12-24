import React from 'react';
import { Sparkles, CheckCircle2, Clock } from 'lucide-react';
import Avatar from './Avatar';

const DrawingCanvas = ({
  canvasRef,
  canDraw,
  tool,
  handlers,
  phase,
  isDrawer,
  drawerName,
  wordOptions = [],
  onChooseWord,
  roundEndData,
  remainingSeconds,
}) => {
  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-white shadow-canvas-frame border-4 border-white aspect-[8/5] max-h-[540px]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlers.handlePointerDown}
        onPointerMove={handlers.handlePointerMove}
        onPointerUp={handlers.handlePointerUp}
        onPointerCancel={handlers.handlePointerUp}
        onPointerLeave={handlers.handlePointerUp}
        className={`block h-full w-full canvas-touch-lock ${
          canDraw
            ? tool === 'eraser'
              ? 'cursor-cell'
              : 'cursor-crosshair'
            : 'cursor-default'
        }`}
      />

      {/* Word Choice Overlay for Drawer */}
      {phase === 'choosing_word' && isDrawer && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-arena-950/85 backdrop-blur-sm p-4 text-center animate-pop-in">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
            <Sparkles className="h-3.5 w-3.5" /> Your Turn to Draw
          </span>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Choose a word!
          </h3>
          <p className="text-xs font-bold text-indigo-200 mt-1 mb-5 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Auto-selecting in {remainingSeconds}s
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 max-w-xl">
            {wordOptions.map((option) => (
              <button
                key={option.word}
                type="button"
                onClick={() => onChooseWord(option.word)}
                className="game-btn-amber px-5 py-3 text-base sm:text-lg capitalize"
              >
                <span>{option.word}</span>
                {option.category && (
                  <span className="rounded-lg bg-slate-900/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                    {option.category}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Waiting for Drawer to Pick Word */}
      {phase === 'choosing_word' && !isDrawer && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-arena-950/80 backdrop-blur-sm p-6 text-center animate-pop-in">
          <div className="h-14 w-14 rounded-2xl bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center mb-3 text-3xl animate-bounce">
            ✏️
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {drawerName || 'Drawer'} is choosing a word...
          </h3>
          <p className="text-sm font-bold text-indigo-200 mt-1.5">
            Get ready to guess! ({remainingSeconds}s)
          </p>
        </div>
      )}

      {/* Round End Summary Overlay */}
      {phase === 'round_end' && roundEndData && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-arena-950/90 backdrop-blur-sm p-4 sm:p-6 text-center animate-pop-in overflow-y-auto">
          <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-indigo-300">
            {roundEndData.reason === 'all_guessed'
              ? 'Everyone Guessed It!'
              : roundEndData.reason === 'drawer_left'
                ? 'Drawer Left the Game'
                : "Time's Up!"}
          </div>
          <div className="mt-1 text-sm font-bold text-slate-300">
            {roundEndData.word ? 'The word was' : 'No word was chosen this turn'}
          </div>
          {roundEndData.word && (
            <div className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wider text-amber-300 mt-0.5 mb-4">
              {roundEndData.word}
            </div>
          )}

          {Array.isArray(roundEndData.roundGains) && (
            <div className="w-full max-w-md space-y-1.5 max-h-44 overflow-y-auto custom-scroll px-1">
              {[...roundEndData.roundGains]
                .sort((a, b) => b.roundScore - a.roundScore)
                .slice(0, 6)
                .map((entry) => (
                  <div
                    key={entry.playerId}
                    className="flex items-center justify-between rounded-xl bg-white/10 border border-white/10 px-3 py-1.5 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={entry.playerName} avatar={entry.avatar} size="sm" />
                      <span className="font-bold text-white truncate">{entry.playerName}</span>
                      {entry.hasGuessed && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <span
                      className={`font-display font-bold ${
                        entry.roundScore > 0 ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      +{entry.roundScore}
                    </span>
                  </div>
                ))}
            </div>
          )}

          {roundEndData.nextDrawer && (
            <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-indigo-200">
              Next drawer: <span className="text-white">{roundEndData.nextDrawer.playerName}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default DrawingCanvas;
