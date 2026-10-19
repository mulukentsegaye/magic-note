import React from 'react';
import { TOTAL_SLOTS, SLOT_ANGLE_DEG, CYLINDER_RADIUS, VERTICAL_LEVEL_OFFSET } from '../../utils/spatialMath';

export const SnapTrackLines: React.FC = () => {
  const diameter = CYLINDER_RADIUS * 2; // 1500px

  // Generate vertical snap-track columns for each slot (0 to 7)
  const verticalTracks = Array.from({ length: TOTAL_SLOTS }).map((_, slotIndex) => {
    const theta = slotIndex * SLOT_ANGLE_DEG;
    return (
      <div
        key={`vertical-track-${slotIndex}`}
        style={{
          transform: `rotateY(${theta}deg) translateZ(${CYLINDER_RADIUS}px)`,
          transformStyle: 'preserve-3d',
        }}
        className="absolute top-1/2 left-1/2 -ml-[1px] -mt-[420px] w-[2px] h-[840px] pointer-events-none"
      >
        {/* Glowing laser connector line */}
        <div className="w-full h-full bg-gradient-to-b from-transparent via-cyan-400/35 to-transparent shadow-[0_0_8px_rgba(0,243,255,0.4)]" />
        
        {/* Orbital Slot Node Indicators */}
        {[-1, 0, 1].map((lvl) => (
          <div
            key={lvl}
            style={{
              transform: `translateY(${-lvl * VERTICAL_LEVEL_OFFSET + 420}px)`,
            }}
            className="absolute left-1/2 -ml-2 -mt-2 w-4 h-4 rounded-full border border-cyan-400/60 bg-cyan-950/80 flex items-center justify-center shadow-hologram"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-ping" />
          </div>
        ))}
      </div>
    );
  });

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
      {/* Upper Orbital Ring (Level +1) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) translateY(-${VERTICAL_LEVEL_OFFSET}px) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 orbital-ring opacity-40 border-dashed border-cyan-400/40"
      />

      {/* Primary Center Orbital Ring (Level 0) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 orbital-ring opacity-70 border-cyan-400 shadow-[0_0_30px_rgba(0,243,255,0.3)]"
      />

      {/* Lower Orbital Ring (Level -1) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) translateY(${VERTICAL_LEVEL_OFFSET}px) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 orbital-ring opacity-40 border-dashed border-cyan-400/40"
      />

      {/* Vertical Snap-Track Rails at every slot */}
      {verticalTracks}

      {/* Holographic Concentric Base Projection Floor */}
      <div className="absolute top-1/2 left-1/2 w-[1800px] h-[1800px] -ml-[900px] -mt-[900px] hologram-floor pointer-events-none opacity-40" />
    </div>
  );
};
