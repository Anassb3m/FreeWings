
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Home from './Home';

const Index = () => {
  const navigate = useNavigate();
  
  useEffect(() => {
    // We're using the Home component directly, so there's no need to redirect
  }, [navigate]);

  return <Home />;
};

export default Index;
