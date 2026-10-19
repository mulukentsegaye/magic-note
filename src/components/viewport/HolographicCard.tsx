import React from 'react';
import { HolographicNote } from '../../types';
import { useStore } from '../../store/useStore';
import { getCardTransform } from '../../utils/spatialMath';
import { Edit3, ArrowUp, ArrowDown, Eye, CheckCircle2, Monitor } from 'lucide-react';

interface Props {
  note: HolographicNote;
  isActive: boolean;
}

export const HolographicCard: React.FC<Props> = ({ note, isActive }) => {
  const { setActiveSlotAndLevel, selectNoteForEditing, saveNote } = useStore();

  const transform = getCardTransform(note.slotIndex, note.level);

  const handleFocus = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveSlotAndLevel(note.slotIndex, note.level);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectNoteForEditing(note);
  };

  const handleAddConnected = (e: React.MouseEvent, levelDelta: number) => {
    e.stopPropagation();
    const newLevel = Math.max(-1, Math.min(1, note.level + levelDelta));
    saveNote({
      title: `${note.title} (SUB-TRACK)`,
      content: 'Connected track node specification...',
      category: note.category,
      color: note.color,
      slotIndex: note.slotIndex,
      level: newLevel,
      tags: [...note.tags, 'Sub-track'],
    });
    setActiveSlotAndLevel(note.slotIndex, newLevel);
  };

  return (
    <div
      style={{
        transform,
        transformStyle: 'preserve-3d',
        borderColor: isActive ? (note.color || '#00f3ff') : 'rgba(0, 243, 255, 0.25)',
      }}
      onClick={handleFocus}
      className={`absolute top-1/2 left-1/2 -mt-[165px] -ml-[270px] w-[540px] h-[330px] p-5 rounded-2xl flex flex-col justify-between cursor-pointer card-3d select-none transition-all duration-300 font-mono ${
        isActive
          ? 'bg-slate-950/95 border-2 shadow-[0_0_35px_rgba(0,243,255,0.45)] scale-105 z-30'
          : 'bg-slate-950/85 border hover:border-cyan-400/60 hover:shadow-hologram opacity-75 hover:opacity-100 z-10'
      }`}
    >
      {/* Sci-Fi Screen Corner Brackets */}
      <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-cyan-400/80 pointer-events-none" />

      {/* Screen Title Bar (Desktop Monitor / PC Window Header) */}
      <div className="pb-3 border-b border-cyan-500/20">
        <div className="flex items-center justify-between gap-3 mb-2 text-[11px]">
          {/* Window dots & Category pill */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/80 shadow-[0_0_6px_rgba(0,243,255,0.8)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/40" />
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/20" />
            </div>

            <span 
              className="px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border text-[10px]"
              style={{ 
                borderColor: `${note.color}66`, 
                backgroundColor: `${note.color}15`,
                color: note.color 
              }}
            >
              {note.category}
            </span>
          </div>

          {/* Sector & Orbit Level Readout */}
          <div className="flex items-center gap-2 text-cyan-400/70 text-[11px]">
            <Monitor className="w-3.5 h-3.5 text-cyan-400/60" />
            <span>SEC {note.slotIndex + 1} ({note.slotIndex * 45}°E)</span>
            <span>&bull;</span>
            <span className={note.level === 0 ? 'text-cyan-300 font-bold' : 'text-amber-400'}>
              {note.level === 1 ? '25°N (NORTH)' : note.level === -1 ? '25°S (SOUTH)' : '00° (EQUATOR)'}
            </span>
          </div>
        </div>

        {/* Note Title */}
        <h3 className="text-lg font-bold tracking-wide text-cyan-100 font-mono truncate">
          {note.title}
        </h3>
      </div>

      {/* Screen Content Body (Widescreen Reading Area) */}
      <div className="my-3 flex-1 overflow-hidden bg-slate-900/40 rounded-xl p-3 border border-cyan-500/10">
        <p className="text-xs text-cyan-200/85 font-sans leading-relaxed line-clamp-4">
          {note.content || <span className="text-cyan-400/40 italic">No technical notes recorded for this sector...</span>}
        </p>
      </div>

      {/* Screen Footer: Tags & Toolbar */}
      <div className="space-y-2.5">
        {/* Horizontal Tags Bar */}
        <div className="flex flex-wrap gap-1.5 overflow-hidden max-h-6">
          {note.tags.map((tag, i) => (
            <span 
              key={i} 
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/70 text-cyan-400/90 border border-cyan-500/25"
            >
              #{tag}
            </span>
          ))}
        </div>

        {/* Action Buttons Toolbar */}
        <div className="pt-2 border-t border-cyan-500/20 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            {isActive ? (
              <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ACTIVE FOCUS</span>
              </span>
            ) : (
              <button
                onClick={handleFocus}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-400/40 text-cyan-300 text-[11px] transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>SNAP TO</span>
              </button>
            )}

            <button
              onClick={handleEdit}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-cyan-900/60 text-cyan-400 hover:text-cyan-100 border border-cyan-500/20 transition-colors"
              title="Edit Note Details"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="text-[11px]">EDIT</span>
            </button>
          </div>

          {/* Add Sub-track Connectors */}
          <div className="flex items-center gap-1.5">
            {note.level < 1 && (
              <button
                onClick={(e) => handleAddConnected(e, 1)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-950/80 hover:bg-cyan-800 text-cyan-300 border border-cyan-500/30 text-[11px] transition-colors"
                title="Add Connected Note at Northern Latitude (+25°)"
              >
                <ArrowUp className="w-3 h-3" />
                <span>25°N</span>
              </button>
            )}
            {note.level > -1 && (
              <button
                onClick={(e) => handleAddConnected(e, -1)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-950/80 hover:bg-cyan-800 text-cyan-300 border border-cyan-500/30 text-[11px] transition-colors"
                title="Add Connected Note at Southern Latitude (-25°)"
              >
                <ArrowDown className="w-3 h-3" />
                <span>25°S</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
