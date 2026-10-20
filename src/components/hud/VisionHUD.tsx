import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStore } from '../../store/useStore';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HAND_CONNECTIONS } from '../../utils/gestureEngine';
import { Video, VideoOff, X, Activity, RefreshCw, AlertCircle, Eye, EyeOff } from 'lucide-react';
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

  // Auto-reopen widget if user starts camera from elsewhere (e.g. TopHeader)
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

  // Stop webcam stream completely and release hardware access
  const stopCamera = useCallback(() => {
    // 1. Cancel detection animation frame loop
    if (requestAnimRef.current) {
      cancelAnimationFrame(requestAnimRef.current);
      requestAnimRef.current = null;
    }

    // 2. Stop and release all tracks on mediaStreamRef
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

    // 3. Stop and release tracks on video element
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

    // 4. Clear overlay canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }

    // 5. Reset frame timestamps and telemetry
    lastVideoTimeRef.current = -1;
    lastTimestampRef.current = 0;
    updateTelemetry({
      handsDetected: 0,
      activeGesture: 'IDLE',
      handPosture: 'NONE',
      fps: 0,
    });
  }, [updateTelemetry]);

  // Start webcam stream
  const startCamera = useCallback(async () => {
    // Safely terminate any prior stream before opening a new one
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
          ? 'Camera permission denied. Please allow camera access in browser permissions.'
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
            // Draw clean skeleton bones
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;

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
                ctx.fillStyle = '#34d399';
                ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
              } else if (idx === 0) {
                // Wrist
                ctx.fillStyle = '#60a5fa';
                ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
              } else {
                ctx.fillStyle = '#38bdf8';
                ctx.arc(cx, cy, 3, 0, 2 * Math.PI);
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
                ctx.lineWidth = 2.5;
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

  if (isWidgetClosed) return null;

  return (
    <div className="fixed bottom-20 right-6 z-40 flex flex-col font-sans select-none">
      <div className="relative w-64 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-glass overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10 bg-white/5 text-xs">
          <div className="flex items-center gap-2">
            {handTrackingEnabled ? (
              <Video className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VideoOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span className="font-medium text-slate-200">Camera</span>
            <span 
              className={`w-1.5 h-1.5 rounded-full ${
                handTrackingEnabled 
                  ? (modelLoaded ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse') 
                  : 'bg-slate-500'
              }`} 
              title={handTrackingEnabled ? (modelLoaded ? 'Camera Active' : 'Initializing Model...') : 'Camera Stopped'}
            />
          </div>

          <div className="flex items-center gap-1.5">
            {/* Explicit Start / Stop Button in Header */}
            {handTrackingEnabled ? (
              <button
                onClick={() => setHandTrackingEnabled(false)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-medium transition-colors"
                title="Stop camera and release hardware device"
              >
                <VideoOff className="w-3 h-3" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={() => setHandTrackingEnabled(true)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium transition-colors"
                title="Start camera and resume spatial gestures"
              >
                <Video className="w-3 h-3" />
                <span>Start</span>
              </button>
            )}

            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title={isMinimized ? 'Expand Camera View' : 'Minimize View'}
            >
              {isMinimized ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                setHandTrackingEnabled(false);
                setIsWidgetClosed(true);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="Close Camera Widget"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Video & Landmark Canvas OR Stopped State */}
        {!isMinimized && (
          <div className="relative w-full h-40 bg-slate-950 flex items-center justify-center overflow-hidden">
            {handTrackingEnabled ? (
              <>
                {isLoadingModel && (
                  <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 gap-2 text-xs text-slate-300">
                    <RefreshCw className="w-5 h-5 animate-spin text-sky-400" />
                    <span className="text-[11px]">Connecting camera...</span>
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
                    {/* Mirrored Webcam Feed */}
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100 opacity-60"
                    />

                    {/* Clean Landmark Overlay */}
                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    />
                  </>
                )}
              </>
            ) : (
              /* Clearly Displayed Camera Stopped State */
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

        {/* Diagnostics & Posture Bar */}
        <div className="px-3.5 py-2 border-t border-white/10 bg-slate-950/40 text-[11px] text-slate-400 flex items-center justify-between">
          {handTrackingEnabled ? (
            <>
              <div className="flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-emerald-400" />
                <span>{telemetry.fps} fps</span>
                <span className="text-slate-600">&bull;</span>
                <span>{telemetry.handsDetected > 0 ? `${telemetry.handsDetected} hand active` : 'No hands'}</span>
              </div>

              <div>
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${
                  telemetry.handPosture === 'PINCH'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                    : telemetry.handPosture === 'OPEN_PALM'
                    ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                    : 'text-slate-500'
                }`}>
                  {telemetry.handPosture === 'PINCH'
                    ? 'Pinch'
                    : telemetry.handPosture === 'OPEN_PALM'
                    ? 'Palm'
                    : 'Ready'}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full text-[10px] text-slate-500">
              <span>Webcam offline</span>
              <span>Gestures paused</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
