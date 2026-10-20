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

export interface HandTrajectoryPoint {
  timestamp: number;
  x: number; // Combined centroid (palm + fingertip)
  y: number;
  palmX: number;
  palmY: number;
  indexX: number;
  indexY: number;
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
  handPosture?: 'OPEN_PALM' | 'PINCH' | 'TWO_FINGERS' | 'POINTING' | 'NONE';
  motionVector?: { dx: number; dy: number; speed: number; direction: string };
}

/**
 * Universal Natural Gesture Engine
 * Supports 5-finger open palm, 2-finger swipe, 1-finger pointing swipe, and bimanual pinch
 */
export class GestureEngine {
  private history: HandTrajectoryPoint[] = [];
  private lastTriggerTime = 0;
  private readonly cooldownMs = 550; // 550ms cooldown prevents accidental reverse bounce
  private readonly windowMs = 180; // rolling 180ms window for peak trajectory analysis
  private readonly minDisplacement = 0.042; // ~4.2% of camera view width (very responsive)
  private readonly minSpeed = 0.28; // normalized units/second

  // Bimanual zoom tracking
  private prevBimanualDistance: number | null = null;
  private prevGrabPos: { x: number; y: number } | null = null;

  public reset(): void {
    this.history = [];
    this.lastTriggerTime = 0;
    this.prevBimanualDistance = null;
    this.prevGrabPos = null;
  }

