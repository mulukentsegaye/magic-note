import React from 'react';
import { TOTAL_SLOTS, SLOT_ANGLE_DEG, CYLINDER_RADIUS, VERTICAL_LEVEL_OFFSET } from '../../utils/spatialMath';

export const SnapTrackLines: React.FC = () => {
  const diameter = CYLINDER_RADIUS * 2; // 1500px

  // Generate subtle vertical guides for each slot (0 to 7)
  const verticalTracks = Array.from({ length: TOTAL_SLOTS }).map((_, slotIndex) => {
    const theta = slotIndex * SLOT_ANGLE_DEG;
    return (
      <div
        key={`vertical-track-${slotIndex}`}
        style={{
          transform: `rotateY(${theta}deg) translateZ(${CYLINDER_RADIUS}px)`,
          transformStyle: 'preserve-3d',
        }}
        className="absolute top-1/2 left-1/2 -ml-[1px] -mt-[420px] w-[1px] h-[840px] pointer-events-none"
      >
        {/* Subtle guide line */}
        <div className="w-full h-full bg-gradient-to-b from-transparent via-white/10 to-transparent" />
        
        {/* Orbital slot anchor nodes */}
        {[-1, 0, 1].map((lvl) => (
          <div
            key={lvl}
            style={{
              transform: `translateY(${-lvl * VERTICAL_LEVEL_OFFSET + 420}px)`,
            }}
            className="absolute left-1/2 -ml-1 -mt-1 w-2 h-2 rounded-full border border-white/20 bg-slate-900 flex items-center justify-center"
          >
            <div className="w-0.5 h-0.5 rounded-full bg-sky-400" />
          </div>
        ))}
      </div>
    );
  });

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
      {/* Upper Orbit Guide (Level +1) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) translateY(-${VERTICAL_LEVEL_OFFSET}px) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 spatial-ring opacity-40"
      />

      {/* Primary Center Orbit Guide (Level 0) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 spatial-ring opacity-80"
      />

      {/* Lower Orbit Guide (Level -1) */}
      <div
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          transform: `translate(-50%, -50%) translateY(${VERTICAL_LEVEL_OFFSET}px) rotateX(90deg)`,
        }}
        className="absolute top-1/2 left-1/2 spatial-ring opacity-40"
      />

      {/* Vertical Track Guides */}
      {verticalTracks}

      {/* Subtle Base Spatial Depth */}
      <div className="absolute top-1/2 left-1/2 w-[1800px] h-[1800px] -ml-[900px] -mt-[900px] spatial-floor-glow pointer-events-none opacity-30" />
    </div>
  );
};
