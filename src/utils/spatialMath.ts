/**
 * 3D Spatial Math & Kinematics Engine for J.A.R.V.I.S. Holographic Notes
 */

export const TOTAL_SLOTS = 8;
export const SLOT_ANGLE_DEG = 360 / TOTAL_SLOTS; // 45 degrees per slot
export const CYLINDER_RADIUS = 750; // px
export const VERTICAL_LEVEL_OFFSET = 360; // px elevation between stacked levels

export const ZOOM_LEVELS = {
  SNAP_TRACK: 0,      // Focused close-up inspection (0px camera pullback)
  OVERVIEW: -850,    // Constellation overview mode (-850px pullback to view full cylinder)
  MAX_OUT: -1400,    // Deep constellation overview
  MIN_IN: 150,       // Ultra close-up
};

/**
 * Calculates the 3D CSS transform for a note card placed on the cylindrical ring.
 *
 * Each card rotates by theta degrees around Y axis, then pushes out along Z axis by CYLINDER_RADIUS.
 * The card also shifts along Y axis based on its vertical track level.
 */
export function getCardTransform(slotIndex: number, level: number = 0): string {
  const theta = (slotIndex % TOTAL_SLOTS) * SLOT_ANGLE_DEG;
  const yOffset = -level * VERTICAL_LEVEL_OFFSET; // Level 1 is above (negative Y in screen coords), Level -1 is below
  
  return `rotateY(${theta}deg) translateZ(${CYLINDER_RADIUS}px) translateY(${yOffset}px)`;
}

/**
 * Calculates the inverted world stage transform for the camera.
 * 
 * In CSS 3D, camera movement is achieved by applying the inverse transformation to the stage container:
 * 1. translateZ(zoom): moves camera closer or farther
 * 2. rotateX(pitch): tilts camera up/down
 * 3. rotateY(yaw): rotates camera around the cylinder
 */
export function getStageTransform(yaw: number, pitch: number, zoom: number): string {
  return `translateZ(${zoom}px) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
}

/**
 * Linear Interpolation (LERP) for smooth, jitter-free transitions
 */
export function lerp(start: number, end: number, factor: number): number {
  return start + (end - start) * factor;
}

/**
 * Clamps a number between min and max
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Euclidean distance in 2D or 3D space
 */
export function euclideanDistance(
  p1: { x: number; y: number; z?: number }, 
  p2: { x: number; y: number; z?: number }
): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = (p1.z ?? 0) - (p2.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
