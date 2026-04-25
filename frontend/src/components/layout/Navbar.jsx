
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, User, LogOut } from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const { isAuthenticated, user, userRole, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleProfileMenu = () => {
    setIsProfileMenuOpen(!isProfileMenuOpen);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get the appropriate dashboard path based on user role
  const dashboardPath = getDashboardPath();

  // Role-specific dashboard labels
  const getDashboardLabel = () => {
    switch(userRole) {
      case 'admin':
        return 'Admin Control Panel';
      case 'professional':
        return 'Professional Dashboard';
      default:
        return 'My Dashboard';
    }
  };

  return (
    <nav className="bg-fw-green border-b border-green-200">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0">
              <Logo />
            </Link>
            <div className="hidden md:ml-6 md:flex md:space-x-8">
              <Link to="/" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Home
              </Link>
              <Link to="/blogger" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Blogger
              </Link>
              <Link to="/destinations" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Destinations
              </Link>
              <Link to="/tours" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Tours
              </Link>
              <Link to="/hotels" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Hotels
              </Link>
              <Link to="/restaurants" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Restaurants
              </Link>
              <Link to="/about" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                About us
              </Link>
              <Link to="/contact" className="px-3 py-2 text-sm font-medium hover:text-green-700">
                Contact
              </Link>
            </div>
          </div>
          <div className="flex items-center">            
            {isAuthenticated ? (
              <div className="relative">
                <button 
                  onClick={toggleProfileMenu} 
                  className="flex items-center gap-2 p-2 rounded-full hover:bg-green-200"
                  aria-label="Open user menu"
                  aria-expanded={isProfileMenuOpen}
                >
                  <img 
                    src={user.avatar || `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70)}`} 
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover border border-green-300" 
                  />
                  <span className="hidden md:inline-block font-medium text-sm">{user.name}</span>
                </button>
                
                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-10">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="font-medium text-sm">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                      <div className="mt-1 text-xs inline-block px-2 py-1 bg-green-100 text-green-800 rounded-full">
                        {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                      </div>
                    </div>
                    <Link 
                      to={dashboardPath} 
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      {getDashboardLabel()}
                    </Link>
                    {userRole === 'professional' && (
                      <>
                        <Link 
                          to="/professional/listings" 
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          My Listings
                        </Link>
                        <Link 
                          to="/professional/bookings" 
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          Bookings
                        </Link>
                      </>
                    )}
                    {userRole === 'traveler' && (
                      <>
                        <Link 
                          to="/user/favorites" 
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          My Favorites
                        </Link>
                        <Link 
                          to="/user/reviews" 
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          My Reviews
                        </Link>
                      </>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      <LogOut size={16} className="mr-2" /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/auth/login" className="text-sm font-medium px-4 py-2 hover:text-green-700">
                  Login
                </Link>
                <Link to="/auth/register" className="bg-white text-green-600 hover:bg-green-50 text-sm font-medium px-4 py-2 rounded-full">
                  Sign Up
                </Link>
              </div>
            )}
            <button className="md:hidden ml-2" onClick={toggleMenu} aria-label="Toggle menu">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu, show/hide based on menu state */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link to="/" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Home
            </Link>
            <Link to="/blogger" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Blogger
            </Link>
            <Link to="/destinations" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Destinations
            </Link>
            <Link to="/tours" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Tours
            </Link>
            <Link to="/hotels" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Hotels
            </Link>
            <Link to="/restaurants" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Restaurants
            </Link>
            <Link to="/about" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              About us
            </Link>
            <Link to="/contact" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
              Contact
            </Link>
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath} className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
                  {getDashboardLabel()}
                </Link>
                <button 
                  onClick={handleLogout}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-green-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/auth/login" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
                  Login
                </Link>
                <Link to="/auth/register" className="block px-3 py-2 rounded-md text-base font-medium hover:bg-green-200">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
