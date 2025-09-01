

import React, { useState, useEffect } from 'react';
import { GoogleIcon } from './icons/GoogleIcon';
import { EyeSlashIcon } from './icons/EyeSlashIcon';
import { EyeIcon } from './icons/EyeIcon';
import { MicrosoftIcon } from './icons/MicrosoftIcon';
import { useAuth } from '../contexts/AuthContext';

interface LoginProps {
  onLogin: () => void;
  t: (key: string) => string;
}

const Login: React.FC<LoginProps> = ({ onLogin, t }) => {
  const { login: googleLogin, isLoading: authLoading } = useAuth();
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
    setTimeout(() => { onLogin(); }, 1500);
  };
  
  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || signingInProvider) return;
    setIsLoading(true);
    setTimeout(() => { onLogin(); }, 1500);
  };

  const Spinner = () => (
    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  return (
    <div className="w-full h-full bg-white flex flex-col font-sans">
      <main className="flex-1 flex flex-col p-6 pt-8 overflow-y-auto no-scrollbar">
        <div className="mb-8">
            <img 
              src="https://condoc.ai/static/img/condoc-logo-1-2.png" 
              alt="ConDoc.ai Logo" 
              className="h-16 w-auto" 
            />
        </div>

        <div className="mb-6">
          <h1 className="text-4xl font-extrabold text-black">เข้าสู่ระบบ</h1>
          <p className="text-base text-gray-600 mt-2">สวัสดี, ยินดีต้อนรับเข้าสู่ condoc.ai</p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600 font-medium">{errorMessage}</p>
          </div>
        )}

        <div className="space-y-4 flex flex-col flex-grow">
            <button 
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white rounded-xl py-3 text-base text-gray-800 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-70 disabled:cursor-wait"
              disabled={isLoading || authLoading || !!signingInProvider}
            >
              {signingInProvider === 'google' ? <Spinner /> : <GoogleIcon />}
              <span>เข้าสู่ระบบด้วย Google</span>
            </button>

            <button 
              onClick={handleMicrosoftLogin}
              className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white rounded-xl py-3 text-base text-gray-800 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-70 disabled:cursor-wait"
              disabled={isLoading || authLoading || !!signingInProvider}
            >
              {signingInProvider === 'microsoft' ? <Spinner /> : <MicrosoftIcon />}
              <span>เข้าสู่ระบบด้วย Microsoft</span>
            </button>
            
            <div className="flex items-center text-gray-400">
                <hr className="flex-grow border-t border-gray-200" />
                <span className="px-4 text-sm font-medium">หรือ</span>
                <hr className="flex-grow border-t border-gray-200" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-5">
                <div>
                    <label className="text-base font-semibold text-gray-800 mb-2 block">อีเมล</label>
                    <input 
                        type="email" 
                        placeholder="อีเมล"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-3 border border-gray-300 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    />
                </div>
                <div>
                    <label className="text-base font-semibold text-gray-800 mb-2 block">รหัสผ่าน</label>
                    <div className="relative">
                        <input 
                            type={showPassword ? 'text' : 'password'}
                            placeholder="รหัสผ่าน"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full px-4 py-3 border border-gray-300 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-black pr-10"
                        />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-gray-800">
                            {showPassword ? <EyeIcon /> : <EyeSlashIcon />}
                        </button>
                    </div>
                </div>
                <button 
                  type="submit"
                  className="w-full flex items-center justify-center gap-3 bg-black text-white rounded-xl py-3.5 text-base font-semibold hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-wait"
                  disabled={isLoading || authLoading || !!signingInProvider}
                >
                  {isLoading ? <Spinner /> : <span>เข้าสู่ระบบ</span>}
                </button>
            </form>
        </div>
      </main>

      <footer className="flex-shrink-0 bg-gray-100 p-6 border-t border-gray-200">
        <p className="text-center text-base">
          <span className="text-gray-700">ยังไม่มีบัญชี? </span>
          <a href="#" className="font-semibold text-black underline">ลงทะเบียน</a>
        </p>
      </footer>
    </div>
  );
};

export default Login;