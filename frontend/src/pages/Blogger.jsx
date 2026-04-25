import { useState, useEffect } from 'react';
import { Search, ChevronRight, ChevronLeft, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';

// Mock data
const mockBlogs = [
  {
    id: 1,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://images.unsplash.com/photo-1605259144164-811cfa061291?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTR8fG5hdHVyZSUyMG1vcm9jY298ZW58MHx8MHx8fDA%3D',
    category: 'Travel Tips'
  },
  {
    id: 2,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://images.unsplash.com/photo-1737210235283-7675f83efc59?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fG1vcm9jY2FuJTIwY3Vpc2luZXxlbnwwfHwwfHx8MA%3D%3D',
    category: 'Food'
  },
  {
    id: 3,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://plus.unsplash.com/premium_photo-1733493684045-24bd8f1a26d4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    category: 'Culture'
  },
  {
    id: 4,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://images.unsplash.com/photo-1661083098412-054431ab7112?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Zm9vZCUyMG1hcm9jfGVufDB8fDB8fHww0',
    category: 'Adventure'
  },
  {
    id: 5,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://images.unsplash.com/photo-1606819852165-126177dea9d9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fGN1bHR1cmUlMjBtYXJvY2FpbnxlbnwwfHwwfHx8MA%3D%3D',
    category: 'Nature'
  },
  {
    id: 6,
    title: 'Where to go when tired?',
    content: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.',
    imageUrl: 'https://images.unsplash.com/photo-1693532088390-d278b7cefed0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8Y2l0eSUyMGNhc2FibGFuY2F8ZW58MHx8MHx8fDA%3D',
    category: 'Relaxation'
  },
];

const regions = [
  'Marrakech', 'Fes', 'Chefchaouen', 'Casablanca', 'Sahara Desert', 'Atlas Mountains', 'Coastal Morocco'
];

const experiences = [
  'Culture & History', 'Food & Drink', 'Adventure', 'Relaxation & Wellness', 'Shopping', 'Nature & Outdoors'
];

const travelTypes = [
  'Luxury Travel', 'Budget Travel', 'Family Travel', 'Solo Travel', 'Road Trips'
];

const Blogger = () => {
  const [blogs, setBlogs] = useState([]);
  const [popularBlogs, setPopularBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  
  useEffect(() => {
    // Simulate API call to fetch blogs
    const fetchBlogs = async () => {
      try {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        setBlogs(mockBlogs);
        setPopularBlogs(mockBlogs.slice(0, 3));
      } catch (error) {
        console.error('Error fetching blogs:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchBlogs();
  }, []);

  return (
    <main>
      <div className="relative bg-cover bg-center h-64" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?w=1500&auto=format&fit=crop&q=80&ixlib=rb-4.1.0')" }}>
        <div className="absolute inset-0 bg-black bg-opacity-50"></div>
        <div className="relative h-full flex flex-col items-center justify-center text-center px-4">
          <h1 className="text-3xl font-bold text-white mb-4">
            Explore Morocco – Travel Stories, Tips & Hidden Gems
          </h1>
          <p className="text-white max-w-2xl">
            Discover the beauty, culture, and secrets of Morocco through our curated travel blogs.
          </p>
        </div>
      </div>
      
      <section className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Popular Blogs</h2>
          
          <div className="relative">
            <div className="flex overflow-x-auto space-x-4 pb-4 scroll-smooth hide-scrollbar">
              {loading ? (
                <div className="flex justify-center items-center w-full h-64">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
                </div>
              ) : (
                popularBlogs.map(blog => (
                  <Link 
                    key={blog.id}
                    to={`/blogs/${blog.id}`} 
                    className="flex-none w-64 md:w-80 bg-fw-light-green rounded-lg overflow-hidden shadow-md"
                  >
                    <div className="aspect-[3/2] overflow-hidden">
                      <img 
                        src={blog.imageUrl} 
                        alt={blog.title} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-green-800 mb-2">{blog.title}</h3>
                      <p className="text-sm text-gray-600 mb-4">{blog.content}</p>
                      <span className="text-blue-600 text-sm">Read More...</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
            
            <button className="absolute left-0 top-1/2 transform -translate-y-1/2 bg-white rounded-full shadow-lg p-2 hidden md:block">
              <ChevronLeft size={20} />
            </button>
            <button className="absolute right-0 top-1/2 transform -translate-y-1/2 bg-white rounded-full shadow-lg p-2 hidden md:block">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>
      
      <section className="py-8 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Blogs</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {blogs.map(blog => (
                    <Link 
                      key={blog.id} 
                      to={`/blogs/${blog.id}`}
                      className="bg-fw-light-green rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow"
                    >
                      <div className="aspect-[3/2] overflow-hidden">
                        <img 
                          src={blog.imageUrl} 
                          alt={blog.title} 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <h3 className="text-lg font-semibold text-green-800 mb-2">{blog.title}</h3>
                        <p className="text-sm text-gray-600 mb-4">{blog.content}</p>
                        <span className="text-blue-600 text-sm">Read More...</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-lg shadow-md mb-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Filter</h3>
                  <button 
                    onClick={() => setFilterOpen(!filterOpen)} 
                    className="lg:hidden flex items-center text-green-600 font-medium"
                  >
                    <Filter size={16} className="mr-1" />
                    {filterOpen ? 'Hide Filters' : 'Show Filters'}
                  </button>
                </div>
                
                <div className={`${filterOpen ? 'block' : 'hidden lg:block'}`}>
                  <div className="mb-6">
                    <h4 className="font-medium mb-2">By Region/City</h4>
                    <ul className="space-y-2">
                      {regions.map(region => (
                        <li key={region}>
                          <label className="flex items-center">
                            <input type="checkbox" className="mr-2" />
                            <span>{region}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="mb-6">
                    <h4 className="font-medium mb-2">By Experience/Activity</h4>
                    <ul className="space-y-2">
                      {experiences.map(experience => (
                        <li key={experience}>
                          <label className="flex items-center">
                            <input type="checkbox" className="mr-2" />
                            <span>{experience}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">By Type of Travel</h4>
                    <ul className="space-y-2">
                      {travelTypes.map(type => (
                        <li key={type}>
                          <label className="flex items-center">
                            <input type="checkbox" className="mr-2" />
                            <span>{type}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
              
              <div className={`${filterOpen ? 'block' : 'hidden lg:block'} bg-white p-6 rounded-lg shadow-md`}>
                <h3 className="text-lg font-semibold mb-4">Popular Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {['Morocco', 'Travel', 'Food', 'Sahara', 'Markets', 'Marrakech', 'Culture', 'Adventure', 'Photography', 'Tips'].map(tag => (
                    <span key={tag} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 cursor-pointer">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Blogger;
