import { TopHeader } from './components/hud/TopHeader';
import { BottomControls } from './components/hud/BottomControls';
import { HolographicStage } from './components/viewport/HolographicStage';
import { NoteEditorModal } from './components/modals/NoteEditorModal';

export default function App() {
  return (
    <div className="relative w-screen h-screen bg-[#020617] text-cyan-300 font-sans overflow-hidden flex flex-col justify-between p-4 md:p-6 select-none hologram-grid">
      {/* Top HUD Telemetry Bar */}
      <TopHeader />

      {/* Main 3D Holographic Stage */}
      <main className="relative flex-1 w-full h-full overflow-hidden flex items-center justify-center z-10">
        <HolographicStage />
      </main>

      {/* Bottom HUD Controls Bar */}
      <BottomControls />

      {/* Note Editor Modal */}
      <NoteEditorModal />
    </div>
  );
}
