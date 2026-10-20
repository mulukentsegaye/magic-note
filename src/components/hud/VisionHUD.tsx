import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStore } from '../../store/useStore';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HAND_CONNECTIONS } from '../../utils/gestureEngine';
import { Video, VideoOff, X, Activity, RefreshCw, AlertCircle, Eye, EyeOff, HelpCircle, ArrowRight, ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react';
import { Landmark2D } from '../../types';

interface Props {
  onLandmarksDetected?: (handsLandmarks: Landmark2D[][], timestamp: number) => void;
}

export const VisionHUD: React.FC<Props> = ({ onLandmarksDetected }) => {
  const { handTrackingEnabled, setHandTrackingEnabled, updateTelemetry, telemetry } = useStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestAnimRef = useRef<number | null>(null);
  const isProcessingRef = useRef<boolean>(false);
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
  const [isWidgetClosed, setIsWidgetClosed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Auto-reopen widget if user starts camera from elsewhere
  useEffect(() => {
    if (handTrackingEnabled) {
      setIsWidgetClosed(false);
    }
  }, [handTrackingEnabled]);

  // Initialize MediaPipe HandLandmarker with GPU -> CPU fallback
  const initLandmarker = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    try {
      setIsLoadingModel(true);
      setCameraError(null);

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );

      const modelUrl =
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

      let landmarker: HandLandmarker | null = null;
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelUrl,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.40,
          minHandPresenceConfidence: 0.40,
          minTrackingConfidence: 0.40,
        });
      } catch (gpuError) {
        console.warn('GPU delegate initialization failed, falling back to CPU:', gpuError);
        landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelUrl,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.40,
          minHandPresenceConfidence: 0.40,
          minTrackingConfidence: 0.40,
        });
      }

      landmarkerRef.current = landmarker;
      setModelLoaded(true);
      setIsLoadingModel(false);
      return landmarker;
    } catch (err: any) {
      console.error('Failed to load MediaPipe HandLandmarker:', err);
      setCameraError('AI Vision model failed to load. Check internet connection.');
      setIsLoadingModel(false);
      return null;
    }
  }, []);

  // Stop webcam stream completely
  const stopCamera = useCallback(() => {
    if (requestAnimRef.current) {
      cancelAnimationFrame(requestAnimRef.current);
      requestAnimRef.current = null;
    }

    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => {
          track.stop();
          track.enabled = false;
        });
      } catch (err) {
        console.warn('Error stopping mediaStreamRef tracks:', err);
      }
      mediaStreamRef.current = null;
    }

    if (videoRef.current) {
      try {
        if (videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach((track) => {
            track.stop();
            track.enabled = false;
          });
          videoRef.current.srcObject = null;
        }
        videoRef.current.pause();
      } catch (err) {
        console.warn('Error resetting video element:', err);
      }
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }

    lastVideoTimeRef.current = -1;
    lastTimestampRef.current = 0;
    isProcessingRef.current = false;
    updateTelemetry({
      handsDetected: 0,
      activeGesture: 'IDLE',
      handPosture: 'NONE',
      fps: 0,
    });
  }, [updateTelemetry]);

  // Start webcam stream
  const startCamera = useCallback(async () => {
    stopCamera();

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

      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch((playErr) => {
          console.warn('Video auto-play delayed until interaction:', playErr);
        });
      }
      return stream;
    } catch (err: any) {
      console.error('Webcam access error:', err);
      mediaStreamRef.current = null;
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera in browser settings.'
          : 'No webcam device found on this system.'
      );
      return null;
    }
  }, [stopCamera]);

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

    if (canvas.width !== video.videoWidth && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    // FPS Counter
    const perfNow = performance.now();
    frameCountRef.current++;
    if (perfNow - lastFpsUpdateRef.current >= 500) {
      const currentFps = Math.round((frameCountRef.current * 1000) / (perfNow - lastFpsUpdateRef.current));
      updateTelemetry({ fps: currentFps });
      frameCountRef.current = 0;
      lastFpsUpdateRef.current = perfNow;
    }

    // Strictly monotonic timestamp for MediaPipe
    let timestamp = perfNow;
    if (timestamp <= lastTimestampRef.current) {
      timestamp = lastTimestampRef.current + 1;
    }
    lastTimestampRef.current = timestamp;

    // Evaluate frame if not currently busy
    if (!isProcessingRef.current) {
      isProcessingRef.current = true;

      try {
        const detectionResult = landmarker.detectForVideo(video, timestamp);
        const handsLandmarks = detectionResult.landmarks as Landmark2D[][];

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (handsLandmarks && handsLandmarks.length > 0) {
          handsLandmarks.forEach((landmarks) => {
            // Draw skeleton lines
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;

            HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
              const p1 = landmarks[startIdx];
              const p2 = landmarks[endIdx];
              if (p1 && p2) {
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
                // Thumb & Index tips (Green pulse)
                ctx.fillStyle = '#34d399';
                ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
              } else if (idx === 0) {
                // Wrist
                ctx.fillStyle = '#60a5fa';
                ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
              } else {
                ctx.fillStyle = '#38bdf8';
                ctx.arc(cx, cy, 3.5, 0, 2 * Math.PI);
              }
              ctx.fill();
            });

            // Draw pinch connector line if fingers are close
            const thumb = landmarks[4];
            const index = landmarks[8];
            if (thumb && index) {
              const dx = thumb.x - index.x;
              const dy = thumb.y - index.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 0.055) {
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo((1 - thumb.x) * canvas.width, thumb.y * canvas.height);
                ctx.lineTo((1 - index.x) * canvas.width, index.y * canvas.height);
                ctx.stroke();
              }
            }
          });

          // Mirrored coordinates for gesture processing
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
      } finally {
        isProcessingRef.current = false;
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
    }

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [handTrackingEnabled, initLandmarker, startCamera, stopCamera, renderLoop]);

  if (isWidgetClosed) {
    return (
      <div className="fixed bottom-20 right-6 z-40">
        <button
          onClick={() => {
            setIsWidgetClosed(false);
            setHandTrackingEnabled(true);
          }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-sky-400 border border-sky-500/30 shadow-glass text-xs font-medium transition-all"
        >
          <Video className="w-4 h-4" />
          <span>Open Camera Tracking</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 right-6 z-40 flex flex-col font-sans select-none">
      <div className="relative w-72 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-glass overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10 bg-white/5 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                handTrackingEnabled && modelLoaded
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : 'bg-slate-500'
              }`}
            />
            <span className="font-semibold text-slate-200">Neural Vision HUD</span>
          </div>

          <div className="flex items-center gap-1 text-slate-400">
            <button
              onClick={() => setShowGuide(!showGuide)}
              className={`p-1 rounded-lg transition-colors ${
                showGuide ? 'bg-sky-500/20 text-sky-300' : 'hover:bg-white/10 hover:text-white'
              }`}
              title="How to Gesture Guide"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              title={isMinimized ? 'Expand Camera View' : 'Minimize View'}
            >
              {isMinimized ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                setHandTrackingEnabled(false);
                setIsWidgetClosed(true);
              }}
              className="p-1 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              title="Close Camera Widget"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Gesture Instruction Guide */}
        {showGuide && (
          <div className="p-3 bg-slate-950/95 border-b border-white/10 text-[11px] text-slate-300 space-y-2 font-sans animate-fade-in">
            <div className="font-semibold text-sky-300 flex items-center gap-1.5 pb-1 border-b border-white/5">
              <span>HOW TO USE GESTURES:</span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">✋ ✌️ ☝️</span>
                <div>
                  <strong className="text-white">Swipe Left / Right:</strong>
                  <p className="text-slate-400 text-[10px]">
                    Use <strong>5 fingers, 2 fingers, or 1 finger</strong>. Wave or flick hand across camera to jump to the nearest note.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-sky-400 font-bold">▲ ▼</span>
                <div>
                  <strong className="text-white">Swipe Up / Down:</strong>
                  <p className="text-slate-400 text-[10px]">
                    Flick hand Up or Down to move between upper and lower sub-tracks.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-amber-400 font-bold">👌</span>
                <div>
                  <strong className="text-white">Pinch to Zoom & Rotate:</strong>
                  <p className="text-slate-400 text-[10px]">
                    Touch Thumb & Index together. Pull apart with 2 hands to zoom in/out, or drag in overview to spin in 360°.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Video & Landmark Canvas */}
        {!isMinimized && (
          <div className="relative w-full h-40 bg-slate-950 flex items-center justify-center overflow-hidden">
            {handTrackingEnabled ? (
              <>
                {isLoadingModel && (
                  <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 gap-2 text-xs text-slate-300">
                    <RefreshCw className="w-5 h-5 animate-spin text-sky-400" />
                    <span className="text-[11px]">Connecting neural vision...</span>
                  </div>
                )}

                {cameraError ? (
                  <div className="p-4 text-center text-rose-400 text-xs space-y-2">
                    <AlertCircle className="w-5 h-5 mx-auto text-rose-400" />
                    <p className="font-medium text-[11px]">{cameraError}</p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        onClick={() => startCamera()}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/80 border border-rose-500/30 text-[10px] text-rose-200 hover:bg-rose-900 transition-colors"
                      >
                        Retry
                      </button>
                      <button
                        onClick={() => setHandTrackingEnabled(false)}
                        className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] text-slate-300 hover:bg-white/10 transition-colors"
                      >
                        Stop Camera
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100 opacity-60"
                    />

                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    />

                    {/* Live Motion Vector Overlay Badge */}
                    {telemetry.handsDetected > 0 && telemetry.motionVector && telemetry.motionVector.speed > 0.18 && (
                      <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-900/90 border border-sky-400/40 text-[10px] text-sky-300 font-mono shadow-md animate-pulse">
                        {telemetry.motionVector.dx > 0.05 ? <ArrowRight className="w-3 h-3 text-sky-400" /> : null}
                        {telemetry.motionVector.dx < -0.05 ? <ArrowLeft className="w-3 h-3 text-sky-400" /> : null}
                        {telemetry.motionVector.dy < -0.05 ? <ArrowUp className="w-3 h-3 text-sky-400" /> : null}
                        {telemetry.motionVector.dy > 0.05 ? <ArrowDown className="w-3 h-3 text-sky-400" /> : null}
                        <span>{telemetry.motionVector.direction}</span>
                      </div>
                    )}
                  </>
                )}
              </>
            ) : (
              <div className="p-4 flex flex-col items-center justify-center text-center">
                <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-2 text-slate-400">
                  <VideoOff className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-semibold text-slate-200 mb-0.5">Camera Stopped</p>
                <p className="text-[11px] text-slate-500 mb-3">Hardware webcam is released</p>
                <button
                  onClick={() => setHandTrackingEnabled(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-medium text-xs shadow-md shadow-sky-500/20 transition-all active:scale-95"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Start Camera</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Live Diagnostics & Real-Time Motion Bar */}
        <div className="px-3.5 py-2 border-t border-white/10 bg-slate-950/40 text-[11px] text-slate-400 space-y-1">
          {handTrackingEnabled ? (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Activity className="w-3 h-3 text-emerald-400" />
                  <span>{telemetry.fps} fps</span>
                  <span className="text-slate-600">&bull;</span>
                  <span>{telemetry.handsDetected > 0 ? `${telemetry.handsDetected} hand active` : 'No hands seen'}</span>
                </div>

                <div className="flex items-center gap-1">
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                      telemetry.handPosture === 'PINCH'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : telemetry.handPosture === 'TWO_FINGERS'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : telemetry.handPosture === 'POINTING'
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        : telemetry.handPosture === 'OPEN_PALM'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'text-slate-500'
                    }`}
                  >
                    {telemetry.handPosture === 'PINCH'
                      ? '👌 Pinch'
                      : telemetry.handPosture === 'TWO_FINGERS'
                      ? '✌️ 2 Fingers'
                      : telemetry.handPosture === 'POINTING'
                      ? '☝️ Pointing'
                      : telemetry.handPosture === 'OPEN_PALM'
                      ? '✋ Open Hand'
                      : 'Waiting...'}
                  </span>
                </div>
              </div>

              {/* Real-Time Motion Velocity Bar */}
              {telemetry.handsDetected > 0 && telemetry.motionVector && (
                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/5 text-slate-400">
                  <span>Motion: <strong className="text-sky-300">{telemetry.motionVector.direction}</strong></span>
                  <span className="font-mono text-[9px] text-slate-500">
                    Speed: {telemetry.motionVector.speed.toFixed(2)}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between w-full text-[10px] text-slate-500">
              <span>Webcam offline</span>
              <span>Click Start to track</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
