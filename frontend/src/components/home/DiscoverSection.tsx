import { Link } from 'react-router-dom';
import { Building2, Compass, Landmark, Mountain, Palmtree, Utensils, Waves } from 'lucide-react';
import ResilientImage from '../common/ResilientImage';

interface Category {
  id: number;
  name: string;
  Icon: typeof Waves;
  image: string;
  route: string;
  copy: string;
  fallback: string;
}

const categories: Category[] = [
  {
    id: 1,
    name: 'Beach',
    Icon: Waves,
    image: 'https://images.unsplash.com/photo-1471922694854-ff1b63b20054?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8N3x8YmVhY2h8ZW58MHx8MHx8fDA%3D',
    route: '/search?q=coastal&type=activities',
    copy: 'Atlantic surf towns, private coves, and slow coastal tables.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(20,184,166,0.6), transparent 34%), linear-gradient(135deg, #0f766e, #0f172a)'
  },
  {
    id: 2,
    name: 'Mountains',
    Icon: Mountain,
    image: 'https://images.unsplash.com/photo-1494806812796-244fe51b774d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW91bnRhaW5zfGVufDB8fDB8fHww',
    route: '/search?q=mountain&type=activities',
    copy: 'Atlas lodges, guided passes, and village-hosted experiences.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(148,163,184,0.62), transparent 34%), linear-gradient(135deg, #334155, #0f172a)'
  },
  {
    id: 3,
    name: 'Desert',
    Icon: Palmtree,
    image: 'https://images.unsplash.com/photo-1542401886-65d6c61db217?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8RGVzZXJ0fGVufDB8fDB8fHww',
    route: '/search?q=desert&type=tours',
    copy: 'Dune camps, stargazing routes, and verified desert guides.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(251,191,36,0.62), transparent 34%), linear-gradient(135deg, #92400e, #111827)'
  },
  {
    id: 4,
    name: 'City',
    Icon: Building2,
    image: 'https://images.unsplash.com/photo-1693532088390-d278b7cefed0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8Y2l0eSUyMGNhc2FibGFuY2F8ZW58MHx8MHx8fDA%3D',
    route: '/search?q=city&type=destinations',
    copy: 'Medinas, architecture, design hotels, and local-led routes.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(56,189,248,0.6), transparent 34%), linear-gradient(135deg, #075985, #0f172a)'
  },
  {
    id: 5,
    name: 'Culture',
    Icon: Landmark,
    image: 'https://images.unsplash.com/photo-1693532088390-d278b7cefed0?w=900&auto=format&fit=crop&q=75',
    route: '/search?q=culture&type=activities',
    copy: 'Craft studios, heritage walks, music, hammams, and artisans.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(244,114,182,0.58), transparent 34%), radial-gradient(circle at 78% 0%, rgba(16,185,129,0.34), transparent 32%), linear-gradient(135deg, #831843, #0f172a)'
  },
  {
    id: 6,
    name: 'Food',
    Icon: Utensils,
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&auto=format&fit=crop&q=75',
    route: '/search?q=food&type=restaurants',
    copy: 'Rooftop dining, tasting menus, market walks, and cooking tables.',
    fallback: 'radial-gradient(circle at 20% 10%, rgba(251,146,60,0.62), transparent 34%), radial-gradient(circle at 82% 4%, rgba(244,63,94,0.34), transparent 30%), linear-gradient(135deg, #7c2d12, #0f172a)'
  }
];

const DiscoverSection = () => {
  return (
    <section className="elite-section relative overflow-hidden bg-slate-50" aria-labelledby="discover-heading">
      <div className="elite-container">
        <div className="mx-auto mb-12 max-w-3xl text-center sm:mb-16" data-reveal="fade">
          <span className="elite-eyebrow">
            Thematic Journeys
          </span>
          <h2 id="discover-heading" className="elite-heading">
            Discover by <span className="text-gradient">Theme</span>
          </h2>
          <p className="elite-copy mt-6">
            Choose the mood first. FreeWings then narrows Morocco to verified places, hosts, and booking-ready experiences.
          </p>
        </div>
        
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {categories.map((category) => (
            <Link 
              to={category.route}
              key={category.id}
              className="card-interactive group relative min-h-[285px] overflow-hidden rounded-2xl border border-white/70 bg-slate-900 shadow-xl shadow-slate-900/5 sm:min-h-[360px]"
              style={{
                backgroundImage: category.fallback,
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            >
              <ResilientImage
                src={category.image} 
                alt={category.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                loading="eager"
                decoding="async"
                fallbackLabel={category.name}
                fallbackKicker="Theme"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/28 to-slate-950/8 transition-all duration-500 group-hover:from-emerald-950/88"></div>
              
              <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/15 text-white shadow-xl backdrop-blur-md">
                    <category.Icon size={24} />
                  </div>
                  <div className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white/70">
                    Curated
                  </div>
                </div>

                <div>
                  <h3 className="text-2xl font-black tracking-tight text-white transition-transform duration-300 group-hover:translate-x-1 sm:text-3xl">{category.name}</h3>
                  <p className="mt-3 max-w-xs text-sm font-medium leading-6 text-white/68 sm:mt-4">{category.copy}</p>
                  <div className="mt-5 flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.25em] text-white sm:mt-6">
                    Explore
                    <Compass size={16} className="text-fw-green" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
        
        <div className="mt-12 text-center sm:mt-16" data-reveal="fade">
          <Link 
            to="/search"
            className="btn-primary-premium inline-flex items-center"
          >
            Explore All Themes
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className="ml-3">
              <path d="M4 10H16M16 10L11 5M16 10L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DiscoverSection;
