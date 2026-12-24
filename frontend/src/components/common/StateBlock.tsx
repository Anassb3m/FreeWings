import { ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Loader2,
  Lock,
  LucideIcon,
  RefreshCw,
  SearchX,
  Sparkles,
  WifiOff,
} from 'lucide-react';

type StateBlockVariant = 'empty' | 'error' | 'loading' | 'offline' | 'success' | 'locked';

interface StateBlockProps {
  variant?: StateBlockVariant;
  icon?: LucideIcon;
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  tips?: string[];
  metaLabel?: string;
  metaValue?: string | null;
  children?: ReactNode;
  className?: string;
}

const variantStyles: Record<StateBlockVariant, { icon: LucideIcon; tone: string; glow: string }> = {
  empty: { icon: SearchX, tone: 'text-slate-500 bg-slate-100', glow: 'bg-slate-200/40' },
  error: { icon: AlertCircle, tone: 'text-rose-600 bg-rose-50', glow: 'bg-rose-200/35' },
  loading: { icon: Loader2, tone: 'text-fw-green bg-emerald-50', glow: 'bg-emerald-200/35' },
  offline: { icon: WifiOff, tone: 'text-amber-700 bg-amber-50', glow: 'bg-amber-200/40' },
  success: { icon: CheckCircle2, tone: 'text-fw-green bg-emerald-50', glow: 'bg-emerald-200/35' },
  locked: { icon: Lock, tone: 'text-fw-dark-blue bg-slate-100', glow: 'bg-slate-200/40' },
};

const StateBlock = ({
  variant = 'empty',
  icon,
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  tips,
  metaLabel,
  metaValue,
  children,
  className = '',
}: StateBlockProps) => {
  const style = variantStyles[variant];
  const Icon = icon ?? style.icon;
  const liveRole = variant === 'error' || variant === 'offline' ? 'alert' : variant === 'loading' ? 'status' : undefined;

  return (
    <section
      className={`relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 p-8 text-center shadow-xl shadow-slate-200/60 backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-none md:p-12 ${className}`}
      role={liveRole}
      aria-live={liveRole ? 'polite' : undefined}
    >
      <div className={`absolute left-1/2 top-0 h-32 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${style.glow}`} />
      <div className="relative mx-auto flex max-w-2xl flex-col items-center">
        <div className={`mb-6 flex h-16 w-16 items-center justify-center rounded-[1.35rem] ${style.tone}`}>
          <Icon
            size={28}
            aria-hidden="true"
            className={variant === 'loading' ? 'animate-spin motion-reduce:animate-none' : ''}
          />
        </div>

        {eyebrow && (
          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.28em] text-slate-400">
            {eyebrow}
          </p>
        )}

        <h2 className="text-2xl font-black tracking-tight text-fw-dark-blue dark:text-white md:text-4xl">
          {title}
        </h2>

        {description && (
          <p className="mt-4 max-w-xl text-sm font-bold leading-relaxed text-slate-500 dark:text-slate-300 md:text-base">
            {description}
          </p>
        )}

        {children && <div className="mt-7 w-full">{children}</div>}

        {tips && tips.length > 0 && (
          <ul className="mt-7 grid w-full max-w-xl gap-3 text-left">
            {tips.map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/75 p-4 text-xs font-bold leading-relaxed text-slate-500 shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-fw-green" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        )}

        {metaLabel && metaValue && (
          <p className="mt-5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:border-white/10 dark:bg-white/5">
            {metaLabel}: <span className="text-slate-600 dark:text-slate-200">{metaValue}</span>
          </p>
        )}

        {(actionLabel || secondaryLabel) && (
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="btn-primary-premium inline-flex items-center justify-center gap-2 !rounded-2xl"
              >
                {variant === 'error' || variant === 'offline' ? <RefreshCw size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                {actionLabel}
              </button>
            )}
            {secondaryLabel && onSecondary && (
              <button
                type="button"
                onClick={onSecondary}
                className="btn-secondary-premium inline-flex items-center justify-center gap-2 !rounded-2xl"
              >
                <Compass size={16} aria-hidden="true" />
                {secondaryLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default StateBlock;
