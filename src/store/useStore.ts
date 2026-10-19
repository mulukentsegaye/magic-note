import { create } from 'zustand';
import { HolographicNote, ViewMode, CameraState, GestureTelemetry } from '../types';
import { TOTAL_SLOTS, SLOT_ANGLE_DEG, ZOOM_LEVELS } from '../utils/spatialMath';

const STORAGE_KEY = 'jarvis_holographic_notes_v1';

const INITIAL_NOTES: HolographicNote[] = [
  {
    id: 'note-arc-reactor',
    title: 'MARK VII ARC REACTOR',
    content: 'Zero-point magnetic field containment outputting 3.8 GJ/s. Energy routed directly to chest unibeam and repulsor emitters.',
    category: 'POWER GRID',
    color: '#00f3ff',
    slotIndex: 0,
    level: 0,
    tags: ['Core', 'Reactor', '3.8GJ'],
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now() - 3600000 * 12,
  },
  {
    id: 'note-core-synthesis',
    title: 'Palladium Core Synthesis',
    content: 'Investigate synthetic vibranium isotope matrix to eliminate systemic toxicity in blood stream under high sustained G-forces.',
    category: 'R&D LAB',
    color: '#a855f7',
    slotIndex: 0,
    level: 1,
    tags: ['Research', 'Biometrics', 'Vibranium'],
    createdAt: Date.now() - 3600000 * 20,
    updatedAt: Date.now() - 3600000 * 8,
  },
  {
    id: 'note-thermal-cooling',
    title: 'Thermal Dissipation Fins',
    content: 'Micro-coolant channels through dorsal flaps prevent overheating during supersonic Mach 3+ atmospheric re-entry bursts.',
    category: 'THERMODYNAMICS',
    color: '#3b82f6',
    slotIndex: 0,
    level: -1,
    tags: ['Cooling', 'Dorsal', 'Mach 3'],
    createdAt: Date.now() - 3600000 * 18,
    updatedAt: Date.now() - 3600000 * 6,
  },
  {
    id: 'note-avionics',
    title: 'NEURAL FLIGHT AVIONICS',
    content: 'Cranial telemetry links directly to reflex controls. Dynamic pitch stabilizer adjusts individual hand/boot repulsors at 1000Hz.',
    category: 'AVIONICS',
    color: '#06b6d4',
    slotIndex: 1,
    level: 0,
    tags: ['Avionics', 'Repulsors', 'Telemetry'],
    createdAt: Date.now() - 3600000 * 15,
    updatedAt: Date.now() - 3600000 * 5,
  },
  {
    id: 'note-armor-alloy',
    title: 'TITANIUM-GOLD ALLOY',
    content: 'Optimal structural strength-to-weight ratio. Retains calibrated ballistic integrity while completely solving high-altitude icing problems.',
    category: 'METALLURGY',
    color: '#eab308',
    slotIndex: 2,
    level: 0,
    tags: ['Armor', 'Titanium', 'Anti-Ice'],
    createdAt: Date.now() - 3600000 * 14,
    updatedAt: Date.now() - 3600000 * 4,
  },
  {
    id: 'note-cryo-coating',
    title: 'Cryo-Resistant Surface Matrix',
    content: 'Hydrophobic fluoropolymer outer coating to prevent ice accumulation at ceiling altitudes exceeding 85,000 feet.',
    category: 'METALLURGY',
    color: '#38bdf8',
    slotIndex: 2,
    level: 1,
    tags: ['Cryo', 'De-Ice', 'Stratosphere'],
    createdAt: Date.now() - 3600000 * 10,
    updatedAt: Date.now() - 3600000 * 2,
  },
  {
    id: 'note-hud-telemetry',
    title: 'TACTICAL HUD TELEMETRY',
    content: 'Real-time retinal projection overlay with predictive weapon arc trajectory, threat threat-priority scoring, and audio frequency scrubbing.',
    category: 'OPTICS',
    color: '#10b981',
    slotIndex: 3,
    level: 0,
    tags: ['Optics', 'HUD', 'Targeting'],
    createdAt: Date.now() - 3600000 * 12,
    updatedAt: Date.now() - 3600000 * 3,
  },
  {
    id: 'note-nanotech',
    title: 'NANOTECH FORMATION',
    content: 'Billion-cell particulate storage in chest housing. Instantaneous restructuring into shields, blade energy converters, and booster thrusters.',
    category: 'NANOTECH',
    color: '#f43f5e',
    slotIndex: 4,
    level: 0,
    tags: ['Nanotech', 'Morphing', 'Deployable'],
    createdAt: Date.now() - 3600000 * 9,
    updatedAt: Date.now() - 3600000 * 1,
  },
  {
    id: 'note-jarvis-protocols',
    title: 'J.A.R.V.I.S. VOICE SYNTHESIS',
    content: 'Natural language conversational interface with adaptive contextual humor, sarcastic diagnostic feedback, and priority override access.',
    category: 'AI PROTOCOLS',
    color: '#8b5cf6',
    slotIndex: 5,
    level: 0,
    tags: ['J.A.R.V.I.S.', 'NLP', 'Security'],
    createdAt: Date.now() - 3600000 * 8,
    updatedAt: Date.now() - 3600000 * 1,
  },
  {
    id: 'note-stealth',
    title: 'STEALTH INFILTRATION',
    content: 'Active electronic signature cloaking. Radar absorbing graphene panels and thermal cloaking shroud for covert night recon operations.',
    category: 'DEFENSE',
    color: '#6366f1',
    slotIndex: 6,
    level: 0,
    tags: ['Stealth', 'Cloak', 'Recon'],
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
  activeNoteId: 'note-arc-reactor',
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
  },
  handTrackingEnabled: false,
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

    set({
      activeSlotIndex: nextSlot,
      activeLevel: matchingNote ? matchingNote.level : 0,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetYaw: nextYaw,
        targetPitch: (matchingNote ? matchingNote.level : 0) * -12,
      }
    });
  },

  navigateLevel: (direction) => {
    const { activeSlotIndex, activeLevel, notes, camera } = get();
    const delta = direction === 'up' ? 1 : -1;
    const nextLevel = Math.max(-1, Math.min(1, activeLevel + delta));
    if (nextLevel === activeLevel) return;

    // Pitch tilts slightly to frame the card, and camera elevation moves
    const matchingNote = notes.find(n => n.slotIndex === activeSlotIndex && n.level === nextLevel);

    set({
      activeLevel: nextLevel,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetPitch: nextLevel * -15, // tilt up/down slightly
      }
    });
  },

  setZoom: (zoom) => {
    const clampedZoom = Math.max(ZOOM_LEVELS.MAX_OUT, Math.min(ZOOM_LEVELS.MIN_IN, zoom));
    const isOverview = clampedZoom <= -400;
    set(state => ({
      viewMode: isOverview ? 'constellation' : 'snap-track',
      camera: {
        ...state.camera,
        targetZoom: clampedZoom,
      }
    }));
  },

  toggleViewMode: () => {
    const { viewMode, camera } = get();
    if (viewMode === 'snap-track') {
      set({
        viewMode: 'constellation',
        camera: {
          ...camera,
          targetZoom: ZOOM_LEVELS.OVERVIEW,
          targetPitch: 15, // Slight perspective tilt to view full constellation ring
        }
      });
    } else {
      set({
        viewMode: 'snap-track',
        camera: {
          ...camera,
          targetZoom: ZOOM_LEVELS.SNAP_TRACK,
          targetPitch: get().activeLevel * -12,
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
    // Snap to slot angle
    const targetYaw = -slotIndex * SLOT_ANGLE_DEG;
    set({
      activeSlotIndex: slotIndex,
      activeLevel: level,
      activeNoteId: matchingNote ? matchingNote.id : null,
      camera: {
        ...camera,
        targetYaw,
        targetPitch: level * -12,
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
        title: noteData.title || 'NEW NOTE',
        content: noteData.content || 'Enter note details...',
        category: noteData.category || 'PROJECT',
        color: noteData.color || '#00f3ff',
        slotIndex: noteData.slotIndex ?? get().activeSlotIndex,
        level: noteData.level ?? get().activeLevel,
        tags: noteData.tags || ['Tag'],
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
