import { Link } from 'react-router-dom';
import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import Logo from '../common/Logo';
import { useTranslation } from 'react-i18next';

const Footer = () => {
  const [email, setEmail] = useState('');
  const { t } = useTranslation();

  const socialLinks = [
    { label: 'Facebook', short: 'FB', href: 'https://www.facebook.com/freewings' },
    { label: 'Instagram', short: 'IG', href: 'https://www.instagram.com/freewings' },
    { label: 'X', short: 'X', href: 'https://x.com/freewings' },
    { label: 'LinkedIn', short: 'LI', href: 'https://www.linkedin.com/company/freewings' },
  ];

  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) {
      toast.error(t('footer.newsletterMissing'));
      return;
    }

    toast.success(t('footer.newsletterSuccess'));
    setEmail('');
  };

  return (
    <footer className="site-footer bg-slate-900 pt-32 pb-12 relative overflow-hidden" role="contentinfo">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-20">
          <div className="col-span-1 lg:col-span-1">
            <div className="mb-8">
              <Logo tone="light" />
            </div>
            <p className="text-white/70 text-sm leading-relaxed mb-10 max-w-xs font-medium">
              {t('footer.brandCopy')}
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('footer.socialAria', { network: social.label })}
                  className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 text-[10px] font-black hover:bg-fw-green hover:text-white hover:border-fw-green transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30"
                >
                  {social.short}
                </a>
              ))}
            </div>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-white font-black uppercase tracking-[0.2em] text-xs">{t('footer.information')}</h2>
            <ul className="space-y-4">
              <li><Link to="/about" className="inline-flex min-h-8 items-center text-sm text-white/70 hover:text-fw-green transition-colors font-bold">{t('footer.story')}</Link></li>
              <li><Link to="/contact" className="inline-flex min-h-8 items-center text-sm text-white/70 hover:text-fw-green transition-colors font-bold">{t('footer.contact')}</Link></li>
              <li><Link to="/booking-conditions" className="inline-flex min-h-8 items-center text-sm text-white/70 hover:text-fw-green transition-colors font-bold">{t('footer.conditions')}</Link></li>
              <li><Link to="/privacy-policy" className="inline-flex min-h-8 items-center text-sm text-white/70 hover:text-fw-green transition-colors font-bold">{t('footer.privacy')}</Link></li>
            </ul>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-white font-black uppercase tracking-[0.2em] text-xs">{t('footer.experiences')}</h2>
            <ul className="space-y-4 text-sm font-bold text-white/70">
              <li><Link to="/search?q=coastal&type=activities" className="inline-flex min-h-8 items-center hover:text-fw-green transition-colors">{t('footer.coastal')}</Link></li>
              <li><Link to="/search?q=adventure&type=tours" className="inline-flex min-h-8 items-center hover:text-fw-green transition-colors">{t('footer.adventures')}</Link></li>
              <li><Link to="/search?q=heritage&type=activities" className="inline-flex min-h-8 items-center hover:text-fw-green transition-colors">{t('footer.heritage')}</Link></li>
              <li><Link to="/search?q=spiritual&type=activities" className="inline-flex min-h-8 items-center hover:text-fw-green transition-colors">{t('footer.spiritual')}</Link></li>
            </ul>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-white font-black uppercase tracking-[0.2em] text-xs">{t('footer.inspired')}</h2>
            <p className="text-white/70 text-xs font-bold leading-relaxed">{t('footer.newsletterCopy')}</p>
            <form className="relative" onSubmit={handleNewsletterSubmit}>
              <input 
                type="email" 
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t('footer.emailPlaceholder')} 
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-6 pr-14 text-white text-sm outline-none focus:border-fw-green/50 transition-all"
                aria-label={t('footer.emailAria')}
              />
              <button
                type="submit"
                aria-label={t('footer.joinAria')}
                className="absolute right-2 top-2 bottom-2 w-10 h-10 bg-fw-green rounded-xl flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30"
              >
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4.16666 10H15.8333M15.8333 10L10.8333 5M15.8333 10L10.8333 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </form>
          </div>
        </div>
        
        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/55">
            © 2024 FreeWings. All rights reserved.
          </p>
          <div className="flex gap-8">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/55">+212 524-123456</span>
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/55">concierge@freewings.ma</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
