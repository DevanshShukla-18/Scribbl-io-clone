import React, { useState } from 'react';
import { X, Users, RotateCw, Clock, Layers, Lightbulb, Globe, Lock, Sparkles } from 'lucide-react';
import {
  DEFAULT_ROOM_SETTINGS,
  WORD_CATEGORIES,
  WORD_MODES,
} from '../utils/constants';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../utils/avatars';
import Avatar from './Avatar';

const CreateRoomModal = ({ isOpen, onClose, onCreate, initialName = '', initialAvatar }) => {
  const [hostName, setHostName] = useState(initialName);
  const [avatar, setAvatar] = useState(
    initialAvatar || { color: AVATAR_COLORS[0], emoji: AVATAR_EMOJIS[0] }
  );
  const [settings, setSettings] = useState(DEFAULT_ROOM_SETTINGS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = hostName.trim();
    if (cleaned.length < 2) {
      setError('Please enter a player name (at least 2 characters).');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await onCreate({
        hostName: cleaned,
        chosenAvatar: avatar,
        settings: {
          ...settings,
          maxPlayers: Number(settings.maxPlayers),
          rounds: Number(settings.rounds),
          drawTime: Number(settings.drawTime),
          wordCount: Number(settings.wordCount),
          hints: Number(settings.hints),
        },
      });
      if (!res?.ok) {
        setError(res?.error || 'Could not create room.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-arena-950/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Create Room"
    >
      <div className="game-card relative w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 px-6 py-4 text-white">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight">Create a Game Room</h2>
            <p className="text-xs font-semibold text-indigo-100 mt-0.5">
              Customize players, rounds, timer, hints, and word packs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/15 hover:bg-white/25 p-2 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700">
              {error}
            </div>
          )}

          {/* Host profile row */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <Avatar name={hostName || 'H'} avatar={avatar} size="xl" />
            <div className="flex-1 w-full space-y-3">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Your Player Name
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Enter your nickname..."
                  className="game-input"
                  autoFocus
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, color: c }))}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      avatar.color === c ? 'scale-125 ring-2 ring-slate-900 ring-offset-1' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
                <div className="w-px h-5 bg-slate-300 mx-1" />
                {AVATAR_EMOJIS.slice(0, 8).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, emoji }))}
                    className={`h-7 w-7 rounded-lg text-sm flex items-center justify-center transition-all ${
                      avatar.emoji === emoji ? 'bg-indigo-100 ring-2 ring-indigo-500 scale-110' : 'hover:bg-slate-200'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Core numeric settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-500" /> Max Players
                </span>
                <span className="text-indigo-700 font-display text-base">{settings.maxPlayers}</span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                value={settings.maxPlayers}
                onChange={(e) => updateSetting('maxPlayers', Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-1">
                <span>2</span>
                <span>20</span>
              </div>
            </label>

            <label className="block bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                <span className="flex items-center gap-1.5">
                  <RotateCw className="h-4 w-4 text-emerald-500" /> Rounds
                </span>
                <span className="text-emerald-700 font-display text-base">{settings.rounds}</span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                value={settings.rounds}
                onChange={(e) => updateSetting('rounds', Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-1">
                <span>2</span>
                <span>10</span>
              </div>
            </label>

            <label className="block bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-500" /> Draw Time
                </span>
                <span className="text-amber-700 font-display text-base">{settings.drawTime}s</span>
              </div>
              <input
                type="range"
                min={15}
                max={240}
                step={5}
                value={settings.drawTime}
                onChange={(e) => updateSetting('drawTime', Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-1">
                <span>15s</span>
                <span>240s</span>
              </div>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
                <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  <Layers className="h-3.5 w-3.5 text-pink-500" /> Word Choices
                </span>
                <select
                  value={settings.wordCount}
                  onChange={(e) => updateSetting('wordCount', Number(e.target.value))}
                  className="game-input py-1.5 px-2.5 text-sm"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'word' : 'words'}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
                <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  <Lightbulb className="h-3.5 w-3.5 text-sky-500" /> Hints
                </span>
                <select
                  value={settings.hints}
                  onChange={(e) => updateSetting('hints', Number(e.target.value))}
                  className="game-input py-1.5 px-2.5 text-sm"
                >
                  <option value={0}>Disabled</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'hint' : 'hints'}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Room visibility & category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                Room Visibility
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateSetting('isPublic', true)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 text-sm font-bold transition-all ${
                    settings.isPublic
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <Globe className="h-4 w-4" /> Public
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('isPublic', false)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 text-sm font-bold transition-all ${
                    !settings.isPublic
                      ? 'border-pink-500 bg-pink-50 text-pink-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <Lock className="h-4 w-4" /> Private
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                Word Category
              </label>
              <select
                value={settings.category}
                onChange={(e) => updateSetting('category', e.target.value)}
                className="game-input"
              >
                {WORD_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Advanced toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 hover:text-indigo-500 flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showAdvanced ? 'Hide' : 'Show'} Word Mode &amp; Custom Words
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4">
                <div>
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Word Mode
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {WORD_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateSetting('wordMode', mode.id)}
                        className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                          settings.wordMode === mode.id
                            ? 'border-indigo-500 bg-white text-indigo-800 shadow-sm'
                            : 'border-transparent bg-white/60 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <div className="text-sm font-bold">{mode.label}</div>
                        <div className="text-[11px] font-semibold text-slate-500 leading-tight mt-0.5">
                          {mode.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Custom Words (Optional, comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={settings.customWords}
                    onChange={(e) => updateSetting('customWords', e.target.value)}
                    placeholder="e.g. pizza slice, coding wizard, campus bus..."
                    className="game-input text-sm resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="game-btn-slate px-6 py-3 text-sm sm:w-auto w-full"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="game-btn-emerald px-6 py-3 text-base flex-1"
            >
              {submitting ? 'Creating Room...' : 'Create Room & Enter Lobby'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRoomModal;
