"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch, ApiError } from "./api/client";
import { getTokens, setTokens, subscribeToTokenChanges, type StoredTokens } from "./api/token-store";

export type Role = "admin" | "user" | "senior_pastor" | "ministry_leader" | "member" | "parent";

export function getPostSignInPath(role: Role) {
  return role === "admin" ? "/dashboard" : "/";
}

export interface User {
  id: string;
  email: string | null;
  username: string | null;
  fullName: string;
  phone: string | null;
  role: Role;
  avatarUrl: string | null;
  googleId?: string | null;
  authProvider?: string;
  campusId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthResponse {
  user: User;
  tokens: StoredTokens;
}

export interface EmailCodeRequestResult {
  accepted: boolean;
  message?: string;
  expiresAt?: string;
  previewCode?: string;
}

export interface GoogleLoginPayload {
  idToken?: string;
  code?: string;
  accessToken?: string;
}

interface AuthContextType {
  user: User | null;
  tokens: StoredTokens | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<User>;
  loginWithGoogle: (payload: GoogleLoginPayload) => Promise<User>;
  register: (data: { username: string; password: string }) => Promise<User>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  requestPasswordlessLogin: (email: string) => Promise<EmailCodeRequestResult>;
  verifyPasswordlessLogin: (email: string, code: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokensState] = useState<StoredTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = async () => {
    const currentTokens = getTokens();
    if (!currentTokens) {
      setUser(null);
      setTokensState(null);
      setIsLoading(false);
      return;
    }

    setTokensState(currentTokens);
    try {
      const profile = await apiFetch<User>("/auth/me");
      setUser(profile);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setTokens(null);
        setUser(null);
        setTokensState(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    const unsubscribe = subscribeToTokenChanges(() => {
      fetchProfile();
    });
    return unsubscribe;
  }, []);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: { username, password },
        auth: false,
      });
      setTokens(res.tokens);
      setTokensState(res.tokens);
      setUser(res.user);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (payload: GoogleLoginPayload) => {
    setIsLoading(true);
    try {
      const res = await apiFetch<AuthResponse>("/auth/google", {
        method: "POST",
        body: payload,
        auth: false,
      });
      setTokens(res.tokens);
      setTokensState(res.tokens);
      setUser(res.user);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: { username: string; password: string }) => {
    setIsLoading(true);
    try {
      const res = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: data,
        auth: false,
      });
      setTokens(res.tokens);
      setTokensState(res.tokens);
      setUser(res.user);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const response = await apiFetch<{ accessToken: string; refreshToken: string }>("/auth/password", {
      method: "PATCH",
      body: { currentPassword, newPassword },
    });
    const rotatedTokens = { accessToken: response.accessToken, refreshToken: response.refreshToken };
    setTokens(rotatedTokens);
    setTokensState(rotatedTokens);
  };

  const requestPasswordlessLogin = (email: string) =>
    apiFetch<EmailCodeRequestResult>("/auth/login/passwordless/request", {
      method: "POST",
      body: { email },
      auth: false,
    });

  const completePasswordlessSignIn = async (path: string, email: string, code: string) => {
    setIsLoading(true);
    try {
      const response = await apiFetch<AuthResponse>(path, {
        method: "POST",
        body: { email, code },
        auth: false,
      });
      setTokens(response.tokens);
      setTokensState(response.tokens);
      setUser(response.user);
      return response.user;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyPasswordlessLogin = (email: string, code: string) =>
    completePasswordlessSignIn("/auth/login/passwordless/verify", email, code);

  const logout = async () => {
    try {
      await apiFetch<void>("/auth/logout", { method: "POST" });
    } catch {
      // Bỏ qua lỗi mạng khi logout
    } finally {
      setTokens(null);
      setTokensState(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isLoading,
        login,
        loginWithGoogle,
        register,
        changePassword,
        requestPasswordlessLogin,
        verifyPasswordlessLogin,
        logout,
        refreshUser: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
