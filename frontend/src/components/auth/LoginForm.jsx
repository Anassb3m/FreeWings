
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const LoginForm = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      // For demo purposes, we're just simulating a login
      // In a real app, we would call the login API endpoint
      console.log('Login attempt with:', formData);
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Simulate successful login
      localStorage.setItem('user', JSON.stringify({ email: formData.email, role: 'traveler' }));
      navigate('/');
    } catch (error) {
      console.error('Login failed:', error);
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-lg shadow-lg max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">LOGIN</h1>
      
      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="email" className="sr-only">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            className="w-full px-4 py-3 border rounded-md"
            required
          />
        </div>
        
        <div className="mb-6">
          <label htmlFor="password" className="sr-only">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Password"
            className="w-full px-4 py-3 border rounded-md"
            required
          />
        </div>
        
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-2">
            <button type="button" className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
              <span>G</span>
            </button>
            <button type="button" className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
              <span>f</span>
            </button>
            <button type="button" className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
              <span>in</span>
            </button>
          </div>
        </div>
        
        <button
          type="submit"
          className="w-full bg-fw-light-green text-fw-dark-blue border border-fw-dark-blue font-semibold py-3 rounded-full hover:bg-green-200 transition-colors"
          disabled={loading}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      
      <p className="text-center mt-6">
        you don't have an account?{' '}
        <Link to="/auth/register" className="text-blue-600 hover:underline">
          create
        </Link>
      </p>
    </div>
  );
};

export default LoginForm;
