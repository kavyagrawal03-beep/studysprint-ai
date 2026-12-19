import React from 'react';
import { useStudy } from '../context/StudyContext';
import { WelcomePage } from './welcome/WelcomePage';
import SculptureHero from '../../components/ui/liquid-sculpture-hero';

export const WelcomeAuthScreen: React.FC = () => {
  const {
    welcomeOpen,
    authView,
    backToWelcome,
    continueAsGuest,
  } = useStudy();

  if (!welcomeOpen) return null;

  if (authView === 'showcase') {
    return (
      <SculptureHero
        brand="StudySprint"
        onBrandClick={backToWelcome}
        navLinks={[
          { label: 'Welcome', href: '/welcome', onClick: backToWelcome },
          { label: 'Dashboard', href: '/dashboard', onClick: continueAsGuest },
        ]}
        navCta={{
          label: 'Get Started',
          href: '/dashboard',
          onClick: continueAsGuest,
        }}
        eyebrow="StudySprint"
        headline={'Focus that\nanswers back.'}
        headlineAccent="answers back."
        body="A calm learning workspace engineered for clarity, deep reasoning, and honest progress — responsive to every minute you invest."
        primaryCta={{
          label: 'Get Started',
          href: '/dashboard',
          onClick: continueAsGuest,
        }}
        secondaryCta={{
          label: 'Back to Welcome',
          href: '/welcome',
          onClick: backToWelcome,
        }}
        backdropText="focus"
        theme="light"
        themeToggle={true}
        height="100svh"
        showCredit={false}
      />
    );
  }

  return <WelcomePage />;
};
