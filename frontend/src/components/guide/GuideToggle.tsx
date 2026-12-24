import React from 'react';
import { useGuide } from '../../context/GuideContext';
import { Sparkles, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export const GuideToggle: React.FC = () => {
  const { isGuideActive, toggleGuide } = useGuide();

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex items-center justify-center">
      <button
        onClick={toggleGuide}
        className={cn(
          "flex items-center gap-2 px-4 py-3 rounded-full font-medium transition-all duration-300 shadow-xl border backdrop-blur-md",
          isGuideActive 
            ? "bg-purple-900/80 text-purple-100 border-purple-500/50 hover:bg-purple-900 hover:border-purple-400" 
            : "bg-slate-900/80 text-slate-200 border-slate-700/50 hover:bg-slate-800 hover:border-slate-600"
        )}
      >
        {isGuideActive ? (
          <>
            <XCircle className="w-5 h-5 text-purple-300" />
            <span>Disable Guide Mode</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <span>Enable Guide Mode</span>
          </>
        )}
      </button>
    </div>
  );
};
