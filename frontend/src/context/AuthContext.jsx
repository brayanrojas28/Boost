import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { onUnauthorized, tokenStorage } from "../services/api";
import { getMe } from "../services/auth.service";

const USER_KEY = "boost.user";

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const AuthContext = createContext(null);

// Dashboard home for each role.
export const homeForRole = (role) => {
  if (role === "admin") return "/admin/profesionales";
  if (role === "professional") return "/professional/dashboard";
  return "/client/dashboard";
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (tokenStorage.get() ? readStoredUser() : null));
  const [sessionExpired, setSessionExpired] = useState(false);

  const persistUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    persistUser(null);
  }, [persistUser]);

  // Called after login or registration step 1.
  const startSession = useCallback(
    ({ token, user: nextUser }) => {
      tokenStorage.set(token);
      setSessionExpired(false);
      persistUser(nextUser);
    },
    [persistUser]
  );

  const refreshUser = useCallback(async () => {
    const fresh = await getMe();
    persistUser(fresh);
    return fresh;
  }, [persistUser]);

  // Expired or invalid token -> close the session.
  useEffect(() => {
    onUnauthorized(() => {
      setSessionExpired(true);
      logout();
    });
    return () => onUnauthorized(null);
  }, [logout]);

  // Refresh the profile on load (the stored copy may be outdated).
  useEffect(() => {
    if (tokenStorage.get()) refreshUser().catch(() => {});
  }, [refreshUser]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      sessionExpired,
      startSession,
      logout,
      refreshUser,
      setUser: persistUser,
    }),
    [user, sessionExpired, startSession, logout, refreshUser, persistUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