  /**
   * Processes a frame of hand landmarks (0, 1, or 2 hands)
   */
  public processFrame(
    handsLandmarks: Landmark2D[][],
    timestamp: number,
    isOverviewMode: boolean
  ): GestureDetectionResult {
    const handsDetected = handsLandmarks.length;

    // Prune history older than windowMs
    this.history = this.history.filter((pt) => timestamp - pt.timestamp < this.windowMs);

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

    const primaryHand = handsLandmarks[0];
    const wrist = primaryHand[0] || { x: 0.5, y: 0.5 };
    const thumbTip = primaryHand[4] || { x: 0.5, y: 0.5 };
    const indexTip = primaryHand[8] || { x: 0.5, y: 0.5 };
    const middleTip = primaryHand[12] || { x: 0.5, y: 0.5 };
    const ringTip = primaryHand[16] || { x: 0.5, y: 0.5 };
    const pinkyTip = primaryHand[20] || { x: 0.5, y: 0.5 };
    const middleMcp = primaryHand[9] || wrist;

    // Palm Center
    const palmX = (wrist.x + (primaryHand[5]?.x || wrist.x) + middleMcp.x + (primaryHand[17]?.x || wrist.x)) / 4;
    const palmY = (wrist.y + (primaryHand[5]?.y || wrist.y) + middleMcp.y + (primaryHand[17]?.y || wrist.y)) / 4;

    // Combined Anchor (50% Palm Center + 50% Index/Fingertip)
    // This effortlessly detects whole-hand waves, 2-finger swipes, AND 1-finger flicks!
    const anchorX = palmX * 0.4 + indexTip.x * 0.6;
    const anchorY = palmY * 0.4 + indexTip.y * 0.6;

    // Hand scale invariant pinch distance
    const pinchDist = euclideanDistance(thumbTip, indexTip);
    const handScale = Math.max(0.04, euclideanDistance(wrist, middleMcp));
    const pinchRatio = pinchDist / handScale;

    // Strict pinch detection
    const isPinching = pinchDist < 0.040 || (pinchRatio < 0.32 && pinchDist < 0.055);

    // Identify Hand Posture for user guidance
    let handPosture: 'OPEN_PALM' | 'PINCH' | 'TWO_FINGERS' | 'POINTING' | 'NONE' = 'OPEN_PALM';
    if (isPinching) {
      handPosture = 'PINCH';
    } else {
      // Check finger extensions
      const indexExtended = euclideanDistance(indexTip, wrist) > handScale * 1.3;
      const middleExtended = euclideanDistance(middleTip, wrist) > handScale * 1.3;
      const ringExtended = euclideanDistance(ringTip, wrist) > handScale * 1.3;
      const pinkyExtended = euclideanDistance(pinkyTip, wrist) > handScale * 1.3;

      const extendedCount = [indexExtended, middleExtended, ringExtended, pinkyExtended].filter(Boolean).length;
      if (extendedCount >= 3) {
        handPosture = 'OPEN_PALM'; // 4 or 5 fingers open
      } else if (extendedCount === 2) {
        handPosture = 'TWO_FINGERS'; // 2 fingers extended
      } else if (extendedCount === 1) {
        handPosture = 'POINTING'; // 1 finger pointing
      } else {
        handPosture = 'OPEN_PALM';
      }
    }

    // Record sample in trajectory history
    this.history.push({
      timestamp,
      x: anchorX,
      y: anchorY,
      palmX,
      palmY,
      indexX: indexTip.x,
      indexY: indexTip.y,
      isPinching,
      pinchDist,
    });

    // =========================================================================
    // 1. BIMANUAL PINCH-TO-ZOOM (Two Hands Detected & Both Pinching)
    // =========================================================================
    if (handsDetected >= 2) {
      const hand1 = handsLandmarks[0];
      const hand2 = handsLandmarks[1];
      const p1Thumb = hand1[4] || { x: 0, y: 0 };
      const p1Index = hand1[8] || { x: 0, y: 0 };
      const p2Thumb = hand2[4] || { x: 0, y: 0 };
      const p2Index = hand2[8] || { x: 0, y: 0 };

      const pinch1 = euclideanDistance(p1Thumb, p1Index) < 0.05;
      const pinch2 = euclideanDistance(p2Thumb, p2Index) < 0.05;

      if (pinch1 && pinch2) {
        const c1 = { x: (p1Thumb.x + p1Index.x) / 2, y: (p1Thumb.y + p1Index.y) / 2 };
        const c2 = { x: (p2Thumb.x + p2Index.x) / 2, y: (p2Thumb.y + p2Index.y) / 2 };
        const interHandDist = euclideanDistance(c1, c2);

        if (this.prevBimanualDistance !== null) {
          const delta = interHandDist - this.prevBimanualDistance;
          this.prevBimanualDistance = interHandDist;

          if (delta > 0.007) {
            return {
              gesture: 'PINCH_ZOOM_IN',
              confidence: 0.95,
              velocity: { x: delta * 20, y: 0 },
              pinchDistance: interHandDist,
              handsDetected: 2,
              handPosture: 'PINCH',
              motionVector: { dx: delta, dy: 0, speed: Math.abs(delta) * 10, direction: 'ZOOM IN' },
            };
          } else if (delta < -0.007) {
            return {
              gesture: 'PINCH_ZOOM_OUT',
              confidence: 0.95,
              velocity: { x: delta * 20, y: 0 },
              pinchDistance: interHandDist,
              handsDetected: 2,
              handPosture: 'PINCH',
              motionVector: { dx: delta, dy: 0, speed: Math.abs(delta) * 10, direction: 'ZOOM OUT' },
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
    // 2. 360° FREE ORBIT GRAB (Overview Mode + Single Hand Pinch Drag)
    // =========================================================================
    if (isOverviewMode && isPinching) {
      const pinchCenter = {
        x: (thumbTip.x + indexTip.x) / 2,
        y: (thumbTip.y + indexTip.y) / 2,
      };

      if (this.prevGrabPos) {
        const dx = pinchCenter.x - this.prevGrabPos.x;
        const dy = pinchCenter.y - this.prevGrabPos.y;
        this.prevGrabPos = pinchCenter;

        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.95,
          velocity: { x: dx * 100, y: dy * 100 },
          pinchDistance: pinchDist,
          handsDetected: 1,
          dragDelta: { dx: dx * 340, dy: -dy * 280 },
          handPosture: 'PINCH',
          motionVector: { dx, dy, speed: Math.sqrt(dx * dx + dy * dy) * 10, direction: 'ORBIT' },
        };
      } else {
        this.prevGrabPos = pinchCenter;
        return {
          gesture: 'ORBIT_GRAB',
          confidence: 0.8,
          velocity: { x: 0, y: 0 },
          pinchDistance: pinchDist,
          handsDetected: 1,
          handPosture: 'PINCH',
          motionVector: { dx: 0, dy: 0, speed: 0, direction: 'GRAB HOLD' },
        };
      }
    } else {
      this.prevGrabPos = null;
    }

    // =========================================================================
    // 3. 4-DIRECTION DISPLACEMENT & VELOCITY SWIPES (Works with 5, 2, or 1 finger!)
    // =========================================================================
    const canTrigger = timestamp - this.lastTriggerTime > this.cooldownMs;

    if (this.history.length >= 3) {
      const oldest = this.history[0];
      const newest = this.history[this.history.length - 1];
      const dt = (newest.timestamp - oldest.timestamp) / 1000;

      if (dt >= 0.05 && dt <= 0.22) {
        const dx = newest.x - oldest.x;
        const dy = newest.y - oldest.y;
        const vx = dx / dt;
        const vy = dy / dt;

        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);
        const absVx = Math.abs(vx);
        const absVy = Math.abs(vy);
        const speed = Math.sqrt(vx * vx + vy * vy);

        // Determine real-time motion direction for HUD feedback
        let dirStr = 'STATIONARY';
        if (speed > 0.15) {
          if (absDx >= absDy) {
            dirStr = dx > 0 ? 'RIGHT ►' : '◄ LEFT';
          } else {
            dirStr = dy > 0 ? 'DOWN ▼' : '▲ UP';
          }
        }

        // Swiping is allowed whenever the hand is moving with purpose (not holding a static pinch)
        if (canTrigger && (!isPinching || speed > 0.45)) {
          // Horizontal Swipe (Left / Right): Dominates if horizontal travel is greater than vertical travel
          if (absDx >= this.minDisplacement && absVx >= this.minSpeed && absDx > absDy * 0.95) {
            this.lastTriggerTime = timestamp;
            this.history = []; // Reset after trigger for clean debounce
            const swipeGesture: GestureType = dx > 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT';
            return {
              gesture: swipeGesture,
              confidence: Math.min(1, absVx / 1.0),
              velocity: { x: vx, y: vy },
              pinchDistance: pinchDist,
              handsDetected,
              handPosture,
              motionVector: { dx, dy, speed, direction: swipeGesture },
            };
          }

          // Vertical Swipe (Up / Down)
          if (absDy >= this.minDisplacement && absVy >= this.minSpeed && absDy > absDx * 0.95) {
            this.lastTriggerTime = timestamp;
            this.history = [];
            const swipeGesture: GestureType = dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
            return {
              gesture: swipeGesture,
              confidence: Math.min(1, absVy / 1.0),
              velocity: { x: vx, y: vy },
              pinchDistance: pinchDist,
              handsDetected,
              handPosture,
              motionVector: { dx, dy, speed, direction: swipeGesture },
            };
          }
        }

        return {
          gesture: 'IDLE',
          confidence: 0,
          velocity: { x: vx, y: vy },
          pinchDistance: pinchDist,
          handsDetected,
          handPosture,
          motionVector: { dx, dy, speed, direction: dirStr },
        };
      }
    }

    return {
      gesture: 'IDLE',
      confidence: 0,
      velocity: { x: 0, y: 0 },
      pinchDistance: pinchDist,
      handsDetected,
      handPosture,
      motionVector: { dx: 0, dy: 0, speed: 0, direction: 'WAITING' },
    };
  }
}
