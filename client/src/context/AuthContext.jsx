import { createContext, useContext, useState } from 'react';
import { authApi } from '../api/client.js';

const AuthContext = createContext(null);

const USER_KEY = 'focusly_user';
const TOKEN_KEY = 'focusly_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { user: loggedUser, token } = res.data;
    localStorage.setItem(USER_KEY, JSON.stringify(loggedUser));
    if (token) localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedUser);
    return res;
  };

  const signup = async (details) => {
    return authApi.signup(details);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
