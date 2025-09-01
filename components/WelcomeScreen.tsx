import React, { useState, useEffect } from 'react';
import BlurText from './animations/BlurText';

interface WelcomeScreenProps {
  onComplete: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onComplete }) => {
  const [isAnimationDone, setIsAnimationDone] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    if (isAnimationDone) {
      const pauseTimer = setTimeout(() => {
        setIsFadingOut(true);
      }, 1500); // 1.5 second pause

      return () => clearTimeout(pauseTimer);
    }
  }, [isAnimationDone]);

  useEffect(() => {
    if (isFadingOut) {
      const fadeOutTimer = setTimeout(() => {
        onComplete();
      }, 500); // Corresponds to the fade-out duration

      return () => clearTimeout(fadeOutTimer);
    }
  }, [isFadingOut, onComplete]);

  return (
    <div
      className={`fixed inset-0 bg-[#F9F6F1] flex items-center justify-center transition-opacity duration-500 ${
        isFadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <BlurText
        text="Welcome to ConDoc"
        delay={100}
        animateBy="words"
        direction="top"
        onAnimationComplete={() => setIsAnimationDone(true)}
        className="text-5xl font-bold text-gray-800"
      />
    </div>
  );
};

export default WelcomeScreen;
