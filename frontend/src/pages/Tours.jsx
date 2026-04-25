import { useState, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import StarRating from '../components/common/StarRating';
import FilterButton from '../components/common/FilterButton';

// Mock data
const mockTours = [
  {
    id: 1,
    name: 'Sahara Desert Adventure',
    rating: 4.9,
    duration: '3 Days',
    groupSize: 'Max 12',
    description: 'Experience the magic of the Sahara with camel treks, desert camping, and stunning star gazing.',
    price: '2,999 MAD',
    imageUrl: 'https://images.unsplash.com/photo-1714577745902-8b7e168dc1e0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzF8fHRvdXJzJTIwbW9yb2Njb3xlbnwwfHwwfHx8MA%3D%3D'
  },
  {
    id: 2,
    name: 'Marrakech Food Tour',
    rating: 4.8,
    duration: '1 Day',
    groupSize: 'Max 8',
    description: 'Taste your way through the vibrant markets and hidden gems of Marrakech\'s food scene.',
    price: '800 MAD',
    imageUrl: 'https://images.unsplash.com/photo-1454388683759-ee76c15fee26?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8aG90ZWxzfGVufDB8fDB8fHww'
  },
  {
    id: 3,
    name: 'Blue City Photography Tour',
    rating: 4.7,
    duration: '2 Days',
    groupSize: 'Max 6',
    description: 'Capture the beauty of Chefchaouen with guidance from a professional photographer.',
    price: '1,500 MAD',
    imageUrl: 'https://media.istockphoto.com/id/502516960/photo/interior-of-lounge-with-bamboo-furniture.jpg?s=612x612&w=0&k=20&c=67ZxvodIhCiEeRh261TYRm1wucceWr3R4QVhh7wESeA='
  },
  {
    id: 4,
    name: 'Atlas Mountains Trek',
    rating: 4.9,
    duration: '4 Days',
    groupSize: 'Max 10',
    description: 'Hike through Berber villages and stunning mountain landscapes with experienced local guides.',
    price: '3,200 MAD',
    imageUrl: 'https://images.unsplash.com/photo-1527960299979-ae13298358b6?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fHRvdXJzJTIwbW9yb2Njb3xlbnwwfHwwfHx8MA%3D%3D'
  },
  {
    id: 5,
    name: 'Coastal Essaouira Escape',
    rating: 4.6,
    duration: '2 Days',
    groupSize: 'Max 8',
    description: 'Explore the charming coastal town, its beaches, and the historic medina with local experts.',
    price: '1,800 MAD',
    imageUrl: 'https://images.unsplash.com/photo-1719084198651-5ac167cb3e6e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Nnx8dG91cnMlMjBtb3JvY2NvfGVufDB8fDB8fHww'
  },
  {
    id: 6,
    name: 'Imperial Cities Tour',
    rating: 4.8,
    duration: '7 Days',
    groupSize: 'Max 15',
    description: 'Visit Fes, Meknes, Rabat, and Marrakech for a comprehensive tour of Morocco\'s imperial past.',
    price: '7,500 MAD',
    imageUrl: 'https://images.unsplash.com/photo-1737210236835-7f27b8b77384?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTl8fHRvdXJzJTIwbW9yb2Njb3xlbnwwfHwwfHx8MA%3D%3D'
  },
  {
    id: 7,
    name: 'Moroccan Cooking Class',
    rating: 4.9,
    duration: '1 Day',
    groupSize: 'Max 8',
    description: 'Learn to prepare traditional Moroccan dishes with a professional chef in a traditional riad.',
    price: '950 MAD',
    imageUrl: 'https://media.istockphoto.com/id/1294325441/photo/saadian-pavilion-menara-gardens-and-atlas-in-marrakech-morocco-africa.webp?a=1&b=1&s=612x612&w=0&k=20&c=dkUJdRSVJa33bFlQRr7hXzaGaPhR5Lp-9xfDgSOvYYM='
  },
  {
    id: 8,
    name: 'Desert Luxury Camp',
    rating: 4.7,
    duration: '2 Days',
    groupSize: 'Max 10',
    description: 'Experience the Sahara in style with luxury tented accommodation, gourmet meals, and desert activities.',
    price: '3,900 MAD',
    imageUrl: 'https://media.istockphoto.com/id/183885690/photo/hotel-veranda.jpg?s=612x612&w=0&k=20&c=DS_AGUSnRMc3_0znJscJWf-NTORCnyEhlfmlvS0wEv4='
  }
];

const Tours = () => {
  const [tours, setTours] = useState([]);
  const [visibleTours, setVisibleTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('most-popular');
  const [searchTerm, setSearchTerm] = useState('');
  
  const itemsPerPage = 4;
  
  useEffect(() => {
    // Simulate API call to fetch tours
    const fetchTours = async () => {
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        setTours(mockTours);
      } catch (error) {
        console.error('Error fetching tours:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchTours();
  }, []);
  
  // Apply filters and search when tours or filters change
  useEffect(() => {
    let filtered = [...tours];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(tour => 
        tour.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        tour.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply sort filter
    switch (activeFilter) {
      case 'least-popular':
        filtered = filtered.reverse();
        break;
      case 'best-rated':
        filtered = filtered.sort((a, b) => b.rating - a.rating);
        break;
      case 'worst-rated':
        filtered = filtered.sort((a, b) => a.rating - b.rating);
        break;
      case 'most-popular':
      default:
        // Keep default order
        break;
    }
    
    // Set initial visible items
    setVisibleTours(filtered.slice(0, itemsPerPage));
  }, [tours, activeFilter, searchTerm]);
  
  // Load more function
  const loadMore = () => {
    const currentlyVisible = visibleTours.length;
    const filtered = getFilteredTours();
    
    setVisibleTours(filtered.slice(0, currentlyVisible + itemsPerPage));
  };
  
  // Get all filtered tours for comparison
  const getFilteredTours = () => {
    let filtered = [...tours];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(tour => 
        tour.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        tour.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply sort filter
    switch (activeFilter) {
      case 'least-popular':
        return filtered.reverse();
      case 'best-rated':
        return filtered.sort((a, b) => b.rating - a.rating);
      case 'worst-rated':
        return filtered.sort((a, b) => a.rating - b.rating);
      case 'most-popular':
      default:
        return filtered;
    }
  };

  return (
    <main>
      <div className="relative bg-cover bg-center h-64" style={{ backgroundImage: "url('https://plus.unsplash.com/premium_photo-1694475081350-ec8e3419b2ef?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NDV8fHRvdXJzJTIwbW9yb2Njb3xlbnwwfHwwfHx8MA%3D%3D')" }}>
        <div className="absolute inset-0 bg-black bg-opacity-30"></div>
        <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
          <h1 className="text-4xl font-bold text-white mb-4">
            Experience Morocco with our carefully crafted tours.
          </h1>
        </div>
      </div>
      
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center mb-6">
            <h2 className="text-2xl font-bold">Tours & Experiences 🧭</h2>
            <div className="ml-4 p-2 bg-gray-200 rounded">
              <ChevronDown size={20} />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 justify-center mb-8">
            <FilterButton 
              active={activeFilter === 'most-popular'} 
              onClick={() => setActiveFilter('most-popular')}
            >
              ✓ Most Popular
            </FilterButton>
            <FilterButton 
              active={activeFilter === 'least-popular'} 
              onClick={() => setActiveFilter('least-popular')}
            >
              Least Popular
            </FilterButton>
            <FilterButton 
              active={activeFilter === 'best-rated'} 
              onClick={() => setActiveFilter('best-rated')}
            >
              Best Rated First
            </FilterButton>
            <FilterButton 
              active={activeFilter === 'worst-rated'} 
              onClick={() => setActiveFilter('worst-rated')}
            >
              Worst Rated First
            </FilterButton>
            
            <div className="flex items-center ml-auto">
              <input
                type="text"
                placeholder="Search tours..."
                className="border border-gray-300 rounded-l-lg px-4 py-2"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button className="bg-green-500 text-white rounded-r-lg px-4 py-2">
                <Search size={16} />
              </button>
            </div>
            
            <button className="flex items-center gap-1 bg-white px-4 py-2 border border-gray-300 rounded-lg">
              Filter <ChevronDown size={16} />
            </button>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {visibleTours.map(tour => (
                  <div key={tour.id} className="destination-card flex flex-col h-full">
                    <div className="relative aspect-video overflow-hidden">
                      <img 
                        src={tour.imageUrl} 
                        alt={tour.name} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded text-sm font-medium">
                        {tour.duration}
                      </div>
                    </div>
                    <div className="p-4 flex flex-col flex-grow">
                      <h3 className="text-xl font-semibold mb-2">{tour.name}</h3>
                      <div className="mb-1">
                        <StarRating rating={tour.rating} />
                      </div>
                      <p className="text-sm text-gray-500 mb-2">{tour.groupSize}</p>
                      <p className="text-sm text-gray-600 mb-4 flex-grow">{tour.description}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="font-semibold">{tour.price}</span>
                      </div>
                      <Link 
                        to={`/tours/${tour.id}`} 
                        className="learn-more-btn w-full text-center"
                      >
                        View Tour
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              
              {visibleTours.length === 0 && (
                <div className="text-center py-12">
                  <h3 className="text-xl font-medium">No tours found</h3>
                  <p className="text-gray-500 mt-2">Try adjusting your search or filters</p>
                </div>
              )}
              
              {visibleTours.length > 0 && visibleTours.length < getFilteredTours().length && (
                <div className="mt-8 flex justify-center">
                  <button 
                    onClick={loadMore}
                    className="bg-green-100 border border-green-500 text-green-700 px-6 py-2 rounded-full hover:bg-green-200 transition-colors"
                  >
                    Load More
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
};

export default Tours;
