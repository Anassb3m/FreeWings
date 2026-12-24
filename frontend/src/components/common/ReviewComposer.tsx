import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import apiService from '../../services/api';
import type { CreateReviewPayload } from '../../types';

interface ReviewComposerProps {
  reviewableId: string;
  reviewableType: CreateReviewPayload['reviewable_type'];
  queryKey: unknown[];
  label?: string;
}

const ReviewComposer = ({ reviewableId, reviewableType, queryKey, label }: ReviewComposerProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [comment, setComment] = useState('');

  const reviewMutation = useMutation({
    mutationFn: () => apiService.createReview({
      reviewable_id: reviewableId,
      reviewable_type: reviewableType,
      rating,
      content: comment.trim(),
    }),
    onSuccess: () => {
      setComment('');
      setRating(5);
      setIsOpen(false);
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['userReviews'] });
      toast.success(t('reviewComposer.success'));
    },
    onError: (error: Error) => {
      if (error.message.includes('Only verified guests')) {
        toast.info(t('reviewComposer.verifiedOnly'));
        return;
      }

      toast.error(error.message || t('reviewComposer.failed'));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isAuthenticated) {
      toast.info(t('reviewComposer.login'));
      navigate('/auth/login');
      return;
    }

    if (comment.trim().length < 10) {
      toast.error(t('reviewComposer.tooShort'));
      return;
    }

    reviewMutation.mutate();
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        data-testid="open-public-review-form"
      className="btn-secondary-premium !py-3 !text-[10px] !uppercase"
    >
        {label || t('reviewComposer.defaultLabel')}
      </button>
    );
  }

  return (
    <form
      className="mb-10 rounded-[2rem] border border-slate-100 bg-slate-50 p-6"
      onSubmit={handleSubmit}
      data-testid="public-review-form"
    >
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-fw-green">{t('reviewComposer.eyebrow')}</p>
          <h3 className="text-xl font-black text-fw-dark-blue">{t('reviewComposer.title')}</h3>
          <p className="mt-1 max-w-md text-xs font-bold leading-relaxed text-slate-400">
            {t('reviewComposer.help')}
          </p>
        </div>
        <div className="flex gap-1" aria-label={t('reviewComposer.selectedRating', { rating })}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value as 1 | 2 | 3 | 4 | 5)}
              className="rounded-lg p-1 text-fw-accent transition-transform hover:scale-110"
              aria-label={t('reviewComposer.rate', { rating: value })}
            >
              <Star size={18} className={value <= rating ? 'fill-fw-accent' : 'text-slate-300'} />
            </button>
          ))}
        </div>
      </div>
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        name="comment"
        rows={4}
        minLength={10}
        placeholder={t('reviewComposer.placeholder')}
        className="mb-5 w-full resize-none rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-fw-dark-blue outline-none transition-colors placeholder:text-slate-300 focus:border-fw-green"
        required
      />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          data-testid="public-review-submit"
          disabled={reviewMutation.isPending}
          className="btn-primary-premium !py-3 !px-6 !rounded-xl !text-[10px] disabled:opacity-60"
      >
          {reviewMutation.isPending ? t('reviewComposer.sharing') : t('reviewComposer.submit')}
      </button>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="btn-secondary-premium !py-3 !px-6 !rounded-xl !text-[10px]"
      >
          {t('reviewComposer.cancel')}
      </button>
      </div>
    </form>
  );
};

export default ReviewComposer;
