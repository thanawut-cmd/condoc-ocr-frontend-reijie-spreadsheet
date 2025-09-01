
import React from 'react';

export const MobileStatusIcons: React.FC<{ className?: string }> = ({ className = "text-white" }) => (
    <div className={`flex items-center gap-1.5 ${className}`}>
         <svg width="18" height="12" viewBox="0 0 18 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="15" y="5" width="2" height="6" rx="1" fill="currentColor" fillOpacity="0.5"/>
            <rect x="11" y="3" width="2" height="8" rx="1" fill="currentColor"/>
            <rect x="7" y="7" width="2" height="4" rx="1" fill="currentColor" fillOpacity="0.5"/>
            <rect x="3" y="9" width="2" height="2" rx="1" fill="currentColor" fillOpacity="0.5"/>
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14.5 3C12.8333 1.66667 10.3333 1 7.5 3C4.66667 5 2.16667 5.5 0.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11.5 6.5C10.3333 5.5 8.33333 5.66667 6.5 7C4.66667 8.33333 2.66667 8.66667 1.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8.5 10C7.83333 9.66667 6.66667 9.83333 6 10.5C5.33333 11.1667 4.66667 11.1667 4.5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="1" y="0.5" width="22" height="11" rx="2.5" stroke="currentColor" strokeOpacity="0.5"/>
            <rect x="2" y="1.5" width="18" height="9" rx="1.5" fill="currentColor"/>
        </svg>
    </div>
);
