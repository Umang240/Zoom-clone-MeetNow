import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

export default function Protected({ children }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <p>Checking authentication...</p>;
  if (!user) return <Navigate to="/login" replace />;

  return children;
}