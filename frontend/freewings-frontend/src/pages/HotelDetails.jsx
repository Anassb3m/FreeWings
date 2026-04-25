import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Star, DollarSign, Calendar, Users, Heart, Share2, Wifi, Coffee, Car, Check } from 'lucide-react';

// Mock data for hotel details
const hotelData = {
  id: 1,
  name: "Riad Palais Aziza & Spa",
  description: "Nestled in the heart of Marrakech's palm grove, this luxurious riad offers an oasis of tranquility with traditional Moroccan architecture, lush gardens, and a rejuvenating spa.",
  longDescription: "Experience authentic Moroccan hospitality at Riad Palais Aziza & Spa, where traditional architecture meets modern luxury. Set amid palm trees and olive groves just 15 minutes from the bustling medina, this boutique hotel offers a peaceful retreat.\n\nThe riad features elegantly designed rooms and suites, each with private bathrooms and unique décor that blends Moroccan craftsmanship with contemporary comfort. Relax by the outdoor pool surrounded by rose gardens, indulge in treatments at the hammam and spa, or savor delicious Moroccan and international cuisine at our on-site restaurant.\n\nOur attentive staff is dedicated to making your stay memorable, from arranging medina tours to organizing desert excursions. Enjoy the perfect balance of serenity and accessibility to Marrakech's vibrant cultural attractions.",
  images: [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1564501049412-61c2a3083791?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80",
    "https://images.unsplash.com/photo-1531088009183-5ff5b7c95f91?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
  ],
  location: "Marrakech, Morocco",
  address: "La Palmerie, Circuit de la Palmeraie, 40000 Marrakech, Morocco",
  rating: 4.7,
  reviewCount: 189,
  price: 150,
  amenities: [
    "Free WiFi",
    "Swimming pool",
    "Spa and wellness center",
    "Restaurant",
    "Bar/Lounge",
    "Airport shuttle",
    "Room service",
    "Air conditioning",
    "Free parking",
    "Concierge service",
    "Garden",
    "Terrace"
  ],
  rooms: [
    {
      id: 1,
      name: "Deluxe Double Room",
      description: "Spacious room with a king-size bed, private bathroom, and garden view",
      price: 150,
      capacity: 2,
      amenities: ["King bed", "Air conditioning", "Free WiFi", "Private bathroom", "Garden view"],
      size: "30m²",
      image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
    },
    {
      id: 2,
      name: "Junior Suite",
      description: "Elegant suite with a king-size bed, sitting area, and private terrace",
      price: 220,
      capacity: 2,
      amenities: ["King bed", "Sitting area", "Air conditioning", "Free WiFi", "Private bathroom", "Private terrace"],
      size: "45m²",
      image: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
    },
    {
      id: 3,
      name: "Family Suite",
      description: "Spacious suite with a king-size bed, two single beds, and a large terrace",
      price: 280,
      capacity: 4,
      amenities: ["King bed", "Two single beds", "Air conditioning", "Free WiFi", "Private bathroom", "Large terrace"],
      size: "60m²",
      image: "https://images.unsplash.com/photo-1564501049412-61c2a3083791?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
    }
  ],
  guestReviews: [
    {
      id: 1,
      name: "Emma Roberts",
      avatar: "https://i.pravatar.cc/150?img=5",
      date: "June 10, 2023",
      rating: 5,
      comment: "Absolutely stunning riad! The staff was incredibly attentive, the rooms were beautiful and comfortable, and the food was delicious. The spa treatments were also excellent. A perfect oasis away from the hustle and bustle of Marrakech."
    },
    {
      id: 2,
      name: "Michael Thompson",
      avatar: "https://i.pravatar.cc/150?img=8",
      date: "May 28, 2023",
      rating: 4,
      comment: "Beautiful property with excellent service. The rooms are spacious and nicely decorated. The only downside is that it's a bit far from the medina, but they offer a shuttle service which is convenient."
    }
  ]
};

// Icon components for amenities
const amenityIcons = {
  'Free WiFi': Wifi,
  'Restaurant': Coffee,
  'Free parking': Car,
  'Swimming pool': Coffee
};

