import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';
import { UserPreferences, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (email: string, password: string, displayName: string, affiliation?: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>, profile?: { displayName?: string; affiliation?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const applyMotionClass = useCallback((u: UserProfile | null) => {
    const reduced = Boolean(u?.preferences?.reducedMotion || u?.preferences?.animationsEnabled === false);
    document.documentElement.classList.toggle('reduced-motion', reduced);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiClient.getCurrentUser();
      setUser(me);
      applyMotionClass(me);
    } catch {
      setUser(null);
      applyMotionClass(null);
    } finally {
      setLoading(false);
    }
  }, [applyMotionClass]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const loggedIn = await apiClient.login({ email, password });
    setUser(loggedIn);
    applyMotionClass(loggedIn);
    return loggedIn;
  };

  const register = async (email: string, password: string, displayName: string, affiliation?: string) => {
    const created = await apiClient.register({ email, password, displayName, affiliation });
    setUser(created);
    applyMotionClass(created);
    return created;
  };

  const logout = async () => {
    await apiClient.logout().catch(() => null);
    setUser(null);
    applyMotionClass(null);
  };

  const updatePreferences = async (
    prefs: Partial<UserPreferences>,
    profile?: { displayName?: string; affiliation?: string }
  ) => {
    const updated = await apiClient.updateProfile({
      displayName: profile?.displayName,
      affiliation: profile?.affiliation,
      preferences: prefs,
    });
    setUser(updated);
    applyMotionClass(updated);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, updatePreferences }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
