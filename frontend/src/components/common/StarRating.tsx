import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: number;
  count?: number;
}

const StarRating: React.FC<StarRatingProps> = ({ rating, maxRating = 5, size = 16, count }) => {
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of ${maxRating} stars${count !== undefined ? `, based on ${count} reviews` : ''}`}
    >
      {[...Array(maxRating)].map((_, index) => (
        <Star
          key={index}
          size={size}
          aria-hidden="true"
          className={
            index < Math.floor(rating)
              ? 'fill-yellow-400 text-yellow-400'
              : 'text-gray-300'
          }
        />
      ))}
      <span className="text-sm font-medium ml-1" aria-hidden="true">{rating.toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-xs text-slate-500" aria-hidden="true">({count})</span>
      )}
    </div>
  );
};

export default StarRating;