const HotelDetails = () => {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(null);
  
  useEffect(() => {
    // In a real application, this would fetch data from an API
    // For now, we'll use our mock data
    setTimeout(() => {
      setHotel(hotelData);
      setMainImage(hotelData.images[0]);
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

  if (!hotel) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800">Hotel not found</h2>
          <p className="mt-2 text-gray-600">The hotel you're looking for doesn't exist or has been removed.</p>
          <Link to="/hotels" className="mt-4 inline-block bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700">
            Browse All Hotels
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
            <li><Link to="/hotels" className="text-gray-500 hover:text-gray-700">Hotels</Link></li>
            <li className="text-gray-500">/</li>
            <li className="text-gray-900 font-medium">{hotel.name}</li>
          </ol>
        </nav>

        {/* Hotel Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{hotel.name}</h1>
          
          <div className="flex flex-wrap items-center space-x-4 mt-3">
            <div className="flex items-center">
              <MapPin size={16} className="text-green-600 mr-1" />
              <span className="text-gray-600">{hotel.location}</span>
            </div>
            <div className="flex items-center">
              <Star size={16} className="text-yellow-500 fill-yellow-500 mr-1" />
              <span className="text-gray-600">{hotel.rating} ({hotel.reviewCount} reviews)</span>
            </div>
          </div>
        </div>
        
        {/* Hotel Gallery */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <div className="rounded-lg overflow-hidden h-96">
              <img 
                src={mainImage} 
                alt={hotel.name} 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          
          <div className="md:col-span-4 grid grid-cols-2 gap-4">
            {hotel.images.slice(0, 4).map((image, index) => (
              <div 
                key={index} 
                className="rounded-lg overflow-hidden h-40 cursor-pointer"
                onClick={() => setMainImage(image)}
              >
                <img 
                  src={image} 
                  alt={`${hotel.name} ${index + 1}`} 
                  className={`w-full h-full object-cover transition duration-200 ${mainImage === image ? 'opacity-100 ring-2 ring-green-500' : 'opacity-90 hover:opacity-100'}`}
                />
              </div>
            ))}
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <button 
            onClick={() => setActiveTab('rooms')}
            className="flex items-center bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700"
          >
            Book a Room
          </button>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Heart size={18} className="mr-2" /> Add to Favorites
          </button>
          <button className="flex items-center bg-white text-gray-800 px-6 py-3 rounded-md border border-gray-300 hover:bg-gray-50">
            <Share2 size={18} className="mr-2" /> Share
          </button>
        </div>
        
        {/* Hotel Content */}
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
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'rooms' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('rooms')}
                >
                  Rooms
                </button>
                <button 
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${activeTab === 'amenities' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                  onClick={() => setActiveTab('amenities')}
                >
                  Amenities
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
                <h2 className="text-2xl font-bold mb-4">Hotel Description</h2>
                <p className="text-gray-700 mb-6 whitespace-pre-line">{hotel.longDescription}</p>
                
                <div className="bg-green-50 border border-green-100 rounded-lg p-4 mb-6">
                  <h3 className="text-lg font-semibold text-green-800 mb-2">Location</h3>
                  <p className="text-green-700 mb-2">{hotel.address}</p>
                  <div className="h-64 bg-gray-200 rounded-lg overflow-hidden">
                    {/* Here would be a map component */}
                    <div className="flex items-center justify-center h-full">
                      <p className="text-gray-500">Map View</p>
                    </div>
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold mb-4">Popular Amenities</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {Object.entries(amenityIcons).map(([name, Icon]) => (
                    <div key={name} className="flex items-center">
                      <Icon size={18} className="text-green-600 mr-2" />
                      <span className="text-gray-700">{name}</span>
                    </div>
                  ))}
                </div>
                
                <button 
                  onClick={() => setActiveTab('amenities')}
                  className="text-green-600 hover:text-green-800"
                >
                  View all amenities
                </button>
              </div>
            )}
            
            {activeTab === 'rooms' && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Available Rooms</h2>
                <div className="space-y-6">
                  {hotel.rooms.map(room => (
                    <div 
                      key={room.id} 
                      className={`bg-white rounded-lg overflow-hidden shadow-sm border ${selectedRoom === room.id ? 'border-green-500' : 'border-gray-200'}`}
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3">
                        <div className="md:col-span-1">
                          <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="p-6 md:col-span-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="text-xl font-semibold mb-1">{room.name}</h3>
                              <p className="text-sm text-gray-500 mb-2">Room Size: {room.size} • Up to {room.capacity} {room.capacity === 1 ? 'guest' : 'guests'}</p>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900">${room.price}</div>
                              <div className="text-sm text-gray-500">per night</div>
                            </div>
                          </div>
                          
                          <p className="text-gray-700 mb-4">{room.description}</p>
                          
                          <div className="mb-4">
                            <h4 className="text-sm font-semibold mb-2">Room amenities</h4>
                            <div className="flex flex-wrap gap-x-4 gap-y-2">
                              {room.amenities.map((amenity, index) => (
                                <div key={index} className="flex items-center text-sm text-gray-600">
                                  <Check size={14} className="text-green-600 mr-1" />
                                  {amenity}
                                </div>
                              ))}
                            </div>
                          </div>
                          
                          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                            <div className="text-sm text-green-600">
                              {Math.floor(Math.random() * 10) + 1} rooms left at this price
                            </div>
                            <button 
                              onClick={() => setSelectedRoom(selectedRoom === room.id ? null : room.id)} 
                              className={`px-6 py-2 rounded-md font-medium ${selectedRoom === room.id ? 'bg-green-600 text-white' : 'border border-green-600 text-green-600 hover:bg-green-50'}`}
                            >
                              {selectedRoom === room.id ? 'Selected' : 'Select'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === 'amenities' && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Hotel Amenities</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">General</h3>
                    <ul className="space-y-2">
                      {hotel.amenities.slice(0, 4).map((amenity, index) => (
                        <li key={index} className="flex items-center">
                          <Check size={16} className="text-green-600 mr-2" />
                          <span className="text-gray-700">{amenity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Services</h3>
                    <ul className="space-y-2">
                      {hotel.amenities.slice(4, 8).map((amenity, index) => (
                        <li key={index} className="flex items-center">
                          <Check size={16} className="text-green-600 mr-2" />
                          <span className="text-gray-700">{amenity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Outdoors</h3>
                    <ul className="space-y-2">
                      {hotel.amenities.slice(8).map((amenity, index) => (
                        <li key={index} className="flex items-center">
                          <Check size={16} className="text-green-600 mr-2" />
                          <span className="text-gray-700">{amenity}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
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
                      <div className="text-3xl font-bold text-gray-900">{hotel.rating}</div>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={14} 
                            className={i < Math.floor(hotel.rating) ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}
                          />
                        ))}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">{hotel.reviewCount} reviews</div>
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
                  {hotel.guestReviews.map(review => (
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
                  <span className="text-3xl font-bold text-gray-900">{hotel.price}</span>
                </div>
              </div>
              <p className="text-gray-500 text-sm mb-6">per night</p>
              
              <form className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Check In
                    </label>
                    <div className="relative">
                      <input 
                        type="date" 
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                        <Calendar size={16} className="text-gray-500" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Check Out
                    </label>
                    <div className="relative">
                      <input 
                        type="date" 
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                        <Calendar size={16} className="text-gray-500" />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Guests & Rooms
                  </label>
                  <div className="relative">
                    <select className="w-full border border-gray-300 rounded-md px-3 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500">
                      <option>2 adults, 1 room</option>
                      <option>2 adults, 2 children, 1 room</option>
                      <option>3 adults, 1 room</option>
                      <option>4 adults, 2 rooms</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <Users size={16} className="text-gray-500" />
                    </div>
                  </div>
                </div>
                
                <button 
                  type="submit" 
                  className="w-full bg-green-600 text-white py-3 rounded-md font-medium hover:bg-green-700 transition-colors"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab('rooms');
                  }}
                >
                  Check Availability
                </button>
              </form>
              
              <div className="mt-6">
                <p className="text-sm text-gray-600 flex items-center">
                  <Check size={16} className="text-green-600 mr-2" />
                  Free cancellation on most rooms
                </p>
                <p className="text-sm text-gray-600 flex items-center mt-2">
                  <Check size={16} className="text-green-600 mr-2" />
                  No prepayment needed
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default HotelDetails;
