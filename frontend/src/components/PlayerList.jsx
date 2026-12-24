import React from 'react';
import { Crown, Brush, CheckCircle2, UserX, Trophy, WifiOff } from 'lucide-react';
import Avatar from './Avatar';

const rankBadgeStyles = {
  1: 'bg-amber-400 text-slate-900',
  2: 'bg-slate-200 text-slate-800',
  3: 'bg-orange-300 text-slate-900',
};

const PlayerList = ({
  players = [],
  currentPlayerId,
  drawerId,
  hostId,
  isHost,
  onKickPlayer,
  showRoundScore = false,
}) => {
  return (
    <div className="game-card flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 bg-slate-50">
        <div className="flex items-center gap-2 font-display font-bold text-slate-800 text-sm">
          <Trophy className="h-4 w-4 text-amber-500" />
          Leaderboard
        </div>
        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-extrabold text-indigo-700">
          {players.filter((p) => p.connected !== false).length} online
        </span>
      </div>

      <div className="flex-1 overflow-y-auto custom-scroll p-2 space-y-1.5">
        {players.length === 0 ? (
          <p className="text-center text-xs font-bold text-slate-400 py-6">
            Waiting for players...
          </p>
        ) : (
          players.map((player) => {
            const isMe = player.playerId === currentPlayerId;
            const isDrawing = player.playerId === drawerId;
            const playerIsHost = player.playerId === hostId || player.isHost;
            const rankStyle = rankBadgeStyles[player.rank] || 'bg-slate-100 text-slate-600';

            return (
              <div
                key={player.playerId}
                className={`group flex items-center gap-2.5 rounded-2xl px-2.5 py-2 border transition-all ${
                  player.hasGuessed
                    ? 'bg-emerald-50 border-emerald-200'
                    : isDrawing
                      ? 'bg-amber-50 border-amber-300'
                      : isMe
                        ? 'bg-indigo-50/90 border-indigo-200'
                        : 'bg-white border-slate-100 hover:bg-slate-50'
                } ${player.connected === false ? 'opacity-50' : ''}`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${rankStyle}`}
                >
                  #{player.rank}
                </div>

                <Avatar name={player.playerName} avatar={player.avatar} size="sm" />

                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-xs sm:text-sm font-extrabold text-slate-800">
                      {player.playerName}
                    </span>
                    {isMe && (
                      <span className="text-[10px] font-extrabold text-indigo-600">(you)</span>
                    )}
                    {playerIsHost && (
                      <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" title="Host" />
                    )}
                    {isDrawing && (
                      <Brush className="h-3.5 w-3.5 text-pink-500 shrink-0" title="Drawing" />
                    )}
                    {player.hasGuessed && (
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-emerald-500 shrink-0"
                        title="Guessed correctly!"
                      />
                    )}
                    {player.connected === false && (
                      <WifiOff className="h-3 w-3 text-slate-400 shrink-0" title="Disconnected" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <span>{player.score} pts</span>
                    {showRoundScore && player.roundScore > 0 && (
                      <span className="text-emerald-600 font-extrabold">+{player.roundScore}</span>
                    )}
                  </div>
                </div>

                {isHost && !isMe && onKickPlayer && (
                  <button
                    type="button"
                    onClick={() => onKickPlayer(player.playerId)}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-lg p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition-all"
                    title={`Kick ${player.playerName}`}
                    aria-label={`Kick ${player.playerName}`}
                  >
                    <UserX className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PlayerList;
