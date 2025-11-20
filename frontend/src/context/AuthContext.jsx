import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (token) {
      authApi
        .me()
        .then((res) => {
          if (res && res.success && res.data) {
            setUser(res.data);
          } else {
            // Response không hợp lệ, clear token
            // KHÔNG redirect ở đây, để ProtectedRoute xử lý
            localStorage.removeItem('token');
            setUser(null);
          }
        })
        .catch((error) => {
          // Nếu lỗi 401, clear token và user
          // KHÔNG redirect ở đây, để ProtectedRoute hoặc axios interceptor xử lý
          if (error.response?.status === 401 || error.message?.includes('401')) {
            console.warn('Auth check failed: 401 Unauthorized');
            localStorage.removeItem('token');
            setUser(null);
          } else {
            // Lỗi khác (network, server error), không clear token
            console.warn('Auth check failed (non-401):', error.message);
            // Vẫn giữ token nếu không phải 401
          }
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    if (res.success) {
      localStorage.setItem('token', res.data.token);
      setUser(res.data.user);
      return res;
    }
    throw new Error(res.message || 'Login failed');
  };

  const register = async (email, password) => {
    const res = await authApi.register(email, password);
    if (res.success) {
      return res;
    }
    throw new Error(res.message || 'Registration failed');
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

