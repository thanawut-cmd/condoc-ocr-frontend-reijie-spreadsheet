import React from 'react';

interface BackTitleSectionProps {
  title: string;
  onBack?: () => void;
  className?: string;
  sectionId?: string;
}

const BackTitleSection: React.FC<BackTitleSectionProps> = ({
  title,
  onBack,
  className = '',
  sectionId,
}) => {
  return (
    <div id={sectionId} className={`px-4 pt-4 md:px-24 md:pt-8 pb-6 ${className}`}>
      <div className="flex items-center">
        {onBack && (
          <div className="flex-shrink-0">
            <button
              onClick={onBack}
              className="text-black p-2 -ml-2 rounded-full transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="กลับ"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>
        )}
        <h1 className="text-2xl md:text-3xl font-bold text-black flex-1 text-center pr-10">
          {title}
        </h1>
      </div>
    </div>
  );
};

export default BackTitleSection;
