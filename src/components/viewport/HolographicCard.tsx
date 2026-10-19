import React from 'react';
import { HolographicNote } from '../../types';
import { useStore } from '../../store/useStore';
import { getCardTransform } from '../../utils/spatialMath';
import { Edit2, ArrowUp, ArrowDown, CornerDownRight } from 'lucide-react';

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
      title: `${note.title} (Sub-note)`,
      content: '',
      category: note.category,
      color: note.color,
      slotIndex: note.slotIndex,
      level: newLevel,
      tags: [...note.tags],
    });
    setActiveSlotAndLevel(note.slotIndex, newLevel);
  };

  return (
    <div
      style={{
        transform,
        transformStyle: 'preserve-3d',
      }}
      onClick={handleFocus}
      className={`absolute top-1/2 left-1/2 -mt-48 -ml-44 w-88 h-96 p-6 rounded-2xl flex flex-col justify-between cursor-pointer card-3d select-none transition-all duration-300 font-sans ${
        isActive
          ? 'bg-slate-900/90 backdrop-blur-xl border border-sky-400/60 shadow-card-active scale-105 z-30'
          : 'bg-slate-900/60 backdrop-blur-md border border-white/10 hover:border-white/20 opacity-80 hover:opacity-100 shadow-card-subtle hover:scale-[1.02] z-10'
      }`}
    >
      {/* Card Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: note.color }} 
            />
            <span className="text-[11px] font-medium tracking-wide uppercase text-slate-400">
              {note.category}
            </span>
          </div>

          <span className="text-[11px] text-slate-500 font-medium">
            Sector {note.slotIndex + 1}
            {note.level !== 0 && ` • ${note.level === 1 ? 'Upper' : 'Lower'}`}
          </span>
        </div>

        <h3 className="text-base font-semibold tracking-tight text-white line-clamp-2">
          {note.title}
        </h3>
      </div>

      {/* Card Body */}
      <div className="my-3 flex-1 overflow-hidden">
        <p className="text-xs text-slate-300 leading-relaxed line-clamp-5">
          {note.content || <span className="text-slate-500 italic">No notes content added yet...</span>}
        </p>
      </div>

      {/* Card Tags */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {note.tags.map((tag, i) => (
          <span 
            key={i} 
            className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/5"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Card Footer Actions */}
      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {isActive ? (
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
              <span>Active</span>
            </span>
          ) : (
            <button
              onClick={handleFocus}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-medium transition-colors"
            >
              <CornerDownRight className="w-3 h-3 text-slate-400" />
              <span>Focus</span>
            </button>
          )}

          <button
            onClick={handleEdit}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Edit Note"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Level Branching (Sub-notes above or below) */}
        <div className="flex items-center gap-1">
          {note.level < 1 && (
            <button
              onClick={(e) => handleAddConnected(e, 1)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors border border-white/5"
              title="Add Level Above"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
          )}
          {note.level > -1 && (
            <button
              onClick={(e) => handleAddConnected(e, -1)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors border border-white/5"
              title="Add Level Below"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
