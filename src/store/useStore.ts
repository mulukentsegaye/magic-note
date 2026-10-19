import { create } from 'zustand';
import { HolographicNote, ViewMode, CameraState, GestureTelemetry } from '../types';
import { TOTAL_SLOTS, SLOT_ANGLE_DEG, ZOOM_LEVELS, LATITUDE_STEP_DEG } from '../utils/spatialMath';

const STORAGE_KEY = 'magic_notes_v2';

const INITIAL_NOTES: HolographicNote[] = [
  {
    id: 'note-core-architecture',
    title: 'Distributed Systems Architecture',
    content: 'Event-driven microservices architecture utilizing Kafka for cross-region data replication. Sub-10ms p99 latency across primary compute clusters with automated failover mechanisms.',
    category: 'ARCHITECTURE',
    color: '#38bdf8',
    slotIndex: 0,
    level: 0,
    tags: ['Distributed', 'Infrastructure', 'Kafka'],
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now() - 3600000 * 12,
  },
  {
    id: 'note-edge-caching',
    title: 'Edge Cache & Geo-Routing',
    content: 'Global CDN caching layer with dynamic invalidation pipelines. Content delivered within 5ms of end users via multi-cloud edge worker networks.',
    category: 'INFRASTRUCTURE',
    color: '#818cf8',
    slotIndex: 0,
    level: 1,
    tags: ['Edge', 'CDN', 'Routing'],
    createdAt: Date.now() - 3600000 * 20,
    updatedAt: Date.now() - 3600000 * 8,
  },
  {
    id: 'note-database-partitioning',
    title: 'Database Partitioning & Sharding',
    content: 'Horizontal table sharding strategy based on tenant hash tokens. Automatic partition rebalancing during peak concurrent write spikes.',
    category: 'DATABASE',
    color: '#60a5fa',
    slotIndex: 0,
    level: -1,
    tags: ['Sharding', 'Storage', 'Postgres'],
    createdAt: Date.now() - 3600000 * 18,
    updatedAt: Date.now() - 3600000 * 6,
  },
  {
    id: 'note-spatial-engine',
    title: 'Spatial Rendering Engine',
    content: 'Hardware-accelerated CSS 3D viewport utilizing matrix3d compositions and GPU compositing. Direct sub-pixel interpolation maintaining consistent 60 FPS under full orbital rotation.',
    category: 'GRAPHICS',
    color: '#34d399',
    slotIndex: 1,
    level: 0,
    tags: ['3D', 'WebGL', 'GPU'],
    createdAt: Date.now() - 3600000 * 15,
    updatedAt: Date.now() - 3600000 * 5,
  },
  {
    id: 'note-design-system',
    title: 'Design System & Tokens',
    content: 'Unified spatial design token architecture spanning typography scale, adaptive elevation shadows, optical grid alignment, and WCAG AAA contrast compliance.',
    category: 'DESIGN',
    color: '#fbbf24',
    slotIndex: 2,
    level: 0,
    tags: ['Design Tokens', 'Typography', 'Accessibility'],
    createdAt: Date.now() - 3600000 * 14,
    updatedAt: Date.now() - 3600000 * 4,
  },
  {
    id: 'note-interaction-physics',
    title: 'Inertial Kinetic Physics',
    content: 'Natural damping coefficients and spring dynamics for orbital navigation. Multi-touch swipe acceleration mimicking real-world momentum.',
    category: 'EXPERIENCE',
    color: '#f472b6',
    slotIndex: 2,
    level: 1,
    tags: ['Physics', 'Animation', 'Kinematics'],
    createdAt: Date.now() - 3600000 * 10,
    updatedAt: Date.now() - 3600000 * 2,
  },
  {
    id: 'note-vision-intelligence',
    title: 'Computer Vision & Gestures',
    content: 'On-device machine learning pipeline detecting 21 skeletal landmarks in real-time. Zero network latency for hands-free spatial manipulation and gesture recognition.',
    category: 'INTELLIGENCE',
    color: '#a78bfa',
    slotIndex: 3,
    level: 0,
    tags: ['Vision', 'MediaPipe', 'Machine Learning'],
    createdAt: Date.now() - 3600000 * 12,
    updatedAt: Date.now() - 3600000 * 3,
  },
  {
    id: 'note-security-auth',
    title: 'Zero-Trust Security & Identity',
    content: 'Cryptographic multi-factor authentication with hardware-backed WebAuthn credentials. Granular role-based access control and continuous session verification.',
    category: 'SECURITY',
    color: '#f87171',
    slotIndex: 4,
    level: 0,
    tags: ['Zero-Trust', 'WebAuthn', 'Encryption'],
    createdAt: Date.now() - 3600000 * 9,
    updatedAt: Date.now() - 3600000 * 1,
  },
  {
    id: 'note-product-roadmap',
    title: 'Product Strategy & Milestones',
    content: 'Q4 Roadmap: Real-time collaborative multi-user spatial boards, end-to-end encrypted notes export, and native WebGPU shader integrations.',
    category: 'STRATEGY',
    color: '#c084fc',
    slotIndex: 5,
    level: 0,
    tags: ['Roadmap', 'Q4', 'Milestones'],
    createdAt: Date.now() - 3600000 * 8,
    updatedAt: Date.now() - 3600000 * 1,
  },
  {
    id: 'note-telemetry-observability',
    title: 'Observability & Analytics',
    content: 'High-fidelity client-side telemetry tracking frame drops, gesture recognition latency, and interaction heatmaps with zero PII retention.',
    category: 'ANALYTICS',
    color: '#38bdf8',
    slotIndex: 6,
    level: 0,
    tags: ['Observability', 'Metrics', 'Telemetry'],
    createdAt: Date.now() - 3600000 * 7,
    updatedAt: Date.now() - 3600000 * 1,
  },
];

