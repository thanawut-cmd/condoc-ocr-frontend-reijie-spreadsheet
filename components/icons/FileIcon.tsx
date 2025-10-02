import React from 'react';

export const FileIcon: React.FC<{ className?: string }> = ({ className = "h-10 w-10 text-gray-400 group-hover:text-gray-500 transition-colors" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 9H9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13H9" />
    </svg>
);
