import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Search, ShieldCheck, Sparkles } from 'lucide-react';
import ResilientImage from '../common/ResilientImage';
import { CHEFCHAOUEN_HERO_IMAGE } from '../../lib/ux';
import { useTranslation } from 'react-i18next';

const quickSearches = ['Marrakech', 'Chefchaouen', 'Merzouga'];

const proofPoints = [
  { label: 'Partners', value: '100%' },
  { label: 'Rating', value: '4.9' },
  { label: 'Routes', value: '240+' },
];

const Hero = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <section 
      className="elite-shell mobile-safe-bottom relative min-h-[100svh] overflow-hidden pt-24 sm:pt-28 lg:min-h-screen lg:pt-32" 
      aria-label={t('home.hero.aria')}
    >
      <div className="absolute inset-0 z-0 scale-[1.03]">
        <ResilientImage
          src={CHEFCHAOUEN_HERO_IMAGE}
          alt={t('home.hero.imageAlt')}
          className="w-full h-full object-cover"
          width={2070}
          height={1380}
          loading="eager"
          decoding="sync"
          fallbackLabel="Morocco"
          fallbackKicker="FreeWings"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/96 via-slate-950/72 to-slate-950/28"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/34 via-transparent to-background"></div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent"></div>
      </div>

      <div className="elite-container relative z-10 grid min-h-[calc(100svh-7rem)] items-center gap-8 px-5 pb-8 sm:px-6 sm:pb-14 lg:min-h-[calc(100vh-8rem)] lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-8">
        <div className="max-w-3xl" data-reveal="fade">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-[9px] font-black uppercase tracking-[0.2em] text-white shadow-2xl backdrop-blur-md sm:px-4 sm:text-[10px] sm:tracking-[0.28em]">
            <Sparkles size={14} className="text-fw-green" />
            {t('home.hero.eyebrow')}
          </span>
          
          <h1 className="media-readable mt-6 max-w-4xl text-[clamp(2.65rem,13vw,5rem)] font-black leading-[0.92] tracking-tight text-white sm:mt-8 sm:text-6xl lg:text-7xl xl:text-8xl">
            {t('home.hero.title')}
          </h1>
          
          <p className="media-readable mt-6 max-w-2xl text-base font-bold leading-7 text-white sm:mt-8 sm:text-xl sm:leading-8">
            {t('home.hero.body')}
          </p>
          
          <div className="mt-8 w-full max-w-2xl sm:mt-10">
            <form 
              onSubmit={handleSubmit}
              className="elite-panel flex flex-col gap-3 p-2.5 sm:flex-row sm:p-3"
              role="search"
            >
              <div className="relative flex-grow w-full">
                <label htmlFor="search-input" className="sr-only">{t('home.hero.searchLabel')}</label>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-fw-green sm:left-5" size={22} />
                <input
                  id="search-input"
                  type="text"
                  placeholder={t('home.hero.searchPlaceholder')}
                  className="h-14 w-full rounded-xl border border-transparent bg-white pl-12 pr-4 text-base font-bold text-slate-800 outline-none transition focus:border-fw-green/40 focus:bg-white focus:ring-4 focus:ring-fw-green/10 sm:pl-14 sm:pr-5"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn-primary-premium h-14 w-full sm:w-auto"
                aria-label={t('home.hero.searchAction')}
              >
                {t('home.hero.searchAction')}
                <ArrowRight size={18} />
              </button>
            </form>
            
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1 hide-scrollbar sm:mt-6 sm:flex-wrap sm:gap-3">
              {quickSearches.map((city) => (
                <button 
                  key={city}
                  type="button"
                  onClick={() => navigate(`/search?q=${encodeURIComponent(city)}`)}
                  className="elite-chip shrink-0 border-white/20 bg-white/10 text-white/70 backdrop-blur hover:bg-white hover:text-fw-green"
                  aria-label={t('home.hero.quickSearchAria', { city })}
                >
                  #{city}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid max-w-2xl grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/15 bg-white/10 p-1 text-white backdrop-blur-md sm:mt-10">
            {proofPoints.map((point) => (
              <div key={point.label} className="px-2 py-3 text-center sm:px-4 sm:py-4 sm:text-left">
                <p className="text-xl font-black sm:text-2xl">{point.value}</p>
                <p className="mt-1 text-[8px] font-black uppercase tracking-[0.12em] text-white/50 sm:text-[10px] sm:tracking-[0.18em]">
                  {t(`home.hero.proof.${point.label.toLowerCase()}`)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="block" data-reveal="slide-left">
          <div className="elite-panel relative mx-auto max-w-md overflow-hidden p-3 sm:p-4 lg:ml-auto">
            <div className="relative aspect-[1.14/1] overflow-hidden rounded-2xl sm:aspect-[4/5]">
              <ResilientImage
                src={CHEFCHAOUEN_HERO_IMAGE}
                alt="Chefchaouen blue alley selected for FreeWings Morocco travel discovery"
                className="h-full w-full object-cover"
                width={1000}
                height={1250}
                loading="eager"
                decoding="async"
                fallbackLabel="Riad"
                fallbackKicker="Verified Stay"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent"></div>
              <div className="absolute left-4 right-4 top-4 flex items-center justify-between sm:left-6 sm:right-6 sm:top-6">
                <span className="rounded-full bg-white/90 px-3 py-2 text-[9px] font-black uppercase tracking-[0.16em] text-fw-dark-blue sm:px-4 sm:text-[10px] sm:tracking-[0.22em]">
                  {t('home.hero.cardBadge')}
                </span>
                <span className="rounded-full bg-fw-green px-3 py-2 text-xs font-black text-white">4.9</span>
              </div>
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6">
                <p className="media-readable text-2xl font-black text-white sm:text-3xl">{t('home.hero.cardTitle')}</p>
                <p className="media-readable mt-2 text-xs font-bold leading-5 text-white sm:mt-3 sm:text-sm sm:leading-6">
                  {t('home.hero.cardBody')}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3">
              {[
                { key: 'verifiedPartners', label: t('home.hero.signals.verifiedPartners') },
                { key: 'reviewedAfterBookings', label: t('home.hero.signals.reviewedAfterBookings') },
                { key: 'conciergeSupport', label: t('home.hero.signals.conciergeSupport') },
              ].map((item) => (
                <div key={item.key} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700 sm:text-sm">
                  {item.key === 'verifiedPartners' ? (
                    <ShieldCheck size={18} className="text-fw-green" />
                  ) : (
                    <CheckCircle2 size={18} className="text-fw-green" />
                  )}
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mobile-conversion-dock home-mobile-shortcuts lg:hidden" aria-label={t('home.hero.mobileShortcuts')}>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-fw-dark-blue px-3 text-[11px] font-black uppercase tracking-widest text-white"
          >
            <Search size={16} />
            {t('home.hero.searchAction')}
          </button>
          <button
            type="button"
            onClick={() => navigate('/tours')}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-fw-green px-3 text-[11px] font-black uppercase tracking-widest text-white"
          >
            <ArrowRight size={16} />
            {t('nav.tours')}
          </button>
        </div>
      </div>
    </section>
  );
};

export default Hero;
