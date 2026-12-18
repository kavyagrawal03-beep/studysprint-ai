import React from 'react';
import { useStudy } from '../context/StudyContext';
import { WelcomePage } from './welcome/WelcomePage';

export const WelcomeAuthScreen: React.FC = () => {
  const { welcomeOpen } = useStudy();

  if (!welcomeOpen) return null;

  return <WelcomePage />;
};
