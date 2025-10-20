import React, { useRef, useState, useEffect } from 'react';
import { CloseIcon } from './icons/CloseIcon';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
  t: (key: string) => string;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ isOpen, onClose, onCapture, t }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Prevent body scroll when camera is open
  useEffect(() => {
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

  useEffect(() => {
    console.log('CameraCapture isOpen changed:', isOpen);
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    console.log('Starting camera...');
    setIsLoading(true);
    setError(null);

    // Check if getUserMedia is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('เบราว์เซอร์นี้ไม่รองรับการใช้งานกล้อง');
      setIsLoading(false);
      return;
    }


    try {
      // First check camera permissions
      try {
        const permissionStatus = await navigator.permissions.query({ name: 'camera' as PermissionName });
        console.log('Camera permission status:', permissionStatus.state);
        
        // Listen for permission changes
        permissionStatus.addEventListener('change', () => {
          console.log('Permission changed to:', permissionStatus.state);
        });
      } catch (permError) {
        console.log('Cannot query permissions:', permError);
      }

      // First try with environment camera
      let stream: MediaStream;
      try {
        console.log('Attempting to access environment camera...');
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment', // Use back camera on mobile
            width: { ideal: 1280, max: 1920 },
            height: { ideal: 720, max: 1080 },
            aspectRatio: { ideal: 16/9 }
          }
        });
        console.log('Environment camera access successful');
      } catch (envError) {
        // If environment camera fails, try any camera
        console.error('Environment camera failed:', envError);
        console.log('Trying default camera...');
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280, max: 1920 },
            height: { ideal: 720, max: 1080 },
            aspectRatio: { ideal: 16/9 }
          }
        });
        console.log('Default camera access successful');
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        // Function to handle video ready
        const handleVideoReady = async () => {
          if (videoRef.current) {
            try {
              await videoRef.current.play();
              console.log('Video playing successfully');
              setIsLoading(false);
            } catch (playError) {
              console.error('Error playing video:', playError);
              setError('ไม่สามารถเล่นวิดีโอได้');
              setIsLoading(false);
            }
          }
        };
        
        // Check if video is already ready
        if (videoRef.current.readyState >= 3) {
          console.log('Video already ready');
          handleVideoReady();
        } else {
          // Wait for video to be ready
          videoRef.current.addEventListener('loadedmetadata', handleVideoReady);
          
          // Also listen for canplay event as backup
          videoRef.current.addEventListener('canplay', handleVideoReady);
        }
        
        // Fallback timeout
        setTimeout(() => {
          if (isLoading) {
            console.log('Timeout reached, forcing loading to false');
            setIsLoading(false);
          }
        }, 5000);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      
      // Log more details about the error
      if (err instanceof Error) {
        console.error('Error name:', err.name);
        console.error('Error message:', err.message);
        if ('constraint' in err) {
          console.error('Failed constraint:', (err as any).constraint);
        }
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      const errorName = err instanceof Error ? err.name : 'Unknown';
      
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setError('กรุณาอนุญาตการใช้งานกล้องในเบราว์เซอร์');
        
        // Try to show browser-specific instructions
        if (navigator.userAgent.includes('Chrome')) {
          console.log('Chrome detected. Check chrome://settings/content/camera');
        }
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setError('ไม่พบกล้องในอุปกรณ์');
      } else if (errorName === 'NotReadableError') {
        setError('กล้องถูกใช้งานโดยแอปอื่น กรุณาปิดแอปอื่นที่ใช้กล้อง');
      } else if (errorName === 'OverconstrainedError') {
        setError('การตั้งค่ากล้องไม่รองรับ');
      } else {
        setError(`ไม่สามารถเข้าถึงกล้องได้: ${errorMessage}`);
      }
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const capturePhoto = () => {
    console.log('Capture photo clicked');
    
    if (!videoRef.current || !canvasRef.current) {
      console.log('Video ref or canvas ref not available');
      setError('ไม่สามารถถ่ายรูปได้ กรุณาลองใหม่อีกครั้ง');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      console.log('Cannot get canvas context');
      setError('เกิดข้อผิดพลาดในการถ่ายรูป');
      return;
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      console.log('Video dimensions not ready:', video.videoWidth, video.videoHeight);
      setError('กล้องยังไม่พร้อม กรุณารอสักครู่');
      return;
    }

    // Set canvas dimensions with max size limit
    const maxWidth = 1920;
    const maxHeight = 1080;
    let width = video.videoWidth;
    let height = video.videoHeight;
    
    // Scale down if needed
    if (width > maxWidth || height > maxHeight) {
      const aspectRatio = width / height;
      if (width > maxWidth) {
        width = maxWidth;
        height = width / aspectRatio;
      }
      if (height > maxHeight) {
        height = maxHeight;
        width = height * aspectRatio;
      }
    }
    
    canvas.width = width;
    canvas.height = height;

    console.log('Canvas dimensions set to:', canvas.width, 'x', canvas.height);

    // Draw the video frame to canvas
    context.drawImage(video, 0, 0, width, height);

    // Convert canvas to blob with lower quality for smaller file size
    canvas.toBlob((blob) => {
      if (blob) {
        console.log('Photo captured successfully, blob size:', blob.size, 'bytes (', (blob.size / 1024 / 1024).toFixed(2), 'MB)');
        
        // Create a more descriptive filename with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `camera-photo-${timestamp}.jpg`;
        
        const file = new File([blob], filename, { 
          type: 'image/jpeg',
          lastModified: Date.now()
        });
        
        console.log('Created file:', {
          name: file.name,
          type: file.type,
          size: file.size,
          lastModified: file.lastModified
        });
        
        // Validate file before passing to parent
        if (file.size === 0) {
          console.error('Created file has zero size');
          setError('ไม่สามารถสร้างไฟล์รูปภาพได้ กรุณาลองใหม่อีกครั้ง');
          return;
        }
        
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
          console.warn('File size is quite large:', (file.size / 1024 / 1024).toFixed(2), 'MB');
        }
        
        onCapture(file);
        onClose();
      } else {
        console.error('Failed to create blob from canvas');
        setError('ไม่สามารถสร้างไฟล์รูปภาพได้');
      }
    }, 'image/jpeg', 0.7);
  };

  if (!isOpen) {
    console.log('Camera component not open');
    return null;
  }

  console.log('Rendering camera component');
  return (
    <div 
      className="fixed top-0 left-0 right-0 bottom-0 bg-black z-[200] flex flex-col"
      style={{ 
        height: '100vh',
        maxHeight: '-webkit-fill-available'
      }}
    >
      {/* Header */}
      <div className="bg-black bg-opacity-80 text-white p-3 flex justify-between items-center shrink-0">
        <h2 className="text-lg font-semibold">ถ่ายรูป</h2>
        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white bg-opacity-20 hover:bg-opacity-30 transition-all"
        >
          <CloseIcon className="text-white w-5 h-5" />
        </button>
      </div>

      {/* Camera View */}
      <div className="flex-1 min-h-0 relative flex items-center justify-center bg-black overflow-hidden">
        {isLoading && (
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>เปิดกล้อง...</p>
          </div>
        )}

        {error && (
          <div className="text-white text-center p-4">
            <p className="mb-4 text-sm">{error}</p>
            <button
              onClick={startCamera}
              className="bg-white text-black px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              ลองใหม่
            </button>
          </div>
        )}

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-contain ${(!isLoading && !error) ? 'block' : 'hidden'}`}
          style={{ 
            backgroundColor: 'black',
            maxHeight: '100%',
            maxWidth: '100%'
          }}
        />

        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Controls */}
      {!isLoading && !error && (
        <div 
          className="bg-black shrink-0 p-4 sm:p-6"
          style={{ 
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
            paddingTop: '1rem'
          }}
        >
          <div className="flex justify-center items-center gap-6 sm:gap-8">
            {/* Cancel Button */}
            <button
              onClick={onClose}
              className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors shadow-lg active:scale-95"
            >
              <CloseIcon className="text-white w-6 h-6 sm:w-8 sm:h-8" />
            </button>
            
            {/* Capture Button */}
            <button
              onClick={capturePhoto}
              className="relative w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors shadow-lg active:scale-95"
            >
              <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-gray-400 rounded-full flex items-center justify-center">
                <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gray-400 rounded-full"></div>
              </div>
              {/* Capture animation ring */}
              <div className="absolute inset-0 border-2 border-blue-500 rounded-full animate-pulse opacity-0 hover:opacity-100"></div>
            </button>
          </div>
          <div className="text-white text-center mt-3">
            <p className="text-sm">แตะเพื่อถ่ายรูป</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CameraCapture;