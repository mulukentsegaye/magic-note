import React from 'react';
import { TOTAL_SLOTS, SLOT_ANGLE_DEG, GLOBE_RADIUS, LATITUDE_STEP_DEG } from '../../utils/spatialMath';
import { useStore } from '../../store/useStore';

/**
 * Wide Surface 3D Holographic Globe Grid
 *
 * Renders an expansive spherical lattice consisting of:
 * - Equator Great Circle (0° Latitude) with sector bearings
 * - Active Northern & Southern Orbital Tracks (±25° Latitude)
 * - Sub-polar & Polar Latitude Parallels (±50°, ±70°)
 * - Longitudinal Meridian Great Circles converging at the Poles
 * - North & South Polar Hubs with central luminous polar axis
 * - Volumetric spherical core atmosphere and ambient horizon halo
 * - Orbital surface beacons indicating active sector anchors
 */
export const SnapTrackLines: React.FC = () => {
  const { activeSlotIndex, activeLevel } = useStore();

  const R = GLOBE_RADIUS; // 1200px
  const D = R * 2;        // 2400px

  // Spherical parallels of latitude
  const parallels = [
    { deg: 0, isEquator: true, isTrack: true, name: 'Equator' },
    { deg: LATITUDE_STEP_DEG, isTrack: true, name: '25°N Track' },
    { deg: -LATITUDE_STEP_DEG, isTrack: true, name: '25°S Track' },
    { deg: 50, isSecondary: true, name: '50°N Parallel' },
    { deg: -50, isSecondary: true, name: '50°S Parallel' },
    { deg: 70, isFaint: true, name: '70°N Polar Circle' },
    { deg: -70, isFaint: true, name: '70°S Polar Circle' },
  ].map((p) => {
    const rad = (p.deg * Math.PI) / 180;
    const r = Math.round(R * Math.cos(rad));
    const d = r * 2;
    const y = Math.round(-R * Math.sin(rad));
    return { ...p, r, d, y };
  });

  // Longitudinal meridians (great circles through the North & South poles)
  // 4 primary great circles cover all 8 sectors (0/180, 45/225, 90/270, 135/315)
  const primaryMeridianAngles = [0, 45, 90, 135];
  // 4 intermediate secondary meridians for rich high-tech globe density
  const secondaryMeridianAngles = [22.5, 67.5, 112.5, 157.5];

  // Sector longitude labels along the Equator
  const sectorBearings = [
    '000° PRIME',
    '045° E',
    '090° E',
    '135° E',
    '180° ANTI',
    '135° W',
    '090° W',
    '045° W',
  ];

  return (
    <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
      {/* ========================================================
          1. GLOBE VOLUMETRIC CORE & ATMOSPHERIC HORIZON
         ======================================================== */}
      {/* Equator Core Glow Disk */}
      <div
        style={{
          width: `${D * 0.96}px`,
          height: `${D * 0.96}px`,
          transform: 'translate(-50%, -50%) rotateX(90deg)',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.05) 0%, rgba(99, 102, 241, 0.02) 50%, transparent 72%)',
        }}
        className="absolute top-1/2 left-1/2 rounded-full pointer-events-none"
      />

      {/* Meridian Core Glow Disk */}
      <div
        style={{
          width: `${D * 0.96}px`,
          height: `${D * 0.96}px`,
          transform: 'translate(-50%, -50%)',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.035) 0%, transparent 68%)',
        }}
        className="absolute top-1/2 left-1/2 rounded-full pointer-events-none"
      />

      {/* Wide Globe Outer Horizon Glow Rim */}
      <div
        style={{
          width: `${D + 16}px`,
          height: `${D + 16}px`,
          transform: 'translate(-50%, -50%)',
          boxShadow: '0 0 60px rgba(56, 189, 248, 0.05)',
        }}
        className="absolute top-1/2 left-1/2 rounded-full border border-sky-400/10 pointer-events-none"
      />

      {/* ========================================================
          2. CENTRAL POLAR AXIS & POLE HUBS
         ======================================================== */}
      {/* Central Luminous Polar Spine */}
      <div
        style={{
          transform: 'translate(-50%, -50%)',
          height: `${D}px`,
          width: '2px',
          background: 'linear-gradient(to bottom, transparent, rgba(56, 189, 248, 0.3) 15%, rgba(56, 189, 248, 0.5) 50%, rgba(56, 189, 248, 0.3) 85%, transparent)',
          boxShadow: '0 0 12px rgba(56, 189, 248, 0.3)',
        }}
        className="absolute top-1/2 left-1/2 pointer-events-none"
      />

      {/* North Pole Hub (90°N) */}
      <div
        style={{
          transform: `translate(-50%, -50%) translateY(${-R}px) rotateX(90deg)`,
          transformStyle: 'preserve-3d',
        }}
        className="absolute top-1/2 left-1/2 w-20 h-20 rounded-full border border-white/10 flex items-center justify-center"
      >
        <div className="w-8 h-8 rounded-full border border-dashed border-white/20" />
        <div className="absolute w-1.5 h-1.5 rounded-full bg-sky-400/80" />
      </div>

      {/* South Pole Hub (90°S) */}
      <div
        style={{
          transform: `translate(-50%, -50%) translateY(${R}px) rotateX(90deg)`,
          transformStyle: 'preserve-3d',
        }}
        className="absolute top-1/2 left-1/2 w-20 h-20 rounded-full border border-white/10 flex items-center justify-center"
      >
        <div className="w-8 h-8 rounded-full border border-dashed border-white/20" />
        <div className="absolute w-1.5 h-1.5 rounded-full bg-sky-400/60" />
      </div>

      {/* ========================================================
          3. MERIDIAN GREAT CIRCLES (LONGITUDES)
         ======================================================== */}
      {/* Primary Meridians (Sectors 0 to 7) */}
      {primaryMeridianAngles.map((angle) => (
        <div
          key={`meridian-primary-${angle}`}
          style={{
            width: `${D}px`,
            height: `${D}px`,
            transform: `translate(-50%, -50%) rotateY(${angle}deg)`,
            transformStyle: 'preserve-3d',
          }}
          className="absolute top-1/2 left-1/2 rounded-full border border-sky-400/20 shadow-[0_0_25px_rgba(56,189,248,0.03)]"
        />
      ))}

      {/* Secondary Meridians (intermediate 22.5° steps) */}
      {secondaryMeridianAngles.map((angle) => (
        <div
          key={`meridian-secondary-${angle}`}
          style={{
            width: `${D}px`,
            height: `${D}px`,
            transform: `translate(-50%, -50%) rotateY(${angle}deg)`,
            transformStyle: 'preserve-3d',
          }}
          className="absolute top-1/2 left-1/2 rounded-full border border-dotted border-white/10"
        />
      ))}

      {/* ========================================================
          4. PARALLELS OF LATITUDE (SPHERICAL HORIZONTAL RINGS)
         ======================================================== */}
      {parallels.map((p) => {
        let borderClasses = 'border border-white/10';
        let shadowClasses = '';

        if (p.isEquator) {
          borderClasses = 'border-[1.5px] border-sky-400/50';
          shadowClasses = 'shadow-[0_0_35px_rgba(56,189,248,0.22),inset_0_0_35px_rgba(56,189,248,0.1)]';
        } else if (p.isTrack) {
          borderClasses = 'border border-dashed border-sky-400/35';
          shadowClasses = 'shadow-[0_0_20px_rgba(56,189,248,0.08)]';
        } else if (p.isSecondary) {
          borderClasses = 'border border-dotted border-white/15';
        } else if (p.isFaint) {
          borderClasses = 'border border-white/5';
        }

        return (
          <div
            key={`parallel-${p.deg}`}
            style={{
              width: `${p.d}px`,
              height: `${p.d}px`,
              transform: `translate(-50%, -50%) translateY(${p.y}px) rotateX(90deg)`,
              transformStyle: 'preserve-3d',
            }}
            className={`absolute top-1/2 left-1/2 rounded-full ${borderClasses} ${shadowClasses}`}
          />
        );
      })}

      {/* ========================================================
          5. EQUATORIAL LONGITUDE BEARINGS & DEGREE TICKS
         ======================================================== */}
      {Array.from({ length: TOTAL_SLOTS }).map((_, slotIndex) => {
        const theta = slotIndex * SLOT_ANGLE_DEG;
        const bearing = sectorBearings[slotIndex] || `${theta}°`;

        return (
          <div
            key={`equator-bearing-${slotIndex}`}
            style={{
              transform: `rotateY(${theta}deg) translateZ(${R}px)`,
              transformStyle: 'preserve-3d',
            }}
            className="absolute top-1/2 left-1/2 -ml-16 -mt-3.5 w-32 h-7 flex flex-col items-center justify-center pointer-events-none select-none"
          >
            {/* Equator tick pip */}
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)] mb-1" />
            <span className="text-[9px] font-mono tracking-wider font-semibold text-sky-300/80 bg-slate-950/80 px-2 py-0.5 rounded border border-sky-400/20 backdrop-blur-sm">
              {bearing}
            </span>
          </div>
        );
      })}

      {/* ========================================================
          6. ORBITAL SURFACE ANCHORS AT EACH SLOT & LEVEL
         ======================================================== */}
      {Array.from({ length: TOTAL_SLOTS }).map((_, slotIndex) => {
        const theta = slotIndex * SLOT_ANGLE_DEG;

        return [-1, 0, 1].map((lvl) => {
          const isActive = slotIndex === activeSlotIndex && lvl === activeLevel;
          const lat = lvl * LATITUDE_STEP_DEG;

          return (
            <div
              key={`anchor-${slotIndex}-${lvl}`}
              style={{
                transform: `rotateY(${theta}deg) rotateX(${-lat}deg) translateZ(${R}px)`,
                transformStyle: 'preserve-3d',
              }}
              className="absolute top-1/2 left-1/2 -ml-3 -mt-3 w-6 h-6 flex items-center justify-center pointer-events-none"
            >
              {/* Outer target ring */}
              <div
                className={`w-5 h-5 rounded-full border transition-all duration-300 flex items-center justify-center ${
                  isActive
                    ? 'border-sky-400 bg-sky-500/20 shadow-[0_0_15px_rgba(56,189,248,0.7)] scale-125'
                    : 'border-white/15 bg-slate-900/60'
                }`}
              >
                {/* Center pip */}
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]' : 'bg-white/40'
                  }`}
                />
              </div>
            </div>
          );
        });
      })}
    </div>
  );
};