import i18n from '../i18n';

export const CHEFCHAOUEN_HERO_IMAGE =
  'https://unsplash.com/photos/CMmgfHQiYsc/download?force=true&w=2400';

export const CHEFCHAOUEN_HERO_IMAGE_PREVIEW =
  'https://unsplash.com/photos/CMmgfHQiYsc/download?force=true&w=1200';

export function friendlyErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    if (/failed to fetch|network error|load failed/i.test(error.message)) {
      return i18n.t('errors.network');
    }

    if (/unauthori[sz]ed|forbidden|401|403/i.test(error.message)) {
      return i18n.t('errors.unauthorized');
    }

    if (/validation|422/i.test(error.message)) {
      return i18n.t('errors.validation');
    }

    return error.message;
  }

  return fallback;
}

export function errorRequestId(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;

  const candidate = error as { requestId?: unknown; request_id?: unknown; traceId?: unknown; trace_id?: unknown };
  const value = candidate.requestId ?? candidate.request_id ?? candidate.traceId ?? candidate.trace_id;

  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function recoveryTipsForError(error: unknown): string[] {
  if (error instanceof Error && /failed to fetch|network error|load failed/i.test(error.message)) {
    return [
      i18n.t('errors.tips.networkConnection'),
      i18n.t('errors.tips.networkRetry'),
      i18n.t('errors.tips.noDuplicatePayment'),
    ];
  }

  if (error instanceof Error && /unauthori[sz]ed|forbidden|401|403/i.test(error.message)) {
    return [
      i18n.t('errors.tips.signInAgain'),
      i18n.t('errors.tips.refreshSession'),
    ];
  }

  if (error instanceof Error && /validation|422/i.test(error.message)) {
    return [
      i18n.t('errors.tips.reviewFields'),
      i18n.t('errors.tips.keepContext'),
    ];
  }

  return [
    i18n.t('errors.tips.retryFreshData'),
    i18n.t('errors.tips.contactWithReference'),
  ];
}

export const paymentSafetyNoteKeys = [
  'payment.safetyNotes.card',
  'payment.safetyNotes.callbacks',
  'payment.safetyNotes.references',
] as const;
