import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService, GoogleUser } from '../lib/api';

interface AuthContextType {
  user: GoogleUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: GoogleUser | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    setIsLoading(true);
    
    try {
      // First, check if we're coming from OAuth callback or external token
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('token') || urlParams.get('accessToken');
      const refreshToken = urlParams.get('refreshToken');
      const externalToken = urlParams.get('token');
      const errorParam = urlParams.get('error');

      console.log('=== Auth Initialization Debug ===');
      console.log('Current URL:', window.location.href);
      console.log('URL Params:', {
        token: externalToken,
        accessToken: accessToken,
        refreshToken: refreshToken,
        error: errorParam
      });

      if (errorParam) {
        console.error('Auth error detected:', decodeURIComponent(errorParam));
        throw new Error(decodeURIComponent(errorParam));
      }

      // Check for external token (single token parameter without refreshToken)
      if (externalToken && !refreshToken) {
        console.log('External token detected, attempting login...');
        console.log('Token value:', externalToken);
        
        try {
          // Store the original external token for later use
          localStorage.setItem('externalToken', externalToken);
          
          // Decode JWT token to extract gwUser and gwPass
          try {
            console.log('Decoding JWT token to extract gwUser and gwPass...');
            const tokenParts = externalToken.split('.');
            if (tokenParts.length === 3) {
              // Decode the payload (second part)
              const payload = JSON.parse(atob(tokenParts[1]));
              console.log('Decoded JWT payload:', payload);
              
              if (payload.gwUser && payload.gwPass) {
                localStorage.setItem('gwUser', payload.gwUser);
                localStorage.setItem('gwPass', payload.gwPass);
                console.log('Extracted and stored gwUser:', payload.gwUser);
                console.log('Extracted and stored gwPass:', payload.gwPass);
              } else {
                console.warn('gwUser or gwPass not found in JWT payload');
              }
            }
          } catch (decodeError) {
            console.error('Failed to decode JWT token:', decodeError);
          }
          
          // Call external token login API
          console.log('Calling loginWithExternalToken API...');
          const response = await apiService.loginWithExternalToken(externalToken);
          console.log('External token login successful:', response);
          
          // Store tokens from response
          apiService.setTokens(response.tokens);
          setUser(response.user);
          setIsAuthenticated(true);
          
          // Store gwUser and gwPass if available from response (fallback)
          if (response.user.gwUser && response.user.gwPass) {
            localStorage.setItem('gwUser', response.user.gwUser);
            localStorage.setItem('gwPass', response.user.gwPass);
            console.log('Stored gwUser and gwPass from external token response');
          }
          
          // Set flag to indicate fresh login
          sessionStorage.setItem('justLoggedIn', 'true');
          
          // Clear URL parameters
          const newUrl = window.location.origin + window.location.pathname;
          console.log('Clearing URL parameters, redirecting to:', newUrl);
          window.history.replaceState({}, document.title, newUrl);
          
          return;
        } catch (error) {
          console.error('External token login failed:', error);
          console.error('Error details:', {
            message: error instanceof Error ? error.message : 'Unknown error',
            response: (error as any)?.response?.data
          });
          throw error;
        }
      }

      // OAuth callback handling (with both access and refresh tokens)
      if (accessToken && refreshToken) {
        // Store tokens from OAuth callback
        apiService.setTokens({ accessToken, refreshToken });
        
        // Fetch user profile
        const userProfile = await apiService.getUserProfile();
        setUser(userProfile);
        setIsAuthenticated(true);
        
        // Set flag to indicate fresh login
        sessionStorage.setItem('justLoggedIn', 'true');
        
        // Clear URL parameters
        const newUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
        
        return;
      }

      // Check if user has existing valid tokens
      if (apiService.isAuthenticated()) {
        // Try to fetch user profile to validate token
        const userProfile = await apiService.getUserProfile();
        setUser(userProfile);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Auth initialization failed:', error);
      // Clear invalid tokens
      apiService.clearTokens();
      setUser(null);
      setIsAuthenticated(false);
      
      // Store error for display
      if (error instanceof Error) {
        sessionStorage.setItem('authError', error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = () => {
    // Redirect to Google OAuth
    window.location.href = apiService.getGoogleAuthUrl();
  };

  const loginWithEmail = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await apiService.loginWithEmail(email, password);
      apiService.setTokens(response.tokens);
      setUser(response.user);
      setIsAuthenticated(true);
    } catch (error) {
      setIsLoading(false);
      throw error; // Re-throw error so Login component can handle it
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
      
      // Clear external token and ABB credentials
      localStorage.removeItem('externalToken');
      localStorage.removeItem('gwUser');
      localStorage.removeItem('gwPass');
      
      // Notify parent window if in iframe
      if (window.parent !== window) {
        console.log('Notifying parent window of logout');
        window.parent.postMessage({ type: 'logout-complete' }, '*');
      }
    }
  };

  const contextValue: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    loginWithEmail,
    logout,
    setUser: (newUser: GoogleUser | null) => {
      setUser(newUser);
      setIsAuthenticated(!!newUser);
    }
  };

  // Debug function for testing (global access)
  useEffect(() => {
    (window as any).testIframeLogout = () => {
      console.log('Testing iframe logout...');
      window.postMessage({ type: 'logout', source: 'test' }, window.location.origin);
    };
    
    (window as any).testMessage = (data: any) => {
      console.log('Testing message:', data);
      window.postMessage(data, window.location.origin);
    };
  }, []);

  // Listen for logout messages from iframe
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      console.log('=== Message Received ===');
      console.log('Data:', event.data);
      console.log('Origin:', event.origin);
      console.log('Source:', event.source);
      console.log('Window location:', window.location.origin);
      console.log('Parent check:', window.parent !== window);
      console.log('Top check:', window.top !== window);
      
      // Check if message is from trusted source
      if (event.data && event.data.type === 'logout') {
        console.log('✅ LOGOUT MESSAGE DETECTED - Processing...');
        
        setIsLoading(true);
        
        // Clear tokens and user data directly
        try {
          console.log('Calling API logout...');
          await apiService.logout();
          console.log('API logout successful');
        } catch (error) {
          console.error('Logout API error:', error);
        }
        
        // Clear local state
        console.log('Clearing local state...');
        setUser(null);
        setIsAuthenticated(false);
        apiService.clearTokens();
        
        console.log('Redirecting to /');
        // Reload page to ensure clean state
        window.location.href = '/';
      } else {
        console.log('❌ Message type not logout:', event.data?.type);
      }
    };

    window.addEventListener('message', handleMessage);
    console.log('🔧 Message listener registered for logout');
    console.log('🔧 Test functions available: window.testIframeLogout() and window.testMessage(data)');

    return () => {
      window.removeEventListener('message', handleMessage);
      console.log('🔧 Message listener removed');
    };
  }, []);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};