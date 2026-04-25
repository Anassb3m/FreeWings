
import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from "sonner";

const Login = () => {
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [remember, setRemember] = useState(false);
  const { login, isAuthenticated, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the page that the user was trying to access before being redirected to login
  const from = location.state?.from?.pathname || '/';
  
  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) {
      // Redirect to the appropriate dashboard based on user role
      navigate(getDashboardPath(), { replace: true });
    }
  }, [isAuthenticated, navigate, getDashboardPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }
    
    try {
      setIsLoading(true);
      const userData = await login(email, password);
      
      // After successful login, redirect based on user role
      const dashboardPath = getDashboardPath();
      navigate(dashboardPath, { replace: true });
      
    } catch (error) {
      console.error(error);
      // Error is already handled in the login function
    } finally {
      setIsLoading(false);
    }
  };

  // Display test account data for easy login
  const testAccounts = [
    {
      role: 'Traveler Account',
      email: 'traveler@freewings.com',
      password: 'traveler123'
    },
    {
      role: 'Professional Account',
      email: 'professional@freewings.com',
      password: 'professional123'
    },
    {
      role: 'Admin Account',
      email: 'admin@freewings.com',
      password: 'admin123'
    }
  ];

  const setTestAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-fw-green to-white py-12 px-4 hero-pattern">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className={`transition-opacity duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <div className="bg-white bg-opacity-10 backdrop-blur-sm p-8 rounded-lg shadow-lg">
              <img 
                src="/lovable-uploads/50e4822b-c7af-4a2e-bbd8-9efa59780e70.png" 
                alt="FreeWings Logo" 
                className="h-16 mb-8"
              />
              <h1 className="text-4xl font-bold mb-4 text-fw-dark-blue">
                Welcome to the<br />
                best tourism<br />
                website in<br />
                Morocco
              </h1>
            </div>
          </div>
          
          <div className={`transition-opacity duration-500 delay-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <div className="bg-white p-8 rounded-lg shadow-md">
              <h2 className="text-2xl font-bold text-center mb-6">Login</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    id="password"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                      Remember me
                    </label>
                  </div>
                  <Link to="/auth/forgot-password" className="text-sm font-medium text-green-600 hover:text-green-500">
                    Forgot password?
                  </Link>
                </div>
                
                <button
                  type="submit"
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                  disabled={isLoading}
                >
                  {isLoading ? 'Logging in...' : 'Login'}
                </button>
              </form>
              
              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  Don't have an account?{' '}
                  <Link to="/auth/register" className="font-medium text-green-600 hover:text-green-500">
                    Sign up here
                  </Link>
                </p>
              </div>
              
              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">Test Accounts</span>
                  </div>
                </div>
                
                <div className="mt-4 grid grid-cols-1 gap-3">
                  {testAccounts.map((account, index) => (
                    <div key={index} className="border border-gray-200 rounded-md p-3 text-sm">
                      <h3 className="font-medium">{account.role}</h3>
                      <p>Email: {account.email}</p>
                      <p>Password: {account.password}</p>
                      <button 
                        type="button"
                        onClick={() => setTestAccount(account)}
                        className="mt-2 text-xs bg-gray-100 hover:bg-gray-200 text-gray-800 px-2 py-1 rounded"
                      >
                        Use this account
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
