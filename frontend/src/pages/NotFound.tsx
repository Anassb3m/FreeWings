import { useNavigate } from "react-router-dom";
import { Home, ArrowLeft, Compass } from "lucide-react";
import { useTranslation } from 'react-i18next';
import SEOHead from '../components/common/SEOHead';
import ResilientImage from '../components/common/ResilientImage';

const NotFound = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden">
      <SEOHead
        title={t('notFound.seoTitle')}
        description={t('notFound.seoDescription')}
        url="/404"
      />
      {/* Immersive Background */}
      <div className="absolute inset-0 z-0">
        <ResilientImage
          src="https://images.unsplash.com/photo-1542401886-65d6c61db217?w=2000&auto=format&fit=crop" 
          alt={t('notFound.imageAlt')}
          className="w-full h-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="404"
          fallbackKicker="FreeWings"
        />
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-900/40 to-slate-900"></div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-fw-green/10 rounded-full blur-[120px] animate-pulse motion-reduce:animate-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] animate-pulse motion-reduce:animate-none" style={{ animationDelay: '1s' }}></div>

      <div className="relative z-10 text-center px-6 max-w-2xl animate-fade-in">
        <div className="mb-12 relative inline-block">
          <div className="absolute inset-0 bg-fw-green blur-3xl opacity-20 animate-ping motion-reduce:animate-none"></div>
          <h1 className="text-[12rem] md:text-[18rem] font-black text-white/10 leading-none tracking-tighter select-none">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <Compass size={80} className="text-fw-green animate-spin-slow motion-reduce:animate-none" />
          </div>
        </div>
        
        <h2 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tight leading-tight">
          {t('notFound.title')}
        </h2>
        
        <p className="text-xl text-white/60 mb-16 font-medium leading-relaxed max-w-lg mx-auto">
          {t('notFound.body')}
        </p>
        
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary-premium !px-10 !rounded-2xl w-full sm:w-auto flex items-center justify-center gap-3 group"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            {t('notFound.back')}
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="btn-primary-premium !px-10 !rounded-2xl w-full sm:w-auto flex items-center justify-center gap-3 group shadow-2xl shadow-emerald-500/40"
          >
            <Home size={20} className="group-hover:scale-110 transition-transform" />
            {t('notFound.home')}
          </button>
        </div>

        <div className="mt-24 pt-8 border-t border-white/5">
          <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.5em]">
            {t('notFound.kicker')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
