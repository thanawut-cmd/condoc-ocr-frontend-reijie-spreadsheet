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
      // First, check if we're coming from OAuth callback
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('token') || urlParams.get('accessToken');
      const refreshToken = urlParams.get('refreshToken');
      const errorParam = urlParams.get('error');

      if (errorParam) {
        throw new Error(decodeURIComponent(errorParam));
      }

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