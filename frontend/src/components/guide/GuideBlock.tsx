import React from 'react';
import { useGuide } from '../../context/GuideContext';
import { Code, Info, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';

interface GuideBlockProps {
  title: string;
  description: string;
  tech?: string[];
  value?: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

export const GuideBlock: React.FC<GuideBlockProps> = ({ 
  title, 
  description, 
  tech = [], 
  value, 
  children,
  position = 'bottom',
  className
}) => {
  const { isGuideActive } = useGuide();

  if (!isGuideActive) return <>{children}</>;

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-4',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-4',
    left: 'right-full top-1/2 -translate-y-1/2 mr-4',
    right: 'left-full top-1/2 -translate-y-1/2 ml-4',
  };

  return (
    <div className={cn("relative group/guide w-full h-full hover:z-[99999]", className)}>
      {/* Wrapped Content with subtle highlight */}
      <div className="relative z-0 border-2 border-transparent transition-colors duration-500 rounded-lg group-hover/guide:border-purple-500/30">
        {children}
        
        {/* Glow effect on hover */}
        <div className="absolute inset-0 bg-purple-500/5 rounded-lg opacity-0 group-hover/guide:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* Guide Tooltip / Card */}
      <div className={`
        absolute z-[99999] w-[340px] opacity-0 pointer-events-none transform scale-95
        group-hover/guide:opacity-100 group-hover/guide:pointer-events-auto group-hover/guide:scale-100 
        transition-all duration-300 ease-out origin-center
        ${positionClasses[position]}
      `}>
        <div className="bg-slate-900/95 backdrop-blur-xl border border-purple-500/30 rounded-xl shadow-2xl p-5 text-slate-200 overflow-hidden relative">
          {/* Decorative background glow */}
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-24 h-24 bg-purple-600/20 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-3 relative z-10">
            <div className="bg-purple-500/20 p-1.5 rounded-md">
              <Info className="w-5 h-5 text-purple-300" />
            </div>
            <h4 className="font-semibold text-lg text-white tracking-tight">{title}</h4>
          </div>
          
          <p className="text-sm text-slate-300 mb-4 leading-relaxed relative z-10 text-left">
            {description}
          </p>

          {(tech.length > 0 || value) && (
            <div className="flex flex-col gap-3 relative z-10">
              {tech.length > 0 && (
                <div className="flex items-start gap-2">
                  <Code className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <div className="flex flex-wrap gap-1.5 text-left">
                    {tech.map((t, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-emerald-900/30 text-emerald-300 border border-emerald-700/30 rounded-md text-xs font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              {value && (
                <div className="flex items-start gap-2 text-left">
                  <Zap className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-200/90 leading-tight">
                    <span className="font-semibold text-amber-300">Value: </span>
                    {value}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
