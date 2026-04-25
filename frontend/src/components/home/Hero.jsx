
import { useState } from 'react';
import { Search } from 'lucide-react';

const Hero = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Here we would typically trigger a search action
    console.log('Searching for:', searchTerm);
    // For a real app, we would redirect to the search results page
    // navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
  };

  return (
    <section 
      className="relative bg-cover bg-center h-[calc(100vh-64px)]" 
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1736245728781-f35ba5d072c9?w=1500&auto=format&fit=crop&q=80&ixlib=rb-4.1.0')" }}
    >
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>
      <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">Let The Journey Begins</h1>
        <p className="text-xl text-white max-w-2xl mb-8">
          Find the best destinations, top-rated hotels, and exclusive tour packages all in one place. Your perfect trip is just a few clicks away.
        </p>
        <form 
          onSubmit={handleSubmit}
          className="w-full max-w-md bg-white rounded-full shadow-lg overflow-hidden flex"
        >
          <input
            type="text"
            placeholder="Search destinations, hotels, tours..."
            className="flex-grow px-6 py-3 outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button
            type="submit"
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 transition-colors"
          >
            <Search size={20} />
          </button>
        </form>
      </div>
    </section>
  );
};

export default Hero;
