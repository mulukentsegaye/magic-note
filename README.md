# Magic Notes

> **Modern 360° 3D Spatial Canvas for Ideas, Architecture & Notes.**

Instead of an unstructured 2D infinite canvas where users get lost in empty whitespace, **Magic Notes** arranges project notes in a **360° 3D spatial constellation** with orbital sectors and vertical tracks. Navigate in 3D space using real-time webcam hand gestures or keyboard and mouse controls.

---

## Features

- **360° Spatial Constellation:** Notes float in hardware-accelerated 3D space (`perspective`, `transform-style: preserve-3d`) anchored to 8 horizontal orbit sectors and 3 vertical track levels.
- **Refined Spatial Guides:** Subtle, elegant orbital rings and vertical track guides visually link parent projects and sub-notes.
- **Dual-Perspective Interaction:**
  - **Focus Mode (Default):** The active note card is brought directly in front of the user, crisp and editable, with peripheral notes visible in 3D perspective along connector tracks.
  - **360° Overview Mode:** Pull back the camera to inspect the entire 3D project model from the outside with full 360° free rotation.
- **Neural Vision Hand Tracking:**
  - Real-time 21 hand landmarks detection running locally in the browser (WASM/GPU).
  - Clean picture-in-picture camera widget with real-time skeleton overlay.
  - **4-Way Velocity Swipes:** Swipe open hand Left, Right, Up, or Down to snap between cards along the tracks.
  - **Bimanual Pinch-to-Zoom:** Pinch both hands and spread them apart to zoom in, or bring them together to zoom out.
  - **360° Spatial Grab & Rotate:** In overview mode, pinch with one hand to grab and freely spin the entire 3D constellation.
- **High-Performance 60 FPS Engine:** Hardware-accelerated CSS 3D transforms with GPU compositing maintaining 60 FPS performance.
- **Full CRUD & Persistence:** Edit notes, create sub-tasks above/below on vertical tracks, delete notes, and automatically persist changes in localStorage.

---

## Controls Quick Reference

| Action | Keyboard / Mouse | Webcam Gesture |
| :--- | :--- | :--- |
| **Rotate 360° Ring (Left / Right)** | `ArrowLeft` / `ArrowRight` | Open hand swipe Left / Right |
| **Shift Vertical Track (Up / Down)** | `ArrowUp` / `ArrowDown` | Open hand swipe Up / Down |
| **Zoom In / Out** | `+` / `-` or Mouse Wheel | Two-hand pinch spread / contract |
| **Toggle Overview / Focus** | `Spacebar` or Header Button | Bimanual pinch zoom threshold |
| **Free 360° Orbit** | Left Click + Drag on background | Single-hand pinch + drag in Overview |
| **Focus Specific Card** | Click on any card | Snap to card |
| **Create New Note** | Click `+ New Note` | Add above/below buttons on card |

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