
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';

// Mock data for reviews
const reviews = [
  {
    id: 1,
    name: 'Sophie Martin',
    location: 'France',
    avatar: 'https://i.pravatar.cc/150?img=1',
    rating: 5,
    review: "Our tour of Morocco was nothing short of magical. The FreeWings guides made sure we experienced authentic Morocco while still enjoying all the comforts we needed. The desert camp was a highlight - watching the stars from the Sahara is an experience I'll never forget!",
    date: 'March 12, 2023'
  },
  {
    id: 2,
    name: 'James Wilson',
    location: 'United Kingdom',
    avatar: 'https://i.pravatar.cc/150?img=8',
    rating: 4,
    review: 'Great experience overall. The accommodations were excellent and the itinerary was well-planned. I particularly enjoyed the food tour in Fes and the blue city of Chefchaouen. Would recommend FreeWings to anyone looking to explore Morocco!',
    date: 'February 28, 2023'
  },
  {
    id: 3,
    name: 'Maria Rodriguez',
    location: 'Spain',
    avatar: 'https://i.pravatar.cc/150?img=5',
    rating: 5,
    review: 'As a solo female traveler, I was initially nervous about visiting Morocco, but FreeWings made me feel safe and welcomed throughout my journey. The local guides were knowledgeable and friendly, and the experiences were authentic and respectful.',
    date: 'April 5, 2023'
  },
  {
    id: 4,
    name: 'David Chen',
    location: 'Singapore',
    avatar: 'https://i.pravatar.cc/150?img=3',
    rating: 5,
    review: "The photography tour arranged by FreeWings was perfect for capturing Morocco's vibrant colors and unique architecture. Our guide knew all the best spots for photos at the right times of day. Absolutely worth every penny!",
    date: 'January 20, 2023'
  }
];

const ReviewsSection = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  
  const nextReview = () => {
    setActiveIndex((prevIndex) => (prevIndex + 1) % reviews.length);
  };
  
  const prevReview = () => {
    setActiveIndex((prevIndex) => (prevIndex - 1 + reviews.length) % reviews.length);
  };
  
  // Auto-rotate reviews every 8 seconds
  useEffect(() => {
    const timer = setInterval(nextReview, 8000);
    return () => clearInterval(timer);
  }, []);
  
  return (
    <section className="py-16 px-4 bg-fw-green">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-2">What Our Travelers Say</h2>
          <p className="text-lg text-gray-600">Authentic reviews from guests who experienced Morocco with us</p>
        </div>
        
        <div className="relative">
          <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-8 md:p-10">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <div className="flex-shrink-0">
                <img 
                  src={reviews[activeIndex].avatar} 
                  alt={reviews[activeIndex].name} 
                  className="w-20 h-20 rounded-full object-cover border-2 border-green-500"
                />
              </div>
              
              <div className="flex-grow text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      size={18} 
                      className={`${i < reviews[activeIndex].rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
                    />
                  ))}
                </div>
                
                <p className="text-gray-700 italic mb-4">"{reviews[activeIndex].review}"</p>
                
                <div>
                  <h4 className="font-semibold">{reviews[activeIndex].name}</h4>
                  <p className="text-sm text-gray-500">from {reviews[activeIndex].location} • {reviews[activeIndex].date}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="absolute top-1/2 -translate-y-1/2 left-0 md:-left-4">
            <button 
              onClick={prevReview} 
              className="bg-white rounded-full p-2 shadow-md hover:bg-gray-100"
              aria-label="Previous review"
            >
              <ChevronLeft size={24} />
            </button>
          </div>
          
          <div className="absolute top-1/2 -translate-y-1/2 right-0 md:-right-4">
            <button 
              onClick={nextReview} 
              className="bg-white rounded-full p-2 shadow-md hover:bg-gray-100" 
              aria-label="Next review"
            >
              <ChevronRight size={24} />
            </button>
          </div>
          
          <div className="flex justify-center mt-6 space-x-2">
            {reviews.map((_, index) => (
              <button
                key={index}
                onClick={() => setActiveIndex(index)}
                className={`w-3 h-3 rounded-full ${
                  index === activeIndex ? 'bg-green-600' : 'bg-gray-300'
                }`}
                aria-label={`Go to review ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;
