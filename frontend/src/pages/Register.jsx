
import RegisterForm from '../components/auth/RegisterForm';
import { useState, useEffect } from 'react';

const Register = () => {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-fw-green to-white py-12 px-4 hero-pattern">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className={`transition-opacity duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <div className="bg-white bg-opacity-10 backdrop-blur-sm p-8 rounded-lg shadow-lg">
              <img 
                src="/lovable-uploads/50e4822b-c7af-4a2e-bbd8-9efa59780e70.png" 
                alt="FreeWings Logo" 
                className="h-16 mb-8"
              />
              <h1 className="text-4xl font-bold mb-4 text-fw-dark-blue">
                Welcome to the<br />
                best tourism<br />
                website in<br />
                Morocco
              </h1>
            </div>
          </div>
          
          <div className={`transition-opacity duration-500 delay-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <RegisterForm />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
