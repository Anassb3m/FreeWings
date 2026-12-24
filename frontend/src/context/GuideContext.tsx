import React, { useState, useEffect } from 'react';
import { GuideContext } from './GuideContextCore';

export const GuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Guide is ON by default
  const [isGuideActive, setIsGuideActive] = useState(() => {
    const stored = localStorage.getItem('freewings_guide_mode');
    return stored ? JSON.parse(stored) : true;
  });

  useEffect(() => {
    localStorage.setItem('freewings_guide_mode', JSON.stringify(isGuideActive));
  }, [isGuideActive]);

  const toggleGuide = () => {
    setIsGuideActive(prev => !prev);
  };

  return (
    <GuideContext.Provider value={{ isGuideActive, toggleGuide }}>
      {children}
    </GuideContext.Provider>
  );
};
