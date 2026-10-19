import { useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { GestureEngine } from '../utils/gestureEngine';
import { Landmark2D } from '../types';

export function useHandGestures() {
  const engineRef = useRef<GestureEngine>(new GestureEngine());

  const { 
    navigateSlot, 
    navigateLevel, 
    setZoom, 
    orbitCameraDelta, 
    updateTelemetry,
    viewMode,
    camera
  } = useStore();

  const handleLandmarks = useCallback((handsLandmarks: Landmark2D[][], timestamp: number) => {
    const isOverview = viewMode === 'constellation';
    const result = engineRef.current.processFrame(handsLandmarks, timestamp, isOverview);

    // Update telemetry state for HUD badges & diagnostics
    updateTelemetry({
      activeGesture: result.gesture,
      confidence: result.confidence,
      velocity: result.velocity,
      pinchDistance: result.pinchDistance,
      handsDetected: result.handsDetected,
      lastGestureTime: result.gesture !== 'IDLE' ? timestamp : undefined,
    });

    // Execute corresponding 3D spatial kinematics
    switch (result.gesture) {
      case 'SWIPE_LEFT':
        navigateSlot('left');
        break;

      case 'SWIPE_RIGHT':
        navigateSlot('right');
        break;

      case 'SWIPE_UP':
        navigateLevel('up');
        break;

      case 'SWIPE_DOWN':
        navigateLevel('down');
        break;

      case 'PINCH_ZOOM_IN':
        setZoom(camera.targetZoom + 45);
        break;

      case 'PINCH_ZOOM_OUT':
        setZoom(camera.targetZoom - 45);
        break;

      case 'ORBIT_GRAB':
        if (result.dragDelta) {
          orbitCameraDelta(result.dragDelta.dx, result.dragDelta.dy);
        }
        break;

      default:
        break;
    }
  }, [navigateSlot, navigateLevel, setZoom, orbitCameraDelta, updateTelemetry, viewMode, camera.targetZoom]);

  return {
    handleLandmarks,
    resetEngine: () => engineRef.current.reset(),
  };
}
