import { useState, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Star, Compass } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Destination } from '../types';
import DestinationCard from '../components/common/DestinationCard';
import { Skeleton } from '../components/ui/skeleton';
import SEOHead from '../components/common/SEOHead';
import ReviewComposer from '../components/common/ReviewComposer';
import FavoriteButton from '../components/common/FavoriteButton';
import StateBlock from '../components/common/StateBlock';
import ResilientImage from '../components/common/ResilientImage';

const DestinationDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  
  const { data: destination, isLoading: loading, isError, error, refetch } = useQuery<Destination>({
    queryKey: ['destination', id],
    queryFn: () => id ? apiService.getDestination(id) : Promise.reject('No ID'),
    enabled: !!id
  });

  const handleImageChange = useCallback((index: number) => {
    setActiveImage(index);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 py-20 px-6">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">Preparing destination</p>
            <h1 className="text-4xl font-black leading-tight text-fw-dark-blue md:text-6xl">
              Loading Morocco's next great escape
            </h1>
          </div>
          <Skeleton className="h-[60vh] w-full rounded-[3rem]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            <div className="lg:col-span-8 space-y-8">
              <Skeleton className="h-12 w-1/2 rounded-xl" />
              <Skeleton className="h-64 w-full rounded-3xl" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-[400px] w-full rounded-[2.5rem]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !destination) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-24">
        <StateBlock
          variant={isError ? 'error' : 'empty'}
          eyebrow="Destination details"
          title={isError ? 'Destination could not load' : 'Place unknown'}
          description={isError && error instanceof Error ? error.message : 'This legendary place has either changed its name or is no longer listed.'}
          actionLabel={isError ? 'Try again' : 'View destinations'}
          onAction={() => {
            if (isError) {
              refetch();
            } else {
              navigate('/destinations');
            }
          }}
        />
      </div>
    );
  }

  const images = destination.image_urls || [];
  const reviews = destination.reviews || [];
  const destinationSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name: destination.name,
    description: destination.description,
    image: images,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: destination.latitude,
      longitude: destination.longitude,
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: destination.rating,
      reviewCount: reviews.length || destination.reviews_count || 0,
      bestRating: 5,
      worstRating: 1,
    },
  };
  
  const activities = (destination.highlights || '')
    .split(',')
    .map((activity) => activity.trim())
    .filter(Boolean)
    .slice(0, 4);
  const destinationActivities = activities.length > 0 ? activities : [
    `${destination.name} cultural walk`,
    'Local host experiences',
    'Market and artisan discovery',
    'Photography-friendly viewpoints',
  ];
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${destination.latitude},${destination.longitude}`;

  return (
    <div className="detail-page-main mobile-safe-bottom">
      <SEOHead
        title={destination.name}
        description={destination.description}
        image={images[0]}
        url={`/destinations/${destination.slug || destination.id}`}
        schema={destinationSchema}
      />
      <div className="detail-hero">
        <ResilientImage
          src={images[activeImage]}
          alt={destination.name}
          width={1200}
          height={800}
          loading="eager"
          decoding="sync"
          className="detail-hero-image"
          fallbackLabel="Place"
          fallbackKicker="Morocco"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
        
        <div className="detail-hero-body">
          <div className="max-w-4xl animate-fade-in">
            <nav className="detail-breadcrumbs">
              <Link to="/" className="hover:text-fw-green transition-colors">Home</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <Link to="/destinations" className="hover:text-fw-green transition-colors">Destinations</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <span className="truncate text-white">{destination.name}</span>
            </nav>
            
            <h1 className="detail-title">
              {destination.name}
            </h1>
            
            <div className="detail-meta-row">
              <div className="flex items-center gap-2">
                <div className="detail-meta-icon text-fw-accent">
                  <Star size={20} className="fill-fw-accent" />
                </div>
                <span className="text-xl">{destination.rating} <span className="text-white/40 text-sm font-medium">Legendary Rating</span></span>
              </div>
              <div className="w-[1px] h-8 bg-white/20"></div>
              <div className="flex items-center gap-3">
                <span className="px-4 py-1.5 glass rounded-full text-xs font-black uppercase tracking-widest border-white/20">
                  {destination.region}
                </span>
                <span className="px-4 py-1.5 glass rounded-full text-xs font-black uppercase tracking-widest border-white/20">
                  {destination.category || 'Cultural Hub'}
                </span>
              </div>
            </div>
            <FavoriteButton
              favorableId={destination.id}
              favorableType="Destination"
              label={destination.name}
              variant="inline"
              className="mt-8 border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white hover:text-rose-500"
            />
          </div>
        </div>
      </div>
      
      <section className="detail-floating-section">
        <div className="max-w-7xl mx-auto">
          
          {images.length > 1 && (
            <div className="detail-gallery-strip">
              {images.map((image, index) => (
                <button 
                  key={index}
                  type="button"
                  aria-label={`Image ${index + 1}`}
                  onClick={() => handleImageChange(index)} 
                  className={`relative flex-shrink-0 w-32 h-24 rounded-2xl overflow-hidden snap-start transition-all duration-500 ${activeImage === index ? 'ring-4 ring-fw-green shadow-2xl scale-110 z-10' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
                >
                  <ResilientImage
                    src={image}
                    alt={`${destination.name} gallery image ${index + 1}`}
                    className="w-full h-full object-cover"
                    decorative
                    fallbackLabel={`0${index + 1}`}
                    fallbackKicker="Gallery"
                  />
                  {activeImage === index && <div className="absolute inset-0 bg-fw-green/10"></div>}
                </button>
              ))}
            </div>
          )}
          
          <div className="detail-layout-grid">
            <div className="lg:col-span-8">
              <div className="detail-panel">
                <h2 className="text-4xl font-black text-fw-dark-blue mb-8 tracking-tight">Experience <span className="text-gradient">The Soul</span> of {destination.name}</h2>
                <div className="prose prose-slate prose-lg max-w-none text-slate-600 font-medium leading-relaxed">
                  <p>{destination.description}</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-12 mt-16 pt-16 border-t border-slate-100">
                  <div>
                    <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-6">Elite Activities</h3>
                    <div className="space-y-4">
                      {destinationActivities.map((activity, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <div className="w-2 h-2 rounded-full bg-fw-green"></div>
                          <span className="text-slate-600 font-bold">{activity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="glass p-8 rounded-3xl border-fw-green/10 bg-emerald-50/50">
                    <h3 className="text-xl font-black text-emerald-900 uppercase tracking-widest mb-6">Climate Insight</h3>
                    <p className="text-emerald-800/80 font-bold leading-relaxed">{destination.climate || 'Mild Mediterranean influence with warm, dry summers and gentle winters.'}</p>
                  </div>
                </div>
              </div>
              
              <div className="detail-panel relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.16),transparent_32%),linear-gradient(135deg,rgba(15,23,42,0.06),rgba(255,255,255,0.4))]" />
                <div className="relative z-10">
                  <div className="mb-8 flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-fw-green shadow-xl">
                      <Compass size={24} />
                    </div>
                    <div>
                      <p className="mb-1 text-[10px] font-black uppercase tracking-[0.3em] text-fw-green">Coordinates</p>
                      <h2 className="text-2xl font-black uppercase tracking-widest text-fw-dark-blue">Map Position</h2>
                    </div>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-3">
                    <div className="rounded-2xl bg-white/70 p-5 shadow-sm">
                      <span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-slate-400">Latitude</span>
                      <p className="font-black text-fw-dark-blue">{destination.latitude}</p>
                    </div>
                    <div className="rounded-2xl bg-white/70 p-5 shadow-sm">
                      <span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-slate-400">Longitude</span>
                      <p className="font-black text-fw-dark-blue">{destination.longitude}</p>
                    </div>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-fw-dark-blue px-5 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-fw-green focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30"
                    >
                      Open Map <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              </div>

              <div className="detail-panel">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between mb-10">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-fw-green mb-2">Traveler Notes</p>
                    <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Community <span className="text-gradient">Reviews</span></h2>
                  </div>
                  <ReviewComposer
                    reviewableId={destination.id}
                    reviewableType={'App\\Models\\Destination'}
                    queryKey={['destination', id]}
                    label="Review Destination"
                  />
                </div>
                <div className="space-y-6">
                  {reviews.length > 0 ? reviews.map((review) => (
                    <div key={review.id} className="glass p-6 rounded-[2rem] border-slate-100">
                      <div className="mb-3 flex items-center justify-between gap-4">
                        <p className="font-black text-fw-dark-blue uppercase tracking-widest text-xs">{review.user_name}</p>
                        <div className="flex gap-1">
                          {[...Array(5)].map((_, index) => (
                            <Star key={index} size={11} className={index < review.rating ? 'text-fw-accent fill-fw-accent' : 'text-slate-200'} />
                          ))}
                        </div>
                      </div>
                      <p className="text-slate-500 font-medium leading-relaxed italic">"{review.comment}"</p>
                    </div>
                  )) : (
                    <div className="rounded-[2rem] border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No destination reviews yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="lg:col-span-4">
              <div className="sticky top-32 space-y-8">
                <div className="glass-card p-10">
                  <h3 className="text-2xl font-black text-fw-dark-blue mb-8 uppercase tracking-widest">Destination Facts</h3>
                  <div className="space-y-8">
                    <div className="pb-6 border-b border-slate-100">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Region</span>
                      <p className="text-fw-dark-blue font-bold">{destination.region}</p>
                    </div>
                    <div className="pb-6 border-b border-slate-100">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Visa Requirements</span>
                      <p className="text-fw-dark-blue font-bold">{destination.visa_requirements || 'Standard Moroccan Tourist Visa'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Top Highlights</span>
                      <p className="text-fw-dark-blue font-bold leading-relaxed">{destination.highlights || 'Stunning architecture, rich culinary heritage, and breathtaking landscapes.'}</p>
                    </div>
                  </div>
                  <Link
                    to={`/search?q=${encodeURIComponent(destination.name)}`}
                    className="btn-secondary-premium mt-10 inline-flex w-full justify-center !py-3 !text-xs !uppercase !tracking-[0.2em]"
                  >
                    Find Matching Experiences
                  </Link>
                </div>
                
                <div className="bg-fw-dark-blue p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-fw-green/10 rounded-full blur-3xl group-hover:bg-fw-green/20 transition-all duration-700"></div>
                  <h3 className="text-2xl font-black text-white mb-4">Plan Your Journey</h3>
                  <p className="text-white/50 text-sm font-bold mb-10 leading-relaxed">Let our travel specialists curate your perfect {destination.name} experience.</p>
                  <Link to="/contact" className="btn-primary-premium inline-flex w-full justify-center !rounded-2xl">
                    Inquire Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Link to={`/search?q=${encodeURIComponent(destination.name)}`} className="mobile-conversion-dock lg:hidden" aria-label={`Find matching experiences in ${destination.name}`}>
        <div className="mobile-booking-dock-grid">
          <div className="mobile-booking-dock-copy">
            <p className="mobile-booking-dock-label">Build trip</p>
            <p className="mobile-booking-dock-total">{destination.name}</p>
            <p className="mobile-booking-dock-meta">Tours, stays, tables, local hosts</p>
          </div>
          <span className="mobile-booking-dock-action">Explore</span>
        </div>
      </Link>
    </div>
  );
};

export default DestinationDetails;
