import { CheckCircle2, Clock, CreditCard, LifeBuoy, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTranslation } from 'react-i18next';

interface BookingTrustPanelProps {
  tone?: 'dark' | 'light';
  settlementLabel?: string;
  title?: string;
  subtitle?: string;
  currentStep?: 'request' | 'confirmation' | 'payment' | 'experience';
}

const BookingTrustPanel = ({
  tone = 'dark',
  settlementLabel,
  title,
  subtitle,
  currentStep = 'request',
}: BookingTrustPanelProps) => {
  const { t } = useTranslation();
  const dark = tone === 'dark';
  const itemClass = dark ? 'text-white/65' : 'text-slate-600';
  const mutedClass = dark ? 'text-white/40' : 'text-slate-400';
  const borderClass = dark ? 'border-white/10' : 'border-slate-100';
  const panelClass = dark ? 'bg-white/[0.03]' : 'bg-slate-50';
  const iconClass = 'text-fw-green';
  const stepOrder = ['request', 'confirmation', 'payment', 'experience'];
  const activeIndex = Math.max(0, stepOrder.indexOf(currentStep));
  const steps = [
    {
      key: 'request',
      label: t('booking.trust.steps.request.label'),
      copy: t('booking.trust.steps.request.copy'),
    },
    {
      key: 'confirmation',
      label: t('booking.trust.steps.confirmation.label'),
      copy: t('booking.trust.steps.confirmation.copy'),
    },
    {
      key: 'payment',
      label: t('booking.trust.steps.payment.label'),
      copy: t('booking.trust.steps.payment.copy'),
    },
    {
      key: 'experience',
      label: t('booking.trust.steps.experience.label'),
      copy: t('booking.trust.steps.experience.copy'),
    },
  ];
  const panelTitle = title ?? t('booking.trust.title');
  const panelSubtitle = subtitle ?? t('booking.trust.subtitle');
  const panelSettlementLabel = settlementLabel ?? t('booking.trust.settlement');

  return (
    <div className={`space-y-5 border-t pt-8 ${borderClass}`} aria-label={t('booking.trust.aria')}>
      <div>
        <p className={`text-[10px] font-black uppercase tracking-[0.22em] ${mutedClass}`}>{panelTitle}</p>
        <p className={`mt-2 text-xs font-bold leading-relaxed ${itemClass}`}>{panelSubtitle}</p>
      </div>

      <ol className="grid grid-cols-2 gap-2" aria-label={t('booking.trust.lifecycleAria')}>
        {steps.map((step, index) => {
          const isReached = index <= activeIndex;
          const isCurrent = index === activeIndex;

          return (
            <li
              key={step.key}
              className={cn(
                'rounded-2xl border p-3 transition-colors',
                borderClass,
                panelClass,
                isReached ? 'border-fw-green/30' : '',
                isCurrent ? 'ring-2 ring-fw-green/20' : ''
              )}
            >
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black',
                    isReached ? 'bg-fw-green text-white' : dark ? 'bg-white/10 text-white/40' : 'bg-white text-slate-300'
                  )}
                >
                  {isReached ? <CheckCircle2 size={13} aria-hidden="true" /> : index + 1}
                </span>
                <span className={cn('text-[10px] font-black uppercase tracking-widest', isReached ? 'text-fw-green' : mutedClass)}>
                  {step.label}
                </span>
              </div>
              <p className={`text-[11px] font-semibold leading-relaxed ${itemClass}`}>{step.copy}</p>
            </li>
          );
        })}
      </ol>

      <div className={`space-y-3 rounded-2xl border p-4 ${borderClass} ${panelClass}`}>
        <div className={`flex items-start gap-3 text-sm font-bold ${itemClass}`}>
          <ShieldCheck size={18} className={iconClass} />
          <span>{t('booking.trust.verified')}</span>
        </div>
        <div className={`flex items-start gap-3 text-sm font-bold ${itemClass}`}>
          <CreditCard size={18} className={iconClass} />
          <span>{panelSettlementLabel}.</span>
        </div>
        <div className={`flex items-start gap-3 text-sm font-bold ${itemClass}`}>
          <Clock size={18} className={iconClass} />
          <span>{t('booking.trust.status')}</span>
        </div>
        <div className={`flex items-start gap-3 text-sm font-bold ${itemClass}`}>
          <LifeBuoy size={18} className={iconClass} />
          <span>{t('booking.trust.support')}</span>
        </div>
      </div>
    </div>
  );
};

export default BookingTrustPanel;
