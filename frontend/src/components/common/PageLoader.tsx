import Logo from './Logo';
import { useTranslation } from 'react-i18next';

export const PageLoader = () => {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <div className="absolute inset-0 rounded-3xl bg-fw-green/20 animate-ping motion-reduce:animate-none" />
          <div className="relative h-20 w-20 rounded-3xl bg-white shadow-2xl shadow-emerald-500/20 flex items-center justify-center">
            <Logo />
          </div>
        </div>

        <div className="flex gap-1">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-2 w-2 rounded-full bg-fw-green animate-bounce motion-reduce:animate-none"
              style={{ animationDelay: `${index * 0.15}s` }}
            />
          ))}
        </div>

        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">
          {t('states.loadingFreeWings')}
        </p>
      </div>
    </div>
  );
};

export default PageLoader;
