import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  PlusCircle,
  LogIn,
  Users,
  Clock,
  RotateCw,
  Brush,
  MessageSquare,
  Trophy,
  RefreshCw,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import CreateRoomModal from '../components/CreateRoomModal';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';

const HomePage = () => {
  const navigate = useNavigate();
  const { playerName, avatar, createRoom } = useGame();

  const [createOpen, setCreateOpen] = useState(false);
  const [publicRooms, setPublicRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const loadPublicRooms = async () => {
    setLoadingRooms(true);
    try {
      const data = await api.getPublicRooms();
      setPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
    } catch {
      setPublicRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    loadPublicRooms();
  }, []);

  const handleCreate = async (payload) => {
    const res = await createRoom(payload);
    if (res?.ok) {
      setCreateOpen(false);
      navigate(`/room/${res.roomCode}`);
    }
    return res;
  };

  const handleQuickPlay = () => {
    if (publicRooms.length > 0) {
      navigate(`/join/${publicRooms[0].roomCode}`);
    } else {
      setCreateOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pb-16 pt-4 sm:pt-8">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-400/30 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-300 mb-5">
              <span>🎨</span> Real-Time Multiplayer Drawing Game
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.05]">
              Sketch fast.
              <br />
              <span className="bg-gradient-to-r from-amber-300 via-pink-400 to-sky-400 bg-clip-text text-transparent">
                Guess faster.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg font-semibold text-indigo-100/90 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Jump into a live room with friends, draw secret words on a smooth shared canvas, race
              the clock with smart letter hints, and climb to the top of the leaderboard.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleQuickPlay}
                className="game-btn-amber px-7 py-3.5 text-lg"
              >
                <Play className="h-5 w-5 fill-current" />
                Play Now
              </button>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="game-btn-emerald px-6 py-3.5 text-base"
              >
                <PlusCircle className="h-5 w-5" />
                Create Room
              </button>

              <button
                type="button"
                onClick={() => navigate('/join')}
                className="game-btn-primary px-6 py-3.5 text-base"
              >
                <LogIn className="h-5 w-5" />
                Join Room
              </button>
            </div>
          </div>

          {/* Right visual preview card */}
          <div className="lg:col-span-5">
            <div className="game-card p-5 sm:p-6 rotate-0 lg:rotate-1 hover:rotate-0 transition-transform duration-300">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-extrabold tracking-widest text-indigo-700">
                  _ _ A _ _ _ _
                </span>
                <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-display text-xs font-bold text-amber-300">
                  42s
                </span>
              </div>

              {/* Stylized doodle illustration SVG */}
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 flex items-center justify-center aspect-[16/10]">
                <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
                  <circle cx="255" cy="45" r="24" fill="#fde68a" stroke="#f59e0b" strokeWidth="4" />
                  <path
                    d="M35 135 Q 80 75 130 115 T 230 95 T 290 135"
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M78 118 L120 75 L155 110 L175 95 L205 128"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="42" y="34" width="60" height="24" rx="12" fill="#ec4899" />
                  <text x="72" y="50" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">
                    +450 pts!
                  </text>
                  <circle cx="215" cy="145" r="14" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
                  <circle cx="170" cy="148" r="10" fill="#fb7185" stroke="#e11d48" strokeWidth="3" />
                </svg>
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                  <span>🎉 Maya guessed the word!</span>
                  <span>+540</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                  <span>Alex: volcano?</span>
                  <span className="text-amber-600 font-extrabold">Close!</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How to Play */}
        <section className="mt-14 sm:mt-16">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-6">
            How to Play
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                icon: Brush,
                color: 'from-pink-500 to-rose-500',
                title: '1. Draw the Word',
                desc: 'On your turn, choose a secret word from up to 5 choices and sketch it live with brushes, colors, eraser, and undo.',
              },
              {
                icon: MessageSquare,
                color: 'from-indigo-500 to-sky-500',
                title: '2. Guess in Chat',
                desc: 'Everyone else races to type the right word in chat. Letter hints unlock automatically over time.',
              },
              {
                icon: Trophy,
                color: 'from-amber-400 to-orange-500',
                title: '3. Win the Crown',
                desc: 'Faster guesses earn bigger bonuses, and drawers earn points too! Highest score after all rounds wins.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="game-card-dark p-6 flex flex-col gap-3">
                  <div
                    className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center text-white shadow-lg`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">{step.title}</h3>
                  <p className="text-sm font-semibold text-indigo-100/80 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Public Rooms Browser */}
        <section className="mt-14 sm:mt-16">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Open Public Rooms</h2>
              <p className="text-xs font-bold text-indigo-200/80 mt-0.5">
                Jump right into an active room or create your own
              </p>
            </div>
            <button
              type="button"
              onClick={loadPublicRooms}
              disabled={loadingRooms}
              className="game-btn-slate px-4 py-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {publicRooms.length === 0 ? (
            <div className="game-card-dark p-8 text-center">
              <p className="text-sm font-bold text-indigo-200">
                No public rooms are open right now. Start one and invite your friends!
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="game-btn-emerald px-5 py-2.5 text-sm mt-4"
              >
                <PlusCircle className="h-4 w-4" />
                Create First Room
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicRooms.map((r) => (
                <div key={r.roomCode} className="game-card p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold tracking-wider text-indigo-700">
                      {r.roomCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                        r.status === 'lobby'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-indigo-500" />
                      {r.playerCount}/{r.maxPlayers}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="h-3.5 w-3.5 text-emerald-500" />
                      {r.rounds} rounds
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      {r.drawTime}s
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/join/${r.roomCode}`)}
                    className="game-btn-primary py-2 text-sm w-full"
                  >
                    Join Room
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="py-5 text-center text-xs font-bold text-indigo-300/70">
        Draw &amp; Guess • Built with React, Node.js, Express, Socket.IO &amp; MongoDB
      </footer>

      <CreateRoomModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
        initialName={playerName}
        initialAvatar={avatar}
      />
    </div>
  );
};

export default HomePage;
