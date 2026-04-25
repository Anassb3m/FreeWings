import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Star, Calendar, Users, Clock, DollarSign, Check, Heart, Share2 } from 'lucide-react';

// Mock data for tour details
const tourData = {
  id: 1,
  name: "Magical Morocco: Desert and Imperial Cities",
  description: "Embark on an unforgettable 10-day journey through Morocco's most iconic landscapes and historic cities.",
  longDescription: "Experience the magic of Morocco on this comprehensive 10-day tour that combines the country's most iconic destinations. Begin your journey in Marrakech, where ancient traditions and modern luxury blend seamlessly. Explore the labyrinthine medina, visit the majestic Bahia Palace, and immerse yourself in the vibrant atmosphere of Jemaa el-Fnaa square.\n\nTravel through the dramatic landscapes of the Atlas Mountains to reach the stunning Sahara Desert, where you'll ride camels over golden dunes and spend a night under the stars in a luxury desert camp. Continue to the ancient city of Fes, with its UNESCO-listed medina and world-famous tanneries.\n\nVisit the blue-washed streets of Chefchaouen, a photographer's paradise nestled in the Rif Mountains. Explore the Roman ruins of Volubilis and the imperial city of Meknes before concluding your journey in the coastal city of Casablanca, home to the magnificent Hassan II Mosque.\n\nThroughout your adventure, stay in authentic riads and boutique hotels, savor delicious Moroccan cuisine, and enjoy the legendary hospitality of the Moroccan people. Our expert local guides will provide cultural insights and ensure you experience the true essence of Morocco.",
  images: [
    "https://images.unsplash.com/photo-1548013146-72479768bada?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1539020140153-e8c237112485?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1489493585363-d69421e0edd3?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
  ],
  duration: "10 days",
  maxGroupSize: 12,
  rating: 4.9,
  reviewCount: 127,
  price: 1299,
  startingLocation: "Marrakech",
  endingLocation: "Casablanca",
  highlights: [
    "Explore the vibrant souks and hidden palaces of Marrakech",
    "Camp under the stars in the Sahara Desert",
    "Discover the ancient medina of Fes",
    "Visit the blue city of Chefchaouen",
    "Experience authentic Moroccan cuisine and culture"
  ],
  includes: [
    "9 nights accommodation in hotels and desert camp",
    "All transportation including 4x4 vehicles",
    "English-speaking guide throughout",
    "Daily breakfast and selected meals",
    "Camel trekking in the Sahara",
    "Entrance fees to monuments"
  ],
  itinerary: [
    {
      day: 1,
      title: "Arrival in Marrakech",
      description: "Welcome to Morocco! Upon arrival at Marrakech Menara Airport, you'll be met by our representative and transferred to your riad in the medina. Depending on your arrival time, enjoy the rest of the day at leisure, perhaps exploring the nearby Jemaa el-Fnaa square."
    },
    {
      day: 2,
      title: "Marrakech City Tour",
      description: "Spend the day exploring the Red City with your guide. Visit historical sites such as Bahia Palace, Koutoubia Mosque, and the Saadian Tombs. After lunch, explore the colorful souks and watch artisans at work."
    }
  ],
  tourReviews: [
    {
      id: 1,
      name: "Jennifer Miller",
      avatar: "https://i.pravatar.cc/150?img=5",
      date: "April 15, 2023",
      rating: 5,
      comment: "This tour exceeded all my expectations! Our guide Mohammed was incredibly knowledgeable and made the history of Morocco come alive. The desert experience was truly magical - the camp was luxurious and the starry sky unforgettable. Highly recommend!"
    },
    {
      id: 2,
      name: "Robert Johnson",
      avatar: "https://i.pravatar.cc/150?img=8",
      date: "March 28, 2023",
      rating: 4,
      comment: "Great itinerary and wonderful experiences throughout. The accommodations were excellent and the food was delicious. The only reason for 4 stars instead of 5 is that some days felt a bit rushed. Would still definitely recommend this tour to others!"
    }
  ]
};

