import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, LogIn, Users, RotateCw, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../utils/avatars';

const JoinRoomPage = () => {
  const { roomCode: paramCode } = useParams();
  const navigate = useNavigate();
  const { playerName, avatar, joinRoom } = useGame();

  const [name, setName] = useState(playerName);
  const [code, setCode] = useState((paramCode || '').toUpperCase());
  const [chosenAvatar, setChosenAvatar] = useState(avatar);
  const [roomPreview, setRoomPreview] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 4) {
      setRoomPreview(null);
      setLookupError('');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const res = await api.getRoomInfo(cleaned);
        if (!cancelled) {
          setRoomPreview(res.room);
          setLookupError('');
        }
      } catch (err) {
        if (!cancelled) {
          setRoomPreview(null);
          setLookupError(err.message || 'Room not found.');
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (cleanedName.length < 2) {
      setError('Please enter a player name (at least 2 characters).');
      return;
    }
    if (cleanedCode.length < 4) {
      setError('Please enter a valid room code.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await joinRoom({
        roomCode: cleanedCode,
        name: cleanedName,
        chosenAvatar,
      });
      if (res?.ok) {
        const phase = res.gameState?.phase;
        if (phase === 'game_over') {
          navigate(`/gameover/${res.roomCode}`);
        } else if (phase && phase !== 'lobby') {
          navigate(`/game/${res.roomCode}`);
        } else {
          navigate(`/room/${res.roomCode}`);
        }
      } else {
        setError(res?.error || 'Could not join room.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-lg px-4 py-8 sm:py-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-200 hover:text-white mb-5 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>

        <div className="game-card overflow-hidden animate-pop-in">
          <div className="bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-5 text-white">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Join a Room</h1>
            <p className="text-xs font-semibold text-indigo-100 mt-0.5">
              Enter your name and the 6-character room code to hop in
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Avatar & Name */}
            <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <Avatar name={name || 'P'} avatar={chosenAvatar} size="xl" />
              <div className="flex-1 space-y-2.5">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Player Name
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your nickname..."
                    className="game-input"
                    autoFocus={!paramCode}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_COLORS.slice(0, 6).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setChosenAvatar((prev) => ({ ...prev, color: c }))}
                      className={`h-5 w-5 rounded-full transition-transform ${
                        chosenAvatar.color === c ? 'scale-125 ring-2 ring-slate-900 ring-offset-1' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  {AVATAR_EMOJIS.slice(0, 6).map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setChosenAvatar((prev) => ({ ...prev, emoji }))}
                      className={`h-6 w-6 rounded-md text-xs flex items-center justify-center ${
                        chosenAvatar.emoji === emoji ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'hover:bg-slate-200'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Room code */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Room Code
              </label>
              <input
                type="text"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="e.g. A7K9P2"
                className="game-input text-center font-display text-2xl tracking-[0.25em] uppercase py-3"
                autoFocus={Boolean(paramCode)}
              />

              {/* Live validation preview */}
              {checking && (
                <p className="mt-2 text-xs font-bold text-slate-400">Checking room availability...</p>
              )}

              {!checking && lookupError && code.length >= 4 && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" /> {lookupError}
                </p>
              )}

              {!checking && roomPreview && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-800">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Room ready ({roomPreview.status})
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {roomPreview.playerCount}/{roomPreview.maxPlayers}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="h-3.5 w-3.5" />
                      {roomPreview.rounds}r
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {roomPreview.drawTime}s
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="game-btn-emerald w-full py-3.5 text-base"
            >
              <LogIn className="h-5 w-5" />
              {submitting ? 'Joining...' : 'Join Game'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default JoinRoomPage;
