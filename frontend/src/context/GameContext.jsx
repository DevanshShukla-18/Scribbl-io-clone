import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getSocket } from '../socket/socketClient';
import { useSound } from '../hooks/useSound';
import { getRandomAvatar } from '../utils/avatars';

const GameContext = createContext(null);

const SESSION_KEYS = {
  playerId: 'dag_player_id',
  playerName: 'dag_player_name',
  avatar: 'dag_player_avatar',
  roomCode: 'dag_room_code',
};

const getOrCreatePlayerId = () => {
  try {
    let existing = sessionStorage.getItem(SESSION_KEYS.playerId);
    if (!existing) {
      existing = `usr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      sessionStorage.setItem(SESSION_KEYS.playerId, existing);
    }
    return existing;
  } catch {
    return `usr_${Math.random().toString(36).slice(2, 10)}`;
  }
};

const loadSessionJSON = (key, fallback) => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const GameProvider = ({ children }) => {
  const [socket] = useState(() => getSocket());
  const [connected, setConnected] = useState(socket.connected);
  const [playerId, setPlayerId] = useState(() => getOrCreatePlayerId());
  const [playerName, setPlayerNameState] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEYS.playerName) || '';
    } catch {
      return '';
    }
  });
  const [avatar, setAvatarState] = useState(() =>
    loadSessionJSON(SESSION_KEYS.avatar, getRandomAvatar())
  );

  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [messages, setMessages] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [wordOptions, setWordOptions] = useState([]);
  const [roundEndData, setRoundEndData] = useState(null);
  const [gameOverData, setGameOverData] = useState(null);

  const sound = useSound();
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const lastRoomCodeRef = useRef(
    (() => {
      try {
        return sessionStorage.getItem(SESSION_KEYS.roomCode) || null;
      } catch {
        return null;
      }
    })()
  );

  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const playerIdRef = useRef(playerId);
  playerIdRef.current = playerId;

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setPlayerName = useCallback((name) => {
    setPlayerNameState(name);
    try {
      sessionStorage.setItem(SESSION_KEYS.playerName, name);
    } catch {
      // ignore
    }
  }, []);

  const setAvatar = useCallback((nextAvatar) => {
    setAvatarState(nextAvatar);
    try {
      sessionStorage.setItem(SESSION_KEYS.avatar, JSON.stringify(nextAvatar));
    } catch {
      // ignore
    }
  }, []);

  const saveRoomCode = useCallback((code) => {
    lastRoomCodeRef.current = code;
    try {
      if (code) sessionStorage.setItem(SESSION_KEYS.roomCode, code);
      else sessionStorage.removeItem(SESSION_KEYS.roomCode);
    } catch {
      // ignore
    }
  }, []);

  const clearRoomState = useCallback(() => {
    setRoom(null);
    setPlayers([]);
    setGameState(null);
    setMessages([]);
    setWordOptions([]);
    setRoundEndData(null);
    setGameOverData(null);
    saveRoomCode(null);
  }, [saveRoomCode]);

  // Socket event bindings
  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      // Automatically rejoin active room after transient network drop
      if (lastRoomCodeRef.current && playerNameRef.current) {
        socket.emit(
          'join_room',
          {
            roomCode: lastRoomCodeRef.current,
            playerName: playerNameRef.current,
            playerId: playerIdRef.current,
            avatar: avatarRef.current,
          },
          (res) => {
            if (res?.ok) {
              setRoom(res.room);
              setPlayers(res.room.players || []);
              setGameState(res.gameState || null);
              setMessages(res.messages || []);
              if (res.gameState?.wordOptions?.length) {
                setWordOptions(res.gameState.wordOptions);
              }
            }
          }
        );
      }
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onPlayerJoined = (payload = {}) => {
      if (Array.isArray(payload.players)) {
        setPlayers(payload.players);
      }
      if (payload.hostId) {
        setRoom((prev) => (prev ? { ...prev, hostId: payload.hostId, players: payload.players || prev.players } : prev));
      }
      if (payload.player && payload.player.playerId !== playerIdRef.current) {
        soundRef.current.playJoin();
      }
    };

    const onPlayerLeft = (payload = {}) => {
      if (Array.isArray(payload.players)) {
        setPlayers(payload.players);
      }
      if (payload.hostId) {
        setRoom((prev) => (prev ? { ...prev, hostId: payload.hostId, players: payload.players || prev.players } : prev));
      }
    };

    const onGameState = (state) => {
      if (!state) return;
      setGameState(state);
      if (state.phase === 'choosing_word') {
        setRoundEndData(null);
        setGameOverData(null);
        setWordOptions(Array.isArray(state.wordOptions) ? state.wordOptions : []);
      } else if (state.phase === 'drawing') {
        setWordOptions([]);
        setRoundEndData(null);
        setGameOverData(null);
      } else if (state.phase === 'round_end' && state.lastRoundSummary) {
        setWordOptions([]);
        setRoundEndData(state.lastRoundSummary);
      } else if (state.phase === 'game_over' && state.lastGameOver) {
        setWordOptions([]);
        setGameOverData(state.lastGameOver);
      } else if (state.phase === 'lobby') {
        setWordOptions([]);
        setRoundEndData(null);
        setGameOverData(null);
      }

      // Sync room status mirrors game phase
      setRoom((prev) => {
        if (!prev) return prev;
        const nextStatus =
          state.phase === 'lobby'
            ? 'lobby'
            : state.phase === 'game_over'
              ? 'finished'
              : 'playing';
        return prev.status === nextStatus ? prev : { ...prev, status: nextStatus };
      });
    };

    const onRoundStart = (payload = {}) => {
      setRoundEndData(null);
      setGameOverData(null);
      setWordOptions(Array.isArray(payload.wordOptions) ? payload.wordOptions : []);
      soundRef.current.playRoundStart();
    };

    const onTimerTick = (payload = {}) => {
      setGameState((prev) =>
        prev ? { ...prev, remainingSeconds: payload.remainingSeconds } : prev
      );
      if (payload.phase === 'drawing' && payload.remainingSeconds > 0 && payload.remainingSeconds <= 5) {
        soundRef.current.playTick();
      }
    };

    const onHintUpdate = (payload = {}) => {
      setGameState((prev) =>
        prev
          ? {
              ...prev,
              hints: payload.hints,
              wordLength: payload.wordLength ?? prev.wordLength,
            }
          : prev
      );
    };

    const onRoundEnd = (payload) => {
      setRoundEndData(payload);
      setWordOptions([]);
      if (Array.isArray(payload?.scores)) {
        setPlayers(payload.scores);
      }
    };

    const onGameOver = (payload) => {
      setGameOverData(payload);
      setWordOptions([]);
      if (Array.isArray(payload?.leaderboard)) {
        setPlayers(payload.leaderboard);
      }
      soundRef.current.playGameOver();
    };

    const onGuessResult = (payload = {}) => {
      if (payload.correct) {
        soundRef.current.playCorrect();
      }
    };

    const onChatMessage = (msg) => {
      if (!msg) return;
      setMessages((prev) => [...prev.slice(-119), msg]);
    };

    const onRoomReset = (payload = {}) => {
      if (payload.room) {
        setRoom(payload.room);
        setPlayers(payload.room.players || []);
      }
      setRoundEndData(null);
      setGameOverData(null);
      setWordOptions([]);
      pushToast('Returned to lobby for a new match!', 'info');
    };

    const onKicked = (payload = {}) => {
      clearRoomState();
      pushToast(payload.reason || 'You were removed from the room.', 'error');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('player_joined', onPlayerJoined);
    socket.on('player_left', onPlayerLeft);
    socket.on('game_state', onGameState);
    socket.on('round_start', onRoundStart);
    socket.on('timer_tick', onTimerTick);
    socket.on('hint_update', onHintUpdate);
    socket.on('round_end', onRoundEnd);
    socket.on('game_over', onGameOver);
    socket.on('guess_result', onGuessResult);
    socket.on('chat_message', onChatMessage);
    socket.on('room_reset', onRoomReset);
    socket.on('kicked', onKicked);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('player_joined', onPlayerJoined);
      socket.off('player_left', onPlayerLeft);
      socket.off('game_state', onGameState);
      socket.off('round_start', onRoundStart);
      socket.off('timer_tick', onTimerTick);
      socket.off('hint_update', onHintUpdate);
      socket.off('round_end', onRoundEnd);
      socket.off('game_over', onGameOver);
      socket.off('guess_result', onGuessResult);
      socket.off('chat_message', onChatMessage);
      socket.off('room_reset', onRoomReset);
      socket.off('kicked', onKicked);
    };
  }, [socket, pushToast, clearRoomState]);

  // Actions
  const createRoom = useCallback(
    ({ hostName, settings, chosenAvatar }) =>
      new Promise((resolve) => {
        const finalAvatar = chosenAvatar || avatarRef.current;
        setPlayerName(hostName);
        setAvatar(finalAvatar);

        socket.emit(
          'create_room',
          {
            hostName,
            playerId: playerIdRef.current,
            avatar: finalAvatar,
            settings,
          },
          (res) => {
            if (res?.ok) {
              setPlayerId(res.playerId);
              setRoom(res.room);
              setPlayers(res.room.players || []);
              setGameState(res.gameState || null);
              setMessages(res.messages || []);
              setRoundEndData(null);
              setGameOverData(null);
              saveRoomCode(res.roomCode);
              pushToast(`Room ${res.roomCode} created!`, 'success');
            } else {
              pushToast(res?.error || 'Could not create room.', 'error');
            }
            resolve(res);
          }
        );
      }),
    [socket, setPlayerName, setAvatar, saveRoomCode, pushToast]
  );

  const joinRoom = useCallback(
    ({ roomCode, name, chosenAvatar }) =>
      new Promise((resolve) => {
        const finalAvatar = chosenAvatar || avatarRef.current;
        setPlayerName(name);
        setAvatar(finalAvatar);

        socket.emit(
          'join_room',
          {
            roomCode,
            playerName: name,
            playerId: playerIdRef.current,
            avatar: finalAvatar,
          },
          (res) => {
            if (res?.ok) {
              setPlayerId(res.playerId);
              setRoom(res.room);
              setPlayers(res.room.players || []);
              setGameState(res.gameState || null);
              setMessages(res.messages || []);
              setRoundEndData(res.gameState?.lastRoundSummary || null);
              setGameOverData(res.gameState?.lastGameOver || null);
              setWordOptions(res.gameState?.wordOptions || []);
              saveRoomCode(res.roomCode);
            } else {
              pushToast(res?.error || 'Could not join room.', 'error');
            }
            resolve(res);
          }
        );
      }),
    [socket, setPlayerName, setAvatar, saveRoomCode, pushToast]
  );

  const leaveRoom = useCallback(
    () =>
      new Promise((resolve) => {
        socket.emit('leave_room', {}, () => {
          clearRoomState();
          resolve(true);
        });
      }),
    [socket, clearRoomState]
  );

  const toggleReady = useCallback(() => {
    socket.emit('toggle_ready', {}, (res) => {
      if (!res?.ok) pushToast(res?.error || 'Failed to update ready state.', 'error');
    });
  }, [socket, pushToast]);

  const startGame = useCallback(() => {
    socket.emit('start_game', {}, (res) => {
      if (!res?.ok) pushToast(res?.error || 'Cannot start game yet.', 'error');
    });
  }, [socket, pushToast]);

  const kickPlayer = useCallback(
    (targetPlayerId) => {
      socket.emit('kick_player', { playerId: targetPlayerId }, (res) => {
        if (!res?.ok) pushToast(res?.error || 'Could not kick player.', 'error');
      });
    },
    [socket, pushToast]
  );

  const chooseWord = useCallback(
    (word) => {
      socket.emit('word_chosen', { word }, (res) => {
        if (!res?.ok) pushToast(res?.error || 'Could not select word.', 'error');
      });
    },
    [socket, pushToast]
  );

  const sendMessage = useCallback(
    (text) =>
      new Promise((resolve) => {
        socket.emit('chat', { text }, (res) => {
          if (!res?.ok && res?.error) {
            pushToast(res.error, 'error');
          }
          resolve(res);
        });
      }),
    [socket, pushToast]
  );

  const playAgain = useCallback(() => {
    socket.emit('play_again', {}, (res) => {
      if (!res?.ok) pushToast(res?.error || 'Only the host can restart the game.', 'error');
    });
  }, [socket, pushToast]);

  const me = useMemo(
    () => players.find((p) => p.playerId === playerId) || null,
    [players, playerId]
  );

  const isHost = Boolean(room && room.hostId === playerId);
  const isDrawer = Boolean(gameState && gameState.drawerId === playerId);

  const value = useMemo(
    () => ({
      socket,
      connected,
      playerId,
      playerName,
      setPlayerName,
      avatar,
      setAvatar,
      room,
      players,
      me,
      isHost,
      isDrawer,
      gameState,
      messages,
      wordOptions,
      roundEndData,
      gameOverData,
      toasts,
      pushToast,
      dismissToast,
      sound,
      createRoom,
      joinRoom,
      leaveRoom,
      toggleReady,
      startGame,
      kickPlayer,
      chooseWord,
      sendMessage,
      playAgain,
      clearRoomState,
    }),
    [
      socket,
      connected,
      playerId,
      playerName,
      setPlayerName,
      avatar,
      setAvatar,
      room,
      players,
      me,
      isHost,
      isDrawer,
      gameState,
      messages,
      wordOptions,
      roundEndData,
      gameOverData,
      toasts,
      pushToast,
      dismissToast,
      sound,
      createRoom,
      joinRoom,
      leaveRoom,
      toggleReady,
      startGame,
      kickPlayer,
      chooseWord,
      sendMessage,
      playAgain,
      clearRoomState,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
};
