import { useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { GestureEngine } from '../utils/gestureEngine';
import { Landmark2D } from '../types';

export function useHandGestures() {
  const engineRef = useRef<GestureEngine>(new GestureEngine());

  const handleLandmarks = useCallback((handsLandmarks: Landmark2D[][], timestamp: number) => {
    const state = useStore.getState();
    const isOverview = state.viewMode === 'constellation';
    const result = engineRef.current.processFrame(handsLandmarks, timestamp, isOverview);

    let gestureActionDesc: string | undefined = undefined;

    // Execute corresponding 3D spatial kinematics directly via store state actions
    switch (result.gesture) {
      case 'SWIPE_LEFT':
        state.navigateSlot('left');
        gestureActionDesc = 'SWIPE LEFT ◄ (PREV SLOT)';
        break;

      case 'SWIPE_RIGHT':
        state.navigateSlot('right');
        gestureActionDesc = 'SWIPE RIGHT ► (NEXT SLOT)';
        break;

      case 'SWIPE_UP':
        state.navigateLevel('up');
        gestureActionDesc = 'TRACK UP ▲ (UPPER LEVEL)';
        break;

      case 'SWIPE_DOWN':
        state.navigateLevel('down');
        gestureActionDesc = 'TRACK DOWN ▼ (LOWER LEVEL)';
        break;

      case 'PINCH_ZOOM_IN':
        state.setZoom(state.camera.targetZoom + 35);
        gestureActionDesc = 'PINCH ZOOM IN ⊕';
        break;

      case 'PINCH_ZOOM_OUT':
        state.setZoom(state.camera.targetZoom - 35);
        gestureActionDesc = 'PINCH ZOOM OUT ⊖';
        break;

      case 'ORBIT_GRAB':
        if (result.dragDelta) {
          state.orbitCameraDelta(result.dragDelta.dx, result.dragDelta.dy);
          gestureActionDesc = '360° ORBIT GRAB ⟳';
        }
        break;

      default:
        break;
    }

    // Update telemetry state for HUD badges & real-time diagnostics
    state.updateTelemetry({
      activeGesture: result.gesture,
      confidence: result.confidence,
      velocity: result.velocity,
      pinchDistance: result.pinchDistance,
      handsDetected: result.handsDetected,
      handPosture: result.handPosture,
      lastGestureTime: result.gesture !== 'IDLE' ? timestamp : state.telemetry.lastGestureTime,
      lastGestureAction: gestureActionDesc || state.telemetry.lastGestureAction,
      motionVector: result.motionVector,
    });
  }, []);

  return {
    handleLandmarks,
    resetEngine: () => engineRef.current.reset(),
  };
}
