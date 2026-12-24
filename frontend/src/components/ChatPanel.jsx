import React, { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

const ChatPanel = ({
  messages = [],
  onSend,
  phase,
  isDrawer,
  hasGuessed,
  disabled = false,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || sending || disabled) return;
    setSending(true);
    setText('');
    try {
      await onSend(cleaned);
    } finally {
      setSending(false);
    }
  };

  const placeholder =
    phase === 'drawing'
      ? isDrawer
        ? 'Chat with players (no spoiling!)...'
        : hasGuessed
          ? 'You guessed it! Chat with winners...'
          : 'Type your guess here...'
      : 'Type a chat message...';

  return (
    <div className="game-card flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 bg-slate-50">
        <div className="flex items-center gap-2 font-display font-bold text-slate-800 text-sm">
          <MessageSquare className="h-4 w-4 text-indigo-500" />
          Guess &amp; Chat
        </div>
        {phase === 'drawing' && !isDrawer && !hasGuessed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
            <Sparkles className="h-3 w-3" /> Guess Mode
          </span>
        )}
        {hasGuessed && phase === 'drawing' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
            <CheckCircle2 className="h-3 w-3" /> Guessed!
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto custom-scroll px-3 py-2 space-y-1.5 min-h-[120px]">
        {messages.length === 0 ? (
          <p className="text-center text-xs font-bold text-slate-400 py-6">
            No messages yet. Say hi or start guessing!
          </p>
        ) : (
          messages.map((msg) => {
            if (msg.type === 'correct') {
              return (
                <div
                  key={msg.id}
                  className="animate-pop-in flex items-center gap-1.5 rounded-xl bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 text-xs font-extrabold text-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{msg.text}</span>
                </div>
              );
            }

            if (msg.type === 'close') {
              return (
                <div
                  key={msg.id}
                  className="animate-pop-in flex items-center gap-1.5 rounded-xl bg-amber-100 border border-amber-200 px-2.5 py-1.5 text-xs font-extrabold text-amber-800"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{msg.text}</span>
                </div>
              );
            }

            if (msg.type === 'system') {
              return (
                <div
                  key={msg.id}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-slate-600 text-center"
                >
                  {msg.text}
                </div>
              );
            }

            if (msg.type === 'guessed_chat') {
              return (
                <div
                  key={msg.id}
                  className="rounded-lg bg-emerald-50/70 px-2.5 py-1 text-xs leading-snug text-emerald-900"
                >
                  <span className="font-extrabold text-emerald-700">{msg.playerName}: </span>
                  <span className="font-semibold break-words">{msg.text}</span>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className="rounded-lg px-2 py-1 text-xs leading-snug text-slate-800 hover:bg-slate-50"
              >
                <span className="font-extrabold text-indigo-700">{msg.playerName}: </span>
                <span className="font-semibold break-words">{msg.text}</span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-2"
      >
        <input
          type="text"
          maxLength={160}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className={`flex-1 rounded-xl border-2 px-3 py-2 text-sm font-bold outline-none transition-colors ${
            phase === 'drawing' && !isDrawer && !hasGuessed
              ? 'border-amber-300 bg-white text-slate-900 focus:border-indigo-500'
              : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500'
          }`}
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={!text.trim() || disabled}
          className="game-btn-primary px-3.5 py-2 text-sm shrink-0"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};

export default ChatPanel;
