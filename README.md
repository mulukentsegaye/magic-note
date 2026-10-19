# J.A.R.V.I.S. 3D Holographic Spatial Note-Taking System

> **A "Tony Stark / Iron Man"-inspired 360° 3D Holographic Carousel and Snap-Track Spatial Board for Project Planning and Notes.**

Instead of an unstructured 2D infinite canvas where users get lost in empty whitespace, **Magic Note** arranges project notes in a **360° 3D cylindrical constellation** with orbital rings and vertical snap tracks. Navigate in 360° space using real-time webcam hand gestures or keyboard/mouse controls.

---

## Features

- **360° Cylindrical Constellation:** Notes float in hardware-accelerated 3D space (`perspective`, `transform-style: preserve-3d`) anchored to 8 horizontal orbit slots and 3 vertical track levels.
- **Glowing Snap-Tracks:** Luminous orbital rings and vertical laser connector rails visually link parent projects and sub-tasks.
- **Dual-Perspective Interaction:**
  - **Snap-Track Mode (Zoomed In / Default):** The active note card is brought directly in front of the user, crisp and editable, with peripheral notes visible in 3D perspective along connector tracks.
  - **Constellation Overview Mode (Zoomed Out):** Pull back the camera to inspect the entire 3D project model from the outside with full 360° free rotation.
- **MediaPipe Neural Vision Hand Tracking:**
  - Real-time 21 hand landmarks detection running locally in the browser (WASM/GPU).
  - Mirrored webcam vision HUD overlay in the bottom-right corner with glowing finger bones.
  - **4-Way Velocity Swipes:** Swipe open hand Left, Right, Up, or Down to snap between cards along the tracks (with a 700ms debounce cooldown).
  - **Tony Stark Bimanual Pinch-to-Zoom:** Pinch both hands and spread them apart to zoom IN, or bring them together to zoom OUT.
  - **360° Holographic Grab & Rotate:** In overview mode, pinch with one hand to grab and freely spin the entire 3D hologram.
- **High-Performance 60 FPS Engine:** High-contrast semi-transparent HUD panels (`bg-slate-950/95`), glowing cyan borders, and zero heavy backdrop-filter blur so GPU resources remain dedicated to 60 FPS hand tracking.
- **Full CRUD & LocalStorage Persistence:** Edit notes, create sub-tasks above/below on vertical tracks, purge notes, and automatically persist changes locally.

---

## Controls Quick Reference

| Action | Keyboard / Mouse | Webcam Gesture |
| :--- | :--- | :--- |
| **Rotate 360° Ring (Left / Right)** | `ArrowLeft` / `ArrowRight` | Open hand swipe Left / Right |
| **Shift Vertical Track (Up / Down)** | `ArrowUp` / `ArrowDown` | Open hand swipe Up / Down |
| **Zoom In / Out** | `+` / `-` or Mouse Wheel | Two-hand pinch spread / contract |
| **Toggle Overview / Focus** | `Spacebar` or HUD Button | Bimanual pinch zoom threshold |
| **Free 360° Orbit** | Left Click + Drag on background | Single-hand pinch + drag in Overview |
| **Focus Specific Card** | Click on any card | Snap To button |
| **Create New Note** | Click `NEW SPATIAL NOTE` | Add above/below buttons on card |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Build for Production
```bash
npm run build
```

---

## Technical Deep-Dive

For a complete breakdown of:
- Tech stack & architecture decisions
- 3D spatial coordinate math $(\theta, \phi, \text{radius})$ and camera inversion transforms
- MediaPipe 21 landmarks & WebRTC pipeline
- 4-way vector velocity equations, Euclidean pinch metrics, and LERP smoothing

See [`LEARNING_GUIDE.md`](./LEARNING_GUIDE.md).