import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "../hooks/useAuth";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "../services/api";
import {
  fetchCurrentUser,
  loginUser,
  loginWithDemoRole,
  registerUser,
  updateUserProfile,
} from "../services/authService";
import { isDemoModeActive, setDemoModeActive } from "../services/demoStore";
import { connectSocket, disconnectSocket } from "../services/socket";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken() || isDemoModeActive()));

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token && !isDemoModeActive()) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      if (!isDemoModeActive()) connectSocket();
    } catch {
      clearStoredToken();
      setDemoModeActive(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (token || isDemoModeActive()) {
      fetchCurrentUser()
        .then((currentUser) => {
          if (!active) return;
          setUser(currentUser);
          if (!isDemoModeActive()) connectSocket();
        })
        .catch(() => {
          if (!active) return;
          clearStoredToken();
          setDemoModeActive(false);
          setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    const handleUnauthorized = () => {
      setUser(null);
      disconnectSocket();
    };
    window.addEventListener("kisanroute:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("kisanroute:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = async (credentials) => {
    const { user: loggedUser, token } = await loginUser(credentials);
    setStoredToken(token);
    setUser(loggedUser);
    if (!isDemoModeActive()) connectSocket();
    return loggedUser;
  };

  const demoLoginRole = async (role) => {
    const { user: loggedUser, token } = await loginWithDemoRole(role);
    setStoredToken(token);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const { user: createdUser, token } = await registerUser(payload);
    setStoredToken(token);
    setUser(createdUser);
    if (!isDemoModeActive()) connectSocket();
    return createdUser;
  };

  const updateProfile = async (payload) => {
    const updatedUser = await updateUserProfile(payload);
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = () => {
    clearStoredToken();
    setDemoModeActive(false);
    setUser(null);
    disconnectSocket();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isDemoMode: isDemoModeActive(),
        login,
        demoLoginRole,
        register,
        updateProfile,
        logout,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
