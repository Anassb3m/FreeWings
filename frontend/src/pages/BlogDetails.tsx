import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, User, Share2 } from 'lucide-react';
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Blog } from '../types';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import { sanitizeHtml } from '../lib/sanitizeHtml';
import ResilientImage from '../components/common/ResilientImage';

const BlogDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  
  const { data: blog, isLoading: loading } = useQuery<Blog | null>({
    queryKey: ['blog', id],
    queryFn: () => id ? apiService.getBlog(id) : null,
    enabled: !!id
  });

  useEffect(() => {
    // Scroll to top when blog changes
    window.scrollTo(0, 0);
  }, [id]);

  const sanitizedContent = useMemo(() => sanitizeHtml(blog?.content), [blog?.content]);

  const handleShare = () => {
    // In a real app, implement actual sharing functionality
    if (navigator.share) {
      navigator
        .share({
          title: blog?.title || '',
          text: blog?.excerpt || '',
          url: window.location.href,
        })
        .then(() => toast.success(t('blog.shared')))
        .catch((error) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          toast.error(t('blog.shareFailed'));
        });
    } else {
      // Fallback for browsers that don't support navigator.share
      navigator.clipboard.writeText(window.location.href);
      toast.success(t('blog.copied'));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6" role="status" aria-live="polite">
        <div className="max-w-3xl text-center">
          <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">Preparing field notes</p>
          <h1 className="text-4xl font-black leading-tight text-fw-dark-blue md:text-6xl">
            Loading the Morocco travel story
          </h1>
          <div className="mx-auto mt-8 h-12 w-12 animate-spin rounded-full border-b-2 border-green-600 motion-reduce:animate-none"></div>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-24">
        <StateBlock
          variant="empty"
          eyebrow="Travel journal"
          title="Blog not found"
          description="The article you are looking for does not exist or has been removed from the FreeWings journal."
        />
      </div>
    );
  }

  const blogImage = blog.image_urls?.[0] || blog.image || blog.imageUrl;
  const authorProfile = typeof blog.author === 'object' && blog.author ? blog.author : null;
  const authorName = authorProfile?.name || (typeof blog.author === 'string' ? blog.author : 'FreeWings');
  const publishDate = blog.publish_date || blog.date;
  const tags = blog.tags ?? [];
  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: blog.title,
    description: blog.excerpt,
    image: blogImage,
    datePublished: publishDate,
    author: {
      '@type': 'Person',
      name: authorName || 'FreeWings',
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <SEOHead
        title={blog.title}
        description={blog.excerpt || blog.content.replace(/<[^>]*>/g, '').slice(0, 155)}
        image={blogImage}
        url={`/blogs/${blog.slug || blog.id}`}
        type="article"
        schema={blogSchema}
      />
      {/* Elite Hero Section */}
      <div className="relative h-[70vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <ResilientImage
          src={blogImage}
          alt={blog.title}
          className="absolute inset-0 w-full h-full object-cover scale-105"
          loading="eager"
          decoding="sync"
          fallbackLabel="Journal"
          fallbackKicker="FreeWings"
        />
        <div className="absolute inset-0 bg-fw-dark-blue/72 backdrop-blur-[2px]"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-slate-950/35"></div>
        
        <div className="relative z-10 w-full max-w-4xl mx-auto px-6 text-center">
          <div className="animate-fade-in">
             <span className="inline-block py-2 px-6 rounded-full glass border-white/20 text-white text-[10px] font-black uppercase tracking-[0.3em] mb-10 shadow-2xl">
              {blog.category}
            </span>
            
            <h1 className="media-readable text-5xl md:text-7xl font-black text-white mb-10 tracking-tight leading-[1.1] drop-shadow-2xl">
              {blog.title}
            </h1>
            
            <div className="media-readable flex flex-wrap justify-center items-center gap-8 text-white font-bold uppercase tracking-widest text-[10px]">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-fw-green" />
                <span>{publishDate}</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-white/30"></div>
              <div className="flex items-center gap-2">
                <User size={14} className="text-fw-green" />
                <span>By {authorName || 'FreeWings'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <section className="max-w-4xl mx-auto px-6 -mt-20 relative z-20">
        {/* Blog Content */}
        <article className="blog-article-card">
          <div className="blog-article-kicker">
            <span>FreeWings Journal</span>
            <span>{blog.category || 'Morocco Field Notes'}</span>
          </div>
          
          <div 
            className="blog-article-content"
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />
          
          <div className="blog-article-footer">
            <div className="flex flex-wrap gap-3">
              {tags.map((tag, index) => (
                <span key={index} className="px-4 py-2 bg-slate-50 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100 hover:border-fw-green hover:text-fw-green transition-all cursor-pointer">
                  #{tag}
                </span>
              ))}
            </div>
            
            <button 
              onClick={handleShare}
              className="btn-secondary-premium !py-3 !px-8 !text-[10px] !uppercase flex items-center gap-3"
            >
              <Share2 size={14} />
              Share Experience
            </button>
          </div>
        </article>
        
        {/* Elite Author Profile */}
        <div className="glass-card p-12 mb-16 group hover:shadow-2xl hover:shadow-emerald-500/5 transition-all duration-700">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-10">
            <div className="relative">
              <div className="absolute -inset-2 bg-gradient-to-tr from-fw-green to-fw-accent rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <ResilientImage
                src={authorProfile?.avatar}
                alt={authorName}
                className="relative w-24 h-24 rounded-full object-cover border-4 border-white shadow-xl" 
                fallbackKicker="Author"
              />
            </div>
            <div className="text-center md:text-left flex-1">
              <span className="text-[10px] font-black text-fw-green uppercase tracking-[0.2em] mb-2 block">The Author</span>
              <h2 className="text-2xl font-black text-fw-dark-blue mb-4">{authorName}</h2>
              <p className="text-slate-500 font-medium leading-relaxed italic">
                "{authorProfile?.bio || 'Curated by the FreeWings editorial desk for travelers exploring Morocco with more context and confidence.'}"
              </p>
            </div>
          </div>
        </div>
        
        {/* Curated Recommendations */}
        {blog.relatedBlogs && blog.relatedBlogs.length > 0 && (
          <div className="space-y-10">
            <div className="flex items-end justify-between px-4">
              <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Curated <span className="text-gradient">Readings</span></h2>
              <button className="text-[10px] font-black uppercase tracking-widest text-fw-green hover:text-fw-dark-blue transition-colors">View Journal</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {blog.relatedBlogs.map((relatedBlog) => (
                <a 
                  key={relatedBlog.id} 
                  href={`/blogs/${relatedBlog.id}`}
                  className="group block"
                >
                  <div className="glass-card !p-0 overflow-hidden h-full flex flex-col hover:shadow-2xl transition-all duration-500">
                    <div className="h-64 overflow-hidden relative">
                      <ResilientImage
                        src={relatedBlog.image}
                        alt={relatedBlog.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                        fallbackLabel="Read"
                        fallbackKicker="Journal"
                      />
                      <div className="absolute inset-0 bg-fw-dark-blue/20 group-hover:bg-transparent transition-colors duration-500"></div>
                    </div>
                    <div className="p-8 flex-1 flex flex-col">
                      <span className="text-[10px] font-black text-fw-green uppercase tracking-widest mb-4 block">{relatedBlog.date}</span>
                      <h3 className="text-xl font-black text-fw-dark-blue group-hover:text-fw-green transition-colors leading-tight mb-4">
                        {relatedBlog.title}
                      </h3>
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mt-auto">By {relatedBlog.author}</p>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default BlogDetails;
