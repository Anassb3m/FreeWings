
import { Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';

// Mock data for latest blogs
const blogs = [
  {
    id: 1,
    title: "Top 10 Morocco Experiences You Can't Miss",
    excerpt: 'From the vibrant souks of Marrakech to the serene landscapes of the Sahara, discover the essential experiences for your Moroccan adventure.',
    image: 'https://plus.unsplash.com/premium_photo-1733493684045-24bd8f1a26d4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    date: 'May 15, 2023',
    author: 'Sarah Johnson',
    category: 'Travel Tips'
  },
  {
    id: 2,
    title: 'Moroccan Cuisine: A Culinary Journey',
    excerpt: 'Explore the flavorful world of Moroccan cuisine, from tajines and couscous to mint tea and delicious pastries.',
    image: 'https://images.unsplash.com/photo-1737210235283-7675f83efc59?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fG1vcm9jY2FuJTIwY3Vpc2luZXxlbnwwfHwwfHx8MA%3D%3D',
    date: 'April 28, 2023',
    author: 'Ahmed Benali',
    category: 'Food'
  },
  {
    id: 3,
    title: 'Sustainable Tourism in Morocco: How to Travel Responsibly',
    excerpt: 'Learn how to minimize your environmental impact while maximizing your Moroccan travel experience.',
    image: 'https://images.unsplash.com/photo-1605259144164-811cfa061291?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTR8fG5hdHVyZSUyMG1vcm9jY298ZW58MHx8MHx8fDA%3D',
    date: 'April 10, 2023',
    author: 'Emma Roberts',
    category: 'Eco Tourism'
  }
];

const LatestBlogs = () => {
  return (
    <section className="py-12 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Newspaper size={24} className="text-green-600 mr-2" />
            <h2 className="text-3xl font-bold">Latest from Our Blog</h2>
          </div>
          
          <Link to="/blogger" className="text-green-600 hover:text-green-700 font-medium">
            View all articles
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {blogs.map(blog => (
            <Link 
              key={blog.id} 
              to={`/blogs/${blog.id}`}
              className="bg-fw-light-green rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="relative h-48">
                <img 
                  src={blog.image} 
                  alt={blog.title} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-0 left-0 bg-green-600 text-white text-xs px-3 py-1">
                  {blog.category}
                </div>
              </div>
              <div className="p-6">
                <div className="text-sm text-gray-500 mb-2">{blog.date} • By {blog.author}</div>
                <h3 className="text-lg font-semibold mb-2">{blog.title}</h3>
                <p className="text-gray-600 text-sm">{blog.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LatestBlogs;
