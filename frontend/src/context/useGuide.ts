import { useContext } from 'react';
import { GuideContext } from './GuideContextCore';

export const useGuide = () => {
  const context = useContext(GuideContext);
  if (context === undefined) {
    throw new Error('useGuide must be used within a GuideProvider');
  }
  return context;
};
