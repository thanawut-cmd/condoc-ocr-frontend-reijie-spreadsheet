

import React, { useState, useEffect } from 'react';
import { GoogleIcon } from './icons/GoogleIcon';
import { EyeIcon } from './icons/EyeIcon';
import { MicrosoftIcon } from './icons/MicrosoftIcon';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../lib/api';
import AppFooter from './AppFooter';

interface LoginProps {
  onLogin: () => void;
  t: (key: string) => string;
}

const Login: React.FC<LoginProps> = ({ onLogin, t }) => {
  const { login: googleLogin, loginWithEmail, isLoading: authLoading } = useAuth();
  const [signingInProvider, setSigningInProvider] = useState<null | 'google' | 'microsoft'>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    // Check for error message from OAuth callback
    const authError = sessionStorage.getItem('authError');
    if (authError) {
      setErrorMessage(authError);
      sessionStorage.removeItem('authError');
    }
  }, []);

  const handleGoogleLogin = () => {
    if (signingInProvider || isLoading || authLoading) return;
    setSigningInProvider('google');
    googleLogin();
  };

  const handleMicrosoftLogin = () => {
    if (signingInProvider || isLoading) return;
    setSigningInProvider('microsoft');
    window.location.href = apiService.getMicrosoftAuthUrl();
  };
  
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || signingInProvider) return;
    
    setIsLoading(true);
    setErrorMessage(null);
    
    try {
      // Use loginWithEmail from AuthContext which handles authentication state
      await loginWithEmail(email, password);
      
      // Set flag to indicate fresh login
      sessionStorage.setItem('justLoggedIn', 'true');
      
      // Authentication state is handled by AuthContext, no need to call onLogin
    } catch (error: any) {
      console.error('Login error:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);

      // Use translated error message
      const errorMsg = error.response?.data?.message || error.message;
      const finalMessage = errorMsg || t('login.invalidCredentials');

      console.log('Setting error message:', finalMessage);
      setErrorMessage(finalMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const Spinner = () => (
    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 w-full">
        <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <img 
            src="/ConDoc-Logo.png" 
            alt="ConDoc.ai Logo" 
            className="h-16 w-auto"
            onError={(e) => {
              // Fallback to text if image fails
              e.currentTarget.style.display = 'none';
              e.currentTarget.insertAdjacentHTML('afterend', '<h1 class="text-3xl font-bold text-gray-900">ConDoc.ai</h1>');
            }}
          />
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-lg">
          <div className="text-center mb-6">
            <h1 className="text-3xl font-extrabold text-black">{t('login.title')}</h1>
            <p className="text-base text-gray-600 mt-2">{t('login.subtitle')}</p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600 font-medium">{errorMessage}</p>
            </div>
          )}

          <div className="space-y-4 flex flex-col">
            <button 
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white rounded-xl py-3 text-base text-gray-800 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-70 disabled:cursor-wait"
              disabled={isLoading || authLoading || !!signingInProvider}
            >
              {signingInProvider === 'google' ? <Spinner /> : <GoogleIcon />}
              <span>{t('login.withGoogle')}</span>
            </button>

            <button 
              onClick={handleMicrosoftLogin}
              className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white rounded-xl py-3 text-base text-gray-800 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-70 disabled:cursor-wait"
              disabled={isLoading || authLoading || !!signingInProvider}
            >
              {signingInProvider === 'microsoft' ? <Spinner /> : <MicrosoftIcon />}
              <span>{t('login.withMicrosoft')}</span>
            </button>
            
            <div className="flex items-center text-gray-400">
                <hr className="flex-grow border-t border-gray-200" />
                <span className="px-4 text-sm font-medium">{t('login.or')}</span>
                <hr className="flex-grow border-t border-gray-200" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-5">
                <div>
                    <label className="text-base font-semibold text-gray-800 mb-2 block text-left">{t('login.emailLabel')}</label>
                    <input 
                        type="email" 
                        placeholder={t('login.emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-3 border border-gray-300 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    />
                </div>
                <div>
                    <label className="text-base font-semibold text-gray-800 mb-2 block text-left">{t('login.passwordLabel')}</label>
                    <div className="relative">
                        <input 
                            type={showPassword ? 'text' : 'password'}
                            placeholder={t('login.passwordPlaceholder')}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full px-4 py-3 border border-gray-300 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-black pr-10"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-gray-800">
                            <EyeIcon />
                        </button>
                    </div>
                </div>
                <button 
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 bg-black text-white rounded-xl py-3.5 text-base font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-wait"
                  disabled={isLoading || authLoading || !!signingInProvider}
                >
                  {isLoading ? <Spinner /> : <span>{t('login.title')}</span>}
                </button>
            </form>
          </div>
        </div>
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default Login;
