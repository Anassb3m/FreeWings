import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, MapPin, Calendar, Star, Settings, LogOut, Edit, Trash2, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Mock data for Traveler Dashboard
const travelerData = {
  favorites: [
    {
      id: 1,
      name: 'Sahara Desert Tour',
      type: 'tour',
      image: 'https://images.unsplash.com/photo-1518782347709-e36d6ef421ed?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    },
    {
      id: 2,
      name: 'Marrakech',
      type: 'destination',
      image: 'https://images.unsplash.com/photo-1597212618440-806262de4f6b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    },
    {
      id: 3,
      name: 'Riad Tazi',
      type: 'hotel',
      image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    }
  ],
  recentReviews: [
    {
      id: 1,
      itemName: 'Riad Tazi',
      itemType: 'hotel',
      rating: 4,
      comment: 'Beautiful riad with excellent service. The breakfast was amazing!',
      date: '2023-04-15'
    },
    {
      id: 2,
      itemName: 'Sahara Desert Tour',
      itemType: 'tour',
      rating: 5,
      comment: 'Unforgettable experience! Our guide Ahmed was knowledgeable and friendly.',
      date: '2023-03-20'
    }
  ],
  upcomingTrips: [
    {
      id: 1,
      name: 'Essaouira Weekend Getaway',
      startDate: '2023-06-15',
      endDate: '2023-06-18',
      image: 'https://images.unsplash.com/photo-1547235001-d703406d3f17?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    }
  ]
};

// Mock data for Professional Dashboard
const professionalData = {
  listings: [
    {
      id: 1,
      name: 'Marrakech Food Tour',
      type: 'tour',
      status: 'active',
      bookings: 12,
      rating: 4.7,
      image: 'https://images.unsplash.com/photo-1517425504373-d82394d67a23?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    },
    {
      id: 2,
      name: 'Atlas Mountains Trek',
      type: 'tour',
      status: 'active',
      bookings: 8,
      rating: 4.9,
      image: 'https://images.unsplash.com/photo-1588636142475-a62d56692870?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    }
  ],
  upcomingBookings: [
    {
      id: 1,
      tourName: 'Marrakech Food Tour',
      customerName: 'Sophie Martin',
      date: '2023-05-25',
      people: 2,
      status: 'confirmed'
    },
    {
      id: 2,
      tourName: 'Atlas Mountains Trek',
      customerName: 'James Wilson',
      date: '2023-06-03',
      people: 4,
      status: 'confirmed'
    }
  ],
  verificationStatus: 'verified' // 'pending', 'verified', 'rejected'
};

// Mock data for Admin Dashboard
const adminData = {
  stats: {
    users: 1245,
    bookings: 368,
    destinations: 42,
    reviews: 892
  },
  recentListings: [
    {
      id: 1,
      name: 'Le Jardin Secret',
      type: 'restaurant',
      owner: 'Rachid Benali',
      status: 'pending',
      dateSubmitted: '2023-05-18'
    },
    {
      id: 2,
      name: 'Blue Waves Surf School',
      type: 'activity',
      owner: 'Karim Zidane',
      status: 'approved',
      dateSubmitted: '2023-05-16'
    },
    {
      id: 3,
      name: 'Medina Heritage Tour',
      type: 'tour',
      owner: 'Fatima Lahrichi',
      status: 'pending',
      dateSubmitted: '2023-05-15'
    }
  ],
  flaggedReviews: [
    {
      id: 1,
      content: 'This place is terrible, avoid at all costs...',
      author: 'anonymous123',
      item: 'Desert Luxury Camp',
      reason: 'inappropriate language',
      dateReported: '2023-05-17'
    }
  ]
};

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const { user, userRole, logout } = useAuth();
  const navigate = useNavigate();
  
  useEffect(() => {
    // If we had a real API, we would fetch user data here
    // For example: fetchUserData(user.id)
    console.log("Dashboard mounted, user role:", userRole);
  }, [userRole]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };
  
  const renderTravelerDashboard = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {activeTab === 'profile' && (
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex flex-col items-center">
              <img src={user.avatar || "https://i.pravatar.cc/150?img=3"} alt={user.name} className="w-24 h-24 rounded-full mb-4" />
              <h3 className="text-xl font-semibold">{user.name}</h3>
              <p className="text-gray-500">{user.email}</p>
              <p className="text-green-600 mt-2">Traveler</p>
              <p className="text-sm text-gray-500 mt-1">Member since {user.joinedDate}</p>
              <button 
                onClick={() => navigate('/user/edit-profile')} 
                className="mt-4 bg-green-100 text-green-700 px-4 py-2 rounded-full hover:bg-green-200"
              >
                Edit Profile
              </button>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Account Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Reviews</span>
                <span className="font-medium">{travelerData.recentReviews.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Favorites</span>
                <span className="font-medium">{travelerData.favorites.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Upcoming Trips</span>
                <span className="font-medium">{travelerData.upcomingTrips.length}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Upcoming Trips</h3>
            {travelerData.upcomingTrips.length > 0 ? (
              <div className="space-y-4">
                {travelerData.upcomingTrips.map(trip => (
                  <div key={trip.id} className="flex items-center">
                    <img src={trip.image} alt={trip.name} className="w-16 h-12 object-cover rounded mr-3" />
                    <div>
                      <p className="font-medium">{trip.name}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No upcoming trips</p>
            )}
            <div className="mt-4">
              <button 
                onClick={() => navigate('/tours')} 
                className="text-green-600 text-sm hover:underline"
              >
                Browse tours
              </button>
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'favorites' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">My Favorites</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {travelerData.favorites.map(item => (
              <Link 
                key={item.id} 
                to={`/${item.type}s/${item.id}`} 
                className="bg-white rounded-lg overflow-hidden shadow hover:shadow-md transition-shadow"
              >
                <div className="h-40">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="text-sm text-gray-500 capitalize">{item.type}</p>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      // This would call API endpoint to remove from favorites
                      console.log(`Remove ${item.name} from favorites`);
                    }}
                    className="mt-2 text-red-600 text-sm hover:underline flex items-center"
                  >
                    <Trash2 size={14} className="mr-1" /> Remove from favorites
                  </button>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
      
      {activeTab === 'reviews' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">My Reviews</h2>
          <div className="space-y-6">
            {travelerData.recentReviews.map(review => (
              <div key={review.id} className="bg-white p-6 rounded-lg shadow">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold">{review.itemName}</h3>
                    <p className="text-sm text-gray-500 capitalize">{review.itemType}</p>
                  </div>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} className={`${i < review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} />
                    ))}
                  </div>
                </div>
                <p className="text-gray-600 mb-2">{review.comment}</p>
                <p className="text-xs text-gray-500">Posted on {new Date(review.date).toLocaleDateString()}</p>
                <div className="flex space-x-2 mt-3">
                  <button 
                    onClick={() => {
                      // This would navigate to edit review page or open modal
                      console.log(`Edit review ${review.id}`);
                    }}
                    className="text-blue-600 text-sm hover:underline flex items-center"
                  >
                    <Edit size={14} className="mr-1" /> Edit
                  </button>
                  <button 
                    onClick={() => {
                      // This would call API endpoint to delete review
                      console.log(`Delete review ${review.id}`);
                    }}
                    className="text-red-600 text-sm hover:underline flex items-center"
                  >
                    <Trash2 size={14} className="mr-1" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {activeTab === 'settings' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">Account Settings</h2>
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              // This would call API endpoint to update profile
              console.log("Update profile");
            }} className="space-y-4">
              <div>
                <label className="block text-gray-700 mb-1">Full Name</label>
                <input 
                  type="text" 
                  defaultValue={user.name} 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Email Address</label>
                <input 
                  type="email" 
                  defaultValue={user.email} 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Phone Number</label>
                <input 
                  type="text" 
                  placeholder="Add your phone number" 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <button 
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                Save Changes
              </button>
            </form>
            
            <hr className="my-8" />
            
            <h3 className="text-lg font-semibold mb-4">Password & Security</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              // This would call API endpoint to update password
              console.log("Update password");
            }} className="space-y-4">
              <div>
                <label className="block text-gray-700 mb-1">Current Password</label>
                <input 
                  type="password" 
                  placeholder="Enter current password" 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">New Password</label>
                <input 
                  type="password" 
                  placeholder="Enter new password" 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Confirm New Password</label>
                <input 
                  type="password" 
                  placeholder="Confirm new password" 
                  className="w-full border border-gray-300 rounded px-3 py-2" 
                />
              </div>
              <button 
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
  
  const renderProfessionalDashboard = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {activeTab === 'profile' && (
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex flex-col items-center">
              <img src={user.avatar || "https://i.pravatar.cc/150?img=8"} alt={user.name} className="w-24 h-24 rounded-full mb-4" />
              <h3 className="text-xl font-semibold">{user.name}</h3>
              <p className="text-gray-500">{user.email}</p>
              <div className="mt-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                Professional
              </div>
              <p className="text-sm text-gray-500 mt-1">Member since {user.joinedDate}</p>
              <button 
                onClick={() => navigate('/professional/edit-profile')}
                className="mt-4 bg-green-100 text-green-700 px-4 py-2 rounded-full hover:bg-green-200"
              >
                Edit Business Profile
              </button>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Verification Status</h3>
            <div className="flex items-center">
              {professionalData.verificationStatus === 'verified' ? (
                <>
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-green-600">Verified</p>
                    <p className="text-sm text-gray-500">Your business is verified and active</p>
                  </div>
                </>
              ) : professionalData.verificationStatus === 'pending' ? (
                <>
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mr-3">
                    <AlertCircle className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="font-medium text-yellow-600">Pending Verification</p>
                    <p className="text-sm text-gray-500">Your application is being reviewed</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mr-3">
                    <AlertCircle className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <p className="font-medium text-red-600">Verification Failed</p>
                    <p className="text-sm text-gray-500">Please update your information</p>
                  </div>
                </>
              )}
            </div>
            {professionalData.verificationStatus !== 'verified' && (
              <button 
                onClick={() => navigate('/professional/verification')}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
              >
                {professionalData.verificationStatus === 'pending' ? 'View Application' : 'Complete Verification'}
              </button>
            )}
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Listings</span>
                <span className="font-medium">{professionalData.listings.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Upcoming Bookings</span>
                <span className="font-medium">{professionalData.upcomingBookings.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Average Rating</span>
                <span className="font-medium">
                  {professionalData.listings.reduce((acc, curr) => acc + curr.rating, 0) / professionalData.listings.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'listings' && (
        <div className="lg:col-span-3">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">My Listings</h2>
            <button 
              onClick={() => navigate('/professional/create-listing')}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              + Add New Listing
            </button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {professionalData.listings.map(listing => (
              <div key={listing.id} className="bg-white rounded-lg overflow-hidden shadow">
                <div className="relative h-40">
                  <img src={listing.image} alt={listing.name} className="w-full h-full object-cover" />
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-medium 
                    ${listing.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                    {listing.status.toUpperCase()}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold">{listing.name}</h3>
                  <p className="text-sm text-gray-500 capitalize">{listing.type}</p>
                  <div className="flex items-center mt-2 mb-3">
                    <Star size={16} className="text-yellow-500 fill-yellow-500 mr-1" />
                    <span className="text-sm">{listing.rating} • {listing.bookings} bookings</span>
                  </div>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => navigate(`/professional/edit-listing/${listing.id}`)}
                      className="flex-1 bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => {
                        // This would call API endpoint to toggle listing status
                        console.log(`Toggle status for listing ${listing.id}`);
                      }}
                      className="flex-1 bg-gray-100 text-gray-700 px-3 py-1 rounded hover:bg-gray-200"
                    >
                      {listing.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {activeTab === 'bookings' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">Upcoming Bookings</h2>
          
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tour</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">People</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {professionalData.upcomingBookings.map(booking => (
                  <tr key={booking.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{booking.tourName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{booking.customerName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{new Date(booking.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{booking.people}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs
                        ${booking.status === 'confirmed' ? 'bg-green-100 text-green-800' : 
                          booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button 
                        onClick={() => navigate(`/professional/booking/${booking.id}`)}
                        className="text-green-600 hover:text-green-900 mr-3"
                      >
                        View
                      </button>
                      <button 
                        onClick={() => {
                          // This would open a contact form or modal
                          console.log(`Contact customer for booking ${booking.id}`);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Contact
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
  
  const renderAdminDashboard = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {activeTab === 'profile' && (
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex flex-col items-center">
              <img src={user.avatar || "https://i.pravatar.cc/150?img=5"} alt={user.name} className="w-24 h-24 rounded-full mb-4" />
              <h3 className="text-xl font-semibold">{user.name}</h3>
              <p className="text-gray-500">{user.email}</p>
              <div className="mt-2 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
                Administrator
              </div>
              <p className="text-sm text-gray-500 mt-1">Member since {user.joinedDate}</p>
              <button 
                onClick={() => navigate('/admin/edit-profile')}
                className="mt-4 bg-green-100 text-green-700 px-4 py-2 rounded-full hover:bg-green-200"
              >
                Edit Admin Profile
              </button>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-center">
              <div className="text-4xl font-bold text-green-600">{adminData.stats.users}</div>
              <div className="text-sm text-gray-500">Total Users</div>
            </div>
            <button 
              onClick={() => navigate('/admin/users')}
              className="w-full mt-4 text-green-600 text-sm hover:underline"
            >
              Manage Users
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600">{adminData.stats.bookings}</div>
              <div className="text-sm text-gray-500">Total Bookings</div>
            </div>
            <button 
              onClick={() => navigate('/admin/bookings')}
              className="w-full mt-4 text-blue-600 text-sm hover:underline"
            >
              View All Bookings
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-center">
              <div className="text-4xl font-bold text-yellow-600">{adminData.stats.reviews}</div>
              <div className="text-sm text-gray-500">Total Reviews</div>
            </div>
            <button 
              onClick={() => setActiveTab('reviews')}
              className="w-full mt-4 text-yellow-600 text-sm hover:underline"
            >
              Manage Reviews
            </button>
          </div>
        </div>
      )}
      
      {activeTab === 'manage-listings' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">Recent Listing Submissions</h2>
          
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Owner</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {adminData.recentListings.map(listing => (
                  <tr key={listing.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{listing.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm capitalize">{listing.type}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{listing.owner}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{listing.dateSubmitted}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs
                        ${listing.status === 'approved' ? 'bg-green-100 text-green-800' : 
                          listing.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                        {listing.status.charAt(0).toUpperCase() + listing.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button 
                        onClick={() => navigate(`/admin/review-listing/${listing.id}`)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        Review
                      </button>
                      {listing.status === 'pending' && (
                        <>
                          <button 
                            onClick={() => {
                              // This would call API endpoint to approve listing
                              console.log(`Approve listing ${listing.id}`);
                            }}
                            className="text-green-600 hover:text-green-900 mr-3"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => {
                              // This would call API endpoint to reject listing
                              console.log(`Reject listing ${listing.id}`);
                            }}
                            className="text-red-600 hover:text-red-900"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="mt-6 flex justify-between">
            <button 
              onClick={() => navigate('/admin/destinations')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Manage Destinations
            </button>
            <button 
              onClick={() => navigate('/admin/hotels')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Manage Hotels
            </button>
            <button 
              onClick={() => navigate('/admin/restaurants')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Manage Restaurants
            </button>
            <button 
              onClick={() => navigate('/admin/tours')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Manage Tours
            </button>
          </div>
        </div>
      )}
      
      {activeTab === 'reviews' && (
        <div className="lg:col-span-3">
          <h2 className="text-2xl font-bold mb-6">Flagged Reviews</h2>
          
          {adminData.flaggedReviews.length > 0 ? (
            <div className="space-y-6">
              {adminData.flaggedReviews.map(review => (
                <div key={review.id} className="bg-white p-6 rounded-lg shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold">{review.item}</h3>
                      <p className="text-sm text-gray-500">By {review.author}</p>
                    </div>
                    <div className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs">
                      Flagged: {review.reason}
                    </div>
                  </div>
                  <p className="text-gray-600 mb-2">"{review.content}"</p>
                  <p className="text-xs text-gray-500">Reported on {review.dateReported}</p>
                  <div className="flex space-x-3 mt-4">
                    <button 
                      onClick={() => {
                        // This would call API endpoint to keep review
                        console.log(`Keep review ${review.id}`);
                      }}
                      className="bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200"
                    >
                      Keep Review
                    </button>
                    <button 
                      onClick={() => {
                        // This would call API endpoint to delete review
                        console.log(`Delete review ${review.id}`);
                      }}
                      className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200"
                    >
                      Delete Review
                    </button>
                    <button 
                      onClick={() => {
                        // This would open contact form or modal
                        console.log(`Contact author of review ${review.id}`);
                      }}
                      className="bg-gray-100 text-gray-700 px-3 py-1 rounded hover:bg-gray-200"
                    >
                      Contact Author
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-6 rounded-lg shadow text-center">
              <p className="text-gray-500">No flagged reviews at this time</p>
            </div>
          )}
          
          <div className="mt-6">
            <button 
              onClick={() => navigate('/admin/all-reviews')}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              View All Reviews
            </button>
          </div>
        </div>
      )}
    </div>
  );
  
  // Dashboard sidebar with role-specific menu items
  const renderDashboardSidebar = () => {
    let menuItems = [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];

    // Add role-specific menu items
    if (userRole === 'traveler') {
      menuItems = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'favorites', label: 'My Favorites', icon: MapPin },
        { id: 'reviews', label: 'My Reviews', icon: Star },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    } else if (userRole === 'professional') {
      menuItems = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'listings', label: 'My Listings', icon: MapPin },
        { id: 'bookings', label: 'Bookings', icon: Calendar },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    } else if (userRole === 'admin') {
      menuItems = [
        { id: 'profile', label: 'Dashboard', icon: User },
        { id: 'manage-listings', label: 'Manage Listings', icon: MapPin },
        { id: 'reviews', label: 'Review Management', icon: Star },
      ];
    }

    return (
      <div className="lg:col-span-1">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4">Dashboard Menu</h2>
            <nav className="space-y-2">
              {menuItems.map(item => (
                <button 
                  key={item.id}
                  className={`flex items-center w-full p-3 rounded-lg ${activeTab === item.id ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100'}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <item.icon size={18} className="mr-2" />
                  {item.label}
                </button>
              ))}
              
              <button 
                onClick={handleLogout}
                className="flex items-center w-full p-3 rounded-lg text-red-600 hover:bg-red-50"
              >
                <LogOut size={18} className="mr-2" />
                Logout
              </button>
            </nav>
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="py-8 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">
          {userRole === 'admin' ? 'Admin Dashboard' : 
           userRole === 'professional' ? 'Professional Dashboard' : 
           'My Dashboard'}
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {renderDashboardSidebar()}
          
          <div className="lg:col-span-3">
            {userRole === 'traveler' && renderTravelerDashboard()}
            {userRole === 'professional' && renderProfessionalDashboard()}
            {userRole === 'admin' && renderAdminDashboard()}
          </div>
        </div>
      </div>
    </main>
  );
};

export default Dashboard;
