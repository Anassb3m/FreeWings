
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

const Footer = () => {
  return (
    <footer className="bg-gray-100 pt-10 pb-5">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <h4 className="font-semibold text-green-700">Informations</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="text-sm hover:text-green-600">About us</Link></li>
              <li><Link to="/contact" className="text-sm hover:text-green-600">Call us</Link></li>
              <li><Link to="/contact" className="text-sm hover:text-green-600">General enquiries</Link></li>
              <li><Link to="/booking-conditions" className="text-sm hover:text-green-600">Booking conditions</Link></li>
              <li><Link to="/privacy-policy" className="text-sm hover:text-green-600">Privacy policy</Link></li>
              <li><Link to="/refund-policy" className="text-sm hover:text-green-600">Refund policy</Link></li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold text-green-700">Experiences</h4>
            <ul className="space-y-2">
              <li><Link to="/experiences/beach" className="text-sm hover:text-green-600">Beach</Link></li>
              <li><Link to="/experiences/adventure" className="text-sm hover:text-green-600">Adventure</Link></li>
              <li><Link to="/experiences/wildlife" className="text-sm hover:text-green-600">Wildlife</Link></li>
              <li><Link to="/experiences/honeymoon" className="text-sm hover:text-green-600">Honeymoon</Link></li>
              <li><Link to="/experiences/culture" className="text-sm hover:text-green-600">Culture & Heritage</Link></li>
              <li><Link to="/experiences/nature" className="text-sm hover:text-green-600">Nature</Link></li>
              <li><Link to="/experiences/spiritual" className="text-sm hover:text-green-600">Spiritual</Link></li>
              <li><Link to="/experiences/hill-station" className="text-sm hover:text-green-600">Hill Station</Link></li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold text-green-700">Themes</h4>
            <ul className="space-y-2">
              <li><Link to="/themes/party" className="text-sm hover:text-green-600">Party</Link></li>
              <li><Link to="/themes/wedding" className="text-sm hover:text-green-600">Wedding</Link></li>
              <li><Link to="/themes/group-tours" className="text-sm hover:text-green-600">Group Tours</Link></li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold text-green-700">Popular destination</h4>
            <ul className="space-y-2">
              <li><Link to="/destinations/anti-atlas" className="text-sm hover:text-green-600">Anti-Atlas</Link></li>
              <li><Link to="/destinations/marrakech" className="text-sm hover:text-green-600">Marrakech</Link></li>
              <li><Link to="/destinations/ait-ben-haddou" className="text-sm hover:text-green-600">Ait Ben Haddou</Link></li>
              <li><Link to="/destinations/taghazout-bay" className="text-sm hover:text-green-600">Taghazout Bay</Link></li>
              <li><Link to="/destinations/essaouira" className="text-sm hover:text-green-600">Essaouira</Link></li>
              <li><Link to="/destinations/sahara-desert" className="text-sm hover:text-green-600">Sahara Desert</Link></li>
              <li><Link to="/destinations/fes" className="text-sm hover:text-green-600">Fès</Link></li>
              <li><Link to="/destinations/tangier" className="text-sm hover:text-green-600">Tangier</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-8 border-t border-gray-200 pt-8 md:flex md:items-center md:justify-between">
          <div className="flex flex-col md:flex-row md:space-x-6">
            <p className="text-sm text-gray-500"><span className="font-semibold">Phone:</span> +212 xxxxxxxx</p>
            <p className="text-sm text-gray-500"><span className="font-semibold">Email:</span> freewings@example.com</p>
            <p className="text-sm text-gray-500">
              <span className="font-semibold">Address:</span> Rue Abderrahim Bouabid, Quartier Maarif, Casablanca 20250, Morocco
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <Logo />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
