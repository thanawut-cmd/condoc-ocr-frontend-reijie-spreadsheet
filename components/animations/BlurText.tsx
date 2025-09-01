import React, { useEffect, useState } from 'react';

interface BlurTextProps {
  text: string;
  delay?: number;
  animateBy?: 'words' | 'letters';
  direction?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  onAnimationComplete?: () => void;
}

const BlurText: React.FC<BlurTextProps> = ({
  text,
  delay = 100,
  animateBy = 'letters',
  direction = 'top',
  className = '',
  onAnimationComplete,
}) => {
  const [isAnimated, setIsAnimated] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => setIsAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);
  
  const elements = animateBy === 'words' ? text.split(' ') : text.split('');

  const getTransform = (isActive: boolean) => {
    if (isActive) return 'translate(0, 0)';
    switch (direction) {
      case 'bottom': return 'translateY(-20px)';
      case 'left': return 'translateX(20px)';
      case 'right': return 'translateX(-20px)';
      case 'top': default: return 'translateY(20px)';
    }
  };

  return (
    <span className="inline-block" aria-label={text}>
      {elements.map((element, index) => (
        <span
          key={index}
          className={`inline-block ${className}`}
          style={{
            transition: `opacity 0.6s ease, filter 0.6s ease, transform 0.6s ease`,
            transitionDelay: `${isAnimated ? index * delay : 0}ms`,
            opacity: isAnimated ? 1 : 0,
            filter: isAnimated ? 'blur(0px)' : 'blur(10px)',
            transform: getTransform(isAnimated),
            paddingRight: animateBy === 'words' ? '0.5em' : '0', // Add space between words
          }}
          onTransitionEnd={() => {
            if (index === elements.length - 1 && onAnimationComplete) {
              onAnimationComplete();
            }
          }}
        >
          {element}
        </span>
      ))}
    </span>
  );
};

export default BlurText;
