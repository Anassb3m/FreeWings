
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

// Mock data for best offers
const offers = [
  {
    id: 1,
    title: 'Desert Adventure Package',
    description: '3 days / 2 nights camel trek in the Sahara with luxury camp stay',
    price: '2,999 MAD',
    discount: '20% OFF',
    originalPrice: '3,750 MAD',
    rating: 4.9,
    reviews: 124,
    image: 'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?w=500&auto=format&fit=crop&q=80&ixlib=rb-4.1.0',
    type: 'tour'
  },
  {
    id: 2,
    title: 'Royal Marrakech Stay',
    description: '5-star riad experience in the heart of the medina with spa access',
    price: '1,800 MAD',
    discount: '15% OFF',
    originalPrice: '2,120 MAD',
    rating: 4.8,
    reviews: 89,
    image: 'https://images.unsplash.com/photo-1564507004663-b6dfb3c824d5?w=500&auto=format&fit=crop&q=80&ixlib=rb-4.1.0',
    type: 'hotel'
  },
  {
    id: 3,
    title: 'Blue City Discovery',
    description: 'Guided tour of Chefchaouen with professional photographer included',
    price: '850 MAD',
    discount: '10% OFF',
    originalPrice: '950 MAD',
    rating: 4.7,
    reviews: 56,
    image: 'https://plus.unsplash.com/premium_photo-1673415819362-c2ca640bfafe?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.1.0',
    type: 'tour'
  },
  {
    id: 4,
    title: 'Coastal Relaxation',
    description: 'Beachfront resort in Essaouira with surf lessons included',
    price: '1,500 MAD',
    discount: '25% OFF',
    originalPrice: '2,000 MAD',
    rating: 4.6,
    reviews: 72,
    image: 'https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?w=500&auto=format&fit=crop&q=80&ixlib=rb-4.1.0',
    type: 'hotel'
  }
];

const BestOffers = () => {
  const [startIndex, setStartIndex] = useState(0);
  
  const showPrev = () => {
    setStartIndex(Math.max(0, startIndex - 1));
  };
  
  const showNext = () => {
    setStartIndex(Math.min(offers.length - 3, startIndex + 1));
  };
  
  // Display 3 offers on desktop, fewer on smaller screens
  const visibleOffers = offers.slice(startIndex, startIndex + 3);
  
  return (
    <section className="py-12 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Star size={24} className="text-green-600 mr-2" />
            <h2 className="text-3xl font-bold">Best Offers</h2>
          </div>
          
          <div className="flex space-x-2">
            <button 
              onClick={showPrev} 
              disabled={startIndex === 0}
              className={`p-2 rounded-full ${startIndex === 0 ? 'text-gray-300' : 'text-green-600 hover:bg-green-100'}`}
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={showNext} 
              disabled={startIndex >= offers.length - 3}
              className={`p-2 rounded-full ${startIndex >= offers.length - 3 ? 'text-gray-300' : 'text-green-600 hover:bg-green-100'}`}
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleOffers.map(offer => (
            <div key={offer.id} className="bg-white rounded-lg overflow-hidden shadow-md">
              <div className="relative">
                <img 
                  src={offer.image} 
                  alt={offer.title} 
                  className="w-full h-48 object-cover"
                />
                <div className="absolute top-4 left-4 bg-red-500 text-white text-sm px-3 py-1 rounded-full">
                  {offer.discount}
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-semibold mb-2">{offer.title}</h3>
                <p className="text-gray-600 mb-4">{offer.description}</p>
                <div className="flex items-center mb-4">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span className="ml-1 mr-2 font-medium">{offer.rating}</span>
                  <span className="text-gray-500">({offer.reviews} reviews)</span>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-lg font-bold text-green-600">{offer.price}</span>
                    <span className="ml-2 text-sm text-gray-500 line-through">{offer.originalPrice}</span>
                  </div>
                  <Link 
                    to={`/${offer.type}s/${offer.id}`}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BestOffers;
