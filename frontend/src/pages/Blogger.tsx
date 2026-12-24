import { useState, useCallback } from 'react';
import { Search, ChevronRight, ChevronLeft, Filter, Calendar, User, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Blog, PaginatedResponse } from '../types';
import SEOHead from '../components/common/SEOHead';
import { Skeleton } from '../components/ui/skeleton';
import StateBlock from '../components/common/StateBlock';
import ResilientImage from '../components/common/ResilientImage';
import { useTranslation } from 'react-i18next';
import { friendlyErrorMessage, recoveryTipsForError } from '../lib/ux';

const regions: string[] = [
  'Marrakech', 'Fes', 'Chefchaouen', 'Casablanca', 'Sahara Desert', 'Atlas Mountains', 'Coastal Morocco'
];

const experiences: string[] = [
  'Culture & History', 'Food & Drink', 'Adventure', 'Relaxation & Wellness', 'Shopping', 'Nature & Outdoors'
];

const travelTypes: string[] = [
  'Luxury Travel', 'Budget Travel', 'Family Travel', 'Solo Travel', 'Road Trips'
];

const Blogger = () => {
  const { t } = useTranslation();
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { data: response, isLoading: loading, isError, error, refetch } = useQuery<PaginatedResponse<Blog>>({
    queryKey: ['blogs'],
    queryFn: () => apiService.getBlogs()
  });

  const blogs = response?.data ?? [];
  const popularBlogs = blogs.slice(0, 3);

  const filteredBlogs = blogs.filter(blog => 
    blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    blog.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 pb-20">
      <SEOHead
        title="Morocco Travel Journal"
        description="Read FreeWings travel stories, Morocco itineraries, local guides, food recommendations, and cultural insight for better trip planning."
        url="/blogger"
      />
      {/* Elite Hero Section */}
      <div className="relative h-[60vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <ResilientImage
          src="https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?w=2000&auto=format&fit=crop" 
          alt="Moroccan Journal"
          className="absolute inset-0 w-full h-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="Journal"
          fallbackKicker="Morocco"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-900/60 to-slate-50"></div>
        
        <div className="relative z-10 text-center px-6 max-w-4xl animate-fade-in">
          <span className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-black tracking-[0.3em] uppercase mb-8 shadow-xl">
            <span className="w-2 h-2 rounded-full bg-fw-green animate-pulse"></span>
            Travel Chronicles
          </span>
          <h1 className="media-readable text-6xl md:text-8xl font-black text-white mb-8 tracking-tight leading-none drop-shadow-2xl">
            The <span className="text-fw-green">Journal</span>
          </h1>
          <p className="media-readable text-xl text-white font-bold leading-relaxed max-w-2xl mx-auto drop-shadow-md">
            Uncovering the soul of Morocco through authentic stories, local secrets, and curated travel insights.
          </p>
        </div>
      </div>
      
      <section className="px-6 lg:px-8 -mt-20 relative z-20" aria-labelledby="popular-blogs-heading">
        <div className="max-w-7xl mx-auto">
          
          {/* Elite Search & Filter Bar */}
          <div className="glass-card p-4 md:p-6 mb-16 flex flex-col lg:flex-row items-center gap-6 shadow-2xl border-white/40">
            <div className="relative flex-grow w-full group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-fw-green transition-colors" size={20} />
              <input
                id="blog-search"
                aria-label="Search journal articles"
                type="text"
                placeholder="Search the chronicles..."
                className="w-full h-16 pl-16 pr-6 rounded-2xl bg-slate-50/50 border border-slate-100 outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button 
              onClick={() => setFilterOpen(!filterOpen)}
              className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${filterOpen ? 'bg-fw-dark-blue text-white' : 'bg-white text-slate-400 border border-slate-100 hover:text-slate-600'}`}
            >
              <Filter size={16} />
              Filters
            </button>
          </div>

          {filterOpen && (
            <div className="glass-card p-10 mb-16 grid grid-cols-1 md:grid-cols-3 gap-12 animate-fade-in">
              <div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-fw-green"></span>
                  By Region
                </h3>
                <div className="flex flex-wrap gap-2">
                  {regions.map(region => (
                    <button key={region} type="button" className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500 hover:bg-fw-green hover:text-white hover:border-fw-green transition-all uppercase tracking-widest">
                      {region}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-fw-green"></span>
                  Experience
                </h3>
                <div className="flex flex-wrap gap-2">
                  {experiences.map(exp => (
                    <button key={exp} type="button" className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500 hover:bg-fw-green hover:text-white hover:border-fw-green transition-all uppercase tracking-widest">
                      {exp}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-fw-green"></span>
                  Travel Type
                </h3>
                <div className="flex flex-wrap gap-2">
                  {travelTypes.map(type => (
                    <button key={type} type="button" className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500 hover:bg-fw-green hover:text-white hover:border-fw-green transition-all uppercase tracking-widest">
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <div className="mb-20">
            <div className="flex items-end justify-between mb-12">
              <div>
                <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">Recommended Readings</span>
                <h2 id="popular-blogs-heading" className="text-5xl font-black text-fw-dark-blue tracking-tight">Trending <span className="text-gradient">Chronicles</span></h2>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <div key={i} className="glass-card p-4 space-y-6">
                    <Skeleton className="aspect-video w-full rounded-[2rem]" />
                    <div className="space-y-3 px-2">
                      <Skeleton className="h-6 w-3/4 rounded-lg" />
                      <Skeleton className="h-4 w-full rounded-lg" />
                    </div>
                  </div>
                ))
              ) : isError ? (
                <div className="md:col-span-3">
                  <StateBlock
                    variant="error"
                    eyebrow={t('blog.index.journalEyebrow')}
                    title={t('blog.index.featuredErrorTitle')}
                    description={friendlyErrorMessage(error, t('blog.index.featuredErrorDescription'))}
                    actionLabel={t('catalog.tryAgain')}
                    onAction={() => refetch()}
                    tips={recoveryTipsForError(error)}
                  />
                </div>
              ) : popularBlogs.length > 0 ? (
                popularBlogs.map(blog => (
                  <Link 
                    key={blog.id}
                    to={`/blogs/${blog.id}`} 
                    className="group relative bg-white rounded-[3rem] overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-700 hover:-translate-y-4 flex flex-col h-[500px]"
                  >
                    <div className="absolute inset-0">
                      <ResilientImage
                        src={blog.image_urls?.[0] || blog.imageUrl}
                        alt={blog.title} 
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                        loading="lazy"
                        fallbackLabel="Journal"
                        fallbackKicker="Story"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-fw-dark-blue via-fw-dark-blue/20 to-transparent group-hover:from-fw-green/80 transition-all duration-700"></div>
                    </div>

                    <div className="relative z-10 p-10 mt-auto">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="glass py-1.5 px-4 rounded-full text-[10px] font-black uppercase tracking-widest text-white border-white/20">
                          {blog.category || 'Travel'}
                        </div>
                      </div>
                      <h3 className="text-3xl font-black text-white mb-4 leading-tight group-hover:translate-x-2 transition-transform duration-500">
                        {blog.title}
                      </h3>
                      <div className="flex items-center gap-4 text-white/60 text-[10px] font-bold uppercase tracking-widest">
                        <span className="flex items-center gap-1.5"><Calendar size={12} className="text-fw-green" /> May 2024</span>
                        <span className="w-1 h-1 rounded-full bg-white/20"></span>
                        <span className="flex items-center gap-1.5"><User size={12} className="text-fw-green" /> Admin</span>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="md:col-span-3">
                  <StateBlock
                    variant="empty"
                    eyebrow={t('blog.index.journalEyebrow')}
                    title={t('blog.index.noFeaturedTitle')}
                    description={t('blog.index.noFeaturedDescription')}
                    tips={[
                      t('blog.index.noFeaturedTipSearch'),
                      t('blog.index.noFeaturedTipDashboard'),
                    ]}
                  />
                </div>
              )}
            </div>
          </div>
          
          <div className="pt-20 border-t border-slate-200">
            <div className="flex items-end justify-between mb-16">
              <div>
                <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">Archive</span>
                <h2 id="all-blogs-heading" className="text-5xl font-black text-fw-dark-blue tracking-tight">Full <span className="text-gradient">Collection</span></h2>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="glass-card p-6 flex gap-8">
                    <Skeleton className="w-48 h-48 rounded-3xl" />
                    <div className="flex-1 space-y-4 py-4">
                      <Skeleton className="h-8 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))
              ) : isError ? (
                <div className="md:col-span-2">
                  <StateBlock
                    variant="error"
                    eyebrow={t('blog.index.archiveEyebrow')}
                    title={t('blog.index.archiveErrorTitle')}
                    description={friendlyErrorMessage(error, t('blog.index.archiveErrorDescription'))}
                    actionLabel={t('catalog.tryAgain')}
                    onAction={() => refetch()}
                    tips={recoveryTipsForError(error)}
                  />
                </div>
              ) : (
                filteredBlogs.map(blog => (
                  <Link 
                    key={blog.id} 
                    to={`/blogs/${blog.id}`}
                    className="group bg-white p-6 rounded-[2.5rem] shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border border-slate-50 flex flex-col sm:flex-row gap-8 items-center"
                  >
                    <div className="w-full sm:w-48 h-48 rounded-[2rem] overflow-hidden shrink-0">
                      <ResilientImage
                        src={blog.image_urls?.[0] || blog.imageUrl}
                        alt={blog.title} 
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                        loading="lazy"
                        fallbackLabel="Read"
                        fallbackKicker="Journal"
                      />
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-fw-green font-black uppercase tracking-[0.2em] text-[10px]">Lifestyle</span>
                        <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                        <span className="text-slate-400 font-bold text-[10px]">5 Min Read</span>
                      </div>
                      <h3 className="text-2xl font-black text-fw-dark-blue mb-4 group-hover:text-fw-green transition-colors duration-300 leading-tight">
                        {blog.title}
                      </h3>
                      <p className="text-slate-500 font-medium text-sm line-clamp-2 mb-6 leading-relaxed">
                        {blog.content}
                      </p>
                      <div className="flex items-center text-fw-dark-blue font-black text-[10px] uppercase tracking-[0.2em] group/link">
                        Read Discovery
                        <div className="ml-3 w-8 h-[2px] bg-fw-green/30 group-hover/link:w-12 transition-all duration-300"></div>
                        <ChevronRight size={14} className="ml-1 text-fw-green group-hover/link:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>

            {filteredBlogs.length === 0 && !loading && !isError && (
              <StateBlock
                variant="empty"
                eyebrow={t('blog.index.noMatchesEyebrow')}
                title={t('blog.index.noMatchesTitle')}
                description={t('blog.index.noMatchesDescription')}
                secondaryLabel={searchTerm ? t('catalog.clearSearch') : undefined}
                onSecondary={searchTerm ? () => setSearchTerm('') : undefined}
                tips={[
                  t('blog.index.noMatchesTipRegion'),
                  t('blog.index.noMatchesTipCategory'),
                ]}
                className="py-20"
              />
            )}
            
            <div className="mt-20 flex justify-center">
              <div className="flex items-center gap-4">
                <button type="button" aria-label="Previous" disabled className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-300 cursor-not-allowed">
                  <ChevronLeft size={24} />
                </button>
                <div className="flex gap-2">
                  <button type="button" className="w-14 h-14 rounded-2xl bg-fw-dark-blue text-white font-black shadow-xl">1</button>
                  <button type="button" className="w-14 h-14 rounded-2xl bg-white border border-slate-100 text-slate-400 font-black hover:bg-slate-50 transition-all">2</button>
                </div>
                <button type="button" aria-label="Next" className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-fw-dark-blue hover:bg-fw-green hover:text-white hover:border-fw-green transition-all shadow-lg hover:shadow-fw-green/20">
                  <ChevronRight size={24} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Blogger;
