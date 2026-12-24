import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trophy, Crown, RotateCcw, Home, Medal } from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import { useGame } from '../context/GameContext';

const GameOverPage = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { room, players, playerId, isHost, gameState, gameOverData, playAgain, leaveRoom } =
    useGame();

  useEffect(() => {
    if (!room) {
      navigate('/', { replace: true });
      return;
    }
    if (gameState?.phase === 'lobby') {
      navigate(`/room/${room.roomCode}`, { replace: true });
    } else if (
      gameState?.phase === 'choosing_word' ||
      gameState?.phase === 'drawing' ||
      gameState?.phase === 'round_end'
    ) {
      navigate(`/game/${room.roomCode}`, { replace: true });
    }
  }, [room, gameState, roomCode, navigate]);

  const leaderboard = gameOverData?.leaderboard || players || [];
  const winner = gameOverData?.winner || leaderboard[0] || null;
  const second = leaderboard[1] || null;
  const third = leaderboard[2] || null;

  const handleHome = async () => {
    await leaveRoom();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar compact />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 pb-14 pt-4">
        <div className="game-card-dark p-6 sm:p-8 text-center animate-pop-in">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-400/40 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300 mb-3">
            <Trophy className="h-4 w-4" /> Game Over
          </div>

          {winner && (
            <>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
                {winner.playerName} Wins!
              </h1>
              <p className="text-sm font-bold text-indigo-200 mt-1">
                Champion with <span className="text-amber-300">{winner.score} points</span>
                {gameOverData?.totalRounds ? ` across ${gameOverData.totalRounds} rounds` : ''}
              </p>
            </>
          )}

          {gameOverData?.reason && gameOverData.reason !== 'completed' && (
            <p className="mt-2 text-xs font-bold text-rose-300">{gameOverData.reason}</p>
          )}

          {/* Top 3 Podium */}
          {leaderboard.length > 0 && (
            <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5 items-end max-w-xl mx-auto">
              {/* 2nd place */}
              <div className="flex flex-col items-center">
                {second ? (
                  <>
                    <Avatar name={second.playerName} avatar={second.avatar} size="lg" />
                    <div className="mt-2 font-display font-bold text-sm text-white truncate max-w-full">
                      {second.playerName}
                    </div>
                    <div className="text-xs font-extrabold text-slate-300">{second.score} pts</div>
                    <div className="mt-2 w-full h-20 rounded-t-2xl bg-slate-300/25 border-t-4 border-slate-300 flex items-center justify-center font-display text-2xl font-bold text-slate-200">
                      #2
                    </div>
                  </>
                ) : (
                  <div className="h-20" />
                )}
              </div>

              {/* 1st place */}
              <div className="flex flex-col items-center">
                {winner && (
                  <>
                    <Crown className="h-8 w-8 text-amber-400 mb-1 animate-bounce" />
                    <Avatar name={winner.playerName} avatar={winner.avatar} size="xl" />
                    <div className="mt-2 font-display font-bold text-base sm:text-lg text-amber-300 truncate max-w-full">
                      {winner.playerName}
                    </div>
                    <div className="text-xs font-extrabold text-amber-200">{winner.score} pts</div>
                    <div className="mt-2 w-full h-28 rounded-t-2xl bg-amber-400/25 border-t-4 border-amber-400 flex items-center justify-center font-display text-3xl font-bold text-amber-300">
                      #1
                    </div>
                  </>
                )}
              </div>

              {/* 3rd place */}
              <div className="flex flex-col items-center">
                {third ? (
                  <>
                    <Avatar name={third.playerName} avatar={third.avatar} size="lg" />
                    <div className="mt-2 font-display font-bold text-sm text-white truncate max-w-full">
                      {third.playerName}
                    </div>
                    <div className="text-xs font-extrabold text-orange-200">{third.score} pts</div>
                    <div className="mt-2 w-full h-14 rounded-t-2xl bg-orange-400/25 border-t-4 border-orange-400 flex items-center justify-center font-display text-2xl font-bold text-orange-200">
                      #3
                    </div>
                  </>
                ) : (
                  <div className="h-14" />
                )}
              </div>
            </div>
          )}

          {/* Full Rankings */}
          <div className="game-card mt-8 overflow-hidden text-left">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 font-display font-bold text-slate-800">
              <Medal className="h-5 w-5 text-indigo-500" /> Final Rankings
            </div>
            <div className="divide-y divide-slate-100">
              {leaderboard.map((p) => {
                const isMe = p.playerId === playerId;
                return (
                  <div
                    key={p.playerId}
                    className={`flex items-center gap-3 px-5 py-3 ${
                      isMe ? 'bg-indigo-50' : 'bg-white'
                    }`}
                  >
                    <span className="w-8 font-display font-bold text-lg text-slate-500">
                      #{p.rank}
                    </span>
                    <Avatar name={p.playerName} avatar={p.avatar} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold text-slate-800 truncate">
                          {p.playerName}
                        </span>
                        {isMe && (
                          <span className="text-xs font-extrabold text-indigo-600">(you)</span>
                        )}
                      </div>
                    </div>
                    <span className="font-display text-lg font-bold text-indigo-700">
                      {p.score} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {isHost ? (
              <button
                type="button"
                onClick={playAgain}
                className="game-btn-emerald px-7 py-3.5 text-base"
              >
                <RotateCcw className="h-5 w-5" />
                Play Again
              </button>
            ) : (
              <div className="rounded-2xl bg-white/10 border border-white/15 px-5 py-3 text-xs font-bold text-indigo-200">
                Waiting for the host to start a rematch...
              </div>
            )}

            <button
              type="button"
              onClick={handleHome}
              className="game-btn-slate px-6 py-3.5 text-base"
            >
              <Home className="h-5 w-5" />
              Return to Home
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default GameOverPage;
