import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Copy,
  Check,
  Crown,
  Play,
  LogOut,
  Users,
  RotateCw,
  Clock,
  Lightbulb,
  Globe,
  Lock,
  UserX,
  CheckCircle2,
  Circle,
  Link2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import ChatPanel from '../components/ChatPanel';
import { useGame } from '../context/GameContext';

const LobbyPage = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const {
    room,
    players,
    playerId,
    me,
    isHost,
    gameState,
    messages,
    toggleReady,
    startGame,
    kickPlayer,
    sendMessage,
    leaveRoom,
    pushToast,
  } = useGame();

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Redirect if not currently joined into this room
  useEffect(() => {
    if (!room || room.roomCode !== roomCode?.toUpperCase()) {
      navigate(`/join/${roomCode || ''}`, { replace: true });
    }
  }, [room, roomCode, navigate]);

  // Move straight to GameScreen when game starts
  useEffect(() => {
    if (!gameState || !room) return;
    if (gameState.phase === 'choosing_word' || gameState.phase === 'drawing' || gameState.phase === 'round_end') {
      navigate(`/game/${room.roomCode}`, { replace: true });
    } else if (gameState.phase === 'game_over') {
      navigate(`/gameover/${room.roomCode}`, { replace: true });
    }
  }, [gameState, room, navigate]);

  if (!room) return null;

  const connectedPlayers = players.filter((p) => p.connected !== false);
  const canStart = isHost && connectedPlayers.length >= 2;
  const inviteUrl = `${window.location.origin}/join/${room.roomCode}`;

  const copyText = async (text, setter, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      pushToast(`${label} copied!`, 'success');
      setTimeout(() => setter(false), 2000);
    } catch {
      pushToast('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  const handleLeave = async () => {
    await leaveRoom();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar compact />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pb-10 pt-3">
        {/* Top Lobby Banner */}
        <div className="game-card-dark p-5 sm:p-6 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-2xl bg-indigo-500/20 border border-indigo-400/40 px-4 py-2 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-indigo-300">
                Room Code
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold tracking-[0.2em] text-amber-300 leading-tight">
                {room.roomCode}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Game Lobby
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    room.settings.isPublic
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-pink-500/20 text-pink-300 border border-pink-400/30'
                  }`}
                >
                  {room.settings.isPublic ? (
                    <>
                      <Globe className="h-3 w-3" /> Public
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" /> Private
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-indigo-200/90">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-sky-300" />
                  {connectedPlayers.length}/{room.settings.maxPlayers} players
                </span>
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="h-3.5 w-3.5 text-emerald-300" />
                  {room.settings.rounds} rounds
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-300" />
                  {room.settings.drawTime}s draw
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lightbulb className="h-3.5 w-3.5 text-pink-300" />
                  {room.settings.hints === 0 ? 'No hints' : `${room.settings.hints} hints`}
                </span>
                <span className="capitalize rounded-md bg-white/10 px-2 py-0.5 text-[11px]">
                  {room.settings.category}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => copyText(room.roomCode, setCopiedCode, 'Room code')}
              className="game-btn-slate px-4 py-2.5 text-xs"
            >
              {copiedCode ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              Copy Code
            </button>
            <button
              type="button"
              onClick={() => copyText(inviteUrl, setCopiedLink, 'Invite link')}
              className="game-btn-primary px-4 py-2.5 text-xs"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-300" /> : <Link2 className="h-4 w-4" />}
              Copy Invite Link
            </button>
            <button
              type="button"
              onClick={handleLeave}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 px-4 py-2.5 text-xs font-extrabold text-rose-200 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Leave
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Players List */}
          <section className="lg:col-span-8 flex flex-col gap-4">
            <div className="game-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-800">
                  Connected Players ({connectedPlayers.length}/{room.settings.maxPlayers})
                </h2>
                <span className="text-xs font-bold text-slate-500">
                  {connectedPlayers.length < 2
                    ? 'Need at least 2 players to start'
                    : 'Ready to play!'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {players.map((p) => {
                  const isMe = p.playerId === playerId;
                  const playerIsHost = p.playerId === room.hostId || p.isHost;

                  return (
                    <div
                      key={p.playerId}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition-all ${
                        isMe
                          ? 'bg-indigo-50 border-indigo-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <Avatar name={p.playerName} avatar={p.avatar} size="lg" />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-base font-bold text-slate-800">
                            {p.playerName}
                          </span>
                          {isMe && (
                            <span className="text-[11px] font-extrabold text-indigo-600">(you)</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {playerIsHost && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              <Crown className="h-3 w-3" /> HOST
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              p.isReady
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {p.isReady ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> Ready
                              </>
                            ) : (
                              <>
                                <Circle className="h-3 w-3" /> Not Ready
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {isHost && !isMe && (
                        <button
                          type="button"
                          onClick={() => kickPlayer(p.playerId)}
                          className="rounded-xl p-2 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition-colors"
                          title={`Remove ${p.playerName}`}
                          aria-label={`Remove ${p.playerName}`}
                        >
                          <UserX className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Lobby Controls */}
              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs font-bold text-slate-500 text-center sm:text-left">
                  {isHost
                    ? connectedPlayers.length < 2
                      ? 'Share the room code or invite link so at least one friend can join.'
                      : 'Everyone is set! Click Start Game whenever you are ready.'
                    : 'Waiting for the host to start the game...'}
                </p>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {!isHost && (
                    <button
                      type="button"
                      onClick={toggleReady}
                      className={`flex-1 sm:flex-none px-5 py-3 text-sm ${
                        me?.isReady ? 'game-btn-slate' : 'game-btn-amber'
                      }`}
                    >
                      {me?.isReady ? 'Unready' : "I'm Ready!"}
                    </button>
                  )}

                  {isHost && (
                    <button
                      type="button"
                      onClick={startGame}
                      disabled={!canStart}
                      className="game-btn-emerald flex-1 sm:flex-none px-7 py-3 text-base"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      Start Game
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Lobby Chat */}
          <aside className="lg:col-span-4 h-[380px] lg:h-[460px]">
            <ChatPanel
              messages={messages}
              onSend={sendMessage}
              phase="lobby"
              isDrawer={false}
              hasGuessed={false}
            />
          </aside>
        </div>
      </main>
    </div>
  );
};

export default LobbyPage;
