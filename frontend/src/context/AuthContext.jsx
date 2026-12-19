import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('itsd_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('itsd_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('itsd_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('itsd:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('itsd:unauthorized', handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await fetchCurrentUser();
        if (active) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadUser();

    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    localStorage.setItem('itsd_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (details) => {
    const data = await registerUser(details);
    localStorage.setItem('itsd_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const isSupport = user?.role === 'support';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isSupport,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
};
