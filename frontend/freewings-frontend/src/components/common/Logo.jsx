
import { Link } from 'react-router-dom';

const Logo = () => {
  return (
    <Link to="/" className="flex items-center space-x-2">
      <div className="relative h-8 w-12">
        <svg viewBox="0 0 50 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
          <path d="M10 25C20 15 30 15 40 25" stroke="black" strokeWidth="2" />
          <path d="M15 20C25 10 35 10 45 20" stroke="black" strokeWidth="2" />
        </svg>
      </div>
      <span className="font-bold text-lg uppercase">FreeWings</span>
    </Link>
  );
};

export default Logo;
