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
  palm: { x: number; y: number };
  thumbTip: Landmark2D;
  indexTip: Landmark2D;
  isPinching: boolean;
  pinchDist: number;
}

export interface GestureDetectionResult {
  gesture: GestureType;
  confidence: number;
  velocity: { x: number; y: number };
  pinchDistance: number;
  handsDetected: number;
  dragDelta?: { dx: number; dy: number };
  handPosture?: 'OPEN_PALM' | 'PINCH' | 'FIST' | 'NONE';
}

/**
 * Robust 4-Way Gesture Kinematics & Spatial Pinch Engine
 */
export class GestureEngine {
  // Rolling sample history
  private history: HandSample[][] = [];
  private lastTriggerTime = 0;
  private readonly cooldownMs = 600; // 600ms cooldown to eliminate return bounce
  private readonly historyWindowMs = 200; // 200ms rolling window for velocity vectors
  private readonly swipeVelocityThreshold = 0.38; // normalized units/sec (accessible, natural hand speed)
  private readonly minDisplacementThreshold = 0.055; // 5.5% screen distance

  // Bimanual & Orbit tracking
  private prevBimanualDistance: number | null = null;
  private prevGrabPos: { x: number; y: number } | null = null;

  public reset(): void {
    this.history = [];
    this.lastTriggerTime = 0;
    this.prevBimanualDistance = null;
    this.prevGrabPos = null;
  }

  /**
   * Calculates palm center of mass from landmarks 0 (wrist), 5, 9, 17 (metacarpals)
   */
  private getPalmCenter(hand: Landmark2D[]): { x: number; y: number } {
    const p0 = hand[0] || { x: 0.5, y: 0.5 };
    const p5 = hand[5] || p0;
    const p9 = hand[9] || p0;
    const p17 = hand[17] || p0;
    return {
      x: (p0.x + p5.x + p9.x + p17.x) / 4,
      y: (p0.y + p5.y + p9.y + p17.y) / 4,
    };
  }

  /**
   * Detects if hand is genuinely pinching using normalized scale invariant ratio
   */
  private checkPinch(hand: Landmark2D[]): { isPinching: boolean; dist: number; pinchCenter: { x: number; y: number } } {
    const thumb = hand[4] || { x: 0, y: 0 };
    const index = hand[8] || { x: 0, y: 0 };
    const wrist = hand[0] || { x: 0, y: 0 };
    const middleMcp = hand[9] || { x: 0, y: 0 };

    const dist = euclideanDistance(thumb, index);
    const palmScale = Math.max(0.04, euclideanDistance(wrist, middleMcp));
    const ratio = dist / palmScale;

    // Strict pinch check: fingertips must be physically touching or within 30% of palm length
    const isPinching = dist < 0.038 || (ratio < 0.32 && dist < 0.055);

    return {
      isPinching,
      dist,
      pinchCenter: {
        x: (thumb.x + index.x) / 2,
        y: (thumb.y + index.y) / 2,
      },
    };
  }

