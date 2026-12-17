"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredToken, setStoredToken, UserProfile } from "@/lib/api";

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (fullName: string, email: string, password: string, language?: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const stored = getStoredToken();
    if (!stored) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await apiRequest<UserProfile>("/api/v1/auth/me", { token: stored });
      setToken(stored);
      setUser(profile);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ access_token: string; user: UserProfile }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      token: null,
    });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const signup = async (fullName: string, email: string, password: string, language = "en") => {
    const res = await apiRequest<{ access_token: string; user: UserProfile }>("/api/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        full_name: fullName,
        email,
        password,
        preferred_language: language,
      }),
      token: null,
    });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
