import { Users, Globe, Leaf, Star, Heart, Award, Compass, Shield } from 'lucide-react';
import SEOHead from '../components/common/SEOHead';
import ResilientImage from '../components/common/ResilientImage';

const visionaries = [
  { name: 'Anass Benameur', role: 'Co-Founder & Backend Engineering', initials: 'AB' },
  { name: 'Oumaima Bakkali', role: 'Co-Founder & Frontend Experience', initials: 'OB' },
];

const About = () => {
  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 pb-20">
      <SEOHead
        title="About FreeWings"
        description="Learn how FreeWings curates trusted Moroccan travel experiences by combining verified local partners, hospitality standards, and cultural expertise."
        url="/about"
      />
      {/* Elite Hero Section */}
      <div className="relative h-[60vh] min-h-[500px] flex items-center justify-center overflow-hidden">
        <ResilientImage
          src="https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=2000&auto=format&fit=crop" 
          alt="Moroccan Architecture"
          className="absolute inset-0 w-full h-full object-cover"
          loading="eager"
          decoding="sync"
          fallbackLabel="Story"
          fallbackKicker="FreeWings"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-900/60 to-slate-50"></div>
        
        <div className="relative z-10 text-center px-6 max-w-4xl animate-fade-in">
          <span className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-black tracking-[0.3em] uppercase mb-8 shadow-xl">
            <span className="w-2 h-2 rounded-full bg-fw-green animate-pulse"></span>
            Our Odyssey
          </span>
          <h1 className="media-readable text-6xl md:text-8xl font-black text-white mb-8 tracking-tight leading-none drop-shadow-2xl">
            The <span className="text-fw-green">FreeWings</span> Spirit
          </h1>
          <p className="media-readable text-xl text-white font-bold leading-relaxed max-w-2xl mx-auto drop-shadow-md">
            Pioneering a new era of Moroccan hospitality by bridging the gap between ancient traditions and modern luxury.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 -mt-20 relative z-20">
        <div className="glass-card p-12 md:p-20 mb-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-fw-green/5 rounded-full blur-[100px] -mr-64 -mt-64"></div>
          
          <div className="relative z-10 grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">Our Essence</span>
              <h2 className="text-4xl md:text-5xl font-black text-fw-dark-blue mb-8 tracking-tight leading-tight">Authenticity In Every <span className="text-gradient">Whisper</span></h2>
              <div className="prose prose-slate prose-lg max-w-none text-slate-600 font-medium leading-relaxed">
                <p className="mb-6">
                  FreeWings emerged from a simple realization: Morocco's true beauty isn't just in its famous monuments, but in the untold stories of its people, the hidden courtyards of its riads, and the silent majesty of its landscapes.
                </p>
                <p>
                  We are more than a travel platform; we are architects of memories. By combining deep local expertise with a commitment to excellence, we curate experiences that resonate with the soul of the modern traveler seeking depth, luxury, and genuine connection.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="glass p-8 rounded-[2.5rem] border-slate-100 flex flex-col items-center text-center hover-lift bg-white/40">
                <div className="w-16 h-16 bg-fw-green/10 rounded-2xl flex items-center justify-center mb-6">
                  <Globe className="text-fw-green" size={32} />
                </div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Heritage</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Preserving History</p>
              </div>
              <div className="glass p-8 rounded-[2.5rem] border-slate-100 flex flex-col items-center text-center hover-lift mt-12 bg-white/40">
                <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6">
                  <Shield className="text-blue-500" size={32} />
                </div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Trust</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Vetted Excellence</p>
              </div>
              <div className="glass p-8 rounded-[2.5rem] border-slate-100 flex flex-col items-center text-center hover-lift bg-white/40">
                <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mb-6">
                  <Award className="text-amber-500" size={32} />
                </div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Quality</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Premium Standards</p>
              </div>
              <div className="glass p-8 rounded-[2.5rem] border-slate-100 flex flex-col items-center text-center hover-lift mt-12 bg-white/40">
                <div className="w-16 h-16 bg-rose-500/10 rounded-2xl flex items-center justify-center mb-6">
                  <Heart className="text-rose-500" size={32} />
                </div>
                <h3 className="font-black text-fw-dark-blue uppercase tracking-widest text-xs mb-2">Passion</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Curated with Love</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-10 mb-32">
          <div className="about-principle-card p-12 hover-lift group">
             <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mb-8 group-hover:bg-fw-green transition-colors duration-500">
               <Compass size={32} />
             </div>
             <h3 className="text-2xl font-black text-fw-dark-blue mb-4 uppercase tracking-widest">Our Vision</h3>
             <p className="text-slate-500 font-medium leading-relaxed">
               To be the global benchmark for Moroccan travel, where every journey is a seamless blend of discovery and luxury.
             </p>
          </div>
          <div className="about-principle-card-dark p-12 hover-lift group">
             <div className="w-16 h-16 bg-fw-green text-white rounded-2xl flex items-center justify-center mb-8">
               <Leaf size={32} />
             </div>
             <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-widest">Sustainability</h3>
             <p className="text-white/60 font-medium leading-relaxed">
               Committed to responsible tourism that empowers local artisans and preserves the delicate ecosystems of our deserts and mountains.
             </p>
          </div>
          <div className="about-principle-card p-12 hover-lift group">
             <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mb-8 group-hover:bg-fw-green transition-colors duration-500">
               <Users size={32} />
             </div>
             <h3 className="text-2xl font-black text-fw-dark-blue mb-4 uppercase tracking-widest">Community</h3>
             <p className="text-slate-500 font-medium leading-relaxed">
               Building a global family of travelers and local partners united by a shared love for the Moroccan way of life.
             </p>
          </div>
        </div>

        <div className="text-center">
          <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">The Guardians</span>
          <h2 className="text-5xl font-black text-fw-dark-blue mb-20 tracking-tight leading-tight">Our <span className="text-gradient">Visionaries</span></h2>
          
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-12 md:grid-cols-2">
            {visionaries.map((member) => (
              <div key={member.name} className="group flex flex-col items-center">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-fw-green blur-2xl opacity-0 group-hover:opacity-20 transition-all duration-700"></div>
                  <div className="w-48 h-64 rounded-[3rem] overflow-hidden transition-all duration-700 shadow-2xl relative z-10 border-4 border-white bg-fw-dark-blue flex flex-col items-center justify-center">
                    <div className="absolute inset-x-0 top-0 h-24 bg-fw-green/20"></div>
                    <div className="relative w-24 h-24 rounded-[2rem] bg-white text-fw-dark-blue flex items-center justify-center text-3xl font-black tracking-widest shadow-xl group-hover:scale-110 transition-transform duration-700">
                      {member.initials}
                    </div>
                    <div className="relative mt-8 w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-white">
                      <Users size={28} />
                    </div>
                  </div>
                  <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-fw-dark-blue rounded-2xl flex items-center justify-center text-white shadow-xl z-20 group-hover:bg-fw-green transition-colors duration-500">
                    <Star size={20} className="fill-white" />
                  </div>
                </div>
                <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-2 group-hover:text-fw-green transition-colors">{member.name}</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
