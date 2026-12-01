import { createContext, useContext, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('jc_token'));
  const [email, setEmail] = useState(() => localStorage.getItem('jc_email'));

  const setSession = data => {
    localStorage.setItem('jc_token', data.token);
    localStorage.setItem('jc_email', data.email);
    setToken(data.token);
    setEmail(data.email);
  };

  const signIn = async (email, password) => {
    const data = await api.post('/auth/signin', { email, password });
    setSession(data);
  };

  const signUp = async (email, password, confirm) => {
    const data = await api.post('/auth/signup', { email, password, confirm });
    setSession(data);
  };

  const signOut = () => {
    localStorage.removeItem('jc_token');
    localStorage.removeItem('jc_email');
    setToken(null);
    setEmail(null);
  };

  return (
    <AuthContext.Provider value={{ token, email, authed: !!token, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);