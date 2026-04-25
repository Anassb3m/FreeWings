import { useState, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import StarRating from '../components/common/StarRating';
import FilterButton from '../components/common/FilterButton';

// Mock data
const mockRestaurants = [
  {
    id: 1,
    name: 'Le Jardin Secret',
    rating: 4.8,
    price: '$$',
    cuisine: 'Moroccan',
    description: 'Traditional Moroccan cuisine in a beautiful garden setting with authentic flavors and atmosphere.',
    imageUrl: 'https://media.istockphoto.com/id/1207896180/photo/interior-of-beautiful-luxury-tropical-hotel-in-sri-lanka-outdoor.webp?a=1&s=612x612&w=0&k=20&c=jgUu_M2SJ6keh81E1KaHn5sdUGd62DLLu7TNnRTyuNg='
  },
  {
    id: 2,
    name: 'Café des Épices',
    rating: 4.6,
    price: '$$',
    cuisine: 'Fusion',
    description: 'Rooftop café with panoramic views serving a blend of Moroccan and international dishes.',
    imageUrl: 'https://media.istockphoto.com/id/890786934/photo/interior-of-a-tropical-restaurant-on-bali-island-indonesia-wooden-table-and-chairs.webp?a=1&s=612x612&w=0&k=20&c=GviEO0ZX0tHq7PRsMSd0CAO3zXDBMs05iRX2t0dqI0Q='
  },
  {
    id: 3,
    name: 'Nomad Restaurant',
    rating: 4.9,
    price: '$$$',
    cuisine: 'Modern Moroccan',
    description: 'Contemporary take on Moroccan classics with a stylish terrace overlooking the medina.',
    imageUrl: 'https://media.istockphoto.com/id/1334514624/photo/empty-rustic-design-restaurant-with-wooden-furniture-seen-from-a-natural-frame-of-plants.webp?a=1&s=612x612&w=0&k=20&c=lTDww_uvuC8n359JJLaS8oA8IBOUruKFA-Kr4n6m4Sg='
  },
  {
    id: 4,
    name: 'La Cantine des Gazelles',
    rating: 4.7,
    price: '$$',
    cuisine: 'Moroccan',
    description: 'Family-run restaurant offering hearty tagines and couscous in a friendly environment.',
    imageUrl: 'https://media.istockphoto.com/id/183885690/photo/hotel-veranda.jpg?s=612x612&w=0&k=20&c=DS_AGUSnRMc3_0znJscJWf-NTORCnyEhlfmlvS0wEv4='
  },
  {
    id: 5,
    name: 'Le Salama',
    rating: 4.5,
    price: '$$$',
    cuisine: 'Moroccan & Mediterranean',
    description: 'Elegant restaurant with belly dancing shows in the evening and diverse menu options.',
    imageUrl: 'https://media.istockphoto.com/id/179249603/photo/lonely-hotel-restaurant-in-warm-early-morning-light.jpg?s=612x612&w=0&k=20&c=JNPYZFO3bT4fbIkV0f4q5c5RkKau9wi5-oGB7kEf6Xo='
  },
  {
    id: 6,
    name: 'Dar Essalam',
    rating: 4.7,
    price: '$$$',
    cuisine: 'Traditional Moroccan',
    description: 'Historic restaurant where scenes from "The Man Who Knew Too Much" were filmed, offering authentic royal cuisine.',
    imageUrl: 'https://media.istockphoto.com/id/1438706547/photo/white-metal-chairs-and-tables-in-a-wooden-house-during-daytime.jpg?s=612x612&w=0&k=20&c=457_UcJ9rUh3j5_5K7ZtIQ4cwN9isSI7CAZohuWonCo='
  },
  {
    id: 7,
    name: 'Limoni Café',
    rating: 4.4,
    price: '$$',
    cuisine: 'Italian & Moroccan',
    description: 'Quiet café serving Italian dishes with Moroccan influences in a garden setting.',
    imageUrl: 'https://media.istockphoto.com/id/1406943825/photo/modern-beach-bar.jpg?s=612x612&w=0&k=20&c=yZ549z59WUNnZUthQ_T43PJs4VnaOFA-Dwsz3zgwSMc='
  },
  {
    id: 8,
    name: 'Atay Café',
    rating: 4.6,
    price: '$',
    cuisine: 'Café',
    description: 'Relaxed café with stunning views of the medina, serving traditional teas and light meals.',
    imageUrl: 'https://media.istockphoto.com/id/1470136293/photo/restaurant.jpg?s=612x612&w=0&k=20&c=Ip9P6nyTpUJ3Fgzzp5jbS6u23LVo-ohXq249ccgQ3zE='
  },
];

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [visibleRestaurants, setVisibleRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('most-popular');
  const [searchTerm, setSearchTerm] = useState('');
  
  const itemsPerPage = 4;
  
  useEffect(() => {
    // Simulate API call to fetch restaurants
    const fetchRestaurants = async () => {
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        setRestaurants(mockRestaurants);
      } catch (error) {
        console.error('Error fetching restaurants:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchRestaurants();
  }, []);
  
  // Apply filters and search when restaurants or filters change
  useEffect(() => {
    let filtered = [...restaurants];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(restaurant => 
        restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        restaurant.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(searchTerm.toLowerCase())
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
    setVisibleRestaurants(filtered.slice(0, itemsPerPage));
  }, [restaurants, activeFilter, searchTerm]);
  
  // Load more function
  const loadMore = () => {
    const currentlyVisible = visibleRestaurants.length;
    const filtered = getFilteredRestaurants();
    
    setVisibleRestaurants(filtered.slice(0, currentlyVisible + itemsPerPage));
  };
  
  // Get all filtered restaurants for comparison
  const getFilteredRestaurants = () => {
    let filtered = [...restaurants];
    
    // Apply search term filter
    if (searchTerm) {
      filtered = filtered.filter(restaurant => 
        restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        restaurant.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(searchTerm.toLowerCase())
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
      <div className="relative bg-cover bg-center h-64" style={{ backgroundImage: "url('https://media.istockphoto.com/id/502516960/photo/interior-of-lounge-with-bamboo-furniture.jpg?s=612x612&w=0&k=20&c=67ZxvodIhCiEeRh261TYRm1wucceWr3R4QVhh7wESeA=')" }}>
        <div className="absolute inset-0 bg-black bg-opacity-30"></div>
        <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
          <h1 className="text-4xl font-bold text-white mb-4">
            Experience authentic Moroccan flavors and international cuisine.
          </h1>
        </div>
      </div>
      
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center mb-6">
            <h2 className="text-2xl font-bold">Restaurants 🍽️</h2>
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
                placeholder="Search restaurants..."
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
                {visibleRestaurants.map(restaurant => (
                  <div key={restaurant.id} className="destination-card flex flex-col h-full">
                    <div className="relative aspect-video overflow-hidden">
                      <img 
                        src={restaurant.imageUrl} 
                        alt={restaurant.name} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded text-sm font-medium">
                        {restaurant.price} • {restaurant.cuisine}
                      </div>
                    </div>
                    <div className="p-4 flex flex-col flex-grow">
                      <h3 className="text-xl font-semibold mb-2">{restaurant.name}</h3>
                      <div className="mb-2">
                        <StarRating rating={restaurant.rating} />
                      </div>
                      <p className="text-sm text-gray-600 mb-4 flex-grow">{restaurant.description}</p>
                      <Link 
                        to={`/restaurants/${restaurant.id}`} 
                        className="learn-more-btn w-full text-center"
                      >
                        View Restaurant
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              
              {visibleRestaurants.length === 0 && (
                <div className="text-center py-12">
                  <h3 className="text-xl font-medium">No restaurants found</h3>
                  <p className="text-gray-500 mt-2">Try adjusting your search or filters</p>
                </div>
              )}
              
              {visibleRestaurants.length > 0 && visibleRestaurants.length < getFilteredRestaurants().length && (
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

export default Restaurants;
