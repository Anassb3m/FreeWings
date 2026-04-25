
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, User, Tag, Share2 } from 'lucide-react';
import { toast } from "sonner";

// Mock data for a single blog
const mockBlog = {
  id: 1,
  title: "Top 10 Morocco Experiences You Can't Miss",
  content: `
    <p>Morocco is a country that captivates with its sensory-rich culture, stunning landscapes, and warm hospitality. From the vibrant markets of Marrakech to the serene beauty of the Sahara Desert, this North African gem offers experiences that stay with travelers long after they've returned home.</p>
    
    <h2>1. Explore the Ancient Medinas</h2>
    <p>Getting lost in the labyrinthine streets of Morocco's ancient medinas is an experience like no other. Fez boasts the world's largest car-free urban area, where donkeys and handcarts are the main modes of transportation. Marrakech's medina pulsates with energy, especially around Jemaa el-Fnaa square, which transforms into an open-air theater of musicians, storytellers, and food vendors as night falls.</p>
    
    <h2>2. Stay in a Traditional Riad</h2>
    <p>For an authentic Moroccan experience, skip the chain hotels and opt for a stay in a traditional riad. These historic houses built around a central courtyard often feature stunning tilework, fountains, and rooftop terraces with views over the medina. Many have been lovingly restored into boutique accommodations that offer an oasis of calm amid the bustling city.</p>
    
    <h2>3. Witness the Sunset Over the Sahara</h2>
    <p>There's nothing quite like watching the sun set over the undulating dunes of the Sahara Desert. A camel trek to a desert camp in Merzouga or Zagora allows you to experience the changing colors of the sand as day turns to night, followed by stargazing in some of the clearest skies you'll ever see.</p>
    
    <h2>4. Savor Moroccan Cuisine</h2>
    <p>Moroccan food is a journey for the senses, blending influences from Berber, Arabic, Andalusian, and Mediterranean cultures. Don't miss trying a traditional tagine, slow-cooked stews named after the conical earthenware pots they're cooked in. Other culinary highlights include fluffy couscous, pastilla (a sweet and savory pie), and endless cups of mint tea, the country's symbol of hospitality.</p>
    
    <h2>5. Visit the Blue City of Chefchaouen</h2>
    <p>Nestled in the Rif Mountains, Chefchaouen is famous for its striking blue-washed buildings that create a dreamlike atmosphere. This photogenic town offers a more relaxed pace than Morocco's imperial cities and serves as a perfect base for hiking in the surrounding mountains.</p>
    
    <h2>6. Experience a Traditional Hammam</h2>
    <p>For a deep cultural immersion, visit a traditional hammam (bathhouse). This ritual of cleansing involves steam rooms, scrubbing with black soap made from olive oil, and often a vigorous massage. It's a social as well as a purification experience that leaves you feeling refreshed and revitalized.</p>
    
    <h2>7. Shop in the Souks</h2>
    <p>Morocco's souks (markets) are a shopper's paradise, offering everything from handwoven carpets and leather goods to brass lanterns and colorful ceramics. Embrace the art of haggling, which is both expected and part of the fun. Take your time, drink tea with shopkeepers, and enjoy the process as much as the purchases.</p>
    
    <h2>8. Hike in the Atlas Mountains</h2>
    <p>Rising majestically between the arid landscape of the Sahara and the temperate coast, the Atlas Mountains offer spectacular trekking opportunities. From day hikes to multi-day expeditions, including the challenge of climbing North Africa's highest peak, Mount Toubkal, there are trails for all levels of hikers.</p>
    
    <h2>9. Relax on the Atlantic Coast</h2>
    <p>Morocco's long Atlantic coastline is dotted with charming fishing villages and laid-back beach towns. Essaouira, with its fortified medina and working port, combines history with a vibrant arts scene and world-class windsurfing. Further south, Taghazout has become a mecca for surfers from around the world.</p>
    
    <h2>10. Visit the Roman Ruins of Volubilis</h2>
    <p>Step back in time at Volubilis, Morocco's best-preserved Roman ruins. Once a distant outpost of the Roman Empire, the site features impressive mosaics, triumphant arches, and stately columns, all set against the backdrop of rolling hills and olive groves.</p>
    
    <p>Whether you're seeking adventure, cultural immersion, culinary delights, or simply relaxation, Morocco offers experiences that will stay with you forever. The key to enjoying this diverse country is to embrace its pace, traditions, and the warm hospitality of its people.</p>
  `,
  excerpt: 'From the vibrant souks of Marrakech to the serene landscapes of the Sahara, discover the essential experiences for your Moroccan adventure.',
  image: 'https://images.unsplash.com/photo-1605259144164-811cfa061291?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTR8fG5hdHVyZSUyMG1vcm9jY298ZW58MHx8MHx8fDA%3Dg',
  date: 'May 15, 2023',
  author: {
    name: 'Sarah Johnson',
    avatar: 'https://i.pravatar.cc/150?img=1',
    bio: 'Travel writer and photographer with a passion for exploring North African culture and landscapes.'
  },
  category: 'Travel Tips',
  tags: ['Morocco', 'Travel Tips', 'Adventure', 'Culture', 'Food'],
  relatedBlogs: [
    {
      id: 2,
      title: 'Moroccan Cuisine: A Culinary Journey',
      excerpt: 'Explore the flavorful world of Moroccan cuisine, from tajines and couscous to mint tea and delicious pastries.',
      image: 'https://images.unsplash.com/photo-1737210235283-7675f83efc59?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fG1vcm9jY2FuJTIwY3Vpc2luZXxlbnwwfHwwfHx8MA%3D%3D',
      date: 'April 28, 2023',
      author: 'Ahmed Benali'
    },
    {
      id: 3,
      title: 'Sustainable Tourism in Morocco: How to Travel Responsibly',
      excerpt: 'Learn how to minimize your environmental impact while maximizing your Moroccan travel experience.',
      image: 'https://plus.unsplash.com/premium_photo-1733493684045-24bd8f1a26d4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      date: 'April 10, 2023',
      author: 'Emma Roberts'
    }
  ]
};

