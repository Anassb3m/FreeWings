import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Star, Clock, DollarSign, Heart, Share2, Check } from 'lucide-react';

// Mock data for restaurant details
const restaurantData = {
  id: 1,
  name: "Dar Essalam",
  description: "Experience authentic Moroccan cuisine in a traditional riad setting that once hosted Winston Churchill and Alfred Hitchcock.",
  longDescription: "Nestled in the heart of Marrakech's medina, Dar Essalam offers an unforgettable dining experience combining authentic Moroccan cuisine with historic ambiance. Housed in a beautifully restored 17th-century riad, the restaurant features ornate Andalusian architecture, intricate zellige tilework, and carved cedar wood ceilings.\n\nOur menu showcases the finest Moroccan culinary traditions, with dishes prepared using age-old recipes and fresh local ingredients. Signature offerings include slow-cooked tagines, aromatic couscous dishes, and delicate pastries. Each meal begins with an assortment of colorful Moroccan salads and homemade bread.\n\nThe restaurant gained international fame when it served as a filming location for Alfred Hitchcock's 'The Man Who Knew Too Much' and has welcomed distinguished guests including Winston Churchill and many world leaders. Live Andalusian music and traditional entertainment enhance the magical atmosphere.\n\nWith attentive service, romantic lighting, and authentic flavors, Dar Essalam provides a cultural and gastronomic journey through Morocco's rich heritage. Whether seated in the grand main dining room, the intimate alcoves, or the charming courtyard, your experience at Dar Essalam will be nothing short of magnificent.",
  images: [
    "https://images.unsplash.com/photo-1560053608-13721e0de684?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1596568948649-86767b62b35b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1514289726111-fca6ea129ea5?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1484980972926-edee96e0960d?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
  ],
  location: "Marrakech, Morocco",
  address: "55 Rue Riad Zitoun Jdid, Medina, Marrakech 40000, Morocco",
  rating: 4.8,
  reviewCount: 342,
  priceRange: "$$",
  cuisine: "Moroccan",
  phone: "+212 524 38 26 27",
  website: "www.restaurantdaressalam.com",
  hours: [
    { day: "Monday", open: "12:00 PM", close: "11:00 PM" },
    { day: "Tuesday", open: "12:00 PM", close: "11:00 PM" },
    { day: "Wednesday", open: "12:00 PM", close: "11:00 PM" },
    { day: "Thursday", open: "12:00 PM", close: "11:00 PM" },
    { day: "Friday", open: "12:00 PM", close: "11:00 PM" },
    { day: "Saturday", open: "12:00 PM", close: "11:30 PM" },
    { day: "Sunday", open: "12:00 PM", close: "11:00 PM" }
  ],
  popularDishes: [
    "Chicken Tagine with Preserved Lemon",
    "Lamb Couscous with Seven Vegetables",
    "Pastilla (Pigeon Pie)",
    "Moroccan Mezze Platter",
    "Mint Tea and Assorted Pastries"
  ],
  features: ["Outdoor Seating", "Garden View", "Reservation Recommended", "Vegetarian Options", "Accepts Credit Cards", "Serves Alcohol"],
  restaurantReviews: [
    {
      id: 1,
      name: "Sophie Laurent",
      avatar: "https://i.pravatar.cc/150?img=23",
      date: "May 25, 2023",
      rating: 5,
      comment: "An absolute gem in Marrakech! The setting is magical - dining under the stars in a centuries-old riad. We had the lamb tagine and chicken couscous, both were exceptional. The service was attentive without being intrusive. Live music added to the ambiance. A must-visit when in Marrakech!"
    },
    {
      id: 2,
      name: "Thomas Wilson",
      avatar: "https://i.pravatar.cc/150?img=6",
      date: "April 18, 2023",
      rating: 4,
      comment: "Beautiful restaurant with excellent food. The pastilla was the best I've had in Morocco. The atmosphere is romantic and the decor is stunning. Service was a bit slow during busy hours, but the quality of food made up for it. Prices are higher than average for Marrakech, but worth it for a special occasion."
    }
  ]
};

