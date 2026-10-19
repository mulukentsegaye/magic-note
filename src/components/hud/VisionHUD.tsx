import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStore } from '../../store/useStore';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HAND_CONNECTIONS } from '../../utils/gestureEngine';
import { Camera, X, Activity, RefreshCw, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Landmark2D } from '../../types';

interface Props {
  onLandmarksDetected?: (handsLandmarks: Landmark2D[][], timestamp: number) => void;
}

export const VisionHUD: React.FC<Props> = ({ onLandmarksDetected }) => {
  const { handTrackingEnabled, setHandTrackingEnabled, updateTelemetry, telemetry } = useStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestAnimRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(performance.now());
  const onLandmarksDetectedRef = useRef(onLandmarksDetected);

  // Keep callback ref updated
  useEffect(() => {
    onLandmarksDetectedRef.current = onLandmarksDetected;
  }, [onLandmarksDetected]);

  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  // Initialize MediaPipe HandLandmarker with GPU -> CPU fallback
  const initLandmarker = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    try {
      setIsLoadingModel(true);
      setCameraError(null);

      // Explicitly lock to matching installed tasks-vision version 0.10.14
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );

      const modelUrl =
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

      let landmarker: HandLandmarker | null = null;
      try {
        // Attempt GPU acceleration first
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelUrl,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.45,
          minHandPresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      } catch (gpuError) {
        console.warn('GPU delegate initialization failed, falling back to CPU:', gpuError);
        // Fallback to CPU delegate
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelUrl,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.45,
          minHandPresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      }

      landmarkerRef.current = landmarker;
      setModelLoaded(true);
      setIsLoadingModel(false);
      return landmarker;
    } catch (err: any) {
      console.error('Failed to load MediaPipe HandLandmarker:', err);
      setCameraError('AI MODEL INITIALIZATION FAILED. CHECK INTERNET OR BROWSER CONSOLE.');
      setIsLoadingModel(false);
      return null;
    }
  }, []);

  // Start webcam stream
  const startCamera = useCallback(async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch((playErr) => {
          console.warn('Video auto-play delayed until interaction:', playErr);
        });
      }
    } catch (err: any) {
      console.error('Webcam access error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'CAMERA PERMISSION DENIED (CLICK PERMIT IN BROWSER)'
          : 'NO WEBCAM ACCESSIBLE'
      );
    }
  }, []);

  // Stop webcam stream
  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    if (requestAnimRef.current) {
      cancelAnimationFrame(requestAnimRef.current);
      requestAnimRef.current = null;
    }
  }, []);

  // Detection render loop
  const renderLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !canvas || !landmarker || video.readyState < 2) {
      requestAnimRef.current = requestAnimationFrame(renderLoop);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Synchronize canvas coordinate resolution with video stream
    if (canvas.width !== video.videoWidth && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    // Calculate real-time FPS
    const perfNow = performance.now();
    frameCountRef.current++;
    if (perfNow - lastFpsUpdateRef.current >= 500) {
      const currentFps = Math.round((frameCountRef.current * 1000) / (perfNow - lastFpsUpdateRef.current));
      updateTelemetry({ fps: currentFps });
      frameCountRef.current = 0;
      lastFpsUpdateRef.current = perfNow;
    }

    // Ensure strictly monotonically increasing timestamp for MediaPipe
    let timestamp = perfNow;
    if (timestamp <= lastTimestampRef.current) {
      timestamp = lastTimestampRef.current + 1;
    }
    lastTimestampRef.current = timestamp;

    // Detect landmarks on frame advance
    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;

      try {
        const detectionResult = landmarker.detectForVideo(video, timestamp);
        const handsLandmarks = detectionResult.landmarks as Landmark2D[][];

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (handsLandmarks && handsLandmarks.length > 0) {
          handsLandmarks.forEach((landmarks) => {
            // Draw holographic bones
            ctx.strokeStyle = '#00f3ff';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00f3ff';
            ctx.shadowBlur = 10;

            HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
              const p1 = landmarks[startIdx];
              const p2 = landmarks[endIdx];
              if (p1 && p2) {
                // Mirrored coordinates for intuitive interaction
                const x1 = (1 - p1.x) * canvas.width;
                const y1 = p1.y * canvas.height;
                const x2 = (1 - p2.x) * canvas.width;
                const y2 = p2.y * canvas.height;

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
              }
            });

            // Draw landmark joints
            landmarks.forEach((p, idx) => {
              const cx = (1 - p.x) * canvas.width;
              const cy = p.y * canvas.height;

              ctx.beginPath();
              if (idx === 4 || idx === 8) {
                // Thumb tip and Index tip
                ctx.fillStyle = '#10b981';
                ctx.shadowColor = '#10b981';
                ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
              } else if (idx === 0) {
                // Wrist
                ctx.fillStyle = '#f59e0b';
                ctx.shadowColor = '#f59e0b';
                ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
              } else {
                ctx.fillStyle = '#38bdf8';
                ctx.shadowColor = '#00f3ff';
                ctx.arc(cx, cy, 3.5, 0, 2 * Math.PI);
              }
              ctx.fill();
            });

            // Draw pinch indicator
            const thumb = landmarks[4];
            const index = landmarks[8];
            if (thumb && index) {
              const dx = thumb.x - index.x;
              const dy = thumb.y - index.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 0.055) {
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 4;
                ctx.shadowColor = '#f59e0b';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.moveTo((1 - thumb.x) * canvas.width, thumb.y * canvas.height);
                ctx.lineTo((1 - index.x) * canvas.width, index.y * canvas.height);
                ctx.stroke();
              }
            }
          });

          // Mirror landmark X for intuitive spatial gesture handling
          const mirroredHands = handsLandmarks.map((hand) =>
            hand.map((pt) => ({
              x: 1 - pt.x,
              y: pt.y,
              z: pt.z,
            }))
          );

          if (onLandmarksDetectedRef.current) {
            onLandmarksDetectedRef.current(mirroredHands, timestamp);
          }
        } else {
          if (onLandmarksDetectedRef.current) {
            onLandmarksDetectedRef.current([], timestamp);
          }
        }
      } catch (detectErr) {
        console.warn('Detection frame skipped:', detectErr);
      }
    }

    requestAnimRef.current = requestAnimationFrame(renderLoop);
  }, [updateTelemetry]);

  // Manage setup & cleanup
  useEffect(() => {
    let isMounted = true;

    if (handTrackingEnabled) {
      initLandmarker().then((landmarker) => {
        if (isMounted && landmarker) {
          startCamera().then(() => {
            if (isMounted) {
              renderLoop();
            }
          });
        }
      });
    } else {
      stopCamera();
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [handTrackingEnabled, initLandmarker, startCamera, stopCamera, renderLoop]);

  return (
    <div className="fixed bottom-20 right-6 z-40 flex flex-col font-mono select-none">
      <div className="relative w-64 bg-slate-950/95 border-2 border-cyan-400 rounded-2xl shadow-hologram-active overflow-hidden">
        {/* Reticle Accents */}
        <div className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-300 pointer-events-none z-20" />
        <div className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-300 pointer-events-none z-20" />
        <div className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-300 pointer-events-none z-20" />
        <div className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-300 pointer-events-none z-20" />

        {/* Vision Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-cyan-500/30 bg-cyan-950/60 text-xs">
          <div className="flex items-center gap-2">
            <Camera className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
            <span className="font-bold text-cyan-100 tracking-wider">NEURAL VISION HUD</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 rounded hover:bg-cyan-900/60 text-cyan-400 hover:text-cyan-100"
              title={isMinimized ? 'Expand Camera View' : 'Minimize View'}
            >
              {isMinimized ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setHandTrackingEnabled(!handTrackingEnabled)}
              className="p-1 rounded hover:bg-cyan-900/60 text-cyan-400 hover:text-cyan-100"
              title="Toggle Hand Tracking"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Feed & Skeleton Canvas */}
        {!isMinimized && (
          <div className="relative w-full h-44 bg-slate-950 flex items-center justify-center overflow-hidden">
            {isLoadingModel && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/90 gap-2 text-xs text-cyan-300">
                <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                <span>BOOTING NEURAL AI...</span>
              </div>
            )}

            {cameraError ? (
              <div className="p-4 text-center text-rose-400 text-xs space-y-2">
                <AlertCircle className="w-6 h-6 mx-auto" />
                <p className="font-bold">{cameraError}</p>
                <button
                  onClick={() => startCamera()}
                  className="px-3 py-1 rounded bg-rose-950 border border-rose-500/40 text-[10px] text-rose-200 hover:bg-rose-900 transition-colors"
                >
                  RETRY WEBCAM ACCESS
                </button>
              </div>
            ) : (
              <>
                {/* Mirrored Webcam Feed */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover -scale-x-100 opacity-60"
                />

                {/* Glowing 2D Landmark Overlay */}
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                />
              </>
            )}

            {/* Scanline Overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/5 to-transparent pointer-events-none animate-scanline" />
          </div>
        )}

        {/* Live Diagnostics & Gesture State */}
        <div className="px-3 py-2 border-t border-cyan-500/30 bg-cyan-950/50 space-y-1 text-[10px] text-cyan-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-emerald-400" />
              <span>FPS: <strong className="text-emerald-400">{telemetry.fps}</strong></span>
            </div>
            <div>
              <span>HANDS: <strong className="text-cyan-200">{telemetry.handsDetected}</strong></span>
            </div>
            <div>
              <span className="px-1.5 py-0.5 rounded bg-cyan-900/60 border border-cyan-400/30 font-bold">
                {modelLoaded ? 'AI ONLINE' : 'STANDBY'}
              </span>
            </div>
          </div>

          {/* Current Posture indicator */}
          <div className="flex items-center justify-between text-[9px] pt-1 border-t border-cyan-500/20 text-cyan-400/80">
            <span>POSTURE:</span>
            <span className={`font-bold px-1.5 py-0.2 rounded ${
              telemetry.handPosture === 'PINCH'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : telemetry.handPosture === 'OPEN_PALM'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-500'
            }`}>
              {telemetry.handPosture === 'PINCH'
                ? 'PINCH (GRAB/ZOOM)'
                : telemetry.handPosture === 'OPEN_PALM'
                ? 'OPEN PALM (SWIPE)'
                : 'WAITING FOR HAND'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
