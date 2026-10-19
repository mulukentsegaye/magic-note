import React from 'react';
import { HolographicNote } from '../../types';
import { useStore } from '../../store/useStore';
import { getCardTransform } from '../../utils/spatialMath';
import { Edit3, ArrowUp, ArrowDown, Eye, CheckCircle2 } from 'lucide-react';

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
        borderColor: isActive ? '#00f3ff' : 'rgba(0, 243, 255, 0.25)',
      }}
      onClick={handleFocus}
      className={`absolute top-1/2 left-1/2 -mt-48 -ml-44 w-88 h-96 p-5 rounded-2xl flex flex-col justify-between cursor-pointer card-3d select-none transition-all duration-300 ${
        isActive
          ? 'bg-slate-950/95 border-2 shadow-hologram-active scale-105 z-30'
          : 'bg-slate-950/80 border hover:border-cyan-400/60 hover:shadow-hologram opacity-75 hover:opacity-100 z-10'
      }`}
    >
      {/* Corner Sci-Fi Tech Reticles */}
      <div className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400/80 pointer-events-none" />
      <div className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400/80 pointer-events-none" />

      {/* Card Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[11px]">
          <span 
            className="px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border"
            style={{ 
              borderColor: `${note.color}66`, 
              backgroundColor: `${note.color}15`,
              color: note.color 
            }}
          >
            {note.category}
          </span>
          <div className="flex items-center gap-1.5 text-cyan-400/70">
            <span>SLOT {note.slotIndex + 1}/8</span>
            <span>&bull;</span>
            <span className={note.level === 0 ? 'text-cyan-300 font-bold' : 'text-amber-400'}>
              {note.level === 1 ? 'UPPER TRACK' : note.level === -1 ? 'LOWER TRACK' : 'ORBIT RING'}
            </span>
          </div>
        </div>

        <h3 className="text-lg font-bold tracking-wide text-cyan-100 font-mono line-clamp-2">
          {note.title}
        </h3>
      </div>

      {/* Card Body */}
      <div className="my-2 flex-1 overflow-hidden">
        <p className="text-xs text-cyan-200/80 font-sans leading-relaxed line-clamp-5">
          {note.content}
        </p>
      </div>

      {/* Card Tags */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {note.tags.map((tag, i) => (
          <span 
            key={i} 
            className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-400/90 border border-cyan-500/20"
          >
            #{tag}
          </span>
        ))}
      </div>

      {/* Card Footer Actions */}
      <div className="pt-2 border-t border-cyan-500/20 flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-2">
          {isActive ? (
            <span className="flex items-center gap-1 text-[11px] text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>ACTIVE FOCUS</span>
            </span>
          ) : (
            <button
              onClick={handleFocus}
              className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-400/40 text-cyan-300 text-[11px] transition-colors"
            >
              <Eye className="w-3 h-3" />
              <span>SNAP TO</span>
            </button>
          )}

          <button
            onClick={handleEdit}
            className="p-1.5 rounded hover:bg-cyan-900/60 text-cyan-400 hover:text-cyan-200 transition-colors"
            title="Edit Note Details"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Add Connected Note Buttons */}
        <div className="flex items-center gap-1">
          {note.level < 1 && (
            <button
              onClick={(e) => handleAddConnected(e, 1)}
              className="p-1 rounded bg-cyan-950/80 hover:bg-cyan-800 text-cyan-300 border border-cyan-500/30 transition-colors"
              title="Add Connected Note Above (+1 level)"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
          )}
          {note.level > -1 && (
            <button
              onClick={(e) => handleAddConnected(e, -1)}
              className="p-1 rounded bg-cyan-950/80 hover:bg-cyan-800 text-cyan-300 border border-cyan-500/30 transition-colors"
              title="Add Connected Note Below (-1 level)"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
