import { useState, useEffect, FormEvent } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from "sonner";
import { Lock, Mail, ChevronRight, Sparkles, ShieldCheck } from 'lucide-react';
import SEOHead from '../components/common/SEOHead';
import ResilientImage from '../components/common/ResilientImage';
import { CHEFCHAOUEN_HERO_IMAGE } from '../lib/ux';
import { useTranslation } from 'react-i18next';
import { GuideBlock } from '../components/guide/GuideBlock';

const Login = () => {
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [remember, setRemember] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<'email' | 'password', string>>({
    email: '',
    password: '',
  });
  const { login, isAuthenticated, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  
  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) {
      navigate(getDashboardPath(), { replace: true });
    }
  }, [isAuthenticated, navigate, getDashboardPath]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = {
      email: email.trim() ? '' : t('auth.login.errors.emailRequired'),
      password: password ? '' : t('auth.login.errors.passwordRequired'),
    };
    setFieldErrors(nextErrors);
    setFormError('');
    
    if (nextErrors.email || nextErrors.password) {
      setFormError(t('auth.login.errors.complete'));
      return;
    }
    
    try {
      setIsLoading(true);
      await login(email.trim(), password);
      navigate(getDashboardPath(), { replace: true });
    } catch (error) {
      console.error(error);
      setFormError(error instanceof Error ? error.message : t('auth.login.errors.credentials'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
    <a href="#main-content" className="skip-link">
      {t('auth.login.skip')}
    </a>
    <main id="main-content" tabIndex={-1} className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <SEOHead
        title={t('seo.login.title')}
        description={t('seo.login.description')}
        url="/auth/login"
      />
      {/* Immersive Background */}
      <div className="absolute inset-0 scale-105">
        <ResilientImage
          src={CHEFCHAOUEN_HERO_IMAGE}
          alt="Blue Chefchaouen alley background"
          className="h-full w-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="Access"
          fallbackKicker="FreeWings"
          decorative
        />
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-fw-dark-blue/80 via-transparent to-fw-green/20"></div>
      </div>

      <div className={`relative z-10 w-full max-w-6xl transition-all duration-1000 ease-out transform ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
        <div className="glass-card rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col lg:flex-row border-white/20">
          
          {/* Left Side: Branding & Experience */}
          <div className="lg:w-1/2 p-16 flex flex-col justify-between relative overflow-hidden bg-slate-900">
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-fw-green/20 via-transparent to-blue-500/10"></div>
            
            <div className="relative z-10">
              <Link to="/" className="inline-block mb-16">
                 <div className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-white rounded-2xl p-1.5 flex items-center justify-center shadow-lg shadow-emerald-500/20 transition-transform hover:scale-105">
                       <img src="/logo-transparent.png" alt="FreeWings Logo" className="w-full h-full object-contain" />
                    </div>
                    <span className="text-2xl font-black text-white uppercase tracking-[0.3em]">FreeWings</span>
                 </div>
              </Link>
              
              <span className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-white/10 border border-white/20 text-fw-green text-[10px] font-black tracking-[0.3em] uppercase mb-8">
                <ShieldCheck size={14} />
                {t('auth.login.secureAccess')}
              </span>
              
              <h1 className="text-5xl lg:text-7xl font-black text-white leading-[1.1] tracking-tight mb-8">
                {t('auth.login.heroTitle')} <br />
                <span className="auth-accent-text">{t('auth.login.heroAccent')}</span>
              </h1>
              
              <p className="text-xl text-white/50 font-medium leading-relaxed max-w-md">
                {t('auth.login.heroBody')}
              </p>
            </div>

            <div className="relative z-10 mt-16 pt-8 border-t border-white/5 flex items-center justify-between">
              <div className="flex -space-x-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-900 bg-white text-[10px] font-black text-fw-dark-blue shadow-xl">
                    T{i}
                  </div>
                ))}
                <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-fw-green flex items-center justify-center text-[10px] font-black text-white">
                  +10k
                </div>
              </div>
              <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">© 2026 FreeWings</span>
            </div>
          </div>
          
          {/* Right Side: Authentication Form */}
          <div className="lg:w-1/2 p-12 sm:p-20 bg-white/80 backdrop-blur-2xl">
            <div className="max-w-md mx-auto">
              <h2 className="text-4xl font-black text-fw-dark-blue tracking-tight mb-2">{t('auth.login.title')}</h2>
              <p className="text-slate-500 font-bold mb-12 uppercase tracking-widest text-[10px]">{t('auth.login.subtitle')}</p>
              {formError && (
                <div
                  id="login-form-error"
                  role="alert"
                  aria-live="assertive"
                  className="mb-8 rounded-2xl border border-rose-100 bg-rose-50 px-5 py-4 text-sm font-bold leading-relaxed text-rose-600"
                >
                  {formError}
                </div>
              )}
              
              <GuideBlock
                title="Multi-Layer OWASP Security"
                description="Secure split-screen authentication. Implements bcrypt (cost 12), Laravel Sanctum Bearer tokens, and RBAC via Laravel Policies."
                tech={['Sanctum JWT', 'Bcrypt', 'HTTP Security Headers', 'Rate Limiting']}
                value="Defends against brute-force, XSS, and CSRF. Features dynamic rate limiting (auth: 5 req/min) and EnsureAccountActive middleware to instantly block suspended accounts."
                position="right"
              >
                <form onSubmit={handleSubmit} className="space-y-8" noValidate aria-describedby={formError ? 'login-form-error' : undefined}>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                      {t('auth.login.email')}
                    </label>
                    <div className="relative group">
                      <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                      <input
                        type="email"
                        id="email"
                        className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                        placeholder={t('auth.login.emailPlaceholder')}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors((current) => ({ ...current, email: '' }));
                          }
                        }}
                        required
                        autoComplete="email"
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p id="login-email-error" className="ml-1 text-xs font-bold text-rose-500">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between ml-1">
                      <label htmlFor="password" className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                        {t('auth.login.password')}
                      </label>
                      <Link to="/contact" className="inline-flex min-h-10 items-center text-[10px] font-black text-fw-green hover:text-emerald-700 transition-colors uppercase tracking-widest">
                        {t('auth.login.needHelp')}
                      </Link>
                    </div>
                    <div className="relative group">
                      <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                      <input
                        type="password"
                        id="password"
                        className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            setFieldErrors((current) => ({ ...current, password: '' }));
                          }
                        }}
                        required
                        autoComplete="current-password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? 'login-password-error' : 'login-password-help'}
                      />
                    </div>
                    {fieldErrors.password ? (
                      <p id="login-password-error" className="ml-1 text-xs font-bold text-rose-500">
                        {fieldErrors.password}
                      </p>
                    ) : (
                      <p id="login-password-help" className="ml-1 text-xs font-semibold text-slate-600">
                        {t('auth.login.passwordHelp')}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center pt-2 ml-1">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative flex items-center">
                        <input
                          type="checkbox"
                          id="remember-session"
                          className="peer h-6 w-6 opacity-0 absolute cursor-pointer"
                          checked={remember}
                          onChange={(e) => setRemember(e.target.checked)}
                        />
                        <div className={`h-6 w-6 border-2 rounded-lg transition-all duration-300 ${remember ? 'bg-fw-green border-fw-green' : 'bg-slate-50 border-slate-200'}`}>
                            {remember && <ChevronRight size={16} className="text-white rotate-90 mx-auto mt-0.5" />}
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-600 uppercase tracking-widest group-hover:text-fw-dark-blue transition-colors">{t('auth.login.remember')}</span>
                    </label>
                  </div>
                  
                  <button
                    type="submit"
                    className="btn-primary-premium w-full !py-5 !rounded-2xl shadow-2xl shadow-emerald-500/20 group"
                    disabled={isLoading}
                    aria-busy={isLoading}
                  >
                    {isLoading ? t('auth.login.submitting') : t('auth.login.submit')}
                    <ChevronRight className="group-hover:translate-x-1 transition-transform" size={20} />
                  </button>
                </form>
              </GuideBlock>
              
              <div className="mt-12 text-center">
                <p className="text-sm font-bold text-slate-600">
                  {t('auth.login.newUser')}{' '}
                  <Link to="/auth/register" className="inline-flex min-h-10 items-center text-fw-green hover:text-emerald-700 transition-colors uppercase tracking-widest text-xs font-black ml-2">
                    {t('auth.login.createAccount')}
                  </Link>
                </p>
              </div>
              
            </div>
          </div>
        </div>
      </div>
    </main>
    </>
  );
};

export default Login;
