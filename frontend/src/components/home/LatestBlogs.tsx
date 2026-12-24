import { Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiService from '../../services/api';
import { Blog } from '../../types';
import { Skeleton } from '../ui/skeleton';
import StateBlock from '../common/StateBlock';
import ResilientImage from '../common/ResilientImage';
import { useTranslation } from 'react-i18next';
import { friendlyErrorMessage, recoveryTipsForError } from '../../lib/ux';

const authorName = (author: Blog['author']): string => {
  if (!author) return 'FreeWings';
  if (typeof author === 'string') return author;

  return author.name || 'FreeWings';
};

const LatestBlogs = () => {
  const { t } = useTranslation();
  const { data: blogs = [], isLoading, isError, error, refetch } = useQuery<Blog[]>({
    queryKey: ['latest-blogs'],
    queryFn: () => apiService.getLatestBlogs(),
  });

  return (
    <section className="relative overflow-hidden bg-white px-5 py-20 sm:px-6 sm:py-28 lg:py-32" aria-labelledby="blog-heading">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end md:gap-8" data-reveal="fade">
          <div>
            <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">
              {t('home.latestBlogs.eyebrow')}
            </span>
            <h2 id="blog-heading" className="text-4xl font-black text-fw-dark-blue tracking-tight leading-tight sm:text-5xl md:text-6xl">
              {t('home.latestBlogs.title')} <span className="text-gradient">{t('home.latestBlogs.titleAccent')}</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base font-medium leading-8 text-slate-500 sm:text-lg">
              {t('home.latestBlogs.copy')}
            </p>
          </div>
          
          <Link to="/blogger" className="btn-secondary-premium group">
            {t('home.latestBlogs.explore')}
            <Newspaper size={18} className="ml-2 group-hover:rotate-12 transition-transform" />
          </Link>
        </div>
        
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-10" data-reveal="fade">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="rounded-2xl bg-slate-50 p-4 sm:rounded-[2.5rem]">
                <Skeleton className="aspect-video rounded-[2rem] mb-6" />
                <Skeleton className="h-6 w-3/4 mb-4" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <StateBlock
            variant="error"
            eyebrow={t('home.latestBlogs.eyebrow')}
            title={t('home.latestBlogs.errorTitle')}
            description={friendlyErrorMessage(error, t('home.latestBlogs.errorDescription'))}
            actionLabel={t('catalog.tryAgain')}
            onAction={() => refetch()}
            tips={recoveryTipsForError(error)}
          />
        ) : blogs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-10">
          {blogs.slice(0, 3).map(blog => {
            const byline = authorName(blog.author);
            const imageUrl = blog.image_url || blog.image_urls?.[0] || blog.imageUrl;

            return (
            <Link 
              key={blog.id} 
              to={`/blogs/${blog.id}`}
              className="group flex flex-col overflow-hidden rounded-2xl bg-slate-50 transition-all duration-700 hover:-translate-y-4 hover:shadow-2xl hover:shadow-slate-200 sm:rounded-[2.5rem]"
            >
              <div className="relative aspect-video overflow-hidden">
                <ResilientImage
                  src={imageUrl} 
                  alt={blog.title}
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                  loading="eager"
                  width={800}
                  height={450}
                  decoding="async"
                  fallbackLabel="Journal"
                  fallbackKicker="Story"
                />
                <div className="absolute left-4 top-4 rounded-full border-white/40 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-fw-dark-blue shadow-lg glass sm:left-6 sm:top-6 sm:px-4 sm:text-[10px]">
                  {blog.category || t('home.latestBlogs.defaultCategory')}
                </div>
              </div>
              
              <div className="flex flex-grow flex-col p-6 sm:p-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-fw-green/10 flex items-center justify-center text-fw-green font-bold text-[10px]">
                    {byline.charAt(0)}
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    {blog.publish_date ? new Date(blog.publish_date).toLocaleDateString() : t('home.latestBlogs.latest')} • {byline}
                  </span>
                </div>
                
                <h3 className="mb-4 text-xl font-black leading-tight text-fw-dark-blue transition-colors duration-300 group-hover:text-fw-green sm:text-2xl">
                  {blog.title}
                </h3>
                
                <p className="text-slate-500 font-medium text-sm line-clamp-3 mb-8 leading-relaxed flex-grow">
                  {blog.excerpt || blog.content}
                </p>
                
                <div className="flex items-center text-fw-green font-black text-xs uppercase tracking-[0.2em] group/link">
                  {t('home.latestBlogs.readArticle')}
                  <div className="ml-3 w-8 h-[2px] bg-fw-green/30 group-hover/link:w-12 transition-all duration-300"></div>
                </div>
              </div>
            </Link>
            );
          })}
          </div>
        ) : (
          <StateBlock
            variant="empty"
            eyebrow={t('home.latestBlogs.emptyEyebrow')}
            title={t('home.latestBlogs.emptyTitle')}
            description={t('home.latestBlogs.emptyDescription')}
            tips={[
              t('home.latestBlogs.emptyTipDestinations'),
              t('home.latestBlogs.emptyTipConcierge'),
            ]}
          />
        )}
      </div>
    </section>
  );
};

export default LatestBlogs;
