import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { X, Trash2, Check, Tag } from 'lucide-react';
import { TOTAL_SLOTS } from '../../utils/spatialMath';

const COLOR_OPTIONS = [
  { label: 'Sky', value: '#38bdf8' },
  { label: 'Indigo', value: '#818cf8' },
  { label: 'Emerald', value: '#34d399' },
  { label: 'Amber', value: '#fbbf24' },
  { label: 'Rose', value: '#f43f5e' },
  { label: 'Violet', value: '#c084fc' },
];

export const NoteEditorModal: React.FC = () => {
  const { selectedNoteForEditing, selectNoteForEditing, saveNote, deleteNote, activeSlotIndex, activeLevel } = useStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('#38bdf8');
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
      setTitle('');
      setContent('');
      setCategory('General');
      setColor('#38bdf8');
      setSlotIndex(activeSlotIndex);
      setLevel(activeLevel);
      setTagsInput('Note');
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
      title: title.trim() || 'Untitled Note',
      content: content.trim() || '',
      category: category.trim() || 'General',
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

  const isNew = selectedNoteForEditing.id === 'new';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in font-sans">
      <div 
        className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-6 text-slate-100"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <h2 className="text-base font-semibold text-white">
              {isNew ? 'Create New Note' : 'Edit Note'}
            </h2>
          </div>
          <button
            onClick={() => selectNoteForEditing(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Note Title */}
          <div>
            <label className="block text-slate-400 mb-1.5 font-medium">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-sans text-sm"
              placeholder="Enter note title..."
              autoFocus
              required
            />
          </div>

          {/* Category & Slot/Level */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-sans text-xs"
                placeholder="e.g. Architecture"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Orbit Sector</label>
              <select
                value={slotIndex}
                onChange={(e) => setSlotIndex(Number(e.target.value))}
                className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-sans text-xs"
              >
                {Array.from({ length: TOTAL_SLOTS }).map((_, i) => (
                  <option key={i} value={i} className="bg-slate-900">
                    Sector {i + 1} ({i * 45}°)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1.5 font-medium">Track Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-sans text-xs"
              >
                <option value={1} className="bg-slate-900">Upper Track (+1)</option>
                <option value={0} className="bg-slate-900">Center Orbit (0)</option>
                <option value={-1} className="bg-slate-900">Lower Track (-1)</option>
              </select>
            </div>
          </div>

          {/* Note Content */}
          <div>
            <label className="block text-slate-400 mb-1.5 font-medium">Content</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-sans text-xs resize-none leading-relaxed"
              placeholder="Add your thoughts, ideas, specs, or action items..."
            />
          </div>

          {/* Color Matrix */}
          <div>
            <label className="block text-slate-400 mb-2 font-medium">Accent Color</label>
            <div className="flex items-center gap-3">
              {COLOR_OPTIONS.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  style={{ backgroundColor: c.value }}
                  className={`w-6 h-6 rounded-full transition-all flex items-center justify-center ${
                    color === c.value ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                  title={c.label}
                >
                  {color === c.value && <Check className="w-3 h-3 text-slate-950 stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-slate-400 mb-1.5 font-medium flex items-center gap-1.5">
              <Tag className="w-3 h-3" />
              <span>Tags (comma-separated)</span>
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-500 font-sans text-xs"
              placeholder="e.g. Design, Systems, Q4"
            />
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            {!isNew ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete note</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectNoteForEditing(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-medium shadow-md shadow-sky-500/20 transition-all"
              >
                <span>Save Note</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
