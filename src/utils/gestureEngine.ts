import { GestureType, Landmark2D } from '../types';
import { euclideanDistance } from './spatialMath';

export const HAND_CONNECTIONS: [number, number][] = [
  // Wrist & Palm base
  [0, 1], [0, 5], [0, 17], [5, 9], [9, 13], [13, 17],
  // Thumb
  [1, 2], [2, 3], [3, 4],
  // Index
  [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [17, 18], [18, 19], [19, 20],
];

export interface HandSample {
  timestamp: number;
  landmarks: Landmark2D[];
}

export interface GestureDetectionResult {
  gesture: GestureType;
  confidence: number;
  velocity: { x: number; y: number };
  pinchDistance: number;
  handsDetected: number;
  dragDelta?: { dx: number; dy: number };
}

/**
 * 4-Way Gesture Kinematics & Pinch Engine
 */
export class GestureEngine {
  private history: HandSample[][] = []; // rolling history of frames (up to 2 hands per frame)
  private lastTriggerTime = 0;
  private readonly cooldownMs = 700; // 700ms debounce cooldown to prevent return swipe triggers
  private readonly historyWindowMs = 180; // rolling 180ms velocity window
  private readonly swipeVelocityThreshold = 1.1; // normalized screen units per second
  private readonly pinchThreshold = 0.055; // Euclidean distance in normalized coords between thumb tip & index tip
  
  // Previous pinch state for zoom tracking
  private prevBimanualDistance: number | null = null;
  private prevGrabPos: { x: number; y: number } | null = null;

  /**
   * Resets gesture tracker states
   */
  public reset(): void {
    this.history = [];
    this.lastTriggerTime = 0;
    this.prevBimanualDistance = null;
    this.prevGrabPos = null;
  }

  /**
   * Processes a new video frame containing 0, 1, or 2 hands.
   */
  public processFrame(
    handsLandmarks: Landmark2D[][], 
    timestamp: number,
    isOverviewMode: boolean
  ): GestureDetectionResult {
    const handsDetected = handsLandmarks.length;

    // Prune history older than historyWindowMs
    this.history = this.history.filter(h => timestamp - (h[0]?.timestamp ?? 0) < this.historyWindowMs);

    // Record current sample
    const currentFrameSamples: HandSample[] = handsLandmarks.map(landmarks => ({
      timestamp,
      landmarks,
    }));
    this.history.push(currentFrameSamples);

    if (handsDetected === 0) {
      this.prevBimanualDistance = null;
      this.prevGrabPos = null;
      return {
        gesture: 'IDLE',
        confidence: 0,
        velocity: { x: 0, y: 0 },
        pinchDistance: 0,
        handsDetected: 0,
      };
    }

    const now = timestamp;
    const canTriggerDiscrete = (now - this.lastTriggerTime) > this.cooldownMs;

    // Check for Pinch state on each detected hand
    const pinchStates = handsLandmarks.map(hand => {
      const thumbTip = hand[4];
      const indexTip = hand[8];
      if (!thumbTip || !indexTip) {
        return { isPinching: false, distance: 1.0, pinchCenter: { x: 0.5, y: 0.5 } };
      }
      const dist = euclideanDistance(thumbTip, indexTip);
      return {
        isPinching: dist < this.pinchThreshold,
        distance: dist,
        pinchCenter: {
          x: (thumbTip.x + indexTip.x) / 2,
          y: (thumbTip.y + indexTip.y) / 2,
        }
      };
    });

    const primaryHandPinch = pinchStates[0];

    // =========================================================================
    // 1. BIMANUAL PINCH-TO-ZOOM (Two Hands Detected & Both Pinching)
    // =========================================================================
    if (handsDetected >= 2) {
      const hand1 = pinchStates[0];
      const hand2 = pinchStates[1];

      // If both hands are in pinch position
      if (hand1.isPinching && hand2.isPinching) {
        const currentInterHandDist = euclideanDistance(hand1.pinchCenter, hand2.pinchCenter);

        if (this.prevBimanualDistance !== null) {
          const deltaDist = currentInterHandDist - this.prevBimanualDistance;
          this.prevBimanualDistance = currentInterHandDist;

          // Significant expansion (zoom in) or contraction (zoom out)
          if (deltaDist > 0.015) {
            return {
              gesture: 'PINCH_ZOOM_IN',
              confidence: 0.9,
              velocity: { x: deltaDist * 10, y: 0 },
              pinchDistance: currentInterHandDist,
              handsDetected: 2,
            };
          } else if (deltaDist < -0.015) {
            return {
              gesture: 'PINCH_ZOOM_OUT',
              confidence: 0.9,
              velocity: { x: deltaDist * 10, y: 0 },
              pinchDistance: currentInterHandDist,
              handsDetected: 2,
            };
          }
        } else {
          this.prevBimanualDistance = currentInterHandDist;
        }
      } else {
        this.prevBimanualDistance = null;
      }
    } else {
      this.prevBimanualDistance = null;
    }

    // =========================================================================
    // 2. 360° FREE HOLOGRAM GRAB & ROTATE (Overview Mode + Single Hand Pinch Drag)
    // =========================================================================
    if (isOverviewMode && primaryHandPinch.isPinching) {
      const grabPos = primaryHandPinch.pinchCenter;
      if (this.prevGrabPos) {
        // Mirrored coordinate dx & dy
        // Moving hand right rotates cylinder right
        const dx = grabPos.x - this.prevGrabPos.x;
        const dy = grabPos.y - this.prevGrabPos.y;
        this.prevGrabPos = { x: grabPos.x, y: grabPos.y };

        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.95,
          velocity: { x: dx * 100, y: dy * 100 },
          pinchDistance: primaryHandPinch.distance,
          handsDetected: 1,
          dragDelta: { dx: dx * 280, dy: -dy * 220 }, // Angular degrees delta
        };
      } else {
        this.prevGrabPos = { x: grabPos.x, y: grabPos.y };
        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.8,
          velocity: { x: 0, y: 0 },
          pinchDistance: primaryHandPinch.distance,
          handsDetected: 1,
        };
      }
    } else {
      this.prevGrabPos = null;
    }

    // =========================================================================
    // 3. 4-DIRECTION VELOCITY SWIPES (Open Hand Navigation along Snap-Tracks)
    // =========================================================================
    // Only evaluate swipes when hand is NOT pinching and cooldown has elapsed
    if (!primaryHandPinch.isPinching && this.history.length >= 3) {
      const oldestFrame = this.history[0];
      const newestFrame = this.history[this.history.length - 1];

      if (oldestFrame[0] && newestFrame[0]) {
        const pOld = oldestFrame[0].landmarks[8] || oldestFrame[0].landmarks[0]; // Index tip or wrist
        const pNew = newestFrame[0].landmarks[8] || newestFrame[0].landmarks[0];
        const dtSeconds = (newestFrame[0].timestamp - oldestFrame[0].timestamp) / 1000;

        if (dtSeconds > 0.05 && dtSeconds < 0.25) {
          // In webcam space: x goes 0 (left) to 1 (right). In mirrored mode, moving hand to user's right increases x.
          const vx = (pNew.x - pOld.x) / dtSeconds;
          const vy = (pNew.y - pOld.y) / dtSeconds;

          const absVx = Math.abs(vx);
          const absVy = Math.abs(vy);

          if (canTriggerDiscrete) {
            // Horizontal swipe dominance
            if (absVx > this.swipeVelocityThreshold && absVx > absVy * 1.35) {
              this.lastTriggerTime = now;
              // Mirrored webcam: moving hand right (positive vx) -> SWIPE_RIGHT
              const swipeGesture: GestureType = vx > 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT';
              return {
                gesture: swipeGesture,
                confidence: Math.min(1, absVx / 2),
                velocity: { x: vx, y: vy },
                pinchDistance: primaryHandPinch.distance,
                handsDetected,
              };
            }

            // Vertical swipe dominance
            if (absVy > this.swipeVelocityThreshold && absVy > absVx * 1.35) {
              this.lastTriggerTime = now;
              // Screen Y: 0 is top, 1 is bottom. Moving hand up (negative vy) -> SWIPE_UP
              const swipeGesture: GestureType = vy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
              return {
                gesture: swipeGesture,
                confidence: Math.min(1, absVy / 2),
                velocity: { x: vx, y: vy },
                pinchDistance: primaryHandPinch.distance,
                handsDetected,
              };
            }
          }

          return {
            gesture: 'IDLE',
            confidence: 0,
            velocity: { x: vx, y: vy },
            pinchDistance: primaryHandPinch.distance,
            handsDetected,
          };
        }
      }
    }

    return {
      gesture: 'IDLE',
      confidence: 0,
      velocity: { x: 0, y: 0 },
      pinchDistance: primaryHandPinch.distance,
      handsDetected,
    };
  }
}