const BlogDetails = () => {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        // In a real app, this would be an API call
        // const response = await fetch(`/api/blogs/${id}`);
        // const data = await response.json();
        
        // Using mock data for now
        setLoading(false);
        setBlog(mockBlog);
      } catch (error) {
        console.error('Error fetching blog:', error);
        setLoading(false);
        toast.error('Failed to load blog details');
      }
    };

    fetchBlog();
    // Scroll to top when blog changes
    window.scrollTo(0, 0);
  }, [id]);

  const handleShare = () => {
    // In a real app, implement actual sharing functionality
    if (navigator.share) {
      navigator
        .share({
          title: blog.title,
          text: blog.excerpt,
          url: window.location.href,
        })
        .then(() => console.log('Successful share'))
        .catch((error) => console.log('Error sharing:', error));
    } else {
      // Fallback for browsers that don't support navigator.share
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold mb-4">Blog not found</h2>
        <p>The article you are looking for doesn't exist or has been removed.</p>
      </div>
    );
  }

  return (
    <main className="py-8 px-4 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        {/* Blog Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">{blog.title}</h1>
          
          <div className="flex flex-wrap items-center text-gray-600 gap-4 mb-6">
            <div className="flex items-center">
              <Calendar size={16} className="mr-1" />
              <span>{blog.date}</span>
            </div>
            <div className="flex items-center">
              <User size={16} className="mr-1" />
              <span>By {blog.author.name}</span>
            </div>
            <div className="flex items-center">
              <Tag size={16} className="mr-1" />
              <span>{blog.category}</span>
            </div>
          </div>
          
          <div className="relative h-80 rounded-lg overflow-hidden">
            <img
              src={blog.image}
              alt={blog.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        
        {/* Blog Content */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div 
            className="prose prose-green max-w-none"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
          
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-2">
                {blog.tags.map((tag, index) => (
                  <span key={index} className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                    #{tag}
                  </span>
                ))}
              </div>
              
              <button 
                onClick={handleShare}
                className="flex items-center text-gray-600 hover:text-green-600"
              >
                <Share2 size={18} className="mr-1" />
                Share
              </button>
            </div>
          </div>
        </div>
        
        {/* Author Bio */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-start space-x-4">
            <img 
              src={blog.author.avatar} 
              alt={blog.author.name}
              className="w-16 h-16 rounded-full object-cover" 
            />
            <div>
              <h3 className="font-semibold text-lg">About {blog.author.name}</h3>
              <p className="text-gray-600 mt-2">{blog.author.bio}</p>
            </div>
          </div>
        </div>
        
        {/* Related Articles */}
        {blog.relatedBlogs && blog.relatedBlogs.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6">Related Articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {blog.relatedBlogs.map((relatedBlog) => (
                <a 
                  key={relatedBlog.id} 
                  href={`/blogs/${relatedBlog.id}`}
                  className="group"
                >
                  <div className="h-48 rounded-lg overflow-hidden mb-3">
                    <img 
                      src={relatedBlog.image} 
                      alt={relatedBlog.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                  </div>
                  <h3 className="font-semibold group-hover:text-green-600 transition-colors">
                    {relatedBlog.title}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {relatedBlog.date} • By {relatedBlog.author}
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export default BlogDetails;
