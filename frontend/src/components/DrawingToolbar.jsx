import React from 'react';
import { Brush, Eraser, Undo2, Trash2 } from 'lucide-react';
import { BRUSH_COLORS, BRUSH_SIZES } from '../utils/constants';

const DrawingToolbar = ({
  canDraw,
  tool,
  setTool,
  color,
  setColor,
  brushSize,
  setBrushSize,
  onUndo,
  onClear,
}) => {
  if (!canDraw) {
    return (
      <div className="game-card-dark px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-indigo-200">
        <span>Read-only canvas — Watch carefully and type your guess below!</span>
      </div>
    );
  }

  return (
    <div className="game-card px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      {/* Colors */}
      <div className="flex flex-wrap items-center gap-1.5">
        {BRUSH_COLORS.map((swatch) => {
          const active = tool === 'brush' && color.toLowerCase() === swatch.toLowerCase();
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => {
                setColor(swatch);
                setTool('brush');
              }}
              className={`h-6 w-6 rounded-lg border transition-transform ${
                active
                  ? 'scale-115 ring-2 ring-indigo-500 ring-offset-1 border-white shadow-sm'
                  : 'border-slate-300 hover:scale-110'
              }`}
              style={{ backgroundColor: swatch }}
              aria-label={`Select color ${swatch}`}
              title={swatch}
            />
          );
        })}

        <label
          className="relative h-6 w-6 rounded-lg overflow-hidden border border-slate-300 cursor-pointer hover:scale-110 transition-transform"
          title="Custom color"
        >
          <input
            type="color"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              setTool('brush');
            }}
            className="absolute inset-0 h-8 w-8 -top-1 -left-1 cursor-pointer"
          />
        </label>
      </div>

      {/* Tools + Sizes + Undo/Clear */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-xl bg-slate-100 p-1 gap-1">
          <button
            type="button"
            onClick={() => setTool('brush')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all ${
              tool === 'brush'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white'
            }`}
            title="Brush"
          >
            <Brush className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Brush</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all ${
              tool === 'eraser'
                ? 'bg-pink-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white'
            }`}
            title="Eraser"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Eraser</span>
          </button>
        </div>

        {/* Brush sizes */}
        <div className="flex items-center rounded-xl bg-slate-100 p-1 gap-1">
          {BRUSH_SIZES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setBrushSize(s.value)}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                brushSize === s.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
              title={`${s.label} (${s.value}px)`}
              aria-label={`Brush size ${s.label}`}
            >
              <span
                className="rounded-full block"
                style={{
                  width: Math.max(4, Math.min(18, s.value * 0.65)),
                  height: Math.max(4, Math.min(18, s.value * 0.65)),
                  backgroundColor: brushSize === s.value ? '#FFFFFF' : '#1e293b',
                }}
              />
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 px-2.5 py-1.5 text-xs font-extrabold transition-colors"
            title="Undo last stroke"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 px-2.5 py-1.5 text-xs font-extrabold transition-colors"
            title="Clear canvas"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DrawingToolbar;
