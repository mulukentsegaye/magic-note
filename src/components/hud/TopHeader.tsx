import React from 'react';
import { useStore } from '../../store/useStore';
import { Sparkles, Layers, Video, Compass } from 'lucide-react';
import { TOTAL_SLOTS } from '../../utils/spatialMath';

export const TopHeader: React.FC = () => {
  const { 
    viewMode, 
    toggleViewMode, 
    activeSlotIndex, 
    activeLevel, 
    notes, 
    handTrackingEnabled, 
    setHandTrackingEnabled 
  } = useStore();

  const activeNote = notes.find((n) => n.slotIndex === activeSlotIndex && n.level === activeLevel);

  return (
    <header className="flex items-center justify-between z-30 bg-slate-900/60 backdrop-blur-xl border border-white/10 px-5 py-3 rounded-2xl shadow-card-subtle font-sans transition-all duration-300">
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3.5">
        <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-lg shadow-sky-500/20 text-white">
          <Sparkles className="w-4 h-4 stroke-[2.2]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold tracking-tight text-white">
              Magic Notes
            </h1>
            <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-medium tracking-wide bg-white/5 text-slate-300 rounded-full border border-white/10">
              Spatial Globe 360°
            </span>
          </div>
          <p className="text-[11px] text-slate-400 tracking-normal flex items-center gap-2">
            <span>Sector {activeSlotIndex + 1} of {TOTAL_SLOTS} ({activeSlotIndex * 45}°E)</span>
            <span className="text-slate-600">&bull;</span>
            <span>{activeLevel === 1 ? 'Northern Orbit • 25°N' : activeLevel === -1 ? 'Southern Orbit • 25°S' : 'Equator Orbit • 00°'}</span>
          </p>
        </div>
      </div>

      {/* Middle: Active Focus Card Title */}
      <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-300 max-w-sm">
        <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="text-slate-400 text-[11px]">Focus:</span>
        <span className="font-medium text-slate-200 truncate">
          {activeNote ? activeNote.title : 'Globe Surface'}
        </span>
      </div>

      {/* Right: View Mode & Spatial Gestures Toggle */}
      <div className="flex items-center gap-3 text-xs">
        {/* Segmented View Mode Toggle */}
        <div className="flex items-center bg-slate-950/60 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => viewMode !== 'snap-track' && toggleViewMode()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'snap-track'
                ? 'bg-white/10 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Focus</span>
          </button>
          <button
            onClick={() => viewMode !== 'constellation' && toggleViewMode()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'constellation'
                ? 'bg-white/10 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Overview</span>
          </button>
        </div>

        {/* Spatial Gestures / Vision Button */}
        <button
          onClick={() => setHandTrackingEnabled(!handTrackingEnabled)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
            handTrackingEnabled
              ? 'bg-sky-500/10 border-sky-500/40 text-sky-300'
              : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10'
          }`}
          title="Toggle Webcam Hand Gesture Control"
        >
          <Video className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Gestures</span>
          <span 
            className={`w-1.5 h-1.5 rounded-full ${
              handTrackingEnabled ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-slate-500'
            }`} 
          />
        </button>
      </div>
    </header>
  );
};
