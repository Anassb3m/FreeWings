
import { Link } from 'react-router-dom';
import StarRating from './StarRating';

const DestinationCard = ({ destination }) => {
  return (
    <div className="destination-card flex flex-col h-full">
      <div className="relative aspect-video overflow-hidden">
        <img 
          src={destination.imageUrl} 
          alt={destination.name} 
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-4 flex flex-col flex-grow">
        <h3 className="text-xl font-semibold mb-2">{destination.name}</h3>
        <div className="mb-2">
          <StarRating rating={destination.rating} />
        </div>
        <p className="text-sm text-gray-600 mb-4 flex-grow">{destination.description}</p>
        <Link 
          to={`/destinations/${destination.id}`} 
          className="learn-more-btn w-full text-center"
        >
          Learn more
        </Link>
      </div>
    </div>
  );
};

export default DestinationCard;
