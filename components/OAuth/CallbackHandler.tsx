import React, { useEffect, useState } from 'react';
import { apiService } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

interface CallbackHandlerProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

const CallbackHandler: React.FC<CallbackHandlerProps> = ({ onSuccess, onError }) => {
  const { setUser } = useAuth();
  const [isProcessing, setIsProcessing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      // Get URL parameters
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('token') || urlParams.get('accessToken');
      const refreshToken = urlParams.get('refreshToken');
      const errorParam = urlParams.get('error');

      // Check for error in URL
      if (errorParam) {
        const decodedError = decodeURIComponent(errorParam);
        throw new Error(decodedError);
      }

      // Check for required tokens
      if (!accessToken || !refreshToken) {
        throw new Error('Missing authentication tokens in callback');
      }

      // Store tokens
      apiService.setTokens({ accessToken, refreshToken });

      // Fetch user profile
      const userProfile = await apiService.getUserProfile();
      setUser(userProfile);

      // Set flag to indicate fresh login
      sessionStorage.setItem('justLoggedIn', 'true');

      // Success callback
      if (onSuccess) {
        onSuccess();
      } else {
        // Clear URL parameters and redirect using React Router
        const newUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
        // The auth state will be handled by AuthContext
      }

    } catch (error: any) {
      console.error('OAuth callback error:', error);
      let errorMessage = 'Authentication failed';
      
      // Check different error formats
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      
      // Clear any partially stored tokens
      apiService.clearTokens();
      
      if (onError) {
        onError(errorMessage);
      } else {
        // Store error message and redirect to login page
        sessionStorage.setItem('authError', errorMessage);
        window.location.replace('/');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">กำลังเข้าสู่ระบบ...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md mx-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="text-red-600 mb-4">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">การเข้าสู่ระบบล้มเหลว</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.href = '/'}
              className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
            >
              กลับไปหน้าเข้าสู่ระบบ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default CallbackHandler;