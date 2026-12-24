import { useCallback, useEffect, useRef } from 'react';
import { LOGICAL_CANVAS_HEIGHT, LOGICAL_CANVAS_WIDTH } from '../utils/constants';

const fillWhiteBackground = (ctx) => {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, LOGICAL_CANVAS_WIDTH, LOGICAL_CANVAS_HEIGHT);
  ctx.restore();
};

const drawStrokePath = (ctx, stroke) => {
  if (!stroke || !stroke.points || stroke.points.length === 0) return;
  const pts = stroke.points;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color || '#111827';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = stroke.size || 5;

  if (pts.length === 1) {
    const x = pts[0].x * LOGICAL_CANVAS_WIDTH;
    const y = pts[0].y * LOGICAL_CANVAS_HEIGHT;
    ctx.beginPath();
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x * LOGICAL_CANVAS_WIDTH, pts[0].y * LOGICAL_CANVAS_HEIGHT);

  for (let i = 1; i < pts.length - 1; i += 1) {
    const midX = ((pts[i].x + pts[i + 1].x) / 2) * LOGICAL_CANVAS_WIDTH;
    const midY = ((pts[i].y + pts[i + 1].y) / 2) * LOGICAL_CANVAS_HEIGHT;
    ctx.quadraticCurveTo(
      pts[i].x * LOGICAL_CANVAS_WIDTH,
      pts[i].y * LOGICAL_CANVAS_HEIGHT,
      midX,
      midY
    );
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(last.x * LOGICAL_CANVAS_WIDTH, last.y * LOGICAL_CANVAS_HEIGHT);
  ctx.stroke();
  ctx.restore();
};

export const useCanvasDrawing = ({
  canvasRef,
  socket,
  canDraw,
  tool,
  color,
  brushSize,
}) => {
  const isDrawingRef = useRef(false);
  const strokesRef = useRef([]);
  const remoteActiveRef = useRef(new Map()); // strokeId -> stroke
  const lastMoveEmitRef = useRef(0);

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext('2d');
  }, [canvasRef]);

  const redrawAll = useCallback(
    (strokesList = strokesRef.current, activeStroke = null) => {
      const ctx = getCtx();
      if (!ctx) return;
      fillWhiteBackground(ctx);
      for (const stroke of strokesList) {
        drawStrokePath(ctx, stroke);
      }
      if (activeStroke) {
        drawStrokePath(ctx, activeStroke);
      }
    },
    [getCtx]
  );

  // Initialize crisp HiDPI canvas matching logical 800x500 aspect ratio
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_CANVAS_WIDTH * dpr;
    canvas.height = LOGICAL_CANVAS_HEIGHT * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawAll();
  }, [canvasRef, redrawAll]);

  // Subscribe to real-time drawing events from Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleDrawData = (data) => {
      const ctx = getCtx();
      if (!ctx || !data) return;

      if (data.type === 'start') {
        const stroke = {
          id: data.strokeId,
          tool: data.tool,
          color: data.color,
          size: data.size,
          points: [{ x: data.x, y: data.y }],
        };
        remoteActiveRef.current.set(data.strokeId, stroke);
        // Immediate dot feedback on start
        drawStrokePath(ctx, stroke);
      } else if (data.type === 'move') {
        const stroke = remoteActiveRef.current.get(data.strokeId);
        if (!stroke) return;
        const prev = stroke.points[stroke.points.length - 1];
        const next = { x: data.x, y: data.y };
        stroke.points.push(next);

        // Incremental smooth segment render for maximum performance
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color || '#111827';
        ctx.lineWidth = stroke.size || 5;
        ctx.beginPath();
        ctx.moveTo(prev.x * LOGICAL_CANVAS_WIDTH, prev.y * LOGICAL_CANVAS_HEIGHT);
        ctx.lineTo(next.x * LOGICAL_CANVAS_WIDTH, next.y * LOGICAL_CANVAS_HEIGHT);
        ctx.stroke();
        ctx.restore();
      } else if (data.type === 'end') {
        const stroke = remoteActiveRef.current.get(data.strokeId);
        if (!stroke) return;
        remoteActiveRef.current.delete(data.strokeId);
        strokesRef.current.push(stroke);
        // Re-smooth finished stroke cleanly
        drawStrokePath(ctx, stroke);
      }
    };

    const handleCanvasClear = () => {
      strokesRef.current = [];
      remoteActiveRef.current.clear();
      const ctx = getCtx();
      if (ctx) fillWhiteBackground(ctx);
    };

    const handleDrawUndo = (payload = {}) => {
      strokesRef.current = Array.isArray(payload.strokes) ? payload.strokes : [];
      remoteActiveRef.current.clear();
      redrawAll(strokesRef.current);
    };

    const handleCanvasSync = (snapshot = {}) => {
      strokesRef.current = Array.isArray(snapshot.strokes) ? snapshot.strokes : [];
      remoteActiveRef.current.clear();
      if (snapshot.activeStroke) {
        remoteActiveRef.current.set(snapshot.activeStroke.id, snapshot.activeStroke);
      }
      redrawAll(strokesRef.current, snapshot.activeStroke || null);
    };

    socket.on('draw_data', handleDrawData);
    socket.on('canvas_clear', handleCanvasClear);
    socket.on('draw_undo', handleDrawUndo);
    socket.on('canvas_sync', handleCanvasSync);

    // Ask for the latest snapshot when canvas mounts
    socket.emit('request_canvas_sync');

    return () => {
      socket.off('draw_data', handleDrawData);
      socket.off('canvas_clear', handleCanvasClear);
      socket.off('draw_undo', handleDrawUndo);
      socket.off('canvas_sync', handleCanvasSync);
    };
  }, [socket, getCtx, redrawAll]);

  const getNormalizedPoint = useCallback(
    (event) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const clientX = event.clientX;
      const clientY = event.clientY;
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) };
    },
    [canvasRef]
  );

  const handlePointerDown = useCallback(
    (event) => {
      if (!canDraw || !socket) return;
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);

      const point = getNormalizedPoint(event);
      if (!point) return;

      isDrawingRef.current = true;
      lastMoveEmitRef.current = 0;

      socket.emit('draw_start', {
        x: point.x,
        y: point.y,
        tool,
        color: tool === 'eraser' ? '#FFFFFF' : color,
        size: brushSize,
      });
    },
    [canDraw, socket, getNormalizedPoint, tool, color, brushSize]
  );

  const handlePointerMove = useCallback(
    (event) => {
      if (!canDraw || !socket || !isDrawingRef.current) return;
      event.preventDefault();

      // Throttle slightly to ~60Hz for efficient real-time bandwidth
      const now = performance.now();
      if (now - lastMoveEmitRef.current < 14) return;
      lastMoveEmitRef.current = now;

      const point = getNormalizedPoint(event);
      if (!point) return;

      socket.emit('draw_move', {
        x: point.x,
        y: point.y,
      });
    },
    [canDraw, socket, getNormalizedPoint]
  );

  const handlePointerUp = useCallback(
    (event) => {
      if (!isDrawingRef.current) return;
      event?.preventDefault?.();
      isDrawingRef.current = false;
      if (socket && canDraw) {
        socket.emit('draw_end');
      }
    },
    [socket, canDraw]
  );

  // Stop local drawing cleanly if drawer turn ends mid-stroke
  useEffect(() => {
    if (!canDraw && isDrawingRef.current) {
      isDrawingRef.current = false;
    }
  }, [canDraw]);

  const emitUndo = useCallback(() => {
    if (canDraw && socket) socket.emit('draw_undo');
  }, [canDraw, socket]);

  const emitClear = useCallback(() => {
    if (canDraw && socket) socket.emit('canvas_clear');
  }, [canDraw, socket]);

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    emitUndo,
    emitClear,
    redrawAll,
  };
};
