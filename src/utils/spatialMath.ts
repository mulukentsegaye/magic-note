/**
 * 3D Spatial Math & Kinematics Engine for Magic Notes 3D Globe
 */

export const TOTAL_SLOTS = 8;
export const SLOT_ANGLE_DEG = 360 / TOTAL_SLOTS; // 45 degrees per slot (longitude sector)
export const GLOBE_RADIUS = 1200; // px (wide surface globe radius)
export const CYLINDER_RADIUS = GLOBE_RADIUS; // backwards compatibility alias
export const LATITUDE_STEP_DEG = 25; // degrees per level: -1 (25°S), 0 (Equator), 1 (25°N)
export const VERTICAL_LEVEL_OFFSET = Math.round(GLOBE_RADIUS * Math.sin((LATITUDE_STEP_DEG * Math.PI) / 180)); // ~507px elevation

export const ZOOM_LEVELS = {
  SNAP_TRACK: -700,    // Focused close-up inspection on wide globe surface
  OVERVIEW: -1600,     // Grand wide globe overview
  MAX_OUT: -2400,      // Deep space overview
  MIN_IN: -520,        // Close-up inspection
};

/**
 * Calculates the 3D CSS transform for a note card placed on the spherical globe surface.
 *
 * Each card rotates by longitude (theta) around Y axis, tilts by -latitude around X axis,
 * then pushes out along the spherical normal by GLOBE_RADIUS.
 */
export function getCardTransform(slotIndex: number, level: number = 0): string {
  const longitude = (slotIndex % TOTAL_SLOTS) * SLOT_ANGLE_DEG;
  const latitude = level * LATITUDE_STEP_DEG;
  
  return `rotateY(${longitude}deg) rotateX(${-latitude}deg) translateZ(${GLOBE_RADIUS}px)`;
}

/**
 * Calculates the inverted world stage transform for the camera.
 * 
 * In CSS 3D, camera movement is achieved by applying the inverse transformation to the stage container:
 * 1. translateZ(zoom): moves camera closer or farther
 * 2. rotateX(pitch): tilts camera up/down along globe latitudes
 * 3. rotateY(yaw): rotates camera around the globe polar axis along longitudes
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