  /**
   * Main per-frame gesture recognition processor
   */
  public processFrame(
    handsLandmarks: Landmark2D[][],
    timestamp: number,
    isOverviewMode: boolean
  ): GestureDetectionResult {
    const handsDetected = handsLandmarks.length;

    // Prune history older than window
    this.history = this.history.filter(
      (h) => h[0] && timestamp - h[0].timestamp < this.historyWindowMs
    );

    if (handsDetected === 0) {
      this.prevBimanualDistance = null;
      this.prevGrabPos = null;
      return {
        gesture: 'IDLE',
        confidence: 0,
        velocity: { x: 0, y: 0 },
        pinchDistance: 0,
        handsDetected: 0,
        handPosture: 'NONE',
      };
    }

    // Process each detected hand
    const frameSamples: HandSample[] = handsLandmarks.map((hand) => {
      const palm = this.getPalmCenter(hand);
      const pinch = this.checkPinch(hand);
      return {
        timestamp,
        palm,
        thumbTip: hand[4] || { x: 0, y: 0 },
        indexTip: hand[8] || { x: 0, y: 0 },
        isPinching: pinch.isPinching,
        pinchDist: pinch.dist,
      };
    });

    this.history.push(frameSamples);

    const primaryHand = handsLandmarks[0];
    const primaryPinch = this.checkPinch(primaryHand);
    const handPosture = primaryPinch.isPinching ? 'PINCH' : 'OPEN_PALM';

    // =========================================================================
    // 1. BIMANUAL PINCH-TO-ZOOM (Two Hands Detected & Both Pinching)
    // =========================================================================
    if (handsDetected >= 2) {
      const pinch1 = this.checkPinch(handsLandmarks[0]);
      const pinch2 = this.checkPinch(handsLandmarks[1]);

      if (pinch1.isPinching && pinch2.isPinching) {
        const interHandDist = euclideanDistance(pinch1.pinchCenter, pinch2.pinchCenter);

        if (this.prevBimanualDistance !== null) {
          const delta = interHandDist - this.prevBimanualDistance;
          this.prevBimanualDistance = interHandDist;

          // Spread apart = Zoom In, Bring together = Zoom Out
          if (delta > 0.008) {
            return {
              gesture: 'PINCH_ZOOM_IN',
              confidence: 0.95,
              velocity: { x: delta * 20, y: 0 },
              pinchDistance: interHandDist,
              handsDetected: 2,
              handPosture: 'PINCH',
            };
          } else if (delta < -0.008) {
            return {
              gesture: 'PINCH_ZOOM_OUT',
              confidence: 0.95,
              velocity: { x: delta * 20, y: 0 },
              pinchDistance: interHandDist,
              handsDetected: 2,
              handPosture: 'PINCH',
            };
          }
        } else {
          this.prevBimanualDistance = interHandDist;
        }
      } else {
        this.prevBimanualDistance = null;
      }
    } else {
      this.prevBimanualDistance = null;
    }

    // =========================================================================
    // 2. 360° FREE HOLOGRAM ORBIT GRAB (Overview Mode + Single Hand Pinch Drag)
    // =========================================================================
    if (isOverviewMode && primaryPinch.isPinching) {
      const grabPos = primaryPinch.pinchCenter;
      if (this.prevGrabPos) {
        const dx = grabPos.x - this.prevGrabPos.x;
        const dy = grabPos.y - this.prevGrabPos.y;
        this.prevGrabPos = { x: grabPos.x, y: grabPos.y };

        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.95,
          velocity: { x: dx * 100, y: dy * 100 },
          pinchDistance: primaryPinch.dist,
          handsDetected: 1,
          dragDelta: { dx: dx * 320, dy: -dy * 260 }, // Smooth angular degree delta
          handPosture: 'PINCH',
        };
      } else {
        this.prevGrabPos = { x: grabPos.x, y: grabPos.y };
        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.8,
          velocity: { x: 0, y: 0 },
          pinchDistance: primaryPinch.dist,
          handsDetected: 1,
          handPosture: 'PINCH',
        };
      }
    } else {
      this.prevGrabPos = null;
    }

    // =========================================================================
    // 3. SINGLE-HAND DEPTH/PINCH ZOOM (In Focus Mode, Pinch + Vertical Drag)
    // =========================================================================
    if (!isOverviewMode && primaryPinch.isPinching && this.history.length >= 3) {
      const oldest = this.history[0][0];
      const newest = this.history[this.history.length - 1][0];
      if (oldest && newest) {
        const dt = (newest.timestamp - oldest.timestamp) / 1000;
        const dy = newest.palm.y - oldest.palm.y;
        if (dt > 0.05 && Math.abs(dy) > 0.035) {
          // Pinch + pull down = zoom out; pinch + push up = zoom in
          return {
            gesture: dy < 0 ? 'PINCH_ZOOM_IN' : 'PINCH_ZOOM_OUT',
            confidence: 0.85,
            velocity: { x: 0, y: -dy / dt },
            pinchDistance: primaryPinch.dist,
            handsDetected: 1,
            handPosture: 'PINCH',
          };
        }
      }
    }

    // =========================================================================
    // 4. 4-DIRECTION VELOCITY SWIPES (Open Hand / Natural Palm Navigation)
    // =========================================================================
    const canTriggerDiscrete = timestamp - this.lastTriggerTime > this.cooldownMs;

    if (this.history.length >= 3) {
      const oldest = this.history[0][0];
      const newest = this.history[this.history.length - 1][0];

      if (oldest && newest) {
        const dt = (newest.timestamp - oldest.timestamp) / 1000;

        if (dt >= 0.06 && dt <= 0.28) {
          // Use Palm Center displacement for rock-solid stability
          const dx = newest.palm.x - oldest.palm.x;
          const dy = newest.palm.y - oldest.palm.y;

          const vx = dx / dt;
          const vy = dy / dt;

          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);
          const absVx = Math.abs(vx);
          const absVy = Math.abs(vy);

          if (canTriggerDiscrete) {
            // Horizontal Swipe Check (Left / Right)
            if (
              absDx >= this.minDisplacementThreshold &&
              absVx >= this.swipeVelocityThreshold &&
              absVx > absVy * 1.25
            ) {
              this.lastTriggerTime = timestamp;
              const swipeGesture: GestureType = vx > 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT';
              return {
                gesture: swipeGesture,
                confidence: Math.min(1, absVx / 1.2),
                velocity: { x: vx, y: vy },
                pinchDistance: primaryPinch.dist,
                handsDetected,
                handPosture: 'OPEN_PALM',
              };
            }

            // Vertical Swipe Check (Up / Down)
            if (
              absDy >= this.minDisplacementThreshold &&
              absVy >= this.swipeVelocityThreshold &&
              absVy > absVx * 1.25
            ) {
              this.lastTriggerTime = timestamp;
              const swipeGesture: GestureType = vy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
              return {
                gesture: swipeGesture,
                confidence: Math.min(1, absVy / 1.2),
                velocity: { x: vx, y: vy },
                pinchDistance: primaryPinch.dist,
                handsDetected,
                handPosture: 'OPEN_PALM',
              };
            }
          }

          return {
            gesture: 'IDLE',
            confidence: 0,
            velocity: { x: vx, y: vy },
            pinchDistance: primaryPinch.dist,
            handsDetected,
            handPosture,
          };
        }
      }
    }

    return {
      gesture: 'IDLE',
      confidence: 0,
      velocity: { x: 0, y: 0 },
      pinchDistance: primaryPinch.dist,
      handsDetected,
      handPosture,
    };
  }
}
