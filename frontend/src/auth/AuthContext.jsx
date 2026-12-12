import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { api, setToken, setUnauthorizedHandler } from "../api/client.js";

const AuthContext = createContext(null);
const KEY = "l360_session";

export const homeFor = (role) =>
  ({ admin: "/admin", owner: "/owner", cashier: "/pos", customer: "/portal" }[role] || "/login");

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.token) setToken(s.token); return s; } catch { return null; }
  });

  const logout = useCallback(() => {
    setToken(null); setSession(null);
    try { localStorage.removeItem(KEY); } catch {}
  }, []);

  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await api().login({ email, password });
    setToken(res.token);
    const s = { token: res.token, user: res.user };
    setSession(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
    return res.user;
  }, []);

  const value = useMemo(() => ({ user: session?.user || null, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
// Convenience: API client bound to the current user.
export const useApi = () => { const { user } = useAuth(); return useMemo(() => api(user), [user]); };
