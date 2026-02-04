import { createContext, useState, useEffect } from "react";
import { api } from "../services/api.js"; // our Axios wrapper

// Create the context
export const AuthContext = createContext();

// Provider component
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);        // store logged-in user info
  const [token, setToken] = useState(localStorage.getItem("accessToken")); // JWT token
  const [loading, setLoading] = useState(true);  // show loader while checking auth

  // On app load, check if token is valid by calling /auth/me
  useEffect(() => {
    const checkAuth = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.get("/auth/me"); // backend returns user info
        setUser(data.user);
      } catch (err) {
        console.error("Auth check failed:", err);
        localStorage.removeItem("accessToken");
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [token]);

  // Login function
  const login = async (email, password) => {
    try {
      const data = await api.post("/auth/login", { email, password });
      if (data.token && data.user) {
        localStorage.setItem("accessToken", data.token);
        setToken(data.token);
        setUser(data.user);
        return data;
      }
      return { error: data.message || "Login failed" };
    } catch (err) {
      console.error("Login error:", err);
      return { error: err.response?.data?.message || "Login failed" };
    }
  };

  // Signup function
  const signup = async (name, email, password, role = "participant") => {
    try {
      const data = await api.post("/auth/signup", { name, email, password, role });
      if (data.token && data.user) {
        localStorage.setItem("accessToken", data.token);
        setToken(data.token);
        setUser(data.user);
        return data;
      }
      return { error: data.message || "Signup failed" };
    } catch (err) {
      console.error("Signup error:", err);
      return { error: err.response?.data?.message || "Signup failed" };
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem("accessToken");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}