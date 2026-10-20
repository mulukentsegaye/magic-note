import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { HolographicCard } from './HolographicCard';
import { SnapTrackLines } from './SnapTrackLines';
import { getStageTransform, lerp } from '../../utils/spatialMath';

export const HolographicStage: React.FC = () => {
  const { notes, activeSlotIndex, activeLevel, camera, orbitCameraDelta, setZoom } = useStore();
  const [currentYaw, setCurrentYaw] = useState(camera.targetYaw);
  const [currentPitch, setCurrentPitch] = useState(camera.targetPitch);
  const [currentZoom, setCurrentZoom] = useState(camera.targetZoom);

  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef<number | null>(null);

  // Smooth LERP camera animation loop (runs at 60 FPS)
  useEffect(() => {
    const loop = () => {
      const state = useStore.getState();
      const targetY = state.camera.targetYaw;
      const targetP = state.camera.targetPitch;
      const targetZ = state.camera.targetZoom;

      // Natural, calm, and smooth LERP transitions
      setCurrentYaw((prev) => {
        const next = lerp(prev, targetY, 0.068);
        return Math.abs(next - targetY) < 0.005 ? targetY : next;
      });

      setCurrentPitch((prev) => {
        const next = lerp(prev, targetP, 0.068);
        return Math.abs(next - targetP) < 0.005 ? targetP : next;
      });

      setCurrentZoom((prev) => {
        const next = lerp(prev, targetZ, 0.068);
        return Math.abs(next - targetZ) < 0.05 ? targetZ : next;
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Mouse drag orbiting
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag on left click and not on card interactive buttons
    if (e.button !== 0) return;
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastMousePosRef.current.x;
    const dy = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    // Rotate camera based on drag
    orbitCameraDelta(dx * 0.35, -dy * 0.25);
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    const zoomDelta = e.deltaY > 0 ? -120 : 120;
    setZoom(camera.targetZoom + zoomDelta);
  };

  const stageTransform = getStageTransform(currentYaw, currentPitch, currentZoom);

  return (
    <div
      className="relative w-full h-full viewport-3d overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* 3D Transform World Container */}
      <div
        className="relative w-0 h-0 stage-3d-instant"
        style={{
          transform: stageTransform,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Glowing Snap-Track 3D Lines and Rings */}
        <SnapTrackLines />

        {/* Note Cards in 3D Constellation */}
        {notes.map((note) => {
          const isActive = note.slotIndex === activeSlotIndex && note.level === activeLevel;
          return <HolographicCard key={note.id} note={note} isActive={isActive} />;
        })}
      </div>
    </div>
  );
};
