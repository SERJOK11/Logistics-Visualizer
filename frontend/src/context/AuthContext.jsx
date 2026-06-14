import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';
import { setToken, removeToken, setUser, removeUser, getUser, getToken } from '../services/auth';

const AuthContext = createContext(null);

const extractError = (err) => {
  const data = err.response?.data;
  return (
    data?.error ||
    (Array.isArray(data?.errors)
      ? data.errors.map((e) => e.msg).filter(Boolean).join(' ')
      : null) ||
    null
  );
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(getUser());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = getToken();
    const userData = getUser();
    if (token && userData) {
      setUserState(userData);
    }
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authAPI.login(email, password);
      const { token, user: userData } = response.data;
      setToken(token);
      setUser(userData);
      setUserState(userData);
      return { success: true, role: userData.role };
    } catch (err) {
      const msg = extractError(err) || 'Ошибка входа';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  const register = async (profileData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authAPI.register(profileData);
      const { token, user: userData } = response.data;
      setToken(token);
      setUser(userData);
      setUserState(userData);
      return { success: true, role: userData.role };
    } catch (err) {
      const msg = extractError(err) || 'Ошибка регистрации';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data) => {
    try {
      setLoading(true);
      const response = await authAPI.updateProfile(data);
      const updated = response.data;
      const merged = { ...user, ...updated };
      setUser(merged);
      setUserState(merged);
      return { success: true };
    } catch (err) {
      return { success: false, error: extractError(err) || 'Ошибка обновления профиля' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    removeToken();
    removeUser();
    setUserState(null);
    setError(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      login,
      register,
      updateProfile,
      logout,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