function loadSavedNotes(): HolographicNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Could not load saved notes:', e);
  }
  return INITIAL_NOTES;
}

interface StoreState {
  notes: HolographicNote[];
  activeSlotIndex: number;
  activeLevel: number;
  activeNoteId: string | null;
  viewMode: ViewMode;
  camera: CameraState;
  telemetry: GestureTelemetry;
  handTrackingEnabled: boolean;
  selectedNoteForEditing: HolographicNote | null;

  // Actions
  navigateSlot: (direction: 'left' | 'right') => void;
  navigateLevel: (direction: 'up' | 'down') => void;
  setZoom: (zoom: number) => void;
  toggleViewMode: () => void;
  setCameraYawPitch: (yaw: number, pitch: number) => void;
  orbitCameraDelta: (deltaYaw: number, deltaPitch: number) => void;
  setActiveSlotAndLevel: (slotIndex: number, level: number) => void;
  selectNoteForEditing: (note: HolographicNote | null) => void;
  saveNote: (note: Partial<HolographicNote> & { id?: string }) => void;
  deleteNote: (id: string) => void;
  setHandTrackingEnabled: (enabled: boolean) => void;
  updateTelemetry: (updates: Partial<GestureTelemetry>) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  notes: loadSavedNotes(),
  activeSlotIndex: 0,
  activeLevel: 0,
  activeNoteId: 'note-core-architecture',
  viewMode: 'snap-track',
  camera: {
    yaw: 0,
    pitch: 0,
    zoom: ZOOM_LEVELS.SNAP_TRACK,
    targetYaw: 0,
    targetPitch: 0,
    targetZoom: ZOOM_LEVELS.SNAP_TRACK,
    isDragging: false,
  },
  telemetry: {
    activeGesture: 'IDLE',
    confidence: 0,
    velocity: { x: 0, y: 0 },
    handsDetected: 0,
    pinchDistance: 0,
    fps: 60,
    lastGestureTime: Date.now(),
    handPosture: 'NONE',
  },
  handTrackingEnabled: true,
  selectedNoteForEditing: null,

