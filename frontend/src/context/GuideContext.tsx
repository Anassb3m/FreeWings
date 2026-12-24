import React, { createContext, useContext, useState, useEffect } from 'react';

interface GuideContextType {
  isGuideActive: boolean;
  toggleGuide: () => void;
}

const GuideContext = createContext<GuideContextType | undefined>(undefined);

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

export const useGuide = () => {
  const context = useContext(GuideContext);
  if (context === undefined) {
    throw new Error('useGuide must be used within a GuideProvider');
  }
  return context;
};