const RestaurantDetails = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  
  useEffect(() => {
    // In a real application, this would fetch data from an API
    // For now, we'll use our mock data
    setTimeout(() => {
      setRestaurant(restaurantData);
      setMainImage(restaurantData.images[0]);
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

  if (!restaurant) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800">Restaurant not found</h2>
          <p className="mt-2 text-gray-600">The restaurant you're looking for doesn't exist or has been removed.</p>
          <Link to="/restaurants" className="mt-4 inline-block bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700">
            Browse All Restaurants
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
            <li><Link to="/restaurants" className="text-gray-500 hover:text-gray-700">Restaurants</Link></li>
            <li className="text-gray-500">/</li>
            <li className="text-gray-900 font-medium">{restaurant.name}</li>
          </ol>
        </nav>

        {/* Restaurant Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{restaurant.name}</h1>
          
          <div className="flex flex-wrap items-center space-x-4 mt-3">
            <div className="flex items-center">
              <MapPin size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">{restaurant.location}</span>
            </div>
            <div className="flex items-center">
              <Star size={16} className="text-yellow-500 fill-yellow-500 mr-1" />
              <span className="text-gray-600">{restaurant.rating} ({restaurant.reviewCount} reviews)</span>
            </div>
            <div className="flex items-center">
              <DollarSign size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">{restaurant.priceRange}</span>
            </div>
            <div className="flex items-center">
              <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                {restaurant.cuisine}
              </span>
            </div>
          </div>
        </div>
        
        {/* Restaurant Gallery */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <div className="rounded-lg overflow-hidden h-96">
              <img 
                src={mainImage} 
                alt={restaurant.name} 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          
          <div className="md:col-span-4 grid grid-cols-2 gap-4">
            {restaurant.images.slice(0, 4).map((image, index) => (
              <div 
                key={index} 
                className="rounded-lg overflow-hidden h-40 cursor-pointer"
                onClick={() => setMainImage(image)}
              >
                <img 
                  src={image} 
                  alt={`${restaurant.name} ${index + 1}`} 
                  className={`w-full h-full object-cover transition duration-200 ${mainImage === image ? 'opacity-100 ring-2 ring-green-500' : 'opacity-90 hover:opacity-100'}`}
                />
              </div>
            ))}
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <a 
            href={`tel:${restaurant.phone}`} 
            className="flex items-center bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700"
          >
            Make a Reservation
          </a>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Heart size={18} className="mr-2" /> Add to Favorites
          </button>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Share2 size={18} className="mr-2" /> Share
          </button>
        </div>
        
        {/* Restaurant Content */}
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
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'menu' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('menu')}
                >
                  Popular Dishes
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
                <h2 className="text-2xl font-bold mb-4">About {restaurant.name}</h2>
                <p className="text-gray-700 mb-6 whitespace-pre-line">{restaurant.longDescription}</p>
                
                <div className="bg-green-50 border border-green-100 rounded-lg p-4 mb-6">
                  <h3 className="text-lg font-semibold text-green-800 mb-2">Location</h3>
                  <p className="text-green-700 mb-2">{restaurant.address}</p>
                  <div className="h-64 bg-gray-200 rounded-lg overflow-hidden">
                    {/* Here would be a map component */}
                    <div className="flex items-center justify-center h-full">
                      <p className="text-gray-500">Map View</p>
                    </div>
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold mb-4">Features</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                  {restaurant.features.map((feature, index) => (
                    <div key={index} className="flex items-center">
                      <Check size={16} className="text-green-600 mr-2" />
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === 'menu' && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Popular Dishes</h2>
                <div className="space-y-6">
                  {restaurant.popularDishes.map((dish, index) => (
                    <div key={index} className="bg-white rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                      <div className="p-6">
                        <h3 className="text-xl font-semibold mb-3">{dish}</h3>
                        <p className="text-gray-600 mb-4">
                          {/* This would be dish description in a real app */}
                          Traditional Moroccan dish prepared with authentic spices and fresh ingredients.
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-green-600 font-medium">
                            Highly recommended by diners
                          </span>
                          <span className="text-gray-700 font-bold">
                            {/* This would be dish price in a real app */}
                            {Math.floor(Math.random() * 20) + 10} €
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === 'reviews' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold">Diner Reviews</h2>
                  <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
                    Write a Review
                  </button>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
                  <div className="flex items-center">
                    <div className="mr-4">
                      <div className="text-3xl font-bold text-gray-900">{restaurant.rating}</div>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={14} 
                            className={i < Math.floor(restaurant.rating) ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
                          />
                        ))}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">{restaurant.reviewCount} reviews</div>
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
                  {restaurant.restaurantReviews.map(review => (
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
              <h3 className="text-lg font-semibold mb-4">Opening Hours</h3>
              <ul className="space-y-2 mb-6">
                {restaurant.hours.map((time, index) => (
                  <li key={index} className="flex justify-between">
                    <span className="text-gray-600">{time.day}</span>
                    <span className="text-gray-900">{time.open} - {time.close}</span>
                  </li>
                ))}
              </ul>
              
              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center mb-2">
                  <Clock size={18} className="text-green-600 mr-2" />
                  <span className="text-green-800">Open Now</span> {/* This would be dynamic in a real app */}
                </div>
                
                <div className="space-y-4 mt-4">
                  <a 
                    href={`tel:${restaurant.phone}`} 
                    className="flex items-center text-gray-700 hover:text-green-600"
                  >
                    <span className="font-medium">Phone:</span>
                    <span className="ml-2">{restaurant.phone}</span>
                  </a>
                  <a 
                    href={`https://${restaurant.website}`} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-gray-700 hover:text-green-600"
                  >
                    <span className="font-medium">Website:</span>
                    <span className="ml-2 truncate">{restaurant.website}</span>
                  </a>
                </div>
                
                <button className="w-full bg-green-600 text-white py-3 mt-6 rounded-md font-medium hover:bg-green-700 transition-colors">
                  Make a Reservation
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default RestaurantDetails;
