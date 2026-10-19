import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Sparkles, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

export const GestureAlert: React.FC = () => {
  const { telemetry } = useStore();
  const [visible, setVisible] = useState(false);
  const [actionText, setActionText] = useState('');
  const [gestureType, setGestureType] = useState('');

  useEffect(() => {
    if (telemetry.activeGesture && telemetry.activeGesture !== 'IDLE') {
      setGestureType(telemetry.activeGesture);
      setActionText(telemetry.lastGestureAction || telemetry.activeGesture);
      setVisible(true);

      const timer = setTimeout(() => {
        setVisible(false);
      }, 1100);

      return () => clearTimeout(timer);
    }
  }, [telemetry.activeGesture, telemetry.lastGestureTime, telemetry.lastGestureAction]);

  if (!visible) return null;

  const getIcon = () => {
    switch (gestureType) {
      case 'SWIPE_LEFT':
        return <ArrowLeft className="w-5 h-5 text-cyan-300 animate-pulse" />;
      case 'SWIPE_RIGHT':
        return <ArrowRight className="w-5 h-5 text-cyan-300 animate-pulse" />;
      case 'SWIPE_UP':
        return <ArrowUp className="w-5 h-5 text-cyan-300 animate-pulse" />;
      case 'SWIPE_DOWN':
        return <ArrowDown className="w-5 h-5 text-cyan-300 animate-pulse" />;
      case 'PINCH_ZOOM_IN':
        return <ZoomIn className="w-5 h-5 text-emerald-300 animate-bounce" />;
      case 'PINCH_ZOOM_OUT':
        return <ZoomOut className="w-5 h-5 text-purple-300 animate-bounce" />;
      case 'ORBIT_GRAB':
        return <RotateCw className="w-5 h-5 text-amber-300 animate-spin" />;
      default:
        return <Sparkles className="w-5 h-5 text-cyan-300" />;
    }
  };

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none font-mono animate-bounce">
      <div className="flex items-center gap-3 px-6 py-2.5 rounded-full bg-slate-950/90 border-2 border-cyan-400 shadow-[0_0_35px_rgba(0,243,255,0.6)] text-cyan-100 backdrop-blur-md">
        {getIcon()}
        <span className="text-sm font-bold tracking-widest uppercase text-cyan-200">
          {actionText}
        </span>
        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-[10px] text-cyan-300 border border-cyan-400/30">
          GESTURE EXECUTED
        </span>
      </div>
    </div>
  );
};
