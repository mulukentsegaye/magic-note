import React, { useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  ChevronDown, 
  Plus, 
  Minus,
  Sparkles,
  Video,
  VideoOff,
} from 'lucide-react';

export const BottomControls: React.FC = () => {
  const { 
    navigateSlot, 
    navigateLevel, 
    toggleViewMode, 
    selectNoteForEditing, 
    camera, 
    setZoom,
    telemetry,
    handTrackingEnabled,
    setHandTrackingEnabled,
  } = useStore();

  // Global Keyboard Navigation Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          navigateSlot('left');
          break;
        case 'ArrowRight':
          e.preventDefault();
          navigateSlot('right');
          break;
        case 'ArrowUp':
          e.preventDefault();
          navigateLevel('up');
          break;
        case 'ArrowDown':
          e.preventDefault();
          navigateLevel('down');
          break;
        case '+':
        case '=':
          e.preventDefault();
          setZoom(camera.targetZoom + 150);
          break;
        case '-':
        case '_':
          e.preventDefault();
          setZoom(camera.targetZoom - 150);
          break;
        case ' ':
          e.preventDefault();
          toggleViewMode();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigateSlot, navigateLevel, setZoom, toggleViewMode, camera.targetZoom]);

  const handleCreateNew = () => {
    selectNoteForEditing({
      id: 'new',
      title: '',
      content: '',
      category: 'General',
      color: '#38bdf8',
      slotIndex: useStore.getState().activeSlotIndex,
      level: useStore.getState().activeLevel,
      tags: ['Note'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  return (
    <footer className="flex items-center justify-between z-30 font-sans text-xs">
      {/* Keyboard Shortcuts Hint */}
      <div className="hidden md:flex items-center gap-2 text-[11px] text-slate-400 px-3 py-1.5 rounded-xl bg-slate-900/40 backdrop-blur-md border border-white/5">
        <span className="font-mono bg-white/10 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">← →</span>
        <span>Longitude</span>
        <span className="text-slate-600">&bull;</span>
        <span className="font-mono bg-white/10 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">↑ ↓</span>
        <span>Latitude</span>
        <span className="text-slate-600">&bull;</span>
        <span className="font-mono bg-white/10 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">Space</span>
        <span>Globe Overview</span>
      </div>

      {/* Floating Center Dock */}
      <div className="mx-auto flex items-center gap-2 p-1.5 rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 shadow-glass">
        {/* Slot Navigation */}
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
          <button
            onClick={() => navigateSlot('left')}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Previous Longitude Sector (Left Arrow)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex flex-col gap-0.5">
            <button
              onClick={() => navigateLevel('up')}
              className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Latitude Track Up (Up Arrow)"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              onClick={() => navigateLevel('down')}
              className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Latitude Track Down (Down Arrow)"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          <button
            onClick={() => navigateSlot('right')}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Next Longitude Sector (Right Arrow)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="w-[1px] h-6 bg-white/10 mx-1" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
          <button
            onClick={() => setZoom(camera.targetZoom - 150)}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom Out (-)"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(camera.targetZoom + 150)}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom In (+)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="w-[1px] h-6 bg-white/10 mx-1" />

        {/* Camera Start / Stop Button */}
        <div className="flex items-center bg-white/5 p-1 rounded-xl">
          {handTrackingEnabled ? (
            <button
              onClick={() => setHandTrackingEnabled(false)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-rose-300 hover:text-white hover:bg-rose-500/25 bg-rose-500/10 border border-rose-500/20 transition-colors text-xs font-medium"
              title="Stop Camera and release hardware"
            >
              <VideoOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stop Camera</span>
            </button>
          ) : (
            <button
              onClick={() => setHandTrackingEnabled(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-emerald-500/20 transition-colors text-xs font-medium"
              title="Start Camera and enable gestures"
            >
              <Video className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Start Camera</span>
            </button>
          )}
        </div>

        {/* Live Gesture Detection Feedback (if hand tracking is active) */}
        {handTrackingEnabled && (
          <>
            <div className="w-[1px] h-6 bg-white/10 mx-1" />
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-[11px] text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400 font-medium">Gesture:</span>
              <span className="font-medium text-sky-300">
                {telemetry.activeGesture !== 'IDLE' ? telemetry.activeGesture.toLowerCase().replace('_', ' ') : 'Ready'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Primary Action: New Note */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleCreateNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-medium text-xs transition-all shadow-lg shadow-sky-500/20 active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Note</span>
        </button>
      </div>
    </footer>
  );
};
