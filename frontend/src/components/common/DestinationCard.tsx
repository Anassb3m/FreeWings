import React from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin } from 'lucide-react';
import { Destination } from '../../types';
import FavoriteButton from './FavoriteButton';
import ResilientImage from './ResilientImage';

interface DestinationCardProps {
  destination: Destination;
  imageLoading?: 'eager' | 'lazy';
}

const DestinationCard: React.FC<DestinationCardProps> = ({ destination, imageLoading = 'lazy' }) => {
  const imageUrl = destination.image_url || destination.image_urls?.[0];

  return (
    <article className="group card-interactive-strong relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-white/70 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70 sm:rounded-[2.5rem]">
      <div className="relative aspect-[4/5] overflow-hidden">
        <Link
          to={`/destinations/${destination.id}`}
          aria-label={`${destination.name}, rated ${destination.rating} out of 5 stars`}
          className="block h-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/40 focus-visible:ring-offset-4"
        >
          <ResilientImage
            src={imageUrl}
            alt={destination.name}
            className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110"
            loading={imageLoading}
            width={500}
            height={625}
            decoding="async"
            fallbackLabel="Place"
            fallbackKicker="Destination"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-80"></div>
        </Link>
        <FavoriteButton favorableId={destination.id} favorableType="Destination" label={destination.name} />
        
        {/* Rating Badge */}
        <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border-white/30 px-3 py-1.5 shadow-xl glass sm:right-6 sm:top-6">
          <Star size={14} className="fill-fw-accent text-fw-accent" />
          <span className="text-xs font-black text-fw-dark-blue">{destination.rating}</span>
        </div>

        {/* Location Badge */}
        {destination.region && (
          <div className="absolute bottom-4 left-4 flex items-center gap-2 text-white drop-shadow-md sm:bottom-6 sm:left-6">
            <div className="rounded-xl bg-fw-green/80 p-2 backdrop-blur-md">
              <MapPin size={14} />
            </div>
            <span className="text-sm font-bold tracking-wide">{destination.region}</span>
          </div>
        )}
      </div>

      <div className="flex flex-grow flex-col p-6 sm:p-8">
        <Link
          to={`/destinations/${destination.id}`}
          className="inline-flex min-h-10 items-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30 focus-visible:ring-offset-4"
        >
          <h3 className="mb-3 text-xl font-black leading-tight tracking-tight text-fw-dark-blue transition-colors duration-300 group-hover:text-fw-green sm:text-2xl">
            {destination.name}
          </h3>
        </Link>
        
        <p className="text-sm text-slate-500 font-medium line-clamp-3 mb-6 leading-relaxed flex-grow">
          {destination.description}
        </p>
        
        <Link
          to={`/destinations/${destination.id}`}
          className="group/btn relative flex w-full items-center justify-between overflow-hidden rounded-2xl bg-slate-50 p-4 transition-all duration-500 group-hover:bg-fw-green dark:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30 focus-visible:ring-offset-4"
        >
          <span className="relative z-10 text-sm font-black text-slate-800 group-hover/btn:text-white transition-colors duration-300 uppercase tracking-widest">
            Discover
          </span>
          <div className="relative z-10 p-2 bg-white rounded-xl shadow-sm group-hover/btn:translate-x-1 transition-transform duration-500">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-fw-green">
              <path d="M1 7H13M13 7L7 1M13 7L7 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </Link>
      </div>
    </article>
  );
};

export default DestinationCard;
