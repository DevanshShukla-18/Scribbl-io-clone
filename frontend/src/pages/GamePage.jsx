import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import GameHeader from '../components/GameHeader';
import DrawingCanvas from '../components/DrawingCanvas';
import DrawingToolbar from '../components/DrawingToolbar';
import PlayerList from '../components/PlayerList';
import ChatPanel from '../components/ChatPanel';
import { useGame } from '../context/GameContext';
import { useCanvasDrawing } from '../hooks/useCanvasDrawing';
import { BRUSH_COLORS, BRUSH_SIZES } from '../utils/constants';

const GamePage = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef(null);

  const {
    socket,
    room,
    players,
    playerId,
    me,
    isHost,
    isDrawer,
    gameState,
    messages,
    wordOptions,
    roundEndData,
    chooseWord,
    sendMessage,
    kickPlayer,
    leaveRoom,
    pushToast,
  } = useGame();

  const [tool, setTool] = useState('brush');
  const [color, setColor] = useState(BRUSH_COLORS[0]);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].value);
  const [copied, setCopied] = useState(false);

  // Guard redirects
  useEffect(() => {
    if (!room || room.roomCode !== roomCode?.toUpperCase()) {
      navigate(`/join/${roomCode || ''}`, { replace: true });
      return;
    }
    if (gameState?.phase === 'lobby') {
      navigate(`/room/${room.roomCode}`, { replace: true });
    } else if (gameState?.phase === 'game_over') {
      navigate(`/gameover/${room.roomCode}`, { replace: true });
    }
  }, [room, gameState, roomCode, navigate]);

  const phase = gameState?.phase || 'choosing_word';
  const canDraw = Boolean(isDrawer && phase === 'drawing');

  const drawing = useCanvasDrawing({
    canvasRef,
    socket,
    canDraw,
    tool,
    color,
    brushSize,
  });

  // Reset tool back to brush at start of each new drawing turn
  useEffect(() => {
    if (phase === 'choosing_word') {
      setTool('brush');
    }
  }, [phase]);

  if (!room || !gameState) return null;

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}/join/${room.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      pushToast(`Invite link for ${room.roomCode} copied!`, 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast(`Share code: ${room.roomCode}`, 'info');
    }
  };

  const handleLeave = async () => {
    await leaveRoom();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col px-2.5 sm:px-4 py-2.5 sm:py-3">
      <div className="mx-auto w-full max-w-[1440px] flex flex-col gap-3 flex-1">
        {/* Top section */}
        <GameHeader
          roomCode={room.roomCode}
          round={gameState.round}
          totalRounds={gameState.totalRounds}
          remainingSeconds={gameState.remainingSeconds}
          drawTime={gameState.drawTime}
          drawerName={gameState.drawerName}
          isDrawer={isDrawer}
          phase={phase}
          secretWord={gameState.word}
          hint={gameState.hints}
          wordLength={gameState.wordLength}
          wordCategory={gameState.wordCategory}
          playerCount={players.filter((p) => p.connected !== false).length}
          onCopyInvite={handleCopyInvite}
          copied={copied}
          onLeave={handleLeave}
        />

        {/* Center canvas + Right leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Canvas + Toolbar */}
          <div className="lg:col-span-9 flex flex-col gap-2.5">
            <DrawingCanvas
              canvasRef={canvasRef}
              canDraw={canDraw}
              tool={tool}
              handlers={drawing}
              phase={phase}
              isDrawer={isDrawer}
              drawerName={gameState.drawerName}
              wordOptions={wordOptions}
              onChooseWord={chooseWord}
              roundEndData={roundEndData}
              remainingSeconds={gameState.remainingSeconds}
            />

            <DrawingToolbar
              canDraw={canDraw}
              tool={tool}
              setTool={setTool}
              color={color}
              setColor={setColor}
              brushSize={brushSize}
              setBrushSize={setBrushSize}
              onUndo={drawing.emitUndo}
              onClear={drawing.emitClear}
            />
          </div>

          {/* Right section: Leaderboard */}
          <aside className="lg:col-span-3 h-[250px] sm:h-[300px] lg:h-[580px]">
            <PlayerList
              players={players}
              currentPlayerId={playerId}
              drawerId={gameState.drawerId}
              hostId={room.hostId}
              isHost={isHost}
              onKickPlayer={kickPlayer}
              showRoundScore={phase === 'round_end'}
            />
          </aside>
        </div>

        {/* Bottom section: Chat & Guessing */}
        <section className="h-[220px] sm:h-[235px]">
          <ChatPanel
            messages={messages}
            onSend={sendMessage}
            phase={phase}
            isDrawer={isDrawer}
            hasGuessed={Boolean(me?.hasGuessed)}
          />
        </section>
      </div>
    </div>
  );
};

export default GamePage;
