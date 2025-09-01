

import React, { useRef, useState, useEffect } from 'react';
import { FileIcon } from '../icons/FileIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';
import { Document as AppDocument, Uploader } from '../../App';

// Extended document type for UI display
export type EnrichedDocument = AppDocument & {
    workspaceName: string;
    projectName: string;
    projectId: string;
};

interface RecentDocumentsProps {
    documents: EnrichedDocument[];
    onSeeAll: () => void;
    onView: (doc: EnrichedDocument) => void;
    t: (key: string, vars?: Record<string, string | number>) => string;
}

const RecentDocuments: React.FC<RecentDocumentsProps> = ({ documents, onSeeAll, onView, t }) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);

    const checkArrows = () => {
        const container = scrollContainerRef.current;
        if (!container) return;
        const { scrollLeft, scrollWidth, clientWidth } = container;
        setShowLeftArrow(scrollLeft > 5); // Add a small buffer
        setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 5); // Add a small buffer
    };

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (container) {
            checkArrows();
            container.addEventListener('scroll', checkArrows, { passive: true });
            const resizeObserver = new ResizeObserver(checkArrows);
            resizeObserver.observe(container);
            return () => {
                container.removeEventListener('scroll', checkArrows);
                resizeObserver.disconnect();
            };
        }
    }, [documents]); // Re-check when documents change

    const handleScroll = (direction: 'left' | 'right') => {
        const container = scrollContainerRef.current;
        if (container) {
            const scrollAmount = container.offsetWidth * 0.8;
            container.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth',
            });
        }
    };

    return (
        <section>
            <div className="flex justify-between items-baseline mb-4">
                <h2 className="text-3xl font-semibold">{t('homePage.aiScannedRecent')}</h2>
                <button 
                    onClick={onSeeAll}
                    className="text-base font-medium text-gray-500 hover:text-gray-900 hover:underline transition-colors"
                >
                    {t('homePage.seeAll')}
                </button>
            </div>
            <div className="relative">
                <div
                    ref={scrollContainerRef}
                    className="flex gap-6 overflow-x-auto pb-4"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                    {documents.length === 0 ? (
                        <div className="w-full text-center py-10 bg-gray-50 rounded-lg">
                            <p className="text-base text-gray-500">{t('homePage.noRecentDocs')}</p>
                            <p className="text-sm text-gray-400">{t('homePage.uploadToStart')}</p>
                        </div>
                    ) : (
                        documents.map((doc, index) => (
                            <div 
                                key={`${doc.name}-${index}`} 
                                onClick={() => onView(doc)}
                                className={`bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden group transition-all duration-200 hover:shadow-lg hover:-translate-y-1 w-64 flex-shrink-0 cursor-pointer`}
                            >
                                <div className="p-4 flex-grow flex flex-col">
                                    <h3 className="font-bold text-lg text-gray-800 truncate" title={doc.name}>{doc.name}</h3>
                                    <div className="text-sm text-gray-500 mt-2 space-y-1 flex-grow">
                                        <p>{t('homePage.scanDate')}: {doc.scanDate}</p>
                                        <p>{t('homePage.pageCount')}: {doc.pageCount}</p>
                                    </div>
                                </div>
                                <div className="p-3 border-t border-gray-200 flex items-center gap-3 bg-white">
                                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">
                                        {doc.uploader.initials}
                                    </div>
                                    <span className="text-base font-medium text-gray-800 truncate">{doc.uploader.name}</span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                
                <button
                    onClick={() => handleScroll('left')}
                    className={`absolute left-0 top-1/2 -translate-y-1/2 -ml-4 bg-white/80 backdrop-blur-sm p-2 rounded-full shadow-md border border-gray-200 hover:bg-white transition-opacity duration-300 ${showLeftArrow ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    aria-label={t('projectsPage.prevPage')}
                >
                    <ChevronLeftIcon className="h-6 w-6 text-gray-700" />
                </button>

                <button
                    onClick={() => handleScroll('right')}
                    className={`absolute right-0 top-1/2 -translate-y-1/2 -mr-4 bg-white/80 backdrop-blur-sm p-2 rounded-full shadow-md border border-gray-200 hover:bg-white transition-opacity duration-300 ${showRightArrow ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    aria-label={t('projectsPage.nextPage')}
                >
                    <ChevronRightIcon className="h-6 w-6 text-gray-700" />
                </button>
            </div>
        </section>
    );
};

export default RecentDocuments;
