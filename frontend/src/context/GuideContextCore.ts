import { createContext } from 'react';

export interface GuideContextType {
  isGuideActive: boolean;
  toggleGuide: () => void;
}

export const GuideContext = createContext<GuideContextType | undefined>(undefined);