const TourDetails = () => {
  const { id } = useParams();
  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  
  useEffect(() => {
    // In a real application, this would fetch data from an API
    // For now, we'll use our mock data
    setTimeout(() => {
      setTour(tourData);
      setMainImage(tourData.images[0]);
      setLoading(false);
    }, 500);
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800">Tour not found</h2>
          <p className="mt-2 text-gray-600">The tour you're looking for doesn't exist or has been removed.</p>
          <Link to="/tours" className="mt-4 inline-block bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700">
            Browse All Tours
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Breadcrumbs */}
        <nav className="text-sm mb-6">
          <ol className="flex items-center space-x-2">
            <li><Link to="/" className="text-gray-500 hover:text-gray-700">Home</Link></li>
            <li className="text-gray-500">/</li>
            <li><Link to="/tours" className="text-gray-500 hover:text-gray-700">Tours</Link></li>
            <li className="text-gray-500">/</li>
            <li className="text-gray-900 font-medium">{tour.name}</li>
          </ol>
        </nav>

        {/* Tour Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{tour.name}</h1>
          
          <div className="flex flex-wrap items-center space-x-4 mt-3">
            <div className="flex items-center">
              <MapPin size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">{tour.startingLocation} to {tour.endingLocation}</span>
            </div>
            <div className="flex items-center">
              <Star size={16} className="text-yellow-500 fill-yellow-500 mr-1" />
              <span className="text-gray-600">{tour.rating} ({tour.reviewCount} reviews)</span>
            </div>
            <div className="flex items-center">
              <Calendar size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">{tour.duration}</span>
            </div>
            <div className="flex items-center">
              <Users size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">Max {tour.maxGroupSize} people</span>
            </div>
          </div>
        </div>
        
        {/* Tour Gallery */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <div className="rounded-lg overflow-hidden h-96">
              <img 
                src={mainImage} 
                alt={tour.name} 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          
          <div className="md:col-span-4 grid grid-cols-2 gap-4">
            {tour.images.slice(0, 4).map((image, index) => (
              <div 
                key={index} 
                className="rounded-lg overflow-hidden h-40 cursor-pointer"
                onClick={() => setMainImage(image)}
              >
                <img 
                  src={image} 
                  alt={`${tour.name} ${index + 1}`} 
                  className={`w-full h-full object-cover transition duration-200 ${mainImage === image ? 'opacity-100 ring-2 ring-green-500' : 'opacity-90 hover:opacity-100'}`}
                />
              </div>
            ))}
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <button className="flex items-center bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700">
            Book Now
          </button>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Heart size={18} className="mr-2" /> Add to Favorites
          </button>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Share2 size={18} className="mr-2" /> Share
          </button>
        </div>
        
        {/* Tour Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="border-b border-gray-200 mb-6">
              <nav className="flex space-x-8 overflow-x-auto">
                <button 
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'overview' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('overview')}
                >
                  Overview
                </button>
                <button 
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'itinerary' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('itinerary')}
                >
                  Itinerary
                </button>
                <button 
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'reviews' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('reviews')}
                >
                  Reviews
                </button>
              </nav>
            </div>
            
            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Tour Description</h2>
                <p className="text-gray-700 mb-6 whitespace-pre-line">{tour.longDescription}</p>
                
                <h3 className="text-xl font-semibold mb-4">Tour Highlights</h3>
                <ul className="space-y-2 mb-6">
                  {tour.highlights.map((highlight, index) => (
                    <li key={index} className="flex items-start">
                      <Check size={18} className="text-green-600 mr-2 flex-shrink-0 mt-1" />
                      <span className="text-gray-700">{highlight}</span>
                    </li>
                  ))}
                </ul>
                
                <h3 className="text-xl font-semibold mb-4">What's Included</h3>
                <ul className="space-y-2 mb-6">
                  {tour.includes.map((item, index) => (
                    <li key={index} className="flex items-start">
                      <Check size={18} className="text-green-600 mr-2 flex-shrink-0 mt-1" />
                      <span className="text-gray-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {activeTab === 'itinerary' && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Tour Itinerary</h2>
                <div className="space-y-8">
                  {tour.itinerary.map((day) => (
                    <div key={day.day} className="border-l-4 border-green-500 pl-4">
                      <h3 className="text-xl font-semibold mb-2">Day {day.day}: {day.title}</h3>
                      <p className="text-gray-700">{day.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === 'reviews' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Guest Reviews</h2>
                  <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
                    Write a Review
                  </button>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
                  <div className="flex items-center">
                    <div className="mr-4">
                      <div className="text-3xl font-bold text-gray-900">{tour.rating}</div>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={14} 
                            className={i < Math.floor(tour.rating) ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
                          />
                        ))}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">{tour.reviewCount} reviews</div>
                    </div>
                    <div className="flex-1">
                      {/* Rating bars would go here */}
                      <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map(num => (
                          <div key={num} className="flex items-center">
                            <span className="text-sm text-gray-600 w-6">{num}</span>
                            <div className="h-2 w-full bg-gray-200 rounded-full ml-2">
                              <div 
                                className="h-2 bg-green-500 rounded-full" 
                                style={{ width: `${num === 5 ? '70%' : num === 4 ? '20%' : '10%'}` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-6">
                  {tour.tourReviews.map(review => (
                    <div key={review.id} className="bg-white p-6 rounded-lg shadow-sm">
                      <div className="flex items-start">
                        <img src={review.avatar} alt={review.name} className="w-12 h-12 rounded-full mr-4" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold">{review.name}</h4>
                            <span className="text-sm text-gray-500">{review.date}</span>
                          </div>
                          <div className="flex mt-1 mb-3">
                            {[...Array(5)].map((_, i) => (
                              <Star 
                                key={i} 
                                size={14} 
                                className={i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
                              />
                            ))}
                          </div>
                          <p className="text-gray-700">{review.comment}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 text-center">
                  <button className="text-green-600 hover:text-green-800 font-medium">
                    Load More Reviews
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600">From</span>
                <div className="flex items-center">
                  <DollarSign size={18} className="text-green-600" />
                  <span className="text-3xl font-bold text-gray-900">{tour.price}</span>
                </div>
              </div>
              <p className="text-gray-500 text-sm mb-6">per person</p>
              
              <form className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tour Date
                  </label>
                  <div className="relative">
                    <select className="w-full border border-gray-300 rounded-md px-3 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <option>June 15, 2023 - June 24, 2023</option>
                      <option>July 10, 2023 - July 19, 2023</option>
                      <option>August 5, 2023 - August 14, 2023</option>
                      <option>September 12, 2023 - September 21, 2023</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <Calendar size={16} className="text-gray-500" />
                    </div>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Number of Travelers
                  </label>
                  <div className="relative">
                    <select className="w-full border border-gray-300 rounded-md px-3 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <option>1 Person</option>
                      <option>2 People</option>
                      <option>3 People</option>
                      <option>4 People</option>
                      <option>5+ People</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <Users size={16} className="text-gray-500" />
                    </div>
                  </div>
                </div>
                
                <button 
                  type="submit" 
                  className="w-full bg-green-600 text-white py-3 rounded-md font-medium hover:bg-green-700 transition-colors"
                >
                  Book Now
                </button>
                
                <button 
                  type="button"
                  className="w-full bg-white text-green-600 border border-green-600 py-3 rounded-md font-medium hover:bg-green-50 transition-colors"
                >
                  Check Availability
                </button>
              </form>
              
              <div className="mt-6">
                <div className="flex items-center mb-3">
                  <Clock size={16} className="text-green-600 mr-2" />
                  <span className="text-gray-700">Duration: {tour.duration}</span>
                </div>
                <div className="flex items-center mb-3">
                  <Users size={16} className="text-green-600 mr-2" />
                  <span className="text-gray-700">Group size: Up to {tour.maxGroupSize} people</span>
                </div>
                <p className="text-sm text-gray-600 flex items-center mt-2">
                  <Check size={16} className="text-green-600 mr-2" />
                  Free cancellation up to 30 days before departure
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default TourDetails;
