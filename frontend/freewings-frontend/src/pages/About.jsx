
import React from 'react';

const About = () => {
  return (
    <main className="py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">About FreeWings</h1>
        
        <p className="mb-4">
          FreeWings is a comprehensive travel platform dedicated to showcasing the diverse beauty, 
          rich culture, and unforgettable experiences that Morocco has to offer. Our mission is to 
          connect travelers with the authentic heart of Morocco, from its bustling medinas to its 
          serene deserts.
        </p>
        
        <p className="mb-4">
          Founded by passionate travelers and Morocco enthusiasts, our team combines local expertise 
          with global perspectives to bring you curated travel content, personalized recommendations, 
          and seamless booking services.
        </p>
        
        <h2 className="text-2xl font-semibold mt-8 mb-4">Our Vision</h2>
        <p className="mb-4">
          To become the most trusted source for Morocco travel information and services, empowering 
          travelers to create meaningful connections with this extraordinary country.
        </p>
        
        <h2 className="text-2xl font-semibold mt-8 mb-4">Our Values</h2>
        <ul className="list-disc pl-6 mb-8 space-y-2">
          <li>
            <strong>Authenticity:</strong> We showcase the real Morocco, highlighting both popular 
            attractions and hidden gems.
          </li>
          <li>
            <strong>Sustainability:</strong> We promote responsible tourism that respects local 
            communities and environments.
          </li>
          <li>
            <strong>Quality:</strong> We carefully vet all accommodations, tours, and recommendations 
            to ensure exceptional experiences.
          </li>
          <li>
            <strong>Inclusivity:</strong> We create content and services that cater to diverse 
            travelers with varying interests and budgets.
          </li>
        </ul>
        
        <h2 className="text-2xl font-semibold mt-8 mb-4">Meet Our Team</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[1, 2, 3].map((item) => (
            <div key={item} className="text-center">
              <div className="w-32 h-32 bg-gray-300 rounded-full mx-auto mb-4"></div>
              <h3 className="font-semibold">Team Member {item}</h3>
              <p className="text-gray-600 text-sm">Position</p>
            </div>
          ))}
        </div>
        
        <h2 className="text-2xl font-semibold mt-8 mb-4">Join Our Community</h2>
        <p className="mb-4">
          Connect with fellow Morocco enthusiasts, share your experiences, and stay updated on the 
          latest travel tips and destination highlights.
        </p>
        
        <div className="flex space-x-4 mt-4">
          <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            Facebook
          </button>
          <button className="px-4 py-2 bg-pink-600 text-white rounded-md hover:bg-pink-700">
            Instagram
          </button>
          <button className="px-4 py-2 bg-blue-400 text-white rounded-md hover:bg-blue-500">
            Twitter
          </button>
        </div>
      </div>
    </main>
  );
};

export default About;
