
import { useState } from 'react';

const StarRating = ({ rating, editable = false, onChange }) => {
  const [hoverRating, setHoverRating] = useState(0);
  
  const handleClick = (index) => {
    if (editable && onChange) {
      onChange(index);
    }
  };

  const handleMouseEnter = (index) => {
    if (editable) {
      setHoverRating(index);
    }
  };

  const handleMouseLeave = () => {
    if (editable) {
      setHoverRating(0);
    }
  };

  return (
    <div className="flex items-center">
      {[1, 2, 3, 4, 5].map((index) => (
        <button
          key={index}
          className={`text-lg ${editable ? 'cursor-pointer' : 'cursor-default'}`}
          onClick={() => handleClick(index)}
          onMouseEnter={() => handleMouseEnter(index)}
          onMouseLeave={handleMouseLeave}
          disabled={!editable}
          aria-label={`${index} star${index !== 1 ? 's' : ''}`}
        >
          <span className={`text-yellow-400 ${
            (hoverRating || rating) >= index ? 'text-yellow-400' : 'text-gray-300'
          }`}>
            ★
          </span>
        </button>
      ))}
    </div>
  );
};

export default StarRating;
