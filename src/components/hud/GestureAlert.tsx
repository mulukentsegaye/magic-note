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
      }, 900);

      return () => clearTimeout(timer);
    }
  }, [telemetry.activeGesture, telemetry.lastGestureTime, telemetry.lastGestureAction]);

  if (!visible) return null;

  const getIcon = () => {
    switch (gestureType) {
      case 'SWIPE_LEFT':
        return <ArrowLeft className="w-4 h-4 text-sky-400" />;
      case 'SWIPE_RIGHT':
        return <ArrowRight className="w-4 h-4 text-sky-400" />;
      case 'SWIPE_UP':
        return <ArrowUp className="w-4 h-4 text-sky-400" />;
      case 'SWIPE_DOWN':
        return <ArrowDown className="w-4 h-4 text-sky-400" />;
      case 'PINCH_ZOOM_IN':
        return <ZoomIn className="w-4 h-4 text-emerald-400" />;
      case 'PINCH_ZOOM_OUT':
        return <ZoomOut className="w-4 h-4 text-indigo-400" />;
      case 'ORBIT_GRAB':
        return <RotateCw className="w-4 h-4 text-amber-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-sky-400" />;
    }
  };

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none font-sans transition-all duration-300">
      <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/80 border border-white/10 shadow-glass text-slate-200 backdrop-blur-xl text-xs">
        {getIcon()}
        <span className="font-medium text-slate-200">
          {actionText}
        </span>
      </div>
    </div>
  );
};
