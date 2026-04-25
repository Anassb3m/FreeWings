import { useState, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import StarRating from '../components/common/StarRating';
import FilterButton from '../components/common/FilterButton';

// Mock data
const mockHotels = [
  {
    id: 1,
    name: 'Riad Tazi',
    rating: 4.8,
    price: '490 MAD',
    description: 'Traditional riad in the heart of Marrakech with authentic Moroccan decor and a beautiful courtyard.',
    imageUrl: 'https://images.unsplash.com/photo-1570135460243-84a775827316?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Nnx8aG90ZWxzJTIwbWFyb2N8ZW58MHx8MHx8fDA%3D'
  },
  {
    id: 2,
    name: 'Desert Luxury Camp',
    rating: 4.9,
    price: '750 MAD',
    description: 'Luxury tents in the Sahara desert offering comfort with an authentic desert experience.',
    imageUrl: 'https://images.unsplash.com/photo-1677836157562-5e24481b6b69?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8ZGVzZXJ0JTIwbHV4dXJ5JTIwY2FtcHxlbnwwfHwwfHx8MA%3D%3D'
  },
  {
    id: 3,
    name: 'Blue Pearl Hotel',
    rating: 4.6,
    price: '520 MAD',
    description: 'Charming hotel in Chefchaouen with stunning views of the blue-washed town and surrounding mountains.',
    imageUrl: 'https://images.unsplash.com/photo-1647266179974-7aa30b07217e?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
  },
  {
    id: 4,
    name: 'Taghazout Bay Resort',
    rating: 4.7,
    price: '890 MAD',
    description: 'Beachfront resort along the Atlantic coast, perfect for surfing enthusiasts and beach lovers.',
    imageUrl: 'https://images.unsplash.com/photo-1724044443982-9091c1a3ef7e?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8VGFnaGF6b3V0JTIwQmF5JTIwUmVzb3J0fGVufDB8fDB8fHww'
  },
  {
    id: 5,
    name: 'La Mamounia',
    rating: 5.0,
    price: '3,500 MAD',
    description: 'Iconic luxury hotel in Marrakech with stunning gardens, world-class spa, and exceptional service.',
    imageUrl: 'https://media.istockphoto.com/id/1450084532/photo/garden-of-5-star-hotel-la-mamounia-with-green-gazebo-and-palm-trees.webp?a=1&b=1&s=612x612&w=0&k=20&c=X8TBCIKtGhN5lredXHPEapI_472KkO2qDtgMR30xQ8w='
  },
  {
    id: 6,
    name: 'Fes Riad Maison Bleue',
    rating: 4.8,
    price: '680 MAD',
    description: 'Elegant riad in the ancient medina of Fes featuring traditional craftsmanship and fine dining.',
    imageUrl: 'https://images.unsplash.com/photo-1731355775903-95174eebc9d9?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8RmVzJTIwUmlhZHxlbnwwfHwwfHx8MA%3D%3D'
  },
  {
    id: 7,
    name: 'Kasbah Tamadot',
    rating: 4.9,
    price: '4,200 MAD',
    description: 'Richard Branson\'s retreat in the Atlas Mountains with exceptional views and unique accommodations.',
    imageUrl: 'https://media.istockphoto.com/id/1388146760/photo/kuhna-ark-citadel-in-khiva-uzbekistan-central-asia.webp?a=1&b=1&s=612x612&w=0&k=20&c=cSyAj1eJ0Y4b_0IsMkIuWvVMXSMT5qyEDNCoOjbkgso='
  },
  {
    id: 8,
    name: 'Mazagan Beach Resort',
    rating: 4.7,
    price: '1,800 MAD',
    description: 'Expansive oceanfront resort with golf, casino, spa, and multiple dining options.',
    imageUrl: 'https://images.unsplash.com/photo-1550658441-ebd50dbf14d3?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8TWF6YWdhbiUyMEJlYWNoJTIwUmVzb3J0fGVufDB8fDB8fHww'
  }
];

const Hotels = () => {
  const [hotels, setHotels] = useState([]);
  const [visibleHotels, setVisibleHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('most-popular');
  const [searchTerm, setSearchTerm] = useState('');
  
  const itemsPerPage = 4;
  
  useEffect(() => {
    // Simulate API call to fetch hotels
    const fetchHotels = async () => {
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        setHotels(mockHotels);
      } catch (error) {
        console.error('Error fetching hotels:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchHotels();
  }, []);
  
  // Apply filters and search when hotels or filters change
  useEffect(() => {
    let filtered = [...hotels];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(hotel => 
        hotel.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        hotel.description.toLowerCase().includes(searchTerm.toLowerCase())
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
    setVisibleHotels(filtered.slice(0, itemsPerPage));
  }, [hotels, activeFilter, searchTerm]);
  
  // Load more function
  const loadMore = () => {
    const currentlyVisible = visibleHotels.length;
    const filtered = getFilteredHotels();
    
    setVisibleHotels(filtered.slice(0, currentlyVisible + itemsPerPage));
  };
  
  // Get all filtered hotels for comparison
  const getFilteredHotels = () => {
    let filtered = [...hotels];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(hotel => 
        hotel.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        hotel.description.toLowerCase().includes(searchTerm.toLowerCase())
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
      <div className="relative bg-cover bg-center h-64" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1454388683759-ee76c15fee26?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8aG90ZWxzfGVufDB8fDB8fHww')" }}>
        <div className="absolute inset-0 bg-black bg-opacity-30"></div>
        <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
          <h1 className="text-4xl font-bold text-white mb-4">
            Discover luxury, comfort, and authenticity in Morocco's top-rated hotels.
          </h1>
        </div>
      </div>
      
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center mb-6">
            <h2 className="text-2xl font-bold">Hotels 🏨</h2>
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
                placeholder="Region, Hotel"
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
                {visibleHotels.map(hotel => (
                  <div key={hotel.id} className="destination-card flex flex-col h-full">
                    <div className="relative aspect-video overflow-hidden">
                      <img 
                        src={hotel.imageUrl} 
                        alt={hotel.name} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex flex-col flex-grow">
                      <h3 className="text-xl font-semibold mb-2">{hotel.name}</h3>
                      <div className="mb-2">
                        <StarRating rating={hotel.rating} />
                      </div>
                      <p className="text-sm text-gray-600 mb-4 flex-grow">{hotel.description}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="font-semibold">{hotel.price}</span>
                        <span className="text-sm text-gray-500">per night</span>
                      </div>
                      <Link 
                        to={`/hotels/${hotel.id}`} 
                        className="learn-more-btn w-full text-center"
                      >
                        View Hotel
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              
              {visibleHotels.length === 0 && (
                <div className="text-center py-12">
                  <h3 className="text-xl font-medium">No hotels found</h3>
                  <p className="text-gray-500 mt-2">Try adjusting your search or filters</p>
                </div>
              )}
              
              {visibleHotels.length > 0 && visibleHotels.length < getFilteredHotels().length && (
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

export default Hotels;
