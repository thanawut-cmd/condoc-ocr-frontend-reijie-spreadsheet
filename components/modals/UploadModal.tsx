import React from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../icons/CloseIcon';

// Icons for the modal
const CameraIcon: React.FC = () => (
  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
);

const FileSelectIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
    </svg>
);


interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFilesClick: () => void;
  onCameraClick: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onSelectFilesClick, onCameraClick, t }) => {
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [shouldRender, setShouldRender] = React.useState(false);

  // Prevent body scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;

      // Lock both html and body to prevent all scrolling
      document.documentElement.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = `-${scrollX}px`;
      document.body.style.width = '100%';
      document.body.style.height = '100%';
      document.body.style.overflow = 'hidden';

      // Prevent touch move for mobile devices
      const preventTouch = (e: TouchEvent) => {
        e.preventDefault();
      };
      document.body.addEventListener('touchmove', preventTouch, { passive: false });

      return () => {
        // Restore all scroll settings
        document.documentElement.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.width = '';
        document.body.style.height = '';
        document.body.style.overflow = '';
        document.body.removeEventListener('touchmove', preventTouch);
        window.scrollTo(scrollX, scrollY);
      };
    }
  }, [isOpen]);

  // Handle animation on mount/unmount
  React.useEffect(() => {
    let openTimeout: NodeJS.Timeout;
    let closeTimeout: NodeJS.Timeout;

    if (isOpen) {
      // Force reset animation state first
      setIsAnimating(false);
      setShouldRender(false);

      // Use requestAnimationFrame to ensure DOM update before animation
      requestAnimationFrame(() => {
        setShouldRender(true);
        // Small delay to trigger animation
        openTimeout = setTimeout(() => setIsAnimating(true), 50);
      });
    } else {
      setIsAnimating(false);
      // Wait for animation to finish before unmounting
      closeTimeout = setTimeout(() => setShouldRender(false), 300);
    }

    // Cleanup timeouts
    return () => {
      clearTimeout(openTimeout);
      clearTimeout(closeTimeout);
    };
  }, [isOpen]);

  if (!shouldRender) return null;

  const modalContent = (
    <>
      {/* Grey Overlay with fade animation */}
      <div
        className={`bg-black/60 flex items-center justify-center p-4 transition-opacity duration-300 ease-out ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          margin: 0,
          zIndex: 9999
        }}
        onClick={onClose}
      >
        {/* Modal Panel with scale animation */}
        <div
          className={`bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm md:max-w-md flex flex-col gap-4 relative transition-all duration-300 ease-out ${
            isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">{t('uploadModal.title')}</h2>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-100">
            <CloseIcon />
          </button>
        </div>

        <div>
            <p className="text-sm text-gray-600">
              {t('uploadModal.description')}
            </p>
        </div>

        <div className="grid grid-cols-2 gap-4 my-2">
            {/* Camera Option */}
            <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl">
                <CameraIcon />
                <button
                    onClick={onCameraClick}
                    className="mt-4 w-full bg-black text-white font-semibold py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors text-base"
                >
                    {t('uploadModal.camera')}
                </button>
            </div>

            {/* File Select Option */}
            <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-xl">
                <FileSelectIcon />
                <button
                    onClick={onSelectFilesClick}
                    className="mt-4 w-full bg-black text-white font-semibold py-2 px-4 rounded-lg hover:bg-gray-800 transition-colors text-base"
                >
                    {t('uploadModal.selectFile')}
                </button>
            </div>
        </div>
        </div>
      </div>
    </>
  );

  return createPortal(modalContent, document.body);
};

export default UploadModal;