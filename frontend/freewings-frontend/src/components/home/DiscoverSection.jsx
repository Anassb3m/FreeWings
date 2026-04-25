
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

const categories = [
  {
    id: 1,
    name: 'Beach',
    icon: '🏖️',
    image: 'https://images.unsplash.com/photo-1471922694854-ff1b63b20054?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8N3x8YmVhY2h8ZW58MHx8MHx8fDA%3D',
    bgColor: 'bg-blue-100',
    route: '/experiences/beach'
  },
  {
    id: 2,
    name: 'Mountains',
    icon: '⛰️',
    image: 'https://images.unsplash.com/photo-1494806812796-244fe51b774d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bW91bnRhaW5zfGVufDB8fDB8fHww',
    bgColor: 'bg-green-100',
    route: '/experiences/mountains'
  },
  {
    id: 3,
    name: 'Desert',
    icon: '🏜️',
    image: 'https://images.unsplash.com/photo-1542401886-65d6c61db217?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8RGVzZXJ0fGVufDB8fDB8fHww',
    bgColor: 'bg-yellow-100',
    route: '/experiences/desert'
  },
  {
    id: 4,
    name: 'City',
    icon: '🏙️',
    image: 'https://images.unsplash.com/photo-1693532088390-d278b7cefed0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8Y2l0eSUyMGNhc2FibGFuY2F8ZW58MHx8MHx8fDA%3D',
    bgColor: 'bg-purple-100',
    route: '/experiences/city'
  },
  {
    id: 5,
    name: 'Culture',
    icon: '🏛️',
    image: 'https://images.unsplash.com/photo-1606819852165-126177dea9d9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjR8fGN1bHR1cmUlMjBtYXJvY2FpbnxlbnwwfHwwfHx8MA%3D%3D',
    bgColor: 'bg-red-100',
    route: '/experiences/culture'
  },
  {
    id: 6,
    name: 'Food',
    icon: '🍽️',
    image: 'https://images.unsplash.com/photo-1661083098412-054431ab7112?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Zm9vZCUyMG1hcm9jfGVufDB8fDB8fHww',
    bgColor: 'bg-orange-100',
    route: '/experiences/food'
  }
];

const DiscoverSection = () => {
  return (
    <section className="py-16 px-4 bg-fw-light-green">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-center mb-8">
          <Compass size={28} className="text-green-600 mr-3" />
          <h2 className="text-3xl md:text-4xl font-bold text-center">Discover Morocco by Theme</h2>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-10">
          {categories.map((category) => (
            <Link 
              to={category.route}
              key={category.id}
              className="group relative overflow-hidden rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 h-60"
            >
              <img 
                src={category.image} 
                alt={category.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-transparent">
                <div className="absolute bottom-0 w-full p-6">
                  <div className="flex items-center mb-2">
                    <span className="text-3xl mr-3">{category.icon}</span>
                    <h3 className="text-xl font-bold text-white">{category.name}</h3>
                  </div>
                  <div className="w-16 h-1 bg-green-500 rounded mt-2 transition-all duration-300 group-hover:w-24"></div>
                </div>
              </div>
            </Link>
          ))}
        </div>
        
        <div className="text-center mt-10">
          <Link 
            to="/experiences"
            className="inline-flex items-center bg-white text-green-700 font-medium px-6 py-3 rounded-full hover:bg-green-50 transition-colors border border-green-200"
          >
            View All Experiences
            <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DiscoverSection;
