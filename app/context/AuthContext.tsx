"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  clearAuthUser,
  isRememberedAuth,
  persistAuthUser,
  sanitizeProfileInput,
  validateProfileInput,
  withUserProfile,
  type ProfileFields,
} from "@/app/lib/auth";
import { apiRequest, type ClientUser } from "@/app/lib/api-client";
import { toAuthUser } from "@/app/lib/map-user";
import { mergeUserSettings, validateSettings } from "@/app/lib/settings";
import type { AuthUser } from "@/app/types";

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  login: (
    email: string,
    password: string,
    remember: boolean
  ) => Promise<{ error: string | null; user: AuthUser | null }>;
  register: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<string | null>;
  updateProfile: (input: ProfileFields) => string | null;
  applyUser: (data: ClientUser) => void;
  refreshUser: () => Promise<string | null>;
  updateSettings: (settings: AuthUser["settings"]) => string | null;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await apiRequest<ClientUser>("/api/auth/me");
      if (cancelled) return;
      if (result.ok && result.data) {
        const next = withUserProfile(toAuthUser(result.data));
        persistAuthUser(next, isRememberedAuth());
        setUser(next);
      } else {
        // Do not wipe a session established by a concurrent login while /me was in flight.
        setUser((current) => {
          if (current) return current;
          clearAuthUser();
          return null;
        });
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      remember: boolean
    ): Promise<{ error: string | null; user: AuthUser | null }> => {
      const result = await apiRequest<ClientUser>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, remember }),
      });
      if (!result.ok || !result.data) {
        const message = result.message || "Invalid email or password";
        if (process.env.NODE_ENV !== "production" && result.code) {
          return {
            error: `${message} (${result.code})`,
            user: null,
          };
        }
        return { error: message, user: null };
      }
      const next = withUserProfile(toAuthUser(result.data));
      persistAuthUser(next, remember);
      setUser(next);
      return { error: null, user: next };
    },
    []
  );

  const register = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    }): Promise<string | null> => {
      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            full_name: `${input.firstName} ${input.lastName}`.trim(),
            email: input.email.trim().toLowerCase(),
            password: input.password,
          }),
        });

        let result: { success?: boolean; message?: string } = {};
        try {
          result = (await response.json()) as {
            success?: boolean;
            message?: string;
          };
        } catch {
          return response.ok ? null : "Unable to create account";
        }

        if (!response.ok) {
          return result.message || "Unable to create account";
        }

        return null;
      } catch {
        return "Unable to connect to server";
      }
    },
    []
  );

  const applyUser = useCallback((data: ClientUser) => {
    setUser((current) => {
      const mapped = toAuthUser(data, current);
      const next = withUserProfile({
        ...mapped,
        settings: current?.settings ?? mapped.settings,
      });
      persistAuthUser(next, isRememberedAuth());
      return next;
    });
  }, []);

  const refreshUser = useCallback(async (): Promise<string | null> => {
    const result = await apiRequest<ClientUser>("/api/auth/me");
    if (!result.ok || !result.data) {
      return result.message || "Unable to load profile";
    }
    applyUser(result.data);
    return null;
  }, [applyUser]);

  const updateProfile = useCallback(
    (input: ProfileFields): string | null => {
      if (!user) return "You must be signed in to update your profile.";
      const invalid = validateProfileInput(input);
      if (invalid) return invalid;
      const patch = sanitizeProfileInput(input);
      const next = withUserProfile({
        ...user,
        ...patch,
        fullName: `${patch.firstName} ${patch.lastName}`.trim(),
      });
      persistAuthUser(next, isRememberedAuth());
      setUser(next);
      return null;
    },
    [user]
  );

  const updateSettings = useCallback(
    (settings: AuthUser["settings"]): string | null => {
      if (!user) return "You must be signed in to update settings.";
      const nextSettings = mergeUserSettings(settings);
      const invalid = validateSettings(nextSettings);
      if (invalid) return invalid;
      const next = withUserProfile({ ...user, settings: nextSettings });
      persistAuthUser(next, isRememberedAuth());
      setUser(next);
      return null;
    },
    [user]
  );

  const logout = useCallback(async () => {
    await apiRequest("/api/auth/logout", { method: "POST" });
    clearAuthUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, ready, login, register, updateProfile, applyUser, refreshUser, updateSettings, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthOptional() {
  return useContext(AuthContext);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