  navigateSlot: (direction) => {
    const { activeSlotIndex, camera, notes, activeLevel } = get();
    const delta = direction === 'right' ? 1 : -1;
    let nextSlot = (activeSlotIndex + delta) % TOTAL_SLOTS;
    if (nextSlot < 0) nextSlot += TOTAL_SLOTS;

    // Continuous 360 yaw rotation
    // When turning right to the next slot (clockwise in top-down view), camera yaw rotates by -SLOT_ANGLE_DEG
    // so the next card rotates in front of the viewer
    const nextYaw = camera.targetYaw - delta * SLOT_ANGLE_DEG;

    // Find note at this slot and level (or level 0 fallback)
    const matchingNote = notes.find(n => n.slotIndex === nextSlot && n.level === activeLevel) 
      || notes.find(n => n.slotIndex === nextSlot && n.level === 0)
      || notes.find(n => n.slotIndex === nextSlot);

    const targetLevel = matchingNote ? matchingNote.level : activeLevel;

    set({
      activeSlotIndex: nextSlot,
      activeLevel: targetLevel,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetYaw: nextYaw,
        targetPitch: targetLevel * LATITUDE_STEP_DEG,
      }
    });
  },

  navigateLevel: (direction) => {
    const { activeSlotIndex, activeLevel, notes, camera } = get();
    const delta = direction === 'up' ? 1 : -1;
    const nextLevel = Math.max(-1, Math.min(1, activeLevel + delta));
    if (nextLevel === activeLevel) return;

    // Pitch tilts to align camera directly with note latitude on the globe
    const matchingNote = notes.find(n => n.slotIndex === activeSlotIndex && n.level === nextLevel);

    set({
      activeLevel: nextLevel,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetPitch: nextLevel * LATITUDE_STEP_DEG,
      }
    });
  },

  setZoom: (zoom) => {
    const clampedZoom = Math.max(ZOOM_LEVELS.MAX_OUT, Math.min(ZOOM_LEVELS.MIN_IN, zoom));
    const isOverview = clampedZoom <= (ZOOM_LEVELS.SNAP_TRACK + ZOOM_LEVELS.OVERVIEW) / 2;
    set(state => ({
      viewMode: isOverview ? 'constellation' : 'snap-track',
      camera: {
        ...state.camera,
        targetZoom: clampedZoom,
      }
    }));
  },

  toggleViewMode: () => {
    const { viewMode, camera, activeLevel } = get();
    if (viewMode === 'snap-track') {
      set({
        viewMode: 'constellation',
        camera: {
          ...camera,
          targetZoom: ZOOM_LEVELS.OVERVIEW,
          targetPitch: 18, // Elevation tilt to view the full wide globe curvature & both hemispheres
        }
      });
    } else {
      set({
        viewMode: 'snap-track',
        camera: {
          ...camera,
          targetZoom: ZOOM_LEVELS.SNAP_TRACK,
          targetPitch: activeLevel * LATITUDE_STEP_DEG,
        }
      });
    }
  },

  setCameraYawPitch: (yaw, pitch) => {
    set(state => ({
      camera: {
        ...state.camera,
        targetYaw: yaw,
        targetPitch: pitch,
      }
    }));
  },

  orbitCameraDelta: (deltaYaw, deltaPitch) => {
    set(state => ({
      camera: {
        ...state.camera,
        targetYaw: state.camera.targetYaw + deltaYaw,
        targetPitch: Math.max(-60, Math.min(60, state.camera.targetPitch + deltaPitch)),
      }
    }));
  },

  setActiveSlotAndLevel: (slotIndex, level) => {
    const { camera, notes } = get();
    const matchingNote = notes.find(n => n.slotIndex === slotIndex && n.level === level);
    // Snap to slot angle & latitude on globe
    const targetYaw = -slotIndex * SLOT_ANGLE_DEG;
    set({
      activeSlotIndex: slotIndex,
      activeLevel: level,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetYaw,
        targetPitch: level * LATITUDE_STEP_DEG,
        targetZoom: ZOOM_LEVELS.SNAP_TRACK,
      },
      viewMode: 'snap-track',
    });
  },

  selectNoteForEditing: (note) => {
    set({ selectedNoteForEditing: note });
  },

  saveNote: (noteData) => {
    const { notes } = get();
    let updatedNotes: HolographicNote[];
    if (noteData.id) {
      // Update existing
      updatedNotes = notes.map(n => n.id === noteData.id ? { ...n, ...noteData, updatedAt: Date.now() } as HolographicNote : n);
    } else {
      // Create new
      const newNote: HolographicNote = {
        id: `note-${Date.now()}`,
        title: noteData.title || 'Untitled Note',
        content: noteData.content || '',
        category: noteData.category || 'General',
        color: noteData.color || '#38bdf8',
        slotIndex: noteData.slotIndex ?? get().activeSlotIndex,
        level: noteData.level ?? get().activeLevel,
        tags: noteData.tags || ['Note'],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      updatedNotes = [...notes, newNote];
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotes));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
    set({ notes: updatedNotes, selectedNoteForEditing: null });
  },

  deleteNote: (id) => {
    const { notes } = get();
    const updatedNotes = notes.filter(n => n.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedNotes));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
    set({ notes: updatedNotes, selectedNoteForEditing: null });
  },

  setHandTrackingEnabled: (enabled) => {
    set({ handTrackingEnabled: enabled });
  },

  updateTelemetry: (updates) => {
    set(state => ({
      telemetry: {
        ...state.telemetry,
        ...updates,
      }
    }));
  },
}));
