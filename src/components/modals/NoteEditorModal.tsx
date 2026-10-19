import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { X, Trash2, Save, Tag, Palette } from 'lucide-react';
import { TOTAL_SLOTS } from '../../utils/spatialMath';

const COLOR_OPTIONS = [
  { label: 'Cyan Core', value: '#00f3ff' },
  { label: 'Repulsor Blue', value: '#3b82f6' },
  { label: 'Vibranium Purple', value: '#a855f7' },
  { label: 'Titanium Gold', value: '#eab308' },
  { label: 'Optics Emerald', value: '#10b981' },
  { label: 'Nanotech Crimson', value: '#f43f5e' },
];

export const NoteEditorModal: React.FC = () => {
  const { selectedNoteForEditing, selectNoteForEditing, saveNote, deleteNote, activeSlotIndex, activeLevel } = useStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('#00f3ff');
  const [slotIndex, setSlotIndex] = useState(0);
  const [level, setLevel] = useState(0);
  const [tagsInput, setTagsInput] = useState('');

  useEffect(() => {
    if (selectedNoteForEditing) {
      setTitle(selectedNoteForEditing.title);
      setContent(selectedNoteForEditing.content);
      setCategory(selectedNoteForEditing.category);
      setColor(selectedNoteForEditing.color);
      setSlotIndex(selectedNoteForEditing.slotIndex);
      setLevel(selectedNoteForEditing.level);
      setTagsInput(selectedNoteForEditing.tags.join(', '));
    } else {
      setTitle('NEW SPATIAL NOTE');
      setContent('');
      setCategory('MISSION OBJECTIVE');
      setColor('#00f3ff');
      setSlotIndex(activeSlotIndex);
      setLevel(activeLevel);
      setTagsInput('Mark-VII, Telemetry');
    }
  }, [selectedNoteForEditing, activeSlotIndex, activeLevel]);

  if (!selectedNoteForEditing) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    saveNote({
      id: selectedNoteForEditing.id === 'new' ? undefined : selectedNoteForEditing.id,
      title: title.trim() || 'UNTITLED NOTE',
      content: content.trim() || 'No description provided.',
      category: category.trim() || 'GENERAL',
      color,
      slotIndex,
      level,
      tags: tags.length > 0 ? tags : ['General'],
    });
  };

  const handleDelete = () => {
    if (selectedNoteForEditing.id !== 'new') {
      deleteNote(selectedNoteForEditing.id);
    } else {
      selectNoteForEditing(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in font-mono">
      <div 
        className="relative w-full max-w-lg bg-slate-950/95 border-2 rounded-2xl shadow-hologram-active p-6 text-cyan-200"
        style={{ borderColor: color }}
      >
        {/* Reticle Accents */}
        <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2" style={{ borderColor: color }} />
        <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2" style={{ borderColor: color }} />
        <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2" style={{ borderColor: color }} />
        <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2" style={{ borderColor: color }} />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyan-500/20 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full animate-ping" style={{ backgroundColor: color }} />
            <h2 className="text-lg font-bold tracking-wider text-cyan-100 uppercase">
              {selectedNoteForEditing.id === 'new' ? 'CREATE SPATIAL NOTE' : 'EDIT HOLOGRAPHIC NOTE'}
            </h2>
          </div>
          <button
            onClick={() => selectNoteForEditing(null)}
            className="p-1 rounded-lg hover:bg-cyan-900/40 text-cyan-400 hover:text-cyan-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Note Title */}
          <div>
            <label className="block text-cyan-400/80 mb-1 font-semibold">NOTE TITLE</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-mono"
              placeholder="e.g. MARK VII REPULSOR HARNESS"
              required
            />
          </div>

          {/* Category & Slot/Level */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-cyan-400/80 mb-1 font-semibold">CATEGORY</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-mono"
                placeholder="e.g. AVIONICS"
              />
            </div>

            <div>
              <label className="block text-cyan-400/80 mb-1 font-semibold">ORBIT SLOT</label>
              <select
                value={slotIndex}
                onChange={(e) => setSlotIndex(Number(e.target.value))}
                className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-mono"
              >
                {Array.from({ length: TOTAL_SLOTS }).map((_, i) => (
                  <option key={i} value={i} className="bg-slate-950">
                    Slot {i + 1} ({i * 45}°)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-cyan-400/80 mb-1 font-semibold">TRACK LEVEL</label>
              <select
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-mono"
              >
                <option value={1} className="bg-slate-950">Upper (+1 Level)</option>
                <option value={0} className="bg-slate-950">Main Orbit (0)</option>
                <option value={-1} className="bg-slate-950">Lower (-1 Level)</option>
              </select>
            </div>
          </div>

          {/* Note Content */}
          <div>
            <label className="block text-cyan-400/80 mb-1 font-semibold">CONTENT SPECIFICATION</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-sans text-xs resize-none"
              placeholder="Enter technical details, mission notes, or system parameters..."
              required
            />
          </div>

          {/* Color Matrix */}
          <div>
            <label className="block text-cyan-400/80 mb-1 font-semibold flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>HOLOGRAPHIC COLOR CODE</span>
            </label>
            <div className="flex items-center gap-3">
              {COLOR_OPTIONS.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  style={{ backgroundColor: c.value }}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    color === c.value ? 'scale-125 border-white shadow-hologram' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-cyan-400/80 mb-1 font-semibold flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>TAGS (COMMA-SEPARATED)</span>
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-2 text-cyan-100 focus:outline-none focus:border-cyan-400 font-mono"
              placeholder="Core, Reactor, Mark-VII"
            />
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-cyan-500/20">
            {selectedNoteForEditing.id !== 'new' ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1 px-3 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-500/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>PURGE NOTE</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => selectNoteForEditing(null)}
                className="px-4 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-cyan-300 transition-colors"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 transition-colors shadow-hologram"
              >
                <Save className="w-4 h-4" />
                <span>SAVE TO MATRIX</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
