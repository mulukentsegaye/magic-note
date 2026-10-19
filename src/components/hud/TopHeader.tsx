import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { Orbit, Layers, Compass, Video } from 'lucide-react';
import { TOTAL_SLOTS } from '../../utils/spatialMath';

export const TopHeader: React.FC = () => {
  const { viewMode, activeSlotIndex, activeLevel, notes, camera, handTrackingEnabled, setHandTrackingEnabled } = useStore();
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toTimeString().split(' ')[0] + '.' + Math.floor(now.getMilliseconds() / 100));
    };
    updateTime();
    const interval = setInterval(updateTime, 100);
    return () => clearInterval(interval);
  }, []);

  const activeNote = notes.find((n) => n.slotIndex === activeSlotIndex && n.level === activeLevel);
  const normalizedYaw = Math.round(((camera.targetYaw % 360) + 360) % 360);

  return (
    <header className="flex items-center justify-between z-30 border-b border-cyan-500/20 pb-3 bg-slate-950/80 px-6 rounded-xl shadow-[0_0_25px_rgba(0,243,255,0.15)] font-mono">
      {/* Left: Brand & Telemetry */}
      <div className="flex items-center gap-4">
        <div className="relative flex items-center justify-center w-11 h-11 rounded-xl border border-cyan-400 bg-cyan-950/40 shadow-hologram">
          <Orbit className="w-6 h-6 text-cyan-400 animate-spin" style={{ animationDuration: '14s' }} />
          <div className="absolute inset-0 rounded-xl border border-cyan-300 animate-ping opacity-20" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-widest text-cyan-300 uppercase">
              J.A.R.V.I.S.
            </h1>
            <span className="text-xs text-cyan-400/80 font-bold tracking-wider">
              MARK-VII &bull; 360° SPATIAL
            </span>
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider bg-cyan-500/20 text-cyan-300 rounded border border-cyan-400/40">
              {timeStr || 'ONLINE'}
            </span>
          </div>
          <p className="text-[11px] text-cyan-400/70 tracking-tight flex items-center gap-2">
            <span>AZIMUTH: <strong className="text-cyan-200">{normalizedYaw}°</strong></span>
            <span>&bull;</span>
            <span>SLOT: <strong className="text-cyan-200">{activeSlotIndex + 1}/{TOTAL_SLOTS}</strong></span>
            <span>&bull;</span>
            <span>TRACK: <strong className="text-cyan-200">{activeLevel === 1 ? 'UPPER' : activeLevel === -1 ? 'LOWER' : 'ORBIT'}</strong></span>
          </p>
        </div>
      </div>

      {/* Middle: Active Focus Telemetry */}
      <div className="hidden md:flex items-center gap-3 px-4 py-1.5 rounded-lg border border-cyan-500/25 bg-cyan-950/30 text-xs">
        <Compass className="w-4 h-4 text-cyan-400 animate-pulse" />
        <span className="text-cyan-400/70">FOCUSED NODE:</span>
        <span className="font-bold text-cyan-100 max-w-xs truncate">
          {activeNote ? activeNote.title : 'EMPTY ORBIT SECTOR'}
        </span>
      </div>

      {/* Right: Controls & Vision Toggle */}
      <div className="flex items-center gap-4 text-xs">
        {/* View Mode Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/40">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-cyan-400/70">MODE:</span>
          <span className="font-bold text-cyan-200 uppercase">
            {viewMode === 'snap-track' ? 'SNAP-TRACK (FOCUS)' : 'CONSTELLATION (360°)'}
          </span>
        </div>

        {/* Hand Tracking Switch Button */}
        <button
          onClick={() => setHandTrackingEnabled(!handTrackingEnabled)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-300 font-bold ${
            handTrackingEnabled
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-hologram'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-cyan-300 hover:border-cyan-500/40'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          <span>VISION HUD: {handTrackingEnabled ? 'ONLINE' : 'OFFLINE'}</span>
        </button>
      </div>
    </header>
  );
};
