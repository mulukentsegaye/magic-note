import React, { useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  ChevronDown, 
  Plus, 
  Maximize2, 
  Minimize2, 
  Hand,
} from 'lucide-react';

export const BottomControls: React.FC = () => {
  const { 
    navigateSlot, 
    navigateLevel, 
    viewMode, 
    toggleViewMode, 
    selectNoteForEditing, 
    camera, 
    setZoom,
    telemetry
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
      title: 'NEW OBJECTIVE',
      content: '',
      category: 'PROJECT',
      color: '#00f3ff',
      slotIndex: useStore.getState().activeSlotIndex,
      level: useStore.getState().activeLevel,
      tags: ['Mark-VII'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  };

  return (
    <footer className="flex flex-col md:flex-row items-center justify-between gap-4 z-30 border-t border-cyan-500/20 pt-3 bg-slate-950/80 px-6 rounded-xl shadow-[0_0_25px_rgba(0,243,255,0.15)] font-mono text-xs">
      {/* Left: Directional Snap-Track Controls */}
      <div className="flex items-center gap-3">
        <div className="flex items-center bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-1 gap-1">
          <button
            onClick={() => navigateSlot('left')}
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 hover:text-white transition-all border border-cyan-500/20 active:scale-95"
            title="Rotate Ring Left (ArrowLeft)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex flex-col gap-1">
            <button
              onClick={() => navigateLevel('up')}
              className="p-1 rounded bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 hover:text-white transition-all border border-cyan-500/20 active:scale-95"
              title="Track Up (ArrowUp)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigateLevel('down')}
              className="p-1 rounded bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 hover:text-white transition-all border border-cyan-500/20 active:scale-95"
              title="Track Down (ArrowDown)"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => navigateSlot('right')}
            className="p-2 rounded-lg bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 hover:text-white transition-all border border-cyan-500/20 active:scale-95"
            title="Rotate Ring Right (ArrowRight)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Zoom & Viewport Toggle */}
        <div className="flex items-center gap-1.5 bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-1">
          <button
            onClick={() => setZoom(camera.targetZoom + 150)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 font-bold border border-cyan-500/20"
            title="Zoom In (+)"
          >
            +
          </button>
          <button
            onClick={() => setZoom(camera.targetZoom - 150)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-900/60 text-cyan-300 font-bold border border-cyan-500/20"
            title="Zoom Out (-)"
          >
            -
          </button>
          <button
            onClick={toggleViewMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 transition-colors"
            title="Toggle Constellation / Focus (Spacebar)"
          >
            {viewMode === 'snap-track' ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span>{viewMode === 'snap-track' ? 'OVERVIEW' : 'SNAP FOCUS'}</span>
          </button>
        </div>
      </div>

      {/* Center: Live Gesture Telemetry Status Badge */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/40">
        <Hand className="w-3.5 h-3.5 text-cyan-400" />
        <span className="text-cyan-400/70">GESTURE:</span>
        <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
          telemetry.activeGesture !== 'IDLE' 
            ? 'bg-cyan-400 text-slate-950 shadow-hologram animate-pulse' 
            : 'text-cyan-400/60'
        }`}>
          {telemetry.activeGesture}
        </span>
        {telemetry.handsDetected > 0 && (
          <span className="text-emerald-400 font-bold ml-1 text-[11px]">
            &bull; {telemetry.handsDetected} HAND{telemetry.handsDetected > 1 ? 'S' : ''} DETECTED
          </span>
        )}
      </div>

      {/* Right: Add Note Button & Hints */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleCreateNew}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold transition-all shadow-hologram active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>NEW SPATIAL NOTE</span>
        </button>
      </div>
    </footer>
  );
};
