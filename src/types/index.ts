export interface HolographicNote {
  id: string;
  title: string;
  content: string;
  category: string;
  color: string;
  slotIndex: number; // 0 to TOTAL_SLOTS - 1 (horizontal ring position)
  level: number;     // -1 (lower track), 0 (main ring), 1 (upper track)
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export type ViewMode = 'snap-track' | 'constellation';

export interface CameraState {
  yaw: number;       // Horizontal rotation in degrees (360 continuous)
  pitch: number;     // Vertical tilt/elevation in degrees
  zoom: number;      // Distance: e.g. 800px (snap-track close-up) to 1900px (constellation overview)
  targetYaw: number;
  targetPitch: number;
  targetZoom: number;
  isDragging: boolean;
}

export type GestureType = 
  | 'IDLE' 
  | 'SWIPE_LEFT' 
  | 'SWIPE_RIGHT' 
  | 'SWIPE_UP' 
  | 'SWIPE_DOWN' 
  | 'PINCH_ZOOM_IN' 
  | 'PINCH_ZOOM_OUT' 
  | 'ORBIT_GRAB';

export interface GestureTelemetry {
  activeGesture: GestureType;
  confidence: number;
  velocity: { x: number; y: number };
  handsDetected: number;
  pinchDistance: number;
  fps: number;
  lastGestureTime: number;
  handPosture?: 'OPEN_PALM' | 'PINCH' | 'TWO_FINGERS' | 'POINTING' | 'FIST' | 'NONE';
  lastGestureAction?: string;
  motionVector?: { dx: number; dy: number; speed: number; direction: string };
}

export interface Landmark2D {
  x: number;
  y: number;
  z?: number;
}
