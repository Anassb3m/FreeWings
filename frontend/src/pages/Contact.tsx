import { useState, FormEvent, ChangeEvent } from 'react';
import { Mail, Phone, MapPin, Send, Facebook, Instagram, Twitter, Clock, MessageSquare } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiService } from '../services/api';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import SEOHead from '../components/common/SEOHead';
import ResilientImage from '../components/common/ResilientImage';
import { CHEFCHAOUEN_HERO_IMAGE } from '../lib/ux';

interface FormData {
  name: string;
  email: string;
  subject: string;
  message: string;
  category: string;
}

const Contact = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    subject: '',
    message: '',
    category: 'general'
  });
  
  const [submitted, setSubmitted] = useState(false);
  const [referenceId, setReferenceId] = useState('');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  const contactMutation = useMutation({
    mutationFn: (data: FormData) => apiService.submitContact(data),
    onSuccess: (response) => {
      setSubmitted(true);
      setReferenceId(response.reference_id);
      setFormError('');
      setFieldErrors({});
      setFormData({ name: '', email: '', subject: '', message: '', category: 'general' });
      toast.success(t('contact.sent'));
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : t('contact.failed');
      setFormError(message);
      toast.error(message);
    }
  });
  
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (fieldErrors[name as keyof FormData]) {
      setFieldErrors((current) => ({ ...current, [name]: '' }));
    }
    if (formError) {
      setFormError('');
    }
  };

  const validateForm = () => {
    const nextErrors: Partial<Record<keyof FormData, string>> = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.name.trim()) nextErrors.name = t('contact.errors.name');
    if (!formData.email.trim()) {
      nextErrors.email = t('contact.errors.emailMissing');
    } else if (!emailPattern.test(formData.email.trim())) {
      nextErrors.email = t('contact.errors.emailInvalid');
    }
    if (!formData.subject.trim()) nextErrors.subject = t('contact.errors.subject');
    if (!formData.category.trim()) nextErrors.category = t('contact.errors.category');
    if (formData.message.trim().length < 20) {
      nextErrors.message = t('contact.errors.message');
    }

    return nextErrors;
  };
  
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateForm();
    setFieldErrors(nextErrors);
    setFormError('');

    if (Object.values(nextErrors).some(Boolean)) {
      setFormError(t('contact.errors.form'));
      return;
    }

    contactMutation.mutate({
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim(),
      message: formData.message.trim(),
    });
  };
  
  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <SEOHead
        title="Contact FreeWings"
        description="Contact the FreeWings concierge team for Morocco travel support, partnership questions, booking help, and custom experience planning."
        url="/contact"
      />
      {/* Elite Hero Section */}
      <div className="relative h-[60vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <ResilientImage
          src={CHEFCHAOUEN_HERO_IMAGE}
          alt="Contact Morocco"
          className="absolute inset-0 w-full h-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="Desk"
          fallbackKicker="Concierge"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-900/60 to-slate-50"></div>
        
        <div className="relative z-10 text-center px-6 max-w-4xl animate-fade-in">
          <span className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-black tracking-[0.3em] uppercase mb-8 shadow-xl">
            <span className="w-2 h-2 rounded-full bg-fw-green animate-pulse"></span>
            Concierge Desk
          </span>
          <h1 className="media-readable text-6xl md:text-8xl font-black text-white mb-8 tracking-tight leading-none drop-shadow-2xl">
            Let's <span className="text-fw-green">Connect</span>
          </h1>
          <p className="media-readable text-xl text-white font-bold leading-relaxed max-w-2xl mx-auto drop-shadow-md">
            Our travel specialists are standing by to help you orchestrate your perfect Moroccan odyssey.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 -mt-20 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          
          {/* Form Section */}
          <div className="lg:col-span-7">
            <div className="glass-card p-12 md:p-16 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-32 h-32 bg-fw-green/5 rounded-full blur-3xl"></div>
              
              <h2 className="text-4xl font-black text-fw-dark-blue mb-8 tracking-tight">Send a <span className="text-gradient">Privé</span> Message</h2>
              
              {submitted && (
                <div className="bg-emerald-50 border border-fw-green/20 text-fw-green px-8 py-6 rounded-[2rem] mb-8 flex items-center animate-fade-in shadow-xl shadow-emerald-500/5" role="status" aria-live="polite">
                  <div className="w-12 h-12 bg-fw-green/10 rounded-2xl flex items-center justify-center mr-6 shrink-0">
                    <Send size={24} className="text-fw-green" />
                  </div>
                  <div>
                    <p className="font-black uppercase tracking-widest text-xs mb-1">Message Received</p>
                    <p className="text-sm font-bold text-slate-500">
                      Our team will reach out within 24 hours{referenceId ? ` using reference ${referenceId}.` : '.'}
                    </p>
                  </div>
                </div>
              )}

              {formError && (
                <div
                  id="contact-form-error"
                  role="alert"
                  aria-live="assertive"
                  className="mb-8 rounded-2xl border border-rose-100 bg-rose-50 px-6 py-4 text-sm font-bold leading-relaxed text-rose-600"
                >
                  {formError}
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="space-y-8" noValidate aria-describedby={formError ? 'contact-form-error' : undefined}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Your Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                      placeholder="e.g. Julianne Moore"
                      required
                      autoComplete="name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                    />
                    {fieldErrors.name && (
                      <p id="contact-name-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.name}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                      placeholder="e.g. julianne@luxury.com"
                      required
                      autoComplete="email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                    />
                    {fieldErrors.email && (
                      <p id="contact-email-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.email}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="subject" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Subject</label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                    placeholder="How can we assist you?"
                    required
                    maxLength={120}
                    aria-invalid={Boolean(fieldErrors.subject)}
                    aria-describedby={fieldErrors.subject ? 'contact-subject-error' : 'contact-subject-help'}
                  />
                  {fieldErrors.subject ? (
                    <p id="contact-subject-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.subject}</p>
                  ) : (
                    <p id="contact-subject-help" className="ml-1 text-xs font-semibold text-slate-400">Keep it short, for example "Private Sahara itinerary".</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="category" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Category</label>
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                    required
                    aria-invalid={Boolean(fieldErrors.category)}
                    aria-describedby={fieldErrors.category ? 'contact-category-error' : 'contact-category-help'}
                  >
                    <option value="general">General</option>
                    <option value="support">Support</option>
                    <option value="business">Business</option>
                    <option value="other">Other</option>
                  </select>
                  {fieldErrors.category ? (
                    <p id="contact-category-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.category}</p>
                  ) : (
                    <p id="contact-category-help" className="ml-1 text-xs font-semibold text-slate-400">Support messages go to the admin priority inbox.</p>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="message" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Message</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows={6}
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700 resize-none"
                    placeholder="Describe your vision or inquiry..."
                    required
                    minLength={20}
                    maxLength={1200}
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? 'contact-message-error' : 'contact-message-help'}
                  />
                  {fieldErrors.message ? (
                    <p id="contact-message-error" className="ml-1 text-xs font-bold text-rose-500">{fieldErrors.message}</p>
                  ) : (
                    <p id="contact-message-help" className="ml-1 text-xs font-semibold text-slate-400">
                      Include dates, group size, booking reference, or partner details if relevant. {formData.message.trim().length}/1200
                    </p>
                  )}
                </div>
                
                <button
                  type="submit"
                  disabled={contactMutation.isPending}
                  aria-busy={contactMutation.isPending}
                  className="btn-primary-premium w-full !py-5 !rounded-2xl shadow-2xl shadow-emerald-500/20 group disabled:opacity-60"
                >
                  <span>{contactMutation.isPending ? 'Sending...' : 'Transmit Inquiry'}</span>
                  <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </button>
              </form>
            </div>
          </div>
          
          {/* Info Section */}
          <div className="lg:col-span-5 space-y-10">
            <div className="glass-card p-12 shadow-xl">
              <h3 className="text-2xl font-black text-fw-dark-blue mb-10 uppercase tracking-widest">Connect Directly</h3>
              
              <div className="space-y-10">
                <div className="flex items-start group">
                  <div className="w-14 h-14 bg-fw-green/10 text-fw-green rounded-2xl flex items-center justify-center shrink-0 mr-6 group-hover:bg-fw-green group-hover:text-white transition-all duration-500">
                    <MapPin size={28} />
                  </div>
                  <div>
                    <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Flagship Bureau</h3>
                    <p className="text-slate-500 font-bold leading-relaxed text-sm">
                      12 Rue Abderrahim Bouabid<br />
                      Quartier Maarif, Casablanca<br />
                      Morocco, 20250
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start group">
                  <div className="w-14 h-14 bg-blue-500/10 text-blue-500 rounded-2xl flex items-center justify-center shrink-0 mr-6 group-hover:bg-blue-500 group-hover:text-white transition-all duration-500">
                    <Phone size={28} />
                  </div>
                  <div>
                    <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Direct Line</h3>
                    <p className="text-slate-500 font-black text-lg">+212 522 00 00 00</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 flex items-center gap-2">
                      <Clock size={12} className="text-fw-green" /> Mon-Fri, 9:00 - 18:00
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start group">
                  <div className="w-14 h-14 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center shrink-0 mr-6 group-hover:bg-amber-500 group-hover:text-white transition-all duration-500">
                    <Mail size={28} />
                  </div>
                  <div>
                    <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Correspondence</h3>
                    <p className="text-slate-500 font-black text-lg">concierge@freewings.ma</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 flex items-center gap-2">
                      <MessageSquare size={12} className="text-fw-green" /> Guaranteed Response
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-12 pt-12 border-t border-slate-100">
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-6 text-center">Elite Socials</h3>
                <div className="flex justify-center space-x-6">
                  <a href="#" className="w-12 h-12 glass rounded-xl flex items-center justify-center text-slate-400 hover:bg-fw-dark-blue hover:text-white transition-all duration-500 shadow-lg border-slate-100" aria-label="Facebook">
                    <Facebook size={20} />
                  </a>
                  <a href="#" className="w-12 h-12 glass rounded-xl flex items-center justify-center text-slate-400 hover:bg-fw-dark-blue hover:text-white transition-all duration-500 shadow-lg border-slate-100" aria-label="Instagram">
                    <Instagram size={20} />
                  </a>
                  <a href="#" className="w-12 h-12 glass rounded-xl flex items-center justify-center text-slate-400 hover:bg-fw-dark-blue hover:text-white transition-all duration-500 shadow-lg border-slate-100" aria-label="Twitter">
                    <Twitter size={20} />
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-fw-dark-blue p-12 rounded-[3rem] shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-fw-green/10 rounded-full blur-3xl group-hover:bg-fw-green/20 transition-all duration-700"></div>
              <h3 className="text-2xl font-black text-white mb-4 tracking-tight">Need Urgent Assist?</h3>
              <p className="text-white/50 text-sm font-bold mb-10 leading-relaxed uppercase tracking-widest">Our 24/7 VIP helpline is available for all active travelers.</p>
              <button type="button" className="w-full py-4 px-6 bg-white text-fw-dark-blue font-black rounded-2xl uppercase tracking-widest text-xs hover:bg-fw-green hover:text-white transition-all duration-500 shadow-xl">
                Access Concierge
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Contact;
