import { useState, useEffect, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from "sonner";
import { RegisterFormData } from '../types';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, ShieldCheck, ChevronRight, Sparkles, UserCircle } from 'lucide-react';
import SEOHead from '../components/common/SEOHead';
import ResilientImage from '../components/common/ResilientImage';
import { CHEFCHAOUEN_HERO_IMAGE } from '../lib/ux';
import { useTranslation } from 'react-i18next';

const Register = () => {
  const { register } = useAuth();
  const [formData, setFormData] = useState<RegisterFormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'traveler',
    company_name: '',
    professional_type: 'guide'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof RegisterFormData, string>>>({});
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    if (fieldErrors[name as keyof RegisterFormData]) {
      setFieldErrors((current) => ({ ...current, [name]: '' }));
    }
    if (formError) {
      setFormError('');
    }
  };

  const validateForm = () => {
    const nextErrors: Partial<Record<keyof RegisterFormData, string>> = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.name.trim()) nextErrors.name = t('auth.register.errors.name');
    if (!formData.email.trim()) {
      nextErrors.email = t('auth.register.errors.email');
    } else if (!emailPattern.test(formData.email.trim())) {
      nextErrors.email = t('auth.register.errors.emailValid');
    }
    if (!formData.password) {
      nextErrors.password = t('auth.register.errors.password');
    } else if (formData.password.length < 8) {
      nextErrors.password = t('auth.register.errors.passwordLength');
    }
    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = t('auth.register.errors.confirmPassword');
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = t('auth.register.errors.passwordMatch');
    }
    if (formData.role === 'professional') {
      if (!formData.company_name?.trim()) nextErrors.company_name = t('auth.register.errors.company');
      if (!formData.professional_type?.trim()) nextErrors.professional_type = t('auth.register.errors.partnerType');
    }

    return nextErrors;
  };

  const passwordStrength = [
    formData.password.length >= 8,
    /[A-Z]/.test(formData.password),
    /[0-9]/.test(formData.password),
    /[^A-Za-z0-9]/.test(formData.password),
  ].filter(Boolean).length;

  const passwordStrengthLabel = t(`auth.register.strength.${passwordStrength}`);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateForm();
    setFieldErrors(nextErrors);
    setFormError('');

    if (Object.values(nextErrors).some(Boolean)) {
      setFormError(t('auth.register.errors.complete'));
      return;
    }
    
    try {
      setIsLoading(true);
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        password_confirmation: formData.confirmPassword,
        role: formData.role ?? 'traveler',
        ...(formData.role === 'professional' ? {
          company_name: formData.company_name?.trim() || formData.name.trim(),
          professional_type: formData.professional_type || 'guide',
        } : {}),
      });
      toast.success(t('auth.register.success'));
      navigate('/');
    } catch (error) {
      console.error(error);
      setFormError(error instanceof Error ? error.message : t('auth.register.errors.create'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
    <a href="#main-content" className="skip-link">
      {t('auth.register.skip')}
    </a>
    <main id="main-content" tabIndex={-1} className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <SEOHead
        title={t('seo.register.title')}
        description={t('seo.register.description')}
        url="/auth/register"
      />
      {/* Immersive Background */}
      <div className="absolute inset-0 scale-105">
        <ResilientImage
          src={CHEFCHAOUEN_HERO_IMAGE}
          alt="Moroccan account creation background"
          className="h-full w-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="Join"
          fallbackKicker="FreeWings"
          decorative
        />
        <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-fw-dark-blue/80 via-transparent to-fw-green/20"></div>
      </div>

      <div className={`relative z-10 w-full max-w-6xl transition-all duration-1000 ease-out transform ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}>
        <div className="glass-card rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col lg:flex-row border-white/20">
          
          {/* Left Side: Branding & Membership */}
          <div className="lg:w-1/2 p-16 flex flex-col justify-between relative overflow-hidden bg-slate-900">
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
            <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-bl from-fw-green/20 via-transparent to-blue-500/10"></div>
            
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
                {t('auth.register.membership')}
              </span>
              
              <h1 className="text-5xl lg:text-7xl font-black text-white leading-[1.1] tracking-tight mb-8">
                {t('auth.register.heroTitle')} <br />
                <span className="auth-accent-text">{t('auth.register.heroAccent')}</span>
              </h1>
              
              <p className="text-xl text-white/50 font-medium leading-relaxed max-w-md">
                {t('auth.register.heroBody')}
              </p>
            </div>

            <div className="relative z-10 mt-16 pt-8 border-t border-white/5 flex items-center justify-between">
              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-black text-fw-green uppercase tracking-[0.2em]">{t('auth.register.verified')}</p>
                <div className="flex items-center gap-4 text-white/40">
                   <div className="flex gap-1">
                      {[...Array(5)].map((_, i) => <div key={i} className="w-1 h-1 rounded-full bg-fw-green"></div>)}
                   </div>
                   <span className="text-[10px] font-bold uppercase tracking-widest">{t('auth.register.standards')}</span>
                </div>
              </div>
              <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">© 2026 FreeWings</span>
            </div>
          </div>
          
          {/* Right Side: Registration Form */}
          <div className="lg:w-1/2 p-12 sm:p-20 bg-white/80 backdrop-blur-2xl">
            <div className="max-w-md mx-auto">
              <h2 className="text-4xl font-black text-fw-dark-blue tracking-tight mb-2">{t('auth.register.title')}</h2>
              <p className="text-slate-500 font-bold mb-12 uppercase tracking-widest text-[10px]">{t('auth.register.subtitle')}</p>
              {formError && (
                <div
                  id="register-form-error"
                  role="alert"
                  aria-live="assertive"
                  className="mb-8 rounded-2xl border border-rose-100 bg-rose-50 px-5 py-4 text-sm font-bold leading-relaxed text-rose-600"
                >
                  {formError}
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="space-y-6" noValidate aria-describedby={formError ? 'register-form-error' : undefined}>
                <div className="space-y-2">
                  <label htmlFor="name" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                    {t('auth.register.fullName')}
                  </label>
                  <div className="relative group">
                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                    <input
                      type="text"
                      id="name"
                      name="name"
                      className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                      placeholder={t('auth.register.namePlaceholder')}
                      value={formData.name}
                      onChange={handleChange}
                      required
                      autoComplete="name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p id="register-name-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="email" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                    {t('auth.register.email')}
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                    <input
                      type="email"
                      id="email"
                      name="email"
                      className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                      placeholder={t('auth.register.emailPlaceholder')}
                      value={formData.email}
                      onChange={handleChange}
                      required
                      autoComplete="email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="register-email-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.email}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="role" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                    {t('auth.register.accountType')}
                  </label>
                  <div className="relative group">
                    <UserCircle className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                    <select
                      id="role"
                      name="role"
                      className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                      value={formData.role}
                      onChange={handleChange}
                      aria-describedby="role-help"
                    >
                      <option value="traveler">{t('auth.register.traveler')}</option>
                      <option value="professional">{t('auth.register.professional')}</option>
                    </select>
                  </div>
                  <p id="role-help" className="ml-1 text-xs font-semibold text-slate-600">
                    {t('auth.register.roleHelp')}
                  </p>
                </div>

                {formData.role === 'professional' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label htmlFor="company_name" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                        {t('auth.register.companyName')}
                      </label>
                      <div className="relative group">
                        <ShieldCheck className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                        <input
                          type="text"
                          id="company_name"
                          name="company_name"
                          className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                          placeholder={t('auth.register.companyPlaceholder')}
                          value={formData.company_name}
                          onChange={handleChange}
                          required={formData.role === 'professional'}
                          autoComplete="organization"
                          aria-invalid={Boolean(fieldErrors.company_name)}
                          aria-describedby={fieldErrors.company_name ? 'register-company-error' : undefined}
                        />
                      </div>
                      {fieldErrors.company_name && (
                        <p id="register-company-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.company_name}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="professional_type" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                        {t('auth.register.partnerType')}
                      </label>
                      <div className="relative group">
                        <UserCircle className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                        <select
                          id="professional_type"
                          name="professional_type"
                          className="w-full pl-16 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700 appearance-none cursor-pointer"
                          value={formData.professional_type}
                          onChange={handleChange}
                          required={formData.role === 'professional'}
                          aria-invalid={Boolean(fieldErrors.professional_type)}
                          aria-describedby={fieldErrors.professional_type ? 'register-professional-type-error' : undefined}
                        >
                          <option value="guide">{t('auth.register.partnerTypes.guide')}</option>
                          <option value="agency">{t('auth.register.partnerTypes.agency')}</option>
                          <option value="hotel">{t('auth.register.partnerTypes.hotel')}</option>
                          <option value="restaurant">{t('auth.register.partnerTypes.restaurant')}</option>
                        </select>
                      </div>
                      {fieldErrors.professional_type && (
                        <p id="register-professional-type-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.professional_type}</p>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="password" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                    {t('auth.register.password')}
                    </label>
                    <div className="relative group">
                      <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                      <input
                        type="password"
                        id="password"
                        name="password"
                        className="w-full pl-14 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? 'register-password-error' : 'register-password-help'}
                      />
                    </div>
                    {fieldErrors.password ? (
                      <p id="register-password-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.password}</p>
                    ) : (
                      <div id="register-password-help" className="ml-1">
                        <div className="mt-2 flex gap-1" aria-hidden="true">
                          {[0, 1, 2, 3].map((index) => (
                            <span
                              key={index}
                              className={`h-1.5 flex-1 rounded-full ${index < passwordStrength ? 'bg-fw-green' : 'bg-slate-200'}`}
                            />
                          ))}
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-600">
                          {t('auth.register.strength.help', { label: passwordStrengthLabel })}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">
                    {t('auth.register.confirmPassword')}
                    </label>
                    <div className="relative group">
                      <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-fw-green transition-colors" size={20} />
                      <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        className="w-full pl-14 pr-6 py-5 bg-slate-50/50 border border-slate-100 rounded-[1.5rem] outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        aria-describedby={fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined}
                      />
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p id="register-confirm-password-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>
                </div>
                
                <button
                  type="submit"
                  className="btn-primary-premium w-full !py-5 !rounded-2xl shadow-2xl shadow-emerald-500/20 group mt-4"
                  disabled={isLoading}
                  aria-busy={isLoading}
                >
                  {isLoading ? t('auth.register.submitting') : t('auth.register.submit')}
                  <ChevronRight className="group-hover:translate-x-1 transition-transform" size={20} />
                </button>
              </form>
              
              <div className="mt-12 text-center border-t border-slate-100 pt-10">
                <p className="text-sm font-bold text-slate-600">
                  {t('auth.register.already')}{' '}
                  <Link to="/auth/login" className="inline-flex min-h-10 items-center text-fw-green hover:text-emerald-700 transition-colors uppercase tracking-widest text-xs font-black ml-2">
                    {t('auth.register.signIn')}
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

export default Register;
