import { MouseEvent, useMemo } from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import apiService from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Favorite } from '../../types';
import { cn } from '../../lib/utils';

export type FavoriteEntityType = 'Destination' | 'Hotel' | 'Restaurant' | 'Tour' | 'Activity' | 'Blog';

const favoriteModelTypes: Record<FavoriteEntityType, string> = {
  Destination: 'App\\Models\\Destination',
  Hotel: 'App\\Models\\Hotel',
  Restaurant: 'App\\Models\\Restaurant',
  Tour: 'App\\Models\\Tour',
  Activity: 'App\\Models\\Activity',
  Blog: 'App\\Models\\Blog',
};

interface FavoriteButtonProps {
  favorableId: string;
  favorableType: FavoriteEntityType;
  label: string;
  variant?: 'floating' | 'inline';
  className?: string;
}

const FavoriteButton = ({
  favorableId,
  favorableType,
  label,
  variant = 'floating',
  className,
}: FavoriteButtonProps) => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const modelType = favoriteModelTypes[favorableType];

  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ['favorites'],
    queryFn: () => apiService.getFavorites(),
    enabled: isAuthenticated,
  });

  const existingFavorite = useMemo(
    () => favorites.find((favorite) => favorite.favorable_id === favorableId && favorite.favorable_type === modelType),
    [favorableId, favorites, modelType]
  );

  const addMutation = useMutation({
    mutationFn: () => apiService.addFavorite(favorableId, modelType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast.success(t('favorite.savedToast'));
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t('favorite.saveFailed'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: () => {
      if (!existingFavorite) {
        throw new Error(t('favorite.notSaved'));
      }

      return apiService.removeFavorite(existingFavorite.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast.success(t('favorite.removedToast'));
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t('favorite.removeFailed'));
    },
  });

  const isSaved = Boolean(existingFavorite);
  const isPending = addMutation.isPending || removeMutation.isPending;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      toast.info(t('favorite.login'));
      navigate('/auth/login');
      return;
    }

    if (isSaved) {
      removeMutation.mutate();
      return;
    }

    addMutation.mutate();
  };

  return (
    <button
      type="button"
      data-testid="favorite-toggle"
      aria-pressed={isSaved}
      aria-label={t('favorite.aria', { action: isSaved ? t('favorite.saved') : t('favorite.save'), label })}
      disabled={isPending}
      onClick={handleClick}
      className={cn(
        'inline-flex shrink-0 items-center justify-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30 disabled:cursor-not-allowed disabled:opacity-60',
        variant === 'floating'
          ? 'absolute left-5 top-5 z-20 h-12 w-12 rounded-2xl border border-white/40 bg-white/90 text-slate-700 shadow-xl backdrop-blur-md hover:-translate-y-0.5 hover:bg-white hover:text-rose-500'
          : 'h-12 gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-black uppercase tracking-widest text-slate-500 shadow-sm hover:border-rose-200 hover:text-rose-500',
        isSaved && 'border-rose-200 bg-rose-50 text-rose-500',
        className
      )}
    >
      <Heart size={18} className={cn('transition-transform duration-300', isSaved && 'fill-current scale-110')} />
      {variant === 'inline' && <span>{isSaved ? t('favorite.saved') : t('favorite.save')}</span>}
    </button>
  );
};

export default FavoriteButton;
